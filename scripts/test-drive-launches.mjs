// npm run test:drive-launches: World Drive's real rocket launches, in node, no browser. The Worker's
// half (worker/drive/launches.js) over an in-memory D1 (every migration) with Launch Library 2 stubbed
// (its answer in its real 2.3.0 shape, trimmed): trimmed to what the page takes, soonest first, one
// lookup shared while fresh, the cap, a key sent when there's one. And the page's rules
// (src/drive-app/launch-rules.js): the countdown, which launches are marked and flown, the one told
// of near the car, the chip's words, the way a launch flies off and its climb.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { LAUNCHES_FRESH, LAUNCHES_STALE, getLaunches, launchesOf } from '../worker/drive/launches.js';
import { FLIGHT, LIBRARY_FRESH, LIBRARY_STALE, ahead, libraryKept, libraryWait, ascentAt, countdown, flying, headingOf, launchLabel, launchNear, launchParts, launchWords, markedLaunches } from '../src/drive-app/launch-rules.js';
import { along } from '../src/drive-app/sky-rules.js';

const NOW = Date.UTC( 2026, 11, 11, 6, 30 );
const iso = ms => new Date( ms ).toISOString().replace( '.000', '' );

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

const pad = ( name, latitude, longitude, location ) => ( { id: 1, name, latitude, longitude, location: { id: 2, name: location } } );
// Launch Library 2's answer (2.3.0, mode=normal), trimmed to the fields read and a few others.
export const LL2 = {
	count: 4,
	next: null,
	results: [
		{ id: 'b2c1', url: 'x', name: 'Electron | Owl For One', net: iso( NOW + 26 * 3600e3 ), status: { id: 8, name: 'To Be Confirmed', abbrev: 'TBC' }, net_precision: { id: 1, name: 'Minute', abbrev: 'MIN' }, launch_service_provider: { name: 'Rocket Lab' }, rocket: { configuration: { name: 'Electron', full_name: 'Electron' } }, mission: { name: 'Owl', orbit: { name: 'Sun-Synchronous Orbit', abbrev: 'SSO' } }, pad: pad( 'Rocket Lab Launch Complex 1B', '-39.262833', '177.864469', 'Onenui Station, Mahia Peninsula, New Zealand' ) },
		{ id: 'a1f0', url: 'x', name: 'Falcon 9 Block 5 | Starlink Group 10-3', net: iso( NOW + 2 * 3600e3 + 14 * 60e3 ), status: { id: 1, name: 'Go for Launch', abbrev: 'Go' }, net_precision: { id: 0, name: 'Second', abbrev: 'SEC' }, launch_service_provider: { name: 'SpaceX' }, rocket: { configuration: { name: 'Falcon 9', full_name: 'Falcon 9 Block 5' } }, mission: { name: 'Starlink Group 10-3', orbit: { name: 'Low Earth Orbit', abbrev: 'LEO' } }, pad: pad( 'Space Launch Complex 40', '28.56194122', '-80.57735736', 'Cape Canaveral SFS, FL, USA' ) },
		{ id: 'c3d2', url: 'x', name: 'Soyuz 2.1a | Progress MS-33', net: iso( NOW - 3 * 60e3 ), status: { id: 6, name: 'Launch in Flight', abbrev: 'In Flight' }, net_precision: { id: 0, name: 'Second', abbrev: 'SEC' }, launch_service_provider: { name: 'Roscosmos' }, rocket: { configuration: { name: 'Soyuz 2.1a', full_name: 'Soyuz 2.1a' } }, mission: { name: 'Progress MS-33', orbit: { name: 'International Space Station', abbrev: 'ISS' } }, pad: pad( '31/6', 45.996, 63.564, 'Baikonur Cosmodrome, Republic of Kazakhstan' ) },
		{ id: 'nopad', url: 'x', name: 'Mystery | Thing', net: iso( NOW + 3600e3 ), status: { abbrev: 'TBD' }, pad: { name: 'Somewhere' } },
		{ id: 'd4e3', url: 'x', name: 'Long March 7A | TBA', net: iso( NOW + 9 * 86400e3 ), status: { abbrev: 'TBD' }, net_precision: { abbrev: 'DAY' }, launch_service_provider: { name: 'CASC' }, rocket: { configuration: { full_name: 'Long March 7A' } }, mission: null, pad: pad( 'Launch Complex 201', 19.6145, 110.951, 'Wenchang Space Launch Site, China' ) },
	],
};

function stub( body, { status = 200, throws = false } = {} ) {

	const calls = [];
	const fetch = async ( url, init ) => {

		calls.push( { url: String( url ), init } );
		if ( throws ) throw new Error( 'down' );
		return new Response( JSON.stringify( body ), { status } );

	};
	return { calls, fetch };

}

const context = ( env, now = NOW ) => ( { url: new URL( 'https://worlddrive.app/api/launches' ), env, now, request: new Request( 'https://worlddrive.app/api/launches' ) } );

