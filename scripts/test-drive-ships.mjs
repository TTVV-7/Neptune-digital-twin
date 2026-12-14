// npm run test:drive-ships: World Drive's real ships on the Earth, in node, no browser. The Worker's
// half (worker/drive/ships.js) over an in-memory D1 (every migration) with Finland's Digitraffic
// stubbed by a real answer off Helsinki (scripts/fixtures/ships-helsinki-2026-12-13.json, trimmed, plus
// one made-up stale report): trimmed to what the page takes, the ones under way first, AIS's "not
// available"s read as such, one lookup shared while fresh, failures a 204. And the page's rules
// (src/drive-app/ships-rules.js): each ship's kind, where it is now, its name and the chip's words.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { SHIPS_FRESH, getShips, shipsOf } from '../worker/drive/ships.js';
import { inShipsBox, shipBearing, shipDetail, shipKind, shipName, shipNow, shipWords } from '../src/drive-app/ships-rules.js';

const FIXTURE = JSON.parse( readFileSync( new URL( './fixtures/ships-helsinki-2026-12-13.json', import.meta.url ), 'utf8' ) );
const NOW = FIXTURE.at;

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

const context = ( env, now = NOW ) => ( { url: new URL( 'https://worlddrive.app/api/ships' ), env, now, request: new Request( 'https://worlddrive.app/api/ships' ) } );

function stub( { fail = false } = {} ) {

	const calls = [];
	const fetch = async ( url, init ) => {

		calls.push( { url, headers: init?.headers } );
		if ( fail ) return new Response( 'no', { status: 503 } );
		return Response.json( url.includes( '/locations' ) ? FIXTURE.places : FIXTURE.vessels );

	};
	return { calls, fetch };

}

const byName = ( ships, name ) => ships.find( s => s[ 6 ] === name );

describe( 'Worker: real ships', () => {

	test( "Digitraffic's ships trimmed, the ones under way first, a stale one left out", () => {

		const { ships } = shipsOf( FIXTURE.places, FIXTURE.vessels, NOW );
		assert.ok( ships.length >= 15 );
		assert.equal( ships.find( s => s[ 0 ] === 230999999 ), undefined, 'heard too long ago' );
		const finbo = byName( ships, 'FINBO CARGO' );
		assert.deepEqual( finbo.slice( 0, 4 ), [ 230685000, 60.07613, 25.16219, 19.2 ] );
		assert.equal( finbo[ 7 ], 60 );
		assert.equal( finbo[ 8 ], 180 );
		assert.equal( finbo[ 12 ], 0 );
		// Under way first, fastest first; then the moored.
		const firstMoored = ships.findIndex( s => s[ 12 ] );
		assert.ok( firstMoored > 0 );
		assert.ok( ships.slice( firstMoored ).every( s => s[ 12 ] === 1 ) );
		assert.equal( ships[ 0 ][ 6 ], 'FINBO CARGO' );
		assert.equal( byName( ships, 'URHO' )[ 12 ], 1 );
		// A heading AIS hasn't got is null.
		assert.equal( byName( ships, 'SISU' )[ 5 ], null );

	} );

	test( 'one lookup while fresh, named in its header; a failure is a 204', async () => {

		const env = { DB: sqliteD1() };
		const s = stub();
		const res = await getShips( context( env ), s.fetch );
		assert.equal( res.status, 200 );
		const answer = await res.json();
		assert.ok( answer.ships.length >= 15 );
		assert.equal( answer.at, NOW );
		assert.equal( s.calls.length, 2 );
		assert.ok( s.calls.every( c => c.headers[ 'Digitraffic-User' ] ) );
		assert.match( s.calls.find( c => c.url.includes( 'locations' ) ).url, /from=\d{13}$/ );
		await getShips( context( env, NOW + SHIPS_FRESH - 1 ), s.fetch );
		assert.equal( s.calls.length, 2, 'kept while fresh' );
		await getShips( context( env, NOW + SHIPS_FRESH + 1 ), s.fetch );
		assert.equal( s.calls.length, 4 );

		const bad = await getShips( context( { DB: sqliteD1() } ), stub( { fail: true } ).fetch );
		assert.equal( bad.status, 204 );
		assert.equal( ( await getShips( context( {} ), stub().fetch ) ).status, 204, 'no database' );

	} );

} );

describe( 'Page: ship rules', () => {

	const { ships } = shipsOf( FIXTURE.places, FIXTURE.vessels, NOW );

	test( 'kinds: ferries, passenger ships, tugs, icebreakers', () => {

		assert.equal( shipKind( byName( ships, 'MYSTAR' ) ).kind, 'passenger' );
		assert.equal( shipKind( byName( ships, 'SUOMENLINNA II' ) ).kind, 'ferry' );
		assert.equal( shipKind( byName( ships, 'URHO' ) ).kind, 'icebreaker' );
		assert.equal( shipKind( byName( ships, 'AJAX' ) ).kind, 'tug' );
		assert.equal( shipKind( byName( ships, 'MSC VIOLETTA II' ) ).kind, 'cargo' );
		// A ship that gives no size gets its kind's.
		const k = shipKind( [ 1, 60, 25, 0, 0, null, 'X', 80, null, null, 0, '', 1 ] );
		assert.equal( k.kind, 'tanker' );
		assert.ok( k.length > 100 && k.beam > 10 );

	} );

	test( 'carried on along its course; a moored one stays', () => {

		const finbo = byName( ships, 'FINBO CARGO' );
		const later = shipNow( finbo, 60 );
		const { far } = shipBearing( { lat: finbo[ 1 ], lon: finbo[ 2 ] }, later );
		// 19.2 knots for 65 s (its report was 5 s old).
		assert.ok( Math.abs( far - 19.2 * 1852 / 3600 * 65 ) < 5, String( far ) );
		assert.ok( later.lat > finbo[ 1 ] && later.lon > finbo[ 2 ], 'north-east, on 25.6°' );
		const urho = byName( ships, 'URHO' );
		const still = shipNow( urho, 600 );
		assert.equal( still.lat, urho[ 1 ] );
		assert.equal( still.lon, urho[ 2 ] );
		// No further than 10 minutes on.
		assert.deepEqual( shipNow( finbo, 3600 ), shipNow( finbo, 7200 ) );

	} );

	test( 'names, labels and the chip', () => {

		assert.equal( shipName( byName( ships, 'MSC VIOLETTA II' ) ), 'MSC Violetta II' );
		assert.equal( shipName( byName( ships, 'SUOMENLINNA II' ) ), 'Suomenlinna II' );
		assert.equal( shipName( [ 1, 0, 0, 0, 0, null, '', 52, null, null, 0, '', 0 ] ), 'Tug' );
		assert.equal( shipDetail( byName( ships, 'FINBO CARGO' ) ), 'Passenger ship · 180 m · 19 kn' );
		assert.equal( shipDetail( byName( ships, 'URHO' ) ), 'Icebreaker · 105 m' );
		const helsinki = { lat: 60.1675, lon: 24.9525 };
		const at = shipBearing( helsinki, { lat: 60.1473, lon: 24.91424 } );
		assert.equal( at.way, 'SW' );
		assert.equal( shipWords( { name: 'Mystar', ...at }, 9 ), '🚢 Mystar 3.1 km SW · 9 ships near' );
		assert.equal( shipWords( { name: 'Suokki', far: 420, way: 'E' }, 1 ), '🚢 Suokki 420 m E' );
		assert.equal( shipWords( null, 0 ), '' );
		assert.ok( inShipsBox( 60.17, 24.95 ) );
		assert.ok( ! inShipsBox( 49.3, - 123.1 ) );

	} );

} );
