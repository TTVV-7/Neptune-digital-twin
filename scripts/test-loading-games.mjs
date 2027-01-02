// npm run test:loading-games: the games City Drive shows while a city loads and their all-time boards
// (docs/world-drive.md, "The loading games"): the game's own list matches loading-games.js; each game
// (drive/public/city-warmup.js) played by a script on a made-up canvas and clock, counting, ending and
// starting again, with taps heard late too; and POST and GET /api/loading-best over node's SQLite with
// the Worker's own migrations, as D1 runs them.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import vm from 'node:vm';
import { createLoadingBests } from '../src/drive-app/city/loading-bests.js';
import { LOADING_GAMES, loadingGame, runOk } from '../src/drive-app/loading-games.js';
import { mergePlayers } from '../worker/drive/accounts.js';
import { GAP, loadingBoard, postLoadingBest } from '../worker/drive/loading-bests.js';
import { makeVisit } from '../worker/drive/visits.js';

const read = path => readFileSync( new URL( path, import.meta.url ), 'utf8' );
const script = read( '../drive/public/city-warmup.js' );

// --- the games, on a clock of the test's own ---

function play( mode, options = {} ) {

	let clock = 1000, frame = null;
	const told = [];
	const ctx = new Proxy( {}, { get: ( kept, key ) => key in kept ? kept[ key ] : key === 'measureText' ? () => ( { width: 50 } ) : () => ( { addColorStop() {} } ), set: ( kept, key, value ) => { kept[ key ] = value; return true; } } );
	const window = {};
	vm.runInNewContext( script, { window, document: {}, performance: { timeOrigin: 0, now: () => clock }, requestAnimationFrame: fn => { frame = fn; } } );
	const game = window.createCityWarmup( { getContext: () => ctx }, message => told.push( JSON.parse( JSON.stringify( message ) ) ) );
	game.start( { width: 1200, height: 760, ratio: 1, top: 0, bests: {}, city: 'Vancouver', mode, ...options } );
	const run = seconds => { for ( let i = 0; i < seconds * 60; i ++ ) { clock += 1000 / 60; frame(); } };
	return { game, told, run, look: () => game.look(), get clock() { return clock; } };

}

// What a good player does next, frame by frame.
const PLAYERS = {
	keepup: ( { game, look } ) => { for ( const thing of look().things ) if ( ! thing.down && thing.vy > 0 && thing.y > 380 ) game.tap( thing.x, thing.y ); },
	balloons: ( { game, look } ) => { for ( const thing of look().things ) if ( ! thing.down && thing.y < 500 ) return game.tap( thing.x, thing.y ); },
	targets: ( { game, look } ) => { for ( const thing of look().things ) if ( ! thing.down && thing.age > 0.4 ) return game.tap( thing.x, thing.y ); },
	stack: ( { game, look } ) => { const { stack } = look(); if ( stack.block && Math.abs( stack.block.x - stack.floors.at( - 1 ).x ) < 9 ) game.tap( 5, 200 ); },
	lights: ( { game, look } ) => { const { lights, lamp } = look(); if ( lights.phase === 'tap' ) { const { x, y } = lamp( lights.order[ lights.at ] ); game.tap( x, y ); } },
	park: ( { game, look } ) => { const { park } = look(); if ( ! park.parked && Math.abs( park.x - park.bay.x ) < 5 ) game.tap( 5, 200 ); },
	odd: ( { game, look } ) => { const { odd, cell } = look(); if ( odd.life < odd.full - 0.3 ) { const { x, y } = cell( odd.which ); game.tap( x, y ); } },
	dodge: ( { game, look } ) => { const { dodge } = look(), row = dodge.rows.find( row => ! row.passed ), shut = lane => row.cars.some( car => car.lane === lane ); if ( row && shut( dodge.lane ) ) game.tap( [ 0, 1, 2 ].filter( lane => ! shut( lane ) ).some( lane => lane < dodge.lane ) ? 0 : 1200, 300 ); },
	jump: ( { game, look } ) => { const { jump, here, hopes } = look(), block = jump.blocks.find( block => ! block.passed ); if ( block && ! jump.air && block.x - here < hopes * 1.1 ) game.tap( 5, 200 ); },
	gears: ( { game, look } ) => { const { gears } = look(); if ( Math.abs( gears.x - gears.zone.x ) < gears.zone.half * 0.6 ) game.tap( 5, 200 ); },
};

