// npm run test:print-sheet-ui: print sheets (src/print-view.js) in a real browser against the Vite
// dev server with no Google tiles (every request that isn't to the local server is blocked). A pit,
// a container, a dimension and the section A-A across them; Print opens the card in plan view; A3
// landscape at 1:200 with the title typed: the frame on the plan is the viewport's millimetres times
// 0.2 m on the ground; dragged, the sheet's centre follows; section A-A ticked; Export PDF downloads
// a PDF which, loaded with pdf-lib in Node, is one A3 landscape page with the title block's words,
// the plan's picture (an image), SECTION A-A with its words as text, and no NaN in it (a shaped pit's
// outline is drawn too); + Sheet at A1 1:500 makes it two pages; the sheets
// are saved and back after a reload; Ctrl+P opens the card instead of the browser's print; and a
// layout from before saves the same after a reload, with no sheets in it.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures (and the PDF).

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { inflateSync } from 'node:zlib';
import * as pdfLib from 'pdf-lib';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5219;
const SHOTS = process.env.TEST_SCREENSHOTS;
const PT_PER_MM = 72 / 25.4;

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
	context = await browser.newContext( { viewport: { width: 1440, height: 900 }, acceptDownloads: true } );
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

	await p.waitForFunction( () => window.twin?.sidebar && window.twin.print && window.twin.sections && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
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

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// The page's content streams as text, inflated where they're compressed.
function contentOf( pdfPage ) {

	const { PDFArray, PDFRawStream, PDFName } = pdfLib;
	const contents = pdfPage.node.Contents();
	const streams = contents instanceof PDFArray ? contents.asArray().map( ref => pdfPage.doc.context.lookup( ref ) ) : [ contents ];
	return streams.map( stream => {

		const bytes = stream instanceof PDFRawStream ? stream.contents : stream.getContents();
		return Buffer.from( stream.dict.get( PDFName.of( 'Filter' ) ) ? inflateSync( bytes ) : bytes ).toString( 'latin1' );

	} ).join( '\n' );

}

const wordsIn = content => [ ...content.matchAll( /<([0-9A-Fa-f]+)>\s*Tj/g ) ].map( m => Buffer.from( m[ 1 ], 'hex' ).toString( 'latin1' ) );

// The images a page draws (its XObjects that are images).
function imagesOf( pdfPage ) {

	const { PDFName, PDFDict } = pdfLib;
	const resources = pdfPage.node.Resources();
	const xobjects = resources?.lookup( PDFName.of( 'XObject' ), PDFDict );
	if ( ! xobjects ) return [];
	return xobjects.entries().map( ( [ , ref ] ) => pdfPage.doc.context.lookup( ref ) ).filter( x => x.dict.get( PDFName.of( 'Subtype' ) )?.toString() === '/Image' );

}

// Export PDF, caught as a download: its bytes.
async function exportPdf( name ) {

	const [ download ] = await Promise.all( [ page.waitForEvent( 'download', { timeout: 120000 } ), page.click( '.print-card .export' ) ] );
	const path = await download.path();
	const bytes = readFileSync( path );
	if ( SHOTS ) writeFileSync( join( SHOTS, name ), bytes );
	return { bytes, filename: download.suggestedFilename() };

}

test( 'Print opens the card in plan view; A3 landscape at 1:200, the title typed; the frame is the viewport at 0.2 m a millimetre', async () => {

	await page.evaluate( async () => {

		const { models, sidebar, earthworks, terrain, markups } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		const { loadLibrary, itemConfig } = await import( '/src/library.js' );
		const library = await loadLibrary();
		const pit = await models.load( { kind: 'excavation', params: { width: 20, length: 30, depth: 8.5, support: 'sheet-piles', bracing: 'auto', outline: 'floor' }, east: 0, north: 0, up: null, heading: 0 } );
		earthworks?.anims.delete( pit );
		terrain?.flush();
		// A shaped pit (an L) too: its outline is points, not a rectangle.
		const ell = await models.load( { kind: 'excavation', params: { points: [ [ - 4, - 4 ], [ 4, - 4 ], [ 4, 0 ], [ 0, 0 ], [ 0, 4 ], [ - 4, 4 ] ], depth: 2, slope: 1, support: 'none', outline: 'top' }, east: 16, north: - 17, up: null, heading: 0 } );
		earthworks?.anims.delete( ell );
		terrain?.flush();
		await models.load( itemConfig( library.find( i => i.id === 'container-20' ), { east: 26, north: 6, heading: 90 } ) );
		await markups.add( [ { type: 'dimension', offset: 4, points: [ { east: - 10, north: 15, up: 0 }, { east: 10, north: 15, up: 0 } ] } ], 'add dimension' );
		await models.load( { kind: 'section', name: 'Section A-A', params: { points: [ [ - 20, 0 ], [ 20, 0 ] ], label: 'A' }, east: 5, north: 0, up: null, heading: 0 } );
		sidebar.deselect();
		window.twin.legend.hold( true );

	} );
	await page.click( '#print-toggle' );
	await settle( 600 );
	assert.equal( await page.evaluate( () => window.twin.planView.on ), true );
	assert.equal( await page.evaluate( () => window.twin.print.isOpen ), true );
	await page.selectOption( '.print-card .paper', 'A3' );
	await page.selectOption( '.print-card .orientation', 'landscape' );
	await page.selectOption( '.print-card .scale', '200' );
	for ( const [ key, value ] of Object.entries( { project: 'Main St pump station', drawing: 'Shoring layout', number: 'SK-101', revision: 'A', drawnBy: 'JD', checkedBy: 'MK' } ) ) {

		await page.fill( `.print-card [data-title="${ key }"]`, value );
		await page.dispatchEvent( `.print-card [data-title="${ key }"]`, 'change' );

	}

	await settle( 300 );
	const sheet = await page.evaluate( () => window.twin.print.sheet );
	assert.deepEqual( [ sheet.paper, sheet.landscape, sheet.scale, sheet.title.project, sheet.title.number ], [ 'A3', true, 200, 'Main St pump station', 'SK-101' ] );
	// The frame's corners on the screen, measured on the ground: its millimetres times 0.2 m.
	const { width, height, ground } = await page.evaluate( async () => {

		const { sheetLayout } = await import( '/src/print-sheet.js' );
		const { viewport, ground } = sheetLayout( window.twin.print.sheet );
		return { width: viewport.w, height: viewport.h, ground };

	} );
	assert.ok( Math.abs( ground.width - width * 0.2 ) < 1e-6 && Math.abs( ground.height - height * 0.2 ) < 1e-6 );
	const corners = await page.evaluate( () => window.twin.print.frameCorners() );
	const mpp = await page.evaluate( () => window.twin.planView.metresPerPixel() );
	const across = Math.hypot( corners[ 1 ][ 0 ] - corners[ 0 ][ 0 ], corners[ 1 ][ 1 ] - corners[ 0 ][ 1 ] ) * mpp;
	const up = Math.hypot( corners[ 3 ][ 0 ] - corners[ 0 ][ 0 ], corners[ 3 ][ 1 ] - corners[ 0 ][ 1 ] ) * mpp;
	assert.ok( Math.abs( across - width * 0.2 ) < 0.3, `across ${ across } m, not ${ width * 0.2 }` );
	assert.ok( Math.abs( up - height * 0.2 ) < 0.3, `up ${ up } m, not ${ height * 0.2 }` );
	// The frame drawn there.
	const polygon = await page.evaluate( () => document.querySelector( '#print-frame .area' ).getAttribute( 'points' ) );
	assert.equal( polygon.split( ' ' ).length, 4 );
	await page.waitForSelector( '.print-card .preview svg' );
	await shot( 'print-card' );

} );

test( 'the frame dragged on the plan moves the sheet\'s centre with it', async () => {

	const before = ( await page.evaluate( () => window.twin.print.sheet ) ).centre;
	const corners = await page.evaluate( () => window.twin.print.frameCorners() );
	const mpp = await page.evaluate( () => window.twin.planView.metresPerPixel() );
	// From its middle, 100 px right and 50 px up.
	const from = { x: corners.reduce( ( sum, c ) => sum + c[ 0 ], 0 ) / 4, y: corners.reduce( ( sum, c ) => sum + c[ 1 ], 0 ) / 4 };
	await page.mouse.move( from.x, from.y );
	await page.mouse.down();
	await page.mouse.move( from.x + 50, from.y - 25, { steps: 4 } );
	await page.mouse.move( from.x + 100, from.y - 50, { steps: 4 } );
	await page.mouse.up();
	await settle( 300 );
	const after = ( await page.evaluate( () => window.twin.print.sheet ) ).centre;
	assert.ok( Math.abs( after[ 0 ] - before[ 0 ] - 100 * mpp ) < 2 * mpp, `east ${ after[ 0 ] - before[ 0 ] }` );
	assert.ok( Math.abs( after[ 1 ] - before[ 1 ] - 50 * mpp ) < 2 * mpp, `north ${ after[ 1 ] - before[ 1 ] }` );
	// Back where it was, for the pictures.
	await page.evaluate( centre => window.twin.print.set( { centre } ), before );
	await settle( 300 );

} );

test( 'section A-A ticked; Export PDF: one A3 landscape page, the title block, the plan as a picture and SECTION A-A', async () => {

	await page.check( '.print-card .section-picks input[value="A"]' );
	await settle( 600 );
	assert.deepEqual( ( await page.evaluate( () => window.twin.print.sheet ) ).sections, [ 'A' ] );
	await page.waitForFunction( () => document.querySelector( '.print-card .preview svg' )?.textContent.includes( 'SECTION A-A' ), null, { timeout: 30000 } );
	await shot( 'print-preview' );
	// The preview has the shaped pit's outline, and no point that isn't a number.
	assert.ok( ! ( await page.evaluate( () => document.querySelector( '.print-card .preview svg' ).outerHTML ) ).includes( 'NaN' ) );
	const polygons = await page.evaluate( () => [ ...document.querySelectorAll( '.print-card .preview svg polygon' ) ].map( p => p.getAttribute( 'points' ).trim().split( /\s+/ ).length ) );
	assert.ok( polygons.includes( 6 ), `an L's six corners among ${ polygons }` );
	const { bytes, filename } = await exportPdf( 'sheet-a3.pdf' );
	assert.equal( filename, 'Main St pump station - SK-101.pdf' );
	const doc = await pdfLib.PDFDocument.load( bytes );
	assert.equal( doc.getPageCount(), 1 );
	const [ one ] = doc.getPages();
	assert.ok( Math.abs( one.getWidth() - 420 * PT_PER_MM ) < 0.01 && Math.abs( one.getHeight() - 297 * PT_PER_MM ) < 0.01 );
	const content = contentOf( one );
	// No NaN anywhere in the page's drawing (a shaped pit's outline once put it there).
	assert.ok( ! /NaN/.test( content ) );
	const words = wordsIn( content );
	for ( const word of [ 'Main St pump station', 'Shoring layout', 'SK-101', 'SCALE 1:200 AT A3', 'SECTION A-A', '1 OF 1', 'JD', 'MK', '20.0 m', 'PLAN  1:200' ] ) assert.ok( words.includes( word ), `"${ word }" is on the sheet: ${ words.join( ' | ' ) }` );
	// The section's words are the PDF's own text (its lines too), over a picture of its fills: the
	// pit's depth, and the levels in its margin.
	assert.ok( words.some( w => /^8\.50 m deep$/.test( w ) ), words.join( ' | ' ) );
	assert.ok( words.includes( '0.0' ) );
	// The plan's picture, and the section's fills.
	assert.equal( imagesOf( one ).length, 2 );

} );

test( '+ Sheet at A1 1:500: two pages; the sheets saved and back after a reload', async () => {

	await page.click( '.print-card .add-sheet' );
	await settle( 300 );
	await page.selectOption( '.print-card .paper', 'A1' );
	await page.selectOption( '.print-card .scale', '500' );
	await settle( 300 );
	const sheets = await page.evaluate( () => window.twin.print.sheets );
	assert.equal( sheets.length, 2 );
	assert.deepEqual( [ sheets[ 1 ].paper, sheets[ 1 ].scale, sheets[ 1 ].title.number ], [ 'A1', 500, 'SK-102' ] );
	const { bytes } = await exportPdf( 'sheets-two.pdf' );
	const doc = await pdfLib.PDFDocument.load( bytes );
	assert.equal( doc.getPageCount(), 2 );
	const two = doc.getPage( 1 );
	assert.ok( Math.abs( two.getWidth() - 841 * PT_PER_MM ) < 0.01 );
	assert.ok( wordsIn( contentOf( two ) ).includes( '2 OF 2' ) );
	await settle( 800 );
	const saved = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	assert.equal( JSON.parse( saved ).extras.sheets.length, 2 );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'section' ), null, { timeout: 30000 } );
	await settle( 1000 );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );
	assert.deepEqual( ( await page.evaluate( () => window.twin.print.sheets ) ).map( s => s.paper ), [ 'A3', 'A1' ] );

} );

