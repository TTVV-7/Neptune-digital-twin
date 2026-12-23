// The ball arena's match and its rival (src/drive-app/ball-match.js).   npm run test:drive-ball-match
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL, CAR, depth, goalIn, hit, kickoff, newCar, stepBall, stepCar, vec } from '../src/drive-app/ball-arena.js';
import { ASSIST, MATCH, RIVAL, SPOTS, bump, clockOf, matchGoal, matchKickoff, newMatch, newRival, rivalInput, rivalTop, stepRival, tickMatch } from '../src/drive-app/ball-match.js';
import { REPLAY, createReplay } from '../src/drive-app/ball-replay.js';

const STEP = 1 / 120;

describe( 'the match', () => {

	test( 'a countdown, three minutes, a winner, and a new match', () => {
		const match = newMatch();
		assert.equal( match.phase, 'ready' );
		assert.equal( clockOf( match ), '3:00' );
		let went = null;
		for ( let t = 0; t < MATCH.ready + 0.1 && ! went; t += 0.05 ) went = tickMatch( match, 0.05 );
		assert.equal( went, 'go' );
		assert.equal( match.phase, 'play' );
		tickMatch( match, 55 );
		assert.equal( clockOf( match ), '2:05' );
		assert.deepEqual( matchGoal( match, 1 ), { by: 'you', over: false } );
		// After a goal: a shorter countdown, the clock held.
		matchKickoff( match );
		assert.equal( match.phase, 'ready' );
		assert.equal( tickMatch( match, 1 ), null );
		assert.equal( clockOf( match ), '2:05' );
		assert.equal( tickMatch( match, 1 ), 'go' );
		assert.equal( tickMatch( match, 200 ), 'over' );
		assert.deepEqual( [ match.phase, match.winner, match.you, match.rival ], [ 'over', 'you', 1, 0 ] );
		assert.equal( tickMatch( match, MATCH.over - 1 ), null );
		assert.equal( tickMatch( match, 2 ), 'again' );
	} );

	test( 'level at time: the next goal wins', () => {
		const match = newMatch();
		tickMatch( match, MATCH.ready + 1 );
		matchGoal( match, 1 );
		matchGoal( match, - 1 );
		assert.equal( tickMatch( match, 500 ), 'extra' );
		assert.equal( clockOf( match ), 'Next goal wins' );
		assert.equal( tickMatch( match, 500 ), null );
		assert.equal( match.phase, 'play' );
		assert.deepEqual( matchGoal( match, - 1 ), { by: 'rival', over: true } );
		assert.deepEqual( [ match.phase, match.winner ], [ 'over', 'rival' ] );
	} );

} );

