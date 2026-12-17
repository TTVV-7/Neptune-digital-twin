// The Ball Bowl's rules (src/drive-app/ball-rules.js): its shape, the ball's physics against the
// bowl, the goals and the car, and the points. `npm run test:drive-ball`.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL, BOWL, GOAL, MATCH, POINTS, TRICKS, edgeRing, goalOf, goalTricks, heightAt, hitByCar, hitTricks, latLonOf, localOf, newBall, newMatch, onBowl, outside, reachOf, stepBall } from '../src/drive-app/ball-rules.js';
import { TRICK } from '../worker/drive/scores.js';
import { CERES_SPOTS } from '../src/drive-app/ceres-places.js';
import { WORLDS } from '../src/drive-app/worlds.js';

const run = ( ball, seconds, dt = 1 / 60 ) => {

	for ( let t = 0; t < seconds; t += dt ) stepBall( ball, dt );
	return ball;

};

describe( 'the bowl', () => {

	test( 'the floor is flat, the bank climbs to its rim under the Driver\'s 60° wall', () => {

		assert.equal( outside( 0, 0 ) < 0, true );
		assert.equal( Math.round( outside( BOWL.half.x, 0 ) * 1000 ), 0 );
		assert.equal( Math.round( outside( 0, - BOWL.half.y ) * 1000 ), 0 );
		assert.equal( heightAt( - 3 ), 0 );
		assert.equal( heightAt( BOWL.bank.width ), BOWL.bank.height );
		const steepest = Math.atan( 2 * BOWL.bank.height / BOWL.bank.width ) * 180 / Math.PI;
		assert.ok( steepest < 60, `bank's top ${ steepest.toFixed( 1 ) }°` );
		// The berm comes down outside.
		assert.equal( heightAt( reachOf() ), - 6 );

	} );

	test( 'the edge ring goes all the way round, each point on the floor\'s edge', () => {

		const ring = edgeRing();
		assert.ok( ring.length > 40 );
		for ( const p of ring ) {

			assert.ok( Math.abs( outside( p.x, p.y ) ) < 1e-6, `${ p.x }, ${ p.y }` );
			assert.ok( Math.abs( outside( p.x + p.nx * 5, p.y + p.ny * 5 ) - 5 ) < 1e-6 );

		}

	} );

	test( 'its spot is outside the berm, facing the bowl, on Ceres', () => {

		const spot = CERES_SPOTS.find( s => s.id === 'ceres-ball-bowl' );
		assert.ok( spot );
		const { x, y } = localOf( WORLDS.ceres.radius, spot.lat, spot.lon );
		assert.ok( outside( x, y ) > reachOf(), 'not on the bowl' );
		assert.ok( outside( x, y ) < reachOf() + 40, 'close to it' );
		assert.equal( spot.heading, 0 );
		assert.ok( Math.abs( x ) < 5 && y < 0, 'on its long side, south' );
		const [ lat, lon ] = latLonOf( WORLDS.ceres.radius, x, y );
		assert.ok( Math.abs( lat - spot.lat ) < 1e-9 && Math.abs( lon - spot.lon ) < 1e-9 );
		assert.equal( onBowl( 0, 0 ), true );
		assert.equal( onBowl( x, y ), false );

	} );

} );

