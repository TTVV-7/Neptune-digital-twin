// npm run test:drive-friends: friends (worker/drive/friends.js) against the real Worker (`wrangler dev`) and
// its rooms, with drivers over WebSockets as pages open them: asking, saying yes, both asking, turning down,
// taking back, letting go; who's told where whom is driving (friends only, and only where the room says they
// really are); a car alone in its room asked where it's got to; how often the rooms are asked; the most
// friends; and one player's friends given to another (mergeFriends), on Node's own SQLite.
// TEST_DRIVE_WORKER_PORT picks the port.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { after, before, test } from 'node:test';
import { CITY_AREA, PAGE_PROTOCOLS, cellOf, packState, toEcef } from '../src/drive-app/live-protocol.js';
import { FRIENDS_MOST, GONE_MS, mergeFriends } from '../worker/drive/friends.js';
import { makeVisit } from '../worker/drive/visits.js';
import { startWorker } from './worker-harness.mjs';

const WebSocket = createRequire( import.meta.url )( 'ws' );
const PORT = Number( process.env.TEST_DRIVE_WORKER_PORT ) || 9271;
const SECRET = '1x0000000000000000000000000000000AA';
const PLACE = { name: 'Times Square', lat: 40.758, lon: - 73.9855, height: 0, city: true };
const ROOM = cellOf( PLACE.lat, PLACE.lon, 'earth', CITY_AREA );
let server, ann, ben, cat;
// (Each ask a little later than the last, so the rooms may be asked again: friends.js's WHERE_GAP.)
let clock = Date.now();
const sockets = [];

async function post( path, body, time = clock ) {

	const res = await fetch( server.base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: server.base, 'X-Test-Time': String( time ) }, body: JSON.stringify( body ) } );
	return { status: res.status, body: await res.json() };

}

const token = () => makeVisit( { TURNSTILE_SECRET: SECRET }, Date.now() );

async function player( name ) {

	const { status, body } = await post( '/api/player', { name, visit: await token() } );
	assert.equal( status, 201, JSON.stringify( body ) );
	return { ...body, me: { id: body.id, secret: body.secret } };

}

const list = async ( who, { room = null, where = false, later = 6000 } = {} ) => {

	clock += later;
	const { status, body } = await post( '/api/friends', { ...who.me, room, where } );
	assert.equal( status, 200, JSON.stringify( body ) );
	return body;

};
const add = ( who, name ) => post( '/api/friends/add', { ...who.me, name } );
const remove = ( who, name ) => post( '/api/friends/remove', { ...who.me, name } );

async function drive( who, room, place = PLACE ) {

	const ws = new WebSocket( `${ server.base.replace( 'http', 'ws' ) }/api/live?room=${ encodeURIComponent( room ) }`, [ ...PAGE_PROTOCOLS, await token() ], { origin: server.base } );
	const heard = [];
	sockets.push( ws );
	ws.on( 'message', data => { try { heard.push( JSON.parse( String( data ) ) ); } catch { /* a keepalive's */ } } );
	await new Promise( ( done, fail ) => { ws.on( 'open', done ); ws.on( 'error', fail ); } );
	ws.send( JSON.stringify( { t: 'hello', player: who?.me ?? null, vehicle: 'go-kart', look: {}, place, away: false } ) );
	const until = async test => { for ( let i = 0; i < 200 && ! heard.some( test ); i ++ ) await new Promise( done => setTimeout( done, 25 ) ); assert.ok( heard.some( test ) ); };
	await until( m => m.t === 'welcome' );
	return { ws, heard, until, say: m => ws.send( JSON.stringify( m ) ), leave: () => new Promise( done => { ws.on( 'close', done ); ws.close(); } ) };

}

before( async () => {

	server = await startWorker( { port: PORT, config: 'wrangler.drive.jsonc', vars: { GOOGLE_MAPS_API_KEY: '', GOOGLE_CLIENT_ID: '', TURNSTILE_SECRET: SECRET, NAMES_PER_VISITOR_DAILY: '1000', FRIENDS_PER_VISITOR_DAILY: '1000', TEST_CLOCK: 'header' } } );
	[ ann, ben, cat ] = [ await player( 'Ann' ), await player( 'Ben Two' ), await player( 'Cat' ) ];

} );

