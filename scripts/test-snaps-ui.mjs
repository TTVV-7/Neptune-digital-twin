// npm run test:snaps-ui: object snaps (src/snap-view.js) in a real browser against the Vite dev
// server with no Google tiles (every request that isn't to the local server is blocked). In plan
// view, a Dimension started near a container's corner shows AutoCAD's endpoint marker and lands on
// the corner, and near the middle of a pit's side on its middle, so the dimension measures exactly
// the corner to the middle; its dot dragged snaps too; F3 turns them off (the click lands on the ground under the pointer);
// F9 snaps to the plan grid; Ctrl ignores them for one click; F3 while typing a note does nothing;
// the settings survive a reload; the magnet button's menu turns a kind off; and a layout saved
// before snaps saves the same after a reload.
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
const PORT = Number( process.env.TEST_VITE_PORT ) || 5214;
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

async function ready( p = page ) {

	await p.waitForFunction( () => window.twin?.sidebar && window.twin.markups && window.twin.snaps && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( p );

}

async function openLibrary() {

	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

}

async function settle( ms = 300 ) {

	await page.waitForTimeout( ms );

}

// Plan view over (20, 0), 25 m from the middle to the top of the screen.
async function planView() {

	await page.evaluate( () => {

		window.twin.planView.exit();
		window.twin.planView.enter( { east: 20, north: 0, halfHeight: 25 } );

	} );
	await settle( 400 );

}

// Where a point on the site (east, north, up) is on screen.
async function screen( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

async function hover( { x, y } ) {

	await page.mouse.move( x - 4, y - 4 );
	await page.mouse.move( x, y, { steps: 2 } );
	await settle( 120 );

}

async function clickAt( at, modifiers = [] ) {

	await hover( at );
	for ( const key of modifiers ) await page.keyboard.down( key );
	await page.mouse.move( at.x, at.y + 0.5 );
	await page.mouse.down();
	await page.mouse.up();
	for ( const key of modifiers ) await page.keyboard.up( key );
	await settle( 150 );

}

async function startTool( name ) {

	await page.keyboard.press( 'Escape' );
	await page.evaluate( key => window.twin.markups.tools[ key ].card.click(), name );
	await settle( 100 );

}

const marked = () => page.evaluate( () => window.twin.snaps.marked );
const markerShown = () => page.evaluate( () => ! document.getElementById( 'snap-marker' ).hidden );

// The dimensions placed: their points on the site and what they measure.
async function dimensions() {

	return page.evaluate( async () => {

		const { measure } = await import( '/src/markup-design.js' );
		return window.twin.models.entries.filter( e => e.kind === 'markup' && ! e.placing && e.params.type === 'dimension' ).map( e => {

			const { east, north, up } = e.state;
			return { points: e.params.points.map( ( [ pe, pn, pu ] ) => ( { east: east + pe, north: north + pn, up: up + pu } ) ), measured: measure( e.params ), params: e.params };

		} );

	} );

}

async function clearAll() {

	await page.keyboard.press( 'Escape' );
	await page.evaluate( () => {

		window.twin.sidebar.deselect();
		for ( const entry of [ ...window.twin.models.entries ] ) window.twin.models.remove( entry );
		window.twin.sidebar.history.clear();

	} );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// A 20 ft container at (10, 4) facing north, and an 8 x 12 m pit at (30, 0), and the container's
// north-east top corner and the middle of the pit's west side at the top of its cut, worked out
// from their own boxes and outlines.
async function placeThings() {

	return page.evaluate( async () => {

		const { loadLibrary, itemConfig } = await import( '/src/library.js' );
		const { getKind } = await import( '/src/kinds.js' );
		const { localToEnu } = await import( '/src/geo.js' );
		const library = await loadLibrary();
		const { models } = window.twin;
		const container = await models.load( itemConfig( library.find( i => i.id === 'container-20' ), { east: 10, north: 4, heading: 0 } ) );
		const pit = await models.load( { kind: 'excavation', params: { width: 8, length: 12, depth: 2, slope: 1 }, east: 30, north: 0, heading: 0, up: null } );
		await new Promise( resolve => setTimeout( resolve, 400 ) );
		const box = container.footprint;
		container.pivot.updateWorldMatrix( true, false );
		const corners = [ [ box.min.x, box.min.z ], [ box.max.x, box.max.z ] ].map( ( [ x, z ] ) => localToEnu( container.pivot.localToWorld( container.pivot.position.clone().set( x, box.max.y, z ) ) ) );
		const corner = { east: Math.max( ...corners.map( c => c.east ) ), north: Math.max( ...corners.map( c => c.north ) ), up: corners[ 0 ].up };
		const { top } = getKind( 'excavation' ).resize.outlines( pit.params );
		const middle = { east: pit.state.east + top.u0, north: pit.state.north + ( top.v0 + top.v1 ) / 2 };
		return { corner, middle, name: container.state.name };

	} );

}

test( 'in plan view a dimension snaps to a container\'s corner and the middle of a pit\'s side', async () => {

	await clearAll();
	const { corner, middle, name } = await placeThings();
	assert.equal( name, 'Shipping container (20 ft)' );
	await planView();
	assert.equal( await page.evaluate( () => window.twin.snaps.on ), true, 'on by default' );
	await startTool( 'dimension' );
	// Near the corner (a few pixels off): the endpoint marker, named.
	const c = await screen( corner.east, corner.north );
	await hover( { x: c.x + 5, y: c.y - 4 } );
	const first = await marked();
	assert.equal( first?.kind, 'end' );
	assert.equal( first.of, name );
	assert.equal( await page.evaluate( () => document.querySelector( '#snap-marker .tip' ).textContent ), `Endpoint: ${ name }` );
	assert.ok( await markerShown() );
	await clickAt( { x: c.x + 5, y: c.y - 4 } );
	// Near the middle of the pit's west side: the midpoint marker.
	const m = await screen( middle.east, middle.north );
	await hover( { x: m.x - 4, y: m.y + 5 } );
	assert.equal( ( await marked() )?.kind, 'mid' );
	assert.equal( ( await marked() ).of, 'Excavation' );
	await shot( 'snaps' );
	await clickAt( { x: m.x - 4, y: m.y + 5 } );
	await clickAt( await screen( 20, 12 ) );
	const [ dim ] = await dimensions();
	const truth = Math.hypot( middle.east - corner.east, middle.north - corner.north );
	assert.ok( Math.abs( dim.measured - truth ) <= 0.001, `${ dim.measured } vs ${ truth }` );
	assert.ok( Math.abs( dim.points[ 0 ].east - corner.east ) <= 0.001 && Math.abs( dim.points[ 0 ].north - corner.north ) <= 0.001, 'A on the corner' );
	// A on the container's top, pinned to it.
	assert.ok( dim.params.attach?.[ 0 ]?.item, 'pinned to the container' );
	// The tool ended: no marker.
	await settle( 200 );
	assert.equal( await markerShown(), false );
	await shot( 'snaps-placed' );

} );

test( 'a dimension\'s dot dragged snaps too (not to the dimension itself)', async () => {

	// The dimension from the last test, selected: its first dot (on the container's north-east top
	// corner) dragged near its north-west one lands on it.
	const corner = await page.evaluate( async () => {

		const { localToEnu } = await import( '/src/geo.js' );
		const container = window.twin.models.entries.find( e => e.library === 'container-20' );
		const box = container.footprint;
		const corners = [ [ box.min.x, box.min.z ], [ box.max.x, box.max.z ] ].map( ( [ x, z ] ) => localToEnu( container.pivot.localToWorld( container.pivot.position.clone().set( x, box.max.y, z ) ) ) );
		return { east: Math.min( ...corners.map( c => c.east ) ), north: Math.max( ...corners.map( c => c.north ) ) };

	} );
	await page.evaluate( () => window.twin.sidebar.select( window.twin.models.entries.find( e => e.kind === 'markup' ) ) );
	await settle( 300 );
	const [ before ] = await dimensions();
	const dot = await screen( before.points[ 0 ].east, before.points[ 0 ].north, before.points[ 0 ].up );
	const to = await screen( corner.east, corner.north );
	await page.mouse.move( dot.x, dot.y );
	await page.mouse.down();
	await page.mouse.move( ( dot.x + to.x ) / 2, ( dot.y + to.y ) / 2, { steps: 4 } );
	await page.mouse.move( to.x - 4, to.y + 5, { steps: 4 } );
	await settle( 150 );
	assert.equal( ( await marked() )?.kind, 'end' );
	await page.mouse.up();
	await settle( 300 );
	const [ after ] = await dimensions();
	// (A dot dragged is kept to the centimetre, as every handle's point is: polygon-edit.js recentre.)
	assert.ok( Math.abs( after.points[ 0 ].east - corner.east ) <= 0.006 && Math.abs( after.points[ 0 ].north - corner.north ) <= 0.006, `A on the corner: ${ JSON.stringify( after.points[ 0 ] ) } vs ${ JSON.stringify( corner ) }` );
	assert.ok( Math.abs( after.points[ 1 ].east - before.points[ 1 ].east ) < 1e-6, 'B stays' );
	assert.equal( await markerShown(), false, 'the marker goes with the drag' );

} );

test( 'F3 turns them off: the same hover shows nothing and the click lands under the pointer', async () => {

	await clearAll();
	const { corner } = await placeThings();
	await planView();
	await page.keyboard.press( 'F3' );
	assert.equal( await page.evaluate( () => window.twin.snaps.on ), false );
	assert.equal( await page.locator( '#snap-toggle' ).getAttribute( 'aria-pressed' ), 'false' );
	await startTool( 'dimension' );
	const c = await screen( corner.east, corner.north );
	const off = { x: c.x + 6, y: c.y - 6 };
	await hover( off );
	assert.equal( await marked(), null );
	await clickAt( off );
	await clickAt( await screen( 0, - 10 ) );
	await clickAt( await screen( 0, 12 ) );
	const [ dim ] = await dimensions();
	const mpp = await page.evaluate( () => window.twin.planView.metresPerPixel() );
	// About 6 px east and north of the corner, not on it.
	assert.ok( Math.abs( dim.points[ 0 ].east - ( corner.east + 6 * mpp ) ) < 2 * mpp, `east ${ dim.points[ 0 ].east }` );
	assert.ok( Math.abs( dim.points[ 0 ].east - corner.east ) > 3 * mpp );
	await page.keyboard.press( 'F3' );
	assert.equal( await page.evaluate( () => window.twin.snaps.on ), true );

} );

test( 'F9 snaps to the plan grid; Ctrl ignores every snap for one click', async () => {

	await clearAll();
	await planView();
	await page.keyboard.press( 'F9' );
	assert.equal( await page.evaluate( () => window.twin.snaps.grid ), true );
	const step = await page.evaluate( async () => {

		const { gridSteps } = await import( '/src/plan-grid.js' );
		return gridSteps( window.twin.planView.metresPerPixel() ).minor;

	} );
	await startTool( 'dimension' );
	await clickAt( await screen( 3.3 * step, 1.4 * step ) );
	await hover( await screen( 6.2 * step, - 1.3 * step ) );
	assert.equal( ( await marked() )?.kind, 'grid' );
	// Ctrl held: the second point is under the pointer.
	await clickAt( await screen( 6.2 * step, - 1.3 * step ), [ 'Control' ] );
	await clickAt( await screen( 4 * step, 4 * step ) );
	const [ dim ] = await dimensions();
	assert.ok( Math.abs( dim.points[ 0 ].east - 3 * step ) < 1e-6 && Math.abs( dim.points[ 0 ].north - 1 * step ) < 1e-6, `A on the grid: ${ JSON.stringify( dim.points[ 0 ] ) }` );
	assert.ok( Math.abs( dim.points[ 1 ].east - 6.2 * step ) < step * 0.1, `B where clicked: ${ JSON.stringify( dim.points[ 1 ] ) }` );
	assert.ok( Math.abs( dim.points[ 1 ].east - 6 * step ) > step * 0.1 );
	// Out of plan view there's no grid to snap to.
	await page.evaluate( () => window.twin.planView.exit() );
	await settle( 200 );
	await page.evaluate( () => {

		const { controls, camera } = window.twin;
		controls.setPose( camera.position.clone().set( - 20, 70, 0 ), 0, - 89.9 );

	} );
	await startTool( 'dimension' );
	await hover( await screen( 13.3, 7.7 ) );
	assert.equal( await marked(), null );
	await page.keyboard.press( 'Escape' );
	await page.keyboard.press( 'F9' );
	assert.equal( await page.evaluate( () => window.twin.snaps.grid ), false );

} );

test( 'F3 while typing a note does nothing; the menu turns a kind off; settings survive a reload', async () => {

	await clearAll();
	await page.evaluate( () => {

		const { controls, camera } = window.twin;
		controls.setPose( camera.position.clone().set( - 20, 70, 0 ), 0, - 89.9 );

	} );
	await settle( 200 );
	await startTool( 'note' );
	await clickAt( await screen( 5, 5 ) );
	await page.keyboard.type( 'Gas main' );
	await page.keyboard.press( 'F3' );
	assert.equal( await page.evaluate( () => window.twin.snaps.on ), true, 'still on' );
	await page.keyboard.press( 'Enter' );
	// The menu: midpoints off.
	await page.click( '#snap-more' );
	assert.equal( await page.locator( '#snap-menu' ).isVisible(), true );
	await shot( 'snap-menu' );
	await page.click( '#snap-menu input[data-kind="mid"]' );
	assert.deepEqual( await page.evaluate( () => window.twin.snaps.kinds ), [ 'end', 'intersection', 'centre', 'perpendicular', 'nearest' ] );
	await page.mouse.click( 900, 400 );
	assert.equal( await page.locator( '#snap-menu' ).isVisible(), false );
	await page.keyboard.press( 'F3' );
	await page.keyboard.press( 'F9' );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	assert.deepEqual( await page.evaluate( () => [ window.twin.snaps.on, window.twin.snaps.grid, window.twin.snaps.kinds ] ), [ false, true, [ 'end', 'intersection', 'centre', 'perpendicular', 'nearest' ] ] );
	await page.evaluate( () => {

		window.twin.snaps.setOn( true );
		window.twin.snaps.setGrid( false );
		window.twin.snaps.setKind( 'mid', true );

	} );
	await openLibrary();

} );

test( 'a layout saved before snaps (and markups to the centimetre) saves the same after a reload', async () => {

	await clearAll();
	const old = [
		{ name: 'Shipping container (20 ft)', library: 'container-20', id: 'k7', east: 10, north: 4, up: null, heading: 30, scale: 1 },
		{ name: 'Dimension', kind: 'markup', params: { type: 'dimension', points: [ [ - 5.25, 0, 0 ], [ 5.25, 0, 0 ] ], colour: 'white', text: '', offset: 2.5, vertical: false }, east: 20.5, north: - 3.1, up: 0, heading: 0, scale: 1 },
		{ name: 'Height', kind: 'markup', params: { type: 'dimension', points: [ [ 0, 0, 0 ], [ 0, 0, 2.59 ] ], colour: 'amber', text: '', offset: 0, vertical: true }, east: 10, north: 4, up: 0, heading: 0, scale: 1 },
		{ name: 'Note', kind: 'markup', params: { type: 'note', points: [ [ 0, 0, 0 ] ], colour: 'red', text: 'Live services' }, east: 3, north: 3, up: null, heading: 0, scale: 1 },
	];
	assert.equal( await page.evaluate( items => window.twin.layout.replace( items ), old ), 0 );
	await settle( 800 );
	const saved = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	for ( const item of old.filter( i => i.kind === 'markup' ) ) assert.ok( saved.includes( JSON.stringify( item.params ) ), `${ item.name } saved as it was` );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'markup' ).length === 3 );
	await settle( 800 );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );
	assert.deepEqual( errors, [] );

} );
