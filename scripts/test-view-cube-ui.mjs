// npm run test:view-cube-ui: the view cube (src/view-cube.js) and the elevations it turns plan
// view into (src/plan-view.js) in a real browser against the Vite dev server with no Google tiles
// (every request that isn't to the local server is blocked). A click on the cube's FRONT looks north
// in an orthographic elevation, and 2 to 6 the other ways; a corner gives a 3D view from that corner;
// a drag on the cube orbits; [ and ] and its arrows turn an elevation a quarter; home (and 0) goes
// back to the 3D view it came from. In a front elevation of a pad footing with a pedestal on it, the
// Measure tool snaps to the pedestal's foot and top and reads its height exactly, with both levels;
// Keep makes it a height dimension that's still there in 3D. With a datum, the elevation's grid
// and the levels read EL, and in 3D a point snapped to an item gives its level.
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
const PORT = Number( process.env.TEST_VITE_PORT ) || 5243;
const SHOTS = process.env.TEST_SCREENSHOTS;
// The pedestal: 0.5 m square, 1.2 m tall, on a 1.5 m square pad 0.4 m deep, both at the site point.
const PAD = { width: 1.5, depth: 0.4 };
const PEDESTAL = { width: 0.5, height: 1.2 };
const DATUM = 100;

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
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.viewCube && window.twin.measure && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( page );
	await page.evaluate( () => window.twin.layout.clear() );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function settle( ms = 300 ) {

	await page.waitForTimeout( ms );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// A 3D view from south-south-west of the site point, looking down at it: the cube shows its top,
// its front (the south side) and its left.
const POSE = { position: [ 8, 14, - 24 ], heading: 20, pitch: - 28 };

async function pose() {

	await page.evaluate( ( { position, heading, pitch } ) => {

		const { planView, controls, camera } = window.twin;
		planView.exit();
		controls.setPose( camera.position.clone().fromArray( position ), heading, pitch );

	}, POSE );
	await settle( 300 );

}

// Which way the camera looks, as [ east, north, up ], and whether it's orthographic.
async function looking() {

	return page.evaluate( () => {

		const { camera, planView } = window.twin;
		const d = camera.getWorldDirection( camera.position.clone() );
		return { dir: [ - d.x, d.z, d.y ], ortho: camera.projectionMatrix.elements[ 15 ] === 1, face: planView.face };

	} );

}

function near( a, b, tolerance = 1e-3, words = '' ) {

	for ( let i = 0; i < b.length; i ++ ) assert.ok( Math.abs( a[ i ] - b[ i ] ) <= tolerance, `${ words } ${ JSON.stringify( a ) } is not ${ JSON.stringify( b ) }` );

}

// Click a cell of the cube (as a hand would: pointer down and up on it), if it's showing.
async function clickCell( face, column, row ) {

	const at = await page.evaluate( ( [ face, column, row ] ) => {

		const cell = document.querySelector( `#view-cube .cell[data-face="${ face }"][data-column="${ column }"][data-row="${ row }"]` );
		const r = cell.getBoundingClientRect();
		const x = r.left + r.width / 2, y = r.top + r.height / 2;
		return document.elementFromPoint( x, y ) === cell ? { x, y } : null;

	}, [ face, column, row ] );
	assert.ok( at, `the cube's ${ face } ${ column },${ row } is under the pointer` );
	await page.mouse.move( at.x, at.y );
	await page.mouse.down();
	await page.mouse.up();
	await settle( 500 );

}

// Where a site point is on the screen.
async function screen( east, north, up ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

// A click a few pixels off a point, as a hand would.
async function clickNear( east, north, up, dx = 4, dy = - 3 ) {

	const { x, y } = await screen( east, north, up );
	await page.mouse.move( x + dx - 5, y + dy - 5 );
	await page.mouse.move( x + dx, y + dy, { steps: 2 } );
	await settle( 80 );
	await page.mouse.down();
	await page.mouse.up();
	await settle( 150 );

}

async function placePedestal() {

	await page.evaluate( async ( { PAD, PEDESTAL } ) => {

		const { models, sidebar } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		if ( ! sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();
		const pad = await models.load( { kind: 'footing', params: { label: 'F1', shape: 'pad', width: PAD.width, length: PAD.width, depth: PAD.depth, stage: 'stripped' }, east: 0, north: 0, up: null, heading: 0, scale: 1 } );
		const column = await models.load( { kind: 'column', params: { label: 'C1', width: PEDESTAL.width, height: PEDESTAL.height, levelBy: 'footing', on: models.idOf( pad ), stage: 'stripped' }, east: 0, north: 0, up: null, heading: 0, scale: 1 } );
		await new Promise( resolve => setTimeout( resolve, 600 ) );
		sidebar.select( column );

	}, { PAD, PEDESTAL } );
	await settle( 300 );

}

// The pedestal's west side, its foot and its top (it stands on the pad's top).
const FOOT = PAD.depth;
const TOP = PAD.depth + PEDESTAL.height;
const WEST = - PEDESTAL.width / 2;

// Measure the pedestal's west side from its foot to its top, in whatever view is on.
async function measurePedestal() {

	await page.keyboard.press( 'KeyM' );
	await settle( 200 );
	await clickNear( WEST, 0, FOOT );
	await clickNear( WEST, 0, TOP );
	return page.evaluate( () => ( { reading: window.twin.measure.reading, done: window.twin.measure.done, lines: window.twin.measure.lines, keep: document.querySelector( '.measure-card .keep' ).textContent } ) );

}

test( 'the cube: faces, corners, a drag, the arrows and home', async () => {

	await pose();
	assert.ok( await page.isVisible( '#view-cube' ), 'the cube is on the screen' );
	assert.ok( await page.isVisible( '#view-cube .cube-ring .n' ), 'with north on its ring' );
	const start = await looking();
	assert.equal( start.ortho, false );
	await shot( 'cube-3d' );

	// Its FRONT: the south elevation, looking north, orthographic.
	await clickCell( 'front', 0, 0 );
	let now = await looking();
	assert.equal( now.face, 'front' );
	assert.equal( now.ortho, true );
	near( now.dir, [ 0, 1, 0 ], 1e-3, 'front looks north:' );
	assert.match( await page.textContent( '#status' ), /FRONT ELEVATION · looking north/ );
	await shot( 'front' );

	// 2 to 6: right (looking west), back (south), left (east), top (down), bottom (up).
	const ways = { Digit2: [ 'right', [ - 1, 0, 0 ] ], Digit3: [ 'back', [ 0, - 1, 0 ] ], Digit4: [ 'left', [ 1, 0, 0 ] ], Digit5: [ 'top', [ 0, 0, - 1 ] ], Digit6: [ 'bottom', [ 0, 0, 1 ] ] };
	for ( const [ key, [ face, dir ] ] of Object.entries( ways ) ) {

		await page.keyboard.press( key );
		await settle( 300 );
		now = await looking();
		assert.equal( now.face, face, key );
		assert.equal( now.ortho, true, key );
		near( now.dir, dir, 1e-3, `${ face } looks` );

	}

	// ] turns an elevation a quarter clockwise seen from above (front to its right), [ back; the
	// arrows beside the cube likewise.
	await page.keyboard.press( 'Digit1' );
	await settle( 300 );
	await page.keyboard.press( 'BracketRight' );
	await settle( 300 );
	now = await looking();
	assert.equal( now.face, 'right' );
	near( now.dir, [ - 1, 0, 0 ], 1e-3, ']' );
	await page.click( '#view-cube .cube-turn.left' );
	await settle( 300 );
	assert.equal( ( await looking() ).face, 'front' );

	// Home (and 0): back to the 3D view it came from, exactly.
	await page.click( '#view-cube .cube-home' );
	await settle( 300 );
	const home = await page.evaluate( () => ( { position: window.twin.camera.position.toArray(), ortho: window.twin.planView.ortho } ) );
	assert.equal( home.ortho, false );
	near( home.position, POSE.position, 1e-3, 'home' );
	near( ( await looking() ).dir, start.dir, 1e-4, 'home looks' );

	// A corner: the top's corner nearest the front and left looks from there, in 3D.
	const from = await page.evaluate( async () => {

		const { cellAction, cubeToSite } = await import( '/src/view-cube-design.js' );
		return cubeToSite( cellAction( 'top', - 1, 1 ).from, window.twin.viewCube.front );

	} );
	await clickCell( 'top', - 1, 1 );
	now = await looking();
	assert.equal( now.ortho, false );
	const length = Math.hypot( ...from );
	near( now.dir, from.map( v => - v / length ), 1e-3, 'the corner looks' );
	await shot( 'corner' );
	await page.keyboard.press( 'Digit0' );
	await settle( 300 );
	near( await page.evaluate( () => window.twin.camera.position.toArray() ), POSE.position, 1e-3, '0' );

	// A drag on the cube orbits the view round.
	const before = await looking();
	const box = await page.locator( '#view-cube .cube-view' ).boundingBox();
	await page.mouse.move( box.x + box.width / 2, box.y + box.height / 2 );
	await page.mouse.down();
	await page.mouse.move( box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 5 } );
	await page.mouse.up();
	await settle( 300 );
	const after = await looking();
	assert.equal( after.ortho, false );
	assert.ok( Math.hypot( after.dir[ 0 ] - before.dir[ 0 ], after.dir[ 1 ] - before.dir[ 1 ] ) > 0.2, 'the drag turned the view' );
	assert.deepEqual( errors, [] );

} );

test( 'a pedestal\'s height measured in a front elevation, and kept', async () => {

	await pose();
	await placePedestal();
	await page.keyboard.press( 'Digit1' );
	await settle( 600 );
	assert.equal( ( await looking() ).face, 'front' );
	// Fitted into the clear part of the screen: the pedestal and its pad under no panel, nor the cube.
	const clash = await page.evaluate( () => {

		const { camera, renderer } = window.twin;
		const canvas = renderer.domElement.getBoundingClientRect();
		const at = ( e, n, u ) => {

			const v = camera.position.clone().set( - e, u, n ).project( camera );
			return [ canvas.left + ( v.x + 1 ) / 2 * canvas.width, canvas.top + ( 1 - v.y ) / 2 * canvas.height ];

		};
		const corners = [ at( - 0.75, 0, 0 ), at( 0.75, 0, 0 ), at( - 0.25, 0, 1.6 ), at( 0.25, 0, 1.6 ) ];
		const panels = [ '#view-cube', '#library', '#layers', '#legend', '.lil-gui.lil-root', '.edit-bar', '#views' ].flatMap( q => [ ...document.querySelectorAll( q ) ] ).filter( el => ! el.hidden && el.offsetWidth );
		return panels.filter( el => {

			const r = el.getBoundingClientRect();
			return corners.some( ( [ x, y ] ) => x > r.left && x < r.right && y > r.top && y < r.bottom );

		} ).map( el => el.id || el.className );

	} );
	assert.deepEqual( clash, [], 'nothing covers the pedestal' );
	// The cube is small, its settings folded into ⚙.
	const size = await page.evaluate( () => document.querySelector( '#view-cube .cube-view' ).getBoundingClientRect().width );
	assert.ok( size <= 100, `the cube's ${ size } px` );
	assert.equal( await page.isVisible( '#view-cube .cube-front' ), false );
	await page.click( '#view-cube .cube-more' );
	assert.equal( await page.isVisible( '#view-cube .cube-front' ), true );
	assert.equal( await page.isVisible( '#view-cube .cube-section select' ), true );
	await page.keyboard.press( 'Escape' );
	assert.equal( await page.isVisible( '#view-cube .cube-front' ), false );
	// Its section round the selection: the pedestal and its pad, and no more.
	const section = await page.evaluate( () => window.twin.planView.section );
	assert.ok( section > 0 && section < 5, `section ${ section }` );

	const m = await measurePedestal();
	assert.equal( m.done, true );
	assert.equal( m.reading.type, 'height' );
	assert.ok( Math.abs( m.reading.dup - PEDESTAL.height ) < 1e-6, `height ${ m.reading.dup }` );
	assert.ok( Math.abs( m.reading.across ) < 1e-6, 'straight up' );
	near( m.reading.levels, [ FOOT, TOP ], 1e-6, 'levels' );
	assert.equal( m.lines[ 0 ], 'Height 1.200 m up' );
	assert.equal( m.lines.at( - 1 ), 'Levels 0.40 → 1.60' );
	assert.equal( m.keep, 'Keep as height' );
	await shot( 'front-measured' );

	await page.click( '.measure-card .keep' );
	await settle( 300 );
	const kept = await page.evaluate( async () => {

		const { measure } = await import( '/src/markup-design.js' );
		return window.twin.models.entries.filter( e => e.kind === 'markup' ).map( e => ( { vertical: e.params.vertical, measure: measure( e.params ) } ) );

	} );
	assert.equal( kept.length, 1 );
	assert.equal( kept[ 0 ].vertical, true );
	assert.ok( Math.abs( kept[ 0 ].measure - PEDESTAL.height ) < 1e-6 );
	await shot( 'front-kept' );

	// Still there back in 3D.
	await page.keyboard.press( 'Digit0' );
	await settle( 300 );
	assert.equal( await page.evaluate( () => window.twin.planView.ortho ), false );
	assert.equal( await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'markup' && e.params.vertical ).length ), 1 );
	assert.deepEqual( errors, [] );

} );

