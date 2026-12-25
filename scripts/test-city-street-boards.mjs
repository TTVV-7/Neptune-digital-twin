// npm run test:city-street-boards: City Drive's streets driven (docs/world-drive.md, "The leaderboard" and
// "Uncover the Earth"): the areas' names and how much of one's lit, from made-up map tiles; POST
// /api/streets and its boards over node's SQLite with the Worker's own migrations; and the page's side,
// which keeps what's been driven till it's gone up (src/drive-app/city/driven.js).

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import { CELL, CELLS, GAP, room } from '../src/drive-app/city-streets.js';
import { areaOf, createWhole, latOf, lonOf, plain, readNames, tileX, tileY } from '../src/drive-app/city/area-rules.js';
import { createAreas } from '../src/drive-app/city/areas.js';
import { createDriven } from '../src/drive-app/city/driven.js';
import { cellAt, createLit, createStreets, gridAt, pack, unpack } from '../src/drive-app/city/uncover-rules.js';
import { mergePlayers } from '../worker/drive/accounts.js';
import { deedsBoard } from '../worker/drive/deeds.js';
import { drivenStreets, postStreets } from '../worker/drive/streets.js';
import { makeVisit } from '../worker/drive/visits.js';

// --- made-up map tiles --------------------------------------------------------------------------

const E = 4096, M = 111195;
// features: [ { type, properties, lines: [ [ [ lat, lon ] ] ] } ]
const layer = ( z, x, y, features ) => ( { extent: E, length: features.length, feature: i => ( { type: features[ i ].type ?? 1, properties: features[ i ].properties, loadGeometry: () => features[ i ].lines.map( line => line.map( ( [ lat, lon ] ) => ( { x: ( tileX( lon, z ) - x ) * E, y: ( tileY( lat, z ) - y ) * E } ) ) ) } ) } );
// A town, 6 km across, with two neighbourhoods 1.2 km apart in its middle, and nothing round it.
const HERE = { lat: 50, lon: 7 }, WEST = 7 - 600 / ( M * Math.cos( 50 * Math.PI / 180 ) ), EAST = 7 + 600 / ( M * Math.cos( 50 * Math.PI / 180 ) );
const box = ( lat, lon, r ) => { const a = r / M, b = a / Math.cos( lat * Math.PI / 180 ); return [ [ lat - a, lon - b ], [ lat - a, lon + b ], [ lat + a, lon + b ], [ lat + a, lon - b ], [ lat - a, lon - b ] ]; };
const above = JSON.stringify( [ [ { division_id: 'land', subtype: 'region', name: 'Landshire' }, { division_id: 'town', subtype: 'locality', name: 'Testham' } ] ] );
const middle = ( id, subtype, name, lat, lon ) => ( { properties: { id, subtype, '@name': name, wikidata: 'Q1', hierarchies: above }, lines: [ [ [ lat, lon ] ] ] } );
const divisions = ( z, x, y ) => ( {
	division: layer( z, x, y, [ middle( 'town', 'locality', 'Testham', 50, 7 ), middle( 'west', 'neighborhood', 'Westend', 50, WEST ), middle( 'east', 'neighborhood', 'Eastend', 50, EAST ), { ...middle( 'park', 'neighborhood', 'Sunny Trailer Park', 50, 7 ), properties: { id: 'park', subtype: 'neighborhood', '@name': 'Sunny Trailer Park' } } ].filter( one => { const [ lat, lon ] = one.lines[ 0 ][ 0 ]; return Math.floor( tileX( lon, z ) ) === x && Math.floor( tileY( lat, z ) ) === y; } ) ),
	division_area: layer( z, x, y, [ { type: 3, properties: { division_id: 'town', subtype: 'locality', '@name': 'Testham', class: 'land' }, lines: [ box( 50, 7, 3000 ) ] } ] ),
} );
// Its streets: one straight through both, 2.4 km from end to end.
const through = [ [ 50.0001, WEST - 0.0083 ], [ 50.0001, EAST + 0.0083 ] ];
const streets = ( z, x, y ) => ( { transportation: layer( z, x, y, [ { type: 2, properties: { class: 'minor' }, lines: [ through ] }, { type: 2, properties: { class: 'service' }, lines: [ through ] } ] ) } );
const read = async ( theme, z, x, y ) => theme === 'streets' ? streets( z, x, y ) : divisions( z, x, y );
const memory = () => { const kept = new Map(); return { get: key => kept.get( key ) ?? null, set: ( key, text ) => { kept.set( key, text ); return true; }, clear: () => kept.clear(), kept }; };
const settle = async () => { for ( let i = 0; i < 60; i ++ ) await new Promise( done => setTimeout( done, 1 ) ); };

