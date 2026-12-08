// npm run test:measure-ui: the Measure tool (src/measure-tool.js) in a real browser against the
// Vite dev server with no Google tiles (every request that isn't to the local server is blocked).
// M opens it; a distance between two snapped corners of a laydown area is its width; a path over
// three points, one taken back with Backspace, ended with Enter; an area round a flatten area by
// its corners is its area; an offset from a pit's side to a container's corner; Copy puts the
// figures on the clipboard; Keep as dimension adds one that one Ctrl+Z takes away; Esc ends it;
// nothing is saved unless it's kept; it works in 3D as well as plan view; and a layout from before
// saves the same after a reload.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5215;
const SHOTS = process.env.TEST_SCREENSHOTS;

let browser;
let context;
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

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	base = process.env.TEST_BASE;
	if ( ! base ) {

		vite = await startVite( PORT );
		base = vite.base;

	}

	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	context = await browser.newContext( { viewport: { width: 1280, height: 800 } } );
	await context.grantPermissions( [ 'clipboard-read', 'clipboard-write' ], { origin: base } );
	await context.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	page = await context.newPage();
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await ready();
	await page.evaluate( () => window.twin.layout.clear() );
	await openLibrary();

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function ready() {

	await page.waitForFunction( () => window.twin?.sidebar && window.twin.measure && window.twin.snaps && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( page );

}

async function openLibrary() {

	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

}

async function settle( ms = 300 ) {

	await page.waitForTimeout( ms );

}

// Plan view over (18, 12), 40 m from the middle to the top of the screen: everything placed
// between the library (open, on the left) and the panels on the right.
async function planView() {

	await page.evaluate( () => {

		window.twin.planView.exit();
		window.twin.planView.enter( { east: 18, north: 12, halfHeight: 40 } );

	} );
	await settle( 400 );

}

async function screen( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

// A click a few pixels off a point, as a hand would.
async function clickNear( east, north, up = 0, dx = 4, dy = - 3 ) {

	const { x, y } = await screen( east, north, up );
	await page.mouse.move( x + dx - 5, y + dy - 5 );
	await page.mouse.move( x + dx, y + dy, { steps: 2 } );
	await settle( 60 );
	await page.mouse.down();
	await page.mouse.up();
	await settle( 120 );

}

const measure = () => page.evaluate( () => ( { mode: window.twin.measure.mode, reading: window.twin.measure.reading, done: window.twin.measure.done, lines: window.twin.measure.lines } ) );
const markupCount = () => page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'markup' ).length );

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

async function load( config ) {

	return page.evaluate( async config => {

		const entry = await window.twin.models.load( config );
		return window.twin.models.entries.indexOf( entry );

	}, config );

}

// A laydown area 20 x 15 at (0, 0), a flatten area 12 x 8 at (40, 0), an 8 x 12 pit at (0, 35)
// and a 20 ft container at (15, 35), all facing north.
async function placeThings() {

	await page.evaluate( () => {

		window.twin.sidebar.deselect();
		for ( const entry of [ ...window.twin.models.entries ] ) window.twin.models.remove( entry );
		window.twin.sidebar.history.clear();

	} );
	await load( { kind: 'laydown', params: { label: 'Laydown A', colour: '#ffd60a', width: 20, length: 15 }, east: 0, north: 0, up: null, heading: 0, scale: 1 } );
	await load( { kind: 'flatten-zone', params: { width: 12, length: 8, surface: 'gravel' }, east: 40, north: 0, up: null, heading: 0, scale: 1 } );
	await load( { kind: 'excavation', params: { width: 8, length: 12, depth: 2, slope: 1 }, east: 0, north: 35, up: null, heading: 0, scale: 1 } );
	return page.evaluate( async () => {

		const { loadLibrary, itemConfig } = await import( '/src/library.js' );
		const { getKind } = await import( '/src/kinds.js' );
		const { localToEnu } = await import( '/src/geo.js' );
		const library = await loadLibrary();
		const { models } = window.twin;
		const container = await models.load( itemConfig( library.find( i => i.id === 'container-20' ), { east: 15, north: 35, heading: 0 } ) );
		await new Promise( resolve => setTimeout( resolve, 500 ) );
		const box = container.footprint;
		container.pivot.updateWorldMatrix( true, false );
		const corners = [ [ box.min.x, box.min.z ], [ box.max.x, box.max.z ] ].map( ( [ x, z ] ) => localToEnu( container.pivot.localToWorld( container.pivot.position.clone().set( x, box.max.y, z ) ) ) );
		const pit = models.entries.find( e => e.kind === 'excavation' );
		const { top } = getKind( 'excavation' ).resize.outlines( pit.params );
		return {
			// The container's south-west corner, on its top.
			corner: { east: Math.min( ...corners.map( c => c.east ) ), north: Math.min( ...corners.map( c => c.north ) ), up: corners[ 0 ].up },
			// The pit's east side at the top of its cut.
			pitEast: pit.state.east + top.u1,
			pitNorth: [ pit.state.north + top.v0, pit.state.north + top.v1 ],
		};

	} );

}

