// npm run test:outline-pick-ui: a drawn outline picked by a click inside it, not only on its edges
// (src/markups.js insideAt, src/sidebar.js insideUnder and clickGround), in a real browser against
// the Vite dev server with no Google tiles:
// - A rectangle, a circle and a closed polyline, in plan view and in 3D; outside them, or inside an
//   open polyline, nothing. A turned L's notch is outside it.
// - One drawn within another: the smaller. Shift+click adds it and takes it out.
// - In plan view a drag inside one still pans; with the Move tool one already selected is dragged.
// - Push/Pull clicked inside one: a solid of it. A locked one, or one on a locked layer, isn't caught.
// - What's drawn over or in it goes first: the C32 pedestals (scripts/fixtures/c32-pedestals.json)
//   with a rectangle round them; but not a bigger picture underlay under it.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev
// server that's already running (started without a Maps key); TEST_SCREENSHOTS=<folder> saves
// pictures.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5265;
const SHOTS = process.env.TEST_SCREENSHOTS;
const C32 = JSON.parse( readFileSync( new URL( './fixtures/c32-pedestals.json', import.meta.url ), 'utf8' ) );

let browser;
let vite;
let page;
let base;
const errors = [];

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	base = process.env.TEST_BASE;
	if ( ! base ) {

		vite = await startVite( PORT );
		base = vite.base;

	}

	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const context = await browser.newContext( { viewport: { width: 1280, height: 800 } } );
	await context.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => {

		if ( m.type() === 'error' && ! /Failed to load resource|net::ERR/.test( m.text() ) ) errors.push( m.text() );

	} );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.solids && window.twin.markups !== undefined && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 90000 } );
	await page.evaluate( () => window.twin.solids.ready );
	await dropProjectModels( page );
	await page.evaluate( () => window.twin.layout.clear() );
	// Building (the library open), where the tool bar and the selection toolbar are.
	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

const settle = ( ms = 300 ) => page.waitForTimeout( ms );

// Everything taken away, then these items placed, looking straight down in plan view on
// the ground `east` of the site point (clear of the panels on the right).
async function start( configs, halfHeight = 15, east = 0 ) {

	await page.keyboard.press( 'Escape' );
	await tool( 'select' );
	await page.evaluate( async ( { configs, halfHeight, east } ) => {

		const { models, sidebar, planView } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		planView.exit();
		for ( const config of configs ) await models.load( { east: 0, north: 0, up: 0, heading: 0, ...config } );
		planView.enter( { east, north: 0, halfHeight } );

	}, { configs, halfHeight, east } );
	await settle( 500 );

}

const drawn = ( name, type, points, more = {} ) => ( { kind: 'markup', name, params: { type, points: points.map( p => [ ...p, 0 ] ), ...more.params }, ...more.at } );

async function tool( name ) {

	await page.click( `.tool-bar [data-tool="${ name }"]` );
	await settle( 100 );

}

// Where a point on the site is on screen.
const screen = ( east, north, up = 0 ) => page.evaluate( async ( [ east, north, up ] ) => {

	const { enuToLocal } = await import( '/src/geo.js' );
	const { camera, renderer } = window.twin;
	const v = enuToLocal( east, north, up ).project( camera );
	const r = renderer.domElement.getBoundingClientRect();
	return { x: r.left + ( v.x + 1 ) / 2 * r.width, y: r.top + ( 1 - v.y ) / 2 * r.height };

}, [ east, north, up ] );

async function click( east, north, up = 0 ) {

	const { x, y } = await screen( east, north, up );
	await page.mouse.click( x, y );
	await settle( 200 );

}

async function drag( from, to ) {

	const a = await screen( ...from ), b = await screen( ...to );
	await page.mouse.move( a.x, a.y );
	await page.mouse.down();
	await page.mouse.move( ( a.x + b.x ) / 2, ( a.y + b.y ) / 2, { steps: 4 } );
	await page.mouse.move( b.x, b.y, { steps: 4 } );
	await page.mouse.up();
	await settle( 200 );

}

