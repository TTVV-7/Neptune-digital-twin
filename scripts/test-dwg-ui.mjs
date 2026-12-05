// npm run test:dwg-ui: a DWG imported in the editor (src/cad-underlays.js) in a real browser, converted
// to DXF by World Drive's Worker (worker/drive/dwg.js, under wrangler dev) through a stand-in for
// Autodesk Platform Services (scripts/fake-aps.mjs). The editor runs on the Vite dev server; its
// POST api/dwg-to-dxf is passed on to the Worker's /build/app/api/dwg-to-dxf, signed in, as the
// built page on worlddrive.app asks it. A small made-up .dwg (AC1032...) dropped on the library's
// Import shows "Converting... with Autodesk", then the card opens on the DXF it became (its units and
// layers), and Import draws it as any DXF; Replace drawing takes a .dwg too. And the errors read
// plainly: not set up (the convert-it message, and that DWG import is coming), too big, not a DWG,
// and a conversion that failed. Every other request off this machine is blocked.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks Vite's port, TEST_DWG_UI_PORT the Worker's.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { CLIENT_ID, dropProjectModels, makeKey, makeToken, serveKeys, startVite, startWorker } from './worker-harness.mjs';
import { FAKE_CLIENT_ID, FAKE_CLIENT_SECRET, startFakeAps } from './fake-aps.mjs';

const require = createRequire( import.meta.url );
const VITE_PORT = Number( process.env.TEST_VITE_PORT ) || 7405;
const WORKER_PORT = Number( process.env.TEST_DWG_UI_PORT ) || 7406;
const DXF = readFileSync( join( import.meta.dirname, 'fixtures', 'r2000-site-mm.dxf' ) );
const DWG = Buffer.concat( [ Buffer.from( 'AC1032' ), Buffer.alloc( 16 ), Buffer.from( 'a small made-up drawing' ) ] );

let aps;
let keys;
let server;
let vite;
let browser;
let page;
let cookie;
// What the Worker is asked, as passed on: { status }.
const passed = [];
const errors = [];

