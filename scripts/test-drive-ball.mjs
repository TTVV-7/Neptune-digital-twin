// The giant ball on Ceres's rules (src/drive-app/ball-rules.js): the ball's physics on flat and
// sloping ground, the car's hits, the points and kicks. `npm run test:drive-ball`.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL, BALL_WORLD, KEEP, POINTS, TRICKS, ballAhead, hitByCar, hitTricks, kickStep, latLonOf, localOf, newTally, normalAt, stepBall } from '../src/drive-app/ball-rules.js';
import { TRICK } from '../worker/drive/scores.js';
import { CERES_SPOTS } from '../src/drive-app/ceres-places.js';
import { WORLDS } from '../src/drive-app/worlds.js';

const G = 9.81 * WORLDS.ceres.gravity;
const flat = () => 0;
// A slope going down to the east, 1 in 5.
const slope = x => - x / 5;
// A bowl-shaped crater 200 m across, 20 m deep.
const crater = ( x, y ) => {

	const r = Math.hypot( x, y );
	return r < 100 ? - 20 * ( 1 - ( r / 100 ) ** 2 ) : 0;

};

const run = ( ball, seconds, ground, dt = 1 / 60 ) => {

	for ( let t = 0; t < seconds; t += dt ) stepBall( ball, dt, ground, G );
	return ball;

};

const resting = ( x = 0, y = 0, ground = flat ) => ( { x, y, z: ground( x, y ) + BALL.radius, vx: 0, vy: 0, vz: 0, grounded: true } );

describe( 'the ball', () => {

	test( 'it lives on Ceres, and has no spot of its own (it is put ahead of the car anywhere)', () => {

		assert.equal( BALL_WORLD, 'ceres' );
		assert.ok( WORLDS[ BALL_WORLD ].radius > 0 );
		assert.ok( ! CERES_SPOTS.some( spot => /ball/.test( spot.id ) ) );

	} );

	test( 'put ahead of the car, a little over the ground, at rest', () => {

		const north = ballAhead( 0, 0, 0, flat );
		assert.equal( Math.round( north.y ), KEEP.ahead );
		assert.equal( Math.round( north.x ), 0 );
		assert.ok( north.z > BALL.radius && north.z < BALL.radius + 2 );
		const east = ballAhead( 10, 10, 90, slope );
		assert.equal( Math.round( east.x ), 10 + KEEP.ahead );
		assert.ok( east.z > slope( east.x ) + BALL.radius );

	} );

	test( 'dropped, it settles on flat ground and stays still', () => {

		const ball = run( ballAhead( 0, 0, 0, flat ), 20, flat );
		assert.ok( Math.abs( ball.z - BALL.radius ) < 0.05, `rests on the ground (${ ball.z })` );
		assert.ok( Math.hypot( ball.vx, ball.vy, ball.vz ) < 0.05 );
		assert.ok( Math.abs( ball.x ) < 0.01 && Math.abs( ball.y - KEEP.ahead ) < 0.01, 'no creeping' );

	} );

	test( 'it rolls downhill on a slope, and never sinks into it', () => {

		const ball = resting( 0, 0, slope );
		for ( let i = 0; i < 600; i ++ ) {

			stepBall( ball, 1 / 60, slope, G );
			assert.ok( ball.z - slope( ball.x, ball.y ) > BALL.radius * 0.9, 'over the ground' );

		}
		assert.ok( ball.x > 5, `went east, downhill (${ ball.x.toFixed( 1 ) } m)` );
		assert.ok( ball.vx > 0 );

	} );

	test( 'into a crater, it rolls back and forth and comes to rest near the bottom', () => {

		const ball = resting( 60, 0, crater );
		run( ball, 400, crater );
		assert.ok( Math.hypot( ball.x, ball.y ) < 20, `near the bottom (${ Math.hypot( ball.x, ball.y ).toFixed( 1 ) } m)` );
		assert.ok( Math.hypot( ball.vx, ball.vy ) < 1 );

	} );

	test( 'it bounces, less each time, then rolls', () => {

		const ball = { x: 0, y: 0, z: 20, vx: 0, vy: 0, vz: 0, grounded: false };
		const peaks = [];
		let rising = false;
		let top = 0;
		for ( let i = 0; i < 60 * 60; i ++ ) {

			stepBall( ball, 1 / 60, flat, G );
			if ( ball.vz > 0 ) {

				rising = true;
				top = Math.max( top, ball.z );

			} else if ( rising ) {

				peaks.push( top );
				rising = false;
				top = 0;

			}

		}
		assert.ok( peaks.length >= 2, 'bounced' );
		for ( let i = 1; i < peaks.length; i ++ ) assert.ok( peaks[ i ] <= peaks[ i - 1 ] + 1e-6 );
		assert.ok( peaks[ 0 ] < 20 );
		assert.ok( Math.abs( ball.z - BALL.radius ) < 0.05, 'down at the end' );

	} );

	test( 'the ground\'s normal points up, and tips away from a slope', () => {

		assert.deepEqual( normalAt( flat, 0, 0 ).map( v => Math.round( v * 1000 ) / 1000 + 0 ), [ 0, 0, 1 ] );
		const n = normalAt( slope, 0, 0 );
		assert.ok( n[ 0 ] > 0 && n[ 2 ] > 0.9 );

	} );

	test( 'frames: (x, y) to (lat, lon) and back', () => {

		const origin = { lat: 20, lon: - 120 };
		const r = WORLDS.ceres.radius;
		const [ lat, lon ] = latLonOf( origin, r, 1234, - 567 );
		const back = localOf( origin, r, lat, lon );
		assert.ok( Math.abs( back.x - 1234 ) < 1e-6 && Math.abs( back.y + 567 ) < 1e-6 );

	} );

} );