describe( 'the games', () => {

	test( 'the game, the page and the boards know the same ones by the same names', () => {

		const list = [ ...script.matchAll( /^\t\t\t(\w+): \{ name: '([^']+)', hint: '(?:[^'\\]|\\.)+', unit: '([^']+)' \}/gm ) ].map( match => match.slice( 1, 4 ) );
		assert.deepEqual( list, LOADING_GAMES.map( ( { id, name, unit } ) => [ id, name, unit ] ) );
		const page = read( '../drive/city/index.html' ).match( /const MODES = \[([^\]]+)\]/ )[ 1 ].match( /\w+/g );
		assert.deepEqual( page, LOADING_GAMES.map( game => game.id ) );

	} );

	for ( const { id } of LOADING_GAMES ) test( `${ id }: counts, ends on a miss, tells the page, and starts again from nothing`, () => {

		const it = play( id );
		for ( let i = 0; i < 60 * 60 && it.look().streak < 8 && ! it.look().over; i ++ ) { it.run( 1 / 60 ); PLAYERS[ id ]( it ); }
		const got = it.look().streak;
		assert.ok( got >= 8, `a good player gets to 8 (${ got })` );
		const runs = it.told.filter( message => message.run ).map( message => message.run );
		assert.equal( runs.at( - 1 ).score, got );
		for ( const run of runs ) assert.ok( runOk( run ), `the board would take ${ JSON.stringify( run ) }` );
		assert.equal( it.told.filter( message => message.best ).at( - 1 ).best, got );
		// Then a miss (one with no clock running waits for a wrong tap).
		if ( id === 'lights' ) { for ( let i = 0; i < 1200 && it.look().lights.phase !== 'tap'; i ++ ) it.run( 1 / 60 ); const { lights, lamp } = it.look(), { x, y } = lamp( ( lights.order[ 0 ] + 1 ) % 4 ); it.game.tap( x, y ); }
		else if ( id === 'stack' ) it.game.tap( 5, 200 );
		else if ( id === 'park' ) { it.run( 1 ); for ( let i = 0; i < 600 && Math.abs( it.look().park.x - it.look().park.bay.x ) < 200; i ++ ) it.run( 1 / 60 ); it.game.tap( 5, 200 ); }
		else for ( let i = 0; i < 1200 && ! it.look().over; i ++ ) it.run( 1 / 60 );
		assert.ok( it.look().over, 'over' );
		assert.deepEqual( it.told.at( - 1 ), { over: { game: id, score: it.look().over.score } } );
		assert.equal( it.look().over.record, true );
		it.run( 2.4 );
		assert.equal( it.look().streak, 0 );
		assert.equal( it.look().bests[ id ], Math.max( got, it.look().bests[ id ] ) );

	} );

	test( 'a tap heard late is judged by where the thing was when the finger came down', () => {

		for ( const id of [ 'stack', 'park' ] ) {

			const it = play( id );
			const gap = () => { const { stack, park } = it.look(); return id === 'stack' ? Math.abs( stack.block.x - stack.floors.at( - 1 ).x ) : Math.abs( park.x - park.bay.x ); };
			for ( let i = 0; i < 1200 && gap() > 6; i ++ ) it.run( 1 / 60 );
			const at = it.clock;
			// The bay is anywhere across the screen, so the car may be on its way back past it after any set time.
			for ( let i = 0; i < 48 && gap() <= 60; i ++ ) it.run( 1 / 60 );
			assert.ok( gap() > 60, id );
			it.game.tap( 5, 200, at );
			assert.equal( it.look().streak, 1, id );
			// And another from before this one came is no tap at it.
			it.run( 0.6 );
			it.game.tap( 5, 200, at );
			assert.equal( it.look().streak, 1, id );
			assert.equal( it.look().over, null, id );

		}

	} );

	test( 'a late gear change counts by where the needle was, and only once', () => {

		const it = play( 'gears' ), off = () => it.look().gears.x - it.look().gears.zone.x;
		while ( off() < 0 ) it.run( 1 / 60 );
		const at = it.clock;
		while ( off() <= it.look().gears.zone.half + 0.01 ) it.run( 1 / 60 );
		it.game.tap( 5, 200, at );
		assert.equal( it.look().streak, 1 );
		it.run( 0.2 );
		it.game.tap( 5, 200, at );
		assert.equal( it.look().streak, 1 );
		assert.equal( it.look().over, null );

	} );

	test( 'a crash waits to hear whether a tap just before it was on its way', () => {

		for ( const id of [ 'dodge', 'jump' ] ) for ( const tapped of [ true, false ] ) {

			const it = play( id ), beside = ( row, from ) => [ 0, 1, 2 ].find( lane => Math.abs( lane - from ) === 1 && ! row.cars.some( car => car.lane === lane ) );
			const about = () => { const { dodge, jump, here, hopes } = it.look(); return id === 'dodge' ? dodge.rows.some( row => ! row.passed && row.y > 0.35 && row.cars.some( car => car.lane === dodge.lane ) && beside( row, dodge.lane ) !== undefined ) : jump.blocks.some( block => ! block.passed && block.x - here < hopes ); };
			for ( let i = 0; i < 2000 && ! about(); i ++ ) { it.game.beat(); it.run( 1 / 60 ); }
			const { dodge } = it.look(), row = dodge?.rows?.find?.( row => ! row.passed ), at = it.clock + 50;
			// (Nothing more is heard from the page: the road goes on till the two meet, and stops there.)
			it.run( 0.43 );
			const was = it.look().streak;
			it.run( 3 );
			assert.equal( it.look().over, null, id );
			assert.equal( it.look().streak, was, id );
			if ( tapped ) {

				const open = id === 'dodge' ? beside( row, dodge.lane ) : 0;
				it.game.tap( id === 'dodge' && open > dodge.lane ? 1200 : 0, 300, at );

			}
			it.game.beat();
			assert.equal( !! it.look().over, ! tapped, `${ id } ${ tapped }` );

		}

	} );

	test( 'rush hour always has a way through, a lane at most from the last', () => {

		for ( let go = 0; go < 20; go ++ ) {

			const it = play( 'dodge' );
			let last = null, free = [ 1 ];
			for ( let i = 0; i < 60 * 30 && ! it.look().over; i ++ ) {

				it.run( 1 / 60 );
				const row = it.look().dodge.rows.at( - 1 );
				if ( row && row !== last ) { last = row; const open = [ 0, 1, 2 ].filter( lane => ! row.cars.some( car => car.lane === lane ) ); assert.ok( open.some( lane => free.some( from => Math.abs( lane - from ) < 2 ) ) ); free = open; }
				PLAYERS.dodge( it );

			}

		}

	} );

	test( 'a countdown waits while the page is too busy to be heard from', () => {

		for ( const id of [ 'odd', 'targets', 'dodge', 'jump', 'gears' ] ) {

			const it = play( id );
			it.game.beat();
			it.run( 12 );
			assert.equal( it.look().over, null, id );
			for ( let i = 0; i < 120 && ! it.look().over; i ++ ) { it.game.beat(); it.run( 0.1 ); }
			assert.ok( it.look().over, id );

		}

	} );

	test( 'tapping one ball over and over isn\'t a score', () => {

		const it = play( 'keepup' );
		it.run( 0.5 );
		for ( let i = 0; i < 10; i ++ ) { const [ ball ] = it.look().things; it.game.tap( ball.x, ball.y ); }
		assert.equal( it.look().streak, 1 );

	} );

	test( 'Next game goes round all of them, and a best from another device shows', () => {

		const it = play( 'keepup' );
		it.game.boards( Object.fromEntries( LOADING_GAMES.map( ( { id } ) => [ id, { total: 1, top: [ { name: 'Mia', score: 30 } ], me: { rank: 1, name: 'Mia', score: 30 } } ] ) ) );
		for ( const { id } of [ ...LOADING_GAMES.slice( 1 ), LOADING_GAMES[ 0 ] ] ) {

			const { next } = it.look();
			it.game.tap( next.x + 5, next.y + 5 );
			assert.equal( it.look().mode, id );
			it.run( 0.2 );
			assert.equal( it.look().bests[ id ], 30 );

		}

	} );

} );

