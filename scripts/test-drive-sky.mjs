// npm run test:drive-sky: World Drive's live night sky on the Earth, in node, no browser. The Worker's
// half (worker/drive/sky-feeds.js) over an in-memory D1 (every migration) with CelesTrak and NOAA
// stubbed, so nothing is ever asked of them: the orbits checked and trimmed (a station's modules left
// out), the aurora packed into its grid, one lookup shared by everyone while it's fresh, the day's cap,
// a failure remembered. And the page's rules (src/drive-app/sky-rules.js): the grid read back, the
// aurora seen from a place, when a satellite's lit, how high and bright, and the chips' words; and the
// real orbits (CelesTrak's, captured 2026-12-11 in scripts/fixtures/) flown with satellite.js.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { eciToEcf, gstime, propagate, twoline2satrec } from '../src/drive-app/sgp4.js';
import { AURORA_FRESH, SATELLITES_FRESH, SWARM_FRESH, auroraOf, getAurora, getSatellites, getSwarm, satellitesOf, swarmOf, tleOk } from '../worker/drive/sky-feeds.js';
import { orbitAt, placeOnOrbit, swarmBase, swarmCount, swarmElements } from '../src/drive-app/swarm-rules.js';
import { gmst } from '../src/drive-app/swarm-gmst.js';
import { swarmCsv } from './swarm-fixture.mjs';
import { FAILED } from '../worker/drive/live-feeds.js';
import { auroraAt, auroraGrid, auroraSeen, auroraWords, bigness, compass8, darkness, lookAt, satelliteBright, satelliteWords, stationName, sunlit } from '../src/drive-app/sky-rules.js';
import { sunDirection } from '../src/drive-app/sun-rules.js';

const NOW = Date.UTC( 2026, 11, 11, 5, 0 );
const TLE = readFileSync( new URL( './fixtures/satellites-2026-12-11.txt', import.meta.url ), 'utf8' );

function sqliteD1() {

	const db = new DatabaseSync( ':memory:' );
	const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
	for ( const file of readdirSync( migrations ).sort() ) db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) );
	const row = values => values && { ...values };
	const statement = ( sql, values = [] ) => ( {
		bind: ( ...bound ) => statement( sql, bound ),
		first: async () => row( db.prepare( sql ).get( ...values ) ) ?? null,
		all: async () => ( { results: db.prepare( sql ).all( ...values ).map( row ) } ),
		run: async () => ( { results: [], meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } } ),
	} );
	return { prepare: sql => statement( sql ) };

}

// An aurora oval: a ring round the north pole at 65° to 70° N, likelier to the north of Canada.
function oval() {

	const coordinates = [];
	for ( let lon = 0; lon < 360; lon ++ ) {

		for ( let lat = - 90; lat <= 90; lat ++ ) {

			const ring = lat >= 64 && lat <= 70 ? ( lon >= 220 && lon <= 280 ? 60 : 20 ) : 0;
			coordinates.push( [ lon, lat, ring ] );

		}

	}

	return { 'Observation Time': '2026-12-11T04:47:00Z', 'Forecast Time': '2026-12-11T05:55:00Z', 'Data Format': '[Longitude, Latitude, Aurora]', coordinates, type: 'MultiPoint' };

}

function stub( answers, { status = 200, throws = false } = {} ) {

	const calls = [];
	const fetch = async url => {

		calls.push( String( url ) );
		if ( throws ) throw new Error( 'down' );
		const body = typeof answers === 'function' ? answers( String( url ) ) : answers;
		return new Response( typeof body === 'string' ? body : JSON.stringify( body ), { status } );

	};
	return { calls, fetch };

}

const context = ( path, env, now = NOW ) => ( { url: new URL( `https://worlddrive.app${ path }` ), env, now, request: new Request( `https://worlddrive.app${ path }` ) } );

