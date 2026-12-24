// npm run test:library-search-ui: the library's search narrows the Tools cards as it does the rest
// (src/library-nav.js, src/tool-keywords.js), in a real browser against the Vite dev server with no
// Google tiles:
// - A tool found by its name, by what else it's called, and by more than one word; the others go,
//   and so does the Tools heading when none match. Its hint ("Click its path...") isn't searched.
// - With a section link: Tools narrows to the tools, another section leaves them out.
// - Nothing matching says so. Clearing the search brings every card back.
// - A tool found that way still draws, and one added while a search is on is filtered too.
// - Every tool has its other names.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev
// server that's already running (started without a Maps key); TEST_SCREENSHOTS=<folder> saves
// pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5269;
const SHOTS = process.env.TEST_SCREENSHOTS;

let browser;
let vite;
let page;
const errors = [];

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	let base = process.env.TEST_BASE;
	if ( ! base ) {

		vite = await startVite( PORT );
		base = vite.base;

	}

	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const context = await browser.newContext( { viewport: { width: 1280, height: 800 }, deviceScaleFactor: SHOTS ? 2 : 1 } );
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
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.solids && window.twin.markups && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 90000 } );
	await page.evaluate( () => window.twin.solids.ready );
	await page.evaluate( () => window.twin.sidebar.isOpen() || document.getElementById( 'library-toggle' ).click() );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

const SEARCH = '#library input[type=search]';

// What the library shows for a search: tools and items by name, and the headings.
async function find( query ) {

	await page.fill( SEARCH, query );
	return page.evaluate( () => {

		const seen = [ ...document.querySelectorAll( '#library .items .card' ) ].filter( card => card.offsetParent !== null );
		const names = cards => cards.map( card => card.querySelector( '.name' ).textContent );
		return {
			tools: names( seen.filter( card => card.classList.contains( 'tool' ) ) ),
			items: names( seen.filter( card => ! card.classList.contains( 'tool' ) ) ),
			headings: [ ...document.querySelectorAll( '#library .items h3' ) ].filter( h => h.offsetParent !== null ).map( h => h.textContent ),
			none: [ ...document.querySelectorAll( '#library .items .no-match' ) ].filter( p => p.offsetParent !== null ).map( p => p.textContent )[ 0 ] ?? null,
		};

	} );

}

const section = name => page.evaluate( name => document.querySelector( `#library .sections button[data-section="${ name }"]` ).click(), name );
const shot = async name => SHOTS && page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

test( 'a tool is found by its name, and the rest go', async () => {

	const all = await find( '' );
	assert.ok( all.tools.length >= 20, `${ all.tools.length } tools` );
	assert.equal( all.headings[ 0 ], 'Tools' );
	assert.deepEqual( ( await find( 'stockpile' ) ).tools, [ 'Stockpile' ] );
	assert.deepEqual( ( await find( 'anchor rod' ) ).tools, [ 'Anchor rods' ] );
	const manhole = await find( '  MANhole ' );
	assert.deepEqual( manhole.tools, [ 'Manhole' ] );
	assert.equal( manhole.headings[ 0 ], 'Tools' );
	assert.ok( manhole.items.length, 'and the library\'s own manhole things with it' );
	await shot( 'library-search-manhole' );

} );

test( 'by what else it\'s called', async () => {

	for ( const [ query, tool ] of [
		[ 'rebar dowel', 'Anchor rods' ], [ 'gravel', 'Flatten area' ], [ 'dig', 'Excavation' ], [ 'backfill', 'Fill in' ],
		[ 'pad', 'Footing' ], [ 'pour', 'Extruded pour' ], [ 'dimlinear', 'Dimension' ], [ 'pline', 'Polyline' ], [ 'elevation', 'Height' ],
		[ 'comment', 'Note' ], [ 'distance', 'Measure' ], [ 'spoil', 'Stockpile' ], [ 'sewer', 'Trench' ],
	] ) {

		const { tools } = await find( query );
		assert.ok( tools.includes( tool ), `"${ query }" finds ${ tool }: ${ tools.join( ', ' ) }` );
		assert.ok( tools.length <= 8, `"${ query }" narrows them: ${ tools.join( ', ' ) }` );

	}

	// A hint's "double-click to end" isn't what a tool is called.
	assert.deepEqual( ( await find( 'double' ) ).tools, [] );

} );

test( 'no tool matching: no Tools heading; nothing at all: it says so', async () => {

	const forklift = await find( 'forklift' );
	assert.deepEqual( forklift.tools, [] );
	assert.ok( ! forklift.headings.includes( 'Tools' ), forklift.headings.join( ', ' ) );
	assert.ok( forklift.items.length );
	assert.equal( forklift.none, null );

	const nothing = await find( 'zzqx' );
	assert.deepEqual( [ nothing.tools, nothing.items, nothing.headings ], [ [], [], [] ] );
	assert.equal( nothing.none, 'Nothing matches “zzqx”.' );

} );

test( 'with a section showing', async () => {

	await find( '' );
	await section( 'Tools' );
	const trench = await find( 'trench' );
	assert.ok( trench.tools.includes( 'Trench' ) );
	assert.deepEqual( trench.items, [] );
	assert.deepEqual( trench.headings, [ 'Tools' ] );
	await section( 'Vehicles' );
	assert.deepEqual( ( await find( 'trench' ) ).tools, [] );
	assert.equal( ( await find( 'zzqx' ) ).none, 'Nothing in Vehicles matches “zzqx”.' );
	await section( '' );

} );

test( 'cleared, every card is back', async () => {

	await find( 'zzqx' );
	const all = await find( '' );
	const total = await page.evaluate( () => document.querySelectorAll( '#library .items .card' ).length );
	assert.equal( all.tools.length + all.items.length, total );
	assert.equal( all.none, null );

} );

test( 'a tool found by searching starts, and one added during a search is filtered', async () => {

	await find( 'column' );
	await page.click( '#library .card.tool:visible' );
	assert.ok( await page.evaluate( () => document.querySelector( '#library .card.tool.active .name' )?.textContent === 'Column' ) );
	await page.keyboard.press( 'Escape' );
	await page.evaluate( () => {

		window.added = window.twin.sidebar.addTool( { name: 'Test tool', icon: '<svg xmlns="http://www.w3.org/2000/svg"/>', mode: 'custom' } );

	} );
	assert.equal( await page.evaluate( () => window.added.card.hidden ), true );
	assert.deepEqual( ( await find( 'test tool' ) ).tools, [ 'Test tool' ] );
	await page.evaluate( () => {

		window.added.card.remove();

	} );
	await find( '' );

} );

test( 'every tool has its other names, and nothing went wrong on the page', async () => {

	const missing = await page.evaluate( async () => {

		const { TOOL_KEYWORDS } = await import( '/src/tool-keywords.js' );
		return [ ...document.querySelectorAll( '#library .card.tool .name' ) ].map( n => n.textContent ).filter( name => ! TOOL_KEYWORDS[ name ] );

	} );
	assert.deepEqual( missing, [] );
	assert.deepEqual( errors, [] );

} );
