import { json, noContent } from '../http.js';
import { allowed, cached, cap, cellOf, where } from './live-feeds.js';

// Real sea ice on the Earth (docs/world-drive.md, "Real tides and sea ice"), for everyone: where the
// sea's frozen today and how much of it, from NOAA's daily Optimum Interpolation SST analysis
// (OISST v2.1: its sea ice concentration on a 0.25° grid, from satellites' microwave sensing, so
// the polar night doesn't hide it), as NOAA's Physical Sciences Laboratory serves it over OPeNDAP
// (NOAA's data: public domain). It changes once a day, a day or two behind.
//
// GET /api/seaice answers the whole Earth's, every 1° (for the globe): { at (its day, ms), grid: 180
// rows (89.5° S up to 89.5° N) of 360 characters (179.5° W to 179.5° E), each ICE_DIGITS' for the
// share of that square's sea that's ice, in tenths ('0' none or no sea) }. Looked up at most once
// every ICE_FRESH ms and SEAICE_DAILY_CAP times a day (600 if unset), shared by everyone.
//
// GET /api/seaice?lat=&lon= answers round there, every 0.25° (for driving on it): { at, points:
// [ [ lat, lon, share (0-1) ] ] } over the 1° cell and half a degree round it, where there's any ice.
// Each cell looked up at most once every ICE_FRESH ms, at most SEAICE_DAILY_CAP times a day in all.
//
// Anyone the Worker won't answer, a cap reached and every failure get 204 No Content (no ice).

export const ICE_FRESH = 6 * 3600e3;
export const ICE_CELL = 1;
const ICE_CAP = 600;
// How long one lookup waits for NOAA, all its asks together (ms). Its server can sit for two minutes
// before failing, far longer than a page waits, and a request the page gave up on keeps nothing.
export const ICE_WAIT = 15000;
// One file a year, a day a step along its time axis (the year's days so far).
const ICE_URL = year => `https://psl.noaa.gov/thredds/dodsC/Datasets/noaa.oisst.v2.highres/icec.day.mean.${ year }.nc`;
// A square's share of ice in tenths: 0 to 10.
export const ICE_DIGITS = '0123456789A';
const HEADERS = { 'User-Agent': 'worlddrive.app (sea ice)' };
// The grid: 720 latitudes from 89.875° S, 1440 longitudes from 0.125° E, 0.25° apart.
const [ ROWS, COLUMNS, STEP ] = [ 720, 1440, 0.25 ];
// Its time axis counts days since 1800-01-01.
const EPOCH = Date.UTC( 1800, 0, 1 );

const east180 = lon => lon > 180 ? lon - 360 : lon;

// The newest day there is at `now`: { url, day (its index) }, from the year's file's own description
// (its time axis's length); the year before's in the new year's first days, before its file is out.
export async function latestIce( now, fetch = globalThis.fetch, signal = AbortSignal.timeout( ICE_WAIT ) ) {

	const year = new Date( now ).getUTCFullYear();
	for ( const y of [ year, year - 1 ] ) {

		const res = await fetch( `${ ICE_URL( y ) }.dds`, { headers: HEADERS, signal } );
		if ( ! res.ok ) continue;
		const days = Number( /time\s*=\s*(\d+)/.exec( await res.text() )?.[ 1 ] );
		if ( days > 0 ) return { url: ICE_URL( y ), day: days - 1 };

	}

	return null;

}

// The URL for the whole Earth's on `day`, every 1° (every 4th point of the grid).
export function iceAllUrl( { url, day } ) {

	return `${ url }.ascii?icec%5B${ day }%5D%5B0:4:${ ROWS - 1 }%5D%5B0:4:${ COLUMNS - 1 }%5D`;

}

// The URL for round ( lat, lon )'s 1° cell on `day`: every 0.25° point from half a degree south and
// west of it to half a degree north and east.
export function iceUrl( { url, day }, lat, lon ) {

	const [ south, west ] = [ Math.floor( lat / ICE_CELL ) * ICE_CELL, Math.floor( lon / ICE_CELL ) * ICE_CELL ];
	const row = v => Math.min( ROWS - 1, Math.max( 0, Math.round( ( v + 89.875 ) / STEP ) ) );
	const column = v => Math.round( ( ( ( v % 360 ) + 360 ) % 360 - 0.125 ) / STEP );
	let [ from, to ] = [ column( west - 0.5 ), column( west + ICE_CELL + 0.5 ) ];
	// (A cell by the prime meridian keeps to its own side of it.)
	if ( from < 0 || from >= COLUMNS ) from = 0;
	if ( to < from ) [ from, to ] = from > COLUMNS - 8 ? [ 0, to ] : [ from, COLUMNS - 1 ];
	return `${ url }.ascii?icec%5B${ day }%5D%5B${ row( south - 0.5 ) }:${ row( south + ICE_CELL + 0.5 ) }%5D%5B${ from }:${ Math.min( COLUMNS - 1, to ) }%5D`;

}

