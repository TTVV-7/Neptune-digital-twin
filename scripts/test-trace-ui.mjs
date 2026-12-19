// npm run test:trace-ui: Trace into CAD lines (src/trace-tool.js) in a real browser against the Vite
// dev server with no Google tiles. A scanned drawing (a rectangle, a circle, an arc, a dashed line
// and some lettering, drawn in the page as a scanner would see it) imported as an image underlay
// 160 m wide; its P panel's Trace into CAD lines… opens the card; traced from the picture as kept,
// in a worker: a CAD underlay of its lines laid exactly over it (its middle, turn and level), on
// its own layers, the lettering's off; Measure snaps to the traced rectangle's corners and reads its
// width; the object snaps find the traced circle's centre; Export DXF takes the traced lines (on
// TRACED- layers, the arc as an ARC); one undo takes the trace away. Then traced again sharper from
// the scanned PDF it came from (the same sheet at twice the pixels, picked again), and a picture of
// another shape refused.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { PDFDocument } from 'pdf-lib';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5247;
const SHOTS = process.env.TEST_SCREENSHOTS;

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
	context = await browser.newContext( { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } );
	await context.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	page = await context.newPage();
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.imageUnderlays && window.twin.trace && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( page );
	await page.evaluate( () => window.twin.layout.clear() );
	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

const settle = ( ms = 300 ) => page.waitForTimeout( ms );

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

async function planView( east, north, halfHeight ) {

	await page.evaluate( ( [ east, north, halfHeight ] ) => {

		window.twin.planView.exit();
		window.twin.planView.enter( { east, north, halfHeight } );

	}, [ east, north, halfHeight ] );
	await settle( 500 );

}

async function screen( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

async function hover( east, north, dx = 4, dy = - 3 ) {

	const { x, y } = await screen( east, north );
	await page.mouse.move( x + dx - 5, y + dy - 5 );
	await page.mouse.move( x + dx, y + dy, { steps: 2 } );
	await settle( 120 );

}

async function clickNear( east, north, dx, dy ) {

	await hover( east, north, dx, dy );
	await page.mouse.down();
	await page.mouse.up();
	await settle( 150 );

}

// The drawing, `k` px to a unit of a 1600 x 1000 sheet, as a PNG's bytes: black ink 3k px wide on
// off-white paper, a little grey noise, a rectangle from (200, 200) to (1400, 800), a circle of 150
// at (800, 500), a quarter arc of 250 about (1400, 800) from north to west, a dashed line along y
// 900, some lettering, and specks.
async function drawing( k = 1, width = 1600, height = 1000 ) {

	const b64 = await page.evaluate( ( [ k, width, height ] ) => {

		const c = Object.assign( document.createElement( 'canvas' ), { width: width * k, height: height * k } );
		const x = c.getContext( '2d' );
		x.fillStyle = '#f4f2ee';
		x.fillRect( 0, 0, c.width, c.height );
		x.scale( k, k );
		x.strokeStyle = '#111111';
		x.lineWidth = 3;
		x.lineCap = 'round';
		x.strokeRect( 200, 200, 1200, 600 );
		x.beginPath();
		x.arc( 800, 500, 150, 0, Math.PI * 2 );
		x.stroke();
		x.beginPath();
		x.arc( 1400, 800, 250, Math.PI, 1.5 * Math.PI );
		x.stroke();
		x.setLineDash( [ 18, 8 ] );
		x.beginPath();
		x.moveTo( 200, 900 );
		x.lineTo( 1400, 900 );
		x.stroke();
		x.setLineDash( [] );
		x.fillStyle = '#111111';
		x.font = '12px sans-serif';
		x.fillText( 'SITE PLAN 1:1000', 220, 180 );
		let seed = 7;
		const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
		for ( let i = 0; i < 300; i ++ ) x.fillRect( random() * width, random() * height, 1.2, 1.2 );
		return c.toDataURL( 'image/png' ).split( ',' )[ 1 ];

	}, [ k, width, height ] );
	return Buffer.from( b64, 'base64' );

}

const traced = () => page.evaluate( () => {

	const entry = window.twin.models.entries.find( e => e.kind === 'cad-underlay' );
	if ( ! entry ) return null;
	return { name: entry.state.name, east: entry.state.east, north: entry.state.north, heading: entry.state.heading, up: entry.state.up, snap: entry.state.snap, traced: entry.params.traced, units: entry.params.units, layers: entry.params.layers.map( l => ( { name: l.name, off: !! l.off, n: l.n } ) ) };

} );

test( 'its P panel\'s Trace into CAD lines… opens the card', async () => {

	await planView( 0, 0, 70 );
	await page.setInputFiles( '#library input[type=file]', { name: 'site plan.png', mimeType: 'image/png', buffer: await drawing() } );
	await page.waitForFunction( () => window.twin.imageUnderlays.pending && ! window.twin.imageUnderlays.pending.fitting, null, { timeout: 60000 } );
	await page.fill( '.image-import-card .width', '160' );
	await page.click( '.image-import-card .go' );
	await page.waitForFunction( () => window.twin.imageUnderlays.images().length === 1 );
	await settle( 300 );
	const image = await page.evaluate( () => {

		const e = window.twin.imageUnderlays.images()[ 0 ];
		return { east: e.state.east, north: e.state.north, px: e.params.px, width: e.params.width };

	} );
	assert.deepEqual( [ image.east, image.north, image.width ], [ 0, 0, 160 ] );
	// Selected: its P panel has the action.
	const button = page.locator( '.lil-gui button, .lil-gui .controller.function' ).filter( { hasText: 'Trace into CAD lines' } ).first();
	await button.click();
	await page.waitForSelector( '.trace-card:not([hidden])' );
	const card = await page.evaluate( () => {

		const c = document.querySelector( '.trace-card' );
		return { title: c.querySelector( '.title' ).textContent, source: c.querySelector( 'input[name="trace-source"]:checked' ).value, kept: c.querySelector( '.trace-source label' ).textContent, text: c.querySelector( '.trace-text' ).checked, square: c.querySelector( '.trace-square' ).checked };

	} );
	assert.equal( card.title, 'Trace into CAD lines' );
	assert.equal( card.source, 'kept' );
	assert.match( card.kept, /The picture as kept \(1,600 × 1,000 px\)/ );
	assert.equal( card.square, true );
	assert.equal( card.text, false, 'lettering left out to start with' );
	await page.check( '.trace-card .trace-text' );
	await shot( 'trace-card' );

} );

test( 'traced from the picture as kept: a CAD underlay of its lines over it, on its own layers', async () => {

	await page.click( '.trace-card .go' );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'cad-underlay' ), null, { timeout: 60000 } );
	await settle( 300 );
	assert.equal( await page.locator( '.trace-card' ).isHidden(), true );
	const t = await traced();
	assert.equal( t.name, 'site plan lines' );
	assert.equal( t.traced, true );
	assert.equal( t.units, 'm' );
	assert.deepEqual( [ t.east, t.north, t.heading ], [ 0, 0, 0 ] );
	assert.equal( t.snap, true, 'draped as the picture is' );
	const layers = Object.fromEntries( t.layers.map( l => [ l.name, l ] ) );
	assert.ok( layers[ 'Traced lines' ] && ! layers[ 'Traced lines' ].off );
	assert.ok( layers[ 'Traced arcs and circles' ] );
	assert.equal( layers[ 'Traced lettering' ]?.off, true, 'lettering kept, off' );
	// The rectangle's four sides and the dashed line (as one), and a few more at most.
	assert.ok( layers[ 'Traced lines' ].n[ 0 ] >= 5 && layers[ 'Traced lines' ].n[ 0 ] <= 8, `lines ${ layers[ 'Traced lines' ].n }` );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected()?.kind ), 'cad-underlay' );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	await settle( 300 );
	await shot( 'traced' );
	assert.deepEqual( errors, [] );

} );