describe( 'Worker: rocket launches', () => {

	test( "Launch Library 2's launches trimmed, soonest first, padless ones left out", () => {

		const launches = launchesOf( LL2 );
		assert.deepEqual( launches.map( l => l[ 0 ] ), [ 'c3d2', 'a1f0', 'b2c1', 'd4e3' ] );
		assert.deepEqual( launches[ 1 ], [ 'a1f0', 'Falcon 9 Block 5 | Starlink Group 10-3', NOW + 2 * 3600e3 + 14 * 60e3, 'Go', 'SEC', 'Space Launch Complex 40', 28.56194, - 80.57736, 'Cape Canaveral SFS, FL, USA', 'Falcon 9 Block 5', 'SpaceX', 'LEO' ] );
		assert.equal( launches[ 3 ][ 11 ], '' );
		assert.equal( launchesOf( { detail: 'Request was throttled.' } ), null );

	} );

	test( 'one lookup shared while fresh, then asked again; a key sent when set', async () => {

		const env = { DB: sqliteD1(), LL2_API_KEY: 'k1' };
		const s = stub( LL2 );
		const res = await getLaunches( context( env ), s.fetch );
		assert.equal( res.status, 200 );
		assert.match( res.headers.get( 'Cache-Control' ), /^public, max-age=900$/ );
		assert.equal( ( await res.json() ).launches.length, 4 );
		assert.match( s.calls[ 0 ].url, /^https:\/\/ll\.thespacedevs\.com\/2\.3\.0\/launches\/upcoming\/\?limit=40&mode=normal/ );
		assert.equal( s.calls[ 0 ].init.headers.Authorization, 'Token k1' );
		await getLaunches( context( env, NOW + LAUNCHES_FRESH - 1 ), s.fetch );
		assert.equal( s.calls.length, 1 );
		await getLaunches( context( env, NOW + LAUNCHES_FRESH + 1 ), s.fetch );
		assert.equal( s.calls.length, 2 );

	} );

	test( 'throttled after a good answer: the last one kept, asked again when told', async () => {

		const env = { DB: sqliteD1() };
		await getLaunches( context( env ), stub( LL2 ).fetch );
		const throttled = stub( { detail: 'Request was throttled. Expected available in 81 seconds.' }, { status: 429 } );
		const t = NOW + LAUNCHES_FRESH + 1;
		const res = await getLaunches( context( env, t ), throttled.fetch );
		assert.equal( res.status, 200 );
		assert.equal( ( await res.json() ).launches.length, 4 );
		assert.match( res.headers.get( 'Cache-Control' ), /^public, max-age=86$/ );
		// Not asked again till then; then asked, and a good answer replaces it.
		await getLaunches( context( env, t + 85e3 ), throttled.fetch );
		assert.equal( throttled.calls.length, 1 );
		const good = stub( LL2 );
		await getLaunches( context( env, t + 87e3 ), good.fetch );
		assert.equal( good.calls.length, 1 );
		// Kept only so long past stale.
		const late = NOW + LAUNCHES_FRESH + LAUNCHES_STALE + 10 * 60e3;
		const env2 = { DB: sqliteD1() };
		await getLaunches( context( env2 ), stub( LL2 ).fetch );
		assert.equal( ( await getLaunches( context( env2, late ), throttled.fetch ) ).status, 204 );

	} );

	test( 'throttled, down or capped: 204', async () => {

		assert.equal( ( await getLaunches( context( { DB: sqliteD1() } ), stub( { detail: 'throttled' }, { status: 429 } ).fetch ) ).status, 204 );
		assert.equal( ( await getLaunches( context( { DB: sqliteD1() } ), stub( {}, { throws: true } ).fetch ) ).status, 204 );
		const env = { DB: sqliteD1(), LAUNCHES_DAILY_CAP: '1' };
		const s = stub( LL2 );
		await getLaunches( context( env ), s.fetch );
		// (Past fresh, but the day's one lookup is spent: the last answer stands while it lasts, then none.)
		await getLaunches( context( env, NOW + LAUNCHES_FRESH + 1 ), s.fetch );
		assert.equal( s.calls.length, 1 );

	} );

} );

