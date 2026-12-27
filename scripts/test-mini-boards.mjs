// npm run test:mini-boards: the mini games' all-time boards (docs/world-drive.md, "The mini games'
// boards"): GET and POST /api/mini-board over node's SQLite with the Worker's own migrations, as D1
// runs them, and the page's side of a Ceres best (mini-scores.js).

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, test } from 'node:test';
import { createHash } from 'node:crypto';
import { MATCH_SECONDS, MINI_GAMES, miniScore } from '../src/drive-app/mini-games.js';
import { MATCH } from '../src/drive-app/ball-match.js';
import { GAP, miniBoard, postMini } from '../worker/drive/mini-boards.js';
import { makeVisit } from '../worker/drive/visits.js';
import { CARS, JOBS, rigOf, takeOf, CREW, GADGETS, mostOf, UPGRADES } from '../src/drive-app/heist/highway/jobs.js';
import { play } from './highway-robot.mjs';

const DIR = new URL( '../worker/drive/migrations/', import.meta.url );

function d1() {

	const sql = new DatabaseSync( ':memory:' );
	for ( const file of readdirSync( DIR ).sort() ) sql.exec( readFileSync( new URL( file, DIR ), 'utf8' ) );
	const run = ( text, args ) => {

		const statement = sql.prepare( text );
		if ( /^\s*(SELECT|WITH)/i.test( text ) ) return { results: statement.all( ...args ), meta: { changes: 0 } };
		const done = statement.run( ...args );
		return { results: [], meta: { changes: Number( done.changes ) } };

	};
	const prepare = text => {

		let args = [];
		const one = { bind: ( ...values ) => { args = values; return one; }, all: async () => run( text, args ), run: async () => run( text, args ), first: async () => run( text, args ).results[ 0 ] ?? null, now: () => run( text, args ) };
		return one;

	};
	return { sql, prepare, batch: async statements => statements.map( statement => statement.now() ) };

}

const kept = new Map();
globalThis.caches = { default: {
	match: async request => kept.get( request.url )?.clone(),
	put: async ( request, response ) => { kept.set( request.url, response ); },
	delete: async request => kept.delete( request.url ),
} };

const NOW = Date.UTC( 2026, 11, 25, 12 );
const id = n => `MiniPlayer${ String( n ).padStart( 6, '0' ) }`;
const secret = 'b'.repeat( 32 );
let db, env;

function player( n, name, { account = null, tallies = '{}', xp = 0 } = {} ) {

	if ( account !== null ) db.sql.prepare( 'INSERT OR IGNORE INTO accounts ( id, google_sub, email, name, created_at, last_login_at ) VALUES ( ?, ?, ?, ?, ?, ? )' ).run( account, `g${ account }`, `p${ account }@example.com`, 'A', NOW, NOW );
	db.sql.prepare( 'INSERT INTO players ( id, secret_hash, name, name_key, created_at, last_seen_at, account_id, tallies, xp ) VALUES ( ?, ?, ?, ?, ?, ?, ?, ?, ? )' )
		.run( id( n ), createHash( 'sha256' ).update( secret ).digest( 'hex' ), name, name.toLowerCase(), NOW + n, NOW, account, tallies, xp );

}

const get = async ( game, who = null, at = NOW ) => {

	const url = new URL( `https://w.example/api/mini-board?game=${ game }${ who ? `&id=${ who }` : '' }` );
	return ( await miniBoard( { env, url, now: at } ) ).json();

};

const limits = { take: async () => ( { ok: true } ) };
const post = async ( who, game, score, { at = NOW, issued = NOW - 3600e3 } = {} ) => {

	const visit = await makeVisit( env, issued );
	const request = new Request( 'https://w.example/api/mini-board', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( { id: who, secret, visit, game, score } ) } );
	return ( await postMini( { request, env, url: new URL( request.url ), now: at, limits } ) ).json();

};

beforeEach( () => {

	db = d1();
	kept.clear();
	env = { DB: db, TURNSTILE_SECRET: 'x'.repeat( 40 ) };

} );

