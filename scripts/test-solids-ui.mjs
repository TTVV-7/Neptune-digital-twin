// npm run test:solids-ui: solids (src/solids.js) in a real browser against the Vite dev server
// with no Google tiles:
// - A 2 x 2 x 1 block and a ⌀0.5 post through it: built on Manifold, their figures, their edges
//   snapped to.
// - Precise > Cut solids: the block cut by the post, one solid, exact; one undo puts both back,
//   redo cuts again; Split gives the parts back where they were.
// - Export STEP: the cut block as a faceted B-rep, its faces whole.
// - Join and Overlap; a chamfer on the outline; a fillet too big says why.
// - Sketch on a face: half the block's top outlined by snapped clicks, pushed in 0.4 m: a notch cut;
//   a 0.4 x 0.3 rectangle typed on its east side, pulled out 0.2 m: joined.
// - Saved with the layout and back after a reload, cut the same.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev
// server that's already running (started without a Maps key); TEST_SCREENSHOTS=<folder> saves
// pictures.

import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5235;
const SHOTS = process.env.TEST_SCREENSHOTS;
const CUT = 2 * 2 * 1 - Math.PI * 0.25 * 0.25 * 1;

let browser;
let context;
let vite;
let page;
let base;
const errors = [];

async function ready() {

	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.solids && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await page.evaluate( () => window.twin.solids.ready );
	await dropProjectModels( page );

}

before( async () => {

	const { chromium } = require( 'playwright' );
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
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => {

		if ( m.type() === 'error' && ! /Failed to load resource|net::ERR/.test( m.text() ) ) errors.push( m.text() );

	} );
	await page.goto( `${ base }/?prompt` );
	await ready();
	await page.evaluate( () => window.twin.layout.clear() );
	await page.evaluate( () => {

		if ( window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

const settle = ( ms = 250 ) => page.waitForTimeout( ms );
const solidsNow = () => page.evaluate( () => window.twin.solids.solids().map( e => ( { name: e.state.name, shape: e.params.shape, volume: window.twin.solids.figures( e )?.volume ?? null, east: e.state.east, north: e.state.north } ) ) );
const close = ( a, b, tol, what ) => assert.ok( Math.abs( a - b ) <= tol, `${ what }: ${ a } is not ${ b }` );

async function setUp() {

	await page.keyboard.press( 'Escape' );
	await page.evaluate( async () => {

		const { sidebar, models, planView } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		const block = await models.load( { kind: 'solid', name: 'Block', params: { profile: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], height: 1 }, east: 0, north: 0, up: 0, heading: 0 } );
		const post = await models.load( { kind: 'solid', name: 'Post', params: { shape: 'revolve', profile: [ [ 0, 0 ], [ 0.25, 0 ], [ 0.25, 2 ], [ 0, 2 ] ] }, east: 0.5, north: 0, up: - 0.5, heading: 0 } );
		planView.exit();
		planView.enter( { east: 0, north: 0, halfHeight: 4 } );
		await new Promise( resolve => setTimeout( resolve, 300 ) );
		sidebar.setSelection( [ block, post ], block );

	} );
	await settle();

}

async function precise( op ) {

	await page.click( '.selection-toolbar .precise' );
	await page.click( `.transform-menu [data-op="${ op }"]` );
	await settle( 500 );

}

test( 'a block and a post: made on Manifold, their figures and edges to snap to', async () => {

	await setUp();
	const list = await solidsNow();
	assert.equal( list.length, 2 );
	close( list[ 0 ].volume, 4, 1e-9, 'block' );
	close( list[ 1 ].volume, Math.PI * 0.0625 * 2, 0.002, 'post' );
	const corners = await page.evaluate( () => window.twin.snaps.candidates().points.filter( p => p.kind === 'end' && p.of === 'Block' ).map( p => p.at.map( v => Math.round( v * 1000 ) / 1000 ) ) );
	for ( const corner of [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ] ) assert.ok( corners.some( c => c[ 0 ] === corner[ 0 ] && c[ 1 ] === corner[ 1 ] ), `corner ${ corner } in ${ JSON.stringify( corners ) }` );

} );

test( 'Precise > Cut solids: one solid, exact; undo puts both back; redo; Split', async () => {

	await setUp();
	await precise( 'subtract' );
	let list = await solidsNow();
	assert.equal( list.length, 1, JSON.stringify( list ) );
	assert.equal( list[ 0 ].shape, 'combine' );
	close( list[ 0 ].volume, CUT, 0.002, 'cut' );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'solids-cut.png' ) } );
	// Export STEP: the one solid, a faceted B-rep in millimetres, its top one face with the bore's hole.
	const step = await page.evaluate( () => window.twin.solids.stepNow() );
	assert.equal( step.count, 1 );
	assert.equal( step.units, 'mm' );
	assert.equal( ( step.text.match( /=FACETED_BREP\(/g ) ?? [] ).length, 1 );
	assert.ok( ( step.text.match( /=FACE_BOUND\(/g ) ?? [] ).length >= 2, 'the bore a hole through the top and the bottom' );
	assert.ok( await page.locator( '#library .export-step' ).count() );
	if ( SHOTS ) writeFileSync( join( SHOTS, 'solids-cut.step' ), step.text );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 500 );
	list = await solidsNow();
	assert.deepEqual( list.map( s => s.name ).sort(), [ 'Block', 'Post' ] );
	await page.evaluate( () => window.twin.sidebar.history.redo() );
	await settle( 500 );
	list = await solidsNow();
	assert.equal( list.length, 1 );
	close( list[ 0 ].volume, CUT, 0.002, 'cut again' );
	await page.evaluate( () => window.twin.sidebar.select( window.twin.solids.solids()[ 0 ] ) );
	await settle();
	await precise( 'split' );
	list = await solidsNow();
	assert.equal( list.length, 2 );
	const post = list.find( s => s.shape === 'revolve' );
	assert.deepEqual( [ post.east, post.north ], [ 0.5, 0 ] );
	const level = await page.evaluate( () => window.twin.solids.solids().find( e => e.params.shape === 'revolve' ).state.up );
	close( level, - 0.5, 1e-9, 'post level' );

} );

test( 'Join and Overlap; a chamfer; a fillet too big says why', async () => {

	await setUp();
	await precise( 'union' );
	let [ one ] = await solidsNow();
	close( one.volume, 4 + Math.PI * 0.0625 * 1, 0.002, 'joined' );
	await setUp();
	await precise( 'intersect' );
	[ one ] = await solidsNow();
	close( one.volume, Math.PI * 0.0625, 0.002, 'overlap' );
	await setUp();
	const chamfered = await page.evaluate( () => {

		const block = window.twin.solids.solids().find( e => e.state.name === 'Block' );
		window.twin.models.setParams( block, { corner: 'chamfer', cornerSize: 0.1 } );
		return window.twin.solids.figures( block ).volume;

	} );
	close( chamfered, 4 - 4 * 0.005, 1e-9, 'chamfered' );
	const note = await page.evaluate( () => {

		const block = window.twin.solids.solids().find( e => e.state.name === 'Block' );
		window.twin.models.setParams( block, { corner: 'fillet', cornerSize: 5 } );
		return window.twin.solids.figures( block );

	} );
	assert.equal( note, null );

} );

async function screen( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

async function clickAt( east, north, up = 0 ) {

	const at = await screen( east, north, up );
	await page.mouse.move( at.x - 8, at.y - 6 );
	await page.mouse.move( at.x, at.y, { steps: 3 } );
	await page.mouse.click( at.x, at.y );
	await settle( 150 );

}

async function type( text ) {

	await page.fill( '.sketch-card .point', text );
	await page.press( '.sketch-card .point', 'Enter' );
	await settle( 150 );

}

const blockOnly = () => page.evaluate( () => window.twin.sidebar.setSelection( [ window.twin.solids.solids().find( e => e.state.name === 'Block' ) ] ) );

test( 'Sketch on a face: the top\'s half outlined by snapped clicks, pushed in 0.4 m: a notch', async () => {

	await setUp();
	await blockOnly();
	await settle();
	await precise( 'sketch' );
	assert.equal( await page.evaluate( () => window.twin.sketch.active?.step ), 'face' );
	await clickAt( - 0.5, 0.5, 1 );
	const plane = await page.evaluate( () => window.twin.sketch.active.plane );
	assert.equal( plane.level, true );
	close( plane.o.up, 1, 1e-6, 'on the top' );
	for ( const [ e, n ] of [ [ - 1, - 1 ], [ 0, - 1 ], [ 0, 1 ], [ - 1, 1 ] ] ) await clickAt( e, n, 1 );
	const points = await page.evaluate( () => window.twin.sketch.active.points );
	assert.equal( points.length, 4, JSON.stringify( points ) );
	await page.click( '.sketch-card .close-outline' );
	await type( '-0.4' );
	await settle( 500 );
	const list = await solidsNow();
	const block = list.find( s => s.shape === 'combine' );
	assert.ok( block, JSON.stringify( list ) );
	close( block.volume, 4 - 1 * 2 * 0.4, 1e-6, 'notched' );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'solids-notch.png' ) } );

} );

