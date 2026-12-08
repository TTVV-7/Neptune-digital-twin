// npm run test:site-section-ui: section lines anywhere (src/section-lines.js, site-section-card.js)
// in a real browser against the Vite dev server with no Google tiles (every request that isn't to
// the local server is blocked). The owner's 20 x 30 x 8.5 m shored pit, a trench with a 12 in PVC
// beside it, a manhole and a container; the Section tool drawn across all four (A snapping to the
// pit's edge middle) is section A; Open section lists them in order along it, draws the pit's
// tiebacks and labels the pipe's size and invert; 1:200 and V 2:1 change the drawing's viewBox as
// they should; B dragged further redraws it and Ctrl+Z puts B back; a second section is B; deleted
// and undone; saved and back after a reload; and a layout from before saves the same.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5216;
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
	context = await browser.newContext( { viewport: { width: 1440, height: 900 } } );
	await context.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	page = await context.newPage();
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'crash', () => console.log( 'PAGE CRASHED' ) );
	page.on( 'close', () => console.log( 'PAGE CLOSED' ) );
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

async function ready() {

	await page.waitForFunction( () => window.twin?.sidebar && window.twin.sections && window.twin.snaps && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( page );

}

async function openLibrary() {

	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

}

async function settle( ms = 300 ) {

	await page.waitForTimeout( ms );

}

async function planView( east = 18, north = 0, halfHeight = 36 ) {

	await page.evaluate( ( [ east, north, halfHeight ] ) => {

		window.twin.planView.exit();
		window.twin.planView.enter( { east, north, halfHeight } );

	}, [ east, north, halfHeight ] );
	await settle( 400 );

}

async function screen( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

// A click a few pixels off a point, as a hand would.
async function clickNear( east, north, dx = 3, dy = - 2 ) {

	const { x, y } = await screen( east, north );
	await page.mouse.move( x + dx - 5, y + dy - 5 );
	await page.mouse.move( x + dx, y + dy, { steps: 2 } );
	await settle( 60 );
	await page.mouse.down();
	await page.mouse.up();
	await settle( 150 );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

const sections = () => page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'section' ).map( e => ( { label: e.params.label, name: e.state.name, points: window.twin.sections.lineOf( e ), placing: !! e.placing, looks: e.params.looks } ) ) );
const svgBox = () => page.evaluate( () => document.querySelector( '.site-section-card .drawing svg' )?.getAttribute( 'viewBox' ).split( ' ' ).map( Number ) ?? null );

// The section tool: A, B, then a click on the side it looks toward.
async function drawSection( a, b, side ) {

	await page.evaluate( () => window.twin.sections.tool.card.click() );
	await settle( 200 );
	await clickNear( ...a );
	await clickNear( ...b );
	await clickNear( ...side );
	await settle( 300 );

}

let pit = null;

test( 'a section drawn across a shored pit, a trench, a manhole and a container is A, its A snapped', async () => {

	pit = await page.evaluate( async () => {

		const { models, earthworks, terrain, sidebar } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		const { newTrenchParams } = await import( '/src/trench-design.js' );
		const { newManholeParams } = await import( '/src/manhole-design.js' );
		const { loadLibrary, itemConfig } = await import( '/src/library.js' );
		const { getKind } = await import( '/src/kinds.js' );
		const place = async config => {

			const entry = await models.load( { up: null, heading: 0, ...config } );
			earthworks.anims.delete( entry );
			terrain.flush();
			return entry;

		};
		// The owner's pit: 20 x 30 x 8.5 m, sheet piles, support as suggested (tiebacks).
		const excavation = await place( { kind: 'excavation', params: { width: 20, length: 30, depth: 8.5, support: 'sheet-piles', bracing: 'auto', outline: 'floor' }, east: 0, north: 0 } );
		await place( { kind: 'trench', name: 'Storm trench', params: { ...newTrenchParams( [ [ 0, - 14 ], [ 0, 14 ] ] ), material: 'pvc', size: 12 }, east: 30, north: 0 } );
		await place( { kind: 'manhole', params: newManholeParams( 'manhole', 'MH1' ), east: 38, north: 0 } );
		const library = await loadLibrary();
		await models.load( itemConfig( library.find( i => i.id === 'container-20' ), { east: 47, north: 0, heading: 0 } ) );
		await new Promise( resolve => setTimeout( resolve, 600 ) );
		const { top } = getKind( 'excavation' ).resize.outlines( excavation.params );
		return { west: excavation.state.east + top.u0, east: excavation.state.east + top.u1 };

	} );
	await planView( 25, 0, 48 );
	// The Show and Controls panels folded to their buttons, clear of the scene.
	await page.evaluate( () => window.twin.legend.hold( true ) );
	// A by the pit's west side's middle (it snaps there), B past the container, and it looks north.
	await drawSection( [ pit.west, 0.6 ], [ 56, 0 ], [ 40, 14 ] );
	const list = await sections();
	assert.equal( list.length, 1 );
	const [ s ] = list;
	assert.equal( s.label, 'A' );
	assert.equal( s.name, 'Section A-A' );
	assert.equal( s.placing, false );
	assert.equal( s.looks, 1 );
	assert.ok( Math.abs( s.points.a[ 0 ] - pit.west ) < 1e-3 && Math.abs( s.points.a[ 1 ] ) < 1e-3, `A snapped to the pit's side: ${ s.points.a }` );
	// Selected, with a dot on each end to drag.
	assert.equal( await page.evaluate( () => document.querySelectorAll( '.handles .handle[data-handle=point]:not([hidden])' ).length ), 2 );
	assert.equal( await page.evaluate( () => [ ...document.querySelectorAll( '.section-letter' ) ].filter( e => ! e.hidden ).map( e => e.textContent ).join( '' ) ), 'AA' );
	await shot( 'site-section-plan' );

} );

test( 'Open section: what it cuts in order, the pit\'s tiebacks, the pipe\'s size and invert', async () => {

	await page.locator( '.lil-gui button', { hasText: 'Open section' } ).first().click();
	await page.waitForSelector( '.site-section-card:not([hidden]) .drawing svg' );
	await settle( 300 );
	const parts = await page.evaluate( () => [ ...document.querySelectorAll( '.site-section-card .parts li' ) ].map( li => [ li.dataset.kind, li.dataset.name ] ) );
	assert.deepEqual( parts.map( p => p[ 0 ] ), [ 'pit', 'trench', 'manhole', 'item' ] );
	assert.equal( parts[ 1 ][ 1 ], 'Storm trench' );
	assert.equal( parts[ 2 ][ 1 ], 'MH1' );
	assert.match( parts[ 3 ][ 1 ], /container/i );
	const svg = await page.evaluate( () => {

		const root = document.querySelector( '.site-section-card .drawing svg' );
		return {
			bonds: root.querySelectorAll( '[data-member="bond"]' ).length,
			pipe: root.querySelector( '.xs-label.xs-pipe' )?.textContent,
			pipes: root.querySelectorAll( 'path.xs-pipe' ).length,
			title: document.querySelector( '.site-section-card .title' ).textContent,
		};

	} );
	await page.evaluate( () => document.querySelector( '.site-section-card [data-zoom=fit]' ).click() );
	await settle( 200 );
	await shot( 'site-section-card' );
	assert.ok( svg.bonds > 0, 'the tiebacks\' bonds are drawn' );
	assert.equal( svg.pipes, 1 );
	assert.match( svg.pipe, /^12 in PVC SDR 35, IE -?\d+\.\d\d$/ );
	assert.match( svg.title, /^Section A-A/ );

} );

test( '1:200 and V 2:1 change the drawing\'s viewBox as they should', async () => {

	const length = ( await sections() )[ 0 ].points.length;
	await page.selectOption( '.site-section-card .scale', '200' );
	await settle( 200 );
	const flat = await svgBox();
	const drawing = await page.evaluate( () => ( { top: window.twin.sections.card.view.drawing.top, bottom: window.twin.sections.card.view.drawing.bottom } ) );
	// 22 + 10 mm of margins across, 8 + 22 up; 5 mm a metre at 1:200.
	assert.ok( Math.abs( flat[ 2 ] - ( 32 + length * 5 ) ) < 0.02, `width ${ flat[ 2 ] }` );
	assert.ok( Math.abs( flat[ 3 ] - ( 30 + ( drawing.top - drawing.bottom ) * 5 ) ) < 0.02, `height ${ flat[ 3 ] }` );
	await page.selectOption( '.site-section-card .exaggeration', '2' );
	await settle( 200 );
	const tall = await svgBox();
	const again = await page.evaluate( () => ( { top: window.twin.sections.card.view.drawing.top, bottom: window.twin.sections.card.view.drawing.bottom } ) );
	assert.ok( Math.abs( tall[ 2 ] - flat[ 2 ] ) < 0.02 );
	assert.ok( Math.abs( tall[ 3 ] - ( 30 + ( again.top - again.bottom ) * 10 ) ) < 0.02, `height ${ tall[ 3 ] }` );
	assert.match( await page.evaluate( () => document.querySelector( '.site-section-card .ss-title' ).textContent ), /1:200, V 1:100 \(2:1\)/ );
	await page.selectOption( '.site-section-card .exaggeration', '1' );
	await settle( 200 );

} );

test( 'B dragged further: the drawing follows; Ctrl+Z puts B back', async () => {

	const before = ( await sections() )[ 0 ].points;
	const width = ( await svgBox() )[ 2 ];
	// The card is over B: it's put out of the way while B is dragged, open all the while.
	await page.evaluate( () => document.querySelector( '.site-section-card' ).style.setProperty( 'visibility', 'hidden' ) );
	const from = await screen( ...before.b );
	const to = await screen( before.b[ 0 ] + 4, before.b[ 1 ] );
	await page.mouse.move( from.x, from.y );
	await page.mouse.down();
	await page.mouse.move( ( from.x + to.x ) / 2, to.y, { steps: 4 } );
	await page.mouse.move( to.x, to.y, { steps: 4 } );
	await page.mouse.up();
	await settle( 700 );
	const moved = ( await sections() )[ 0 ].points;
	assert.ok( moved.b[ 0 ] > before.b[ 0 ] + 3, `B moved: ${ moved.b }` );
	assert.ok( Math.abs( moved.a[ 0 ] - before.a[ 0 ] ) < 1e-6 );
	await page.evaluate( () => document.querySelector( '.site-section-card' ).style.removeProperty( 'visibility' ) );
	assert.ok( ( await svgBox() )[ 2 ] > width + 10, 'the drawing is longer' );
	await page.keyboard.press( 'Control+z' );
	await settle( 700 );
	const back = ( await sections() )[ 0 ].points;
	assert.ok( Math.abs( back.b[ 0 ] - before.b[ 0 ] ) < 1e-3, `B back: ${ back.b }` );
	assert.ok( Math.abs( ( await svgBox() )[ 2 ] - width ) < 0.02 );

} );

test( 'a second section is B; deleted, and back with Undo', async () => {

	await page.evaluate( () => window.twin.sections.close() );
	await drawSection( [ 29.5, - 20 ], [ 30.5, 22 ], [ 20, 0 ] );
	const list = await sections();
	assert.deepEqual( list.map( s => s.label ), [ 'A', 'B' ] );
	assert.equal( list[ 1 ].looks, 1 );
	await page.keyboard.press( 'Delete' );
	await settle( 300 );
	assert.deepEqual( ( await sections() ).map( s => s.label ), [ 'A' ] );
	await page.keyboard.press( 'Control+z' );
	await settle( 500 );
	assert.deepEqual( ( await sections() ).map( s => s.label ), [ 'A', 'B' ] );
	// Along the trench, nearly: stretched and said so.
	await page.evaluate( () => window.twin.sections.open( window.twin.models.entries.find( e => e.kind === 'section' && e.params.label === 'B' ) ) );
	await settle( 300 );
	assert.match( await page.evaluate( () => document.querySelector( '.site-section-card .drawing svg' ).textContent ), /nearly along the trench/ );
	await shot( 'site-section-along-trench' );
	await page.evaluate( () => window.twin.sections.close() );

} );

test( 'saved with the layout, and back the same after a reload', async () => {

	await settle( 600 );
	const saved = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	assert.match( saved, /"kind":"section"/ );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'section' ).length === 2, null, { timeout: 30000 } );
	await settle( 1000 );
	assert.deepEqual( ( await sections() ).map( s => s.label ), [ 'A', 'B' ] );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );

} );

