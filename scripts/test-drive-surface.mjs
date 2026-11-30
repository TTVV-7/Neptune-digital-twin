// npm run test:drive-surface: World Drive's far worlds' ground (src/drive-surface.js and the
// Driver's use of it in src/drive.js), in node, no browser. The far worlds' surfaces (worlds.js):
// loose grip that never goes under a floor, oversteer that builds only from a turn held at speed
// and comes back quicker for steering into it, and the spin a hit sets going; then the Driver,
// made without its constructor (Object.create) as scripts/test-drive-plane.mjs's is: the Earth
// handling as it always has, the Moon running wider, a straight line staying straight, the
// hovercraft getting the grip but not the oversteer, a Space drift still paying its boost; hits on
// the far worlds skating and spinning the car along the ground; and tyre tracks.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Driver } from '../src/drive.js';
import { WORLDS } from '../src/drive-app/worlds.js';
import { GRIP_FLOOR, HIT_SPIN, OVERSTEER, oversteer, spinFromHit, surfaceHandling } from '../src/drive-surface.js';

const DT = 1 / 60;
const FAR = [ 'moon', 'mars', 'vesta', 'ceres' ];
const MOON = WORLDS.moon.surface;

// `oversteer` run for `seconds` from `state` with the same inputs each step.
function hold( state, seconds, inputs ) {

	for ( let t = 0; t < seconds - 1e-9; t += DT ) state = oversteer( state, { dt: DT, ...inputs } );
	return state;

}

describe( 'surfaces', () => {

	test( 'earth has no surface; the far worlds are looser, the smallest loosest', () => {

		assert.equal( WORLDS.earth.surface, undefined );
		for ( const id of FAR ) assert.ok( WORLDS[ id ].surface.grip < 1, id );
		assert.ok( WORLDS.moon.surface.grip < WORLDS.mars.surface.grip );
		assert.ok( WORLDS.vesta.surface.grip <= WORLDS.moon.surface.grip );
		assert.ok( WORLDS.ceres.surface.grip <= WORLDS.moon.surface.grip );
		for ( const id of FAR ) assert.ok( WORLDS[ id ].surface.trackLife > 0, id );
		// No air to blow them away: tracks last longer than on Mars.
		assert.ok( WORLDS.moon.surface.trackLife > WORLDS.mars.surface.trackLife );

	} );

	test( 'null surface returns the same handling', () => {

		const h = { grip: 12, slip: 2 };
		assert.equal( surfaceHandling( h, null ), h );

	} );

	test( 'grip scales and floors', () => {

		const h = { grip: 12, slip: 2 };
		const moon = surfaceHandling( h, { grip: 0.35 } );
		assert.ok( Math.abs( moon.grip - 4.2 ) < 1e-9 );
		assert.equal( moon.slip, 2 );
		assert.equal( h.grip, 12, 'not changed in place' );
		assert.equal( surfaceHandling( { grip: 1.4 }, { grip: 0.25 } ).grip, GRIP_FLOOR );
		assert.equal( GRIP_FLOOR, 1.2 );

	} );

	test( 'no steering, no oversteer', () => {

		const state = hold( { held: 0, extra: 0 }, 5, { steer: 0, speedShare: 1, surface: MOON } );
		assert.equal( state.extra, 0 );

	} );

	test( 'a held turn builds oversteer, then caps', () => {

		assert.equal( hold( { held: 0, extra: 0 }, 0.4, { steer: 1, speedShare: 0.8, surface: MOON } ).extra, 0 );
		const long = hold( { held: 0, extra: 0 }, 3, { steer: 1, speedShare: 0.8, surface: MOON } );
		assert.equal( long.extra, OVERSTEER.most );
		assert.equal( OVERSTEER.most, 30 );
		// The other way, the other way.
		assert.equal( hold( { held: 0, extra: 0 }, 3, { steer: - 1, speedShare: 0.8, surface: MOON } ).extra, - OVERSTEER.most );

	} );

	test( 'slow speed does not oversteer', () => {

		assert.equal( hold( { held: 0, extra: 0 }, 3, { steer: 1, speedShare: 0.3, surface: MOON } ).extra, 0 );

	} );

	test( 'counter-steer recovers faster than it fades', () => {

		const counter = hold( { held: 0, extra: 30 }, 0.2, { steer: - 1, speedShare: 0.8, surface: MOON } );
		const left = hold( { held: 0, extra: 30 }, 0.2, { steer: 0, speedShare: 0.8, surface: MOON } );
		assert.ok( counter.extra < left.extra, JSON.stringify( { counter, left } ) );
		assert.ok( counter.extra >= 0, 'not past straight' );

	} );

	test( 'no surface, no oversteer', () => {

		assert.deepEqual( oversteer( { held: 2, extra: 20 }, { steer: 1, speedShare: 1, dt: DT, surface: null } ), { held: 0, extra: 0 } );

	} );

	test( 'a hit\'s spin is capped and signed', () => {

		assert.equal( spinFromHit( 100, 1 ), HIT_SPIN.most );
		assert.equal( spinFromHit( 100, - 1 ), - HIT_SPIN.most );
		assert.equal( HIT_SPIN.most, 4 );
		assert.equal( spinFromHit( 4, 0 ), 0 );
		assert.ok( Math.abs( spinFromHit( 8, 0.5 ) - 8 * HIT_SPIN.per * 0.5 ) < 1e-9 );

	} );

} );

