// The daily courier race (/courier/): every course can be ridden from start to last drop, what it posts passes the
// Worker's check, and made-up times don't; the board's routes on the real migrations (node's SQLite). node --test scripts/test-courier.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { GAP, courierBoard, postCourierRun } from '../worker/drive/courier.js';
import { createPlayer } from '../worker/drive/players.js';
import { makeVisit } from '../worker/drive/visits.js';
import { COURSES } from '../src/drive-app/courier/courses.js';
import { FINE, STEP, courseOf, packLine, runOk, unpackLine } from '../src/drive-app/courier/rules.js';
import { createRide } from '../src/drive-app/courier/sim.js';
import { pilot } from './courier-autopilot.mjs';

const load = id => JSON.parse( readFileSync( new URL( `../drive/public/courier/${ id }.json`, import.meta.url ) ) );

function ridden( spec, steer = pilot ) {

	const course = { ...load( spec.id ), ...spec };
	const ride = createRide( course, '2026-12-29' ), hands = steer( ride ), events = [];
	while ( ! ride.done && ride.steps < 300 / STEP ) events.push( ...ride.step( hands() ) );
	const run = { ms: Math.round( ( ride.steps * STEP + ride.reds * FINE ) * 1000 ), reds: ride.reds, line: packLine( ride.line ) };
	return { ride, run, events };

}

const count = ( events, what ) => events.filter( e => e === what ).length;

for ( const spec of COURSES ) test( `${ spec.name }: ridden to the end, and the Worker takes it`, () => {

	const { ride, run, events } = ridden( spec ), sitting = ridden( spec, () => () => ( {} ) );
	assert.ok( ride.done, `stuck at ${ ride.s.toFixed( 0 ) } m` );
	assert.ok( runOk( spec, run ) );
	assert.ok( sitting.ride.done && runOk( spec, sitting.run ), 'a rider who never steers gets there too' );
	// (Steering's worth it.)
	assert.ok( run.ms < sitting.run.ms );
	console.log( `  ${ spec.id }: ${ ( run.ms / 1000 ).toFixed( 1 ) } s (${ count( events, 'crash' ) } knocks, ${ count( events, 'shave' ) } close ones, ${ run.reds } reds), hands off ${ ( sitting.run.ms / 1000 ).toFixed( 1 ) } s (${ count( sitting.events, 'crash' ) } knocks), ${ ride.things.length } things` );

} );

test( 'the same day, the same traffic', () => {

	const a = ridden( COURSES[ 0 ] ), b = ridden( COURSES[ 0 ] );
	assert.deepEqual( a.run, b.run );

} );

test( 'made-up runs are refused', () => {

	const spec = COURSES[ 0 ], { run } = ridden( spec );
	assert.ok( ! runOk( spec, { ...run, ms: run.ms - 10000 } ) );
	assert.ok( ! runOk( spec, { ...run, reds: run.reds + 1 } ) );
	const spots = unpackLine( run.line );
	assert.ok( ! runOk( spec, { ...run, line: packLine( spots.filter( ( s, i ) => i % 2 === 0 ) ) } ) );
	// (Straight to each drop, jumping there.)
	assert.ok( ! runOk( spec, { ms: 750, reds: 0, line: packLine( [ spec.start, ...spec.drops, spec.drops[ 1 ] ] ) } ) );
	assert.ok( ! runOk( spec, { ...run, line: 'nonsense!' } ) );
	assert.ok( ! runOk( undefined, run ) );

} );

test( 'a course a day, in turn', () => {

	const days = COURSES.map( ( c, i ) => courseOf( new Date( Date.UTC( 2027, 0, 1 + i ) ).toISOString().slice( 0, 10 ) ).id );
	assert.equal( new Set( days ).size, COURSES.length );

} );

// D1 as far as the routes use it, over the real migrations.
function d1() {

	const sql = new DatabaseSync( ':memory:' ), dir = new URL( '../worker/drive/migrations/', import.meta.url );
	for ( const file of readdirSync( dir ).sort() ) sql.exec( readFileSync( new URL( file, dir ), 'utf8' ) );
	const run = ( text, args ) => { const s = sql.prepare( text ); if ( /^\s*(SELECT|WITH)/i.test( text ) ) return { results: s.all( ...args ), meta: { changes: 0 } }; return { results: [], meta: { changes: Number( s.run( ...args ).changes ) } }; };
	const prepare = text => { let args = []; const one = { bind: ( ...v ) => { args = v; return one; }, run: async () => run( text, args ), first: async () => run( text, args ).results[ 0 ] ?? null, now: () => run( text, args ) }; return one; };
	return { prepare, batch: async list => list.map( s => s.now() ) };

}

test( 'the board: a run goes up, only a quicker one replaces it, and only from its own rider', async () => {

	globalThis.caches = { default: { match: async () => undefined, put: async () => {}, delete: async () => true } };
	const env = { DB: d1(), TURNSTILE_SECRET: 'x'.repeat( 40 ) }, limits = { take: async () => ( { ok: true } ) };
	let now = Date.UTC( 2026, 11, 29, 12 );
	const day = '2026-12-29', spec = courseOf( day ), { run } = ridden( spec );
	const url = new URL( 'https://worlddrive.app/api/courier' );
	const asked = body => new Request( url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body ) } );
	const rider = async name => {

		const visit = await makeVisit( env, now, 'free' );
		const made = await ( await createPlayer( { request: asked( { name, visit } ), env, limits, now } ) ).json();
		return { id: made.id, secret: made.secret, visit };

	};
	const post = async body => ( await postCourierRun( { request: asked( body ), env, url, now, limits } ) ).json();
	const a = await rider( 'Test rider A' ), b = await rider( 'Test rider B' );
	// (Twelve seconds slower: the same line, waited at the start.)
	const spots = unpackLine( run.line ), slow = { ms: run.ms + 12000, reds: run.reds, line: packLine( [ ...Array( 48 ).fill( spots[ 0 ] ), ...spots ] ) };

	assert.deepEqual( await post( { ...a, day, ...slow } ), { rank: 1, total: 1, ms: slow.ms, isNewBest: true } );
	await assert.rejects( post( { ...a, day, ...run } ), { status: 429 } );
	now += GAP;
	assert.deepEqual( await post( { ...a, day, ...run } ), { rank: 1, total: 1, ms: run.ms, isNewBest: true } );
	now += GAP;
	assert.equal( ( await post( { ...a, day, ...slow } ) ).ms, run.ms );
	assert.equal( ( await post( { ...b, day, ...slow } ) ).rank, 2 );
	await assert.rejects( post( { ...b, visit: a.visit, day, ...run } ), { status: 403 } );
	await assert.rejects( post( { ...b, day: '2026-12-27', ...run } ), { status: 400 } );

	const board = await ( await courierBoard( { env, url: new URL( `${ url }?day=${ day }&id=${ b.id }` ), now } ) ).json();
	assert.deepEqual( board.rows.map( r => [ r.rank, r.name, r.ms ] ), [ [ 1, 'Test rider A', run.ms ], [ 2, 'Test rider B', slow.ms ] ] );
	assert.equal( board.rows[ 0 ].line, run.line );
	assert.deepEqual( board.me, { rank: 2, ms: slow.ms } );

} );