after( () => {

	for ( const ws of sockets ) ws.terminate();
	server?.stop();

} );

test( 'asking: by nickname however it\'s typed; seen by the one asked; nobody of that name, yourself, or a wrong secret turned away', async () => {

	assert.deepEqual( ( await add( ann, ' ben  TWO ' ) ).body, { name: 'Ben Two', friends: false } );
	assert.deepEqual( await list( ann ), { friends: [], asked: [], sent: [ 'Ben Two' ] } );
	assert.deepEqual( await list( ben ), { friends: [], asked: [ 'Ann' ], sent: [] } );
	assert.equal( ( await add( ann, 'Nobody At All' ) ).status, 404 );
	assert.equal( ( await add( ann, '' ) ).status, 404 );
	assert.equal( ( await add( ann, 'Ann' ) ).status, 400 );
	assert.equal( ( await post( '/api/friends', { id: ann.id, secret: ben.secret, room: null } ) ).status, 403 );
	assert.equal( ( await post( '/api/friends', { ...ann.me, room: 'nowhere' } ) ).status, 400 );

} );

test( 'only once they\'ve said yes is either told where the other is, and exactly where only when asked', async () => {

	const car = await drive( ben, ROOM );
	await list( ben, { room: ROOM } );
	assert.deepEqual( ( await list( ann, { where: true } ) ).friends, [], 'asked, not friends: nothing said' );
	assert.deepEqual( ( await add( ben, 'Ann' ) ).body, { name: 'Ann', friends: true } );
	await list( ben, { room: ROOM } );
	assert.deepEqual( ( await list( ann ) ).friends, [ { name: 'Ben Two', room: ROOM } ] );
	const [ found ] = ( await list( ann, { where: true } ) ).friends;
	assert.deepEqual( [ found.at.away, found.at.world, found.at.place.name, found.at.place.city, found.at.s ], [ false, 'earth', 'Times Square', true, null ] );
	// Alone, his page is asked where he's driven to; nobody else is told, and Ann is the next time.
	await car.until( m => m.t === 'where' );
	const s = packState( toEcef( 40.765, - 73.98, 0 ), { x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 0 }, 128 );
	car.say( { t: 'at', s } );
	await new Promise( done => setTimeout( done, 300 ) );
	assert.deepEqual( ( await list( ann, { where: true } ) ).friends[ 0 ].at.s, s );
	// Asked again too soon: that he's driving, and no asking of his room.
	assert.deepEqual( ( await list( ann, { where: true, later: 1000 } ) ).friends, [ { name: 'Ben Two', room: ROOM } ] );
	const other = await drive( null, ROOM );
	assert.equal( other.heard.find( m => m.t === 'welcome' ).players[ 0 ].s, null );
	await other.leave();
	// Someone who's nobody's friend is told nothing.
	assert.deepEqual( await list( cat, { where: true } ), { friends: [], asked: [], sent: [] } );
	// Gone from the room, though his page's last word was that he was in it: not driving.
	await car.leave();
	assert.deepEqual( ( await list( ann, { where: true } ) ).friends, [ { name: 'Ben Two', room: null } ] );
	assert.deepEqual( ( await list( ann ) ).friends, [ { name: 'Ben Two', room: null } ] );

} );

test( 'a page with nothing to say for a while has gone, and one in no room isn\'t driving', async () => {

	await list( ben, { room: 'party:ABCDEF' } ).catch( () => {} );
	await list( ben, { room: ROOM } );
	assert.equal( ( await list( ann ) ).friends[ 0 ].room, ROOM );
	assert.equal( ( await list( ann, { later: GONE_MS } ) ).friends[ 0 ].room, null );
	await list( ben, { room: ROOM } );
	await list( ben );
	assert.equal( ( await list( ann ) ).friends[ 0 ].room, null );

} );