test( 'section B-B through a dowelled wall on a grade beam and anchor rods: dowels, rods, the plate, grout, labels stacked with leaders', async () => {

	// Away from the pit: an existing grade beam, a wall on it dowelled in (25M @350, epoxied) with
	// grout on top, anchor rods with a plate on grout in the wall's top, and a section across them.
	const at = [ 80, 40 ];
	await page.evaluate( async ( [ e, n ] ) => {

		const { models } = window.twin;
		const beam = await models.load( { kind: 'existing-structure', name: 'EX-GB-SOUTH', east: e, north: n, heading: 0, up: null, params: { label: 'EX-GB-SOUTH', points: [ [ - 4, - 0.4 ], [ 4, - 0.4 ], [ 4, 0.4 ], [ - 4, 0.4 ] ], levelBy: 'level', bottom: - 1.2, height: 0.6 } } );
		const wall = await models.load( { kind: 'concrete-wall', name: 'P1-W', east: e, north: n, heading: 0, up: null, params: { label: 'P1-W', points: [ [ - 3, 0 ], [ 3, 0 ] ], levelBy: 'footing', on: models.idOf( beam ), height: 2, thickness: 0.3, dowelSize: '25M', dowelAt: 0.35, dowelFace: 'top', grout: 0.025 } } );
		await models.load( { kind: 'embed', name: 'AR1', east: e + 2, north: n, heading: 0, up: null, params: { label: 'AR1', on: models.idOf( wall ), plateWidth: 0.4, plateLength: 0.4, grout: 0.025 } } );
		await models.load( { kind: 'section', name: 'Section C-C', east: e + 2.1, north: n, heading: 0, up: 0, params: { label: 'C', points: [ [ 0, - 3 ], [ 0, 3 ] ] } } );

	}, at );
	await settle( 1500 );
	await page.evaluate( () => window.twin.sections.open( window.twin.models.entries.find( e => e.kind === 'section' && e.params.label === 'C' ) ) );
	await page.waitForFunction( () => document.querySelector( '.site-section-card:not([hidden]) .title' )?.textContent.startsWith( 'Section C-C' ), null, { timeout: 10000 } );
	await page.selectOption( '.site-section-card .scale', '50' );
	await page.selectOption( '.site-section-card .exaggeration', '1' );
	await settle( 300 );
	await page.evaluate( () => document.querySelector( '.site-section-card [data-zoom=fit]' ).click() );
	await settle( 400 );
	const svg = await page.evaluate( () => {

		const root = document.querySelector( '.site-section-card .drawing svg' );
		const boxes = [ ...root.querySelectorAll( '.xs-staggered' ) ].map( t => {

			const b = t.getBBox();
			return { text: t.textContent, x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height };

		} );
		return {
			boxes,
			leaders: [ ...root.querySelectorAll( '.xs-leader' ) ].map( l => l.dataset.of ),
			dowels: root.querySelectorAll( '.xs-dowel' ).length,
			epoxied: root.querySelectorAll( '.xs-epoxied' ).length,
			rods: root.querySelectorAll( '.xs-rod' ).length,
			nuts: root.querySelectorAll( '.xs-nut' ).length,
			plate: root.querySelectorAll( '.xs-plate' ).length,
			grout: root.querySelectorAll( '[fill="url(#ss-grout)"], .xs-grout' ).length,
			parts: [ ...document.querySelectorAll( '.site-section-card .parts li' ) ].map( li => li.dataset.kind ),
		};

	} );
	await shot( 'site-section-card-dowels' );
	assert.ok( svg.dowels > 0 && svg.epoxied > 0, JSON.stringify( svg ) );
	assert.ok( svg.rods >= 2 && svg.nuts >= 2 && svg.plate >= 1 && svg.grout >= 1, JSON.stringify( svg ) );
	assert.ok( svg.boxes.some( b => /25M dowels @\d+, \d+ embed, epoxied into EX-GB-SOUTH/.test( b.text ) ), JSON.stringify( svg.boxes ) );
	assert.ok( svg.boxes.some( b => /^AR1: /.test( b.text ) ) );
	assert.ok( svg.leaders.length > 0, 'a label moved off its item has a leader' );
	// No two stacked labels on each other.
	for ( const [ i, a ] of svg.boxes.entries() ) for ( const b of svg.boxes.slice( i + 1 ) ) {

		assert.ok( a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0, `${ a.text } on ${ b.text }` );

	}

	await page.evaluate( () => document.querySelector( '.site-section-card .close' )?.click() );
	await page.evaluate( () => window.twin.models.entries.filter( e => [ 'existing-structure', 'concrete-wall', 'embed' ].includes( e.kind ) || e.params?.label === 'C' ).forEach( e => window.twin.models.remove( e ) ) );
	await settle( 500 );

} );

