// node --test scripts/test-embed-face-ui.mjs: anchor rods in a side face (src/embed.js,
// src/embed-face.js) in a real browser against the Vite dev server with no Google tiles: the C32
// anchor block (an extruded pour of three tiers on the existing foundation) and the Anchor rods tool
// clicked on its west side: they go in face 8 (west, tier 2), their plate's middle where it was
// clicked; then the ST231 Detail 1 sheave plate's pattern in the P panel's terms, turned 15° in the
// face, with two 20M bars at each rod: the rods drawn level, out of the west face; and the P panel
// says which face.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port (default 5214), or TEST_BASE=<url>
// uses a dev server that's already running; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5214;
const SHOTS = process.env.TEST_SCREENSHOTS;
// Open, level ground (as test-extrude-ui.mjs lays out on).
const AT = [ 1500, 1085 ];
const BLOCK = { label: 'P1', points: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], height: 1 };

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

const handlesNow = () => page.evaluate( () => window.twin.sidebar.handles.positions().map( h => ( { type: h.type, axis: h.axis, screen: h.screen } ) ) );
const handleOf = async ( type, axis ) => ( await handlesNow() ).find( h => h.type === type && ( ! axis || h.axis === axis ) );
const block = () => page.evaluate( () => {

	const entry = window.block;
	const levels = window.twin.models.entries.includes( entry ) && entry.kind ? window.extrudeLevels( entry ) : null;
	return { east: entry.state.east, north: entry.state.north, params: JSON.parse( JSON.stringify( entry.params ) ), levels };

} );

// A drag from a handle by (dx, dy) pixels, in steps.
async function drag( handle, dx, dy, { before: during = null } = {} ) {

	const { x, y } = handle.screen;
	await page.mouse.move( x, y );
	await page.mouse.down();
	await page.mouse.move( x + dx / 2, y + dy / 2, { steps: 4 } );
	await page.mouse.move( x + dx, y + dy, { steps: 4 } );
	if ( during ) await during();
	await page.mouse.up();
	await frames( 3 );

}

async function undo() {

	await page.keyboard.down( 'Control' );
	await page.keyboard.press( 'KeyZ' );
	await page.keyboard.up( 'Control' );
	await frames( 3 );

}



function screenOf( east, north, up ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		camera.updateMatrixWorld();
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

const O = [ 1500, 1085 ];
const RECT = [ [ - 0.54, - 0.76 ], [ 0.53, - 0.76 ], [ 0.53, 0.75 ], [ - 0.54, 0.75 ] ];

test( 'the Anchor rods tool clicked on the anchor block\'s west side sets them in that face', async () => {

	await page.evaluate( async ( { o, rect } ) => {

		const { models, controls, camera } = window.twin;
		const fdn = await models.load( { kind: 'existing-structure', name: 'EX-FDN', params: { label: 'EX-FDN', points: [ [ - 1.85, - 1.6 ], [ 1.85, - 1.6 ], [ 1.85, 1.6 ], [ - 1.85, 1.6 ] ], levelBy: 'level', bottom: - 1.807, height: 0.6 }, east: o[ 0 ] + 1.15, north: o[ 1 ], heading: 0, up: null } );
		window.block = await models.load( { kind: 'extrude', name: 'ANCHOR-BLK', params: { label: 'ANCHOR-BLK', points: rect, levelBy: 'footing', on: models.idOf( fdn ), steps: [
			{ points: rect, from: 0, to: 0.762 },
			{ points: [ [ - 0.54, - 0.76 ], [ 0.97, - 0.76 ], [ 0.97, 0.75 ], [ - 0.54, 0.75 ] ], from: 0.762, to: 2.507 },
			{ points: [ [ - 0.54, - 0.76 ], [ 0.37, - 0.76 ], [ 0.37, 0.27 ], [ 0.97, 0.27 ], [ 0.97, 0.75 ], [ - 0.54, 0.75 ] ], from: 2.507, to: 2.707 },
		] }, east: o[ 0 ] + 1.79, north: o[ 1 ] + 0.56, heading: 0, up: null } );
		// From the south-west, a little above the block's top.
		controls.setPose( camera.position.clone().set( - ( o[ 0 ] - 2.2 ), 2.2, o[ 1 ] - 2.4 ), 40, - 14 );

	}, { o: O, rect: RECT } );
	await frames( 6 );
	const top = await page.evaluate( () => window.twin.embeds ? null : null );
	const levels = await page.evaluate( async () => {

		const { getKind } = await import( '/src/kinds.js' );
		return getKind( 'extrude' ).lift.levels( window.block );

	} );
	assert.ok( levels.top > levels.bottom );
	// The west face (east = O + 1.25), 0.4 m north of the block's middle line, 685 mm under its top.
	const at = await screenOf( O[ 0 ] + 1.25, O[ 1 ] + 0.56 + 0.1, levels.top - 0.685 );
	await page.evaluate( () => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === 'Anchor rods' ).click() );
	await page.mouse.click( at.x, at.y );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'embed' && ! e.placing ) );
	await frames( 4 );
	const p = await page.evaluate( () => {

		window.rods = window.twin.models.entries.find( e => e.kind === 'embed' );
		return JSON.parse( JSON.stringify( window.rods.params ) );

	} );
	assert.equal( p.face, 8, JSON.stringify( p ) );
	assert.ok( Math.abs( p.below - 0.685 ) < 0.03, `below: ${ p.below }` );
	// Seen from the west, right is south: 0.1 m north of the middle is 0.1 m to the left.
	assert.ok( Math.abs( p.along + 0.1 ) < 0.03, `along: ${ p.along }` );

} );