describe( 'the ball', () => {

	test( 'dropped, it bounces lower each time and comes to rest on the floor', () => {

		const ball = newBall( 10 );
		let peaks = 0;
		let lastVz = 0;
		let prevPeak = Infinity;
		for ( let t = 0; t < 30; t += 1 / 60 ) {

			stepBall( ball, 1 / 60 );
			if ( lastVz > 0 && ball.vz <= 0 ) {

				peaks ++;
				assert.ok( ball.z < prevPeak, 'lower each bounce' );
				prevPeak = ball.z;

			}
			lastVz = ball.vz;

		}
		assert.ok( peaks >= 2 );
		assert.ok( Math.abs( ball.z - BALL.radius ) < 0.05, `rests at ${ ball.z }` );

	} );

	test( 'rolled at the bank, it climbs and comes back, never out of the bowl', () => {

		const ball = { ...newBall(), x: 0, y: 0, vx: 0, vy: 25 };
		let most = - Infinity;
		for ( let t = 0; t < 20; t += 1 / 60 ) {

			stepBall( ball, 1 / 60 );
			most = Math.max( most, outside( ball.x, ball.y ) );
			assert.ok( outside( ball.x, ball.y ) < BOWL.bank.width, 'stays in' );

		}
		assert.ok( most > 3, 'went up the bank' );
		assert.ok( ball.y < BOWL.half.y, 'came back down' );

	} );

	test( 'a hard hit sends it flying out of the bowl\'s top and the fence keeps it in', () => {

		const ball = { ...newBall(), vx: 0, vy: 45, vz: 25 };
		for ( let t = 0; t < 30; t += 1 / 60 ) {

			stepBall( ball, 1 / 60 );
			assert.ok( outside( ball.x, ball.y ) < BOWL.bank.width );

		}

	} );

	test( 'rolled straight into a goal, it\'s a goal; into the side of one, it isn\'t', () => {

		const ball = { ...newBall(), vx: 20 };
		let scored = 0;
		for ( let t = 0; t < 6 && ! scored; t += 1 / 60 ) {

			stepBall( ball, 1 / 60 );
			scored = goalOf( ball );

		}
		assert.equal( scored, 1 );

		const west = { ...newBall(), x: 0, vx: - 20 };
		let other = 0;
		for ( let t = 0; t < 6 && ! other; t += 1 / 60 ) {

			stepBall( west, 1 / 60 );
			other = goalOf( west );

		}
		assert.equal( other, - 1 );

		// From the side, behind the goal line, it bounces off the net.
		const side = { ...newBall(), x: GOAL.line + GOAL.depth / 2, y: - GOAL.width / 2 - 8, vy: 15 };
		for ( let t = 0; t < 2; t += 1 / 60 ) {

			stepBall( side, 1 / 60 );
			assert.equal( goalOf( side ), 0 );

		}
		assert.ok( side.vy < 0, 'bounced back' );

	} );

	test( 'over the bar is no goal', () => {

		const ball = { ...newBall(), x: GOAL.line - 5, z: GOAL.height + BALL.radius + 1, vx: 10, vz: 0 };
		for ( let t = 0; t < 0.5; t += 1 / 60 ) {

			stepBall( ball, 1 / 60 );
			assert.equal( goalOf( ball ), 0 );

		}

	} );

} );

describe( 'the car', () => {

	test( 'driven into the ball at 15 m/s, it sends it off faster than the car, a little up', () => {

		const ball = { ...newBall(), x: 3.6, y: 0 };
		const car = { x: 0, y: 0, z: 0, heading: 90, half: 2, vx: 15, vy: 0, vz: 0 };
		const hit = hitByCar( ball, car );
		assert.ok( hit && hit.speed > 10 );
		assert.ok( ball.vx > 15, `ball ${ ball.vx }` );
		assert.ok( ball.vz > 0 );
		assert.ok( hit.carSlow > 0 && hit.carSlow < 15 );

	} );

	test( 'a car far off doesn\'t touch it; one backing away doesn\'t pull it', () => {

		const ball = newBall();
		assert.equal( hitByCar( ball, { x: 20, y: 0, z: 0, heading: 0, half: 2, vx: 0, vy: 0, vz: 0 } ), null );
		const touching = { ...newBall(), x: 3.6 };
		const hit = hitByCar( touching, { x: 0, y: 0, z: 0, heading: 90, half: 2, vx: - 5, vy: 0, vz: 0 } );
		assert.equal( hit.speed, 0 );
		assert.equal( touching.vx, 0 );

	} );

} );

describe( 'the points', () => {

	test( 'hits pay at most every gap, air touches more, goals most, aerial goals after an air touch', () => {

		const match = newMatch();
		const ball = newBall();
		assert.deepEqual( hitTricks( match, ball, { speed: 2 }, false ), [] );
		assert.deepEqual( hitTricks( match, ball, { speed: 8 }, false ), [ { name: TRICKS.hit, points: POINTS.hit } ] );
		assert.deepEqual( hitTricks( match, ball, { speed: 8 }, false ), [], 'too soon' );
		match.time += 1;
		const high = { ...ball, z: BALL.radius + 3 };
		assert.deepEqual( hitTricks( match, high, { speed: 8 }, true ), [ { name: TRICKS.air, points: POINTS.air } ] );
		match.time += 1;
		assert.deepEqual( goalTricks( match ), [ { name: TRICKS.aerialGoal, points: POINTS.aerialGoal } ] );
		match.time += 10;
		assert.deepEqual( goalTricks( match ), [ { name: TRICKS.goal, points: POINTS.goal } ] );
		assert.equal( match.goals, 2 );
		assert.equal( match.touches, 3 );

	} );

	test( 'every trick name gets past the Worker\'s check', () => {

		for ( const name of Object.values( TRICKS ) ) assert.match( name, TRICK );

	} );

	test( 'a match is two minutes', () => {

		assert.equal( MATCH.seconds, 120 );

	} );

} );