describe( 'the areas', () => {

	test( 'a spot is in the neighbourhood it\'s nearest, the same however it\'s come to', async () => {

		const areas = createAreas( { read } );
		assert.equal( areas.at( 50, WEST ), null );
		assert.equal( areas.knows( 50, WEST ), false );
		await areas.near( 50, 7, 1000 );
		assert.equal( areas.knows( 50, WEST ), true );
		assert.deepEqual( areas.at( 50, WEST ), { id: 'west', name: 'Westend', town: { id: 'town', name: 'Testham' }, label: 'Westend, Testham' } );
		assert.equal( areas.at( 50, EAST ).id, 'east' );
		const other = createAreas( { read } );
		await other.near( 50.02, 7.03, 3000 );
		for ( const lon of [ WEST, EAST, 7.001, 6.999 ] ) assert.equal( other.at( 50, lon ).id, areas.at( 50, lon ).id );

	} );

	test( 'past its neighbourhoods a town is itself, in sides when it\'s far from the middle; the sea is nowhere', async () => {

		const areas = createAreas( { read } );
		await areas.near( 50, 7, 4000 );
		assert.deepEqual( [ areas.at( 50.02, 7 ).id, areas.at( 50.02, 7 ).label ], [ 'town.n', 'Testham (north), Landshire' ] );
		assert.equal( areas.at( 50.035, 7 ), null );

	} );

	test( 'names are ones the boards take', () => {

		assert.equal( plain( 'Saint-Germain-des-Prés' ), 'Saint-Germain-des-Prés' );
		assert.equal( plain( '<b>Zone</b> "7"' ), 'b Zone /b 7' );
		assert.ok( [ ...plain( 'x'.repeat( 90 ) ) ].length <= 36 );
		const { spots } = readNames( divisions( 12, Math.floor( tileX( WEST, 12 ) ), Math.floor( tileY( 50, 12 ) ) ), 12, Math.floor( tileX( WEST, 12 ) ), Math.floor( tileY( 50, 12 ) ) );
		assert.ok( ! spots.some( spot => /Trailer/.test( spot.name ) ) );
		assert.equal( areaOf( HERE, { spots: [], shapes: [] } ), null );
		assert.ok( Math.abs( latOf( tileY( 50, 9 ), 9 ) - 50 ) < 1e-9 && Math.abs( lonOf( tileX( 7, 9 ), 9 ) - 7 ) < 1e-9 );

	} );

	test( 'an area\'s percent is of all its streets, wherever they lie, and what\'s lit while they\'re read counts', async () => {

		const areas = createAreas( { read } ), lit = createLit( memory() );
		await areas.near( 50, 7, 1000 );
		const area = areas.at( 50, WEST );
		assert.equal( areas.whole( area ), null );
		const one = areas.whole( area, 50, WEST, lit );
		const spots = Array.from( { length: 20 }, ( _, i ) => gridAt( 50.0001, WEST + i * 0.0001, 90 ) );
		areas.light( spots );
		await settle();
		assert.equal( areas.held.length, 1 );
		// (Westend's half of the street.)
		assert.ok( Math.abs( one.whole.total - 1200 ) < 60, String( one.whole.total ) );
		assert.ok( one.whole.lit > 120 && one.whole.lit < 220, String( one.whole.lit ) );
		const was = one.whole.lit;
		areas.light( spots );
		assert.equal( one.whole.lit, was );

	} );

	test( 'a street crossing the one driven isn\'t lit with it', () => {

		const whole = createWhole( { id: 'a', gridOf: gridAt, isLit: () => false } ), at = 50 + 100 / M;
		whole.add( [ { ax: 7, ay: 50, bx: 7, by: at }, { ax: 7, ay: 50, bx: 7 + 100 / ( M * Math.cos( 50 * Math.PI / 180 ) ), by: 50 } ], () => 'a', () => true );
		for ( let d = 0; d < 100; d += 5 ) whole.light( gridAt( 50 + d / M, 7, 0 ) );
		assert.ok( Math.abs( whole.total - 200 ) < 1 );
		assert.ok( Math.abs( whole.lit - 100 ) < 1, String( whole.lit ) );

	} );

} );

