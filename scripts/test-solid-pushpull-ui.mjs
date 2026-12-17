// npm run test:solid-pushpull-ui: Push/Pull on solids, and drawn outlines extruded into solids
// (src/solids.js, handles.js), in a real browser against the Vite dev server with no Google tiles:
// - A rectangle markup, Push/Pull (K) pressed on it: a solid of its outline, 1 m tall, where it was.
// - Its top's arrow clicked and 2.5 typed: 2.5 m tall, its bottom kept.
// - A side picked and its arrow given 0.5: that side out 0.5 m.
// - The Move tool's up arrow given 0.75: its level up 0.75 m, its height kept.
// - A circle's Extrude button (the selection toolbar): a round solid.
// - The P panel's "made by": revolved, swept and back to extruded, each the same size, never broken.
// - No "Move to where I am" in the P panel.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev
// server that's already running (started without a Maps key); TEST_SCREENSHOTS=<folder> saves
// pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5241;
const SHOTS = process.env.TEST_SCREENSHOTS;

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
const close = ( a, b, tol, what ) => assert.ok( Math.abs( a - b ) <= tol, `${ what }: ${ a } is not ${ b }` );
const solid = () => page.evaluate( () => {

	const e = window.twin.solids.solids()[ 0 ];
	if ( ! e ) return null;
	const f = window.twin.solids.figures( e );
	return { params: e.params, east: e.state.east, north: e.state.north, up: e.state.up, volume: f?.volume ?? null, size: f?.size ?? null };

} );

// Everything taken away, and a markup of this type with these points (site metres) placed.
async function markup( type, points ) {

	await page.keyboard.press( 'Escape' );
	await page.evaluate( async ( { type, points } ) => {

		const { models, sidebar, planView } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		planView.exit();
		const e = points.reduce( ( s, p ) => s + p[ 0 ], 0 ) / points.length;
		const n = points.reduce( ( s, p ) => s + p[ 1 ], 0 ) / points.length;
		await models.load( { kind: 'markup', name: type, params: { type, points: points.map( ( [ x, y ] ) => [ x - e, y - n, 0 ] ) }, east: e, north: n, up: 0, heading: 0 } );

	}, { type, points } );
	await settle();

}

// Looking at the site point from the south-west, above it.
async function look() {

	await page.evaluate( () => {

		const { controls, camera } = window.twin;
		controls.setPose( camera.position.clone().set( 7, 3, - 7 ), 45, - 12 );

	} );
	await settle( 500 );

}

// A handle's arrow clicked, and a value typed into its box.
async function typeInto( selector, value ) {

	const box = await page.locator( selector ).first().boundingBox();
	assert.ok( box, `no ${ selector } showing` );
	await page.mouse.click( box.x + box.width / 2, box.y + box.height / 2 );
	await settle( 200 );
	const input = page.locator( '.value-box input' );
	await input.fill( String( value ) );
	await input.press( 'Enter' );
	await settle( 500 );

}

const tool = async name => {

	await page.click( `.tool-bar [data-tool="${ name }"]` );
	await settle( 150 );

};