test( 'Sketch on a face: a rectangle typed on the east side, pulled out 0.2 m: joined', async () => {

	await setUp();
	await blockOnly();
	// Looking west at its east side, from 6 m off, level.
	await page.evaluate( () => {

		const { planView, controls, camera } = window.twin;
		planView.exit();
		controls.setPose( camera.position.clone().set( - 6, 0.5, 0 ), 270, 0 );

	} );
	await settle( 400 );
	await precise( 'sketch' );
	await clickAt( 1, 0.6, 0.5 );
	const plane = await page.evaluate( () => window.twin.sketch.active?.plane );
	assert.equal( plane?.level, false, JSON.stringify( plane ) );
	close( plane.heading, 90, 0.5, 'facing east' );
	for ( const p of [ '0, 0', '0.4, 0', '0, 0.3', '-0.4, 0' ] ) await type( p );
	await page.click( '.sketch-card .close-outline' );
	await type( '0.2' );
	await settle( 500 );
	const list = await solidsNow();
	const block = list.find( s => s.shape === 'combine' );
	assert.ok( block, JSON.stringify( list ) );
	close( block.volume, 4 + 0.4 * 0.3 * 0.2, 1e-6, 'with a boss' );
	const max = await page.evaluate( () => window.twin.solids.figures( window.twin.solids.solids().find( e => e.params.shape === 'combine' ) ).max );
	close( max[ 0 ], 1.2, 1e-3, 'out 0.2 m east' );

} );

test( 'saved with the layout, and back cut the same after a reload', async () => {

	await setUp();
	await precise( 'subtract' );
	await settle( 800 );
	const saved = await page.evaluate( () => window.twin.layout.getData() );
	const item = saved.items.find( i => i.kind === 'solid' );
	assert.equal( item.params.shape, 'combine' );
	assert.equal( item.params.parts.length, 2 );
	await page.reload();
	await ready();
	await page.waitForFunction( () => window.twin.solids.solids().length === 1, null, { timeout: 30000 } );
	const [ back ] = await solidsNow();
	close( back.volume, CUT, 0.002, 'after a reload' );

} );

test( 'no page errors', () => {

	assert.deepEqual( errors, [] );

} );