describe( 'the rival', () => {

	const play = () => {
		const match = newMatch();
		match.phase = 'play';
		return match;
	};

	test( 'held through the countdown; in play it drives at the ball and hits it', () => {
		const match = newMatch();
		const rival = newRival();
		const { ball } = kickoff();
		for ( let t = 0; t < 1; t += STEP ) stepRival( rival, ball, match, STEP );
		assert.ok( vec.length( vec.sub( rival.p, SPOTS.rival ) ) < 0.01, 'on its spot' );
		match.phase = 'play';
		let met = false;
		for ( let t = 0; t < 6 && ! met; t += STEP ) {
			stepRival( rival, ball, match, STEP );
			stepBall( ball, STEP );
			met = !! hit( ball, rival )?.speed;
		}
		assert.ok( met && ball.v[ 1 ] < - 10, `it sent the ball your way (${ ball.v.map( v => v.toFixed( 1 ) ) })` );
	} );

	test( 'left to it, it scores in the goal behind you, never leaves the arena, never sticks', () => {
		const match = play();
		const rival = newRival();
		let { ball } = kickoff();
		let goals = 0;
		let wrong = 0;
		for ( let t = 0; t < 240; t += STEP ) {
			stepRival( rival, ball, match, STEP );
			stepBall( ball, STEP );
			hit( ball, rival );
			assert.ok( depth( rival.p ) > - 0.05 && rival.p.every( Number.isFinite ) );
			const end = goalIn( ball );
			if ( end ) {
				if ( end < 0 ) goals ++;
				else wrong ++;
				( { ball } = kickoff() );
				Object.assign( rival, newRival() );
			}
		}
		assert.ok( goals >= 3 && goals > wrong * 2, `${ goals } goals in four minutes (${ wrong } in its own)` );
	} );

	test( 'the ball on the wrong side of it: it goes round, not through', () => {
		const match = play();
		// The ball between it and the goal it defends: hit straight on, it would score for you.
		const rival = newCar( [ 0, 0, 0 ], Math.PI );
		rival.f = [ 0, 1, 0 ];
		const ball = { p: [ 0, 25, BALL.radius ], v: [ 0, 0, 0 ], grounded: true };
		let own = false;
		for ( let t = 0; t < 12; t += STEP ) {
			stepRival( rival, ball, match, STEP );
			stepBall( ball, STEP );
			hit( ball, rival );
			if ( goalIn( ball ) > 0 ) own = true;
		}
		assert.ok( ! own && ball.p[ 1 ] < 25, `it brought the ball back (to y ${ ball.p[ 1 ].toFixed( 0 ) })` );
	} );

	test( 'its pace follows the score: slower ahead, faster behind, never the full car', () => {
		const match = play();
		const level = rivalTop( match );
		assert.ok( level < CAR.top * 0.8 );
		match.you = 3;
		assert.ok( rivalTop( match ) > level && rivalTop( match ) <= CAR.top * RIVAL.most );
		match.you = 0;
		match.rival = 4;
		assert.ok( rivalTop( match ) < level && rivalTop( match ) >= CAR.top * RIVAL.least );
		assert.equal( rivalInput( newRival(), kickoff().ball, match ).boost, false );
	} );

	test( 'it is faster after each match you win in a row, and boosts on a long straight run', () => {
		const first = newMatch();
		const third = newMatch( 2 );
		assert.equal( first.streak, 0 );
		assert.ok( rivalTop( third ) > rivalTop( first ) );
		assert.ok( rivalTop( newMatch( 50 ) ) <= CAR.top * RIVAL.most );
		assert.equal( rivalInput( newRival(), kickoff().ball, first ).boost, false );
		assert.equal( rivalInput( newRival(), kickoff().ball, third ).boost, true );
	} );

	test( 'your aim is helped toward the goal ahead, never past it nor from a hit the other way', () => {
		const shot = ( heading, options ) => {
			const { ball, car } = kickoff( 6 );
			Object.assign( car, newCar( [ - Math.sin( heading ) * 3, - Math.cos( heading ) * 3, 0 ], heading ) );
			ball.p = [ 0, 0, BALL.radius ];
			car.v = vec.scale( car.f, 30 );
			assert.ok( hit( ball, car, options ).speed > 10 );
			return Math.atan2( ball.v[ 0 ], ball.v[ 1 ] );
		};
		const help = { assist: ASSIST, end: 1 };
		const plain = shot( 0.6 );
		const helped = shot( 0.6, help );
		assert.ok( helped > 0 && helped < plain * 0.6, `${ plain } helped to ${ helped }` );
		// (Too far round, or back toward your own goal: as it was hit.)
		assert.equal( shot( 1.4, help ), shot( 1.4 ) );
		assert.equal( shot( Math.PI, help ), shot( Math.PI ) );
		// Free play: either goal.
		assert.ok( Math.abs( shot( Math.PI - 0.6, { assist: ASSIST } ) ) > Math.abs( shot( Math.PI - 0.6 ) ) );
	} );

	test( 'two cars meeting are pushed apart and share their speed', () => {
		const a = newCar( [ 0, - 2, 0 ], 0 );
		const b = newCar( [ 0, 1.5, 0 ], Math.PI );
		a.v = [ 0, 20, 0 ];
		b.v = [ 0, - 10, 0 ];
		const met = bump( a, b );
		assert.equal( met, 30 );
		assert.ok( vec.length( vec.sub( a.p, b.p ) ) >= RIVAL.reach * 2 - 1e-6 );
		assert.ok( Math.abs( a.v[ 1 ] + b.v[ 1 ] - 10 ) < 1e-9 && a.v[ 1 ] < 0 && b.v[ 1 ] > 0, 'their speed is kept between them, each sent back' );
		assert.equal( bump( newCar( [ 0, - 20, 0 ] ), newCar( [ 0, 20, 0 ] ) ), 0 );
		// And the two driven at each other never pass through.
		const you = newCar( [ 0, - 30, 0 ], 0 );
		const it = newCar( [ 0, 30, 0 ], Math.PI );
		let least = Infinity;
		for ( let t = 0; t < 4; t += STEP ) {
			stepCar( you, { throttle: 1 }, STEP );
			stepCar( it, { throttle: 1 }, STEP );
			bump( you, it );
			least = Math.min( least, vec.length( vec.sub( you.p, it.p ) ) );
		}
		assert.ok( least > RIVAL.reach * 2 - 0.3 && you.p[ 1 ] < it.p[ 1 ] );
	} );

} );

describe( 'a goal seen again', () => {

	const frame = ( x, y ) => ( { ball: { p: [ x, y, 2.6 ], v: [ 0, 30, 0 ] }, car: { p: [ 0, y - 8, 0 ], v: [ 0, 30, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] } } );

	test( 'keeps the last few seconds only, and plays them in order to the goal', () => {

		const replay = createReplay();
		for ( let t = 0; t <= 10; t += 1 / 60 ) replay.keep( t, frame( 0, t * 10 ) );
		assert.ok( replay.worth );
		assert.ok( replay.long <= REPLAY.keep + 0.05 && replay.long > REPLAY.keep - 0.1 );
		assert.equal( replay.at( REPLAY.after - 0.1 ), null );
		let was = - Infinity;
		for ( let t = REPLAY.after; t < replay.until; t += 0.05 ) {

			const { ball, car, done } = replay.at( t );
			assert.ok( ball.p[ 1 ] >= was, 'never backwards' );
			assert.ok( Math.abs( ball.p[ 1 ] - car.p[ 1 ] - 8 ) < 1e-6, 'the car with the ball' );
			was = ball.p[ 1 ];
			assert.equal( done, t >= REPLAY.after + replay.long / REPLAY.pace - 1e-9 );

		}
		assert.ok( Math.abs( was - 100 ) < 0.5, 'ends where the goal was' );

	} );

	test( 'what is kept is not changed by the play going on, and a short play is not shown', () => {

		const replay = createReplay();
		const one = frame( 5, 0 );
		replay.keep( 0, one );
		one.ball.p[ 0 ] = 99;
		replay.keep( 0.5, frame( 5, 5 ) );
		assert.equal( replay.at( REPLAY.after ).ball.p[ 0 ], 5 );
		assert.equal( replay.worth, false );
		replay.clear();
		assert.equal( replay.long, 0 );

	} );

} );