test( 'Ctrl+P in the editor opens the card, not the browser\'s print', async () => {

	await openLibrary();
	await page.evaluate( () => window.twin.print.close() );
	await page.mouse.click( 700, 450 );
	await page.keyboard.press( 'Control+p' );
	await settle( 400 );
	assert.equal( await page.evaluate( () => window.twin.print.isOpen ), true );
	assert.equal( await page.isVisible( '.print-card' ), true );
	await page.evaluate( () => window.twin.print.close() );

} );

test( 'a layout from before saves the same after a reload, with no sheets in it', async () => {

	const old = [
		{ name: 'Excavation', kind: 'excavation', params: { width: 16, length: 14, depth: 3, slope: 0, support: 'none' }, east: 0, north: 0, up: null, heading: 0, scale: 1 },
		{ name: 'Dimension', kind: 'markup', params: { type: 'dimension', points: [ [ - 10, 0, 0 ], [ 10, 0, 0 ] ], colour: 'white', text: '', offset: 9.5, vertical: false }, east: 0, north: 20, up: 0, heading: 0, scale: 1 },
	];
	assert.equal( await page.evaluate( items => window.twin.layout.replace( items ), old ), 0 );
	await page.waitForFunction( () => window.twin.layout.getData().items?.length === 2, null, { timeout: 30000 } );
	await settle( 1000 );
	const saved = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	assert.ok( ! saved.includes( '"sheets"' ), saved );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( () => window.twin.layout.getData().items?.length === 2, null, { timeout: 30000 } );
	await settle( 1000 );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );
	assert.deepEqual( errors, [] );

} );