let things;

test( 'M opens it; a distance between two snapped corners of a laydown area is its width', async () => {

	things = await placeThings();
	await planView();
	const before = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	await page.mouse.move( 700, 400 );
	await page.keyboard.press( 'KeyM' );
	await settle( 150 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool()?.name ), 'Measure' );
	assert.equal( await page.locator( '.measure-card' ).isVisible(), true );
	assert.equal( ( await measure() ).mode, 'distance' );
	await clickNear( - 10, 7.5 );
	await clickNear( 10, 7.5, 0, - 4, 4 );
	const { reading, done, lines } = await measure();
	assert.equal( done, true );
	assert.ok( Math.abs( reading.plan - 20 ) < 1e-6, `plan ${ reading.plan }` );
	assert.ok( Math.abs( reading.bearing - 90 ) < 1e-6, `bearing ${ reading.bearing }` );
	assert.equal( lines[ 0 ], 'Distance 20.0 m on plan' );
	assert.ok( lines.includes( 'Bearing 90.0° (N 90°00′ E)' ), lines.join( ' / ' ) );
	await shot( 'measure-distance' );
	// Copy: the figures as text.
	await page.click( '.measure-card .copy' );
	const copied = await page.evaluate( () => navigator.clipboard.readText() );
	assert.ok( copied.startsWith( 'Distance\nDistance 20.0 m on plan\n' ), copied );
	// Nothing kept: the layout is as it was.
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), before );
	assert.equal( await markupCount(), 0 );

} );

test( 'a path over three points, one taken back with Backspace, ended with Enter', async () => {

	await page.click( '.measure-card [data-mode="path"]' );
	await clickNear( 0, - 15, 0, 0, 0 );
	await clickNear( 10, - 15, 0, 0, 0 );
	await clickNear( 10, - 5, 0, 0, 0 );
	assert.equal( ( await measure() ).reading.segments.length >= 2, true );
	await page.keyboard.press( 'Backspace' );
	await page.mouse.move( ( await screen( 20, - 15 ) ).x, ( await screen( 20, - 15 ) ).y, { steps: 2 } );
	await settle( 100 );
	await page.keyboard.press( 'Enter' );
	const { reading, done, lines } = await measure();
	assert.equal( done, true );
	assert.equal( reading.segments.length, 1 );
	assert.ok( Math.abs( reading.total - 10 ) < 0.2, `total ${ reading.total }` );
	assert.match( lines[ 1 ], /^1 segment: / );

} );

test( 'an area round a flatten area by its four corners is its area', async () => {

	await page.click( '.measure-card [data-mode="area"]' );
	for ( const [ e, n ] of [ [ 34, - 4 ], [ 46, - 4 ], [ 46, 4 ], [ 34, 4 ] ] ) await clickNear( e, n );
	// The first corner again closes it.
	await clickNear( 34, - 4, 0, 3, 2 );
	const { reading, done, lines } = await measure();
	assert.equal( done, true );
	assert.ok( Math.abs( reading.area - 96 ) < 0.01, `area ${ reading.area }` );
	assert.ok( Math.abs( reading.perimeter - 40 ) < 0.01 );
	assert.equal( lines[ 0 ], 'Area 96.0 m²' );
	await shot( 'measure-area' );

} );