describe( 'Page: rocket launch rules', () => {

	test( 'asked from the browser when the Worker has none: once every 15 minutes, later when told to wait, the last answer standing in', () => {

		const now = 1_800_000_000_000;
		const launch = [ 'x', 'Falcon 9 | Test', now + 3600e3, 'Go', 'MIN', 'SLC-40', 28.56, - 80.58, 'Cape Canaveral', 'Falcon 9', 'SpaceX', 'LEO' ];
		// Nothing kept (or junk): ask.
		assert.deepEqual( libraryKept( null, now ), { launches: null, ask: true } );
		assert.deepEqual( libraryKept( 'junk', now ), { launches: null, ask: true } );
		// Fresh: shown, not asked.
		assert.deepEqual( libraryKept( { launches: [ launch ], at: now - 60e3, until: now - 60e3 + LIBRARY_FRESH }, now ), { launches: [ launch ], ask: false } );
		// Stale: shown while asked again.
		assert.deepEqual( libraryKept( { launches: [ launch ], at: now - LIBRARY_FRESH - 1, until: now - 1 }, now ), { launches: [ launch ], ask: true } );
		// Told to wait: not asked till then.
		assert.equal( libraryKept( { launches: [ launch ], at: now - 2 * LIBRARY_FRESH, until: now + 80e3 }, now ).ask, false );
		// Too old to show.
		assert.equal( libraryKept( { launches: [ launch ], at: now - LIBRARY_STALE, until: 0 }, now ).launches, null );
		assert.equal( libraryWait( '{"detail":"Request was throttled. Expected available in 81 seconds."}' ), 81 );
		assert.equal( libraryWait( 'Expected available in 1 second.' ), 1 );
		assert.equal( libraryWait( 'error code: 502' ), null );

	} );


	const launches = launchesOf( LL2 );
	const [ soyuz, falcon, electron, longMarch ] = launches;

	test( 'the countdown, to its precision', () => {

		assert.equal( countdown( NOW + 2 * 3600e3 + 14 * 60e3, NOW ), 'T-2 h 14 min' );
		assert.equal( countdown( NOW + 12 * 60e3, NOW ), 'T-12 min' );
		assert.equal( countdown( NOW + 45e3, NOW ), 'T-45 s' );
		assert.equal( countdown( NOW - 3 * 60e3, NOW ), 'T+3 min' );
		assert.equal( countdown( NOW + 5 * 3600e3, NOW, 'HR' ), 'T-5 h' );
		assert.equal( countdown( NOW + 9 * 86400e3, NOW, 'DAY' ), 'T-9 days' );
		assert.deepEqual( launchParts( falcon ), { rocket: 'Falcon 9 Block 5', mission: 'Starlink Group 10-3' } );
		assert.equal( launchLabel( falcon, NOW ), 'Falcon 9 Block 5 · T-2 h 14 min' );

	} );

	test( 'marked from two days ahead to the end of the climb; flown only when gone, to the minute', () => {

		assert.deepEqual( markedLaunches( launches, NOW ).map( l => l[ 0 ] ), [ 'c3d2', 'a1f0', 'b2c1' ] );
		assert.equal( flying( soyuz, NOW ), true );
		assert.equal( flying( soyuz, soyuz[ 2 ] + ( FLIGHT + 1 ) * 1000 ), false );
		assert.equal( flying( falcon, NOW ), false );
		assert.equal( flying( falcon, falcon[ 2 ] + 60e3 ), true );
		assert.equal( flying( [ ...falcon.slice( 0, 3 ), 'Hold', ...falcon.slice( 4 ) ], falcon[ 2 ] + 60e3 ), false );
		assert.equal( flying( [ ...falcon.slice( 0, 4 ), 'HR', ...falcon.slice( 5 ) ], falcon[ 2 ] + 60e3 ), false );
		assert.equal( markedLaunches( [ longMarch ], NOW ).length, 0 );

	} );

	test( 'told of from near the pad; a flying one seen from far', () => {

		// Cocoa Beach, about 20 km south of SLC-40.
		const near = launchNear( launches, 28.32, - 80.61, NOW );
		assert.equal( near.launch[ 0 ], 'a1f0' );
		assert.equal( near.up, false );
		assert.equal( launchWords( near, NOW ), `🚀 Falcon 9 Block 5 · Starlink Group 10-3 · T-2 h 14 min · pad ${ Math.round( near.km ) } km to the N` );
		// Orlando, 75 km off: still told; Miami, 300 km: not, until it flies.
		assert.ok( launchNear( launches, 28.54, - 81.38, NOW ) );
		assert.equal( launchNear( launches, 25.76, - 80.19, NOW ), null );
		const up = launchNear( launches, 25.76, - 80.19, falcon[ 2 ] + 90e3 );
		assert.equal( up.up, true );
		assert.match( launchWords( up, falcon[ 2 ] + 90e3 ), /^🚀 Liftoff! Falcon 9 Block 5 · Starlink Group 10-3 · T\+1 min$/ );
		assert.equal( launchWords( null, NOW ), '' );

	} );

	test( 'the way a launch flies off, and its climb', () => {

		assert.equal( headingOf( falcon ), 90 );
		assert.equal( headingOf( electron ), 350 );
		assert.equal( headingOf( soyuz ), 45 );
		assert.deepEqual( ascentAt( 0 ), { height: 0, down: 0 } );
		const sep = ascentAt( 150 );
		assert.ok( sep.height > 30e3 && sep.height < 70e3, `${ sep.height }` );
		assert.ok( sep.down > 20e3 && sep.down < 80e3, `${ sep.down }` );
		const cut = ascentAt( FLIGHT );
		assert.equal( Math.round( cut.height ), 210000 );
		assert.equal( Math.round( cut.down ), 1700000 );
		// Climbing all the way.
		for ( let t = 10; t <= FLIGHT; t += 10 ) assert.ok( ascentAt( t ).height > ascentAt( t - 10 ).height );
		const east = ahead( 28.5, - 80.6, 90, 500 );
		const back = along( 28.5, - 80.6, east.lat, east.lon );
		assert.ok( Math.abs( back.km - 500 ) < 1, `${ back.km }` );
		assert.ok( east.lon > - 80.6 );

	} );

} );