describe( 'Worker night sky', () => {

	test( "two-line elements checked: lengths, line numbers, the same satellite, checksums", () => {

		const [ , a, b ] = TLE.split( '\n' );
		assert.ok( tleOk( a.trimEnd(), b.trimEnd() ) );
		assert.ok( ! tleOk( a.trimEnd().slice( 0, 68 ) + '0', b.trimEnd() ) );
		assert.ok( ! tleOk( b.trimEnd(), a.trimEnd() ) );

	} );

	test( "CelesTrak's text trimmed: each satellite once, the ISS's modules left out", () => {

		const { satellites } = satellitesOf( TLE, TLE );
		const names = satellites.map( s => s[ 0 ] );
		assert.equal( names[ 0 ], 'ISS (ZARYA)' );
		assert.ok( names.includes( 'CSS (TIANHE)' ) && names.includes( 'HST' ) );
		assert.ok( ! names.includes( 'POISK' ) );
		assert.equal( new Set( names ).size, names.length - 1 );
		assert.equal( satellitesOf( 'No GP data found' ), null );

	} );

	test( "NOAA's forecast packed into the grid, and read back", () => {

		const answer = auroraOf( oval() );
		assert.equal( answer.grid.length, 181 * 360 );
		assert.equal( answer.at, Date.parse( '2026-12-11T05:55:00Z' ) );
		const cells = auroraGrid( answer );
		assert.ok( Math.abs( auroraAt( cells, 66, - 110 ) - 60 ) < 2 );
		assert.ok( Math.abs( auroraAt( cells, 66, 10 ) - 20 ) < 2 );
		assert.equal( auroraAt( cells, 40, - 110 ), 0 );
		assert.equal( auroraOf( { coordinates: [] } ), null );
		assert.equal( auroraGrid( { grid: 'short' } ), null );

	} );

	test( 'the satellites: one lookup of both groups, shared while fresh, browsers may keep it', async () => {

		const env = { DB: sqliteD1() };
		const s = stub( url => url.includes( 'stations' ) ? TLE.split( '\n' ).slice( 0, 9 ).join( '\n' ) : TLE );
		const first = await getSatellites( context( '/api/satellites', env ), s.fetch );
		assert.equal( first.status, 200 );
		assert.match( first.headers.get( 'Cache-Control' ), /^public, max-age=21600$/ );
		const body = await first.json();
		assert.equal( body.satellites.length, 12 );
		assert.equal( s.calls.length, 2 );
		assert.ok( s.calls.every( url => url.startsWith( 'https://celestrak.org/NORAD/elements/gp.php?GROUP=' ) && url.endsWith( '&FORMAT=tle' ) ) );
		await getSatellites( context( '/api/satellites', env, NOW + 3600e3 ), s.fetch );
		assert.equal( s.calls.length, 2 );
		await getSatellites( context( '/api/satellites', env, NOW + SATELLITES_FRESH + 1 ), s.fetch );
		assert.equal( s.calls.length, 4 );

	} );

	test( 'the aurora: shared while fresh, capped, a failure remembered', async () => {

		const env = { DB: sqliteD1(), AURORA_DAILY_CAP: '2' };
		const s = stub( oval() );
		assert.equal( ( await getAurora( context( '/api/aurora', env ), s.fetch ) ).status, 200 );
		await getAurora( context( '/api/aurora', env, NOW + AURORA_FRESH - 1 ), s.fetch );
		assert.equal( s.calls.length, 1 );
		await getAurora( context( '/api/aurora', env, NOW + AURORA_FRESH + 1 ), s.fetch );
		assert.equal( s.calls.length, 2 );
		// The cap: kept stale, not asked.
		assert.equal( ( await getAurora( context( '/api/aurora', env, NOW + 3 * AURORA_FRESH ), s.fetch ) ).status, 204 );
		assert.equal( s.calls.length, 2 );
		const down = stub( {}, { throws: true } );
		const env2 = { DB: sqliteD1() };
		assert.equal( ( await getAurora( context( '/api/aurora', env2 ), down.fetch ) ).status, 204 );
		await getAurora( context( '/api/aurora', env2, NOW + FAILED - 1 ), down.fetch );
		assert.equal( down.calls.length, 1 );
		assert.equal( ( await getAurora( context( '/api/aurora', {} ), down.fetch ) ).status, 204 );

	} );

} );

describe( 'the page: aurora', () => {

	const cells = auroraGrid( auroraOf( oval() ) );

	test( 'seen from Yellowknife overhead, from Fort McMurray to the north, from Vancouver not at all', () => {

		const yellowknife = auroraSeen( cells, 62.45, - 114.37 );
		assert.ok( yellowknife.km < 300 );
		assert.equal( yellowknife.chance, 60 );
		const mcmurray = auroraSeen( cells, 56.73, - 111.38 );
		assert.ok( mcmurray.km > 700 && mcmurray.km < 900 );
		assert.equal( compass8( mcmurray.way ), 'N' );
		assert.equal( auroraWords( mcmurray, 1 ), '🌌 Aurora to the N' );
		assert.equal( auroraWords( mcmurray, 0.2 ), '' );
		assert.equal( auroraSeen( cells, 49.28, - 123.12 ), null );
		assert.equal( auroraWords( { chance: 50, way: 0, km: 20 }, 1 ), '🌌 Aurora overhead' );

	} );

	test( 'how dark: none by day, all at night, all in space', () => {

		assert.equal( darkness( 1, 0 ), 0 );
		assert.equal( darkness( 0, 0 ), 1 );
		assert.equal( darkness( 1, 1 ), 1 );
		assert.ok( darkness( 0.1, 0 ) > 0 && darkness( 0.1, 0 ) < 1 );

	} );

} );

