// npm run test:foot-follow: the sums behind City Drive's walking (src/drive-app/foot-follow.js), in
// node: the way a key goes from where the camera looks, the body turning to it, a stick's paces, the
// camera's swing behind, a jump pressed a moment early or late, and feet that don't slide.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createJumpTimer, FOLLOW, footAt, gaitOf, paceFacing, paceOf, pushOf, shortest, swingBehind, trail, turnToward, wayOf } from '../src/drive-app/foot-follow.js';

const near = ( a, b, by, what ) => assert.ok( Math.abs( a - b ) <= by, `${ what ?? '' } ${ a } is not within ${ by } of ${ b }` );

test( 'the way asked for is the camera\'s', () => {

	near( wayOf( 0, 0, 1 ), 0, 1e-9, 'W' );
	near( wayOf( 90, 0, 1 ), 90, 1e-9, 'W, the camera turned right' );
	near( wayOf( 90, - 1, 0 ), 0, 1e-9, 'A' );
	near( wayOf( 90, 1, 0 ), 180, 1e-9, 'D' );
	near( wayOf( 300, 0, - 1 ), 120, 1e-9, 'S' );
	near( wayOf( 350, 1, 1 ), 35, 1e-9, 'W and D' );
	near( pushOf( { x: 1, y: 1 }, { x: 0, y: 0 } ).push, 1, 1e-9, 'no faster on the diagonal' );

} );

test( 'the body turns the shortest way, quickly, without a snap or going past', () => {

	assert.equal( shortest( 350 ), - 10 );
	assert.ok( turnToward( 350, 20, 720, 0.016 ) > 350, 'up through north' );
	for ( const dt of [ 1 / 144, 1 / 60, 1 / 30, 0.1 ] ) {

		let heading = 10, t = 0;
		while ( Math.abs( shortest( 190 - heading ) ) > 3 ) {

			const next = turnToward( heading, 190, FOLLOW.turn, dt );
			assert.ok( Math.abs( shortest( next - heading ) ) <= FOLLOW.turn * dt + 1e-9 );
			heading = next;
			t += dt;

		}

		assert.ok( t > 0.2 && t < 0.55, `half a turn in ${ t.toFixed( 2 ) } s at ${ Math.round( 1 / dt ) } a second` );

	}

	assert.ok( paceFacing( 180 ) < 0.2 && paceFacing( 0 ) === 1 );

} );

test( 'a stick strolls, walks and jogs', () => {

	assert.equal( paceOf( 0.05 ), 0 );
	assert.ok( paceOf( 0.3 ) > 0.9 && paceOf( 0.3 ) < 1.7 );
	near( paceOf( 0.85 ), FOLLOW.jog, 1e-9 );
	near( paceOf( 1 ), FOLLOW.jog, 1e-9 );

} );

test( 'the camera swings behind gently, never while you look or when you walk at it', () => {

	assert.equal( swingBehind( 90, 0.5 ), 0, 'just turned by hand' );
	near( swingBehind( 90, 9 ), FOLLOW.swing, 1e-9 );
	near( swingBehind( - 90, 9 ), - FOLLOW.swing, 1e-9 );
	assert.equal( swingBehind( 0, 9 ), 0 );
	near( swingBehind( 180, 9 ), 0, 1e-9 );
	near( swingBehind( 135, 9 ), 0, 1e-9 );
	// Jogging with A held: a circle some metres across, not a spin.
	assert.ok( FOLLOW.jog / ( FOLLOW.swing * Math.PI / 180 ) > 5 );

} );

test( 'a jump pressed just before landing, or just off an edge, still jumps', () => {

	const dt = 0.02;
	const run = ( asked, landing ) => {

		const timer = createJumpTimer();
		let jumped = null;
		for ( let i = 0; i < 40; i ++ ) {

			if ( i === asked ) timer.ask();
			if ( timer.update( dt, landing( i ) ) ) {

				assert.equal( jumped, null, 'once' );
				jumped = i;

			}

		}

		return jumped;

	};

	assert.equal( run( 10, () => true ), 10, 'at once on the ground' );
	assert.equal( run( 10, i => i >= 15 ), 15, '0.1 s before landing' );
	assert.equal( run( 10, i => i >= 20 ), null, 'not 0.2 s before' );
	assert.equal( run( 10, i => i < 7 ), 10, '0.08 s off an edge' );
	assert.equal( run( 10, i => i < 3 ), null, 'not 0.16 s off it' );

} );

test( 'the camera follows a steady run just as far behind at any frame rate', () => {

	for ( const step of [ () => 1 / 120, () => 1 / 30, i => i % 3 ? 0.012 : 0.03 ] ) {

		let behind = 0;
		for ( let i = 0, t = 0; t < 2; i ++ ) {

			const dt = step( i );
			behind = trail( behind, 6.5 * dt, 14, dt );
			t += dt;

		}

		near( behind, 6.5 / 14, 1e-3 );

	}

} );

test( 'a planted foot goes back as fast as the body goes on, at a believable pace', () => {

	for ( const [ speed, least, most ] of [ [ 1.4, 1.8, 2.8 ], [ FOLLOW.jog, 2.5, 3.4 ], [ FOLLOW.run, 3.4, 4.4 ] ] ) {

		const { half, stance, rate } = gaitOf( speed );
		assert.ok( rate * 2 >= least && rate * 2 <= most, `${ ( rate * 2 ).toFixed( 1 ) } steps a second at ${ speed } m/s` );
		const at = t => footAt( Math.PI + t * rate * Math.PI * 2, stance ).z * half;
		near( ( at( 0.02 ) - at( - 0.02 ) ) / 0.04, speed, 1e-6, 'the foot\'s speed' );
		near( footAt( Math.PI, stance ).z, 0, 1e-9 );
		assert.equal( footAt( Math.PI, stance ).up, 0 );
		assert.ok( footAt( 0, stance ).up > 0.9 );

	}

} );