test( 'with a datum: the grid and the levels as EL, and a level in 3D', async () => {

	await page.evaluate( el => window.twin.datum.set( el ), DATUM );
	await pose();
	await placePedestal();
	await page.keyboard.press( 'Digit1' );
	await settle( 800 );
	const labels = await page.evaluate( () => window.twin.planView.gridLabels );
	assert.ok( labels.some( words => /^EL 10[01](\.\d+)?$/.test( words ) ), `EL on the grid: ${ labels.join( ', ' ) }` );

	const m = await measurePedestal();
	assert.equal( m.lines.at( - 1 ), `Levels EL ${ ( DATUM + FOOT ).toFixed( 3 ) } → EL ${ ( DATUM + TOP ).toFixed( 3 ) }` );
	await page.keyboard.press( 'Escape' );
	await settle( 200 );

	// In 3D: a point snapped to the pedestal's top corner gives its level.
	await page.keyboard.press( 'Digit0' );
	await settle( 300 );
	await page.keyboard.press( 'KeyM' );
	await settle( 200 );
	await clickNear( WEST, - PEDESTAL.width / 2, TOP );
	const lines = await page.evaluate( () => window.twin.measure.lines );
	assert.ok( lines.some( words => /^Levels? /.test( words ) && words.includes( `EL ${ ( DATUM + TOP ).toFixed( 3 ) }` ) ), lines.join( ' / ' ) );
	await page.keyboard.press( 'Escape' );
	await page.evaluate( () => window.twin.datum.set( null ) );
	assert.deepEqual( errors, [] );

} );
