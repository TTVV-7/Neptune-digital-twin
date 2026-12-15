// npm run test:drive-arenas: World Drive's planet courses (src/drive-app/arena-rules.js, arenas.js,
// worker/drive/arenas.js): each course's track (its length, gates, ramps and the bullseye pad straight
// past each ramp, as far as that world's gravity throws a car at the sign's speed), the cones kept off
// the ramps' run-ups and landings, the local frame there and back, the drift score (slides banked, the
// chain multiplier, spins, cones), the jump points (air, rings, wipeouts), and the Worker's ceilings
// (mostPerSecond, leastSeconds) leaving room for the best runs the browser drove; and POST /api/arena
// and GET /api/arena over node's SQLite with the Worker's own migrations, as D1 runs them.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import * as R from '../src/drive-app/arena-rules.js';
import { WORLDS } from '../src/drive-app/worlds.js';
import { ARENA_GAP, COURSES, arenaBoard, postArena } from '../worker/drive/arenas.js';
import { makeVisit } from '../worker/drive/visits.js';

describe( 'planet course tracks', () => {

	test( 'three courses, each on its own world, the Worker knowing them all', () => {

		assert.deepEqual( R.ARENA_IDS, [ 'mars-drift', 'moon-jump', 'enceladus-ice' ] );
		assert.deepEqual( COURSES, R.ARENA_IDS );
		for ( const arena of R.ARENAS ) assert.ok( WORLDS[ arena.world ], arena.id );
		assert.equal( R.arenaOf( 'nowhere' ), null );

	} );

	for ( const arena of R.ARENAS ) test( `${ arena.id }: a sensible length, gates in order, samples evenly spaced (the last may be short)`, () => {

		const track = R.trackOf( arena );
		assert.ok( track.length > 900 && track.length < 3000, `length ${ track.length }` );
		assert.ok( track.gates.length >= 4, 'gates' );
		for ( let i = 1; i < track.gates.length; i ++ ) assert.ok( track.gates[ i ] > track.gates[ i - 1 ] );
		assert.ok( track.gates.at( - 1 ) < track.length );
		for ( let i = 1; i < track.samples.length - 1; i ++ ) {

			const a = track.samples[ i - 1 ], b = track.samples[ i ];
			const gap = Math.hypot( b.x - a.x, b.y - a.y );
			assert.ok( gap > R.STEP * 0.5 && gap < R.STEP * 1.5, `gap ${ gap } at ${ i }` );

		}
		assert.equal( track.closed, !! arena.closed );

	} );

	test( 'a loop finishes where it starts; the jump line does not', () => {

		for ( const arena of R.ARENAS ) {

			const track = R.trackOf( arena );
			const first = track.samples[ 0 ], last = track.samples.at( - 1 );
			const gap = Math.hypot( last.x - first.x, last.y - first.y );
			if ( arena.closed ) assert.ok( gap < R.STEP * 2, `${ arena.id } closes (${ gap })` );
			else assert.ok( gap > 1000, `${ arena.id } is a line` );

		}

	} );

	test( 'nearest finds the distance along and the side of the track', () => {

		const track = R.trackOf( R.arenaOf( 'mars-drift' ) );
		const p = R.pointAt( track.samples, 300 );
		const r = p.heading * Math.PI / 180;
		const right = R.nearest( track, p.x + Math.cos( r ) * 5, p.y - Math.sin( r ) * 5 );
		assert.ok( Math.abs( right.s - 300 ) < R.STEP * 2, `s ${ right.s }` );
		assert.ok( Math.abs( right.offset - 5 ) < 0.6, `offset ${ right.offset }` );
		const left = R.nearest( track, p.x - Math.cos( r ) * 5, p.y + Math.sin( r ) * 5 );
		assert.ok( Math.abs( left.offset + 5 ) < 0.6, `offset ${ left.offset }` );

	} );

	test( 'the local frame turns into latitude and longitude and back', () => {

		for ( const arena of R.ARENAS ) {

			const radius = WORLDS[ arena.world ].radius;
			const [ lat, lon ] = R.latLonOf( arena, radius, 812, - 433 );
			const back = R.localOf( arena, radius, lat, lon );
			assert.ok( Math.abs( back.x - 812 ) < 0.05 && Math.abs( back.y + 433 ) < 0.05, arena.id );

		}

	} );

	test( 'the start sits behind the first gate, facing it', () => {

		for ( const arena of R.ARENAS ) {

			const track = R.trackOf( arena );
			const start = R.startOf( arena, 40 );
			const at = R.nearest( track, start.x, start.y );
			assert.ok( Math.hypot( start.x - track.samples[ 0 ].x, start.y - track.samples[ 0 ].y ) > 39, arena.id );
			assert.ok( Math.abs( start.heading - R.pointAt( track.samples, 0 ).heading ) < 1e-6, arena.id );
			assert.ok( at.s < 10 || at.s > track.length - 50, `${ arena.id } ${ at.s }` );

		}

	} );

} );

