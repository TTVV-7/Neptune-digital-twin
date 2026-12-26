// npm run test:city-deeds: City Drive's task and landmark boards (docs/world-drive.md, "The
// leaderboard"): POST and GET /api/deeds over node's SQLite with the Worker's own migrations, City
// Drive's scores on the board for all worlds, and the page's side, which keeps what's been done till
// it's gone up (src/drive-app/city/deeds.js).

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import { GAP, MOST, room } from '../src/drive-app/city-deeds.js';
import { createDeeds } from '../src/drive-app/city/deeds.js';
import { mergePlayers } from '../worker/drive/accounts.js';
import { deedsBoard, postDeeds } from '../worker/drive/deeds.js';
import { leaderboard, postScore } from '../worker/drive/scores.js';
import { makeVisit } from '../worker/drive/visits.js';

const PASS_SECRET = '1x0000000000000000000000000000000AA';
const T0 = Date.UTC( 2026, 11, 23, 12 ), MINUTE = 60000, DAY = 24 * 60 * MINUTE;
const NEW_YORK = 'Times Square (City Drive)', PARIS = 'Paris (City Drive)';
const kept = new Map();
globalThis.caches = { default: { match: async key => kept.get( key.url )?.clone(), put: async ( key, res ) => { kept.set( key.url, res ); }, delete: async key => kept.delete( key.url ) } };
const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
const files = readdirSync( migrations ).sort();
const apply = ( db, list ) => { for ( const file of list ) db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) ); };

function d1() {

	kept.clear();
	const db = new DatabaseSync( ':memory:' );
	apply( db, files );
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
	const id = `DeedPlayer${ String( made ).padStart( 6, '0' ) }`, secret = String( made % 10 ).repeat( 32 );
	db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at, xp ) VALUES ( ?, ?, ?, ?, 0, 0, 0 )' ).run( id, `Finder ${ made }`, `finder${ made }`, createHash( 'sha256' ).update( secret ).digest( 'hex' ) );
	return { id, secret, name: `Finder ${ made }` };

}

const visitAt = at => makeVisit( { TURNSTILE_SECRET: PASS_SECRET }, at );
const env = base => ( { DB: base.DB, TURNSTILE_SECRET: PASS_SECRET } );
async function call( handler, path, base, now, body = null ) {

	const url = new URL( path, 'https://worlddrive.app' );
	const request = new Request( url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body ) } : {} );
	try {

		const res = await handler( { request, env: env( base ), url, now, limits: { take: async () => ( { ok: true } ) } } );
		return { status: res.status, body: await res.json() };

	} catch ( err ) {

		if ( ! err.status ) throw err;
		return { status: err.status, body: { error: err.message } };

	}

}
const post = ( base, me, visit, what, now ) => call( postDeeds, '/api/deeds', base, now, { id: me.id, secret: me.secret, visit, place: NEW_YORK, ...what } );
const board = async ( base, query, now = T0 ) => ( await call( deedsBoard, `/api/deeds?${ new URLSearchParams( query ) }`, base, now ) ).body;
const names = async ( ...args ) => ( await board( ...args ) ).rows.map( row => [ row.rank, row.name, row.score ] );