const selected = () => page.evaluate( () => window.twin.sidebar.getSelection().map( e => e.state.name ).sort().join() );
const shot = async name => {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

};

test( 'a click inside a rectangle, a circle or a closed polyline selects it; outside, or in an open one, nothing', async () => {

	await start( [
		drawn( 'Rect', 'rectangle', [ [ - 8, 2 ], [ 0, 8 ] ] ),
		drawn( 'Circle', 'circle', [ [ 5, 5 ], [ 8, 5 ] ] ),
		// An L, turned 90 degrees clockwise: (e, n) -> (n, -e), so it's over e 0..6, n -7..-1 with its notch at the low east.
		drawn( 'L', 'polyline', [ [ 0, 0 ], [ 6, 0 ], [ 6, 2 ], [ 2, 2 ], [ 2, 6 ], [ 0, 6 ] ], { params: { closed: true }, at: { heading: 90, north: - 1 } } ),
		drawn( 'Open', 'polyline', [ [ - 8, - 8 ], [ - 2, - 8 ], [ - 2, - 2 ], [ - 8, - 2 ] ] ),
	], 15, 4 );
	await click( - 5, 4 );
	assert.equal( await selected(), 'Rect' );
	await shot( 'inside-rectangle' );
	await click( 5, 6 );
	assert.equal( await selected(), 'Circle' );
	await click( 1, 1.2 );
	assert.equal( await selected(), '', 'outside all of them: let go' );
	await click( 1, - 5 );
	assert.equal( await selected(), 'L' );
	await click( 4, - 5 );
	assert.equal( await selected(), '', 'the notch of the L is outside it' );
	await click( - 5, - 5 );
	assert.equal( await selected(), '', 'an open polyline has no inside' );

	// In 3D, from the south-west above.
	await page.evaluate( () => {

		window.twin.planView.exit();
		const { controls, camera } = window.twin;
		controls.setPose( camera.position.clone().set( 14, 12, - 14 ), 45, - 32 );

	} );
	await settle( 500 );
	await click( - 5, 4 );
	assert.equal( await selected(), 'Rect', 'in 3D too' );

} );

test( 'one within another: the smaller; Shift+click adds and takes out', async () => {

	await start( [
		drawn( 'Small', 'rectangle', [ [ - 3, - 3 ], [ 1, 1 ] ] ),
		drawn( 'Big', 'rectangle', [ [ - 9, - 9 ], [ 9, 9 ] ] ),
	] );
	await click( - 1, - 1 );
	assert.equal( await selected(), 'Small' );
	await click( 5, 5 );
	assert.equal( await selected(), 'Big' );
	await page.keyboard.down( 'Shift' );
	await click( - 1, - 1 );
	assert.equal( await selected(), 'Big,Small' );
	await click( - 1, - 1 );
	assert.equal( await selected(), 'Big' );
	await page.keyboard.up( 'Shift' );

} );

test( 'plan view: a drag inside one pans; with the Move tool one that is selected is dragged', async () => {

	await start( [ drawn( 'Rect', 'rectangle', [ [ - 6, - 4 ], [ 6, 4 ] ] ) ] );
	const where = () => page.evaluate( () => {

		const { east, north } = window.twin.models.entries[ 0 ].state;
		return { east, north, camera: window.twin.camera.position.toArray() };

	} );
	const recentre = async () => {

		await page.evaluate( () => {

			window.twin.planView.exit();
			window.twin.planView.enter( { east: 0, north: 0, halfHeight: 15 } );

		} );
		await settle( 400 );

	};
	const at = await where();
	for ( const name of [ 'select', 'move' ] ) {

		await recentre();
		await tool( name );
		const before = await where();
		await drag( [ 0, 0 ], [ 3, 1 ] );
		const after = await where();
		assert.equal( await selected(), '', `${ name }: a drag selects nothing` );
		assert.deepEqual( [ after.east, after.north ], [ at.east, at.north ], `${ name }: it stays where it is` );
		assert.ok( Math.hypot( after.camera[ 0 ] - before.camera[ 0 ], after.camera[ 2 ] - before.camera[ 2 ] ) > 2, `${ name }: the view panned` );

	}

	await recentre();
	await click( - 3, - 3 );
	assert.equal( await selected(), 'Rect' );
	const before = await where();
	await drag( [ - 3, - 3 ], [ - 5, - 3 ] );
	const after = await where();
	assert.ok( Math.abs( after.east - before.east + 2 ) < 0.3, `dragged 2 m west: ${ after.east - before.east }` );
	assert.deepEqual( after.camera, before.camera, 'the view kept still' );
	assert.match( await page.evaluate( () => window.twin.sidebar.history.undoLabel ), /move Rect/ );

} );

