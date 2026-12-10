// npm run test:drive-realistic: World Drive's Realistic driving (src/drive.js's REAL, the pause
// menu's switch), in node, no browser, on a Driver made without its constructor as
// scripts/test-drive-surface.mjs's are: steering by the turning circle (no spinning on the spot at
// walking pace), a bend taken too fast running wide with the tyres squealing, the handbrake, rolling
// on when let go of, braking no harder than the tyres hold, and Space never a drift or a hop.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Driver } from '../src/drive.js';

const DT = 1 / 60;
const G = 9.81;

function car( { speed = 10, realistic = true, keys = [], surface = null } = {} ) {

	const d = Object.create( Driver.prototype );
	Object.assign( d, {
		keys: new Set( keys ), clock: 0, speed, heading: 0, course: 0, steer: 0, grounded: true, driftHop: false,
		drifting: 0, driftTime: 0, driftLevel: 0, driftEnded: - Infinity, boost: null, floats: false, wheelbase: 2.7,
		spec: { topSpeed: 160, accel: 6, brake: 11, reverse: 30 }, fx: null, air: null, flying: false, spin: 0, gravity: 1,
		slip: { held: 0, extra: 0 }, realistic, overGrip: 0,
		handling: { grip: 12, slip: 2, driftYaw: [ 40, 110 ], turn: [ 150, 55 ], lock: 35, pivot: 0, drag: 1 },
		hud: { flash() {} }, jolt() {},
	} );
	d.surfaceOf = () => surface;
	return d;

}

// Steered for `seconds` (1 right, -1 left), at a steady speed; the heading turned (degrees).
function turned( d, seconds, steer = 1 ) {

	const from = d.heading;
	const speed = d.speed;
	for ( let t = 0; t < seconds; t += DT ) {

		d.kartSteer( DT, steer );
		d.speed = d.keys.has( 'Space' ) ? d.speed : speed;

	}

	return d.heading - from;

}

describe( 'realistic driving', () => {

	test( 'at walking pace it turns by its turning circle, not on the spot', () => {

		const real = turned( car( { speed: 1.5 } ), 1 );
		const kart = turned( car( { speed: 1.5, realistic: false } ), 1 );
		// v / wheelbase × tan(35°) is about 22°/s; the kart's 150°/s cap isn't reached, but its lock is the same.
		assert.ok( real < 25, `${ real }` );
		assert.ok( real > 10, `${ real }` );
		assert.ok( kart >= real * 0.9 );

	} );

	test( 'the wheel turns, not snaps', () => {

		const d = car( { speed: 10 } );
		d.kartSteer( DT, 1 );
		assert.ok( d.steer < 0.1 );
		for ( let i = 0; i < 60; i ++ ) d.kartSteer( DT, 1 );
		assert.ok( d.steer > 0.9 );

	} );

	test( 'too fast for the bend: it runs wide, held to the tyres\' grip, and squeals', () => {

		const d = car( { speed: 40 } );
		const degrees = turned( d, 2 );
		const yaw = degrees / 2 * Math.PI / 180;
		// Sideways acceleration v × yaw never past about 0.95 g.
		assert.ok( 40 * yaw <= 0.95 * G * 1.01, `${ 40 * yaw }` );
		assert.ok( d.overGrip > 0 );
		// The kart, steered the same, turns far tighter.
		const kart = car( { speed: 40, realistic: false } );
		assert.ok( turned( kart, 2 ) > degrees );

	} );

	test( 'gentle steering at speed holds, with no squeal', () => {

		const d = car( { speed: 30 } );
		turned( d, 2, 0.1 );
		assert.equal( d.overGrip, 0 );

	} );

	test( 'the handbrake slows it and swings it round faster', () => {

		const plain = car( { speed: 15 } );
		const pulled = car( { speed: 15, keys: [ 'Space' ] } );
		const a = turned( plain, 1 );
		const b = turned( pulled, 1 );
		assert.ok( b > a, `${ a } ${ b }` );
		assert.ok( pulled.speed < 15 );
		// The way it travels lags behind its nose: a slide.
		assert.ok( Math.abs( pulled.heading - pulled.course ) > Math.abs( plain.heading - plain.course ) );

	} );

	test( 'no drift: Space held and steered never starts one', () => {

		const d = car( { speed: 20, keys: [ 'Space' ] } );
		turned( d, 1 );
		assert.equal( d.drifting, 0 );

	} );

	test( 'let go, it rolls on; braking no harder than the tyres hold', () => {

		const d = car( { speed: 27.8 } );
		d.realPedals( 1, { throttle: false, brake: false, boost: false, top: 160 / 3.6 } );
		// About 0.8 m/s² at 100 km/h: still over 26 m/s a second later.
		assert.ok( d.speed > 26.5 && d.speed < 27.8, `${ d.speed }` );
		const b = car( { speed: 27.8 } );
		b.realPedals( 1, { throttle: false, brake: true, boost: false, top: 160 / 3.6 } );
		assert.ok( 27.8 - b.speed <= 0.95 * G + 1e-6, `${ 27.8 - b.speed }` );
		assert.ok( 27.8 - b.speed > 8 );

	} );

	test( 'on loose ground less grip still', () => {

		const earth = car( { speed: 25 } );
		const moon = car( { speed: 25, surface: { grip: 0.35 } } );
		const a = turned( earth, 1 );
		const b = turned( moon, 1 );
		assert.ok( b < a );

	} );

	test( 'Space pressed is no hop', () => {

		const d = car( { speed: 10 } );
		Object.assign( d, { active: true, pressedAt: new Map(), machine: null, aircraft: null, booster: false, drift: true, launch: false, vy: 0 } );
		d.press( 'Space' );
		assert.equal( d.grounded, true );
		assert.equal( d.vy, 0 );
		assert.equal( d.spaceTap ?? null, null );

	} );

} );