test( 'a rectangle, Push/Pull pressed on it: a solid of its outline, then its top, a side and its level by the arrows', async () => {

	await markup( 'rectangle', [ [ - 1, - 0.5 ], [ 1, 0.5 ] ] );
	await page.evaluate( () => {

		const { planView } = window.twin;
		planView.enter( { east: 0, north: 0, halfHeight: 3 } );

	} );
	await settle( 500 );
	await tool( 'push' );
	// On its south edge, in plan.
	const point = await page.evaluate( async () => {

		const { enuToLocal } = await import( '/src/geo.js' );
		const { camera, renderer } = window.twin;
		const v = enuToLocal( 0, - 0.5, 0 ).project( camera );
		const r = renderer.domElement.getBoundingClientRect();
		return [ r.left + ( v.x + 1 ) / 2 * r.width, r.top + ( 1 - v.y ) / 2 * r.height ];

	} );
	await page.mouse.click( ...point );
	await settle( 1200 );
	let s = await solid();
	assert.ok( s, 'a solid made' );
	assert.equal( await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'markup' ).length ), 0, 'the rectangle replaced' );
	close( s.volume, 2 * 1 * 1, 1e-6, 'its volume' );
	close( s.east, 0, 1e-6, 'where it was, east' );
	close( s.north, 0, 1e-6, 'where it was, north' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.handles.tool ), 'push' );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'pushpull-extruded.png' ) } );

	// One undo: the rectangle back.
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 600 );
	assert.equal( await page.evaluate( () => window.twin.models.entries.map( e => e.kind ).join() ), 'markup' );
	await page.evaluate( () => window.twin.sidebar.history.redo() );
	await settle( 800 );

	// Its top: 2.5 m tall.
	await page.evaluate( () => window.twin.planView.exit() );
	await look();
	await page.evaluate( () => window.twin.sidebar.select( window.twin.solids.solids()[ 0 ] ) );
	await settle( 400 );
	await typeInto( '.handle.depth.pushpull', 2.5 );
	s = await solid();
	close( s.params.height, 2.5, 1e-6, 'pulled to 2.5 m' );
	close( s.size[ 2 ], 2.5, 1e-6, 'its size up' );

	// Its west side picked (a click on it, seen from the south-west), out 0.5 m.
	const side = await page.evaluate( async () => {

		const { enuToLocal } = await import( '/src/geo.js' );
		const { camera, renderer } = window.twin;
		const v = enuToLocal( - 1, 0, 1.2 ).project( camera );
		const r = renderer.domElement.getBoundingClientRect();
		return [ r.left + ( v.x + 1 ) / 2 * r.width, r.top + ( 1 - v.y ) / 2 * r.height ];

	} );
	await page.mouse.click( ...side );
	await settle( 400 );
	assert.equal( ( await page.evaluate( () => window.twin.sidebar.handles.face ) )?.kind, 'side', 'a side picked' );
	await typeInto( '.handle.arrow.face', 0.5 );
	s = await solid();
	close( s.size[ 0 ], 2.5, 1e-3, 'west side out 0.5 m' );
	close( s.size[ 1 ], 1, 1e-3, 'north-south kept' );
	close( s.east, - 0.25, 1e-3, 'its middle west by half of it' );

	// The Move tool's up arrow: 0.75 m up, its height kept.
	await tool( 'move' );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'pushpull-move.png' ) } );
	await typeInto( '.handle.arrow.up', 0.75 );
	s = await solid();
	close( s.up, 0.75, 1e-3, 'raised' );
	close( s.params.height, 2.5, 1e-6, 'height kept' );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'pushpull-solid.png' ) } );
	await tool( 'select' );

} );

test( 'a circle\'s Extrude button: a round solid', async () => {

	await markup( 'circle', [ [ 0, 0 ], [ 0.5, 0 ] ] );
	await page.evaluate( () => window.twin.sidebar.select( window.twin.models.entries[ 0 ] ) );
	await look();
	await page.click( '.selection-toolbar .extrude-outline' );
	await settle( 1200 );
	const s = await solid();
	assert.ok( s, 'a solid made' );
	close( s.volume, Math.PI * 0.25, 0.02, 'a 1 m tall disc of radius 0.5' );
	await tool( 'select' );

} );

test( 'the P panel: made by revolved, swept and extruded, each the same size; no Move to where I am', async () => {

	await markup( 'rectangle', [ [ - 1, - 0.5 ], [ 1, 0.5 ] ] );
	await page.evaluate( async () => {

		const { solids, sidebar, panel } = window.twin;
		const [ s ] = await solids.extrudeOutline( window.twin.models.entries[ 0 ] ).then( e => [ e ] );
		sidebar.select( s );
		panel.focus( s );

	} );
	await settle( 600 );
	const choose = text => page.evaluate( async text => {

		const folder = [ ...document.querySelectorAll( '.lil-root > .lil-children > .lil-gui' ) ].find( g => ! g.classList.contains( 'lil-closed' ) && g.getClientRects().length );
		const controller = [ ...folder.querySelectorAll( '.lil-controller' ) ].find( c => c.querySelector( '.lil-name' )?.textContent === 'made by' );
		const select = controller.querySelector( 'select' );
		select.selectedIndex = [ ...select.options ].findIndex( o => o.textContent === text );
		select.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		await new Promise( resolve => setTimeout( resolve, 500 ) );

	}, text );
	await choose( 'swept' );
	let s = await solid();
	assert.equal( s.params.shape, 'sweep' );
	close( s.volume, 2, 1e-3, 'a 1 x 1 bar swept 2 m along its length' );
	close( s.size[ 0 ], 2, 1e-3, 'as long' );
	await choose( 'revolved' );
	s = await solid();
	assert.equal( s.params.shape, 'revolve' );
	assert.ok( s.volume > 0, 'a revolve made, not broken' );
	close( s.size[ 0 ], 2, 1e-2, 'as wide as it was long' );
	close( s.size[ 2 ], 1, 1e-6, 'as tall' );
	await choose( 'extruded' );
	s = await solid();
	assert.equal( s.params.shape, 'extrude' );
	close( s.volume, 2 * 2 * 1, 1e-3, 'a block round the post: 2 x 2 x 1' );
	const names = await page.evaluate( () => [ ...document.querySelectorAll( '.lil-name' ) ].map( n => n.textContent ) );
	assert.ok( ! names.includes( 'Move to where I am' ), 'no Move to where I am' );
	assert.deepEqual( errors, [] );

} );