describe( 'driven, not only lit', () => {

	const roads = [ [ [ 0, 0, 0, 1600 ], 10, 'street' ], [ [ 500, 0, 500, 1600 ], 4, 'street' ] ];
	const whereIs = ( east, north ) => ( { lat: 50 + north / M, lon: 7 + east / ( M * Math.cos( 50 * Math.PI / 180 ) ) } );

	test( 'flying over a street lights it but it\'s still to be driven, once; back lanes don\'t count', () => {

		const told = [], lit = createLit( memory() ), driven = createLit( memory() );
		const city = createStreets( { roads, whereIs, lit, areaOf: () => 'x', driven, onDriven: pieces => told.push( ...pieces ) } );
		for ( let n = 0; n <= 160; n += 10 ) city.fly( 0, n, 20, 100, 0 );
		assert.deepEqual( [ Math.round( city.all.lit ), told.length ], [ 160, 0 ] );
		for ( let n = 0; n <= 160; n += 4 ) { city.drive( 0, n, 0 ); city.drive( 50, n, 0 ); }
		assert.equal( Math.round( told.reduce( ( sum, piece ) => sum + piece.length, 0 ) ), 160 );
		for ( let n = 0; n <= 160; n += 4 ) city.drive( 0, n, 180 );
		assert.equal( Math.round( told.reduce( ( sum, piece ) => sum + piece.length, 0 ) ), 160 );

	} );

	test( 'more lit elsewhere, and the areas\' names, are taken up', () => {

		const lit = createLit( memory() ), city = createStreets( { roads, whereIs, lit, areaOf: () => 'x' } );
		for ( const { block, cell } of city.pieces.slice( 0, 3 ) ) lit.add( { block, cell } );
		const lighted = city.again( city.pieces.map( ( _, i ) => i < 5 ? 'one' : 'two' ) );
		assert.equal( lighted.length, 3 );
		assert.deepEqual( [ ...city.areas.keys() ].sort(), [ 'one', 'two' ] );
		assert.ok( city.areas.get( 'one' ).lit > 40 );
		assert.equal( city.again().length, 0 );

	} );

} );

// --- the Worker -----------------------------------------------------------------------------------

const PASS_SECRET = '1x0000000000000000000000000000000AA';
const T0 = Date.UTC( 2026, 11, 23, 12 ), MINUTE = 60000, DAY = 24 * 60 * MINUTE;
const kept = new Map();
globalThis.caches = { default: { match: async key => kept.get( key.url )?.clone(), put: async ( key, res ) => { kept.set( key.url, res ); }, delete: async key => kept.delete( key.url ) } };
const migrations = new URL( '../worker/drive/migrations/', import.meta.url );