// An OPeNDAP ASCII answer's parts: its rows ("[0][r], v, v, ...": one a latitude, south first) and
// its maps ("icec.lat[9]" then a line of values), or null.
function asciiOf( text ) {

	if ( typeof text !== 'string' ) return null;
	const lines = text.split( '\n' );
	const rows = [];
	const maps = {};
	for ( let i = 0; i < lines.length; i ++ ) {

		const line = lines[ i ].trim();
		if ( /^\[\d+\]\[\d+\],/.test( line ) ) rows.push( line.slice( line.indexOf( ',' ) + 1 ).split( ',' ).map( Number ) );
		const map = /^icec\.(time|lat|lon)\[\d+\]$/.exec( line );
		if ( map && lines[ i + 1 ] ) maps[ map[ 1 ] ] = lines[ i + 1 ].split( ',' ).map( Number );

	}

	return rows.length ? { rows, maps } : null;

}

// Its day, in ms.
const dayOf = maps => Number.isFinite( maps.time?.[ 0 ] ) ? EPOCH + maps.time[ 0 ] * 86400e3 : null;
// A value's share of ice (0-1), or 0 (the file's missing value, -9.97e36, is land or open sea).
const shareOf = v => Number.isFinite( v ) && v > 0 ? Math.min( 1, v ) : 0;

// The answer for iceAllUrl as the page takes it ({ at, grid }), or null.
export function iceAllOf( text ) {

	const got = asciiOf( text );
	// (Every 4th point of the 0.25° grid: 180 latitudes and 360 longitudes, 1° apart.)
	if ( ! got || got.rows.length !== 180 || got.rows.some( row => row.length !== 360 ) ) return null;
	return gridOf( got.rows, dayOf( got.maps ) );

}

// The grid's 180 lines of 360 characters (89.5° S first; 179.5° W first) from the rows (one a
// latitude, south first, longitudes from 0.125° E).
function gridOf( rows, at ) {

	const grid = [];
	let any = false;
	for ( let r = 0; r < 180; r ++ ) {

		let line = '';
		for ( let c = 0; c < 360; c ++ ) {

			// Square c is 179.5° W + c; its column, from 0° E round.
			const tenths = Math.round( shareOf( rows[ r ][ ( c + 180 ) % 360 ] ) * 10 );
			if ( tenths ) any = true;
			line += ICE_DIGITS[ tenths ];

		}

		grid.push( line );

	}

	return any ? { at, grid } : null;

}

// The answer for iceUrl as the page takes it: { at, points: [ [ lat, lon (-180..180), share ] ] },
// the points with any ice; { at, points: [] } where there's none. Null if it isn't one.
export function iceOf( text ) {

	const got = asciiOf( text );
	const { lat, lon } = got?.maps ?? {};
	if ( ! lat || ! lon || got.rows.length !== lat.length ) return null;
	const points = [];
	got.rows.forEach( ( row, r ) => row.forEach( ( v, c ) => {

		const share = shareOf( v );
		if ( share > 0 && Number.isFinite( lon[ c ] ) ) points.push( [ lat[ r ], east180( lon[ c ] ), Math.round( share * 100 ) / 100 ] );

	} ) );
	return { at: dayOf( got.maps ), points };

}

// The whole Earth's sea ice at `now`: { at, grid, until } or null.
export async function iceAllFor( { env, now, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'seaice', cell: 'all', now,
		daily: cap( env.SEAICE_DAILY_CAP, ICE_CAP ),
		fresh: () => now + ICE_FRESH,
		// (Last week's ice is still a fair picture of today's, if NOAA's server is down.)
		stale: 7 * 86400e3,
		ask: async () => {

			const signal = AbortSignal.timeout( ICE_WAIT );
			const latest = await latestIce( now, fetch, signal );
			const res = latest && await fetch( iceAllUrl( latest ), { headers: HEADERS, signal } );
			return res?.ok ? iceAllOf( await res.text() ) : null;

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

// The sea ice round ( lat, lon ) at `now`: { at, points, until } or null.
export async function iceFor( { env, now, lat, lon, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'seaice', cell: cellOf( lat, lon, ICE_CELL ), now,
		daily: cap( env.SEAICE_DAILY_CAP, ICE_CAP ),
		fresh: () => now + ICE_FRESH,
		ask: async () => {

			const signal = AbortSignal.timeout( ICE_WAIT );
			const latest = await latestIce( now, fetch, signal );
			const res = latest && await fetch( iceUrl( latest, lat, lon ), { headers: HEADERS, signal } );
			return res?.ok ? iceOf( await res.text() ) : null;

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

const keep = ( answer, now ) => ( { 'Cache-Control': `public, max-age=${ Math.max( 0, Math.floor( ( answer.until - now ) / 1000 ) ) }` } );

// GET /api/seaice, or with ?lat=&lon=.
export async function getSeaIce( context, fetch = globalThis.fetch ) {

	const { url, env, now } = context;
	const local = url.searchParams.has( 'lat' ) || url.searchParams.has( 'lon' );
	const at = local ? where( url ) : null;
	if ( local && ! at ) return json( { error: 'lat and lon are needed, in degrees' }, 400 );
	if ( ! env.DB || ! await allowed( context ) ) return noContent();
	const answer = local ? await iceFor( { env, now, ...at, fetch } ) : await iceAllFor( { env, now, fetch } );
	return answer ? json( answer, 200, keep( answer, now ) ) : noContent();

}