describe( 'ramps and bullseyes', () => {

	const arena = R.arenaOf( 'moon-jump' );
	const track = R.trackOf( arena );

	test( 'six ramps, each with a speed sign and a pad as far as the Moon throws a car at that speed', () => {

		assert.equal( track.ramps.length, 6 );
		for ( const ramp of track.ramps ) {

			assert.ok( ramp.speed >= 60 && ramp.speed <= 140 );
			const reach = R.jumpReach( ramp, 'moon' );
			assert.ok( Math.abs( reach - ramp.reach ) < 1e-6 );
			assert.ok( reach > 40 && reach < 400, `reach ${ reach }` );
			const r = ramp.heading * Math.PI / 180;
			const pad = { x: ramp.x + Math.sin( r ) * ( ramp.lip - ramp.at + reach ), y: ramp.y + Math.cos( r ) * ( ramp.lip - ramp.at + reach ) };
			assert.ok( Math.hypot( pad.x - ramp.pad.x, pad.y - ramp.pad.y ) < 1, 'pad straight ahead of the ramp' );
			assert.ok( ramp.pad.s < track.length, 'pad before the finish' );

		}

	} );

	test( 'a faster sign throws further; lower gravity throws further still', () => {

		const ramp = track.ramps[ 0 ];
		assert.ok( R.jumpReach( { ...ramp, speed: 120 }, 'moon' ) > R.jumpReach( { ...ramp, speed: 80 }, 'moon' ) );
		assert.ok( R.jumpReach( ramp, 'moon' ) > R.jumpReach( ramp, 'mars' ) );

	} );

	test( 'no cones on a ramp run-up or a landing pad', () => {

		const cones = R.conesOf( arena );
		for ( const ramp of track.ramps ) {

			for ( const cone of cones ) {

				assert.ok( Math.hypot( cone.x - ramp.x, cone.y - ramp.y ) > 8, 'clear of the ramp' );
				assert.ok( Math.hypot( cone.x - ramp.pad.x, cone.y - ramp.pad.y ) > 20, 'clear of the pad' );

			}

		}

	} );

} );