function d1() {

	kept.clear();
	const db = new DatabaseSync( ':memory:' );
	for ( const file of readdirSync( migrations ).sort() ) db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) );
	const statement = ( sql, values = [] ) => ( {
		bind: ( ...bound ) => statement( sql, bound ),
		first: async () => db.prepare( sql ).get( ...values ) ?? null,
		all: async () => ( { results: db.prepare( sql ).all( ...values ) } ),
		run: async () => ( { meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } } ),
		any: async () => /^\s*(SELECT|WITH)/i.test( sql ) ? { results: db.prepare( sql ).all( ...values ), meta: { changes: 0 } } : { results: [], meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } },
	} );
	return { db, DB: { prepare: sql => statement( sql ), batch: async list => { const out = []; for ( const s of list ) out.push( await s.any() ); return out; } } };

}

let made = 0;
function player( { db } ) {

	made ++;
	const id = `RoadPlayer${ String( made ).padStart( 6, '0' ) }`, secret = String( made % 10 ).repeat( 32 );
	db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at, xp ) VALUES ( ?, ?, ?, ?, 0, 0, 0 )' ).run( id, `Driver ${ made }`, `driver${ made }`, createHash( 'sha256' ).update( secret ).digest( 'hex' ) );
	return { id, secret, name: `Driver ${ made }` };

}

const visitAt = at => makeVisit( { TURNSTILE_SECRET: PASS_SECRET }, at );
async function call( handler, path, base, now, body = null ) {

	const url = new URL( path, 'https://worlddrive.app' );
	const request = new Request( url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body ) } : {} );
	try {

		const res = await handler( { request, env: { DB: base.DB, TURNSTILE_SECRET: PASS_SECRET }, url, now, limits: { take: async () => ( { ok: true } ) } } );
		return { status: res.status, body: await res.json() };

	} catch ( err ) {

		if ( ! err.status ) throw err;
		return { status: err.status, body: { error: err.message, ...err.details } };

	}

}
const WESTEND = [ 'west', 'Westend, Testham' ], EASTEND = [ 'east', 'Eastend, Testham' ], TOWN = [ 'town', 'Testham' ];
const cells = ( from, n ) => pack( Array.from( { length: n }, ( _, i ) => from + i * 4 ) );
const post = ( base, me, visit, what, now ) => call( postStreets, '/api/streets', base, now, { id: me.id, secret: me.secret, visit, area: WESTEND, town: TOWN, ...what } );
const board = async ( base, query, now = T0 ) => ( await call( deedsBoard, `/api/deeds?${ new URLSearchParams( { kind: 'streets', ...query } ) }`, base, now ) ).body;
const names = async ( ...args ) => ( await board( ...args ) ).rows.map( row => [ row.rank, row.name, row.score ] );

