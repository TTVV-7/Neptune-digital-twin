// npm run test:plan-grid: the plan view's numbers in Node, with no browser (plan-grid.js): the
// 1-2-5 steps, the grid's minor and major lines and their labels, the scale bar, the frame on the
// ground and zooming about the cursor; and rays straight down from an orthographic view
// (view-ray.js).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three';
import { PLAN_ZOOM, gridLabel, gridLines, gridSteps, groundToScreen, lengthLabel, niceStep, orthoFrame, scaleBar, screenToGround, zoomAbout } from '../src/plan-grid.js';
import { setFromView, worldPerPixel } from '../src/view-ray.js';

const near = ( a, b, within, message ) => assert.ok( Math.abs( a - b ) <= within, `${ message ?? '' } ${ a } is not within ${ within } of ${ b }` );

test( 'niceStep: the 1-2-5 step at least this big', () => {

	assert.equal( niceStep( 0.13 ), 0.2 );
	assert.equal( niceStep( 3 ), 5 );
	assert.equal( niceStep( 7 ), 10 );
	assert.equal( niceStep( 1000 ), 1000 );
	assert.equal( niceStep( 0.1 ), 0.1 );
	assert.equal( niceStep( 0.3 ), 0.5 );
	assert.equal( niceStep( 24 ), 50 );

} );

test( 'gridSteps: minor lines at least 12 px apart, major ones a whole number of them and at least 60 px', () => {

	assert.deepEqual( gridSteps( 0.05 ), { minor: 1, major: 5 } );
	for ( const mpp of [ 0.004, 0.0137, 0.05, 0.31, 2, 7.3, 55 ] ) {

		const { minor, major } = gridSteps( mpp );
		assert.ok( minor / mpp >= 12, `minor ${ minor } at ${ mpp } m/px` );
		assert.ok( minor / mpp < 12 * 2.5 + 1e-9, `minor ${ minor } is the smallest at ${ mpp } m/px` );
		assert.ok( major / mpp >= 60, `major ${ major } at ${ mpp } m/px` );
		const n = major / minor;
		assert.ok( Math.abs( n - Math.round( n ) ) < 1e-9 && n >= 2, `major ${ major } is a whole number of minor ${ minor }` );

	}

	const at2 = gridSteps( 2 );
	assert.equal( at2.minor, 50 );
	assert.ok( at2.major >= 120 );

} );

test( 'gridLines: whole steps from the site point, multiples of the major step marked', () => {

	const lines = gridLines( { east0: - 13.2, east1: 41, north0: 3.5, north1: 9.99 }, { minor: 1, major: 5 } );
	assert.equal( lines.east.length, 55 );
	assert.equal( lines.east[ 0 ].at, - 13 );
	assert.equal( lines.east.at( - 1 ).at, 41 );
	for ( const { at, major } of lines.east ) assert.equal( major, at % 5 === 0, `E${ at }` );
	assert.deepEqual( lines.north.map( l => l.at ), [ 4, 5, 6, 7, 8, 9 ] );
	// Steps under a metre come out tidy.
	const fine = gridLines( { east0: 0, east1: 1, north0: 0, north1: 0 }, { minor: 0.1, major: 0.5 } );
	assert.deepEqual( fine.east.map( l => l.at ), [ 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1 ] );
	assert.deepEqual( fine.east.filter( l => l.major ).map( l => l.at ), [ 0, 0.5, 1 ] );
	// Never more than 400 each way.
	const wide = gridLines( { east0: - 1e6, east1: 1e6, north0: 0, north1: 1 }, { minor: 1, major: 5 } );
	assert.ok( wide.east.length <= 400 );

} );

test( 'gridLabel: as view_site labels its grid', () => {

	assert.equal( gridLabel( 20, 'east' ), 'E+20' );
	assert.equal( gridLabel( - 15, 'east' ), 'E-15' );
	assert.equal( gridLabel( 0, 'north' ), 'N0' );
	assert.equal( gridLabel( - 0, 'north' ), 'N0' );
	assert.equal( gridLabel( 2.5, 'north' ), 'N+2.5' );
	assert.equal( gridLabel( 0.30000000000000004, 'east' ), 'E+0.3' );

} );

test( 'scaleBar: a 1-2-5 length 80 to 160 px long, or the nearest', () => {

	assert.deepEqual( scaleBar( 0.1 ), { metres: 10, pixels: 100, label: '10 m' } );
	const km = scaleBar( 7.3 );
	assert.equal( km.metres, 1000 );
	assert.equal( km.label, '1 km' );
	near( km.pixels, 1000 / 7.3, 1e-9 );
	for ( const mpp of [ 0.004, 0.0251, 0.05, 0.31, 2, 7.3, 55 ] ) {

		const bar = scaleBar( mpp );
		assert.ok( bar.pixels >= 79 && bar.pixels <= 200, `${ bar.label } is ${ bar.pixels } px at ${ mpp } m/px` );
		assert.match( bar.label, /^\d+(\.\d+)? (m|km|cm)$/ );

	}

	assert.equal( lengthLabel( 0.5 ), '50 cm' );
	assert.equal( lengthLabel( 2000 ), '2 km' );
	assert.equal( lengthLabel( 20 ), '20 m' );

} );