test( 'a layout from before saves the same after a reload', async () => {

	const old = [
		{ name: 'Excavation', kind: 'excavation', params: { width: 16, length: 14, depth: 3, slope: 0, support: 'none' }, east: 0, north: 0, up: null, heading: 0, scale: 1 },
		{ name: 'Dimension', kind: 'markup', params: { type: 'dimension', points: [ [ - 10, 0, 0 ], [ 10, 0, 0 ] ], colour: 'white', text: '', offset: 9.5, vertical: false }, east: 0, north: 20, up: 0, heading: 0, scale: 1 },
		{ name: 'Laydown A', kind: 'laydown', params: { label: 'Laydown A', colour: '#ffd60a', width: 20, length: 15 }, east: 30, north: 0, up: null, heading: 0, scale: 1 },
	];
	assert.equal( await page.evaluate( items => window.twin.layout.replace( items ), old ), 0 );
	await page.waitForFunction( () => window.twin.layout.getData().items?.length === 3, null, { timeout: 30000 } );
	await settle( 1000 );
	const saved = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	// (A laydown area is saved with its note, empty, as it always has been since notes came in.)
	for ( const item of old.filter( i => i.kind !== 'laydown' ) ) assert.ok( saved.includes( JSON.stringify( item.params ) ), `${ item.name } saved as it was: ${ saved }` );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'laydown' ), null, { timeout: 30000 } );
	await settle( 1000 );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );
	assert.deepEqual( errors, [] );

} );
