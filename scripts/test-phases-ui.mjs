// npm run test:phases-ui: construction phases (src/layers.js's Phases and B's stepper, phases.js) in a
// real browser against the Vite dev server with no Google tiles (every request that isn't to the
// local server is blocked). + Phase twice adds Phase 1 and Phase 2, renamed "Excavation" by a
// double-click; a pit put in Excavation from its P panel (each dropdown a step to undo), a container
// and a note in Phase 1 from the N items folder (one step for both); B steps Before (nothing), Phase
// 1 (the container and note, the pit neither drawn nor dug), Excavation (the pit dug, the others
// gone), All, and Shift+B back; the phase shown is remembered in this browser after a reload, with
// the list and ranges saved with the project byte for byte; Phase 1 deleted moves what was in it to
// Excavation and Undo brings it back; Print makes one sheet per phase, each titled with it; and a
// layout from before saves the same after a reload, with no phases in it.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5221;
const SHOTS = process.env.TEST_SCREENSHOTS;

let browser;
let context;
let vite;
let page;
let base;
let pdfLib;
const errors = [];

before( async () => {

	let chromium;
	try {

		( { chromium } = require( 'playwright' ) );

	} catch {

		throw new Error( 'Playwright is needed: npm i -D playwright && npx playwright install chromium' );

	}

	pdfLib = await import( 'pdf-lib' );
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
	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function ready( p = page ) {

	await p.waitForFunction( () => window.twin?.sidebar && window.twin.markups && window.twin.layers && window.twin.print && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( p );

}

async function settle( ms = 300 ) {

	await page.waitForTimeout( ms );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// Each thing placed: what it is, its phases and whether it's shown (not hidden by the Show panel: a
// pit's outlines are only drawn in build mode anyway).
const placed = () => page.evaluate( () => Object.fromEntries( window.twin.models.entries.filter( e => ! e.placing ).map( e => [ e.kind === 'markup' ? 'note' : e.kind ?? e.library, { phases: e.phases, visible: ! window.twin.models.isHidden( e ) } ] ) ) );
const phases = () => page.evaluate( () => window.twin.layers.phases.phases );
const view = () => page.evaluate( () => window.twin.layers.view );
// The ground in the pit's middle (m): 0 untouched, its floor (-2) dug.
const groundInPit = () => page.evaluate( () => {

	window.twin.terrain.flush();
	return Math.round( window.twin.terrain.surfaceAt( 6, - 14 ) * 100 ) / 100;

} );
// B (or Shift+B), with nothing focused that would take the key.
async function pressB( shift = false ) {

	await page.evaluate( () => document.activeElement?.blur() );
	await page.keyboard.press( shift ? 'Shift+KeyB' : 'KeyB' );
	await settle( 300 );

}

// A P panel dropdown set: an item's own folder (its name), or the N items folder (null).
async function choose( name, property, value ) {

	await page.evaluate( ( [ name, property, value ] ) => {

		const { gui } = window.twin.panel;
		const folder = name === null ? gui.folders.find( f => f.domElement.classList.contains( 'group-folder' ) ) : gui.folders.find( f => f._title === name );
		const controller = folder.controllers.find( c => c.property === property && ! c._hidden );
		controller.setValue( value );

	}, [ name, property, value ] );
	await settle( 200 );

}

// The page's content streams as text, inflated where they're compressed, and the words drawn.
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

test( '+ Phase twice: Phase 1 and Phase 2, renamed Excavation; listed, and B\'s dropdown has them', async () => {

	await page.evaluate( async () => {

		const { models, sidebar, layers, legend, markups, earthworks, terrain } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		const { loadLibrary, itemConfig } = await import( '/src/library.js' );
		const library = await loadLibrary();
		const pit = await models.load( { kind: 'excavation', params: { width: 10, length: 8, depth: 2, slope: 0, support: 'none' }, east: - 6, north: - 14, up: null, heading: 0 } );
		earthworks?.anims.delete( pit );
		terrain?.flush();
		await models.load( itemConfig( library.find( i => i.id === 'container-20' ), { east: 24, north: - 12, heading: 0 } ) );
		await markups.add( [ { type: 'note', colour: 'red', text: 'Gas main', points: [ { east: 0, north: 0, up: 0 } ] } ], 'add note' );
		sidebar.deselect();
		legend.hold( false );
		layers.setOpen( true );

	} );
	await settle( 300 );
	// No phases: no dropdown, and the panel as before.
	assert.equal( await page.evaluate( () => document.querySelector( '#layers .phase-view' ).hidden ), true );
	assert.equal( await page.evaluate( () => document.querySelector( '#layers .phases' ).children.length ), 0 );
	await page.click( '#layers .add-phase' );
	await page.click( '#layers .add-phase' );
	await settle( 200 );
	assert.deepEqual( await phases(), [ { id: 'p1', name: 'Phase 1' }, { id: 'p2', name: 'Phase 2' } ] );
	await page.dblclick( '#layers [data-phase="p2"] .name' );
	await page.fill( '#layers [data-phase="p2"] .rename', 'Excavation' );
	await page.keyboard.press( 'Enter' );
	await settle( 200 );
	assert.equal( ( await phases() )[ 1 ].name, 'Excavation' );
	assert.deepEqual( await page.evaluate( () => [ ...document.querySelectorAll( '#layers .phase-view option' ) ].map( o => o.textContent ) ), [ 'Phase…', 'Phase 1', 'Excavation' ] );
	// Nothing given phases yet: everything in both.
	assert.deepEqual( await page.evaluate( () => [ ...document.querySelectorAll( '#layers .phase .count' ) ].map( e => e.textContent ) ), [ '3', '3' ] );

} );

test( 'the pit put in Excavation from its P panel, each dropdown a step to undo', async () => {

	await page.evaluate( () => window.twin.sidebar.select( window.twin.models.entries.find( e => e.kind === 'excavation' ) ) );
	await settle( 300 );
	const name = await page.evaluate( () => window.twin.models.entries.find( e => e.kind === 'excavation' ).state.name );
	const options = await page.evaluate( name => {

		const folder = window.twin.panel.gui.folders.find( f => f._title === name );
		return [ 'from', 'to' ].map( key => [ ...folder.controllers.find( c => c.property === key ).domElement.querySelectorAll( 'option' ) ].map( o => o.textContent ) );

	}, name );
	assert.deepEqual( options, [ [ 'first', 'Phase 1', 'Excavation' ], [ 'last', 'Phase 1', 'Excavation' ] ] );
	await choose( name, 'from', 'p2' );
	assert.deepEqual( ( await placed() ).excavation.phases, { from: 'p2' } );
	await choose( name, 'to', 'p2' );
	assert.deepEqual( ( await placed() ).excavation.phases, { from: 'p2', to: 'p2' } );
	await page.keyboard.press( 'Control+z' );
	await settle( 200 );
	assert.deepEqual( ( await placed() ).excavation.phases, { from: 'p2' } );
	await page.keyboard.press( 'Control+Shift+z' );
	await settle( 200 );
	assert.deepEqual( ( await placed() ).excavation.phases, { from: 'p2', to: 'p2' } );
	assert.deepEqual( await page.evaluate( () => [ ...document.querySelectorAll( '#layers .phase .count' ) ].map( e => e.textContent ) ), [ '2', '3' ] );

} );

test( 'the container and the note put in Phase 1 from the N items folder, as one step', async () => {

	await page.evaluate( () => window.twin.sidebar.setSelection( window.twin.models.entries.filter( e => e.kind !== 'excavation' && ! e.placing ) ) );
	await settle( 300 );
	await choose( null, 'to', 'p1' );
	let all = await placed();
	assert.deepEqual( [ all[ 'container-20' ].phases, all.note.phases ], [ { to: 'p1' }, { to: 'p1' } ] );
	await page.keyboard.press( 'Control+z' );
	await settle( 200 );
	all = await placed();
	assert.deepEqual( [ all[ 'container-20' ].phases, all.note.phases ], [ null, null ] );
	await page.keyboard.press( 'Control+Shift+z' );
	await settle( 200 );
	all = await placed();
	assert.deepEqual( [ all[ 'container-20' ].phases, all.note.phases ], [ { to: 'p1' }, { to: 'p1' } ] );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	await page.keyboard.press( 'Escape' );

} );

test( 'B steps Before, Phase 1, Excavation, All; the pit is dug only in Excavation; Shift+B back', async () => {

	await page.evaluate( () => {

		window.twin.planView.exit();
		window.twin.planView.enter( { east: 10, north: - 6, halfHeight: 30 } );

	} );
	assert.equal( await view(), 'after' );
	assert.equal( await groundInPit(), - 2 );
	const visible = async () => Object.fromEntries( Object.entries( await placed() ).map( ( [ k, v ] ) => [ k, v.visible ] ) );
	await pressB();
	assert.equal( await view(), 'before' );
	assert.deepEqual( await visible(), { excavation: false, 'container-20': false, note: false } );
	assert.equal( await groundInPit(), 0 );
	await pressB();
	assert.equal( await view(), 'p1' );
	assert.deepEqual( await visible(), { excavation: false, 'container-20': true, note: true } );
	// The pit isn't in Phase 1: not dug either.
	assert.equal( await groundInPit(), 0 );
	assert.equal( await page.evaluate( () => document.querySelector( '#layers .phase-view' ).value ), 'p1' );
	assert.equal( await page.evaluate( () => document.querySelector( '#layers [data-phase="p1"] .current' ).getAttribute( 'aria-checked' ) ), 'true' );
	await shot( 'phases-phase-1' );
	await pressB();
	assert.equal( await view(), 'p2' );
	assert.deepEqual( await visible(), { excavation: true, 'container-20': false, note: false } );
	assert.equal( await groundInPit(), - 2 );
	await shot( 'phases-excavation' );
	await pressB();
	assert.equal( await view(), 'after' );
	assert.deepEqual( await visible(), { excavation: true, 'container-20': true, note: true } );
	await pressB( true );
	assert.equal( await view(), 'p2' );
	// The badge on the folded panel's button says which.
	assert.equal( await page.evaluate( () => document.querySelector( '#layers .layers-open .badge' ).textContent ), 'Excavation' );
	// B's dropdown picks one too.
	await page.selectOption( '#layers .phase-view', 'p1' );
	await settle( 200 );
	assert.equal( await view(), 'p1' );
	// And the row's dot: Excavation, then again for all.
	await page.click( '#layers [data-phase="p2"] .current' );
	await settle( 200 );
	assert.equal( await view(), 'p2' );

} );

test( 'saved with the project; the phase shown is this browser\'s, back after a reload', async () => {

	await settle( 600 );
	const data = await page.evaluate( () => window.twin.layout.getData() );
	assert.deepEqual( data.extras.phases, [ { id: 'p1', name: 'Phase 1' }, { id: 'p2', name: 'Excavation' } ] );
	assert.deepEqual( data.items.map( i => i.phases ), [ { from: 'p2', to: 'p2' }, { to: 'p1' }, { to: 'p1' } ] );
	const saved = JSON.stringify( data );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing ).length === n, data.items.length, { timeout: 30000 } );
	await settle( 1000 );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );
	assert.equal( await view(), 'p2' );
	const all = await placed();
	assert.deepEqual( [ all.excavation.visible, all[ 'container-20' ].visible ], [ true, false ] );
	await page.evaluate( () => window.twin.layers.setOpen( true ) );

} );

test( 'Phase 1 deleted: what was in it goes to Excavation; Undo brings it back', async () => {

	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );
	await settle( 300 );
	await page.click( '#layers [data-phase="p1"] .delete' );
	await settle( 300 );
	assert.deepEqual( await phases(), [ { id: 'p2', name: 'Excavation' } ] );
	let all = await placed();
	assert.deepEqual( [ all.excavation.phases, all[ 'container-20' ].phases, all.note.phases ], [ { from: 'p2', to: 'p2' }, { to: 'p2' }, { to: 'p2' } ] );
	// Now in the phase shown: drawn.
	assert.equal( all[ 'container-20' ].visible, true );
	await page.keyboard.press( 'Control+z' );
	await settle( 300 );
	assert.deepEqual( await phases(), [ { id: 'p1', name: 'Phase 1' }, { id: 'p2', name: 'Excavation' } ] );
	all = await placed();
	assert.deepEqual( [ all[ 'container-20' ].phases, all.note.phases ], [ { to: 'p1' }, { to: 'p1' } ] );
	assert.equal( all[ 'container-20' ].visible, false );
	// Reordered: Excavation first.
	await page.click( '#layers [data-phase="p2"] .up' );
	await settle( 200 );
	assert.deepEqual( ( await phases() ).map( p => p.id ), [ 'p2', 'p1' ] );
	await page.click( '#layers [data-phase="p2"] .down' );
	await settle( 200 );
	assert.deepEqual( ( await phases() ).map( p => p.id ), [ 'p1', 'p2' ] );

} );