describe( 'the page: satellites', () => {

	test( "lit by the sun outside the Earth's shadow", () => {

		const sun = [ 1, 0, 0 ];
		assert.ok( sunlit( [ 7000, 0, 0 ], sun ) );
		assert.ok( ! sunlit( [ - 6800, 0, 0 ], sun ) );
		assert.ok( sunlit( [ - 6800, 6800, 0 ], sun ) );

	} );

	test( 'how high and how far, how bright', () => {

		const from = [ 6371, 0, 0 ];
		const over = lookAt( from, [ 6791, 0, 0 ] );
		assert.ok( Math.abs( over.height - 90 ) < 1e-6 && Math.abs( over.km - 420 ) < 1e-6 );
		assert.ok( lookAt( from, [ 6000, 3000, 0 ] ).height < 0 );
		assert.equal( satelliteBright( bigness( 'ISS (ZARYA)' ), 420 ), 1 );
		assert.ok( satelliteBright( bigness( 'SL-8 R/B' ), 1500 ) < 0.15 );
		assert.ok( satelliteBright( bigness( 'ISS (ZARYA)' ), 1100 ) > 0.45 );
		assert.equal( stationName( 'CSS (TIANHE)' ), 'Tiangong' );
		assert.equal( stationName( 'HST' ), null );

	} );

	test( "the chip's words", () => {

		assert.equal( satelliteWords( { stations: [ 'ISS' ], count: 3 } ), '🛰️ ISS passing over now' );
		assert.equal( satelliteWords( { stations: [], count: 1 } ), '🛰️ 1 satellite in view' );
		assert.equal( satelliteWords( { stations: [], count: 0 } ), '' );

	} );

	test( "the real orbits fly: the ISS 400-430 km up, going round every ~93 minutes, some in shadow", () => {

		const { satellites } = satellitesOf( TLE );
		const iss = twoline2satrec( satellites[ 0 ][ 1 ], satellites[ 0 ][ 2 ] );
		const at = ms => {

			const date = new Date( ms );
			const p = eciToEcf( propagate( iss, date ).position, gstime( date ) );
			return [ p.x, p.y, p.z ];

		};
		let lit = 0;
		for ( let minute = 0; minute < 93; minute += 3 ) {

			const p = at( NOW + minute * 60e3 );
			const up = Math.hypot( ...p ) - 6371;
			assert.ok( up > 390 && up < 440, `${ up } km up` );
			if ( sunlit( p, sunDirection( NOW + minute * 60e3 ) ) ) lit ++;

		}

		// (About a third of each orbit is in the Earth's shadow.)
		assert.ok( lit > 15 && lit < 28, `${ lit } of 31 lit` );
		// And every one of them can be flown.
		for ( const [ name, a, b ] of satellites ) assert.ok( propagate( twoline2satrec( a, b ), new Date( NOW ) ).position, name );

	} );

} );

// The fixture's two-line elements as CelesTrak's CSV of the same mean elements (GROUP=...&FORMAT=csv).
function csvOf( tle ) {

	const rows = [ 'OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,EPHEMERIS_TYPE,CLASSIFICATION_TYPE,NORAD_CAT_ID' ];
	for ( const [ name, a, b ] of satellitesOf( tle ).satellites ) {

		const epoch = Date.UTC( 2000 + Number( a.slice( 18, 20 ) ), 0, 1 ) + ( Number( a.slice( 20, 32 ) ) - 1 ) * 86400e3;
		rows.push( [ name, 'X', new Date( epoch ).toISOString().replace( 'Z', '000' ), b.slice( 52, 63 ).trim(), `.${ b.slice( 26, 33 ) }`, b.slice( 8, 16 ).trim(), b.slice( 17, 25 ).trim(), b.slice( 34, 42 ).trim(), b.slice( 43, 51 ).trim(), 0, 'U', a.slice( 2, 7 ) ].join( ',' ) );

	}

	return rows.join( '\r\n' ) + '\r\n';

}

