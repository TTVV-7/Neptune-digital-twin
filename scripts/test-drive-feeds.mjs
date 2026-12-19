// npm run test:drive-feeds: World Drive's live planes and live waves, in node, no browser. The
// Worker's half (worker/drive/live-feeds.js) over an in-memory D1 (every migration) with adsb.lol and
// NOAA's ERDDAP stubbed, so nothing is ever asked of them: their answers trimmed to what the page
// takes, one lookup a cell shared while it's fresh, the day's caps counted before the call, a failed
// lookup remembered, the planes only for supporters unless PLANES_FOR is "everyone", the key sent
// only when it's set. And the page's rules (src/drive-app/feeds-rules.js): the sea near the car, its
// waves' heights and lengths, the surface the vehicle rides, the planes flown on between reports.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { FAILED, PLANES_FRESH, WAVES_STALE, cellOf, getPlanes, getWaves, planesOf, WAVES_URLS, wavesOf as wavesTable, wavesUrl, windSeaOf, windUrl } from '../worker/drive/live-feeds.js';
import { CALM, EXTREME, MOST_HEIGHT, WAVE_COUNT, compass, extremeOf, foamOf, airlineOf, flightName, lightsAt, liveryOf, planeKind, planeNow, seaAt, seaWords, sheltered, shelterOf, surfaceAt, tailColour, wavesOf } from '../src/drive-app/feeds-rules.js';

const NOW = Date.UTC( 2026, 11, 10, 14, 20 );
const MIN = 60e3;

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

const AC = {
	ac: [
		{ hex: 'c0797b', flight: 'ACA1101 ', t: 'BCS3', category: 'A3', alt_baro: 3325, alt_geom: 3025, gs: 151.8, track: 156.31, track_rate: - 3.72, geom_rate: - 1024, lat: 49.246449, lon: - 123.397642, seen_pos: 0.2 },
		{ hex: 'c07f3d', flight: 'WEN3409 ', t: 'DH8D', category: 'A2', alt_baro: 'ground', gs: 12.2, lat: 49.201057, lon: - 123.184785, seen_pos: 7 },
		{ hex: 'a2ce05', flight: 'ASA1601 ', t: 'B739', category: 'A3', alt_baro: 15050, gs: 331.1, track: 178.62, lat: 49.4, lon: - 123.0, seen_pos: 1 },
		{ hex: 'old', flight: 'X', alt_baro: 9000, lat: 49.3, lon: - 123.1, seen_pos: 200 },
	],
};
const TABLE = {
	table: {
		columnNames: [ 'time', 'depth', 'latitude', 'longitude', 'Thgt', 'Tper', 'Tdir', 'shgt', 'sper', 'sdir', 'whgt', 'wper', 'wdir' ],
		rows: [
			[ '2026-12-10T14:00:00Z', 0, 33.5, 241, 2.15, 14.49, 305, 1.9, 14.5, 305, 0.9, 6.1, 280 ],
			[ '2026-12-10T14:00:00Z', 0, 34, 241, null, null, null, null, null, null, null, null, null ],
		],
	},
};

function stub( body, { status = 200, throws = false } = {} ) {

	const calls = [];
	const fetch = async ( url, init ) => {

		calls.push( { url: String( url ), headers: init?.headers ?? {} } );
		if ( throws ) throw new Error( 'down' );
		return new Response( JSON.stringify( body ), { status } );

	};
	return { calls, fetch };

}

const context = ( path, env, now = NOW ) => ( { url: new URL( `https://worlddrive.app${ path }` ), env, now, request: new Request( `https://worlddrive.app${ path }` ) } );
const yes = async () => ( { id: 'a1' } );
const no = async () => null;