describe( 'drift score', () => {

	const slide = ( score, seconds, angle = 35, speed = 20 ) => {

		for ( let t = 0; t < seconds; t += 0.05 ) score.step( 0.05, { speed, angle, grounded: true } );

	};
	const calm = ( score, seconds ) => {

		for ( let t = 0; t < seconds; t += 0.05 ) score.step( 0.05, { speed: 20, angle: 0, grounded: true } );

	};

	test( 'driving straight scores nothing', () => {

		const score = R.driftScore();
		calm( score, 10 );
		assert.equal( score.finish(), 0 );

	} );

	test( 'a slide banks once it settles, in tens, and a longer one chains up the multiplier', () => {

		const short = R.driftScore();
		slide( short, 1 );
		calm( short, 1 );
		const shortTotal = short.state.total;
		assert.ok( shortTotal > 0 && shortTotal % 10 === 0 );
		const long = R.driftScore();
		slide( long, 9 );
		assert.ok( long.state.mult >= 4 );
		calm( long, 1 );
		assert.ok( long.state.total > shortTotal * 9 * 2, 'the chain pays more than time alone' );
		assert.ok( long.state.said.some( said => said.what === 'chain' ) );

	} );

	test( 'the multiplier stops at its top', () => {

		const score = R.driftScore();
		slide( score, 40 );
		assert.equal( score.state.mult, R.DRIFT.multMax );

	} );

	test( 'a spin, a cone, or leaving the track loses the slide in hand', () => {

		for ( const end of [ s => s.step( 0.05, { speed: 20, angle: 150, grounded: true } ), s => s.cone(), s => s.offTrack() ] ) {

			const score = R.driftScore();
			slide( score, 3 );
			end( score );
			assert.equal( score.state.slide, 0 );
			assert.equal( score.state.mult, 1 );
			assert.equal( score.finish(), 0 );
			assert.equal( score.state.said.at( - 1 ).what, 'lost' );

		}

	} );

	test( 'a cone takes points from the banked total too, never below nothing', () => {

		const score = R.driftScore();
		slide( score, 2 );
		calm( score, 1 );
		const banked = score.state.total;
		score.cone();
		assert.equal( score.state.total, Math.max( 0, banked - R.DRIFT.cone ) );
		for ( let i = 0; i < 50; i ++ ) score.cone();
		assert.equal( score.state.total, 0 );

	} );

	test( 'a slide in the air or too slow does not count', () => {

		const score = R.driftScore();
		for ( let t = 0; t < 3; t += 0.05 ) score.step( 0.05, { speed: 20, angle: 35, grounded: false } );
		for ( let t = 0; t < 3; t += 0.05 ) score.step( 0.05, { speed: 3, angle: 35, grounded: true } );
		assert.equal( score.finish(), 0 );

	} );

	test( 'the slide still going at the line counts', () => {

		const score = R.driftScore();
		slide( score, 2 );
		assert.ok( score.finish() > 0 );

	} );

} );

describe( 'jump points', () => {

	test( 'air time, the ring landed in, and stunts', () => {

		assert.deepEqual( R.jumpPoints( { air: 4, miss: 3 } ), { points: 400 + 1500, ring: 0 } );
		assert.deepEqual( R.jumpPoints( { air: 4, miss: 12 } ), { points: 400 + 800, ring: 1 } );
		assert.deepEqual( R.jumpPoints( { air: 4, miss: 25 } ), { points: 400 + 300, ring: 2 } );
		assert.deepEqual( R.jumpPoints( { air: 4, miss: 60 } ), { points: 400, ring: null } );
		assert.deepEqual( R.jumpPoints( { air: 4, miss: null, stunts: 500 } ), { points: 900, ring: null } );

	} );

	test( 'a wipeout scores nothing', () => {

		assert.deepEqual( R.jumpPoints( { air: 6, miss: 1, stunts: 3000, wipeout: true } ), { points: 0, ring: null } );

	} );

} );

describe( 'the Worker\'s limits', () => {

	test( 'the best runs driven in the browser fit under the ceiling, a run faster than the fastest car does not', () => {

		// Seen in the browser: Mars ~70,400 in 78 s, Enceladus 41,330 in 48 s, the Moon 17,060 in 83 s.
		const seen = { 'mars-drift': [ 70400, 78 ], 'enceladus-ice': [ 41330, 48 ], 'moon-jump': [ 17060, 83 ] };
		for ( const arena of R.ARENAS ) {

			const [ score, seconds ] = seen[ arena.id ];
			assert.ok( score <= R.mostPerSecond( arena, 600 ) * seconds, `${ arena.id } ceiling` );
			assert.ok( seconds >= R.leastSeconds( arena ), `${ arena.id } least` );
			assert.ok( R.leastSeconds( arena ) * R.FASTEST >= R.trackOf( arena ).length * 0.5, `${ arena.id } least is honest` );

		}

	} );

	test( 'scoreText groups thousands', () => {

		assert.equal( R.scoreText( 70390 ), '70,390' );

	} );

} );