test( 'the sheave plate\'s pattern, turned 15° in the face, with two 20M at each rod: the rods level, out of the west face', async () => {

	await page.evaluate( () => window.twin.models.setParams( window.rods, { label: 'AR-SHEAVE', pattern: 'grid', rows: 2, cols: 3, spacingX: 0.2, spacingY: 0.15, projection: 0.125, embed: 0.3, plateWidth: 0.55, plateLength: 0.45, plateThickness: 0.04, turn: 15, along: 0, below: 0.685, barsPerRod: 2, barSize: '20M', barLength: 1 } ) );
	await frames( 4 );
	const box = await page.evaluate( async () => {

		const { Box3 } = await import( '/node_modules/.vite/deps/three.js' ).catch( () => import( 'three' ) );
		const b = new Box3().setFromObject( window.rods.pivot );
		return { min: b.min.toArray(), max: b.max.toArray() };

	} );
	// Scene x is west: the rods run from about 0.3 m in (east of the face) to past the face (west).
	const faceX = - ( O[ 0 ] + 1.25 );
	assert.ok( box.max[ 0 ] > faceX + 0.12, `out of the face westwards: ${ box.max[ 0 ] - faceX }` );
	assert.ok( box.min[ 0 ] < faceX - 0.9, `the bars 1 m in: ${ box.min[ 0 ] - faceX }` );
	const shown = await page.evaluate( () => window.twin.embeds.placementOf( window.rods ) );
	assert.equal( shown.face.n, 8 );
	assert.equal( shown.turn, 15 );
	await page.evaluate( () => window.twin.sidebar.select( window.rods ) );
	await page.keyboard.press( 'KeyP' );
	await frames( 4 );
	const text = await page.evaluate( () => [ ...document.querySelectorAll( '.lil-controller' ) ].map( c => c.querySelector( '.readout-note' )?.textContent ?? c.querySelector( 'input' )?.value ?? '' ).join( '\n' ) );
	assert.match( text, /face 8 \(west, tier 2\)/ );
	assert.match( text, /AR-SHEAVE-B: 12 × 20M/ );
	await shot( 'embed-west-face' );
	assert.deepEqual( errors, [] );

} );

