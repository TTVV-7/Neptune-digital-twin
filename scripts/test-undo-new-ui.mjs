// npm run test:undo-new-ui: Ctrl+Z takes back what was just made (bug-bash 2026-12-17), and the
// Report bug button (src/bug-report.js), in a real browser against the Vite dev server with no
// Google tiles (every request that isn't to the local server is blocked):
// - a Solid drawn with its tool (click round its outline, double-click): one step, undone and redone;
// - an item placed from a library card: one step; a set: one step for all its pieces;
// - a paste is still one step (not two), and what a saved layout loads isn't a step at all;
// - Report bug: the card says what goes with it, the report has the page's errors, the clicks and
//   keys (not what was typed), what's selected and a JPEG of the view, and Send posts it;
// - Export IFC has the solids;
// - a selected solid shows its box with Select and Move (which hide its corner dots);
// - with the ground hidden (the 3D map off), a library item lands where it's clicked, on level 0.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port (default 5247), or
// TEST_BASE=<url> uses a dev server that's already running; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5247;
const SHOTS = process.env.TEST_SCREENSHOTS;

let browser;
let vite;
let page;
let base;
const errors = [];
const posted = [];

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
	await context.route( '**/*', async route => {

		const url = route.request().url();
		// The report's server (worker/drive/build.js) isn't in the dev server: answered here.
		if ( url.endsWith( '/api/bug-reports' ) && route.request().method() === 'POST' ) {

			posted.push( JSON.parse( route.request().postData() ) );
			return route.fulfill( { status: 201, contentType: 'application/json', body: JSON.stringify( { id: 41 + posted.length } ) } );

		}

		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.solids && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await page.evaluate( () => window.twin.solids.ready );
	await dropProjectModels( page );
	await page.evaluate( () => window.twin.layout.clear() );
	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();
		const { controls, camera } = window.twin;
		controls.setPose( camera.position.clone().set( 0, 40, - 30 ), 0, - 55 );

	} );
	await page.waitForTimeout( 500 );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

const undoState = () => page.evaluate( () => ( { undo: window.twin.sidebar.history.undoLabel, redo: window.twin.sidebar.history.redoLabel, steps: window.twin.sidebar.history.size.undo, redos: window.twin.sidebar.history.size.redo } ) );
const kinds = () => page.evaluate( () => window.twin.models.entries.filter( e => ! e.placing && ! e.inConfig ).map( e => e.kind ?? e.library ) );

async function screenOf( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		camera.updateMatrixWorld();
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

async function pickTool( name ) {

	await page.evaluate( name => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === name ).click(), name );

}

test( 'a Solid drawn with its tool is one step: Ctrl+Z takes it away, Ctrl+Shift+Z brings it back', async () => {

	assert.deepEqual( await kinds(), [] );
	const before = await undoState();
	await pickTool( 'Solid' );
	const points = [ [ - 4, - 2 ], [ 4, - 2 ], [ 4, 3 ], [ - 4, 3 ] ];
	for ( const [ e, n ] of points.slice( 0, - 1 ) ) {

		const s = await screenOf( e, n );
		await page.mouse.click( s.x, s.y );
		await page.waitForTimeout( 350 );

	}

	const last = await screenOf( ...points.at( - 1 ) );
	await page.mouse.move( last.x, last.y, { steps: 3 } );
	await page.mouse.dblclick( last.x, last.y );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'solid' ) );
	await page.waitForTimeout( 300 );
	const after = await undoState();
	assert.equal( after.undo, 'add Solid' );
	assert.equal( after.steps, before.steps + 1 );
	assert.equal( after.redos, 0 );
	await page.keyboard.press( 'Escape' );
	await page.keyboard.press( 'Control+z' );
	await page.waitForFunction( () => ! window.twin.models.entries.some( e => e.kind === 'solid' ) );
	assert.equal( ( await undoState() ).redo, 'add Solid' );
	await page.keyboard.press( 'Control+Shift+z' );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'solid' ) );
	// Brought back, it isn't another step of its own.
	await page.waitForTimeout( 300 );
	const again = await undoState();
	assert.equal( again.undo, 'add Solid' );
	assert.equal( again.steps, after.steps );

} );