describe( 'the Worker: /api/deeds', () => {

	test( 'tasks add up, today, this week and all time, everywhere and at each place', async () => {

		const base = d1(), a = player( base ), b = player( base ), visitA = await visitAt( T0 - 10 * MINUTE ), visitB = await visitAt( T0 - 10 * MINUTE );
		assert.deepEqual( ( await post( base, a, visitA, { tasks: 3 }, T0 ) ).body, { taken: { tasks: 3, landmarks: [] }, tasks: { week: { n: 3, rank: 1 }, all: { n: 3, rank: 1 } }, landmarks: { week: { n: 0, rank: null }, all: { n: 0, rank: null } } } );
		assert.deepEqual( await names( base, { kind: 'tasks', period: 'today' } ), [ [ 1, a.name, 3 ] ] );
		assert.equal( ( await post( base, b, visitB, { tasks: 4 }, T0 + 1 ) ).body.tasks.week.rank, 1 );
		assert.equal( ( await post( base, a, visitA, { tasks: 2, place: PARIS }, T0 + MINUTE ) ).body.tasks.week.rank, 1 );
		assert.deepEqual( await names( base, { kind: 'tasks', period: 'week' }, T0 + MINUTE ), [ [ 1, a.name, 5 ], [ 2, b.name, 4 ] ] );
		assert.deepEqual( await names( base, { kind: 'tasks', period: 'all', place: NEW_YORK }, T0 + MINUTE ), [ [ 1, b.name, 4 ], [ 2, a.name, 3 ] ] );
		const later = T0 + 7 * DAY;
		assert.equal( ( await board( base, { kind: 'tasks', period: 'week' }, later ) ).total, 0 );
		const all = await board( base, { kind: 'tasks', period: 'all', id: b.id }, later );
		assert.deepEqual( [ all.total, all.me.rank, all.me.score, all.rows[ 0 ].place ], [ 2, 2, 4, PARIS ] );

	} );

	test( 'a landmark counts once a player, ever; its name shows unless it can\'t', async () => {

		const base = d1(), a = player( base ), visit = await visitAt( T0 - 10 * MINUTE );
		const first = await post( base, a, visit, { landmarks: [ [ 7, 'Brooklyn Bridge' ], [ 8, 'St. Paul\'s Chapel' ] ] }, T0 );
		assert.deepEqual( [ first.body.taken.landmarks, first.body.landmarks.all ], [ [ 7, 8 ], { n: 2, rank: 1 } ] );
		assert.equal( ( await board( base, { kind: 'landmarks' } ) ).rows[ 0 ].latest, 'St. Paul\'s Chapel' );
		const again = await post( base, a, visit, { landmarks: [ [ 7, 'Brooklyn Bridge' ], [ 9, '<b>!' ] ] }, T0 + MINUTE );
		assert.deepEqual( [ again.body.taken.landmarks, again.body.landmarks.all.n ], [ [ 7, 9 ], 3 ] );
		assert.equal( ( await board( base, { kind: 'landmarks' }, T0 + MINUTE ) ).rows[ 0 ].latest, '' );
		assert.equal( ( await board( base, { kind: 'tasks' } ) ).total, 0 );

	} );

	test( 'no more than could have been done in the time, and the rest is left for the next', async () => {

		const base = d1(), a = player( base ), visit = await visitAt( T0 );
		const many = Array.from( { length: MOST.landmarks }, ( _, i ) => [ i + 1, `Place ${ i }` ] );
		const { taken } = ( await post( base, a, visit, { tasks: 50, landmarks: many }, T0 + 12000 ) ).body;
		assert.deepEqual( [ taken.tasks, taken.landmarks.length ], [ room( 12 ).tasks, room( 12 ).landmarks ] );
		assert.equal( taken.tasks, 5 );

	} );

	test( 'turned away: odd numbers, another world, no visit, someone else\'s, too soon', async () => {

		const base = d1(), a = player( base ), b = player( base ), visit = await visitAt( T0 );
		for ( const [ change, status ] of [ [ { tasks: 0 }, 400 ], [ { tasks: - 1 }, 400 ], [ { tasks: 1.5 }, 400 ], [ { tasks: 51 }, 400 ], [ { tasks: '3' }, 400 ], [ { landmarks: [ [ 'x', 'y' ] ] }, 400 ], [ { landmarks: [ 4 ] }, 400 ], [ { landmarks: {} }, 400 ], [ { place: 'Tycho crater (Moon)' }, 400 ], [ { place: 5 }, 400 ], [ { visit: 'nope' }, 403 ], [ { secret: 'x'.repeat( 32 ) }, 403 ] ] ) assert.equal( ( await post( base, a, visit, { tasks: 1, ...change }, T0 ) ).status, status, JSON.stringify( change ) );
		assert.equal( ( await post( base, a, visit, { tasks: 1 }, T0 ) ).status, 200 );
		assert.equal( ( await post( base, a, visit, { tasks: 1 }, T0 + 1000 ) ).status, 429 );
		assert.equal( ( await post( base, b, visit, { tasks: 1 }, T0 + GAP * 1000 ) ).status, 403 );
		for ( const query of [ 'kind=wins', 'kind=tasks&period=year', 'kind=tasks&id=x', '' ] ) assert.equal( ( await call( deedsBoard, `/api/deeds?${ query }`, base, T0 ) ).status, 400, query );

	} );

	test( 'signing in folds two players into one: the more tasks, and all of both\'s landmarks', async () => {

		const base = d1(), a = player( base ), b = player( base ), visitA = await visitAt( T0 - MINUTE ), visitB = await visitAt( T0 - MINUTE );
		await post( base, a, visitA, { tasks: 6, landmarks: [ [ 1, 'One' ], [ 2, 'Two' ] ] }, T0 );
		await post( base, b, visitB, { tasks: 4, landmarks: [ [ 2, 'Two' ], [ 3, 'Three' ] ] }, T0 );
		await mergePlayers( base.DB, a.id, b.id );
		kept.clear();
		assert.deepEqual( await names( base, { kind: 'tasks' } ), [ [ 1, b.name, 6 ] ] );
		assert.deepEqual( await names( base, { kind: 'landmarks' } ), [ [ 1, b.name, 3 ] ] );

	} );

} );