test( 'Measure snaps to the traced rectangle\'s corners: its width', async () => {

	// The rectangle (120 x 60 m) between the library and the panels on the right.
	await planView( 34, 0, 120 );
	await page.mouse.move( 600, 400 );
	await page.keyboard.press( 'KeyM' );
	await settle( 150 );
	// The rectangle's top corners: (200, 200) and (1400, 200) px, 0.1 m a pixel from the middle.
	await clickNear( - 60, 30, 4, - 3 );
	await clickNear( 60, 30, - 4, - 3 );
	const m = await page.evaluate( () => ( { reading: window.twin.measure.reading, done: window.twin.measure.done, tool: window.twin.sidebar.getTool()?.name, points: window.twin.measure.points } ) );
	assert.equal( m.done, true, JSON.stringify( m ) );
	assert.ok( Math.abs( m.reading.plan - 120 ) < 0.2, `plan ${ m.reading.plan }` );
	assert.ok( Math.abs( m.reading.bearing - 90 ) < 0.05, `bearing ${ m.reading.bearing }` );
	await shot( 'measure-traced' );
	await page.keyboard.press( 'Escape' );
	await page.keyboard.press( 'Escape' );
	await settle( 150 );

} );

test( 'the object snaps find the traced circle\'s centre', async () => {

	await page.evaluate( () => window.twin.markups.tools.dimension.card.click() );
	await settle( 150 );
	await hover( 0, 0, 3, 3 );
	const centre = await page.evaluate( () => window.twin.snaps.marked );
	assert.equal( centre?.kind, 'centre' );
	assert.match( centre.of, /^site plan lines · Traced arcs and circles$/ );
	assert.ok( Math.abs( centre.east ) < 0.15 && Math.abs( centre.north ) < 0.15, JSON.stringify( centre ) );
	await page.keyboard.press( 'Escape' );
	await page.keyboard.press( 'Escape' );
	await settle( 150 );

} );