test( 'Print: one sheet per phase, each titled with it, and back to the phase shown', async () => {

	await page.evaluate( () => window.twin.print.open() );
	await settle( 600 );
	assert.equal( await page.evaluate( () => document.querySelector( '.print-card .by-phase' ).hidden ), false );
	await page.check( '.print-card .by-phase input' );
	await settle( 300 );
	assert.equal( ( await page.evaluate( () => window.twin.print.sheet ) ).byPhase, true );
	const [ download ] = await Promise.all( [ page.waitForEvent( 'download', { timeout: 180000 } ), page.click( '.print-card .export' ) ] );
	const bytes = readFileSync( await download.path() );
	const doc = await pdfLib.PDFDocument.load( bytes );
	assert.equal( doc.getPageCount(), 2 );
	const words = doc.getPages().map( p => wordsIn( contentOf( p ) ) );
	assert.ok( words[ 0 ].includes( 'Site plan - Phase 1' ), words[ 0 ].join( ' | ' ) );
	assert.ok( words[ 1 ].includes( 'Site plan - Excavation' ), words[ 1 ].join( ' | ' ) );
	assert.ok( words[ 1 ].includes( '2 OF 2' ), words[ 1 ].join( ' | ' ) );
	// The pit's outline is on the Excavation sheet, not on Phase 1's: its name in its middle.
	const pitName = await page.evaluate( () => window.twin.models.entries.find( e => e.kind === 'excavation' ).state.name );
	assert.ok( ! words[ 0 ].includes( pitName ) && words[ 1 ].includes( pitName ), `${ pitName }: ${ words.map( w => w.join( ' | ' ) ).join( ' // ' ) }` );
	assert.equal( await view(), 'p2' );
	const data = await page.evaluate( () => window.twin.layout.getData() );
	assert.equal( data.extras.sheets[ 0 ].byPhase, true );
	await page.evaluate( () => window.twin.print.close() );

} );