before( async () => {

	let chromium;
	try {

		( { chromium } = require( 'playwright' ) );

	} catch {

		throw new Error( 'Playwright is needed: npm i -D playwright && npx playwright install chromium' );

	}

	aps = await startFakeAps( { dxf: DXF } );
	const googleKey = await makeKey( 'dwg-ui-key' );
	keys = await serveKeys( [ googleKey.jwk ] );
	server = await startWorker( { port: WORKER_PORT, config: 'wrangler.drive.jsonc', without: [ 'DWG_CONVERTS' ], vars: {
		GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_JWKS_URL: keys.url, APS_CLIENT_ID: FAKE_CLIENT_ID, APS_CLIENT_SECRET: FAKE_CLIENT_SECRET, APS_BASE: aps.base, APS_DA_POLL_MS: '200',
	} } );
	const signed = await fetch( `${ server.base }/build/api/session`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: server.base }, body: JSON.stringify( { credential: await makeToken( googleKey, { sub: 'dwg-ui', email: 'ula@example.com' } ) } ) } );
	cookie = `__Host-wd_session=${ /^__Host-wd_session=([\w-]{43});/.exec( signed.headers.get( 'Set-Cookie' ) ?? '' )[ 1 ] }`;
	vite = await startVite( VITE_PORT );

	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const context = await browser.newContext( { viewport: { width: 1440, height: 900 } } );
	await context.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( vite.base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	// The editor's api/dwg-to-dxf, passed on to the Worker as the built page's (same origin there).
	await context.route( /\/api\/dwg-to-dxf(\?|$)/, async route => {

		const request = route.request();
		const url = new URL( request.url() );
		const res = await fetch( `${ server.base }/build/app/api/dwg-to-dxf${ url.search }`, {
			method: request.method(), body: request.postDataBuffer() ?? undefined,
			headers: { 'Content-Type': request.headers()[ 'content-type' ] ?? '', Origin: server.base, Cookie: cookie },
		} );
		passed.push( { status: res.status } );
		await route.fulfill( { status: res.status, headers: { 'Content-Type': res.headers.get( 'content-type' ) ?? 'application/octet-stream' }, body: Buffer.from( await res.arrayBuffer() ) } );

	} );
	page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.goto( `${ vite.base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.cadUnderlays && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( page );
	await page.evaluate( () => {

		window.twin.layout.clear();
		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

} );

after( async () => {

	await browser?.close();
	vite?.stop();
	server?.stop();
	keys?.close();
	await aps?.close();

} );

const banner = () => page.evaluate( () => {

	const b = document.getElementById( 'banner' );
	return b.hidden ? '' : b.textContent;

} );

test( 'a .dwg dropped on Import is converted by Autodesk, opens in the card as its DXF, and imports', async () => {

	await page.setInputFiles( '#library input[type=file]', { name: 'site-plan.dwg', mimeType: 'application/octet-stream', buffer: DWG } );
	await page.waitForFunction( () => /Converting site-plan\.dwg with Autodesk… \(this can take up to a minute\)/.test( document.getElementById( 'banner' ).textContent ) );
	await page.waitForSelector( '.cad-import-card:not([hidden])', { timeout: 30000 } );
	const card = await page.evaluate( () => ( {
		file: document.querySelector( '.cad-import-card .file' ).textContent,
		units: document.querySelector( '.cad-import-card .units' ).value,
		layers: [ ...document.querySelectorAll( '.cad-import-card .layer .name' ) ].map( n => n.textContent ),
	} ) );
	assert.match( card.file, /site-plan\.dwg · DXF 2000/ );
	assert.equal( card.units, 'mm' );
	assert.deepEqual( card.layers, [ 'C-PIT', 'C-TRENCH', 'A-ANNO', 'A-DIMS', 'A-HATCH', 'S-COLS' ] );
	assert.deepEqual( passed.map( p => p.status ), [ 200 ] );
	assert.equal( aps.state.workitems, 1 );
	await page.check( '.cad-import-card input[name="cad-where"][value="origin"]' );
	await page.click( '.cad-import-card .go' );
	await page.waitForTimeout( 500 );
	const u = await page.evaluate( () => {

		const entry = window.twin.cadUnderlays.underlays()[ 0 ];
		return entry && { name: entry.state.name, file: entry.params.file, units: entry.params.units, layers: entry.params.layers.map( l => l.name ), drawn: entry.pivot.children[ 0 ].userData.underlay.layers.find( l => l.name === 'C-PIT' ).lines.geometry.getAttribute( 'position' ).count };

	} );
	assert.equal( u.name, 'site-plan' );
	assert.equal( u.file, 'site-plan.dwg' );
	assert.equal( u.units, 'mm' );
	assert.deepEqual( u.layers, [ 'C-PIT', 'C-TRENCH', 'A-ANNO', 'A-DIMS', 'A-HATCH', 'S-COLS' ] );
	assert.ok( u.drawn > 40, 'its pit is drawn' );
	// What's saved is the underlay made from the DXF, never the DWG.
	const saved = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	assert.ok( ! saved.includes( 'AC1032' ) );
	assert.deepEqual( errors, [] );

} );

test( 'Replace drawing takes a .dwg too (the same file again: from the cache, no new WorkItem)', async () => {

	await page.evaluate( () => window.twin.cadUnderlays.openFile( new File( [ new Uint8Array( [ 65, 67, 49, 48, 51, 50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...new TextEncoder().encode( 'a small made-up drawing' ) ] ) ], 'site-plan-b.dwg' ), { replace: window.twin.cadUnderlays.underlays()[ 0 ] } ) );
	await page.waitForSelector( '.cad-import-card:not([hidden])' );
	assert.equal( await page.textContent( '.cad-import-card .title' ), 'Replace drawing' );
	await page.click( '.cad-import-card .go' );
	await page.waitForTimeout( 400 );
	assert.equal( await page.evaluate( () => window.twin.cadUnderlays.underlays()[ 0 ].params.file ), 'site-plan-b.dwg' );
	assert.equal( aps.state.workitems, 1 );
	assert.deepEqual( errors, [] );

} );

test( 'errors read plainly: a conversion that failed, not a DWG, too big, not set up', async () => {

	aps.state.mode = 'fail';
	await page.setInputFiles( '#library input[type=file]', { name: 'broken.dwg', mimeType: 'application/octet-stream', buffer: Buffer.concat( [ DWG, Buffer.from( 'broken' ) ] ) } );
	await page.waitForFunction( () => /broken\.dwg wasn't converted: Autodesk couldn't convert it/.test( document.getElementById( 'banner' ).textContent ), null, { timeout: 30000 } );
	assert.match( await banner(), /Save it as DXF in AutoCAD/ );
	aps.state.mode = 'ok';

	// Not a DWG, though it's called one: refused here, before it's sent.
	const sent = passed.length;
	await page.setInputFiles( '#library input[type=file]', { name: 'notes.dwg', mimeType: 'application/octet-stream', buffer: Buffer.from( 'just some text' ) } );
	await page.waitForFunction( () => /notes\.dwg isn't a DWG/.test( document.getElementById( 'banner' ).textContent ) );
	assert.match( await banner(), /ODA File Converter/ );
	assert.equal( passed.length, sent );

	// Too big: over 50 MB, refused before it's sent.
	await page.evaluate( () => {

		const big = new Uint8Array( 50 * 1024 * 1024 + 10 );
		big.set( [ 65, 67, 49, 48, 51, 50 ] );
		window.twin.cadUnderlays.openFile( new File( [ big ], 'huge.dwg' ) );

	} );
	await page.waitForFunction( () => /huge\.dwg is 50 MB, more than the 50 MB a DWG can be here/.test( document.getElementById( 'banner' ).textContent ) );
	assert.equal( passed.length, sent );

	// Not set up (the Worker without Autodesk's keys answers 503): today's convert-it message, and that it's coming.
	await page.route( /\/api\/dwg-to-dxf(\?|$)/, route => route.fulfill( { status: 503, contentType: 'application/json', body: JSON.stringify( { error: 'DWG import isn\'t set up yet', reason: 'off' } ) } ) );
	await page.setInputFiles( '#library input[type=file]', { name: 'site.dwg', mimeType: 'application/octet-stream', buffer: DWG } );
	await page.waitForFunction( () => /DWG import is coming/.test( document.getElementById( 'banner' ).textContent ) );
	assert.match( await banner(), /site\.dwg is a DWG, AutoCAD's own format\. DWG import is coming; until then: In AutoCAD use Save As .*ODA File Converter/ );
	// Too big, as the server says it.
	await page.unroute( /\/api\/dwg-to-dxf(\?|$)/ );
	await page.route( /\/api\/dwg-to-dxf(\?|$)/, route => route.fulfill( { status: 413, contentType: 'application/json', body: JSON.stringify( { error: 'It\'s more than 50 MB, the most a DWG can be here', reason: 'too-big' } ) } ) );
	await page.setInputFiles( '#library input[type=file]', { name: 'site2.dwg', mimeType: 'application/octet-stream', buffer: DWG } );
	await page.waitForFunction( () => /site2\.dwg is too big to convert/.test( document.getElementById( 'banner' ).textContent ) );
	await page.unroute( /\/api\/dwg-to-dxf(\?|$)/ );
	assert.equal( await page.evaluate( () => document.querySelector( '.cad-import-card' ).hidden ), true );
	assert.deepEqual( errors, [] );

} );
