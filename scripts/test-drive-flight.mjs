// npm run test:drive-flight: the plane's flight rules (src/plane-flight.js), in node: momentum (the
// way it travels following the way it points, slower fast), energy (climbing costs speed, diving
// gives it), the stall (only slow and climbing, after a warning), the quicker climb low down, and the
// dash's double tap.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { CLIMB_EASE, DASH, FLIGHT, climbRate, courseStep, createDashes, energyStep, stallStep } from '../src/plane-flight.js';
import { planeClimbRate } from '../src/plane.js';

const DT = 1 / 60;
const gap = ( a, b ) => Math.abs( ( ( a - b ) % 360 + 540 ) % 360 - 180 );

describe( 'momentum', () => {

	test( 'hands off it flies straight', () => {

		let course = 30;
		for ( let t = 0; t < 5; t += DT ) course = courseStep( course, 30, 1, DT, 'free' );
		assert.equal( course, 30 );

	} );

	test( 'a slide settles, without overshooting, and is wider fast than slow', () => {

		let course = 0;
		let time = 0;
		for ( ; time < 2 && gap( course, 40 ) > 0.5; time += DT ) {

			course = courseStep( course, 40, 1, DT, 'free' );
			assert.ok( course <= 40 + 1e-9, 'no overshoot' );

		}

		assert.ok( gap( course, 40 ) <= 0.5, `${ course } after ${ time } s` );
		const after = share => {

			let c = 0;
			for ( let t = 0; t < 0.3; t += DT ) c = courseStep( c, 40, share, DT, 'free' );
			return gap( c, 40 );

		};
		assert.ok( after( 1 ) > after( 0.2 ) );
		assert.ok( FLIGHT.free.grip[ 0 ] > FLIGHT.free.grip[ 1 ] );

	} );

} );

describe( 'energy', () => {

	test( 'climbing costs speed, diving gives it', () => {

		let up = 60, down = 60;
		for ( let t = 0; t < 1; t += DT ) {

			up = energyStep( up, 20, DT, 'free' );
			down = energyStep( down, - 20, DT, 'free' );

		}

		assert.ok( up < 60 && down > 60, JSON.stringify( { up, down } ) );
		assert.equal( energyStep( 0.01, 50, 1, 'free' ), 0 );
		assert.equal( energyStep( 60, 0, 1, 'free' ), 60 );

	} );

} );

describe( 'the stall', () => {

	const run = ( seconds, speed, vy, mode = 'free' ) => {

		let state = { timer: 0, stalled: false, warn: false };
		const warned = [];
		for ( let t = 0; t < seconds; t += DT ) {

			state = stallStep( state, { speed, vy, dt: DT, mode } );
			if ( state.warn ) warned.push( t );

		}

		return { state, warned };

	};

	test( 'a cruise climb doesn\'t stall', () => {

		assert.equal( run( 10, 60, 15 ).state.stalled, false );
		assert.ok( FLIGHT.free.stall < 60 );

	} );

	test( 'level or diving slow doesn\'t stall', () => {

		assert.equal( run( 5, 5, 0 ).state.stalled, false );
		assert.equal( run( 5, 5, - 10 ).state.stalled, false );

	} );

	test( 'slow and climbing stalls, after a warning, and recovers past 1.2 times the stall speed', () => {

		const slow = FLIGHT.free.stall * 0.5;
		const early = run( 0.4, slow, 10 );
		assert.equal( early.state.stalled, false );
		assert.deepEqual( early.warned.length, 1 );
		assert.equal( FLIGHT.free.warn, 0.5 );
		const late = run( 0.7, slow, 10 );
		assert.equal( late.state.stalled, true );
		let state = late.state;
		state = stallStep( state, { speed: FLIGHT.free.stall * 1.1, vy: - 5, dt: DT, mode: 'free' } );
		assert.equal( state.stalled, true, 'not yet' );
		state = stallStep( state, { speed: FLIGHT.free.stall * 1.25, vy: - 5, dt: DT, mode: 'free' } );
		assert.equal( state.stalled, false );

	} );

} );

describe( 'the climb', () => {

	test( 'quicker low down', () => {

		for ( const h of [ 0, 50, 200 ] ) assert.ok( climbRate( h ) >= 3 * planeClimbRate( h ), `${ h } m: ${ climbRate( h ) }` );
		assert.ok( CLIMB_EASE >= 7.5 );
		for ( let h = 0; h < 5000; h += 50 ) assert.ok( climbRate( h + 50 ) >= climbRate( h ) );

	} );

} );

describe( 'the dash', () => {

	test( 'a double tap dashes', () => {

		const dashes = createDashes();
		assert.equal( dashes.press( 'left', 0 ), null );
		assert.equal( dashes.press( 'left', 0.2 ), 'left' );
		assert.equal( DASH.window, 0.3 );

	} );

	test( 'slow taps never dash', () => {

		const dashes = createDashes();
		for ( let i = 0; i < 6; i ++ ) assert.equal( dashes.press( 'right', i * 0.5 ), null );

	} );

	test( 'two directions don\'t dash', () => {

		const dashes = createDashes();
		dashes.press( 'left', 0 );
		assert.equal( dashes.press( 'right', 0.2 ), null );

	} );

	test( 'a cooldown after one', () => {

		const dashes = createDashes();
		dashes.press( 'up', 0 );
		assert.equal( dashes.press( 'up', 0.1 ), 'up' );
		dashes.press( 'up', 0.5 );
		assert.equal( dashes.press( 'up', 0.6 ), null );
		assert.equal( dashes.ready( 0.6 ), false );
		dashes.press( 'up', 1.3 );
		assert.equal( dashes.press( 'up', 1.5 ), 'up' );
		assert.equal( DASH.cooldown, 1 );

	} );

} );

describe( 'a dash already made (the stick times its own flicks)', () => {

	test( 'taken unless in the cooldown', () => {

		const dashes = createDashes();
		assert.equal( dashes.take( 0 ), true );
		assert.equal( dashes.take( 0.5 ), false );
		assert.equal( dashes.press( 'up', 0.6 ), null );
		assert.equal( dashes.take( 1.2 ), true );

	} );

} );