describe( 'the Worker: /api/streets', () => {

	test( 'metres add up for the world, the town and the area; each piece of street counts once, ever', async () => {

		const base = d1(), a = player( base ), b = player( base ), visitA = await visitAt( T0 - 10 * MINUTE ), visitB = await visitAt( T0 - 10 * MINUTE );
		const first = await post( base, a, visitA, { metres: 1000, blocks: { '5470.4691': cells( 0, 100 ) } }, T0 );
		assert.deepEqual( first, { status: 200, body: { metres: 1000, week: { n: 1000, rank: 1 }, all: { n: 1000, rank: 1 }, area: { n: 1000, rank: 1 } } } );
		// Half of it again, a week on.
		const later = T0 + 7 * DAY, visitLater = await visitAt( later - MINUTE );
		assert.equal( ( await post( base, a, visitLater, { metres: 1000, blocks: { '5470.4691': cells( 200, 100 ) } }, later ) ).body.metres, 500 );
		assert.equal( ( await post( base, a, visitLater, { metres: 1000, blocks: { '5470.4691': cells( 0, 100 ) } }, later + MINUTE ) ).body.metres, 0 );
		await post( base, b, visitB, { area: EASTEND, metres: 1200, blocks: { '5470.4691': cells( 0, 100 ), '5470.4692': cells( 0, 20 ) } }, T0 );
		kept.clear();
		assert.deepEqual( await names( base, {}, later ), [ [ 1, a.name, 1500 ], [ 2, b.name, 1200 ] ] );
		assert.deepEqual( await names( base, { area: 'town' }, later ), [ [ 1, a.name, 1500 ], [ 2, b.name, 1200 ] ] );
		assert.deepEqual( await names( base, { area: 'east' }, later ), [ [ 1, b.name, 1200 ] ] );
		assert.deepEqual( await names( base, { period: 'week' }, later ), [ [ 1, a.name, 500 ] ] );
		const { me, rows } = await board( base, { area: 'west', id: a.id }, later );
		assert.deepEqual( [ me.rank, me.score, rows[ 0 ].place ], [ 1, 1500, 'Westend, Testham' ] );
		// The other boards have none of it.
		assert.equal( ( await board( base, { kind: 'tasks' } ) ).total, 0 );

	} );

	test( 'with no name for the area it\'s the world\'s alone; a name that can\'t be shown isn\'t', async () => {

		const base = d1(), a = player( base ), visit = await visitAt( T0 - 10 * MINUTE );
		assert.equal( ( await post( base, a, visit, { area: null, town: null, metres: 100, blocks: { '1.1': cells( 0, 10 ) } }, T0 ) ).body.area, null );
		assert.equal( ( await board( base, {} ) ).rows[ 0 ].place, 'Somewhere' );
		await post( base, a, visit, { area: [ 'west', '<b>!' ], town: null, metres: 100, blocks: { '1.2': cells( 0, 10 ) } }, T0 + MINUTE );
		assert.equal( ( await board( base, { area: 'west' }, T0 + MINUTE ) ).rows[ 0 ].place, 'Somewhere' );

	} );

	test( 'what was driven comes back on another device', async () => {

		const base = d1(), a = player( base ), b = player( base ), visit = await visitAt( T0 - 10 * MINUTE );
		await post( base, a, visit, { metres: 1000, blocks: { '5470.4691': cells( 0, 100 ), '7.7': cells( 8, 3 ) } }, T0 );
		const ask = ( me, blocks ) => call( drivenStreets, '/api/streets/driven', base, T0, { id: me.id, secret: me.secret, blocks } );
		assert.deepEqual( ( await ask( a, [ '7.7', '8.8' ] ) ).body, { blocks: { '7.7': cells( 8, 3 ) } } );
		assert.deepEqual( ( await ask( b, [ '7.7' ] ) ).body, { blocks: {} } );
		assert.equal( ( await ask( { ...a, secret: 'x'.repeat( 32 ) }, [ '7.7' ] ) ).status, 403 );
		for ( const blocks of [ [], [ 'x' ], 'x', Array( 17 ).fill( '7.7' ) ] ) assert.equal( ( await ask( a, blocks ) ).status, 400 );

	} );

	test( 'turned away: more than could be driven, odd numbers, no visit, someone else\'s, too soon', async () => {

		const base = d1(), a = player( base ), b = player( base ), visit = await visitAt( T0 ), one = { metres: 100, blocks: { '1.1': cells( 0, 10 ) } };
		for ( const [ change, status ] of [ [ { metres: 0 }, 400 ], [ { metres: '5' }, 400 ], [ { metres: 10 * CELL + 1 }, 400 ], [ { blocks: {} }, 400 ], [ { blocks: null }, 400 ], [ { blocks: { 'x': '1' } }, 400 ], [ { blocks: { '1.1': 5 } }, 400 ], [ { blocks: { '1.1': 'é' } }, 400 ],
			[ { metres: 5000, blocks: { '1.1': cells( 0, CELLS + 1 ) } }, 400 ], [ { blocks: Object.fromEntries( Array.from( { length: 7 }, ( _, i ) => [ `1.${ i }`, '1' ] ) ) }, 400 ], [ { area: 'west' }, 400 ], [ { area: [ 'a b', 'x' ] }, 400 ], [ { town: [ 'x' ] }, 400 ], [ { visit: 'nope' }, 403 ], [ { secret: 'x'.repeat( 32 ) }, 403 ] ] )
			assert.equal( ( await post( base, a, visit, { ...one, ...change }, T0 ) ).status, status, JSON.stringify( change ) );
		assert.equal( ( await post( base, a, visit, { metres: room( 5 ) + 100, blocks: { '1.1': cells( 0, 390 ) } }, T0 + 5000 ) ).status, 429 );
		// (The time for it's gone by: it's taken.)
		assert.equal( ( await post( base, a, visit, { metres: room( 5 ) + 100, blocks: { '1.1': cells( 0, 390 ) } }, T0 + 7000 ) ).status, 200 );
		assert.equal( ( await post( base, a, visit, one, T0 + 9000 ) ).status, 429 );
		assert.equal( ( await post( base, b, visit, one, T0 + 7000 + GAP * 1000 ) ).status, 403 );
		for ( const query of [ 'kind=streets&area=a%20b', 'kind=tasks&area=west', 'kind=toString' ] ) assert.equal( ( await call( deedsBoard, `/api/deeds?${ query }`, base, T0 ) ).status, 400, query );

	} );

	test( 'signing in folds two players into one, with no street counted twice', async () => {

		const base = d1(), a = player( base ), b = player( base ), visitA = await visitAt( T0 - MINUTE ), visitB = await visitAt( T0 - MINUTE );
		await post( base, a, visitA, { metres: 1000, blocks: { '1.1': cells( 0, 80 ), '2.2': cells( 0, 20 ) } }, T0 );
		await post( base, b, visitB, { metres: 1000, blocks: { '1.1': cells( 160, 100 ) } }, T0 );
		await mergePlayers( base.DB, a.id, b.id );
		kept.clear();
		assert.deepEqual( await names( base, { area: 'west' } ), [ [ 1, b.name, 1600 ] ] );
		const row = block => unpack( base.db.prepare( 'SELECT cells FROM city_streets WHERE player_id = ? AND block = ?' ).get( b.id, block ).cells ).size;
		assert.deepEqual( [ row( '1.1' ), row( '2.2' ) ], [ 140, 20 ] );
		assert.equal( base.db.prepare( 'SELECT COUNT(*) AS n FROM city_streets WHERE player_id = ?' ).get( a.id ).n, 0 );

	} );

} );

