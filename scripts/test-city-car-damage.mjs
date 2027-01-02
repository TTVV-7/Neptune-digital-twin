// npm run test:city-car-damage: what a crash does to the car itself (the numbers of
// src/drive-app/city/car-damage.js; the parts coming off a real ride are in test-city-crashes-ui.mjs).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCarDamage, dentOf, panelsOf, stanceOf } from '../src/drive-app/city/car-damage.js';

const WHEELS = [ [ - 0.8, - 1.3 ], [ 0.8, - 1.3 ], [ - 0.8, 1.3 ], [ 0.8, 1.3 ] ].map( ( [ x, z ] ) => ( { x, z, radius: 0.33, drop: 0 } ) );

test( 'a harder hit dents deeper and wider, a small ride less', () => {

	assert.ok( dentOf( 30, 1.8 ).deep > 2 * dentOf( 10, 1.8 ).deep );
	assert.ok( dentOf( 30, 1.8 ).reach > dentOf( 10, 1.8 ).reach );
	assert.ok( dentOf( 20, 0.8 ).deep < dentOf( 20, 1.8 ).deep / 2 );
	assert.ok( dentOf( 200, 3 ).deep < 0.5 );

} );

test( 'a car without a wheel is down on that corner', () => {

	const without = i => stanceOf( WHEELS.map( ( w, k ) => ( { ...w, drop: k === i ? 0.2 : 0 } ) ) );
	assert.deepEqual( stanceOf( WHEELS ), { down: 0, pitch: 0, roll: 0 } );
	// Front left: nose down (about x, the nose at -z, that's less than none), and over to its left.
	assert.ok( without( 0 ).pitch < 0 && without( 0 ).roll > 0 && without( 0 ).down > 0 );
	assert.ok( without( 3 ).pitch > 0 && without( 3 ).roll < 0 );
	const flat = stanceOf( WHEELS.map( w => ( { ...w, drop: 0.2 } ) ) );
	assert.ok( Math.abs( flat.pitch ) + Math.abs( flat.roll ) < 1e-9 && Math.abs( flat.down - 0.2 ) < 1e-9 );

} );

test( 'a car\'s panels: two doors between its wheels, a hood in front, none on two wheels', () => {

	const box = new Box3( new Vector3( - 0.9, 0.2, - 2.2 ), new Vector3( 0.9, 1.4, 2.2 ) ), list = panelsOf( box, WHEELS );
	assert.deepEqual( list.map( p => p.kind ), [ 'door', 'door', 'hood', 'trunk', 'bumper', 'bumper' ] );
	for ( const door of list.slice( 0, 2 ) ) assert.ok( door.centre.z - door.half.z > - 1 && door.centre.z + door.half.z < 1 );
	assert.ok( list[ 2 ].centre.z < - 1.3 );
	assert.deepEqual( panelsOf( box, WHEELS.slice( 0, 2 ) ), [] );

} );

// A car of boxes, its wheels on hubs as cars.js has them.
function boxCar() {

	const pivot = new Group(), content = new Group(), paint = new MeshStandardMaterial();
	const body = new Mesh( mergeGeometries( [ new BoxGeometry( 1.8, 0.6, 4.4, 8, 8, 12 ).translate( 0, 0.5, 0 ), new BoxGeometry( 1.5, 0.6, 1.6 ).translate( 0, 1.1, 0.2 ) ] ), paint );
	content.add( body );
	for ( const { x, z } of WHEELS ) {

		const hub = new Group();
		hub.name = 'wheel hub';
		hub.userData.wheel = { radius: 0.33 };
		hub.position.set( x, 0.33, z );
		hub.add( new Mesh( new BoxGeometry( 0.2, 0.66, 0.66 ), paint ) );
		content.add( hub );

	}

	pivot.add( content );
	pivot.position.set( 500, 20, - 300 );
	pivot.rotation.y = 1;
	pivot.scale.setScalar( 0.85 );
	pivot.updateMatrixWorld( true );
	return { pivot, content, body, hubs: content.children.slice( 1 ) };

}