test( 'an offset from a pit\'s side to a container\'s corner; Keep as dimension, and one Ctrl+Z takes it away', async () => {

	await page.click( '.measure-card [data-mode="offset"]' );
	// On the pit's east side, a third of the way up it (not its middle or a corner).
	await clickNear( things.pitEast, things.pitNorth[ 0 ] + ( things.pitNorth[ 1 ] - things.pitNorth[ 0 ] ) / 3, 0, 2, 0 );
	await clickNear( things.corner.east, things.corner.north, things.corner.up );
	const { reading, done } = await measure();
	assert.equal( done, true );
	assert.ok( Math.abs( reading.distance - ( things.corner.east - things.pitEast ) ) < 1e-6, `${ reading.distance } vs ${ things.corner.east - things.pitEast }` );
	assert.ok( Math.abs( reading.foot[ 1 ] - things.corner.north ) < 1e-6 );
	await shot( 'measure-offset' );
	assert.equal( await page.locator( '.measure-card .keep' ).textContent(), 'Keep as dimension' );
	await page.click( '.measure-card .keep' );
	await settle( 400 );
	// The tool ended and the dimension is selected, measuring the offset.
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool() ), null );
	assert.equal( await page.locator( '.measure-card' ).isVisible(), false );
	const kept = await page.evaluate( async () => {

		const { measure } = await import( '/src/markup-design.js' );
		const entry = window.twin.sidebar.getSelected();
		return { kind: entry?.kind, measured: measure( entry.params ), pinned: entry.params.attach?.[ 1 ]?.item ?? null };

	} );
	assert.equal( kept.kind, 'markup' );
	assert.ok( Math.abs( kept.measured - reading.distance ) < 0.002, `${ kept.measured }` );
	assert.ok( kept.pinned, 'its end pinned to the container' );
	await shot( 'measure-kept' );
	assert.equal( await markupCount(), 1 );
	await page.keyboard.press( 'Control+z' );
	await settle( 200 );
	assert.equal( await markupCount(), 0 );

} );

test( 'a path kept as dimensions is one undo step; Esc ends the tool and keeps nothing', async () => {

	await page.keyboard.press( 'KeyM' );
	await page.click( '.measure-card [data-mode="path"]' );
	await clickNear( - 10, - 7.5 );
	await clickNear( 10, - 7.5 );
	await clickNear( 10, 7.5 );
	await page.keyboard.press( 'Enter' );
	await page.click( '.measure-card .keep' );
	await settle( 400 );
	assert.equal( await markupCount(), 2 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.history.undoLabel ), 'add 2 dimensions' );
	await page.keyboard.press( 'Control+z' );
	await settle( 200 );
	assert.equal( await markupCount(), 0 );
	await page.keyboard.press( 'KeyM' );
	await clickNear( - 10, - 7.5 );
	await page.keyboard.press( 'Escape' );
	await settle( 100 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool() ), null );
	assert.equal( await page.locator( '.measure-card' ).isVisible(), false );
	assert.equal( await page.evaluate( () => window.twin.scene.getObjectByName( 'measure' ).visible ), false );
	assert.equal( await markupCount(), 0 );

} );

test( 'in 3D too: a distance between the laydown area\'s corners', async () => {

	await page.evaluate( () => {

		window.twin.planView.exit();
		const { controls, camera } = window.twin;
		controls.setPose( camera.position.clone().set( 0, 45, - 30 ), 0, - 50 );

	} );
	await settle( 400 );
	await page.keyboard.press( 'KeyM' );
	// It opens in the way it was last used (a path): distance again.
	assert.equal( ( await measure() ).mode, 'path' );
	await page.click( '.measure-card [data-mode="distance"]' );
	await clickNear( - 10, - 7.5, 0, 3, 3 );
	await clickNear( 10, 7.5, 0, - 3, - 3 );
	const { reading } = await measure();
	assert.ok( Math.abs( reading.plan - 25 ) < 1e-6, `diagonal ${ reading.plan }` );
	await shot( 'measure-3d' );
	await page.keyboard.press( 'Escape' );

} );

test( 'a layout from before saves the same after a reload', async () => {

	const old = [
		{ name: 'Laydown A', kind: 'laydown', params: { label: 'Laydown A', colour: '#ffd60a', width: 20, length: 15 }, east: 0, north: 0, up: null, heading: 0, scale: 1 },
		{ name: 'Dimension', kind: 'markup', params: { type: 'dimension', points: [ [ - 10, 0, 0 ], [ 10, 0, 0 ] ], colour: 'white', text: '', offset: 9.5, vertical: false }, east: 0, north: 0, up: 0, heading: 0, scale: 1 },
		{ name: 'Arrow', kind: 'markup', params: { type: 'arrow', points: [ [ - 2, - 1, 0 ], [ 2, 1, 0 ] ], colour: 'red', text: 'Gate' }, east: 12, north: 12, up: null, heading: 0, scale: 1 },
	];
	assert.equal( await page.evaluate( items => window.twin.layout.replace( items ), old ), 0 );
	await settle( 800 );
	const saved = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	for ( const item of old.filter( i => i.kind === 'markup' ) ) assert.ok( saved.includes( JSON.stringify( item.params ) ), `${ item.name } saved as it was` );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'markup' ).length === 2 );
	await settle( 800 );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );
	assert.deepEqual( errors, [] );

} );