describe( 'the car', () => {

	// A car 4.4 m long; the ball just touching its front bumper, or its side.
	const FRONT = 4;
	const SIDE = 3;
	const car = ( over = {} ) => ( { x: 0, y: 0, z: 0, heading: 0, half: 2.2, vx: 0, vy: 15, vz: 0, ...over } );

	test( 'driving into it sends it off ahead, faster than the car', () => {

		const ball = resting( 0, FRONT );
		const hit = hitByCar( ball, car() );
		assert.ok( hit && hit.speed > 10 );
		assert.ok( ball.vy > 15, `ball goes ${ ball.vy.toFixed( 1 ) } m/s` );
		assert.ok( ball.vz > 0, 'and a little up' );
		assert.ok( hit.carSlow > 0 && hit.carSlow < 15 );

	} );

	test( 'a ball out of reach is not touched, one moving away is not hit', () => {

		assert.equal( hitByCar( resting( 0, 30 ), car() ), null );
		const away = { ...resting( 0, FRONT ), vy: 30 };
		assert.deepEqual( hitByCar( away, car() ), { speed: 0, carSlow: 0 } );

	} );

	test( 'a hit from the side pushes it sideways', () => {

		const ball = resting( SIDE, 0 );
		hitByCar( ball, car( { vy: 0, vx: 12 } ) );
		assert.ok( ball.vx > 12 && Math.abs( ball.vy ) < 1 );

	} );

	test( 'a hit kicks it far across Ceres\'s low gravity', () => {

		const ball = resting( 0, FRONT );
		hitByCar( ball, car( { vy: 20 } ) );
		const tally = newTally();
		kickStep( tally, ball, true );
		let length = null;
		for ( let i = 0; i < 60 * 300 && length == null; i ++ ) {

			stepBall( ball, 1 / 60, flat, G );
			length = kickStep( tally, ball, false );

		}
		assert.ok( length > 100, `kicked ${ Math.round( length ) } m` );
		assert.equal( tally.longest, length );

	} );

} );

describe( 'points', () => {

	test( 'a soft touch is worth nothing; a hit, a big kick and an air touch are tricks', () => {

		const tally = newTally();
		assert.deepEqual( hitTricks( tally, { speed: 2 }, false, 0 ), [] );
		assert.deepEqual( hitTricks( tally, { speed: 8 }, false, 0 ), [ { name: TRICKS.hit, points: POINTS.hit } ] );
		tally.time += 1;
		assert.deepEqual( hitTricks( tally, { speed: 25 }, false, 0 ), [ { name: TRICKS.big, points: POINTS.big } ] );
		tally.time += 1;
		assert.deepEqual( hitTricks( tally, { speed: 8 }, true, 3 ), [ { name: TRICKS.air, points: POINTS.air } ] );

	} );

	test( 'hits too close together are counted but paid once', () => {

		const tally = newTally();
		assert.equal( hitTricks( tally, { speed: 8 }, false, 0 ).length, 1 );
		tally.time += POINTS.gap / 2;
		assert.equal( hitTricks( tally, { speed: 8 }, false, 0 ).length, 0 );
		assert.equal( tally.touches, 2 );

	} );

	test( 'a kick ends where the ball rests or is hit again; the longest is kept', () => {

		const tally = newTally( 50 );
		const ball = resting();
		assert.equal( kickStep( tally, ball, true ), null );
		Object.assign( ball, { x: 30, vx: 0 } );
		assert.equal( kickStep( tally, ball, false ), 30 );
		assert.equal( tally.longest, 50 );
		kickStep( tally, ball, true );
		Object.assign( ball, { x: 130, vx: 5 } );
		assert.equal( kickStep( tally, ball, false ), null, 'still rolling' );
		assert.equal( kickStep( tally, ball, true ), 100, 'hit again' );
		assert.equal( tally.longest, 100 );

	} );

	test( 'the Worker lets every trick name through', () => {

		for ( const name of Object.values( TRICKS ) ) assert.match( name, TRICK );
		assert.doesNotMatch( 'Goal!', TRICK );

	} );

} );