test( 'Export DXF takes the traced lines on TRACED- layers, the arc as an ARC', async () => {

	const out = await page.evaluate( () => window.twin.planExport.exportNow() );
	assert.match( out.text, /\nTRACED-LINES\r?\n/ );
	assert.match( out.text, /\nTRACED-ARCS_AND_CIRCLES\r?\n/ );
	assert.match( out.text, /\nARC\r?\n/ );
	assert.match( out.text, /\nCIRCLE\r?\n/ );
	assert.doesNotMatch( out.text, /TRACED-LETTERING/, 'a layer that\'s off isn\'t exported' );
	assert.ok( out.counts.arcs >= 1 && out.counts.circles >= 1, JSON.stringify( out.counts ) );

} );

test( 'one undo takes the trace away', async () => {

	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 300 );
	assert.equal( await traced(), null );
	assert.equal( await page.evaluate( () => window.twin.imageUnderlays.images().length ), 1 );

} );

test( 'traced sharper from the scanned PDF it came from; a picture of another shape refused', async () => {

	// The same sheet at twice the pixels, as a scanned PDF's page (a picture filling it).
	const sharp = await drawing( 2 );
	const pdf = await PDFDocument.create();
	const png = await pdf.embedPng( sharp );
	const sheet = pdf.addPage( [ 1600 * 0.72, 1000 * 0.72 ] );
	sheet.drawImage( png, { x: 0, y: 0, width: 1600 * 0.72, height: 1000 * 0.72 } );
	const bytes = [ ...await pdf.save() ];
	await page.evaluate( () => window.twin.trace.open( window.twin.imageUnderlays.images()[ 0 ] ) );
	await page.evaluate( bytes => window.twin.trace.pick( 'site plan.pdf', new Uint8Array( bytes ) ), bytes );
	const card = await page.evaluate( () => ( { source: document.querySelector( '.trace-card input[name="trace-source"]:checked' ).value, sharp: document.querySelector( '.trace-source label:nth-of-type(2)' ).textContent, page: document.querySelector( '.trace-card .trace-page' )?.value } ) );
	assert.equal( card.source, 'sharp' );
	assert.match( card.sharp, /Sharper: site plan\.pdf, page/ );
	assert.equal( card.page, '1' );
	await page.click( '.trace-card .go' );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'cad-underlay' ) || /Could not/.test( document.querySelector( '.trace-card .trace-status' )?.textContent ), null, { timeout: 90000 } );
	assert.ok( await traced(), await page.textContent( '.trace-card .trace-status' ).catch( () => '' ) );
	await settle( 300 );
	// The rectangle's top side, from the snaps' shapes: 120 m long, 30 m north of the middle.
	const top = await page.evaluate( () => {

		const shapes = window.twin.snaps.shapes();
		const lines = shapes.polylines.filter( p => p.ref?.kind === 'cad-underlay' && p.points.length === 2 );
		const along = lines.map( p => ( { length: Math.hypot( p.points[ 1 ][ 0 ] - p.points[ 0 ][ 0 ], p.points[ 1 ][ 1 ] - p.points[ 0 ][ 1 ] ), north: ( p.points[ 0 ][ 1 ] + p.points[ 1 ][ 1 ] ) / 2, east: [ p.points[ 0 ][ 0 ], p.points[ 1 ][ 0 ] ].sort( ( a, b ) => a - b ) } ) );
		return along.find( l => Math.abs( l.north - 30 ) < 1 && l.length > 100 );

	} );
	assert.ok( top, 'the top side traced' );
	assert.ok( Math.abs( top.length - 120 ) < 0.12 && Math.abs( top.north - 30 ) < 0.08, JSON.stringify( top ) );
	assert.ok( Math.abs( top.east[ 0 ] + 60 ) < 0.08 && Math.abs( top.east[ 1 ] - 60 ) < 0.08, JSON.stringify( top ) );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 300 );

	// A picture that isn't this sheet's shape: refused, nothing made.
	await page.evaluate( () => window.twin.trace.open( window.twin.imageUnderlays.images()[ 0 ] ) );
	const other = [ ...await drawing( 1, 1000, 1000 ) ];
	await page.evaluate( bytes => window.twin.trace.pick( 'other.png', new Uint8Array( bytes ) ), other );
	await page.click( '.trace-card .go' );
	await page.waitForFunction( () => /Could not trace it/.test( document.querySelector( '.trace-card .trace-status' )?.textContent ), null, { timeout: 30000 } );
	assert.match( await page.textContent( '.trace-card .trace-status' ), /not the shape of this picture/ );
	assert.equal( await traced(), null );
	await page.click( '.trace-card .cancel' );
	assert.deepEqual( errors, [] );

} );