test( 'turned down, the one who asked isn\'t told and can\'t ask again; the other still can; and friends can be let go', async () => {

	await add( cat, 'Ann' );
	assert.deepEqual( ( await list( ann ) ).asked, [ 'Cat' ] );
	await remove( ann, 'Cat' );
	assert.deepEqual( ( await list( ann ) ).asked, [] );
	assert.deepEqual( ( await list( cat ) ).sent, [ 'Ann' ] );
	await add( cat, 'Ann' );
	assert.deepEqual( ( await list( ann ) ).asked, [] );
	await remove( cat, 'Ann' );
	assert.deepEqual( ( await list( cat ) ).sent, [] );
	await add( cat, 'Ann' );
	assert.deepEqual( ( await list( ann ) ).asked, [], 'taken back and asked again: still turned down' );
	assert.equal( ( await add( ann, 'Cat' ) ).body.friends, true, 'and yet Ann may' );
	assert.deepEqual( ( await list( cat ) ).friends.map( f => f.name ), [ 'Ann' ] );
	await remove( cat, 'Ann' );
	assert.deepEqual( ( await list( ann ) ).friends.map( f => f.name ), [ 'Ben Two' ] );
	// Turned down and taken back, then asked by the one who turned them down: asked, not friends unasked.
	await add( cat, 'Ann' ), await remove( ann, 'Cat' ), await remove( cat, 'Ann' );
	assert.equal( ( await add( ann, 'Cat' ) ).body.friends, false );
	assert.deepEqual( ( await list( cat ) ).asked, [ 'Ann' ] );
	await remove( ann, 'Cat' );

} );

test( `${ FRIENDS_MOST } friends at most, those asked among them`, async () => {

	server.d1( `INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at ) WITH RECURSIVE n ( i ) AS ( SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ${ FRIENDS_MOST } ) SELECT printf( 'filler%010d', i ), 'Buddy' || i, 'buddy' || i, 'x' || i, 0, 0 FROM n` );
	server.d1( `INSERT INTO friends ( from_id, to_id, state, created_at ) SELECT '${ cat.id }', id, 0, 0 FROM players WHERE id LIKE 'filler%'` );
	assert.equal( ( await add( cat, 'Ann' ) ).status, 409 );
	assert.equal( ( await add( cat, 'Buddy3' ) ).status, 200, 'one asked already' );

} );

test( 'one player\'s friends given to another as an account\'s two are made one', () => {

	const db = new DatabaseSync( ':memory:' );
	db.exec( 'CREATE TABLE players ( id TEXT PRIMARY KEY )' );
	db.exec( readFileSync( new URL( '../worker/drive/migrations/0041_friends.sql', import.meta.url ), 'utf8' ) );
	for ( const id of 'abcdefg' ) db.prepare( 'INSERT INTO players VALUES ( ? )' ).run( id );
	// a (going) into b (staying): each other; c both know, b only asked; d a's; e asked a; f turned a down, and knows b.
	for ( const [ from, to, state ] of [ [ 'a', 'b', 1 ], [ 'a', 'c', 1 ], [ 'c', 'b', 0 ], [ 'd', 'a', 1 ], [ 'e', 'a', 0 ], [ 'a', 'f', 2 ], [ 'f', 'b', 1 ], [ 'c', 'g', 1 ] ] ) db.prepare( 'INSERT INTO friends VALUES ( ?, ?, ?, 5 )' ).run( from, to, state );
	const d1 = { prepare: sql => ( { bind: ( ...values ) => () => db.prepare( sql ).run( ...values ) } ) };
	for ( const run of mergeFriends( d1, 'a', 'b' ) ) run();
	db.exec( 'PRAGMA foreign_keys = ON' );
	db.prepare( 'DELETE FROM players WHERE id = ?' ).run( 'a' );
	assert.deepEqual( db.prepare( 'SELECT from_id || to_id || state AS row FROM friends ORDER BY 1' ).all().map( r => r.row ), [ 'cb1', 'cg1', 'db1', 'eb0', 'fb1' ] );

} );