describe( 'the page', () => {

	const area = { id: 'west', name: 'Westend', label: 'Westend, Testham', town: { id: 'town', name: 'Testham' } };
	const run = ( from, n, block = '1.1' ) => Array.from( { length: n }, ( _, i ) => ( { block, cell: ( from + i ) * 4, length: 10 } ) );

	function page( t, answers = [] ) {

		t.mock.timers.enable( { apis: [ 'setTimeout', 'Date' ], now: T0 } );
		const store = new Map();
		globalThis.localStorage = { getItem: key => store.get( key ) ?? null, setItem: ( key, value ) => store.set( key, String( value ) ) };
		t.after( () => { delete globalThis.localStorage; } );
		const it = { player: { id: 'p', secret: 's' }, visit: 'v', posts: [], said: [], asked: [], found: [], forgot: 0, has: {} };
		it.make = ( who = () => it.player ) => {

			const driven = createDriven( { player: who, visit: () => it.visit, onPosted: ( answer, one ) => it.said.push( one.area?.[ 0 ] ?? null ),
				post: async body => { it.posts.push( { area: body.area?.[ 0 ] ?? null, metres: body.metres, cells: Object.values( body.blocks ).reduce( ( sum, text ) => sum + unpack( text ).size, 0 ), town: body.town?.[ 0 ] ?? null } ); return answers.shift() ?? { ok: true, status: 200, body: {} }; },
				ask: async ( who, blocks ) => { it.asked.push( [ who.id, ...blocks ] ); return { ok: true, status: 200, body: { blocks: Object.fromEntries( blocks.filter( block => it.has[ block ] ).map( block => [ block, it.has[ block ] ] ) ) } }; } } );
			driven.listen( { forget: () => { it.forgot ++; }, onDriven: found => it.found.push( ...found ) } );
			driven.changed();
			return driven;

		};
		it.wait = async ms => { t.mock.timers.tick( ms ); for ( let i = 0; i < 10; i ++ ) await new Promise( done => setImmediate( done ) ); };
		return it;

	}

	test( 'what\'s driven goes up together every half a minute, an area at a time', async t => {

		const it = page( t ), driven = it.make();
		driven.drove( area, run( 0, 10 ) );
		await it.wait( 10000 );
		driven.drove( area, run( 10, 10 ) );
		driven.drove( null, run( 50, 5 ) );
		assert.equal( it.posts.length, 0 );
		await it.wait( 21000 );
		await it.wait( 31000 );
		await it.wait( 31000 );
		assert.deepEqual( it.posts, [ { area: 'west', metres: 200, cells: 20, town: 'town' }, { area: null, metres: 50, cells: 5, town: null } ] );
		assert.deepEqual( it.said, [ 'west', null ] );

	} );

	test( 'a long drive is cut into posts the Worker takes, and none is lost over a reload with no nickname', async t => {

		const it = page( t );
		const first = it.make( () => null );
		first.drove( area, run( 0, CELLS + 100 ) );
		first.drove( area, Array.from( { length: 8 }, ( _, i ) => ( { block: `2.${ i }`, cell: 4, length: 10 } ) ) );
		first.keep();
		it.make();
		for ( let i = 0; i < 6; i ++ ) await it.wait( 31000 );
		assert.equal( it.posts.reduce( ( sum, one ) => sum + one.cells, 0 ), CELLS + 108 );
		assert.equal( Math.round( it.posts.reduce( ( sum, one ) => sum + one.metres, 0 ) ), ( CELLS + 108 ) * 10 );
		assert.ok( it.posts.every( one => one.cells <= CELLS && one.metres <= one.cells * CELL ) );
		assert.equal( it.forgot, 0 );

	} );

	test( 'told to wait, it waits; not taken, it\'s kept; a post that can\'t ever be is let go', async t => {

		const it = page( t, [ { ok: false, status: 429, retryAfter: 40 }, { ok: false, status: 0 }, { ok: false, status: 400 } ] ), driven = it.make();
		driven.drove( area, run( 0, 10 ) );
		await it.wait( 31000 );
		assert.equal( it.posts.length, 1 );
		await it.wait( 35000 );
		assert.equal( it.posts.length, 1 );
		await it.wait( 10000 );
		assert.equal( it.posts.length, 2 );
		await it.wait( 61000 );
		assert.equal( it.posts.length, 3 );
		await it.wait( 200000 );
		assert.equal( it.posts.length, 3 );
		assert.deepEqual( JSON.parse( localStorage.getItem( 'world-drive.city-streets' ) ).posts, [] );

	} );

	test( 'the streets driven on another device are asked for once, and again for another player', async t => {

		const it = page( t );
		it.has = { '1.1': cells( 0, 3 ) };
		const driven = it.make();
		driven.want( [ '1.1', '1.2' ] );
		driven.want( [ '1.1' ] );
		await it.wait( 0 );
		assert.deepEqual( it.asked, [ [ 'p', '1.1', '1.2' ] ] );
		assert.deepEqual( it.found.map( ( [ block, set ] ) => [ block, set.size ] ), [ [ '1.1', 3 ] ] );
		it.player = { id: 'q', secret: 's' };
		driven.changed();
		await it.wait( 0 );
		assert.equal( it.forgot, 1 );
		assert.deepEqual( it.asked.at( - 1 ), [ 'q', '1.1', '1.2' ] );

	} );

	test( 'a cell is the same by its row and column as by its block', () => {

		const { block } = cellAt( 49.28, - 123.1, 40 ), { y, x } = gridAt( 49.28, - 123.1, 40 );
		assert.equal( block, `${ Math.floor( y / 256 ) }.${ Math.floor( x / 256 ) }` );

	} );

} );
