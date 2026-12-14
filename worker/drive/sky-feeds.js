import { json, noContent } from '../http.js';
import { allowed, cached, cap } from './live-feeds.js';

// The Earth's night sky, live (docs/world-drive.md, "The night sky: satellites and the aurora"), for
// everyone: neither depends on where you are, so each is one answer for the whole world, shared by
// everyone through D1's feed_cells (cell "all"), as the planes' and the waves' are.
//
// GET /api/satellites answers the orbits of the satellites bright enough to see with the eye, from
// CelesTrak's GP data (its "visual" group, about 160 of the brightest, and its "stations": the ISS and
// China's Tiangong), as two-line element sets the page flies on itself (satellite.js's SGP4).
// CelesTrak asks that nobody fetch the same data more often than it's updated (every 2 hours at
// most), so it's looked up at most once every SATELLITES_FRESH ms, and at most SATELLITES_DAILY_CAP
// times a UTC day (24 if unset).
//
// GET /api/satellites/all answers every working satellite CelesTrak follows (its "active" group:
// about 17,000 at the end of 2026, two thirds of them Starlink), for the globe to show them all as
// faint lights (satellite-swarm.js). Too many for two-line text (and since 2026 some catalogue numbers
// are six digits, which TLEs can't hold), so it's CelesTrak's CSV of the same mean elements, packed by
// swarmOf: each satellite 15 bytes (its epoch, mean motion, eccentricity, inclination, node, perigee
// and mean anomaly), all of them one base64 string, about 340 kB, which the page flies on its own
// (Kepler and the Earth's J2 pull, on the GPU). Looked up as rarely as the bright ones (SWARM_FRESH,
// SWARM_DAILY_CAP times a day, 8 if unset); CelesTrak answers 403 to a second download of a group
// within 2 hours from one address (Cloudflare's are shared), so the last answer stands in for 3 days.
//
// GET /api/aurora answers NOAA's Space Weather Prediction Center's OVATION aurora forecast for the
// next 30 to 90 minutes (public domain, as NOAA's data is): how likely the aurora is overhead (0-100 %)
// on a 1° grid of the whole Earth, packed one character a point. It's updated every 5 minutes; looked
// up at most once every AURORA_FRESH ms and AURORA_DAILY_CAP times a day (400 if unset).
//
// Anyone the rate limit turns away, a cap reached and every failure get 204 No Content (no
// satellites, no aurora), never an error.

export const SATELLITES_FRESH = 6 * 3600e3;
export const AURORA_FRESH = 10 * 60e3;
const SATELLITES_CAP = 24;
export const SWARM_FRESH = 6 * 3600e3;
const SWARM_CAP = 8;
// Bytes a satellite in the swarm's packing, and the oldest elements kept (days before the answer).
export const SWARM_BYTES = 15;
export const SWARM_OLDEST = 20;
const AURORA_CAP = 400;
// The most satellites an answer holds.
export const MOST_SATELLITES = 250;
const CELESTRAK = 'https://celestrak.org/NORAD/elements/gp.php';
export const SATELLITE_GROUPS = [ 'stations', 'visual' ];
const AURORA_URL = 'https://services.swpc.noaa.gov/json/ovation_aurora_latest.json';
// The aurora grid's characters, 0 to 63 (a point's chance, 0-100 %, scaled to them).
export const AURORA_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';

// A two-line element set's lines, checked: each 69 characters, line 1 starting "1 ", line 2 "2 ",
// both of the same satellite, and each line's checksum right (its last digit: the digits added up and
// one for each minus sign, mod 10).
export function tleOk( line1, line2 ) {

	const sum = line => {

		let total = 0;
		for ( const c of line.slice( 0, 68 ) ) total += c === '-' ? 1 : c >= '0' && c <= '9' ? Number( c ) : 0;
		return total % 10 === Number( line[ 68 ] );

	};
	return typeof line1 === 'string' && typeof line2 === 'string' && line1.length === 69 && line2.length === 69 &&
		line1.startsWith( '1 ' ) && line2.startsWith( '2 ' ) && line1.slice( 2, 7 ) === line2.slice( 2, 7 ) && sum( line1 ) && sum( line2 );

}