test( 'the Anchor rods tool clicked on a column\'s top sets them in the column, not the footing or existing work under it', async () => {

	const at = [ O[ 0 ], O[ 1 ] - 12 ];
	await page.evaluate( async a => {

		const { models, controls, camera } = window.twin;
		// Existing work first (as Tom's foundation is), then a new pad on it and a column on that: all
		// three under the column's middle on plan.
		const ex = await models.load( { kind: 'existing-structure', name: 'EX1', params: { label: 'EX1', points: [ [ - 2, - 2 ], [ 2, - 2 ], [ 2, 2 ], [ - 2, 2 ] ], levelBy: 'level', bottom: - 1.2, height: 0.6 }, east: a[ 0 ], north: a[ 1 ], heading: 0, up: null } );
		window.pad = await models.load( { kind: 'footing', name: 'F1', params: { label: 'F1', shape: 'pad', width: 2.4, length: 2.4, depth: 0.6, levelBy: 'footing', on: models.idOf( ex ) }, east: a[ 0 ], north: a[ 1 ], heading: 0, up: null } );
		window.column = await models.load( { kind: 'column', name: 'C1', params: { label: 'C1', width: 0.6, height: 1.2, levelBy: 'footing', on: models.idOf( window.pad ) }, east: a[ 0 ], north: a[ 1 ], heading: 0, up: null } );
		controls.setPose( camera.position.clone().set( - ( a[ 0 ] - 3 ), 3.5, a[ 1 ] - 3 ), 45, - 35 );

	}, at );
	await frames( 8 );
	const top = await page.evaluate( () => window.twin.concrete.designOf( window.column ).levels.top );
	const spot = await screenOf( at[ 0 ], at[ 1 ], top );
	await page.evaluate( () => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === 'Anchor rods' ).click() );
	const before = await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'embed' ).length );
	await page.mouse.click( spot.x, spot.y );
	await page.waitForFunction( n => window.twin.models.entries.filter( e => e.kind === 'embed' && ! e.placing ).length > n, before );
	await frames( 4 );
	const set = await page.evaluate( () => {

		const rods = window.twin.models.entries.filter( e => e.kind === 'embed' ).at( - 1 );
		return { on: rods.params.on, column: window.column.id, face: rods.params.face ?? 0, drawnAt: window.twin.embeds.topOf( rods ) };

	} );
	assert.equal( set.on, set.column, JSON.stringify( set ) );
	assert.equal( set.face, 0 );
	assert.ok( Math.abs( set.drawnAt - top ) < 1e-6, `drawn at its top ${ set.drawnAt } vs ${ top }` );
	assert.deepEqual( errors, [] );

} );

test( 'rods follow their pour\'s top when what it stands on changes; its bars redraw as they go to a side face; none drawn in a face it hasn\'t got', async () => {

	const o = [ O[ 0 ] - 20, O[ 1 ] + 20 ];
	await page.evaluate( async o => {

		const { models } = window.twin;
		window.F9 = await models.load( { kind: 'footing', name: 'F9', params: { label: 'F9', shape: 'pad', width: 2, length: 2, depth: 0.5 }, east: o[ 0 ], north: o[ 1 ], heading: 0, up: null } );
		window.C9 = await models.load( { kind: 'column', name: 'C9', params: { label: 'C9', width: 0.5, height: 1, levelBy: 'footing', on: models.idOf( window.F9 ) }, east: o[ 0 ], north: o[ 1 ], heading: 0, up: null } );
		window.AR9 = await models.load( { kind: 'embed', name: 'AR9', params: { label: 'AR9', on: models.idOf( window.C9 ), pattern: 'grid', rows: 2, cols: 2, spacingX: 0.2, spacingY: 0.2 }, east: o[ 0 ], north: o[ 1 ], heading: 0, up: null } );

	}, o );
	await frames( 6 );
	const drawn = () => page.evaluate( () => {

		const { concrete } = window.twin;
		const content = window.AR9.pivot.children[ 0 ];
		window.AR9.pivot.updateMatrixWorld( true );
		const key = JSON.parse( window.C9.pivot.children[ 0 ].userData.pourKey );
		return { top: concrete.designOf( window.C9 ).levels.top, at: content.matrixWorld.elements[ 13 ], visible: content.visible, bars: key[ 5 ], designed: concrete.designOf( window.C9 ).rebar.total };

	} );
	let d = await drawn();
	assert.ok( Math.abs( d.at - d.top ) < 1e-6 );
	// The footing made deeper: the column stands higher, and its rods with it.
	await page.evaluate( () => window.twin.models.setParams( window.F9, { depth: 0.9 } ) );
	await frames( 6 );
	d = await drawn();
	assert.ok( Math.abs( d.at - d.top ) < 1e-6, `drawn at ${ d.at }, its top ${ d.top }` );
	// To a side face: the column's bars lap above again (they stop under rods on its top only).
	const capped = d.bars;
	await page.evaluate( () => window.twin.models.setParams( window.AR9, { face: 1, below: 0.3 } ) );
	await frames( 6 );
	d = await drawn();
	assert.ok( d.bars > capped && Math.abs( d.bars - d.designed ) < 1e-6, `drawn ${ d.bars }, designed ${ d.designed }, capped ${ capped }` );
	assert.ok( d.visible );
	// A face the column hasn't got: not drawn as if on its top.
	await page.evaluate( () => window.twin.models.setParams( window.AR9, { face: 9 } ) );
	await frames( 4 );
	assert.equal( ( await drawn() ).visible, false );
	assert.deepEqual( errors, [] );

} );