describe( 'every working satellite (the globe\'s swarm)', () => {

	test( "CelesTrak's CSV packed 15 bytes a satellite, and read back", () => {

		const at = Date.UTC( 2026, 11, 13, 5, 0 );
		const answer = swarmOf( swarmCsv( at ), at );
		assert.ok( answer.count > 16800, `${ answer.count }` );
		assert.equal( answer.data.length, Math.ceil( answer.count * 15 / 3 ) * 4 );
		const el = swarmElements( answer );
		assert.equal( el.count, answer.count );
		// (Starlink's 53° shell at 15.3 rev/day, about 480 km up, where SpaceX has been lowering them.)
		const o = orbitAt( el, 0, at );
		assert.ok( Math.abs( el.i[ 0 ] * 180 / Math.PI - 53 ) < 0.01 && Math.abs( o.a - 6371 - 480 ) < 30, `${ o.a }` );
		assert.equal( swarmOf( 'GP data has not updated since your last successful download', at ), null );
		assert.equal( swarmElements( { at, count: 3, data: 'AAAA' } ), null );
		assert.equal( swarmCount( 16962 ), '16,900' );

	} );

	test( 'flown on from the packed elements, within some 20 km of SGP4 over two days', () => {

		const at = NOW;
		const el = swarmElements( swarmOf( csvOf( TLE ), at ) );
		const recs = satellitesOf( TLE ).satellites.map( ( [ , a, b ] ) => twoline2satrec( a, b ) );
		assert.equal( el.count, recs.length );
		for ( const hours of [ 0, 24, 48 ] ) {

			const t = at + hours * 3600e3;
			const off = [];
			for ( let k = 0; k < el.count; k ++ ) {

				const s = propagate( recs[ k ], new Date( t + 40e3 ) ).position;
				const p = placeOnOrbit( orbitAt( el, k, t ), 40 / 60 );
				off.push( Math.hypot( p[ 0 ] - s.x, p[ 1 ] - s.y, p[ 2 ] - s.z ) );

			}

			off.sort( ( a, b ) => a - b );
			assert.ok( off[ off.length >> 1 ] < 20, `${ hours } h: median ${ off[ off.length >> 1 ] } km` );
			assert.ok( off.at( - 1 ) < 80, `${ hours } h: worst ${ off.at( - 1 ) } km` );

		}

		// And the arrays the shader takes, filled.
		const arrays = { p: new Float32Array( el.count * 3 ), q: new Float32Array( el.count * 3 ), orbit: new Float32Array( el.count * 4 ) };
		swarmBase( el, at, arrays );
		assert.ok( arrays.orbit.every( Number.isFinite ) && arrays.orbit[ 0 ] > 6500 );
		// The Earth's turn as satellite.js has it.
		assert.ok( Math.abs( gmst( at ) - gstime( new Date( at ) ) ) < 1e-4 );

	} );

	test( 'GET /api/satellites/all: one lookup of the active group, shared while fresh, the old one standing in when CelesTrak says no', async () => {

		const env = { DB: sqliteD1() };
		const csv = swarmCsv( NOW );
		const s = stub( csv );
		const first = await getSwarm( context( '/api/satellites/all', env ), s.fetch );
		assert.equal( first.status, 200 );
		assert.match( first.headers.get( 'Cache-Control' ), /^public, max-age=21600$/ );
		const body = await first.json();
		assert.ok( body.count > 16800 && typeof body.data === 'string' );
		assert.match( s.calls[ 0 ], /GROUP=active&FORMAT=csv/ );
		await getSwarm( context( '/api/satellites/all', env, NOW + 3600e3 ), s.fetch );
		assert.equal( s.calls.length, 1 );
		// CelesTrak's 403 ("not updated since your last download"): the last answer still.
		const no = stub( 'GP data has not updated since your last successful download', { status: 403 } );
		const later = await getSwarm( context( '/api/satellites/all', env, NOW + SWARM_FRESH + 1 ), no.fetch );
		assert.equal( later.status, 200 );
		assert.equal( ( await later.json() ).count, body.count );
		assert.equal( ( await getSwarm( context( '/api/satellites/all', { DB: sqliteD1() } ), no.fetch ) ).status, 204 );

	} );

} );

describe( 'point lights sized by the drawing\'s pixels', () => {

	test( 'drawRatio follows the renderer\'s pixel ratio, not the screen\'s (a phone draws at 1.5 on a 3x screen)', async () => {

		const { drawRatio, setDrawRatio } = await import( '../src/drive-app/pixels.js' );
		const was = globalThis.devicePixelRatio;
		globalThis.devicePixelRatio = 3;
		try {

			assert.equal( drawRatio(), 2, 'before the renderer is made: the screen\'s, capped at 2' );
			setDrawRatio( 1.5 );
			assert.equal( drawRatio(), 1.5 );
			let live = 1.75;
			setDrawRatio( () => live );
			live = 1.25;
			assert.equal( drawRatio(), 1.25, 'read as it is now (quality.js lowers it while slow)' );

		} finally {

			globalThis.devicePixelRatio = was;
			setDrawRatio( null );

		}

	} );

	test( 'no point-light shader reads the screen\'s devicePixelRatio itself', () => {

		for ( const file of [ 'body', 'mars-weather', 'moon-strikes', 'orbiters', 'planes', 'satellite-swarm', 'satellites', 'ships' ] ) {

			const code = readFileSync( new URL( `../src/drive-app/${ file }.js`, import.meta.url ), 'utf8' );
			assert.doesNotMatch( code, /devicePixelRatio/, `${ file }.js sizes its points by the screen, not the drawing` );
			assert.match( code, /drawRatio\(\)/, file );

		}

	} );

} );