describe( 'Worker live feeds', () => {

	test( 'adsb.lol trimmed: ground and stale left out, nearest first', () => {

		const { planes } = planesOf( AC, 49.25, - 123.25 );
		assert.deepEqual( planes.map( p => p[ 0 ] ), [ 'c0797b', 'a2ce05' ] );
		assert.equal( planes[ 0 ][ 1 ], 'ACA1101' );
		assert.equal( planes[ 0 ][ 6 ], 3025 );
		assert.equal( planes[ 1 ][ 6 ], null );
		assert.equal( planes[ 1 ][ 7 ], 15050 );
		assert.equal( planesOf( { nope: 1 } ), null );

	} );

	test( "ERDDAP's table trimmed to the sea's points, longitudes back to -180..180", () => {

		const { points } = wavesTable( TABLE );
		assert.equal( points.length, 1 );
		assert.deepEqual( points[ 0 ].slice( 0, 5 ), [ 33.5, - 119, 2.15, 14.49, 305 ] );
		assert.equal( wavesTable( { table: { ...TABLE.table, rows: [ TABLE.table.rows[ 1 ] ] } } ), null );

	} );

	test( "the waves' URL: the hour, the box round the cell, 0..360 longitudes", () => {

		const url = decodeURIComponent( wavesUrl( 33.9, - 118.4, NOW ) );
		assert.match( url, /Thgt\[\(2026-12-10T14:00:00Z\)\]\[\(0\.0\)\]\[\(32\.5\):\(34\.5\)\]\[\(240\.5\):\(242\.5\)\]/ );
		assert.match( decodeURIComponent( wavesUrl( 50.1, 0.2, NOW ) ), /\[\(0\):\(1\.5\)\]/ );
		assert.match( decodeURIComponent( wavesUrl( 50.1, - 0.2, NOW ) ), /\[\(358\.5\):\(359\.5\)\]/ );

	} );

	test( 'planes: supporters only by default, one lookup a cell while fresh, then again', async () => {

		const env = { DB: sqliteD1() };
		const s = stub( AC );
		assert.equal( ( await getPlanes( context( '/api/planes?lat=49.2&lon=-123.2', env ), no, s.fetch ) ).status, 204 );
		assert.equal( s.calls.length, 0 );
		const first = await getPlanes( context( '/api/planes?lat=49.2&lon=-123.2', env ), yes, s.fetch );
		assert.equal( first.status, 200 );
		const body = await first.json();
		assert.equal( body.planes.length, 2 );
		assert.match( s.calls[ 0 ].url, /^https:\/\/api\.adsb\.lol\/v2\/point\/49\.25\/-123\.25\/40$/ );
		assert.equal( s.calls[ 0 ].headers[ 'x-api-key' ], undefined );
		// The same cell: shared.
		await getPlanes( context( '/api/planes?lat=49.4&lon=-123.4', env, NOW + 10e3 ), yes, s.fetch );
		assert.equal( s.calls.length, 1 );
		await getPlanes( context( '/api/planes?lat=49.4&lon=-123.4', env, NOW + PLANES_FRESH + 1 ), yes, s.fetch );
		assert.equal( s.calls.length, 2 );

	} );

	test( 'planes for everyone, with the key, the day capped and failures remembered', async () => {

		const env = { DB: sqliteD1(), PLANES_FOR: 'everyone', ADSB_LOL_API_KEY: 'k', PLANES_DAILY_CAP: '2' };
		const s = stub( AC );
		assert.equal( ( await getPlanes( context( '/api/planes?lat=10&lon=10', env ), no, s.fetch ) ).status, 200 );
		assert.equal( s.calls[ 0 ].headers[ 'x-api-key' ], 'k' );
		await getPlanes( context( '/api/planes?lat=20&lon=10', env ), no, s.fetch );
		// The cap: a third cell isn't asked.
		assert.equal( ( await getPlanes( context( '/api/planes?lat=30&lon=10', env ), no, s.fetch ) ).status, 204 );
		assert.equal( s.calls.length, 2 );
		// A new day.
		assert.equal( ( await getPlanes( context( '/api/planes?lat=30&lon=10', env, NOW + 24 * 60 * MIN ), no, s.fetch ) ).status, 200 );
		const down = stub( AC, { status: 429 } );
		const env2 = { DB: sqliteD1(), PLANES_FOR: 'everyone' };
		assert.equal( ( await getPlanes( context( '/api/planes?lat=1&lon=1', env2 ), no, down.fetch ) ).status, 204 );
		await getPlanes( context( '/api/planes?lat=1&lon=1', env2, NOW + FAILED - 1 ), no, down.fetch );
		assert.equal( down.calls.length, 1 );

	} );

	test( 'waves: everyone, one lookup a cell an hour, bad input refused', async () => {

		const env = { DB: sqliteD1() };
		const s = stub( TABLE );
		const res = await getWaves( context( '/api/waves?lat=33.9&lon=-118.4', env ), s.fetch );
		assert.equal( res.status, 200 );
		assert.equal( ( await res.json() ).points.length, 1 );
		await getWaves( context( '/api/waves?lat=33.1&lon=-118.9', env, NOW + 30 * MIN ), s.fetch );
		assert.equal( s.calls.length, 1 );
		await getWaves( context( '/api/waves?lat=33.1&lon=-118.9', env, NOW + 45 * MIN ), s.fetch );
		assert.equal( s.calls.length, 2, 'the next hour' );
		assert.equal( ( await getWaves( context( '/api/waves?lat=x', env ), s.fetch ) ).status, 400 );
		assert.equal( cellOf( 33.9, - 118.4, 1 ), '33,-119' );

	} );

	test( "waves: PacIOOS asked first, CoastWatch's mirror when it fails, a hung source given up on", async () => {

		const env = { DB: sqliteD1() };
		const hosts = [];
		const fetch = async ( url, { signal } ) => {

			const host = new URL( url ).host;
			hosts.push( host );
			assert.ok( signal, 'each lookup can be given up on' );
			if ( host.startsWith( 'pae-paha' ) ) throw Object.assign( new Error( 'The operation was aborted due to timeout' ), { name: 'TimeoutError' } );
			return new Response( JSON.stringify( TABLE ) );

		};
		const res = await getWaves( context( '/api/waves?lat=33.9&lon=-118.4', env ), fetch );
		assert.equal( res.status, 200 );
		assert.deepEqual( hosts, [ 'pae-paha.pacioos.hawaii.edu', 'coastwatch.pfeg.noaa.gov' ] );
		assert.equal( WAVES_URLS.length, 2 );
		// (Both failing: a calm sea, the why logged.)
		const warned = [];
		const warn = console.warn;
		console.warn = text => warned.push( text );
		try {

			const none = await getWaves( context( '/api/waves?lat=10.5&lon=-150.5', env ), async () => new Response( 'down', { status: 503 } ) );
			assert.equal( none.status, 204 );

		} finally {

			console.warn = warn;

		}
		assert.match( warned.join( '\n' ), /pae-paha\.pacioos\.hawaii\.edu 503; coastwatch\.pfeg\.noaa\.gov 503/ );

	} );

	// GFS's 10 m wind over the Salish Sea off Vancouver (49,-124), as PacIOOS answered on Dec 17 2026
	// 12:00 UTC (a few of its points), and the wave model's grid there: every point empty.
	const WIND = { table: { columnNames: [ 'time', 'latitude', 'longitude', 'ugrd10m', 'vgrd10m' ], rows: [
		[ '2026-12-17T12:00:00Z', 49.5, 235.5, - 9.478301, 4.9942822 ],
		[ '2026-12-17T12:00:00Z', 49, 237, - 3.5483007, 3.5142822 ],
		[ '2026-12-17T12:00:00Z', 48.5, 236, - 0.7383008, - 0.035717774 ],
	] } };
	const EMPTY = { table: { columnNames: TABLE.table.columnNames, rows: [ [ ...TABLE.table.rows[ 0 ] ].map( ( v, i ) => i > 3 ? null : v ) ] } };

	test( "the wind's own waves: fetch-limited, from where the wind blows, no swell", () => {

		const { points, wind } = windSeaOf( WIND );
		assert.equal( wind, true );
		assert.equal( points.length, 3 );
		const [ lat, lon, height, period, from, sh, , , wh, wp, wd ] = points[ 0 ];
		assert.deepEqual( [ lat, lon ], [ 49.5, - 124.5 ] );
		// (10.7 m/s over 80 km: about 1.6 m, every 6 s, from the ESE: u < 0 blows west, v > 0 north.)
		assert.ok( height > 1.3 && height < 1.9, height );
		assert.ok( period > 5 && period < 7, period );
		assert.ok( from > 110 && from < 125, from );
		assert.equal( sh, null );
		assert.deepEqual( [ wh, wp, wd ], [ height, period, from ] );
		// A light air: hardly any; a gale over a short fetch is still fetch-limited.
		assert.ok( points[ 2 ][ 2 ] < 0.05 );
		const gale = windSeaOf( { table: { ...WIND.table, rows: [ [ 't', 40, 10, 20, 0 ] ] } }, 10e3 ).points[ 0 ];
		assert.ok( gale[ 2 ] < 2.5 && gale[ 4 ] === 270, String( gale ) );
		assert.equal( windSeaOf( { table: { columnNames: [ 'x' ], rows: [] } } ), null );
		assert.match( decodeURIComponent( windUrl( 49.3, - 123.1, NOW ) ), /ncep_global\.json\?ugrd10m\[\([^)]+\)\]\[\(48\.5\):\(50\.5\)\]\[\(235\.5\):\(237\.5\)\],vgrd10m/ );

	} );

	test( "waves: a sea the model leaves out (Vancouver's) gets the wind's waves, without asking the mirror", async () => {

		const env = { DB: sqliteD1() };
		const hosts = [];
		const fetch = async url => {

			hosts.push( new URL( url ).pathname.split( '/' ).pop() );
			return new Response( JSON.stringify( url.includes( 'ncep_global' ) ? WIND : EMPTY ) );

		};
		const res = await getWaves( context( '/api/waves?lat=49.3&lon=-123.1', env ), fetch );
		assert.equal( res.status, 200 );
		const body = await res.json();
		assert.equal( body.wind, true );
		assert.equal( body.points.length, 3 );
		assert.deepEqual( hosts, [ 'ww3_global.json', 'ncep_global.json' ] );

	} );

	test( 'waves: a lookup that fails keeps the last good sea, for a while', async () => {

		const env = { DB: sqliteD1() };
		let up = true;
		const fetch = async () => {

			if ( ! up ) throw Object.assign( new Error( 'timeout' ), { name: 'TimeoutError' } );
			return new Response( JSON.stringify( TABLE ) );

		};
		const warn = console.warn;
		console.warn = () => {};
		try {

			assert.equal( ( await getWaves( context( '/api/waves?lat=33.9&lon=-118.4', env ), fetch ) ).status, 200 );
			up = false;
			const later = await getWaves( context( '/api/waves?lat=33.9&lon=-118.4', env, NOW + 2 * 60 * MIN ), fetch );
			assert.equal( later.status, 200 );
			assert.equal( ( await later.json() ).points.length, 1 );
			assert.equal( ( await getWaves( context( '/api/waves?lat=33.9&lon=-118.4', env, NOW + WAVES_STALE + 2 * 60 * MIN ), fetch ) ).status, 204 );

		} finally {

			console.warn = warn;

		}

	} );

	test( 'one address turned away past the rate limiter', async () => {

		const env = { DB: sqliteD1(), LIVE_FEEDS: { limit: async () => ( { success: false } ) }, TURNSTILE_SECRET: 's' };
		const s = stub( TABLE );
		assert.equal( ( await getWaves( context( '/api/waves?lat=33&lon=-118', env ), s.fetch ) ).status, 204 );
		assert.equal( s.calls.length, 0 );

	} );

} );

