// npm run test:drive-physics: World Drive's real physics (src/drive-physics.js, Rapier) on a made-up
// patch of ground, stepped at 60 frames a second with no browser: a car of a pickup's size speeds
// up, turns the way it's steered, brakes, slides on the handbrake, flies off a ramp and lands, is
// stopped hard by a wall (a crash), and is put back on its wheels when it's left on its roof.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Vector3 } from 'three';
import { PhysicsCar, loadPhysics } from '../src/drive-physics.js';

const RAPIER = await loadPhysics();
const DT = 1 / 60;

// Flat ground 400 m across, with `extra` meshes on it (a wall, a ramp).
function world( extra = [] ) {

	const group = new Group();
	const ground = new Mesh( new PlaneGeometry( 400, 400, 40, 40 ).rotateX( - Math.PI / 2 ), new MeshBasicMaterial() );
	group.add( ground, ...extra );
	group.updateMatrixWorld( true );
	return group;

}

// drive.js's side of it, as far as the physics reads and writes it: a pickup's box (4.6 x 1.9 x 1.8 m).
function car( group, { heading = 0 } = {} ) {

	const pivot = new Object3D();
	const flashes = [];
	const drive = {
		entry: { pivot }, half: new Vector3( 0.95, 0.9, 2.3 ), centre: new Vector3( 0, 0.9, 0 ), height: 1.8, width: 1.9, wheelbase: 2.76,
		fall: 9.81, fallReset: 200, clock: 0, surfaceOf: null, getColliders: () => [ group ],
		east: 0, north: 0, y: 0, heading, pitch: 0, roll: 0, speed: 0, vy: 0, grounded: true,
		hud: { flash: text => flashes.push( text ) }, flashes,
	};
	const physics = new PhysicsCar( RAPIER, drive );
	return { drive, physics };

}

const INPUT = { throttle: false, brake: false, handbrake: false, steer: 0, boosting: false, top: 160 / 3.6, accel: 6, brakeRate: 9, reverse: 30 / 3.6 };

function run( { drive, physics }, seconds, input = {} ) {

	let hit = 0;
	for ( let t = 0; t < seconds; t += DT ) {

		drive.clock += DT;
		hit = Math.max( hit, physics.step( DT, { ...INPUT, ...input } ) );

	}

	return hit;

}

test( 'Rapier loads', () => assert.ok( RAPIER, 'Rapier loaded' ) );

test( 'it settles on its springs on flat ground and stays put', () => {

	const c = car( world() );
	run( c, 2 );
	assert.ok( c.drive.grounded, 'on its wheels' );
	assert.ok( Math.abs( c.drive.y ) < 0.3, `at the ground (${ c.drive.y.toFixed( 2 ) } m)` );
	assert.ok( Math.abs( c.drive.pitch ) < 0.02 && Math.abs( c.drive.roll ) < 0.02, 'level' );
	assert.ok( Math.hypot( c.drive.east, c.drive.north ) < 0.2, 'not drifting off' );

} );

test( 'the gas takes it the way it faces, up towards its top speed', () => {

	const c = car( world(), { heading: 90 } );
	run( c, 1 );
	run( c, 6, { throttle: true } );
	assert.ok( c.drive.speed > 20, `going (${ ( c.drive.speed * 3.6 ).toFixed( 0 ) } km/h)` );
	assert.ok( c.drive.east > 40 && Math.abs( c.drive.north ) < 3, `east, as it faced (${ c.drive.east.toFixed( 1 ) }, ${ c.drive.north.toFixed( 1 ) })` );
	assert.ok( Math.abs( c.drive.heading - 90 ) < 5, 'still facing east' );

} );

test( 'steered right it turns right (its heading goes up), left it turns left', () => {

	for ( const [ steer, sign ] of [ [ 1, 1 ], [ - 1, - 1 ] ] ) {

		const c = car( world(), { heading: 0 } );
		run( c, 1 );
		run( c, 3, { throttle: true } );
		const before = c.drive.heading;
		run( c, 1.5, { throttle: true, steer } );
		const turned = ( ( c.drive.heading - before + 540 ) % 360 ) - 180;
		assert.ok( turned * sign > 20, `turned ${ turned.toFixed( 0 ) }° steering ${ steer }` );
		assert.ok( c.drive.grounded && Math.abs( c.drive.roll ) < 0.5, 'still on its wheels' );

	}

} );

test( 'the brake stops it, and the handbrake slides its back out in a turn', () => {

	const c = car( world() );
	run( c, 1 );
	run( c, 5, { throttle: true } );
	const speed = c.drive.speed;
	run( c, 3, { brake: true } );
	assert.ok( speed > 15 && Math.abs( c.drive.speed ) < 1.5, `stopped from ${ ( speed * 3.6 ).toFixed( 0 ) } km/h (${ c.drive.speed.toFixed( 1 ) })` );

	const d = car( world() );
	run( d, 1 );
	run( d, 5, { throttle: true } );
	let most = 0;
	for ( let i = 0; i < 40; i ++ ) {

		run( d, DT, { steer: 1, handbrake: true } );
		most = Math.max( most, d.physics.sliding );

	}

	assert.ok( most > 0.3, `slid on the handbrake (${ most.toFixed( 2 ) })` );

} );

test( 'off a ramp it flies, and lands on its wheels', () => {

	const ramp = new Mesh( new BoxGeometry( 6, 0.5, 10 ), new MeshBasicMaterial() );
	ramp.position.set( 0, 0.9, 40 );
	ramp.rotation.x = - 0.28;
	const c = car( world( [ ramp ] ) );
	run( c, 1 );
	let air = 0;
	for ( let t = 0; t < 8; t += DT ) {

		run( c, DT, { throttle: true } );
		if ( ! c.drive.grounded ) air += DT;

	}

	assert.ok( air > 0.4, `in the air ${ air.toFixed( 2 ) } s` );
	run( c, 2 );
	assert.ok( c.drive.grounded && Math.abs( c.drive.roll ) < 0.5, 'landed on its wheels' );

} );

test( 'a wall stops it hard: a crash', () => {

	const wall = new Mesh( new BoxGeometry( 30, 6, 1 ), new MeshBasicMaterial() );
	wall.position.set( 0, 3, 50 );
	const c = car( world( [ wall ] ) );
	run( c, 1 );
	const hit = run( c, 7, { throttle: true } );
	assert.ok( hit > 8, `a hard hit (${ hit.toFixed( 1 ) } m/s lost in a step)` );
	assert.ok( c.drive.north < 50, `stopped short of going through (${ c.drive.north.toFixed( 1 ) })` );

} );

test( 'left on its roof, it is put back on its wheels', () => {

	const c = car( world() );
	c.drive.roll = Math.PI;
	c.drive.y = 1;
	run( c, 5 );
	assert.ok( c.drive.flashes.includes( 'Back on its wheels' ), 'said so' );
	assert.ok( c.drive.grounded && Math.abs( c.drive.roll ) < 0.3, 'upright' );

} );