test( 'an item placed from its library card is one step, and a set is one step for all its pieces', async () => {

	await page.evaluate( () => window.twin.sidebar.deselect() );
	const start = await kinds();
	await page.locator( '#library .card[data-item="container-20"]' ).first().click();
	const at = await screenOf( 10, 8 );
	await page.mouse.move( at.x, at.y, { steps: 4 } );
	await page.waitForTimeout( 400 );
	await page.mouse.click( at.x, at.y );
	await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing && ! e.inConfig ).length > n, start.length );
	await page.waitForTimeout( 300 );
	assert.match( ( await undoState() ).undo, /^add .*container/i );
	await page.keyboard.press( 'Escape' );
	await page.keyboard.press( 'Control+z' );
	await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing && ! e.inConfig ).length === n, start.length );
	assert.deepEqual( await kinds(), start );

	const set = await page.evaluate( () => document.querySelector( '#library .card[data-set]' )?.dataset.set ?? null );
	assert.ok( set, 'a set card' );
	await page.locator( `#library .card[data-set="${ set }"]` ).first().click();
	const there = await screenOf( - 12, 12 );
	await page.mouse.move( there.x, there.y, { steps: 4 } );
	await page.waitForTimeout( 800 );
	// Its pieces load before it follows the pointer.
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.placing ), null, { timeout: 30000 } );
	await page.mouse.click( there.x, there.y );
	await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing && ! e.inConfig ).length > n + 1, start.length, { timeout: 30000 } );
	await page.waitForTimeout( 300 );
	const pieces = ( await kinds() ).length - start.length;
	assert.equal( ( await undoState() ).undo, `add ${ pieces } items` );
	await page.keyboard.press( 'Escape' );
	await page.keyboard.press( 'Control+z' );
	await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing && ! e.inConfig ).length === n, start.length );

} );

test( 'a paste is still one step, and what a saved layout loads is no step', async () => {

	await page.evaluate( () => window.twin.sidebar.select( window.twin.models.entries.find( e => e.kind === 'solid' ) ) );
	await page.keyboard.press( 'Control+c' );
	const before = await undoState();
	await page.keyboard.press( 'Control+v' );
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'solid' ).length === 2 );
	await page.waitForTimeout( 400 );
	const after = await undoState();
	assert.match( after.undo, /^paste/ );
	assert.equal( after.steps, before.steps + 1 );

	// Another layout opened in this one's place: its items are no step to undo.
	const data = await page.evaluate( () => window.twin.layout.getData() );
	await page.evaluate( async data => window.twin.layout.replace( data ), data );
	await page.waitForTimeout( 400 );
	assert.deepEqual( await undoState(), { undo: null, redo: null, steps: 0, redos: 0 } );

} );