describe( 'the board for all worlds', () => {

	test( 'a run in City Drive goes on it, on City Drive\'s and on its place\'s, and stands by it', async () => {

		const base = d1(), a = player( base ), b = player( base );
		const run = ( me, visit, score, place, now ) => call( postScore, '/api/score', base, now, { id: me.id, secret: me.secret, visit, score, tricks: 'Backflip!', place, vehicle: 'go-kart', airTime: 1, runSeconds: 60 } );
		await run( a, await visitAt( T0 - 10 * MINUTE ), 9000, 'Tycho crater (Moon)', T0 );
		assert.deepEqual( ( await run( b, await visitAt( T0 - 10 * MINUTE ), 5000, NEW_YORK, T0 ) ).body.today, { best: 5000, rank: 2, isNewBest: true } );
		const on = async query => ( await call( leaderboard, `/api/leaderboard?${ query }`, base, T0 ) ).body.rows.map( row => [ row.name, row.world ] );
		assert.deepEqual( await on( 'period=today' ), [ [ a.name, 'moon' ], [ b.name, 'city' ] ] );
		assert.deepEqual( await on( 'period=today&world=city' ), [ [ b.name, 'city' ] ] );
		assert.deepEqual( await on( 'period=today&world=earth' ), [] );

	} );

	test( 'City Drive\'s bests from before go on it, where they beat the player\'s own', () => {

		const db = new DatabaseSync( ':memory:' ), at = files.indexOf( '0039_city_deeds.sql' );
		apply( db, files.slice( 0, at ) );
		for ( const id of [ 'a', 'b', 'c' ] ) db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at ) VALUES ( ?1, ?1, ?1, ?1, 0, 0 )' ).run( id );
		const best = ( id, period, key, score, place ) => db.prepare( 'INSERT INTO best_scores ( player_id, period, place_key, score, tricks, place, vehicle, air_time, created_at ) VALUES ( ?, ?, ?, ?, \'Backflip!\', ?, \'go-kart\', 1, 5 )' ).run( id, period, key, score, place );
		best( 'a', 'all', '', 900, 'Furka Pass' );
		best( 'a', 'all', '@city', 500, PARIS );
		best( 'b', 'all', '', 100, 'Furka Pass' );
		best( 'b', 'all', '@city', 700, PARIS );
		best( 'c', 'week:2026-12-21', '@city', 300, PARIS );
		apply( db, files.slice( at ) );
		assert.deepEqual( db.prepare( 'SELECT player_id, period, score, place FROM best_scores WHERE place_key = \'\' ORDER BY player_id' ).all().map( row => Object.values( row ) ), [ [ 'a', 'all', 900, 'Furka Pass' ], [ 'b', 'all', 700, PARIS ], [ 'c', 'week:2026-12-21', 300, PARIS ] ] );
		assert.equal( db.prepare( 'SELECT COUNT(*) AS n FROM best_scores WHERE place_key = \'@city\'' ).get().n, 3 );

	} );

} );

