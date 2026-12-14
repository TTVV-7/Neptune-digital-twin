// node --test scripts/test-ifc-export-ui.mjs: Export IFC (src/ifc-export-button.js) in a real
// browser against the Vite dev server with no Google tiles: Tom's C32 take-up model
// (scripts/fixtures/c32-pedestals.json) imported as a layout with its datum and phases, then the
// library footer's Export IFC clicked: an .ifc file downloads, IFC4, with the pedestals, the block,
// the extension and the existing work at their ELs, the same bars and anchor rods as the export from
// saved items (scripts/test-ifc-export.mjs), and a toast saying what's in it. A hidden item is left
// out.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port (default 5217), or TEST_BASE=<url>
// uses a dev server that's already running; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';
import { ifcOf } from '../src/ifc-export.js';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5217;
const SHOTS = process.env.TEST_SCREENSHOTS;
const C32 = JSON.parse( readFileSync( new URL( './fixtures/c32-pedestals.json', import.meta.url ), 'utf8' ) );
// Open, level ground (as test-embed-face-ui.mjs lays out on).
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
	page = await browser.newPage( { viewport: { width: 1280, height: 800 }, acceptDownloads: true } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.terrain && window.twin.extrude && window.twin.ifcExport && ! window.twin.layout.loading );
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

// The fixture moved to O, as a layout file (its datum and phases its extras).
const layoutFile = () => ( {
	items: C32.items.map( item => ( { ...item, east: item.east + O[ 0 ], north: item.north + O[ 1 ], up: null, scale: 1, phases: undefined } ) ),
	extras: { datum: { el: C32.datum } },
} );

test( 'the C32 model imported, Export IFC clicked: an IFC4 file of its pours, bars and anchor rods', async () => {

	const json = JSON.stringify( layoutFile() );
	await page.evaluate( async json => {

		await window.twin.layout.import( new File( [ json ], 'c32.json', { type: 'application/json' } ) );

	}, json );
	await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing && e.params ).length >= n, C32.items.length );
	await frames( 6 );
	const datum = await page.evaluate( () => window.twin.datum?.el ?? null );
	assert.equal( datum, C32.datum, 'the datum came with it' );

	const button = page.locator( '#library .export-ifc' );
	assert.equal( await button.textContent(), 'Export IFC' );
	const [ download ] = await Promise.all( [ page.waitForEvent( 'download' ), button.click() ] );
	assert.match( download.suggestedFilename(), /\.ifc$/ );
	const text = readFileSync( await download.path(), 'utf8' );
	assert.match( text, /FILE_SCHEMA\(\('IFC4'\)\);/ );
	// As exported from the saved items (moved to O): the same elements, bars and rods.
	const expected = ifcOf( layoutFile().items, { name: 'x', datum: C32.datum } ).counts;
	const counted = type => ( text.match( new RegExp( `^#\\d+=${ type }\\(`, 'gm' ) ) ?? [] ).length;
	assert.equal( counted( 'IFCCOLUMN' ), 4 );
	assert.equal( counted( 'IFCFOOTING' ), 2 );
	assert.equal( counted( 'IFCREINFORCINGBAR' ), expected.bars );
	assert.equal( counted( 'IFCMECHANICALFASTENER' ), expected.rods );
	// P2's top at EL 3.825: its tier from 2.618, 1.207 high.
	assert.ok( text.includes( `IFCCARTESIANPOINT((0.,0.,2.618))` ) );
	const toast = await page.waitForFunction( () => [ ...document.querySelectorAll( '.toast' ) ].map( t => t.textContent ).find( t => t.includes( '(IFC4)' ) ) );
	assert.match( await toast.jsonValue(), /Saved .*\.ifc \(IFC4\): 12 concrete elements, \d+ bars/ );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'ifc-export.png' ) } );

} );

test( 'a hidden item isn\'t exported', async () => {

	const counts = await page.evaluate( () => {

		const { models, ifcExport } = window.twin;
		const p1 = models.entries.find( e => e.params?.label === 'P1-W' );
		models.setHidden( p1, true );
		const out = ifcExport.exportNow().counts;
		models.setHidden( p1, false );
		return out;

	} );
	assert.equal( counts.elements, 11 );
	assert.deepEqual( errors, [] );

} );
