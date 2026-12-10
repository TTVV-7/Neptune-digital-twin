// node --test scripts/test-join-ui.mjs: existing structures joined into one solid (Join in the edit
// bar, src/join-solids.js) in a real browser, against the Vite dev server with no Google tiles: an
// old footing, a grade beam on it and a pedestal through it selected, joined (one solid drawn in
// their place, each piece still there to click, its own drawing hidden), saved and loaded joined,
// undone with Ctrl+Z, and separated again.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server
// that's already running; TEST_SCREENSHOTS=<folder> saves pictures.


import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5199;
const SHOTS = process.env.TEST_SCREENSHOTS;
// Open, level ground (as test-extrude-ui.mjs lays out on).
const AT = [ 1500, 1085 ];

let browser;
let vite;
let page;
let base;
const errors = [];

before( async () => {

	const { chromium } = require( 'playwright' );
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
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.terrain && ! window.twin.layout.loading );
	await page.evaluate( () => {

		const { sidebar, layout, controls } = window.twin;
		layout.clear();
		controls.setMode( 'fly' );
		if ( ! sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

function frames( n = 2 ) {

	return page.evaluate( n => new Promise( resolve => {

		const step = () => n -- <= 0 ? resolve() : requestAnimationFrame( step );
		step();

	} ), n );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

const box = ( w, l ) => [ [ - w / 2, - l / 2 ], [ w / 2, - l / 2 ], [ w / 2, l / 2 ], [ - w / 2, l / 2 ] ];
const PIECES = [
	{ name: 'EX-FDN', east: 0, north: 0, params: { label: 'EX-FDN', points: box( 3.7, 3.2 ), levelBy: 'level', bottom: - 1.8, height: 0.6 } },
	{ name: 'EX-GB', east: 1.4, north: 0, params: { label: 'EX-GB', points: box( 0.44, 2.9 ), levelBy: 'level', bottom: - 1.2, height: 0.76 } },
	{ name: 'EX-PED', east: - 0.4, north: 0.5, params: { label: 'EX-PED', points: box( 0.9, 0.9 ), levelBy: 'level', bottom: - 1.2, height: 1.9 } },
];

const state = () => page.evaluate( () => {

	const { models, joins, scene, sidebar } = window.twin;
	const pieces = models.entries.filter( e => e.kind === 'existing-structure' );
	const seen = e => {

		let shown = 0;
		e.pivot.traverse( o => o.isMesh && o.name === 'existing' && o.material.colorWrite !== false && shown ++ );
		return shown;

	};
	const root = scene.getObjectByName( 'joined solids' );
	let mesh = null;
	root.traverse( o => o.isMesh && ( mesh = o ) );
	return {
		joined: pieces.map( e => e.params.joined ?? null ),
		seen: pieces.map( seen ),
		count: joins.count,
		triangles: mesh ? mesh.geometry.attributes.position.count / 3 : 0,
		button: ( () => {

			const b = document.querySelector( '.edit-bar .join' );
			return b && ! b.hidden ? b.textContent.trim() : null;

		} )(),
		selected: sidebar.getSelection().length,
	};

} );

test( 'three existing pieces joined into one solid, kept as themselves, undone and separated', async () => {

	await page.evaluate( async ( { at, pieces } ) => {

		const { models, controls, camera, sidebar } = window.twin;
		window.pieces = [];
		for ( const p of pieces ) window.pieces.push( await models.load( { kind: 'existing-structure', name: p.name, params: p.params, east: at[ 0 ] + p.east, north: at[ 1 ] + p.north, heading: 0, up: null } ) );
		const ground = window.pieces[ 0 ].state.up;
		controls.setPose( camera.position.clone().set( - ( at[ 0 ] + 6 ), ground + 5, at[ 1 ] - 7 ), 320, - 30 );
		sidebar.setSelection( window.pieces );

	}, { at: AT, pieces: PIECES } );
	await frames( 4 );
	let now = await state();
	assert.deepEqual( now.joined, [ null, null, null ] );
	assert.equal( now.button, 'Join' );
	assert.equal( now.count, 0 );
	await shot( 'join-before' );

	await page.click( '.edit-bar .join' );
	await page.evaluate( () => window.twin.joins.refresh() );
	await frames( 3 );
	now = await state();
	assert.deepEqual( now.joined, [ 'J1', 'J1', 'J1' ], JSON.stringify( now ) );
	assert.equal( now.count, 1 );
	assert.deepEqual( now.seen, [ 0, 0, 0 ], 'each piece\'s own drawing hidden' );
	assert.ok( now.triangles > 12, `the joined solid: ${ now.triangles } triangles` );
	assert.equal( now.button, 'Separate' );
	await shot( 'join-after' );

	// A piece is still what's clicked: a click on the pedestal's top selects it.
	await page.evaluate( () => window.twin.sidebar.deselect() );
	const spot = await page.evaluate( () => {

		const { camera } = window.twin;
		const body = window.pieces[ 2 ].pivot.getObjectByName( 'existing' );
		// Its top, a little in from the middle.
		const p = body.localToWorld( camera.position.clone().set( 0.1, 1.9, - 0.1 ) ).project( camera );
		return { x: ( p.x + 1 ) / 2 * innerWidth, y: ( 1 - p.y ) / 2 * innerHeight };

	} );
	await page.mouse.click( spot.x, spot.y );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected()?.params?.label ), 'EX-PED' );

	// Saved and loaded again, still joined.
	await page.evaluate( () => {

		const { models } = window.twin;
		window.savedJoined = JSON.stringify( window.pieces.map( e => models.toConfig( e ) ) );

	} );
	assert.ok( ( await page.evaluate( () => window.savedJoined ) ).includes( '"joined":"J1"' ) );

	// Ctrl+Z: apart again; Ctrl+Shift+Z: joined.
	await page.keyboard.press( 'Control+KeyZ' );
	await page.evaluate( () => window.twin.joins.refresh() );
	await frames( 3 );
	now = await state();
	assert.deepEqual( now.joined, [ null, null, null ] );
	assert.equal( now.count, 0 );
	assert.deepEqual( now.seen.map( n => n > 0 ), [ true, true, true ] );

	await page.keyboard.press( 'Control+Shift+KeyZ' );
	await page.evaluate( () => window.twin.joins.refresh() );
	now = await state();
	assert.deepEqual( now.joined, [ 'J1', 'J1', 'J1' ] );
	assert.equal( now.count, 1 );

	// Seen below the ground: one solid, its edges only where it steps.
	await page.evaluate( () => {

		const { sidebar, seeBelow } = window.twin;
		sidebar.deselect();
		seeBelow.set( true );

	} );
	await frames( 6 );
	await shot( 'join-below' );
	await page.evaluate( () => window.twin.seeBelow.set( false ) );

	// Separate.
	await page.evaluate( () => window.twin.sidebar.setSelection( window.pieces ) );
	await frames( 3 );
	await page.click( '.edit-bar .join' );
	await page.evaluate( () => window.twin.joins.refresh() );
	now = await state();
	assert.deepEqual( now.joined, [ null, null, null ] );
	assert.equal( now.count, 0 );
	assert.deepEqual( errors, [] );

} );

test( 'a join drawn over the ground, its pieces\' outlines kept hidden through a move and build mode, back once separated; a copy in no join', async () => {

	const outlines = () => page.evaluate( () => window.pieces.map( e => {

		let n = 0;
		e.pivot.traverse( o => ( o.isLine || o.name === 'Existing cap' ) && o.visible && n ++ );
		return n;

	} ) );
	await page.evaluate( () => window.twin.sidebar.setSelection( window.pieces ) );
	await frames( 3 );
	await page.click( '.edit-bar .join' );
	await page.evaluate( () => window.twin.joins.refresh() );
	await frames( 2 );
	assert.equal( ( await state() ).count, 1 );
	// Drawn after the ground, as the pieces are: not under a flatten area's surface (order 0.5).
	const orders = await page.evaluate( () => {

		const out = [];
		window.twin.scene.getObjectByName( 'joined solids' ).traverse( o => ( o.isMesh || o.isLine ) && out.push( o.renderOrder ) );
		return out;

	} );
	assert.ok( orders.length >= 2 && orders.every( r => r >= 1 ), JSON.stringify( orders ) );
	assert.deepEqual( await outlines(), [ 0, 0, 0 ] );

	// Moved, and build mode off and on: still hidden.
	await page.evaluate( () => {

		const { models } = window.twin;
		const e = window.pieces[ 1 ];
		e.state.east += 0.5;
		models.apply( e );

	} );
	await frames( 3 );
	await page.evaluate( () => window.twin.joins.refresh() );
	assert.deepEqual( await outlines(), [ 0, 0, 0 ], 'after a move' );
	await page.evaluate( () => {

		const { models } = window.twin;
		models.setBuildMode( false );
		models.setBuildMode( true );

	} );
	await frames( 3 );
	await page.evaluate( () => window.twin.joins.refresh() );
	assert.deepEqual( await outlines(), [ 0, 0, 0 ], 'after build mode off and on' );

	// Separated: each piece's outlines back, as build mode has them.
	await page.evaluate( () => window.twin.sidebar.setSelection( window.pieces ) );
	await frames( 3 );
	await page.click( '.edit-bar .join' );
	await page.evaluate( () => window.twin.joins.refresh() );
	assert.ok( ( await outlines() ).every( n => n > 0 ), JSON.stringify( await outlines() ) );

	// A copy is pasted in no join.
	const pasted = await page.evaluate( async () => ( await import( '/src/kinds.js' ) ).getKind( 'existing-structure' ).pasted( { label: 'EX-PED', joined: 'J1', height: 1.9 } ) );
	assert.deepEqual( pasted, { label: 'EX-PED', height: 1.9 } );
	assert.deepEqual( errors, [] );

} );
