// node --test scripts/test-face-renumber-ui.mjs: faces keep who they are when a corner is added or
// taken out in the editor (src/face-renumber.js, handles.js, sidebar.js), in a real browser against
// the Vite dev server with no Google tiles. The C32 counterweight extension (CWT-EXT, an extruded
// pour cast against face 2) gets a corner on face 1: it's cast against face 3 now (the same side);
// undone, face 2 again. Rods set in face 2 of the existing foundation (EX-FDN): a corner added on that
// face moves them onto the half they're on and they stay where they were on the site; a corner taken
// out with Delete brings them back to face 2; undo puts each step back.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port (default 5261), or TEST_BASE=<url>
// uses a dev server that's already running; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5261;
const SHOTS = process.env.TEST_SCREENSHOTS;
// Open, level ground (as test-extrude-ui.mjs lays out on).
const O = [ 1500, 1085 ];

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
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.addInitScript( () => {

		window.WD_TOOL = 'all';

	} );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.terrain && window.twin.extrude && ! window.twin.layout.loading );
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

async function undo() {

	await page.keyboard.down( 'Control' );
	await page.keyboard.press( 'KeyZ' );
	await page.keyboard.up( 'Control' );
	await frames( 3 );

}

// The handle of a type and index, on screen.
async function handle( type, index ) {

	await page.waitForFunction( ( [ type, index ] ) => window.twin.sidebar.handles.positions().some( h => h.type === type && h.index === index ), [ type, index ] );
	const h = await page.evaluate( ( [ type, index ] ) => window.twin.sidebar.handles.positions().find( h => h.type === type && h.index === index ), [ type, index ] );
	return h.screen;

}

// Looking straight down at a point, from `height` m up.
async function lookDown( east, north, height ) {

	await page.evaluate( ( [ east, north, height ] ) => {

		const { controls, camera } = window.twin;
		controls.setPose( camera.position.clone().set( - east, height, north - 0.01 ), 0, - 89 );

	}, [ east, north, height ] );
	await frames( 6 );

}

const paramsOf = name => page.evaluate( name => JSON.parse( JSON.stringify( window[ name ].params ) ), name );
// Where the rods' plate's middle is on the site (embed-face.js facePlacement, as the editor has it).
const rodsAt = () => page.evaluate( () => window.twin.embeds.placementOf( window.rods )?.origin ?? null );

test( 'a corner added on face 1 of an extruded pour cast against face 2: it\'s cast against face 3, the same side; undone, face 2', async () => {

	await page.evaluate( async o => {

		const { models, sidebar } = window.twin;
		// CWT-EXT from the C32 fixture: cast against face 2 (its east side, against the existing base).
		window.cwt = await models.load( { kind: 'extrude', name: 'CWT-EXT', params: { label: 'CWT-EXT', points: [ [ - 0.6, - 1 ], [ 0.6, - 1 ], [ 0.6, 1 ], [ - 0.6, 1 ] ], height: 1, against: [ 2 ] }, east: o[ 0 ], north: o[ 1 ], heading: 0, up: null } );
		sidebar.select( window.cwt );

	}, O );
	await lookDown( O[ 0 ], O[ 1 ], 9 );
	const plus = await handle( 'insert', 0 );
	await page.mouse.click( plus.x, plus.y );
	await frames( 4 );
	let p = await paramsOf( 'cwt' );
	assert.equal( p.points.length, 5, 'a corner added' );
	assert.deepEqual( p.against, [ 3 ], 'cast against the same side, now face 3' );
	await shot( 'cwt-corner-added' );
	await undo();
	p = await paramsOf( 'cwt' );
	assert.equal( p.points.length, 4 );
	assert.deepEqual( p.against, [ 2 ] );
	assert.deepEqual( errors, [] );

} );

test( 'rods set in face 2 of existing work: a corner added on that face moves them onto their half, where they were; taken out, back on face 2; undo puts each back', async () => {

	const o = [ O[ 0 ] + 12, O[ 1 ] ];
	await page.evaluate( async o => {

		const { models, sidebar } = window.twin;
		window.fdn = await models.load( { kind: 'existing-structure', name: 'EX-FDN', params: { label: 'EX-FDN', points: [ [ - 1.85, - 1.6 ], [ 1.85, - 1.6 ], [ 1.85, 1.6 ], [ - 1.85, 1.6 ] ], levelBy: 'level', bottom: - 1.807, height: 0.6 }, east: o[ 0 ], north: o[ 1 ], heading: 0, up: null } );
		// Face 2 is its east side; 0.9 m to the right of its middle (seen from the east: south).
		window.rods = await models.load( { kind: 'embed', name: 'AR-1', params: { label: 'AR-1', on: models.idOf( window.fdn ), pattern: 'grid', rows: 2, cols: 2, spacingX: 0.2, spacingY: 0.2, face: 2, along: 0.9, below: 0.3 }, east: o[ 0 ], north: o[ 1 ], heading: 0, up: null } );
		sidebar.select( window.fdn );

	}, o );
	await lookDown( o[ 0 ], o[ 1 ], 14 );
	const was = await rodsAt();
	assert.ok( was, 'rods in the face' );
	const near = ( a, b, what ) => a.forEach( ( v, i ) => assert.ok( Math.abs( v - b[ i ] ) < 2e-3, `${ what }: ${ a } vs ${ b }` ) );

	// A corner added halfway along face 2 (after point 2).
	const plus = await handle( 'insert', 1 );
	await page.mouse.click( plus.x, plus.y );
	await frames( 4 );
	let r = await paramsOf( 'rods' );
	assert.equal( ( await paramsOf( 'fdn' ) ).points.length, 5 );
	assert.equal( r.face, 3, `onto the south half (to the right seen from the east): ${ JSON.stringify( r ) }` );
	near( await rodsAt(), was, 'where they were' );
	if ( SHOTS ) {

		// From the south-east, a little above: the new corner on the east side, the rods by it.
		await page.evaluate( o => {

			const { controls, camera, panel } = window.twin;
			panel.gui.hide();
			controls.setPose( camera.position.clone().set( - ( o[ 0 ] + 4.5 ), 1.2, o[ 1 ] - 4.5 ), 315, - 25 );

		}, o );
		// The foundation's under the ground: show what's below it.
		await page.keyboard.press( 'KeyI' );
		await frames( 8 );
		await shot( 'rods-follow-corner' );
		await page.keyboard.press( 'KeyI' );
		await lookDown( o[ 0 ], o[ 1 ], 14 );

	}

	// That corner taken out again (picked, then Delete): face 2 joined up, the rods on it.
	const added = await handle( 'point', 2 );
	await page.mouse.click( added.x, added.y );
	await frames( 2 );
	await page.keyboard.press( 'Delete' );
	await frames( 4 );
	r = await paramsOf( 'rods' );
	assert.equal( ( await paramsOf( 'fdn' ) ).points.length, 4 );
	assert.equal( r.face, 2 );
	near( await rodsAt(), was, 'back where they were' );

	// Undo the take-out, then the add: the rods' face with each.
	await undo();
	assert.equal( ( await paramsOf( 'rods' ) ).face, 3 );
	await undo();
	r = await paramsOf( 'rods' );
	assert.equal( ( await paramsOf( 'fdn' ) ).points.length, 4 );
	assert.equal( r.face, 2 );
	assert.equal( r.along, 0.9 );
	assert.deepEqual( errors, [] );

} );