test( 'Export IFC has the drawn solids in it, as faceted B-reps', async () => {

	const out = await page.evaluate( async () => {

		const { counts, skipped, text } = await window.twin.ifcExport.exportNow();
		return { counts, skipped, breps: ( text.match( /IFCFACETEDBREP\(/g ) ?? [] ).length };

	} );
	assert.equal( out.counts.solids, 2 );
	assert.equal( out.breps, 2 );
	assert.equal( out.skipped.solid, undefined );

} );

// The selected item's box (sidebar.js highlight): seen through what's in front, so a line that's shown.
const boxShown = () => page.evaluate( () => window.twin.scene.children.some( o => o.type === 'BoxHelper' && o.visible && o.material.depthTest === false && o.material.color.getHex() === 0x3d9be9 ) );

test( 'a selected solid shows its box with the Select and Move tools, and its dots with Push/Pull', async () => {

	const { sidebar } = await page.evaluate( () => ( { sidebar: !! window.twin.sidebar.handles } ) );
	assert.ok( sidebar );
	await page.evaluate( () => {

		window.twin.sidebar.deselect();
		window.twin.sidebar.handles.setTool( 'select' );
		window.twin.sidebar.select( window.twin.models.entries.find( e => e.kind === 'solid' ) );

	} );
	await page.waitForTimeout( 200 );
	assert.equal( await boxShown(), true, 'Select: box' );
	await page.evaluate( () => window.twin.sidebar.handles.setTool( 'move' ) );
	await page.waitForTimeout( 200 );
	assert.equal( await boxShown(), true, 'Move: box' );
	await page.evaluate( () => window.twin.sidebar.handles.setTool( 'push' ) );
	await page.waitForTimeout( 200 );
	assert.equal( await boxShown(), false, 'Push/Pull: its corner dots instead' );
	await page.evaluate( () => {

		window.twin.sidebar.deselect();
		window.twin.sidebar.handles.setTool( 'all' );

	} );
	await page.waitForTimeout( 200 );
	assert.equal( await boxShown(), false, 'nothing selected' );

} );

test( 'with the ground hidden, a library item goes where it\'s clicked (on level 0)', async () => {

	await page.evaluate( () => window.twin.ground.visible = false );
	try {

		const start = ( await kinds() ).length;
		await page.locator( '#library .card[data-item="container-20"]' ).first().click();
		const at = await screenOf( 6, - 6 );
		await page.mouse.move( at.x, at.y, { steps: 4 } );
		await page.waitForTimeout( 400 );
		await page.mouse.click( at.x, at.y );
		await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing && ! e.inConfig ).length > n, start );
		const where = await page.evaluate( () => {

			const e = window.twin.models.entries.filter( e => ! e.placing && ! e.inConfig ).at( - 1 );
			return { east: - e.pivot.position.x, north: e.pivot.position.z, up: e.pivot.position.y };

		} );
		assert.ok( Math.abs( where.east - 6 ) < 0.6 && Math.abs( where.north + 6 ) < 0.6, JSON.stringify( where ) );
		assert.ok( Math.abs( where.up ) < 0.6, JSON.stringify( where ) );
		await page.keyboard.press( 'Escape' );
		await page.keyboard.press( 'Control+z' );
		await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing && ! e.inConfig ).length === n, start );

	} finally {

		await page.evaluate( () => window.twin.ground.visible = true );

	}

} );

test( 'Report bug: the card, and a report with errors, steps, what\'s selected and a picture, sent', async () => {

	await page.evaluate( () => {

		console.error( new Error( 'test failure from the page' ) );
		window.twin.sidebar.select( window.twin.models.entries.find( e => e.kind === 'solid' ) );

	} );
	await page.keyboard.press( 'j' );
	await page.click( '.bug-report-open' );
	await page.waitForSelector( '.bug-card:not([hidden])' );
	const says = await page.textContent( '.bug-card .sends' );
	assert.match( says, /1 error from the page/ );
	await page.fill( '.bug-card textarea', 'Typed secret words here' );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'bug-card.png' ) } );
	const report = await page.evaluate( () => window.twin.bugReport.report() );
	assert.equal( report.note, 'Typed secret words here' );
	assert.ok( report.state.errors.some( e => /test failure from the page/.test( e.message ) && e.stack ) );
	assert.ok( report.state.steps.some( s => s.did === 'key J' ) );
	assert.ok( report.state.steps.every( s => ! /secret/.test( s.did ) ), 'what was typed isn\'t kept' );
	assert.equal( report.state.selected.length, 1 );
	assert.equal( report.state.selected[ 0 ].kind, 'solid' );
	assert.equal( report.state.placed.solid, 2 );
	assert.equal( typeof report.state.view.camera.east, 'number' );
	assert.match( report.screenshot, /^data:image\/jpeg;base64,/ );
	await page.click( '.bug-card .send' );
	await page.waitForSelector( '.bug-card[hidden]', { state: 'attached' } );
	assert.equal( posted.length, 1 );
	assert.equal( posted[ 0 ].note, 'Typed secret words here' );
	assert.match( posted[ 0 ].screenshot, /^data:image\/jpeg/ );
	assert.deepEqual( errors, [] );

} );