test( 'a layout from before saves the same after a reload, with no phases in it', async () => {

	const old = [
		{ name: 'Excavation', kind: 'excavation', params: { width: 16, length: 14, depth: 3, slope: 0, support: 'none' }, east: 0, north: 0, up: null, heading: 0, scale: 1 },
		{ name: 'Dimension', kind: 'markup', params: { type: 'dimension', points: [ [ - 10, 0, 0 ], [ 10, 0, 0 ] ], colour: 'white', text: '', offset: 9.5, vertical: false }, east: 0, north: 20, up: 0, heading: 0, scale: 1 },
		{ name: 'Laydown A', kind: 'laydown', params: { label: 'Laydown A', colour: '#ffd60a', width: 20, length: 15, note: '' }, east: 30, north: 0, up: null, heading: 0, scale: 1 },
	];
	assert.equal( await page.evaluate( items => window.twin.layout.replace( items ), old ), 0 );
	await page.waitForFunction( () => window.twin.layout.getData().items?.length === 3, null, { timeout: 30000 } );
	await settle( 1000 );
	const saved = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	assert.ok( ! saved.includes( 'phases' ) && ! saved.includes( 'byPhase' ), saved );
	// No phases: B is Before and After, as it was, and everything's drawn.
	assert.equal( await view(), 'after' );
	assert.ok( Object.values( await placed() ).every( e => e.visible ) );
	await pressB();
	assert.equal( await view(), 'before' );
	await pressB();
	assert.equal( await view(), 'after' );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'laydown' ), null, { timeout: 30000 } );
	await settle( 1000 );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );
	assert.deepEqual( errors, [] );

} );