// --- the Worker, over SQLite ---

const PASS_SECRET = '1x0000000000000000000000000000000AA';

function d1() {

	const db = new DatabaseSync( ':memory:' );
	const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
	for ( const file of readdirSync( migrations ).sort() ) db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) );
	const statement = ( sql, values = [] ) => ( {
		bind: ( ...bound ) => statement( sql, bound ),
		first: async () => db.prepare( sql ).get( ...values ) ?? null,
		all: async () => ( { results: db.prepare( sql ).all( ...values ) } ),
		run: async () => ( { meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } } ),
		// As D1's batch: rows for a read, the changes for a write.
		any: async () => /^\s*(SELECT|WITH)/i.test( sql ) ? { results: db.prepare( sql ).all( ...values ), meta: { changes: 0 } } : { results: [], meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } },
	} );
	return { db, DB: { prepare: sql => statement( sql ), batch: async list => { const out = []; for ( const s of list ) out.push( await s.any() ); return out; } } };

}

let made = 0;
function player( { db } ) {

	made ++;
	const id = `ArenaPlayer${ String( made ).padStart( 5, '0' ) }`;
	const secret = String( made % 10 ).repeat( 32 );
	db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at, xp ) VALUES ( ?, ?, ?, ?, 0, 0, 0 )' )
		.run( id, `Racer ${ made }`, `racer${ made }`, createHash( 'sha256' ).update( secret ).digest( 'hex' ) );
	return { id, secret };

}

const T0 = Date.UTC( 2026, 11, 15, 12 );
const limits = { take: async () => ( { ok: true } ) };
const env = base => ( { DB: base.DB, TURNSTILE_SECRET: PASS_SECRET } );
const post = async ( base, body, now ) => {

	try {

		const request = new Request( 'https://worlddrive.app/api/arena', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body ) } );
		const res = await postArena( { request, env: env( base ), now, limits } );
		return { status: res.status, body: await res.json() };

	} catch ( err ) {

		return { status: err.status, body: { error: err.message, ...err.extra } };

	}

};
const board = async ( base, query, now ) => ( await arenaBoard( { env: env( base ), url: new URL( `https://worlddrive.app/api/arena${ query }` ), now } ) ).json();