// CelesTrak's three-line text (a name, then the two lines) as the page takes it: [ [ name, line1,
// line2 ] ], each satellite once (by its catalogue number), and the ISS's and Tiangong's modules,
// flown on the same elements as the station itself, left out. Null if there are none.
export function satellitesOf( ...texts ) {

	const out = [];
	const seen = new Set();
	const orbits = new Set();
	for ( const text of texts ) {

		const lines = String( text ?? '' ).split( /\r?\n/ ).map( line => line.trimEnd() );
		for ( let i = 0; i < lines.length; i ++ ) {

			const [ name, line1, line2 ] = [ lines[ i ], lines[ i + 1 ], lines[ i + 2 ] ];
			if ( ! name || name.startsWith( '1 ' ) || ! tleOk( line1, line2 ) ) continue;
			const number = line1.slice( 2, 7 );
			// (The same orbit to the digit: a module of a station already in.)
			const orbit = line2.slice( 8, 63 );
			i += 2;
			if ( seen.has( number ) || orbits.has( orbit ) ) continue;
			seen.add( number );
			orbits.add( orbit );
			out.push( [ name.trim().slice( 0, 24 ), line1, line2 ] );
			if ( out.length >= MOST_SATELLITES ) return { satellites: out };

		}

	}

	return out.length ? { satellites: out } : null;

}

// CelesTrak's CSV of mean elements (OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,
// INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,...) packed for the page: { at, count,
// data }, data base64 of `count` records of SWARM_BYTES, little-endian: epoch (int16, minutes from
// `at`), mean motion (uint24, rev/day × 1e6), eccentricity (uint16, × 65535), inclination (uint16,
// 180° = 65535), node, argument of perigee and mean anomaly (uint16 each, 360° = 65536). Elements older
// than SWARM_OLDEST days, unbound orbits and lines that don't read are left out. Null if none read.
// (Read with one regular expression, no split per line: it's 2.5 MB and the Worker's CPU time is
// short. CelesTrak's columns come in that order; any other and it's null.)
const SWARM_HEAD = 'OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY';
export function swarmOf( text, at ) {

	text = String( text ?? '' );
	if ( ! text.startsWith( SWARM_HEAD ) ) return null;
	const line = /^[^,\r\n]*,[^,\r\n]*,(\d{4}-\d\d-\d\d)T(\d\d):(\d\d):(\d\d(?:\.\d+)?)[^,\r\n]*,([^,\r\n]*),([^,\r\n]*),([^,\r\n]*),([^,\r\n]*),([^,\r\n]*),([^,\r\n]*)/gm;
	const bytes = new Uint8Array( Math.ceil( text.length / 80 ) * SWARM_BYTES );
	const view = new DataView( bytes.buffer );
	const days = new Map();
	const turn = deg => Math.round( deg * ( 65536 / 360 ) ) & 0xffff;
	let count = 0;
	let m;
	while ( ( m = line.exec( text ) ) && count * SWARM_BYTES < bytes.length ) {

		let day = days.get( m[ 1 ] );
		if ( day === undefined ) days.set( m[ 1 ], day = Date.parse( `${ m[ 1 ] }T00:00:00Z` ) );
		const exact = ( day - at ) / 60e3 + m[ 2 ] * 60 + + m[ 3 ] + m[ 4 ] / 60;
		const minutes = Math.round( exact );
		const motion = + m[ 5 ], ecc = + m[ 6 ], inc = + m[ 7 ], node = + m[ 8 ], perigee = + m[ 9 ];
		// (The epoch's rounded to the minute: the mean anomaly carried to that minute with it.)
		const anomaly = + m[ 10 ] + motion * 360 / 1440 * ( minutes - exact );
		if ( ! ( minutes >= - SWARM_OLDEST * 1440 && minutes <= 1440 ) || ! ( motion > 0.5 && motion < 16.77 ) || ! ( ecc >= 0 && ecc < 1 ) ) continue;
		if ( ! ( inc >= 0 && inc <= 180 ) || ! Number.isFinite( node + perigee + anomaly ) ) continue;
		const o = count * SWARM_BYTES;
		const mm = Math.round( motion * 1e6 );
		view.setInt16( o, minutes, true );
		view.setUint16( o + 2, mm & 0xffff, true );
		view.setUint8( o + 4, mm >>> 16 );
		view.setUint16( o + 5, Math.round( ecc * 65535 ), true );
		view.setUint16( o + 7, Math.round( inc / 180 * 65535 ), true );
		view.setUint16( o + 9, turn( node ), true );
		view.setUint16( o + 11, turn( perigee ), true );
		view.setUint16( o + 13, turn( anomaly ), true );
		count ++;

	}

	if ( ! count ) return null;
	let binary = '';
	const used = bytes.subarray( 0, count * SWARM_BYTES );
	for ( let i = 0; i < used.length; i += 0x8000 ) binary += String.fromCharCode.apply( null, used.subarray( i, i + 0x8000 ) );
	return { at, count, data: btoa( binary ) };

}

