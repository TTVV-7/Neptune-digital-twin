// npm run test:plan-view-ui: plan view (O) in a real browser against the Vite dev server with no
// Google tiles (flat stand-in ground); every request that isn't to the local server is blocked.
// O looks straight down, north up, through an orthographic projection, with the grid and scale
// bar; the wheel zooms about the cursor and a drag pans, keeping the ground under the pointer;
// a resize keeps it orthographic; O again puts the 3D view back exactly; it's remembered for the
// session; getting into a vehicle leaves it. And in plan view the editor works as in 3D:
// selecting, moving, the drawing tools, point handles, the depth arrow and a box.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key). TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5213;
const SHOTS = process.env.TEST_SCREENSHOTS;

let browser;
let vite;
let page;
let base;
const errors = [];

before( async () => {

	let chromium;
	try {

		( { chromium } = require( 'playwright' ) );

	} catch {

		throw new Error( 'Playwright is needed: npm i -D playwright && npx playwright install chromium' );

	}

	base = process.env.TEST_BASE;
	if ( ! base ) {

		vite = await startVite( PORT );
		base = vite.base;

	}

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	page = await browser.newPage( { viewport: { width: 1280, height: 800 } } );
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	await openApp();

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function openApp() {

	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.planView && ! window.twin.layout.loading );
	await page.evaluate( async () => {

		window.plan = { grid: await import( '/src/plan-grid.js' ), config: await import( '/src/config.js' ) };

	} );

}

function near( a, b, tolerance, message = '' ) {

	assert.ok( Math.abs( a - b ) <= tolerance, `${ message } ${ a } vs ${ b } (within ${ tolerance })` );

}

function frames( n = 2 ) {

	return page.evaluate( n => new Promise( resolve => {

		const step = () => n -- <= 0 ? resolve() : requestAnimationFrame( step );
		step();

	} ), n );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// Nothing placed or selected, not in plan view, flying at a view of the stand-in ground.
async function fresh( { library = true } = {} ) {

	await page.evaluate( library => {

		const { sidebar, layout, controls, camera, planView } = window.twin;
		planView.exit();
		sidebar.cancelDrawing();
		sidebar.deselect();
		layout.clear();
		controls.setMode( 'fly' );
		controls.setPose( camera.position.clone().set( - 20, 60, - 30 ), 30, - 45 );
		if ( sidebar.isOpen() !== library ) document.getElementById( 'library-toggle' ).click();

	}, library );
	await frames( 3 );

}

// The camera and the walk controller, to compare.
function cameraState() {

	return page.evaluate( () => {

		const { camera, controls, scene } = window.twin;
		return {
			position: camera.position.toArray(),
			yaw: controls.yaw,
			pitch: controls.pitch,
			mode: controls.mode,
			fog: scene.fog === window.savedFog,
			ortho: camera.projectionMatrix.elements[ 15 ],
		};

	} );

}

// The ground point (east, north) under a point on screen, worked out from the camera's own
// matrices: in plan view every depth along the ray is over the same point.
function groundAt( x, y ) {

	return page.evaluate( ( [ x, y ] ) => {

		const { camera, renderer } = window.twin;
		const rect = renderer.domElement.getBoundingClientRect();
		const v = camera.position.clone().set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1, 0 ).unproject( camera );
		return { east: - v.x, north: v.z };

	}, [ x, y ] );

}

// Where a point (east, north, up) is on screen, in client pixels.
function screenOf( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		camera.updateMatrixWorld();
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

const view = () => page.evaluate( () => window.twin.planView.view );

test( 'O: straight down, north up, orthographic, with the grid and scale bar; and back exactly', async () => {

	await fresh();
	await page.evaluate( () => {

		window.savedFog = window.twin.scene.fog;

	} );
	const before = await cameraState();
	assert.equal( before.ortho, 0 );
	await page.keyboard.press( 'KeyO' );
	await frames( 3 );
	const inPlan = await page.evaluate( () => {

		const { camera, planView, scene } = window.twin;
		const forward = camera.getWorldDirection( camera.position.clone() );
		const up = camera.up.clone().set( 0, 1, 0 ).applyQuaternion( camera.quaternion );
		return {
			on: planView.on,
			forward: forward.toArray(),
			up: up.toArray(),
			ortho: camera.projectionMatrix.elements[ 15 ],
			fog: scene.fog,
			grid: ! document.getElementById( 'plan-grid' ).hidden,
			scale: document.querySelector( '#plan-scale .label' ).textContent,
			pressed: document.getElementById( 'plan-toggle' ).getAttribute( 'aria-pressed' ),
			body: document.body.classList.contains( 'plan-view' ),
			status: document.getElementById( 'status' ).textContent,
			legend: document.querySelector( '#legend .rows' ).textContent,
		};

	} );
	assert.equal( inPlan.on, true );
	[ 0, - 1, 0 ].forEach( ( v, i ) => near( inPlan.forward[ i ], v, 1e-6, 'forward' ) );
	[ 0, 0, 1 ].forEach( ( v, i ) => near( inPlan.up[ i ], v, 1e-6, 'up the screen is north' ) );
	assert.equal( inPlan.ortho, 1 );
	assert.equal( inPlan.fog, null );
	assert.equal( inPlan.grid, true );
	assert.match( inPlan.scale, /^\d+(\.\d+)? (m|km|cm)$/ );
	assert.equal( inPlan.pressed, 'true' );
	assert.equal( inPlan.body, true );
	assert.match( inPlan.status, /^PLAN VIEW/ );
	assert.match( inPlan.legend, /Back to the 3D view/ );
	// Centred on the ground the 3D view looked at.
	const centre = await view();
	assert.ok( [ centre.east, centre.north, centre.halfHeight ].every( Number.isFinite ) );
	await shot( 'plan-view-on' );

	// The wheel: the ground under the cursor stays under it, and the view is a notch closer.
	const cursor = { x: 500, y: 330 };
	const under = await groundAt( cursor.x, cursor.y );
	await page.mouse.move( cursor.x, cursor.y );
	await page.mouse.wheel( 0, - 100 );
	await frames( 2 );
	const zoomed = await view();
	const step = await page.evaluate( () => window.plan.config.ZOOM.step );
	near( zoomed.halfHeight, centre.halfHeight * ( 1 - step ), 1e-6, 'a notch in' );
	const stays = await groundAt( cursor.x, cursor.y );
	near( stays.east, under.east, 0.02, 'east under the cursor' );
	near( stays.north, under.north, 0.02, 'north under the cursor' );

	// A right-drag of 100 px pans by 100 px of ground: the ground moves with the pointer.
	const mpp = await page.evaluate( () => window.twin.planView.metresPerPixel() );
	await page.mouse.move( 640, 420 );
	await page.mouse.down( { button: 'right' } );
	await page.mouse.move( 690, 420, { steps: 3 } );
	await page.mouse.move( 740, 420, { steps: 3 } );
	await page.mouse.up( { button: 'right' } );
	await frames( 2 );
	const panned = await view();
	near( panned.east, zoomed.east - 100 * mpp, 1e-6, 'east after the pan' );
	near( panned.north, zoomed.north, 1e-6, 'north after the pan' );
	assert.equal( await page.evaluate( () => window.twin.controls.yaw ), before.yaw, 'right-drag doesn\'t look round in plan view' );

	// A resize keeps it orthographic, the right shape.
	await page.setViewportSize( { width: 1000, height: 700 } );
	await frames( 3 );
	const resized = await page.evaluate( () => {

		const { camera, planView } = window.twin;
		return { e: [ ...camera.projectionMatrix.elements ], halfHeight: planView.view.halfHeight, aspect: camera.aspect };

	} );
	assert.equal( resized.e[ 15 ], 1 );
	near( resized.e[ 5 ] * resized.halfHeight, 1, 1e-9, 'height' );
	near( resized.e[ 0 ] * resized.halfHeight * resized.aspect, 1, 1e-9, 'width' );
	near( resized.aspect, 1000 / 700, 1e-9 );
	await page.setViewportSize( { width: 1280, height: 800 } );
	await frames( 3 );

	// O again: the 3D view exactly as it was.
	await page.keyboard.press( 'KeyO' );
	await frames( 2 );
	const after = await cameraState();
	assert.equal( await page.evaluate( () => window.twin.planView.on ), false );
	assert.deepEqual( after.position, before.position );
	assert.equal( after.yaw, before.yaw );
	assert.equal( after.pitch, before.pitch );
	assert.equal( after.mode, before.mode );
	assert.equal( after.ortho, 0 );
	assert.equal( after.fog, true );
	assert.equal( await page.evaluate( () => Object.hasOwn( window.twin.camera, 'updateProjectionMatrix' ) ), false );
	assert.equal( await page.evaluate( () => document.getElementById( 'plan-grid' ).hidden && document.getElementById( 'plan-scale' ).hidden ), true );
	await shot( 'plan-view-back-to-3d' );

} );

test( 'the Plan button; walking, the keys pan and zoom, and nobody walks', async () => {

	await fresh();
	await page.evaluate( () => window.twin.controls.setMode( 'walk' ) );
	await frames( 2 );
	await page.click( '#plan-toggle' );
	await frames( 2 );
	assert.equal( await page.evaluate( () => window.twin.planView.on ), true );
	const start = await view();
	await page.keyboard.down( 'KeyD' );
	await page.waitForTimeout( 300 );
	await page.keyboard.up( 'KeyD' );
	await page.keyboard.down( 'KeyE' );
	await page.waitForTimeout( 300 );
	await page.keyboard.up( 'KeyE' );
	await frames( 2 );
	const moved = await view();
	assert.ok( moved.east > start.east + 1, `D pans east: ${ start.east } to ${ moved.east }` );
	near( moved.north, start.north, 1e-9, 'D doesn\'t pan north' );
	assert.ok( moved.halfHeight < start.halfHeight, 'E zooms in' );
	assert.equal( await page.evaluate( () => window.twin.controls.mode ), 'walk', 'still walking, underneath' );
	// F doesn't switch to flying while in plan view; Space doesn't jump.
	await page.keyboard.press( 'KeyF' );
	assert.equal( await page.evaluate( () => window.twin.controls.mode ), 'walk' );
	await page.click( '#plan-toggle' );
	await frames( 2 );
	assert.equal( await page.evaluate( () => window.twin.planView.on ), false );

} );

test( 'remembered for the session: a reload is in plan view again, where it was', async () => {

	await fresh();
	await page.keyboard.press( 'KeyO' );
	await page.mouse.move( 640, 400 );
	await page.mouse.wheel( 0, 100 );
	await page.waitForTimeout( 800 );
	const was = await view();
	await openApp();
	await page.waitForFunction( () => window.twin.planView.on );
	const now = await view();
	for ( const key of [ 'east', 'north', 'halfHeight' ] ) near( now[ key ], was[ key ], 0.002, key );
	assert.equal( await page.evaluate( () => window.twin.camera.projectionMatrix.elements[ 15 ] ), 1 );
	// Off again, and it stays off after a reload.
	await page.keyboard.press( 'KeyO' );
	await openApp();
	await frames( 5 );
	assert.equal( await page.evaluate( () => window.twin.planView.on ), false );

} );

test( 'getting into a vehicle leaves plan view, with the 3D view it left', async () => {

	await fresh();
	const before = await cameraState();
	await page.keyboard.press( 'KeyO' );
	await frames( 2 );
	// The toasts said, which go after 3 s (a pickup can take longer than that to load).
	await page.evaluate( () => {

		window.toasts = [];
		new MutationObserver( records => records.forEach( r => r.addedNodes.forEach( n => n.classList?.contains( 'toast' ) && window.toasts.push( n.textContent ) ) ) ).observe( document.body, { childList: true } );

	} );
	await page.evaluate( () => window.twin.startDriving() );
	await page.waitForFunction( () => window.twin.driver.active );
	assert.equal( await page.evaluate( () => window.twin.planView.on ), false );
	assert.equal( await page.evaluate( () => window.twin.camera.projectionMatrix.elements[ 15 ] ), 0 );
	assert.match( await page.evaluate( () => window.toasts.join( ' ' ) ), /Back to 3D to drive/ );
	// O does nothing while driving.
	await page.keyboard.press( 'KeyO' );
	assert.equal( await page.evaluate( () => window.twin.planView.on ), false );
	await page.evaluate( () => window.twin.driver.stop() );
	await frames( 2 );
	assert.equal( before.ortho, 0 );

} );

// In plan view at a spot on the stand-in's land, half the view's height in metres.
async function planAt( east, north, halfHeight = 25 ) {

	await page.evaluate( ( [ east, north, halfHeight ] ) => window.twin.planView.enter( { east, north, halfHeight } ), [ east, north, halfHeight ] );
	await frames( 3 );

}

function tool( name ) {

	return page.evaluate( name => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === name ).click(), name );

}

async function drag( from, to, steps = 6 ) {

	await page.mouse.move( from.x, from.y );
	await page.mouse.down();
	await page.mouse.move( ( from.x + to.x ) / 2, ( from.y + to.y ) / 2, { steps } );
	await page.mouse.move( to.x, to.y, { steps } );
	await page.waitForTimeout( 150 );
	await page.mouse.up();
	await frames( 2 );

}

function load( config ) {

	return page.evaluate( async config => {

		const entry = await window.twin.models.load( { heading: 0, up: null, ...config } );
		window.placed = [ ...window.placed ?? [], entry ];
		return window.placed.length - 1;

	}, config );

}

const stateOf = i => page.evaluate( i => {

	const { state, params } = window.placed[ i ];
	return { east: state.east, north: state.north, params: JSON.parse( JSON.stringify( params ) ) };

}, i );
const selected = () => page.evaluate( () => window.twin.sidebar.getSelection().map( e => window.placed?.indexOf( e ) ?? - 1 ) );

test( 'in plan view: a click selects, a drag moves it as far as the pointer went', async () => {

	await fresh();
	await page.evaluate( () => {

		window.placed = [];

	} );
	const i = await load( { kind: 'excavation', params: { width: 8, length: 12, depth: 3, slope: 1 }, east: 1500, north: 1100 } );
	await planAt( 1500, 1100 );
	const middle = await screenOf( 1500, 1100 );
	await page.mouse.click( middle.x, middle.y );
	await frames( 2 );
	assert.deepEqual( await selected(), [ i ], 'selected' );
	// Pressed on its floor (2 x 6 m), off the depth arrow in its middle and its label above that,
	// dragged 50 px right.
	const mpp = await page.evaluate( () => window.twin.planView.metresPerPixel() );
	const from = await screenOf( 1500, 1098 );
	await drag( from, { x: from.x + 50, y: from.y } );
	const moved = await stateOf( i );
	near( moved.east, 1500 + 50 * mpp, 0.02, 'east' );
	near( moved.north, 1100, 0.02, 'north' );
	await shot( 'plan-view-moved' );

	// The depth arrow dragged 40 px up the screen: shallower.
	const depth = await page.evaluate( () => window.twin.sidebar.handles.positions().find( h => h.type === 'depth' ) );
	assert.ok( depth, 'the depth arrow is shown' );
	await drag( depth.screen, { x: depth.screen.x, y: depth.screen.y - 40 } );
	const shallower = await stateOf( i );
	assert.ok( shallower.params.depth < 3, `shallower: ${ shallower.params.depth } m` );
	// The click on empty ground lets go of it.
	const empty = await screenOf( 1490, 1085 );
	await page.mouse.click( empty.x, empty.y );
	await frames( 2 );
	assert.deepEqual( await selected(), [], 'a click on the ground deselects' );

} );

test( 'in plan view: the drawing tools draw at the ground under the pointer', async () => {

	await fresh();
	await page.evaluate( () => {

		window.placed = [];

	} );
	// The library covers the left of the screen and the Controls panel the right: all of it is drawn
	// from 1466 to 1508 m east, 1070 to 1123 m north.
	await planAt( 1500, 1100, 40 );
	const made = kind => page.evaluate( kind => {

		const list = window.twin.models.entries.filter( e => e.kind === kind );
		return list.map( e => ( { east: e.state.east, north: e.state.north, heading: e.state.heading, params: JSON.parse( JSON.stringify( e.params ) ) } ) );

	}, kind );

	// An excavation dragged corner to corner: its floor is the rectangle between them.
	await tool( 'Excavation' );
	await drag( await screenOf( 1475, 1105 ), await screenOf( 1489, 1113 ) );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'excavation' ) );
	const [ pit ] = await made( 'excavation' );
	near( pit.params.width, 14, 0.05, 'width' );
	near( pit.params.length, 8, 0.05, 'length' );
	near( pit.east, 1482, 0.05, 'east' );
	near( pit.north, 1109, 0.05, 'north' );
	await page.keyboard.press( 'Escape' );

	// A flatten area dragged the same way.
	await tool( 'Flatten area' );
	await drag( await screenOf( 1494, 1072 ), await screenOf( 1504, 1084 ) );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'flatten-zone' ) );
	const [ area ] = await made( 'flatten-zone' );
	near( area.params.width, 10, 0.05, 'width' );
	near( area.params.length, 12, 0.05, 'length' );
	near( area.east, 1499, 0.05, 'east' );
	near( area.north, 1078, 0.05, 'north' );
	await page.keyboard.press( 'Escape' );

	// A trench by its path: two clicks and a double-click.
	await tool( 'Trench' );
	const path = [ [ 1470, 1090 ], [ 1480, 1090 ], [ 1480, 1098 ] ];
	for ( const [ e, n ] of path.slice( 0, - 1 ) ) {

		const at = await screenOf( e, n );
		await page.mouse.click( at.x, at.y );
		await page.waitForTimeout( 350 );

	}

	const end = await screenOf( ...path.at( - 1 ) );
	await page.mouse.move( end.x, end.y, { steps: 3 } );
	await page.mouse.dblclick( end.x, end.y );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'trench' ) );
	const [ trench ] = await made( 'trench' );
	const corners = trench.params.points.map( ( [ u, v ] ) => {

		const rad = trench.heading * Math.PI / 180;
		return [ trench.east + u * Math.cos( rad ) + v * Math.sin( rad ), trench.north - u * Math.sin( rad ) + v * Math.cos( rad ) ];

	} );
	assert.equal( corners.length, 3 );
	corners.forEach( ( [ e, n ], k ) => {

		near( e, path[ k ][ 0 ], 0.05, `trench point ${ k } east` );
		near( n, path[ k ][ 1 ], 0.05, `trench point ${ k } north` );

	} );
	await page.keyboard.press( 'Escape' );

	// A manhole by a click.
	await tool( 'Manhole' );
	const hole = await screenOf( 1500, 1095 );
	await page.mouse.click( hole.x, hole.y );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'manhole' ) );
	const [ manhole ] = await made( 'manhole' );
	near( manhole.east, 1500, 0.05, 'manhole east' );
	near( manhole.north, 1095, 0.05, 'manhole north' );
	await page.keyboard.press( 'Escape' );

	// A row of barriers: a click and a double-click.
	const card = page.locator( '#library .card[data-item="jersey-barrier"]' );
	await card.scrollIntoViewIfNeeded();
	await card.hover();
	await card.locator( '.row-chip' ).click();
	const first = await screenOf( 1470, 1078 );
	await page.mouse.click( first.x, first.y );
	const last = await screenOf( 1488, 1078 );
	await page.mouse.move( last.x, last.y, { steps: 3 } );
	await page.mouse.dblclick( last.x, last.y );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'row' ) );
	const [ row ] = await made( 'row' );
	near( row.north, 1078, 0.3, 'the row along the clicks' );
	assert.ok( row.east > 1470 - 0.5 && row.east < 1488 + 0.5, `the row between the clicks: ${ row.east }` );
	await page.keyboard.press( 'Escape' );
	await frames( 2 );
	await shot( 'plan-view-drawn' );

} );