describe( 'the boards the Worker already has the scores for', () => {

	test( 'Moon base: the coins spent on the base, an account\'s players together', async () => {

		player( 1, 'Ann', { account: 1, xp: 5 } );
		player( 2, 'Annie', { account: 1, xp: 50 } );
		player( 3, 'Bo' );
		const buy = ( n, item, coins ) => db.sql.prepare( 'INSERT INTO coin_buys ( player_id, item, coins, at ) VALUES ( ?, ?, ?, ? )' ).run( id( n ), item, coins, NOW );
		buy( 1, 'base-greenhouse', 250 );
		buy( 2, 'base-drill-near', 300 );
		buy( 3, 'base-greenhouse', 250 );
		buy( 3, 'earth-drive', 9000 );
		const board = await get( 'moon-base', id( 1 ) );
		assert.equal( board.total, 2 );
		assert.deepEqual( board.rows.map( r => [ r.rank, r.name, r.score ] ), [ [ 1, 'Annie', 550 ], [ 2, 'Bo', 250 ] ] );
		assert.equal( board.me.name, 'Annie' );
		assert.equal( board.me.date, '2026-12-25' );

	} );

	test( 'Mars colony: what has gone into it; one left behind by signing in isn\'t on it', async () => {

		player( 1, 'Ann', { account: 1 } );
		player( 2, 'Bo' );
		const colony = ( owner, spent ) => db.sql.prepare( 'INSERT INTO colonies ( owner, state, rev, updated_at ) VALUES ( ?, ?, 0, ? )' ).run( owner, JSON.stringify( { spent } ), NOW );
		colony( 'a:1', 900 );
		colony( `p:${ id( 1 ) }`, 5000 );
		colony( `p:${ id( 2 ) }`, 1200.5 );
		colony( 'p:gone', 7000 );
		const board = await get( 'mars-colony', id( 1 ) );
		assert.deepEqual( board.rows.map( r => [ r.name, r.score ] ), [ [ 'Bo', 1200 ], [ 'Ann', 900 ] ] );
		assert.equal( board.me.rank, 2 );

	} );

	test( 'Discoveries: how many are found; none is not on it; past the top, your own row', async () => {

		for ( let n = 1; n <= 25; n ++ ) player( n, `P${ n }`, { tallies: JSON.stringify( { finds: Array.from( { length: 26 - n }, ( _, i ) => `f${ i }` ) } ) } );
		player( 26, 'None' );
		const board = await get( 'finds', id( 23 ) );
		assert.equal( board.total, 25 );
		assert.equal( board.rows.length, 20 );
		assert.deepEqual( [ board.rows[ 0 ].name, board.rows[ 0 ].score ], [ 'P1', 25 ] );
		assert.deepEqual( [ board.me.rank, board.me.name, board.me.score ], [ 23, 'P23', 3 ] );

	} );

	test( 'every board answers when it is empty; a game it doesn\'t know is refused', async () => {

		for ( const { id: game } of MINI_GAMES ) assert.deepEqual( await get( game ), { game, total: 0, rows: [], me: null } );
		await assert.rejects( get( 'heist' ), { status: 400 } );

	} );

} );

describe( 'the Ceres ball\'s posted bests', () => {

	test( 'a best goes up, only a better one replaces it, and the board shows it at once', async () => {

		player( 1, 'Ann' );
		player( 2, 'Bo' );
		assert.equal( ( await get( 'ball-kick' ) ).total, 0 );
		const first = await post( id( 1 ), 'ball-kick', 120 );
		assert.deepEqual( [ first.best, first.rank, first.total, first.isNewBest ], [ 120, 1, 1, true ] );
		await post( id( 2 ), 'ball-kick', 200 );
		const worse = await post( id( 1 ), 'ball-kick', 90, { at: NOW + GAP } );
		assert.deepEqual( [ worse.best, worse.rank, worse.isNewBest ], [ 120, 2, false ] );
		assert.deepEqual( ( await get( 'ball-kick' ) ).rows.map( r => r.name ), [ 'Bo', 'Ann' ] );

	} );

	test( 'what could not have happened is refused', async () => {

		player( 1, 'Ann' );
		assert.equal( MATCH_SECONDS, MATCH.length );
		await assert.rejects( post( id( 1 ), 'ball-kick', 401 ), { status: 400 } );
		await assert.rejects( post( id( 1 ), 'ball-streak', 0 ), { status: 400 } );
		await assert.rejects( post( id( 1 ), 'moon-base', 5 ), { status: 400 } );
		await assert.rejects( post( id( 1 ), 'ball-streak', 5, { issued: NOW - 200e3 } ), { status: 400 } );
		assert.equal( ( await post( id( 1 ), 'ball-streak', 2, { issued: NOW - 200e3 } ) ).rank, 1 );
		await assert.rejects( post( id( 1 ), 'ball-streak', 3 ), { status: 429 } );

	} );

} );