test( 'its own parts come off it, and go back on when it\'s mended', () => {

	const { pivot, content, body, hubs } = boxCar(), damage = createCarDamage(), step = ( n, how ) => { for ( let i = 0; i < n; i ++ ) damage.update( 1 / 60, how ); };
	damage.take( pivot );
	assert.deepEqual( damage.state.parts, [ 'wheel', 'wheel', 'wheel', 'wheel', 'door', 'door', 'hood', 'trunk', 'bumper', 'bumper' ] );
	assert.ok( damage.worn( body ) && ! damage.worn( hubs[ 0 ].children[ 0 ] ), 'its bodywork dents, its wheels don\'t' );
	step( 2 );
	assert.equal( damage.state.shown, 0, 'nothing shows on a whole car' );
	const nose = new Vector3( 0, 0.5, - 2.2 ).applyMatrix4( pivot.matrixWorld ), back = new Vector3( 0, 0, 1 ).transformDirection( pivot.matrixWorld );
	damage.dent( nose, back, 25 );
	const off = damage.tear( nose, 10, 1 );
	assert.equal( off.filter( p => p.kind === 'wheel' ).length, 1, 'one wheel of the four' );
	assert.equal( off.length, 7 );
	assert.equal( hubs.filter( h => ! h.visible ).length, 1, 'that wheel\'s gone from the car' );
	// Each is where it was on the car.
	const wheel = off.find( p => p.kind === 'wheel' );
	assert.ok( wheel.object.position.distanceTo( hubs.find( h => ! h.visible ).getWorldPosition( new Vector3() ) ) < 1e-3 );
	const hood = off.find( p => p.kind === 'hood' ).object.position.clone().applyMatrix4( pivot.matrixWorld.clone().invert() );
	assert.ok( hood.z < - 1 && hood.y > 0.5, `the hood at the front of it: ${ hood.toArray() }` );
	step( 60, { hurt: 0.5 } );
	assert.ok( content.position.y < 0 && content.quaternion.w < 1, 'down on that corner' );
	// Measured whole, then as it was.
	const asItWas = damage.whole();
	assert.equal( content.position.y, 0 );
	asItWas();
	assert.ok( content.position.y < 0 );
	assert.equal( damage.tear( nose, 10, 0 ).length, 0, 'nothing twice' );
	assert.ok( damage.mend() );
	step( 60 );
	assert.deepEqual( damage.state.lost, [] );
	assert.ok( hubs.every( h => h.visible && Math.abs( h.scale.x - 1 ) < 1e-9 ) );
	assert.equal( damage.state.shown, 0 );
	assert.ok( Math.abs( content.position.y ) < 1e-9 );

} );

test( 'a panel knocked loose hangs on, then works itself off as it\'s driven', () => {

	const { pivot, content } = boxCar(), damage = createCarDamage();
	damage.take( pivot );
	damage.update( 1 / 60 );
	assert.ok( damage.loosen( new Vector3( 0, 0.5, - 2.2 ).applyMatrix4( pivot.matrixWorld ) ) );
	assert.equal( damage.state.loose.length, 1 );
	assert.ok( content.children.some( o => /^off-/.test( o.name ) ) );
	let gone = [];
	for ( let i = 0; i < 600 && ! gone.length; i ++ ) gone = damage.update( 1 / 60, { hurt: 0.1, speed: 20 } );
	assert.equal( gone.length, 1 );
	damage.reset();
	assert.deepEqual( [ damage.state.loose, damage.state.lost ], [ [], [] ] );
	assert.ok( ! content.children.some( o => /^off-/.test( o.name ) ) );

} );

test( 'loose, a hood and a trunk lid swing up, a door out, and a bumper down to the road', () => {

	for ( const [ kind, way ] of [ [ 'hood', p => p.y ], [ 'trunk', p => p.y ], [ 'door', p => Math.abs( p.x ) ], [ 'bumper', p => - p.y ] ] ) {

		const { pivot, content } = boxCar(), damage = createCarDamage(), at = new Vector3( 0, 0.5, 0 ).applyMatrix4( pivot.matrixWorld );
		damage.take( pivot );
		damage.update( 1 / 60 );
		damage.loosen( at, kind );
		const part = content.children.find( o => o.name === `off-${ kind }` ), before = way( part.position );
		for ( let i = 0; i < 90; i ++ ) damage.update( 1 / 60, { hurt: 0.1, speed: 3 } );
		assert.ok( way( part.position ) > before + 0.05, `${ kind }: ${ before } to ${ way( part.position ) }` );

	}

} );