describe( 'the Worker: /api/arena', () => {

	const mars = R.arenaOf( 'mars-drift' );
	const gates = R.trackOf( mars ).gates.length;

	test( 'a run is kept, a better one replaces it, a worse one does not, and the board ranks them', async () => {

		const base = d1();
		const a = player( base ), b = player( base );
		const visitA = await makeVisit( { TURNSTILE_SECRET: PASS_SECRET }, T0 - 600000 );
		const visitB = await makeVisit( { TURNSTILE_SECRET: PASS_SECRET }, T0 - 600000 );
		const run = ( me, visit, score, at ) => post( base, { ...me, visit, course: 'mars-drift', score, seconds: 80, gates, vehicle: 'go-kart' }, at );
		let res = await run( a, visitA, 40000, T0 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.deepEqual( res.body, { best: 40000, rank: 1, total: 1, isNewBest: true } );
		res = await run( b, visitB, 52000, T0 + 1000 );
		assert.deepEqual( res.body, { best: 52000, rank: 1, total: 2, isNewBest: true } );
		res = await run( a, visitA, 30000, T0 + ARENA_GAP + 1 );
		assert.deepEqual( res.body, { best: 40000, rank: 2, total: 2, isNewBest: false } );
		res = await run( a, visitA, 60000, T0 + 2 * ARENA_GAP + 2 );
		assert.deepEqual( res.body, { best: 60000, rank: 1, total: 2, isNewBest: true } );
		const one = await board( base, `?course=mars-drift&id=${ b.id }`, T0 );
		assert.deepEqual( one.rows.map( row => [ row.rank, row.name, row.score ] ), [ [ 1, 'Racer 1', 60000 ], [ 2, 'Racer 2', 52000 ] ] );
		assert.equal( one.me.rank, 2 );
		const all = await board( base, '', T0 );
		assert.deepEqual( all.courses.map( course => [ course.id, course.total ] ), [ [ 'mars-drift', 2 ], [ 'moon-jump', 0 ], [ 'enceladus-ice', 0 ] ] );
		assert.equal( base.db.prepare( 'SELECT COUNT(*) AS n FROM arena_runs' ).get().n, 4 );

	} );

	test( 'the owner\'s runs are logged but kept off the board, answered with the rank they would have', async () => {

		const base = d1();
		const a = player( base ), owner = player( base );
		const visitA = await makeVisit( { TURNSTILE_SECRET: PASS_SECRET }, T0 - 600000 );
		const visitO = await makeVisit( { TURNSTILE_SECRET: PASS_SECRET }, T0 - 600000, 'owner' );
		const run = ( me, visit, score, at ) => post( base, { ...me, visit, course: 'mars-drift', score, seconds: 80, gates, vehicle: 'go-kart' }, at );
		assert.equal( ( await run( a, visitA, 40000, T0 ) ).status, 200 );
		const res = await run( owner, visitO, 50000, T0 + 1000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.deepEqual( res.body, { best: 50000, rank: 1, total: 1, isNewBest: false, owner: true } );
		const one = await board( base, '?course=mars-drift', T0 );
		assert.deepEqual( one.rows.map( row => [ row.rank, row.score ] ), [ [ 1, 40000 ] ] );
		assert.deepEqual( base.db.prepare( 'SELECT player_id, owner FROM arena_runs ORDER BY id' ).all().map( row => [ row.player_id, row.owner ] ), [ [ a.id, 0 ], [ owner.id, 1 ] ] );

	} );

	test( 'turned away: too fast, too high, odd scores, a gate short, a strange ride or course, no visit, someone else\'s visit, too soon', async () => {

		const base = d1();
		const a = player( base ), b = player( base );
		const visit = await makeVisit( { TURNSTILE_SECRET: PASS_SECRET }, T0 - 600000 );
		const good = { ...a, visit, course: 'mars-drift', score: 40000, seconds: 80, gates, vehicle: 'go-kart' };
		const cases = [
			[ { seconds: R.leastSeconds( mars ) - 1 }, 400 ],
			[ { seconds: R.MAX_SECONDS + 1 }, 400 ],
			[ { seconds: 700 }, 400 ],
			[ { score: Math.ceil( R.mostPerSecond( mars ) * 80 / 10 ) * 10 + 10000 }, 400 ],
			[ { score: 40005 }, 400 ],
			[ { score: 0 }, 400 ],
			[ { gates: gates - 1 }, 400 ],
			[ { vehicle: 'ufo' }, 400 ],
			[ { course: 'venus-drift' }, 400 ],
			[ { visit: 'nope' }, 403 ],
		];
		for ( const [ change, status ] of cases ) assert.equal( ( await post( base, { ...good, ...change }, T0 ) ).status, status, JSON.stringify( change ) );
		// A visit lasting less than the run claims.
		const fresh = await makeVisit( { TURNSTILE_SECRET: PASS_SECRET }, T0 - 10000 );
		assert.equal( ( await post( base, { ...good, visit: fresh }, T0 ) ).status, 400 );
		assert.equal( ( await post( base, good, T0 ) ).status, 200 );
		assert.equal( ( await post( base, good, T0 + 1000 ) ).status, 429 );
		assert.equal( ( await post( base, { ...good, id: b.id, secret: b.secret }, T0 + ARENA_GAP + 1 ) ).status, 403, 'the visit is the first player\'s' );

	} );

} );