describe( 'the 2D heists\' posted bests', () => {

	const run = async ( who, game, score, seconds, at = NOW ) => {

		const visit = await makeVisit( env, NOW - 3600e3 ), request = new Request( 'https://w.example/api/mini-board', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( { id: who, secret, visit, game, score, seconds } ) } );
		return ( await postMini( { request, env, url: new URL( request.url ), now: at, limits } ) ).json();

	};

	test( 'the best run of each goes up with how long it took, and only a better one replaces it', async () => {

		player( 1, 'Ann' );
		player( 2, 'Bo' );
		assert.deepEqual( await run( id( 1 ), 'highway-heist', 3120, 71.24 ), { game: 'highway-heist', best: 3120, rank: 1, total: 1, isNewBest: true } );
		await run( id( 2 ), 'highway-heist', 9000, 80 );
		assert.equal( ( await run( id( 1 ), 'highway-heist', 2000, 65, NOW + GAP ) ).best, 3120 );
		assert.equal( db.sql.prepare( 'SELECT seconds FROM loading_bests WHERE player_id = ?' ).get( id( 1 ) ).seconds, 71.2 );
		assert.deepEqual( ( await get( 'highway-heist', id( 1 ) ) ).rows.map( r => [ r.rank, r.name, r.score ] ), [ [ 1, 'Bo', 9000 ], [ 2, 'Ann', 3120 ] ] );
		assert.equal( ( await run( id( 1 ), 'hometown-heist', 84210, 140 ) ).rank, 1 );
		assert.equal( ( await get( 'hometown-heist' ) ).total, 1 );

	} );

	test( 'more than the time allows, or no time at all, is refused', async () => {

		player( 1, 'Ann' );
		for ( const [ game, score, seconds ] of [ [ 'highway-heist', 3000, 12 ], [ 'highway-heist', 6000000, 60 ], [ 'highway-heist', 8000001, 900 ], [ 'highway-heist', 3000, undefined ], [ 'highway-heist', 3000, '80' ], [ 'hometown-heist', 900000, 20 ], [ 'hometown-heist', 5000, - 1 ], [ 'hometown-heist', 10000001, 9000 ], [ 'hometown-heist', 5000, 1e9 ] ] ) await assert.rejects( run( id( 1 ), game, score, seconds ), { status: 400 }, `${ game } ${ score } in ${ seconds }` );

	} );

	test( 'the best a robot can do in the best car is let on', () => {

		const ups = Object.fromEntries( [ ...UPGRADES, ...CREW, ...GADGETS ].map( up => [ up.id, mostOf( up.id ) ] ) ), { most, possible } = MINI_GAMES.find( game => game.id === 'highway-heist' );
		for ( const job of [ JOBS[ 0 ], JOBS.at( - 1 ) ] ) for ( const car of CARS.slice( 3 ) ) for ( let seed = 1; seed < 4; seed ++ ) { const rig = rigOf( car, ups ), { state } = play( job, rig, { seed, wait: 0.2, blur: 0.3 } ), { total } = takeOf( { job, rig, state } ); assert.ok( total <= most && ( state.over !== 'MADE IT' || total * 1.4 <= possible( state.time ) ), `${ job.id } ${ total } in ${ state.time }` ); }
		// The most the road can pay for the haul itself.
		assert.ok( takeOf( { job: JOBS.at( - 1 ), rig: { ...rigOf( CARS.at( - 1 ), ups ), hp: 1 }, state: { over: 'MADE IT', cash: 0, hp: 1 } } ).total < most * 0.6 );

	} );

	test( 'written in dollars', () => {

		assert.equal( miniScore( MINI_GAMES.find( game => game.id === 'hometown-heist' ), 84210 ), '$84,210' );
		assert.equal( miniScore( MINI_GAMES.find( game => game.id === 'ball-kick' ), 1200 ), '1,200' );

	} );

} );