describe( 'Page rules', () => {

	const points = wavesTable( TABLE ).points;

	test( 'the sea near the car, none far off', () => {

		const sea = seaAt( points, 33.9, - 118.6 );
		assert.equal( sea.height, 2.15 );
		assert.equal( sea.swell.period, 14.5 );
		assert.equal( sea.wind.from, 280 );
		assert.equal( seaAt( points, 40, - 118 ), null );
		assert.equal( seaAt( [ [ 0, 0, 30, 12, 200 ] ], 0, 0 ).height, MOST_HEIGHT );
		assert.equal( seaWords( sea ), '🌊 2.2 m waves from the NW, every 15 s' );
		assert.equal( compass( 359 ), 'N' );

	} );

	test( 'a bay sheltered from the swell by land the way it comes from', () => {

		const sea = seaAt( points, 33.9, - 118.6 );
		// The swell from 305° (north-west): land two squares that way.
		const landNW = ( lat, lon ) => ( { kind: lat > 33.98 && lon < - 118.68 ? 'land' : 'sea' } );
		const shelter = shelterOf( sea, 33.9, - 118.6, landNW );
		assert.ok( shelter.swell < 0.05, JSON.stringify( shelter ) );
		const calmer = sheltered( sea, shelter );
		assert.ok( calmer.height < 0.6 * sea.height && calmer.swell.height < 0.1, JSON.stringify( calmer ) );
		// Open sea every way, or no map: as the model has it.
		assert.deepEqual( shelterOf( sea, 33.9, - 118.6, () => ( { kind: 'sea' } ) ), { swell: 1, wind: 1 } );
		assert.equal( sheltered( sea, shelterOf( sea, 33.9, - 118.6, () => null ) ), sea );

	} );

	test( 'waves as high as the sea, as long as their periods say', () => {

		const sea = seaAt( points, 33.9, - 118.6 );
		const waves = wavesOf( sea );
		assert.equal( waves.length, WAVE_COUNT );
		// Four times the surface's standard deviation is the significant height.
		const sigma = Math.sqrt( waves.reduce( ( sum, w ) => sum + w.amp ** 2 / 2, 0 ) );
		assert.ok( Math.abs( 4 * sigma - sea.height ) < 0.01, `${ 4 * sigma }` );
		// A 14.5 s swell is about 328 m long in deep water.
		assert.ok( Math.abs( waves[ 0 ].length - 9.81 * 14.5 ** 2 / ( 2 * Math.PI ) ) < 1 );
		// It comes from 305° (the NW), so goes south-east: east (scene x is west) and south.
		assert.ok( waves[ 0 ].x < 0 && waves[ 0 ].z < 0 );
		// Gerstner's loops never close.
		assert.ok( waves.reduce( ( sum, w ) => sum + w.q * w.amp * 2 * Math.PI / w.length, 0 ) < 1 );
		assert.equal( wavesOf( CALM ).length, WAVE_COUNT );

	} );

	test( 'the surface the vehicle rides: about as high as the sea, moving', () => {

		const waves = wavesOf( seaAt( points, 33.9, - 118.6 ) );
		let [ low, high, sum2, n ] = [ Infinity, - Infinity, 0, 0 ];
		for ( let t = 0; t < 120; t += 0.7 ) {

			const { y } = surfaceAt( waves, 13, - 7, t );
			low = Math.min( low, y );
			high = Math.max( high, y );
			sum2 += y * y;
			n ++;

		}

		assert.ok( high - low > 1.5 && high - low < 6, `${ low } ${ high }` );
		assert.ok( Math.abs( 4 * Math.sqrt( sum2 / n ) - 2.15 ) < 0.9 );
		assert.ok( foamOf( { height: 3, period: 5 } ) > foamOf( { height: 0.3, period: 3 } ) );

	} );

	test( 'extreme waves: four times as high and far steeper, from the real sea or a swell of their own', () => {

		const real = { height: 2, period: 16, from: 290, swell: { height: 2, period: 16, from: 290 }, wind: null };
		const big = extremeOf( real );
		assert.equal( big.height, 8 );
		assert.ok( Math.abs( big.swell.period - 16 * EXTREME.period ) < 1e-9 && big.swell.from === 290 );
		const steep = waves => Math.max( ...waves.map( w => w.amp * 2 * Math.PI / w.length ) );
		assert.ok( steep( wavesOf( big ) ) > 10 * steep( wavesOf( real ) ) );
		// Never past EXTREME.most, never under EXTREME.least, and something with no sea at all.
		assert.equal( extremeOf( { ...real, height: 5 } ).height, EXTREME.most );
		assert.equal( extremeOf( { ...real, height: 0.3 } ).height, EXTREME.least );
		const none = extremeOf( null );
		assert.ok( none.height >= EXTREME.least && wavesOf( none ).length === WAVE_COUNT );
		// Gerstner's loops still never close.
		for ( const sea of [ big, none ] ) assert.ok( wavesOf( sea ).reduce( ( sum, w ) => sum + w.q * w.amp * 2 * Math.PI / w.length, 0 ) < 1 );

	} );

	test( 'a plane flown on between reports', () => {

		const row = planesOf( AC, 49.25, - 123.25 ).planes[ 1 ];
		const at = planeNow( row, 10, { geoid: - 18 } );
		// 331 knots for 11 s (it was heard 1 s before) about due south: 1.87 km.
		const metres = ( row[ 4 ] - at.lat ) * 111320;
		assert.ok( Math.abs( metres - 331.1 * 1852 / 3600 * 11 ) < 30, `${ metres }` );
		assert.ok( Math.abs( at.height - ( 15050 * 0.3048 - 18 ) ) < 1 );
		const turning = planeNow( planesOf( AC, 49.25, - 123.25 ).planes[ 0 ], 30 );
		assert.ok( Math.abs( turning.track - ( 156.31 - 3 * 20 ) ) < 0.01, 'turns at most 3°/s, for 20 s' );
		assert.ok( turning.height < 3025 * 0.3048, 'coming down' );

	} );

	test( 'kinds, lights and tails', () => {

		assert.equal( planeKind( 'A5', 'B77W' ).kind, 'heavy' );
		assert.equal( planeKind( 'A3', 'B77W' ).kind, 'heavy' );
		assert.equal( planeKind( 'A5', 'B744' ).kind, 'jumbo' );
		assert.equal( planeKind( 'A5', 'A359' ).kind, 'heavy' );
		assert.equal( planeKind( 'A7', '' ).kind, 'heli' );
		assert.equal( planeKind( '', 'C172' ).kind, 'light' );
		assert.equal( planeKind( 'A2', 'DH8D' ).kind, 'small' );
		assert.equal( planeKind( '', '' ).kind, 'jet' );
		let flashes = 0;
		for ( let t = 0; t < 11; t += 0.01 ) flashes += lightsAt( t, 0.3 ).beacon;
		assert.ok( flashes > 80 && flashes < 140, `${ flashes }` );
		assert.equal( lightsAt( 0, 0, { height: 500 } ).landing, 1 );
		assert.equal( lightsAt( 0, 0, { height: 10000 } ).landing, 0 );
		assert.equal( tailColour( 'ACA1101' ), tailColour( 'ACA22' ) );
		assert.equal( tailColour( 'N123AB' ), 0xf2f2f2 );
		assert.equal( planeKind( 'A2', 'CRJ9' ).kind, 'regional' );
		assert.equal( planeKind( 'A1', 'E55P' ).kind, 'regional' );
		assert.equal( planeKind( 'A3', 'E75L' ).kind, 'jet' );
		assert.equal( planeKind( 'A3', 'B38M' ).name, 'Boeing 737 MAX 8' );
		assert.equal( planeKind( 'A5', 'B744' ).deck, 'hump' );
		assert.equal( planeKind( 'A5', 'A388' ).deck, 'double' );
		assert.ok( planeKind( 'A5', 'B77W' ).length > planeKind( 'A5', 'B788' ).length );

	} );

	test( 'airlines: names, flights and liveries', () => {

		assert.equal( flightName( 'UAL97' ), 'United 97' );
		assert.equal( flightName( 'SWA0042 ' ), 'Southwest 42' );
		assert.equal( flightName( 'N123AB' ), 'N123AB' );
		assert.equal( flightName( 'XYZ12' ), 'XYZ12' );
		assert.equal( flightName( '' ), null );
		assert.equal( airlineOf( 'ACA1101' ).name, 'Air Canada' );
		assert.equal( airlineOf( 'N123AB' ), null );
		assert.equal( tailColour( 'DAL1' ), airlineOf( 'DAL1' ).tail );
		assert.equal( liveryOf( 'N123AB' ).stripe, null );
		assert.equal( liveryOf( 'SWA1' ).body, airlineOf( 'SWA1' ).body );

	} );

} );
