// node --test scripts/test-bulkheads-ui.mjs: a bulkhead on an extruded pour's face in a real browser
// (src/bulkhead-design.js, src/extrude.js), against the Vite dev server with no Google tiles: a block
// formed, a bulkhead with a keyway and dowels set on its east face in the P panel's words, drawn with
// its forms (its yellow ply, studs and keyway) and its dowels with the bars; taken off again.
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


const BLOCK = { label: 'AB', points: [ [ - 1, - 0.75 ], [ 1, - 0.75 ], [ 1, 0.75 ], [ - 1, 0.75 ] ], height: 1.2, stage: 'formed' };

const drawn = () => page.evaluate( () => {

	const entry = window.block;
	let bulkhead = 0, dowels = 0;
	entry.pivot.traverse( o => {

		if ( o.isMesh && o.name === 'forms' && o.material.name === 'concrete h20End' ) bulkhead ++;
		if ( o.isMesh && o.name === 'rebar' ) dowels ++;

	} );
	return { bulkhead, dowels, params: JSON.parse( JSON.stringify( entry.params.bulkheads ) ) };

} );

test( 'a bulkhead set on a formed block\'s east face is drawn with its forms and dowels, and taken off', async () => {

	await page.evaluate( async ( { at, params } ) => {

		const { models, controls, camera } = window.twin;
		window.block = await models.load( { kind: 'extrude', name: 'AB', params, east: at[ 0 ], north: at[ 1 ], heading: 0, up: null } );
		const ground = window.block.state.up;
		controls.setPose( camera.position.clone().set( - ( at[ 0 ] + 4.5 ), ground + 3, at[ 1 ] - 3.5 ), 300, - 25 );

	}, { at: AT, params: BLOCK } );
	await frames( 4 );
	let now = await drawn();
	assert.equal( now.bulkhead, 0 );
	await shot( 'bulkhead-before' );

	// As the P panel's field patches it, from its words.
	await page.evaluate( async () => {

		const { getKind } = await import( '/src/kinds.js' );
		const field = getKind( 'extrude' ).fields.find( f => f.key === 'bulkheads' );
		window.twin.models.setParams( window.block, field.patch( '2 keyway 15M@300 x600' ) );

	} );
	await frames( 4 );
	now = await drawn();
	assert.deepEqual( now.params, [ { face: 2, keyway: true, size: '15M', spacing: 0.3, projection: 0.6 } ] );
	assert.ok( now.bulkhead >= 1, JSON.stringify( now ) );
	assert.ok( now.dowels >= 1 );
	await shot( 'bulkhead-after' );

	await page.evaluate( () => window.twin.models.setParams( window.block, { bulkheads: [] } ) );
	await frames( 4 );
	now = await drawn();
	assert.equal( now.bulkhead, 0 );
	assert.deepEqual( errors, [] );

} );
