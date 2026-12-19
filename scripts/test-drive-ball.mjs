// The giant ball on Ceres's rules (src/drive-app/ball-rules.js): the ball's physics on flat and
// sloping ground, the car's hits, the points and kicks. `npm run test:drive-ball`.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL, BALL_WORLD, CAR, DOME, KEEP, POINTS, TRICKS, againstDome, atDoor, ballAhead, domeAt, footAt, GOAL, GOAL_LINE, edgeAt, goalIn, hitByCar, inArena, inDome, inGoal, keepCar, hitTricks, kickStep, latLonOf, localOf, newTally, normalAt, stepBall } from '../src/drive-app/ball-rules.js';
import { TRICK } from '../worker/drive/scores.js';
import { CERES_SPOTS } from '../src/drive-app/ceres-places.js';
import { WORLDS } from '../src/drive-app/worlds.js';

// The ball's own gravity (heavier than Ceres's, Tom Dec 18).
const G = BALL.gravity;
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

	test( 'a hit knocks it forward, low, not straight up (Tom, Dec 18)', () => {

		for ( const speed of [ 5, 10, 20, 30 ] ) {

			const ball = resting( 0, FRONT );
			hitByCar( ball, car( { vy: speed } ) );
			const along = Math.hypot( ball.vx, ball.vy );
			const up = Math.atan2( ball.vz, along ) * 180 / Math.PI;
			assert.ok( ball.vy > speed, `at ${ speed } m/s it goes ahead faster than the car (${ ball.vy.toFixed( 1 ) })` );
			assert.ok( up > 5 && up < 25, `at ${ speed } m/s it leaves ${ up.toFixed( 0 ) }° up` );

		}

	} );

	test( 'a hit off the nose\'s corner goes mostly the car\'s way; one square on the side, sideways', () => {

		// The ball 1.2 m to the right of the nose's middle: the touch's own line is 25° right of
		// ahead; it goes nearer the car's way than that.
		const corner = resting( 1.2, 3.6 );
		hitByCar( corner, car( { vy: 20 } ) );
		const off = Math.atan2( corner.vx, corner.vy ) * 180 / Math.PI;
		const touch = Math.atan2( 1.2, 3.6 - 1.1 ) * 180 / Math.PI;
		assert.ok( off > 0 && off < touch, `went ${ off.toFixed( 0 ) }° right (the touch's line: ${ touch.toFixed( 0 ) }°)` );
		const side = resting( SIDE, 0 );
		hitByCar( side, car( { vy: 0, vx: 12 } ) );
		assert.ok( Math.abs( Math.atan2( side.vy, side.vx ) ) < 0.05, 'square on the side: sideways' );

	} );

	test( 'the car going a different way turns where it sends it', () => {

		for ( const heading of [ 45, 135, 250 ] ) {

			const h = heading * Math.PI / 180;
			const [ fx, fy ] = [ Math.sin( h ), Math.cos( h ) ];
			const ball = resting( fx * FRONT, fy * FRONT );
			hitByCar( ball, car( { heading, vx: fx * 20, vy: fy * 20 } ) );
			const way = Math.atan2( ball.vx, ball.vy ) * 180 / Math.PI;
			assert.ok( Math.abs( ( ( way - heading ) % 360 + 540 ) % 360 - 180 ) < 1, `heading ${ heading }: went ${ way.toFixed( 1 ) }` );

		}

	} );

	test( 'a big kick comes down within a few seconds and carries a long way', () => {

		const ball = resting( 0, FRONT );
		hitByCar( ball, car( { vy: 25 } ) );
		const tally = newTally();
		kickStep( tally, ball, true );
		let length = null;
		let top = 0;
		let landed = null;
		for ( let i = 0; i < 60 * 300 && length == null; i ++ ) {

			stepBall( ball, 1 / 60, flat, G );
			top = Math.max( top, ball.z - BALL.radius );
			if ( landed == null && i > 5 && ball.grounded ) landed = i / 60;
			length = kickStep( tally, ball, false );

		}
		assert.ok( top > 3 && top < 15, `up ${ top.toFixed( 1 ) } m at most` );
		assert.ok( landed < 4, `down after ${ landed?.toFixed( 1 ) } s` );
		assert.ok( length > 80, `kicked ${ Math.round( length ) } m` );
		assert.equal( tally.longest, length );

	} );

	test( 'reversing into it knocks it back the way the car is going', () => {

		const ball = resting( 0, - FRONT );
		hitByCar( ball, car( { vy: - 8 } ) );
		assert.ok( ball.vy < - 8 && Math.abs( ball.vx ) < 0.01 );

	} );

	test( 'a car under the ball still pops it up (a falling ball met from below)', () => {

		const ball = { x: 0, y: 0, z: 0.8 + BALL.radius + CAR.radius - 0.1, vx: 0, vy: 0, vz: - 5, grounded: false };
		hitByCar( ball, car( { vy: 0 } ) );
		assert.ok( ball.vz > 0 );

	} );

} );