// --- the Worker, over SQLite ---

const PASS_SECRET = '1x0000000000000000000000000000000AA';
const T0 = Date.UTC( 2026, 11, 23, 12 );
const kept = new Map();
globalThis.caches = { default: { match: async key => kept.get( key.url )?.clone(), put: async ( key, res ) => { kept.set( key.url, res ); }, delete: async key => kept.delete( key.url ) } };

function d1() {

	kept.clear();
	const db = new DatabaseSync( ':memory:' );
	const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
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
	const id = `LoadPlayer${ String( made ).padStart( 6, '0' ) }`, secret = String( made % 10 ).repeat( 32 );
	db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at, xp ) VALUES ( ?, ?, ?, ?, 0, 0, 0 )' ).run( id, `Tapper ${ made }`, `tapper${ made }`, createHash( 'sha256' ).update( secret ).digest( 'hex' ) );
	return { id, secret, name: `Tapper ${ made }` };

}

const visitAt = at => makeVisit( { TURNSTILE_SECRET: PASS_SECRET }, at );
const env = base => ( { DB: base.DB, TURNSTILE_SECRET: PASS_SECRET } );
async function post( base, body, now ) {

	const url = new URL( 'https://worlddrive.app/api/loading-best' );
	try {

		const request = new Request( url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body ) } );
		const res = await postLoadingBest( { request, env: env( base ), url, now, limits: { take: async () => ( { ok: true } ) } } );
		return { status: res.status, body: await res.json() };

	} catch ( err ) {

		if ( ! err.status ) throw err;
		return { status: err.status, body: { error: err.message, ...err.extra } };

	}

}
const board = async ( base, query = '', now = T0 ) => ( await loadingBoard( { env: env( base ), url: new URL( `https://worlddrive.app/api/loading-best${ query }` ), now } ) ).json();