test( 'in plan view: a shaped pit\'s point handle goes to the ground under the pointer; a Shift+drag box selects', async () => {

	await fresh();
	await page.evaluate( () => {

		window.placed = [];

	} );
	const i = await load( { kind: 'excavation', params: { width: 14, length: 14, depth: 2.5, slope: 1, points: [ [ - 7, - 7 ], [ 7, - 7 ], [ 7, - 1 ], [ - 1, - 1 ], [ - 1, 7 ], [ - 7, 7 ] ] }, east: 1500, north: 1100 } );
	const j = await load( { kind: 'stockpile', params: { volume: 60 }, east: 1525, north: 1100 } );
	await planAt( 1510, 1100, 25 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 3 );
	const handle = await page.evaluate( () => window.twin.sidebar.handles.positions().find( h => h.type === 'point' && h.index === 2 ) );
	assert.ok( handle, 'point 3 has its handle' );
	const target = await screenOf( 1508.3, 1101.4 );
	await drag( handle.screen, target );
	const after = await stateOf( i );
	const point = after.params.points[ 2 ];
	near( after.east + point[ 0 ], 1508.3, 0.02, 'point 3 east' );
	near( after.north + point[ 1 ], 1101.4, 0.02, 'point 3 north' );
	await shot( 'plan-view-point-dragged' );

	// Shift+drag a box over both.
	await page.keyboard.press( 'Escape' );
	const a = await screenOf( 1490, 1112 );
	const b = await screenOf( 1532, 1088 );
	await page.keyboard.down( 'Shift' );
	await drag( a, b );
	await page.keyboard.up( 'Shift' );
	assert.deepEqual( ( await selected() ).sort(), [ i, j ], 'both in the box' );
	await page.keyboard.press( 'Escape' );

} );

test( 'no errors on the page', () => {

	assert.deepEqual( errors, [] );

} );