describe( 'the dome', () => {

	const dome = domeAt( 0, 0, flat );
	const SIDE = DOME.width / 2;
	const END = DOME.length / 2;
	// Inside the oval the ball's middle can reach (the glass less its radius).
	const inside = ( x, y ) => ( x / ( SIDE - BALL.radius ) ) ** 2 + ( y / ( END - BALL.radius ) ) ** 2 < 1.001;

	test( 'it\'s round the ball, its floor the ground\'s height there; the car under it is in it', () => {

		assert.deepEqual( { ...dome, foot: undefined }, { x: 0, y: 0, z: 0, heading: 0, foot: undefined } );
		assert.ok( dome.foot.every( v => v === 0 ), 'flat ground: its foot level' );
		assert.ok( inDome( dome, 30, 30 ) );
		assert.ok( ! inDome( dome, SIDE + 1, 0 ) && inDome( dome, 0, SIDE + 1 ) && ! inDome( dome, 0, END + 1 ) );
		assert.ok( Math.abs( edgeAt( 0 ) - END ) < 1e-9 && Math.abs( edgeAt( Math.PI / 2 ) - SIDE ) < 1e-9 );
		assert.ok( ! inDome( null, 0, 0 ) );

	} );

	test( 'on a hillside its foot follows the ground, and the ball still never leaves', () => {

		// The slope falls 1 in 5 to the east: the foot a fifth of the half-width up on the west side, down on the east.
		const hill = domeAt( 0, 0, slope );
		assert.ok( Math.abs( footAt( hill, - Math.PI / 2 ) - SIDE / 5 ) < 0.01 );
		assert.ok( Math.abs( footAt( hill, Math.PI / 2 ) + SIDE / 5 ) < 0.01 );
		assert.ok( Math.abs( footAt( hill, 0 ) ) < 0.01 );
		for ( const way of [ 90, 270, 30 ] ) {

			const a = way * Math.PI / 180;
			const ball = { ...resting( 0, 0, slope ), vx: Math.sin( a ) * 45, vy: Math.cos( a ) * 45, vz: 8 };
			for ( let i = 0; i < 60 * 15; i ++ ) {

				stepBall( ball, 1 / 60, slope, G, hill );
				assert.ok( inside( ball.x, ball.y ), `inside, kicked ${ way }°` );
				assert.ok( ball.z - slope( ball.x, ball.y ) > BALL.radius * 0.9, 'over the ground' );

			}

		}

	} );

	test( 'a ball kicked at the wall bounces back in and never leaves', () => {

		for ( const way of [ 40, 77, 200, 300 ] ) {

			const a = way * Math.PI / 180;
			const ball = { ...resting(), vx: Math.sin( a ) * 50, vy: Math.cos( a ) * 50, vz: 10 };
			let came = false;
			for ( let i = 0; i < 60 * 20; i ++ ) {

				stepBall( ball, 1 / 60, flat, G, dome );
				assert.ok( inside( ball.x, ball.y ), `inside at ${ way }°` );
				assert.ok( ball.z < DOME.height - BALL.radius + 0.01 );
				if ( ball.vx * Math.sin( a ) + ball.vy * Math.cos( a ) < 0 ) came = true;

			}
			assert.ok( came, `bounced back at ${ way }°` );

		}

	} );

	test( 'kicked straight up, it bounces off the top', () => {

		const ball = { ...resting(), vz: 40 };
		let down = false;
		for ( let i = 0; i < 60 * 5; i ++ ) {

			stepBall( ball, 1 / 60, flat, G, dome );
			assert.ok( ball.z <= DOME.height - BALL.radius + 0.01 );
			if ( ball.vz < - 5 && ball.z > DOME.height - 10 ) down = true;

		}
		assert.ok( down, 'sent back down from the top' );

	} );

	test( 'against the wall below the floor\'s height (a dip in the ground), it\'s kept in', () => {

		const ball = { x: SIDE + 5, y: 0, z: - 3, vx: 10, vy: 0, vz: 0 };
		assert.ok( againstDome( ball, dome ) );
		assert.ok( Math.abs( ball.x - ( SIDE - BALL.radius ) ) < 0.01 && ball.vx < 0 );

	} );

	test( 'its doors are too low for the ball, high enough for a car', () => {

		assert.ok( DOME.doorHigh < BALL.radius * 2 );
		assert.ok( DOME.doorHigh > 3.5 && DOME.door > 8 );
		assert.ok( DOME.wallHigh > DOME.doorHigh );

	} );

	test( 'the car can\'t go through the glass either way, only by a door', () => {

		const [ r, l ] = [ SIDE, END ];
		// Out through the glass at an end, beside its goal: put back inside.
		const gx = GOAL.width / 2 + 10;
		const gl = edgeAt( Math.atan2( gx, l ) ) * Math.cos( Math.atan2( gx, l ) );
		const back = keepCar( dome, { x: gx, y: gl - 3 }, { x: gx, y: gl + 2 } );
		assert.ok( back && inDome( dome, back.x, back.y ) );
		// In through it from outside: put back out.
		const out = keepCar( dome, { x: gx, y: - gl - 4 }, { x: gx, y: - gl + 1 } );
		assert.ok( out && ! inDome( dome, out.x, out.y ) );
		// Into a goal's mouth: let through (its nets stop the car).
		assert.equal( keepCar( dome, { x: 0, y: l - 3 }, { x: 0, y: l + 2 } ), null );
		// Out through a long side, away from its door: put back.
		const a = 0.6;
		const [ sx, sy ] = [ Math.sin( a ) * edgeAt( a ), Math.cos( a ) * edgeAt( a ) ];
		const side = keepCar( dome, { x: sx * 0.97, y: sy * 0.97 }, { x: sx * 1.02, y: sy * 1.02 } );
		assert.ok( side && ( side.x / SIDE ) ** 2 + ( side.y / END ) ** 2 < 1 );
		// Out by the doors (middle of the long sides, east and west, the car having faced north): let through.
		assert.ok( atDoor( dome, r, 0 ) && atDoor( dome, - r, 2 ) && atDoor( dome, 0, l ) && ! atDoor( dome, sx, sy ) );
		assert.equal( keepCar( dome, { x: r - 3, y: 1 }, { x: r + 2, y: 1 } ), null );
		// Turned with the car: a dome put down facing east has its doors north and south.
		const east = { ...dome, heading: 90 };
		assert.ok( atDoor( east, 0, r ) && ! atDoor( east, sy, sx ) );
		// Driving about inside, or high over the open top: nothing to do.
		assert.equal( keepCar( dome, { x: 0, y: 10 }, { x: 0, y: 12 } ), null );
		assert.equal( keepCar( dome, { x: gx, y: gl - 3 }, { x: gx, y: gl + 2 }, DOME.wallHigh + 1 ), null );

	} );

	test( 'a ball sent down the middle goes in the goal at that end, and stays in its box', () => {

		for ( const [ way, end ] of [ [ 0, 1 ], [ 180, - 1 ], [ 8, 1 ], [ 172, - 1 ] ] ) {

			const a = way * Math.PI / 180;
			const ball = { ...resting(), vx: Math.sin( a ) * 40, vy: Math.cos( a ) * 40, vz: 2 };
			let scored = 0;
			for ( let i = 0; i < 60 * 15 && ! scored; i ++ ) {

				stepBall( ball, 1 / 60, flat, G, dome );
				scored = goalIn( dome, ball );
				assert.ok( Math.abs( ball.y ) <= GOAL_LINE + GOAL.deep - BALL.radius + 0.01, `in the box at ${ way }°` );

			}
			assert.equal( scored, end, `a goal at ${ way }°` );

		}
		// Left in the box at speed: kept in by its back net, sides and roof.
		const ball = { x: 10, y: GOAL_LINE + 5, z: BALL.radius + 4, vx: 30, vy: 40, vz: 25 };
		for ( let i = 0; i < 60 * 6; i ++ ) {

			stepBall( ball, 1 / 60, flat, G, dome );
			assert.ok( ball.y <= GOAL_LINE + GOAL.deep - BALL.radius + 0.01, 'the back net' );
			if ( ball.y > GOAL_LINE ) assert.ok( Math.abs( ball.x ) <= GOAL.width / 2 - BALL.radius + 0.01 && ball.z <= GOAL.high - BALL.radius + 0.01, 'its sides and roof' );

		}

	} );

	test( 'beside the goal, or over its bar, it\'s the glass: no goal', () => {

		// Wide of the posts.
		const wide = { ...resting( 0, 0 ), x: GOAL.width / 2 + 6, vy: 40 };
		// Lobbed over the bar (the glass above the goal sends it back).
		const high = { ...resting(), vy: 30, vz: 30 };
		for ( const ball of [ wide, high ] ) {

			let [ scored, back ] = [ 0, false ];
			for ( let i = 0; i < 60 * 8 && ! scored; i ++ ) {

				stepBall( ball, 1 / 60, flat, G, dome );
				scored = goalIn( dome, ball );
				if ( ball.vy < 0 ) back = true;

			}
			assert.equal( scored, 0 );
			assert.ok( back, 'off the glass' );

		}

	} );

	test( 'the car in a goal is in the arena', () => {

		assert.ok( inGoal( dome, 0, GOAL_LINE + 5 ) && inArena( dome, 0, - GOAL_LINE - 5 ) );
		assert.ok( ! inGoal( dome, 0, GOAL_LINE + GOAL.deep + 1 ) && ! inArena( dome, 0, GOAL_LINE + GOAL.deep + 1 ) );

	} );

	test( 'the car is heavier in it than on Ceres, lighter than on the Earth', () => {

		assert.ok( DOME.carGravity > WORLDS.ceres.gravity * 5 && DOME.carGravity < 1 );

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