describe( 'the Worker: /api/loading-best', () => {

	test( 'each player\'s best is kept and ranked, a worse run changes nothing, and each game has its own board', async () => {

		const base = d1(), a = player( base ), b = player( base );
		const visitA = await visitAt( T0 - 1000 ), visitB = await visitAt( T0 - 1000 );
		const run = ( me, visit, game, score, at ) => post( base, { id: me.id, secret: me.secret, visit, game, score, seconds: 60 }, at );
		assert.deepEqual( ( await run( a, visitA, 'stack', 12, T0 ) ).body, { game: 'stack', best: 12, rank: 1, total: 1, isNewBest: true } );
		assert.deepEqual( ( await run( b, visitB, 'stack', 20, T0 + 1 ) ).body, { game: 'stack', best: 20, rank: 1, total: 2, isNewBest: true } );
		// (Another game straight after is fine.)
		assert.equal( ( await run( a, visitA, 'odd', 9, T0 + 2 ) ).status, 200 );
		assert.deepEqual( ( await run( a, visitA, 'stack', 8, T0 + GAP ) ).body, { game: 'stack', best: 12, rank: 2, total: 2, isNewBest: false } );
		assert.equal( ( await board( base, '?game=stack' ) ).rows[ 0 ].name, b.name );
		assert.deepEqual( ( await run( a, visitA, 'stack', 20, T0 + 2 * GAP ) ).body, { game: 'stack', best: 20, rank: 2, total: 2, isNewBest: true }, 'level with a score set earlier is behind it' );
		assert.deepEqual( ( await run( a, visitA, 'stack', 31, T0 + 3 * GAP ) ).body, { game: 'stack', best: 31, rank: 1, total: 2, isNewBest: true } );
		const one = await board( base, `?game=stack&id=${ b.id }` );
		assert.deepEqual( one.rows.map( row => [ row.rank, row.name, row.score ] ), [ [ 1, a.name, 31 ], [ 2, b.name, 20 ] ] );
		assert.deepEqual( [ one.me.rank, one.me.score, one.total ], [ 2, 20, 2 ] );
		const { games } = await board( base, `?id=${ a.id }` );
		assert.deepEqual( Object.keys( games ), LOADING_GAMES.map( game => game.id ) );
		assert.deepEqual( [ games.stack.me.rank, games.odd.me.score, games.keepup.me, games.keepup.total ], [ 1, 9, null, 0 ] );
		assert.equal( ( await board( base ) ).games.stack.me, null, 'no one\'s own row is kept in the shared board' );
		assert.equal( base.db.prepare( 'SELECT COUNT(*) AS n FROM loading_runs' ).get().n, 5, 'only the bests are logged' );

	} );

	test( 'turned away: more than anyone could tap, odd scores, an unknown game, no visit, someone else\'s, too soon', async () => {

		const base = d1(), a = player( base ), b = player( base ), visit = await visitAt( T0 );
		const good = { id: a.id, secret: a.secret, visit, game: 'park', score: 10, seconds: 30 };
		for ( const [ change, status ] of [ [ { score: loadingGame( 'park' ).rate * 30 + 4 }, 400 ], [ { score: 2.5 }, 400 ], [ { score: 0 }, 400 ], [ { score: 1e6, seconds: 3600 }, 400 ], [ { seconds: 0 }, 400 ], [ { seconds: 1e6 }, 400 ], [ { game: 'chess' }, 400 ], [ { game: [ 'park' ] }, 400 ], [ { visit: 'nope' }, 403 ], [ { secret: 'x'.repeat( 32 ) }, 403 ] ] ) assert.equal( ( await post( base, { ...good, ...change }, T0 ) ).status, status, JSON.stringify( change ) );
		assert.equal( ( await post( base, good, T0 ) ).status, 200 );
		assert.equal( ( await post( base, { ...good, score: 11 }, T0 + 1000 ) ).status, 429 );
		assert.equal( ( await post( base, { ...good, id: b.id, secret: b.secret }, T0 + GAP ) ).status, 403 );

	} );

	test( 'signing in to an account folds two players\' bests into one, the higher of each', async () => {

		const base = d1(), a = player( base ), b = player( base ), visitA = await visitAt( T0 ), visitB = await visitAt( T0 );
		for ( const [ me, visit, game, score ] of [ [ a, visitA, 'stack', 12 ], [ a, visitA, 'odd', 15 ], [ a, visitA, 'park', 4 ], [ b, visitB, 'stack', 18 ], [ b, visitB, 'odd', 7 ] ] ) assert.equal( ( await post( base, { id: me.id, secret: me.secret, visit, game, score, seconds: 60 }, T0 ) ).status, 200 );
		await mergePlayers( base.DB, a.id, b.id );
		const { games } = await board( base, `?id=${ b.id }` );
		assert.deepEqual( [ games.stack.me.score, games.odd.me.score, games.park.me.score, games.stack.total ], [ 18, 15, 4, 1 ] );

	} );

} );