describe( 'the page', () => {

	function page( t, answers = [] ) {

		t.mock.timers.enable( { apis: [ 'setTimeout', 'Date' ], now: T0 } );
		const store = new Map();
		globalThis.localStorage = { getItem: key => store.get( key ) ?? null, setItem: ( key, value ) => store.set( key, String( value ) ) };
		t.after( () => { delete globalThis.localStorage; } );
		const it = { player: { id: 'p', secret: 's' }, visit: 'v', place: NEW_YORK, posts: [], said: [] };
		it.make = () => createDeeds( { player: () => it.player, visit: () => it.visit, place: () => it.place, onPosted: answer => it.said.push( answer ), post: async body => {

			it.posts.push( [ body.place, body.tasks, body.landmarks.map( one => one[ 0 ] ) ] );
			return answers.shift() ?? { ok: true, status: 200, body: { taken: { tasks: body.tasks, landmarks: body.landmarks.map( one => one[ 0 ] ) } } };

		} } );
		it.wait = async ms => { t.mock.timers.tick( ms ); for ( let i = 0; i < 10; i ++ ) await new Promise( done => setImmediate( done ) ); };
		return it;

	}

	test( 'what\'s done goes up together, a place at a time, and only once', async t => {

		const it = page( t ), deeds = it.make();
		deeds.task();
		deeds.task();
		deeds.landmark( { id: 7, name: 'Brooklyn Bridge' } );
		assert.equal( deeds.counted( 7 ), true );
		assert.equal( deeds.counted( 8 ), false );
		it.place = PARIS;
		deeds.task();
		await it.wait( 2000 );
		await it.wait( 12000 );
		await it.wait( 60000 );
		assert.deepEqual( it.posts, [ [ NEW_YORK, 2, [ 7 ] ], [ PARIS, 1, [] ] ] );
		assert.equal( it.said.length, 2 );
		// Remembered by the next page; someone else driving here can find it for themselves.
		assert.equal( it.make().counted( 7 ), true );
		it.player = { id: 'q', secret: 's' };
		assert.equal( it.make().counted( 7 ), false );

	} );

	test( 'with no nickname yet it waits, over a reload too, and goes up once there\'s one', async t => {

		const it = page( t );
		it.player = null;
		it.make().task();
		await it.wait( 60000 );
		assert.deepEqual( it.posts, [] );
		it.player = { id: 'p', secret: 's' };
		it.make().changed();
		await it.wait( 2000 );
		assert.deepEqual( it.posts, [ [ NEW_YORK, 1, [] ] ] );

	} );

	test( 'what wasn\'t taken goes again; told to wait, it waits; a visit run out stops it', async t => {

		const it = page( t, [ { ok: true, status: 200, body: { taken: { tasks: 1, landmarks: [] } } }, { ok: false, status: 429, retryAfter: 30, body: {} }, { ok: false, status: 0, body: {} }, { ok: false, status: 403, body: { reason: 'visit' } } ] ), deeds = it.make();
		deeds.task();
		deeds.task();
		await it.wait( 2000 );
		await it.wait( 12000 );
		assert.deepEqual( it.posts.map( one => one[ 1 ] ), [ 2, 1 ] );
		await it.wait( 20000 );
		assert.equal( it.posts.length, 2 );
		await it.wait( 11000 );
		assert.equal( it.posts.length, 3 );
		await it.wait( 31000 );
		assert.equal( it.posts.length, 4 );
		deeds.task();
		await it.wait( 60000 );
		assert.equal( it.posts.length, 4 );
		it.visit = 'another';
		deeds.changed();
		await it.wait( 2000 );
		assert.deepEqual( it.posts.at( - 1 ), [ NEW_YORK, 2, [] ] );

	} );

} );