// A Driver on the ground with kart handling (World Drive's), going `speed` m/s, on `surface` (null:
// the Earth; or none at all, as before surfaces were). Only what kartSteer and crash look at.
function kart( { surface, speed = 25, floats = false, pivot = 0, noHook = false } = {} ) {

	const d = Object.create( Driver.prototype );
	const flashes = [];
	Object.assign( d, {
		keys: new Set(), clock: 0, speed, heading: 0, course: 0, steer: 0, grounded: true, driftHop: false,
		drifting: 0, driftTime: 0, driftLevel: 0, driftEnded: - Infinity, boost: null, floats, wheelbase: 2.6,
		spec: { topSpeed: 180 }, fx: null, air: null, flying: false,
		handling: { grip: 12, slip: 2, driftYaw: [ 40, 110 ], turn: [ 150, 55 ], lock: 35, pivot },
		hud: { flash: text => flashes.push( text ) },
		jolt() {},
	} );
	if ( ! noHook ) d.surfaceOf = () => surface ?? null;
	d.resetSurface();
	return { d, flashes };

}

// kartSteer for `seconds`, with `keys` held (the steering from them, as drive.js's update passes it).
function steerFor( d, seconds, keys = [] ) {

	d.keys = new Set( keys );
	const trace = [];
	for ( let t = 0; t < seconds - 1e-9; t += DT ) {

		d.clock += DT;
		d.kartSteer( DT, d.steerInput() );
		trace.push( [ d.heading, d.course ] );

	}

	return trace;

}

const gap = d => Math.abs( ( ( d.heading - d.course ) % 360 + 540 ) % 360 - 180 );

describe( 'Driver on a surface', () => {

	test( 'the earth handles as it always has', () => {

		const before = kart( { noHook: true } ).d;
		const earth = kart( { surface: null } ).d;
		const keys = [ [ 'KeyD' ], [], [ 'KeyA' ], [ 'KeyD' ] ];
		const a = [], b = [];
		for ( const held of keys ) {

			a.push( ...steerFor( before, 0.75, held ) );
			b.push( ...steerFor( earth, 0.75, held ) );

		}

		assert.deepEqual( b, a );

	} );

	test( 'the moon runs wider', () => {

		const earth = kart( { surface: null } ).d;
		const moon = kart( { surface: MOON } ).d;
		steerFor( earth, 2, [ 'KeyD' ] );
		steerFor( moon, 2, [ 'KeyD' ] );
		assert.ok( gap( moon ) > gap( earth ) + 1, JSON.stringify( { moon: gap( moon ), earth: gap( earth ) } ) );
		assert.ok( moon.sliding > 0 && moon.sliding <= 1 );
		assert.equal( earth.sliding, 0 );

	} );

	test( 'a straight line stays straight', () => {

		const { d } = kart( { surface: MOON, speed: 30 } );
		steerFor( d, 10 );
		assert.ok( gap( d ) < 0.01 );
		assert.equal( d.slip.extra, 0 );
		assert.equal( d.sliding, 0 );

	} );

	test( 'a long hold at speed swings the tail out', () => {

		const { d } = kart( { surface: MOON, speed: 40 } );
		steerFor( d, 3, [ 'KeyD' ] );
		assert.equal( d.slip.extra, OVERSTEER.most );

	} );

	test( 'the hovercraft and tracks get the grip but not the oversteer', () => {

		for ( const ride of [ { floats: true }, { pivot: 60 } ] ) {

			const { d } = kart( { surface: MOON, speed: 40, ...ride } );
			steerFor( d, 3, [ 'KeyD' ] );
			assert.equal( d.slip.extra, 0, JSON.stringify( ride ) );

		}

	} );

	test( 'a space drift still pays its boost', () => {

		const { d, flashes } = kart( { surface: MOON } );
		steerFor( d, 1, [ 'KeyD', 'Space' ] );
		assert.ok( d.drifting );
		steerFor( d, DT, [ 'KeyD' ] );
		assert.ok( d.boost, JSON.stringify( flashes ) );
		assert.ok( flashes.includes( 'Drift boost' ) );

	} );

	test( 'resetting clears the slide', () => {

		const { d } = kart( { surface: MOON } );
		d.slip = { held: 2, extra: 20 };
		d.sliding = 0.7;
		d.resetSurface();
		assert.deepEqual( d.slip, { held: 0, extra: 0 } );
		assert.equal( d.sliding, 0 );

	} );

} );