test( 'the page: told to wait, it waits, however many games end meanwhile; one that came in as others went up goes too', async t => {

	t.mock.timers.enable( { apis: [ 'setTimeout', 'Date' ] } );
	const settle = async () => { for ( let i = 0; i < 30; i ++ ) await new Promise( done => setImmediate( done ) ); };
	const { fetch } = globalThis;
	t.after( () => { globalThis.fetch = fetch; } );
	const posted = [];
	let busy = true, meanwhile = null;
	globalThis.fetch = async ( address, options = {} ) => {

		if ( options.method !== 'POST' ) return Response.json( { games: {} } );
		const { game, score } = JSON.parse( options.body );
		posted.push( [ game, score ] );
		if ( busy ) return Response.json( { error: 'Too many scores', retryAfter: 5 }, { status: 429, headers: { 'Retry-After': '5' } } );
		meanwhile?.();
		meanwhile = null;
		return Response.json( { game, best: score, rank: 1, total: 1, isNewBest: true } );

	};
	const load = { box: null, active: true, boards() {}, runs: [] };
	createLoadingBests( { board: { player: { id: 'p', secret: 's' }, tell() {}, offer() {} }, visit: () => 'visit', load } );
	const ended = ( game, score ) => load.told( { run: { game, score, seconds: 20 }, over: { game, score } } );
	ended( 'stack', 5 );
	await settle();
	for ( const score of [ 6, 7, 8 ] ) { ended( 'stack', score ); await settle(); }
	assert.deepEqual( posted, [ [ 'stack', 5 ] ] );
	busy = false;
	meanwhile = () => ended( 'park', 4 );
	t.mock.timers.tick( 5000 );
	await settle();
	assert.deepEqual( posted.slice( 1 ), [ [ 'stack', 8 ] ] );
	t.mock.timers.tick( 5500 );
	await settle();
	assert.deepEqual( posted.slice( 2 ), [ [ 'park', 4 ] ] );

} );