// NOAA's OVATION forecast as the page takes it: { at (ms, the forecast's time), grid: 181 rows (90° S
// to 90° N) of 360 characters (0° to 359° E), each AURORA_DIGITS' for its point's chance }. Null if
// it isn't one.
export function auroraOf( body ) {

	const points = body?.coordinates;
	if ( ! Array.isArray( points ) || points.length < 1000 ) return null;
	const cells = new Uint8Array( 181 * 360 );
	let any = 0;
	for ( const point of points ) {

		if ( ! Array.isArray( point ) ) continue;
		const [ lon, lat, chance ] = point;
		if ( ! Number.isInteger( lon ) || ! Number.isInteger( lat ) || typeof chance !== 'number' || lon < 0 || lon > 359 || lat < - 90 || lat > 90 ) continue;
		cells[ ( lat + 90 ) * 360 + lon ] = Math.round( Math.min( 100, Math.max( 0, chance ) ) * 63 / 100 );
		any ++;

	}

	if ( any < 1000 ) return null;
	const rows = [];
	for ( let row = 0; row < 181; row ++ ) {

		let line = '';
		for ( let lon = 0; lon < 360; lon ++ ) line += AURORA_DIGITS[ cells[ row * 360 + lon ] ];
		rows.push( line );

	}

	const at = Date.parse( body[ 'Forecast Time' ] ?? '' );
	return { at: Number.isFinite( at ) ? at : null, grid: rows.join( '' ) };

}

// The satellites at `now`: { satellites, at, until } or null.
export async function satellitesFor( { env, now, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'satellites', cell: 'all', now,
		daily: cap( env.SATELLITES_DAILY_CAP, SATELLITES_CAP ),
		fresh: () => now + SATELLITES_FRESH,
		// (Orbits stay good enough to see by for days: the last ones stand in if CelesTrak refuses.)
		stale: 3 * 86400e3,
		ask: async () => {

			const texts = await Promise.all( SATELLITE_GROUPS.map( async group => {

				const res = await fetch( `${ CELESTRAK }?GROUP=${ group }&FORMAT=tle`, { headers: { Accept: 'text/plain', 'User-Agent': 'worlddrive.app (night sky)' } } );
				if ( ! res.ok ) console.warn( `satellites: CelesTrak's ${ group } answered ${ res.status }: ${ ( await res.text() ).slice( 0, 160 ) }` );
				return res.ok ? res.text() : '';

			} ) );
			const answer = satellitesOf( ...texts );
			if ( ! answer ) console.warn( `satellites: no orbits in CelesTrak's answers (${ texts.map( text => text.length ).join( ', ' ) } characters)` );
			return answer && { ...answer, at: now };

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

// Every working satellite at `now`: { at, count, data, until } or null.
export async function swarmFor( { env, now, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'swarm', cell: 'all', now,
		daily: cap( env.SWARM_DAILY_CAP, SWARM_CAP ),
		fresh: () => now + SWARM_FRESH,
		stale: 3 * 86400e3,
		ask: async () => {

			const res = await fetch( `${ CELESTRAK }?GROUP=active&FORMAT=csv`, { headers: { Accept: 'text/csv', 'User-Agent': 'worlddrive.app (night sky)' } } );
			const text = await res.text();
			if ( ! res.ok ) console.warn( `swarm: CelesTrak's active answered ${ res.status }: ${ text.slice( 0, 160 ) }` );
			return res.ok ? swarmOf( text, now ) : null;

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

// The aurora's forecast at `now`: { at, grid, until } or null.
export async function auroraFor( { env, now, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'aurora', cell: 'all', now,
		daily: cap( env.AURORA_DAILY_CAP, AURORA_CAP ),
		fresh: () => now + AURORA_FRESH,
		ask: async () => {

			const res = await fetch( AURORA_URL, { headers: { Accept: 'application/json', 'User-Agent': 'worlddrive.app (night sky)' } } );
			return res.ok ? auroraOf( await res.json() ) : null;

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

// The same for everyone, so a browser may keep it till it goes stale.
const keep = ( answer, now ) => ( { 'Cache-Control': `public, max-age=${ Math.max( 0, Math.floor( ( answer.until - now ) / 1000 ) ) }` } );

// GET /api/satellites.
export async function getSatellites( context, fetch = globalThis.fetch ) {

	const { env, now } = context;
	if ( ! env.DB || ! await allowed( context ) ) return noContent();
	const answer = await satellitesFor( { env, now, fetch } );
	return answer ? json( answer, 200, keep( answer, now ) ) : noContent();

}

// GET /api/satellites/all.
export async function getSwarm( context, fetch = globalThis.fetch ) {

	const { env, now } = context;
	if ( ! env.DB || ! await allowed( context ) ) return noContent();
	const answer = await swarmFor( { env, now, fetch } );
	return answer ? json( answer, 200, keep( answer, now ) ) : noContent();

}

// GET /api/aurora.
export async function getAurora( context, fetch = globalThis.fetch ) {

	const { env, now } = context;
	if ( ! env.DB || ! await allowed( context ) ) return noContent();
	const answer = await auroraFor( { env, now, fetch } );
	return answer ? json( answer, 200, keep( answer, now ) ) : noContent();

}