test( 'Push/Pull clicked inside one: a solid of it, one step to undo', async () => {

	await start( [ drawn( 'Rect', 'rectangle', [ [ - 3, - 2 ], [ 3, 2 ] ] ) ] );
	await tool( 'push' );
	await click( 1, 1 );
	await settle( 1000 );
	assert.equal( await page.evaluate( () => window.twin.models.entries.map( e => e.kind ).join() ), 'solid' );
	assert.ok( Math.abs( await page.evaluate( () => window.twin.solids.figures( window.twin.solids.solids()[ 0 ] ).volume ) - 24 ) < 1e-6 );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 500 );
	assert.equal( await page.evaluate( () => window.twin.models.entries.map( e => e.kind ).join() ), 'markup' );

} );

test( 'a locked one is out of the way inside, and still picked by its edge', async () => {

	await start( [ drawn( 'Site', 'rectangle', [ [ - 6, - 4 ], [ 6, 4 ] ] ) ] );
	await page.evaluate( () => window.twin.sidebar.setLocked( [ window.twin.models.entries[ 0 ] ], true ) );
	await click( 0, 0 );
	assert.equal( await selected(), '' );
	await click( 0, - 4 );
	assert.equal( await selected(), 'Site' );

} );

test( 'round the C32 pedestals: what is in it goes first, the ground between them picks it', async () => {

	await start( [
		...C32.items.map( item => ( { ...item, up: null, scale: 1, phases: undefined } ) ),
		drawn( 'Work area', 'rectangle', [ [ - 6, - 7 ], [ 5, 4 ] ] ),
	], 9 );
	await page.waitForTimeout( 1500 );
	await click( - 2.35, - 4.23 );
	assert.equal( await selected(), 'CWT-EXT' );
	await click( - 4, 1 );
	assert.equal( await selected(), 'Work area' );
	await shot( 'c32-work-area' );
	await click( 1.79, 0.75 );
	assert.notEqual( await selected(), 'Work area' );
	assert.notEqual( await selected(), '' );

} );

test( 'over a picture underlay: the smaller of the two', async () => {

	const image = await page.evaluate( () => {

		const canvas = document.createElement( 'canvas' );
		canvas.width = canvas.height = 64;
		const c = canvas.getContext( '2d' );
		c.fillStyle = '#ddd';
		c.fillRect( 0, 0, 64, 64 );
		return canvas.toDataURL( 'image/png' );

	} );
	await start( [
		{ kind: 'image-underlay', name: 'Scan', up: null, params: { file: 'scan.png', image, px: [ 64, 64 ], width: 12 } },
		drawn( 'On it', 'rectangle', [ [ - 4, - 4 ], [ 0, 0 ] ] ),
		drawn( 'Border', 'rectangle', [ [ - 8, - 8 ], [ 8, 8 ] ] ),
	] );
	await settle( 800 );
	await click( - 2, - 2 );
	assert.equal( await selected(), 'On it' );
	await click( 3, 3 );
	assert.equal( await selected(), 'Scan' );
	await click( 7, 7 );
	assert.equal( await selected(), 'Border' );

} );

test( 'no errors on the page', () => {

	assert.deepEqual( errors, [] );

} );