test( 'orthoFrame, screenToGround and groundToScreen: north up, east to the right', () => {

	const view = { east: 10, north: - 4, halfHeight: 20 };
	assert.deepEqual( orthoFrame( { ...view, aspect: 1.5 } ), { left: - 20, right: 40, top: 16, bottom: - 24 } );
	assert.deepEqual( screenToGround( view, 1.5, 1, 1 ), { east: 40, north: 16 } );
	assert.deepEqual( screenToGround( view, 1.5, - 1, 0 ), { east: - 20, north: - 4 } );
	const back = groundToScreen( view, 1.5, 25, 6 );
	near( back.x, 0.5, 1e-12 );
	near( back.y, 0.5, 1e-12 );

} );

test( 'zoomAbout: the point under the cursor stays under it, and the limits hold', () => {

	const start = { east: 12.5, north: - 40, halfHeight: 60 };
	const cursor = { east: 30, north: - 22 };
	const aspect = 1.6;
	const before = groundToScreen( start, aspect, cursor.east, cursor.north );
	const zoomedIn = zoomAbout( start, cursor, 0.5 );
	assert.equal( zoomedIn.halfHeight, 30 );
	const during = groundToScreen( zoomedIn, aspect, cursor.east, cursor.north );
	near( during.x, before.x, 1e-12 );
	near( during.y, before.y, 1e-12 );
	const back = zoomAbout( zoomedIn, cursor, 2 );
	for ( const key of [ 'east', 'north', 'halfHeight' ] ) near( back[ key ], start[ key ], 1e-9, key );

	// In past the nearest: it stops there, and the point still stays.
	const close = zoomAbout( { east: 0, north: 0, halfHeight: 3 }, { east: 2, north: 1 }, 0.1 );
	assert.equal( close.halfHeight, PLAN_ZOOM.min );
	const ndc = groundToScreen( close, aspect, 2, 1 );
	const was = groundToScreen( { east: 0, north: 0, halfHeight: 3 }, aspect, 2, 1 );
	near( ndc.x, was.x, 1e-12 );
	near( ndc.y, was.y, 1e-12 );
	// Out past the farthest: it stops there.
	assert.equal( zoomAbout( { east: 0, north: 0, halfHeight: 4000 }, { east: 0, north: 0 }, 4 ).halfHeight, PLAN_ZOOM.max );

} );

test( 'setFromView: straight down from the point on screen in plan view, as before otherwise', () => {

	// The one PerspectiveCamera, given an orthographic projection by hand as plan-view.js does:
	// looking straight down, north (+z) up on screen and east (-x) to the right.
	const camera = new PerspectiveCamera( 70, 1.6, 0.1, 60000 );
	camera.position.set( - 30, 200, 12 );
	camera.rotation.set( - Math.PI / 2, Math.PI, 0, 'YXZ' );
	camera.updateMatrixWorld();
	const view = { east: 30, north: 12, halfHeight: 25 };
	const aspect = 1.6;
	const halfWidth = view.halfHeight * aspect;
	camera.projectionMatrix.makeOrthographic( - halfWidth, halfWidth, view.halfHeight, - view.halfHeight, 1, 3200 );
	camera.projectionMatrixInverse.copy( camera.projectionMatrix ).invert();
	camera.userData.plan = { halfHeight: view.halfHeight };
	const frame = orthoFrame( { ...view, aspect } );
	const raycaster = new Raycaster();
	for ( const [ x, y ] of [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ], [ 0.25, - 0.5 ] ] ) {

		setFromView( raycaster, new Vector2( x, y ), camera );
		const { origin, direction } = raycaster.ray;
		assert.deepEqual( direction.toArray(), [ 0, - 1, 0 ] );
		const ground = screenToGround( view, aspect, x, y );
		near( - origin.x, ground.east, 1e-9, 'east' );
		near( origin.z, ground.north, 1e-9, 'north' );
		near( origin.y, 199, 1e-9, 'at the near plane' );
		if ( Math.abs( x ) === 1 ) near( - origin.x, x < 0 ? frame.left : frame.right, 1e-9 );
		if ( Math.abs( y ) === 1 ) near( origin.z, y < 0 ? frame.bottom : frame.top, 1e-9 );
		assert.equal( raycaster.camera, camera );

	}

	assert.equal( worldPerPixel( camera, new Vector3( 5, 0, 5 ), 800 ), 2 * 25 / 800 );

	// Not in plan view: exactly setFromCamera's ray, and the perspective formula.
	const plain = new PerspectiveCamera( 70, 1.6, 0.1, 60000 );
	plain.position.set( 3, 40, - 7 );
	plain.rotation.set( - 0.6, 0.4, 0, 'YXZ' );
	plain.updateMatrixWorld();
	plain.updateProjectionMatrix();
	const ndc = new Vector2( 0.3, - 0.2 );
	const ours = setFromView( new Raycaster(), ndc, plain ).ray;
	const theirs = new Raycaster();
	theirs.setFromCamera( ndc, plain );
	assert.ok( ours.origin.equals( theirs.ray.origin ) && ours.direction.equals( theirs.ray.direction ) );
	const point = new Vector3( 10, 0, 4 );
	near( worldPerPixel( plain, point, 800 ), 2 * plain.position.distanceTo( point ) * Math.tan( 35 * Math.PI / 180 ) / 800, 1e-12 );

} );
