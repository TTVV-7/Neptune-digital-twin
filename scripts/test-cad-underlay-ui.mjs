// npm run test:cad-underlay-ui: CAD drawings imported as underlays (src/cad-underlays.js) in a real
// browser against the Vite dev server with no Google tiles (every request that isn't to the local
// server is blocked). The library's Import takes a .dxf and opens its card (units from the file, a
// preview, its layers with what's on each); imported with its coordinates as site metres, it's drawn
// in its layers' colours with its text, its layers listed under it in the Show panel; a layer
// switched off, recoloured and locked; object snaps find its corners and its arcs' middles and
// centres, and a dimension traced over it measures it; a click on a line selects it and a click beside it doesn't; its units changed
// in the P panel; a base point picked on it; saved, reloaded and the same; deleted with its layers
// and put back by Undo as it was; replaced by a revision, keeping its place and its layers' colours;
// a drawing in feet at a level; a print sheet with its lines and words as vectors; a vector PDF (its
// card's scale in place of units, imported in mm with its layers) and a scanned one opened as an image underlay, scaled as a scan at the dpi pdf.js drew it at; a DWG and a binary
// DXF refused with what to do.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';
import { parseDxf } from '../src/dxf.js';
import { dxfAsPdf, rasterPdf } from './pdf-fixtures.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5231;
const SHOTS = process.env.TEST_SCREENSHOTS;
const FIXTURES = join( import.meta.dirname, 'fixtures' );
const SITE_DXF = join( FIXTURES, 'r2000-site-mm.dxf' );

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

	await p.waitForFunction( () => window.twin?.sidebar && window.twin.cadUnderlays && window.twin.markups && window.twin.snaps && window.twin.print && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( p );

}

async function openLibrary( p = page ) {

	await p.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

}

async function settle( ms = 300 ) {

	await page.waitForTimeout( ms );

}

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

async function hover( { x, y } ) {

	await page.mouse.move( x - 4, y - 4 );
	await page.mouse.move( x, y, { steps: 2 } );
	await settle( 120 );

}

async function clickAt( at ) {

	await hover( at );
	await page.mouse.down();
	await page.mouse.up();
	await settle( 200 );

}

// The underlay placed, as plain data: its state, params' layers, and each layer drawn (visible, colour,
// how many line pieces and words).
async function underlay() {

	return page.evaluate( () => {

		const entry = window.twin.cadUnderlays.underlays()[ 0 ];
		if ( ! entry ) return null;
		const data = entry.pivot.children[ 0 ].userData.underlay;
		return {
			id: entry.id,
			name: entry.state.name,
			state: { ...entry.state },
			params: { units: entry.params.units, base: entry.params.base, scale: entry.params.scale, file: entry.params.file, layers: entry.params.layers.map( l => ( { name: l.name, id: l.id, colour: l.colour } ) ) },
			drawn: Object.fromEntries( data.layers.map( l => [ l.name, { visible: l.visible, locked: l.locked, colour: `#${ l.material.color.getHexString() }`, pieces: l.lines ? l.lines.geometry.getAttribute( 'position' ).count / 2 : 0, words: l.texts.children.reduce( ( n, m ) => n + m.geometry.index.count / 6, 0 ) } ] ) ),
		};

	} );

}

const drawingLayers = () => page.evaluate( () => window.twin.layers.drawing.layers );

async function importFixture( path, { where = 'origin' } = {} ) {

	await page.setInputFiles( '#library input[type=file]', path );
	await page.waitForSelector( '.cad-import-card:not([hidden])' );
	await settle( 200 );
	if ( where ) await page.check( `.cad-import-card input[name="cad-where"][value="${ where }"]` );

}

test( 'Import takes a .dxf: its card says its units, previews it and lists its layers with what\'s on each', async () => {

	await planView( 20, 8, 22 );
	await page.click( '#library .import' );
	await page.setInputFiles( '#library input[type=file]', SITE_DXF );
	await page.waitForSelector( '.cad-import-card:not([hidden])' );
	const card = await page.evaluate( () => {

		const c = document.querySelector( '.cad-import-card' );
		return {
			title: c.querySelector( '.title' ).textContent,
			file: c.querySelector( '.file' ).textContent,
			units: c.querySelector( '.units' ).value,
			hint: c.querySelector( '.units-hint' ).textContent,
			layers: [ ...c.querySelectorAll( '.layer' ) ].map( l => [ l.querySelector( '.name' ).textContent, l.querySelector( '.what' ).textContent, l.querySelector( 'input' ).checked ] ),
			size: c.querySelector( '.size' ).textContent,
			// The preview has the drawing on it: pixels that aren't its background.
			drawn: ( () => {

				const canvas = c.querySelector( '.preview' );
				const pixels = canvas.getContext( '2d' ).getImageData( 0, 0, canvas.width, canvas.height ).data;
				let n = 0;
				for ( let i = 0; i < pixels.length; i += 4 ) if ( pixels[ i ] + pixels[ i + 1 ] + pixels[ i + 2 ] > 120 ) n ++;
				return n;

			} )(),
		};

	} );
	assert.equal( card.title, 'Import CAD drawing' );
	assert.match( card.file, /r2000-site-mm\.dxf · DXF 2000/ );
	assert.equal( card.units, 'mm' );
	assert.match( card.hint, /From the file: millimetres\. 44 × 22\.\d+ m/ );
	assert.deepEqual( card.layers.map( l => l[ 0 ] ), [ 'C-PIT', 'C-TRENCH', 'A-ANNO', 'A-DIMS', 'A-HATCH', 'S-COLS' ] );
	assert.deepEqual( card.layers.find( l => l[ 0 ] === 'C-PIT' ).slice( 1 ), [ '3 lines', true ] );
	assert.equal( card.layers.find( l => l[ 0 ] === 'A-ANNO' )[ 1 ], '2 text' );
	assert.equal( card.layers.find( l => l[ 0 ] === 'A-HATCH' )[ 1 ], '2 hatch' );
	assert.match( card.size, /6 of 6 layers, about \d+ kB in the project/ );
	assert.match( card.size, /Left out: 1 3DSOLID/ );
	assert.ok( card.drawn > 200, `the preview draws it (${ card.drawn } px)` );
	await shot( 'import-card' );
	// Cancel: nothing placed.
	await page.click( '.cad-import-card .cancel' );
	assert.equal( await page.evaluate( () => document.querySelector( '.cad-import-card' ).hidden ), true );
	assert.equal( await underlay(), null );

} );

test( 'imported with its coordinates as site metres: drawn in its layers\' colours with its text; its layers in the Show panel', async () => {

	await importFixture( SITE_DXF, { where: 'origin' } );
	await page.click( '.cad-import-card .go' );
	await page.waitForFunction( () => window.twin.cadUnderlays.underlays().length === 1 );
	await settle( 600 );
	const u = await underlay();
	assert.equal( u.name, 'r2000-site-mm' );
	assert.deepEqual( [ u.state.east, u.state.north, u.state.heading, u.state.snap ], [ 0, 0, 0, true ] );
	assert.deepEqual( u.params.base, [ 0, 0 ] );
	assert.equal( u.drawn[ 'C-TRENCH' ].colour, '#3d9bff' );
	assert.equal( u.drawn[ 'C-PIT' ].colour, '#ff7f00' );
	assert.ok( u.drawn[ 'C-PIT' ].pieces > 40 );
	assert.equal( u.drawn[ 'A-ANNO' ].words, 3, 'PIT P1, DEPTH 2.5 m 1/2 and TANK T1' );
	assert.equal( u.drawn[ 'A-DIMS' ].words, 1 );
	// Its layers, in a group of their own (its id), one each, as the drawing has them.
	const layers = await drawingLayers();
	assert.deepEqual( layers.map( l => [ l.name, l.group, l.colour ] ), u.params.layers.map( l => [ l.name, u.id, l.colour ] ) );
	assert.deepEqual( u.params.layers.map( l => l.id ), layers.map( l => l.id ) );
	// Listed under its name in the Show panel, not as yours; and not offered as the current layer.
	await page.evaluate( () => window.twin.layers.setOpen( true ) );
	await settle( 200 );
	const panel = await page.evaluate( () => ( {
		group: document.querySelector( '#layers .cad-group .name' )?.textContent,
		rows: [ ...document.querySelectorAll( '#layers .cad-layer.grouped .name' ) ].map( n => n.textContent ),
		counts: [ ...document.querySelectorAll( '#layers .cad-layer.grouped .count' ) ].map( n => n.textContent ),
		yours: !! document.querySelector( '#layers .cad-heading' ),
		current: document.querySelectorAll( '#layers .cad-layer.grouped .current' ).length,
		row: document.querySelector( '#layers [data-layer="kind:cad-underlay"] .name' )?.textContent,
	} ) );
	assert.equal( panel.group, 'r2000-site-mm' );
	assert.deepEqual( panel.rows, [ 'C-PIT', 'C-TRENCH', 'A-ANNO', 'A-DIMS', 'A-HATCH', 'S-COLS' ] );
	assert.deepEqual( panel.counts, [ '3', '2', '2', '4', '2', '2' ] );
	assert.equal( panel.yours, false );
	assert.equal( panel.current, 0 );
	assert.equal( panel.row, 'CAD underlays' );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	await planView( 14, 8, 16 );
	await shot( 'plan-view' );
	await planView( 12, 6, 16 );
	// In 3D too, from above and to the south.
	await page.evaluate( () => {

		window.twin.planView.exit();
		const { controls } = window.twin;
		controls.setPose( window.twin.camera.position.clone().set( - 18, 28, - 22 ), 0, - 40 );

	} );
	// (The library folded away, to see more of it.)
	await page.evaluate( () => document.getElementById( 'library-toggle' ).click() );
	await settle( 800 );
	await shot( '3d-view' );
	await openLibrary();
	await planView( 12, 6, 16 );

} );

test( 'a layer switched off, recoloured and locked from the Show panel', async () => {

	const id = ( await underlay() ).params.layers.find( l => l.name === 'C-TRENCH' ).id;
	await page.click( `#layers [data-cad-layer="${ id }"] .eye` );
	await settle( 200 );
	let u = await underlay();
	assert.equal( u.drawn[ 'C-TRENCH' ].visible, false );
	assert.equal( await page.evaluate( () => window.twin.cadUnderlays.underlays()[ 0 ].pivot.children[ 0 ].userData.underlay.layers[ 1 ].lines.visible ), false );
	await page.click( `#layers [data-cad-layer="${ id }"] .eye` );
	// Recoloured.
	const pit = u.params.layers.find( l => l.name === 'C-PIT' ).id;
	await page.evaluate( id => {

		const input = document.querySelector( `#layers [data-cad-layer="${ id }"] .colour` );
		input.value = '#34d06b';
		input.dispatchEvent( new Event( 'input', { bubbles: true } ) );

	}, pit );
	await settle( 200 );
	u = await underlay();
	assert.equal( u.drawn[ 'C-PIT' ].colour, '#34d06b' );
	assert.equal( u.drawn[ 'C-TRENCH' ].visible, true );
	// The whole drawing's eye: all off, then all on.
	await page.click( '#layers .cad-group [data-group-eye]' );
	await settle( 200 );
	assert.ok( Object.values( ( await underlay() ).drawn ).every( l => ! l.visible ) );
	await page.click( '#layers .cad-group [data-group-eye]' );
	await settle( 200 );
	assert.ok( Object.values( ( await underlay() ).drawn ).every( l => l.visible ) );
	await shot( 'show-panel' );

} );

test( 'object snaps find its corners, its arcs\' middles and centres; a dimension traced over the pit measures it', async () => {

	await page.evaluate( () => window.twin.sidebar.deselect() );
	await page.keyboard.press( 'Escape' );
	await page.evaluate( () => window.twin.markups.tools.dimension.card.click() );
	await settle( 150 );
	const marked = () => page.evaluate( () => window.twin.snaps.marked );
	// A corner of the slot, (7, 0): an endpoint, named with its drawing and layer.
	const corner = await screen( 7, 0 );
	await hover( { x: corner.x + 4, y: corner.y - 3 } );
	const end = await marked();
	assert.equal( end?.kind, 'end' );
	assert.equal( end.of, 'r2000-site-mm · C-PIT' );
	assert.ok( Math.abs( end.east - 7 ) < 0.002 && Math.abs( end.north ) < 0.002 );
	// Its round east end's centre, (7, 3).
	const centre = await screen( 7, 3 );
	await hover( { x: centre.x + 3, y: centre.y + 3 } );
	const middle = await marked();
	assert.equal( middle?.kind, 'centre' );
	assert.ok( Math.abs( middle.east - 7 ) < 0.002 && Math.abs( middle.north - 3 ) < 0.002 );
	// Along its round end, away from its middle: the nearest point on it, not one of its pieces' ends.
	const along = await screen( 7 + 3 * Math.cos( 0.5 ), 3 - 3 * Math.sin( 0.5 ) );
	await hover( { x: along.x + 2, y: along.y } );
	assert.equal( ( await marked() )?.kind, 'nearest' );
	// The middle of the round end, (10, 3): a midpoint. The dimension from there...
	const east = await screen( 10, 3 );
	await hover( { x: east.x + 4, y: east.y - 3 } );
	const arcMid = await marked();
	assert.equal( arcMid?.kind, 'mid' );
	assert.ok( Math.abs( arcMid.east - 10 ) < 0.002 && Math.abs( arcMid.north - 3 ) < 0.002 );
	await shot( 'snap-arc-midpoint' );
	await clickAt( { x: east.x + 4, y: east.y - 3 } );
	// ...to the middle of the west end, (0, 3), is the pit's length.
	const west = await screen( 0, 3 );
	await hover( { x: west.x - 3, y: west.y + 4 } );
	assert.equal( ( await marked() )?.kind, 'mid' );
	await clickAt( { x: west.x - 3, y: west.y + 4 } );
	await clickAt( await screen( 5, 7 ) );
	const dims = await page.evaluate( async () => {

		const { measure } = await import( '/src/markup-design.js' );
		return window.twin.models.entries.filter( e => e.kind === 'markup' && ! e.placing ).map( e => measure( e.params ) );

	} );
	assert.equal( dims.length, 1 );
	assert.ok( Math.abs( dims[ 0 ] - 10 ) < 0.002, `measures ${ dims[ 0 ] }` );
	// The middle of the dimension block's line, (5, -1): a midpoint on A-DIMS.
	await page.evaluate( () => window.twin.markups.tools.dimension.card.click() );
	await settle( 150 );
	const mid = await screen( 5, - 1 );
	await hover( { x: mid.x + 3, y: mid.y + 3 } );
	const dimMid = await marked();
	assert.equal( dimMid?.kind, 'mid' );
	assert.equal( dimMid.of, 'r2000-site-mm · A-DIMS' );
	await page.keyboard.press( 'Escape' );
	await page.keyboard.press( 'Escape' );
	await shot( 'traced-dimension' );

} );

test( 'a click on one of its lines selects it, beside them doesn\'t; a locked layer isn\'t clicked', async () => {

	await page.evaluate( () => window.twin.sidebar.deselect() );
	await settle( 100 );
	// The trench's straight run, (5, 10).
	await clickAt( await screen( 5, 10 ) );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected()?.kind ), 'cad-underlay' );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	// Open ground inside its extents, 3 m from any line.
	await clickAt( await screen( 16, 6.5 ) );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected() ), null );
	// C-TRENCH locked: its line passes the click through.
	const id = ( await underlay() ).params.layers.find( l => l.name === 'C-TRENCH' ).id;
	await page.click( `#layers [data-cad-layer="${ id }"] .lock` );
	await settle( 200 );
	assert.equal( ( await underlay() ).drawn[ 'C-TRENCH' ].locked, true );
	await clickAt( await screen( 5, 10 ) );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected() ), null );
	await page.click( `#layers [data-cad-layer="${ id }"] .lock` );
	await settle( 200 );

} );

test( 'its units changed in the P panel (one undo step); a base point picked on it keeps it in place', async () => {

	const before = await page.evaluate( () => {

		const { cadUnderlays } = window.twin;
		return cadUnderlays.siteOf( cadUnderlays.underlays()[ 0 ], [ 25000, 12000 ] );

	} );
	assert.ok( Math.abs( before[ 0 ] - 25 ) < 1e-6 && Math.abs( before[ 1 ] - 12 ) < 1e-6 );
	// As its P panel's dropdown sets it (an undoable field: raise.js).
	await page.evaluate( () => {

		const { cadUnderlays, sidebar } = window.twin;
		sidebar.raising.change( cadUnderlays.underlays()[ 0 ], { units: 'cm' }, 'drawing units' );

	} );
	await settle( 200 );
	const cm = await page.evaluate( () => {

		const { cadUnderlays } = window.twin;
		return cadUnderlays.siteOf( cadUnderlays.underlays()[ 0 ], [ 25000, 12000 ] );

	} );
	assert.ok( Math.abs( cm[ 0 ] - 250 ) < 1e-6 && Math.abs( cm[ 1 ] - 120 ) < 1e-6, 'ten times as big' );
	// Its layers still drawn as set (C-PIT green).
	assert.equal( ( await underlay() ).drawn[ 'C-PIT' ].colour, '#34d06b' );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 300 );
	assert.equal( ( await underlay() ).params.units, 'mm' );

	// Pick base point: the pit's round east end, snapped. The drawing doesn't move.
	await page.evaluate( () => window.twin.cadUnderlays.startPick( window.twin.cadUnderlays.underlays()[ 0 ] ) );
	const at = await screen( 10, 3 );
	await hover( { x: at.x + 3, y: at.y + 3 } );
	await page.mouse.down();
	await page.mouse.up();
	await settle( 300 );
	const u = await underlay();
	assert.ok( Math.abs( u.params.base[ 0 ] - 10000 ) < 0.01 && Math.abs( u.params.base[ 1 ] - 3000 ) < 0.01, `base ${ u.params.base }` );
	assert.ok( Math.abs( u.state.east - 10 ) < 0.01 && Math.abs( u.state.north - 3 ) < 0.01 );
	const still = await page.evaluate( () => {

		const { cadUnderlays } = window.twin;
		return cadUnderlays.siteOf( cadUnderlays.underlays()[ 0 ], [ 25000, 12000 ] );

	} );
	assert.ok( Math.abs( still[ 0 ] - 25 ) < 0.01 && Math.abs( still[ 1 ] - 12 ) < 0.01, 'the drawing stayed put' );
	// One undo step: back to its 0, 0.
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 300 );
	assert.deepEqual( ( await underlay() ).params.base, [ 0, 0 ] );

} );

test( 'saved with the layout and back the same after a reload, its layers as they were left', async () => {

	await page.evaluate( () => window.twin.layout.export && null );
	await settle( 800 );
	const saved = await page.evaluate( () => {

		const data = window.twin.layout.getData();
		const item = data.items.find( i => i.kind === 'cad-underlay' );
		return { item, layers: data.extras.cadLayers, bytes: JSON.stringify( data ).length };

	} );
	assert.ok( saved.item, 'saved' );
	assert.equal( saved.item.up, null );
	assert.ok( saved.bytes < 60000, `${ saved.bytes } bytes` );
	assert.ok( saved.layers.layers.every( l => l.group === saved.item.id ) );
	const before = await underlay();
	await page.reload();
	await page.click( '#skip' ).catch( () => {} );
	await ready();
	await page.waitForFunction( () => window.twin.cadUnderlays.underlays().length === 1 && window.twin.cadUnderlays.underlays()[ 0 ].pivot.children[ 0 ]?.userData.underlay.layers[ 0 ].material.color.getHexString() === '34d06b', null, { timeout: 20000 } );
	await settle( 500 );
	const after = await underlay();
	assert.deepEqual( after.params, before.params );
	assert.deepEqual( after.drawn, before.drawn );
	assert.deepEqual( ( await drawingLayers() ).map( l => [ l.id, l.name, l.colour, l.group ] ), saved.layers.layers.map( l => [ l.id, l.name, l.colour, l.group ] ) );
	await openLibrary();

} );

test( 'deleted, its layers go too; Undo puts it back with its layers as they were', async () => {

	await page.evaluate( () => {

		const { sidebar, cadUnderlays } = window.twin;
		sidebar.select( cadUnderlays.underlays()[ 0 ] );
		sidebar.deleteSelected();

	} );
	await settle( 300 );
	assert.equal( await underlay(), null );
	assert.equal( ( await drawingLayers() ).length, 0 );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await page.waitForFunction( () => window.twin.cadUnderlays.underlays().length === 1 );
	await settle( 400 );
	const u = await underlay();
	assert.equal( u.drawn[ 'C-PIT' ].colour, '#34d06b', 'recoloured as it was' );
	assert.equal( ( await drawingLayers() ).length, 6 );

} );

test( 'replaced by a revision: it keeps its place, and layers of the same name keep their colour', async () => {

	const before = await underlay();
	// The revision: the same drawing with the trench's layer renamed and a new note layer.
	const revised = readFileSync( SITE_DXF, 'utf8' ).replaceAll( 'C-TRENCH', 'C-DRAIN' );
	await page.evaluate( ( [ text ] ) => {

		const { cadUnderlays } = window.twin;
		cadUnderlays.openText( text, 'site-rev-b.dxf', { replace: cadUnderlays.underlays()[ 0 ] } );

	}, [ revised ] );
	await settle( 200 );
	assert.equal( await page.textContent( '.cad-import-card .title' ), 'Replace drawing' );
	await page.click( '.cad-import-card .go' );
	await settle( 500 );
	const u = await underlay();
	assert.equal( u.params.file, 'site-rev-b.dxf' );
	assert.deepEqual( [ u.state.east, u.state.north ], [ before.state.east, before.state.north ] );
	assert.deepEqual( u.params.layers.map( l => l.name ), [ 'C-PIT', 'C-DRAIN', 'A-ANNO', 'A-DIMS', 'A-HATCH', 'S-COLS' ] );
	assert.equal( u.drawn[ 'C-PIT' ].colour, '#34d06b' );
	assert.equal( u.params.layers.find( l => l.name === 'C-PIT' ).id, before.params.layers.find( l => l.name === 'C-PIT' ).id );
	const names = ( await drawingLayers() ).map( l => l.name );
	assert.ok( names.includes( 'C-DRAIN' ) && ! names.includes( 'C-TRENCH' ) );
	// One step to undo.
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 400 );
	assert.equal( ( await underlay() ).params.file, 'r2000-site-mm.dxf' );
	assert.ok( ( await drawingLayers() ).some( l => l.name === 'C-TRENCH' ) );

} );

test( 'a print sheet draws its lines and words as vectors', async () => {

	await page.evaluate( () => window.twin.sidebar.deselect() );
	await page.click( '#print-toggle' );
	await settle( 600 );
	await page.evaluate( () => window.twin.print.set( { centre: [ 22, 10 ], scale: 200 } ) );
	await page.waitForSelector( '.print-card .preview svg' );
	await settle( 1500 );
	const svg = await page.evaluate( () => document.querySelector( '.print-card .preview svg' ).outerHTML );
	assert.ok( svg.includes( '#3d9bff' ), 'the trench\'s blue' );
	assert.ok( svg.includes( 'TANK T1' ), 'its words' );
	assert.ok( svg.includes( 'PIT P1' ) );
	// The key lists your own layers, not the drawing's.
	assert.ok( ! /C-PIT<\/text>/.test( svg ) );
	await shot( 'print-sheet' );
	// Exported: a PDF (kept with the pictures, to look at).
	const [ download ] = await Promise.all( [ page.waitForEvent( 'download', { timeout: 120000 } ), page.click( '.print-card .export' ) ] );
	const pdf = readFileSync( await download.path() );
	assert.equal( pdf.subarray( 0, 5 ).toString(), '%PDF-' );
	if ( SHOTS ) writeFileSync( join( SHOTS, 'print-sheet.pdf' ), pdf );
	await page.click( '#print-toggle' );
	await settle( 300 );
	// Closed, its frame goes from the plan too.
	assert.equal( await page.evaluate( () => window.twin.print.isOpen ), false );
	assert.equal( await page.evaluate( () => document.getElementById( 'print-frame' ).hasAttribute( 'hidden' ) ), true );

} );

test( 'a drawing in feet, at a level; and the middle of the view by default', async () => {

	await page.evaluate( () => {

		const { sidebar, cadUnderlays, models } = window.twin;
		sidebar.deselect();
		for ( const entry of cadUnderlays.underlays() ) models.remove( entry );

	} );
	await planView( 100, 50, 30 );
	await importFixture( join( FIXTURES, 'r2000-lot-ft.dxf' ), { where: null } );
	assert.equal( await page.inputValue( '.cad-import-card .units' ), 'ft' );
	await page.selectOption( '.cad-import-card .lies', 'level' );
	await page.fill( '.cad-import-card .level', '2.5' );
	await page.fill( '.cad-import-card .turn', '30' );
	await page.click( '.cad-import-card .go' );
	await page.waitForFunction( () => window.twin.cadUnderlays.underlays().length === 1 );
	await settle( 500 );
	const u = await underlay();
	assert.equal( u.state.snap, false );
	assert.equal( u.state.up, 2.5 );
	assert.equal( u.state.heading, 30 );
	assert.deepEqual( [ u.state.east, u.state.north ], [ 100, 50 ] );
	// Its middle (50, 25 ft) is the view's middle; a corner 100 ft from the other.
	const [ middle, a, b ] = await page.evaluate( () => {

		const { cadUnderlays } = window.twin;
		const entry = cadUnderlays.underlays()[ 0 ];
		return [ [ 50, 25 ], [ 0, 0 ], [ 100, 0 ] ].map( p => cadUnderlays.siteOf( entry, p ) );

	} );
	assert.ok( Math.abs( middle[ 0 ] - 100 ) < 1e-6 && Math.abs( middle[ 1 ] - 50 ) < 1e-6 );
	assert.ok( Math.abs( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) - 30.48 ) < 1e-6 );
	// Flat at its level: every line at 2.5 m (no ground read under it).
	assert.equal( await page.evaluate( () => window.twin.cadUnderlays.drapeOf( window.twin.cadUnderlays.underlays()[ 0 ] ) ), null );
	assert.equal( u.drawn.NOTES.words, 1 );
	await shot( 'feet-at-level' );

} );

test( 'with the datum set, its level is an EL: typed so in the import card, shown and typed so in the P panel', async () => {

	await page.evaluate( () => {

		const { sidebar, cadUnderlays, models, datum } = window.twin;
		sidebar.deselect();
		for ( const entry of cadUnderlays.underlays() ) models.remove( entry );
		datum.set( 100 );

	} );
	await importFixture( join( FIXTURES, 'r2000-lot-ft.dxf' ), { where: null } );
	await page.selectOption( '.cad-import-card .lies', 'level' );
	assert.match( await page.textContent( '.cad-import-card .level-field' ), /^Level EL \(m\)/ );
	assert.equal( await page.inputValue( '.cad-import-card .level' ), '100' );
	await page.fill( '.cad-import-card .level', '102.5' );
	await page.click( '.cad-import-card .go' );
	await page.waitForFunction( () => window.twin.cadUnderlays.underlays().length === 1 );
	await settle( 300 );
	assert.equal( ( await underlay() ).state.up, 2.5 );
	// Its P panel: level EL (m) 102.5; typed there as an EL too.
	const name = await page.evaluate( () => {

		const { sidebar, cadUnderlays } = window.twin;
		const entry = cadUnderlays.underlays()[ 0 ];
		sidebar.select( entry );
		return entry.state.name;

	} );
	await settle( 200 );
	const row = () => page.evaluate( title => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === title );
		const c = [ ...folder.querySelectorAll( '.lil-controller' ) ].find( c => /^(up|level EL) \(m\)$/.test( c.querySelector( '.lil-name' )?.textContent ) );
		return { name: c.querySelector( '.lil-name' ).textContent, value: c.querySelector( 'input' ).value };

	}, name );
	assert.deepEqual( await row(), { name: 'level EL (m)', value: '102.5' } );
	await page.evaluate( title => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === title );
		const input = [ ...folder.querySelectorAll( '.lil-controller' ) ].find( c => c.querySelector( '.lil-name' )?.textContent === 'level EL (m)' ).querySelector( 'input' );
		input.focus();
		input.value = '101.25';
		input.dispatchEvent( new Event( 'input' ) );
		input.dispatchEvent( new Event( 'change' ) );
		input.blur();

	}, name );
	await settle( 200 );
	assert.ok( Math.abs( ( await underlay() ).state.up - 1.25 ) < 1e-9 );
	// The datum cleared: back to up (m) above the site point.
	await page.evaluate( () => window.twin.datum.set( null ) );
	await settle( 200 );
	assert.deepEqual( await row(), { name: 'up (m)', value: '1.25' } );

} );

test( 'a drawing with elevations lies at its own Zs: the site point\'s EL typed sets the datum, its Zs read as EL; draped on the ground from the P panel and back by Undo', async () => {

	await page.evaluate( () => {

		const { sidebar, cadUnderlays, models, datum } = window.twin;
		sidebar.deselect();
		for ( const entry of cadUnderlays.underlays() ) models.remove( entry );
		datum.set( null );

	} );
	await importFixture( join( FIXTURES, 'r2010-utilities-z-m.dxf' ) );
	// At its own elevations by default, saying what they are, asking the site point's EL.
	assert.equal( await page.inputValue( '.cad-import-card .lies' ), 'z' );
	assert.match( await page.textContent( '.cad-import-card .z-range' ), /Z 0 to 19 m/ );
	await page.fill( '.cad-import-card .site-el', '10' );
	await page.click( '.cad-import-card .go' );
	await page.waitForFunction( () => window.twin.cadUnderlays.underlays().length === 1 );
	await settle( 500 );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), 10 );
	const heights = () => page.evaluate( () => {

		const entry = window.twin.cadUnderlays.underlays()[ 0 ];
		const data = entry.pivot.children[ 0 ].userData.underlay;
		const layer = data.layers.find( l => l.name === 'C-WATR' );
		const position = layer.lines.geometry.getAttribute( 'position' );
		const ys = Array.from( { length: position.count }, ( _, i ) => Math.round( position.getY( i ) * 1000 ) / 1000 );
		return { up: entry.state.up, snap: entry.state.snap, useZ: !! entry.params.useZ, first: ys[ 0 ], min: Math.min( ...ys ), max: Math.max( ...ys ) };

	} );
	// Its Z 0 at EL 0 (10 m below the site point): the main's first vertex at EL 17.2, the rim at 17.3.
	let h = await heights();
	assert.deepEqual( h, { up: - 10, snap: false, useZ: true, first: 17.2, min: 15, max: 17.3 } );
	// Snaps find its points at their elevations: the main's start at level 7.2 (EL 17.2).
	const start = await page.evaluate( () => {

		const { cadUnderlays } = window.twin;
		const entry = cadUnderlays.underlays()[ 0 ];
		const shapes = cadUnderlays.snapShapes( entry );
		const line = shapes.polylines.find( l => l.name.endsWith( 'C-WATR' ) );
		return line.points[ 0 ];

	} );
	assert.ok( Math.abs( start[ 2 ] - 7.2 ) < 1e-6, `snap point at level ${ start[ 2 ] }` );
	// Its P panel: Drape on the ground (one undo step), then back.
	const name = await page.evaluate( () => {

		const { sidebar, cadUnderlays } = window.twin;
		const entry = cadUnderlays.underlays()[ 0 ];
		sidebar.select( entry );
		return entry.state.name;

	} );
	await settle( 200 );
	const button = label => page.evaluate( ( [ title, label ] ) => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === title );
		const c = [ ...folder.querySelectorAll( '.lil-controller' ) ].find( c => c.querySelector( '.lil-name' )?.textContent === label );
		if ( ! c || c.style.display === 'none' ) return false;
		c.querySelector( 'button' ).click();
		return true;

	}, [ name, label ] );
	assert.ok( await button( 'Drape on the ground (Z left out)' ) );
	await settle( 300 );
	h = await heights();
	assert.equal( h.snap, true );
	assert.equal( h.useZ, false );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 300 );
	h = await heights();
	assert.deepEqual( [ h.up, h.snap, h.useZ, h.first ], [ - 10, false, true, 17.2 ] );
	if ( SHOTS ) {

		// Looked at from the side: the main sloping down, the service below it, the contours above.
		await page.evaluate( () => {

			const { planView, camera, controls, sidebar } = window.twin;
			sidebar.deselect();
			planView.exit();
			camera.position.set( 10, 16, - 12 );
			controls?.target?.set( - 25, 6, 15 );
			camera.lookAt( - 25, 6, 15 );
			controls?.update?.();

		} );
		await settle( 600 );
		await shot( 'at-its-elevations' );

	}

	await page.evaluate( () => window.twin.datum.set( null ) );

} );

test( 'its size kept to the room the project has left; one too big even at its coarsest is refused', async () => {

	// The room: 1 MB less the project (without the one it would replace), less 32 kB, 750 kB at most.
	const room = await page.evaluate( () => {

		const { cadUnderlays, layout, models } = window.twin;
		const entry = cadUnderlays.underlays()[ 0 ];
		return { all: cadUnderlays.roomFor(), without: cadUnderlays.roomFor( entry ), size: JSON.stringify( layout.getData() ).length, own: JSON.stringify( models.toConfig( entry ) ).length };

	} );
	assert.equal( room.all, Math.max( 0, Math.min( 750000, 1048576 - room.size - 32000 ) ) );
	assert.equal( room.without, Math.max( 0, Math.min( 750000, 1048576 - ( room.size - room.own - 1 ) - 32000 ) ) );
	// 90,000 short lines scattered over 100 m: nothing to simplify, more than the project has room for.
	const before = await page.evaluate( () => window.twin.cadUnderlays.underlays().length );
	await page.evaluate( () => {

		const parts = [ '0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n6\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n' ];
		for ( let i = 0; i < 90000; i ++ ) parts.push( `0\nLINE\n8\nL${ i % 5 }\n10\n${ ( i * 37 ) % 100 }.${ i % 997 }\n20\n${ ( i * 91 ) % 100 }.${ i % 991 }\n11\n${ ( i * 53 ) % 100 }.${ i % 983 }\n21\n${ ( i * 17 ) % 100 }.${ i % 977 }\n` );
		parts.push( '0\nENDSEC\n0\nEOF\n' );
		window.twin.cadUnderlays.openText( parts.join( '' ), 'huge.dxf' );

	} );
	const pending = await page.evaluate( () => window.twin.cadUnderlays.pending );
	assert.equal( pending.fits, false, `${ pending.bytes } bytes in ${ pending.room }` );
	assert.equal( await page.isDisabled( '.cad-import-card .go' ), true );
	assert.match( await page.textContent( '.cad-import-card .size' ), /Too big for this project: even with its hatch and text left out and its lines simplified to 1000 mm it's \d+ kB, and the project has room for \d+ kB more\. Untick layers/ );
	assert.equal( await page.evaluate( () => window.twin.cadUnderlays.finish() ), null );
	assert.match( await page.textContent( '#banner' ), /huge\.dxf: Too big for this project/ );
	assert.equal( await page.evaluate( () => window.twin.cadUnderlays.underlays().length ), before );
	// Two of its five layers do fit.
	for ( const layer of [ 'L0', 'L1', 'L2' ] ) await page.uncheck( `.cad-import-card input[data-layer="${ layer }"]` );
	assert.equal( await page.isDisabled( '.cad-import-card .go' ), false );
	await page.evaluate( () => window.twin.cadUnderlays.close() );

} );

test( 'a vector PDF: its card asks its scale for units; imported in millimetres with its layers; a scan refused', async () => {

	await page.evaluate( () => {

		const { sidebar, cadUnderlays, models } = window.twin;
		sidebar.deselect();
		cadUnderlays.close();
		for ( const entry of cadUnderlays.underlays() ) models.remove( entry );

	} );
	await planView( 0, 0, 30 );
	const { bytes } = await dxfAsPdf( parseDxf( readFileSync( SITE_DXF ) ), { ratio: 100 } );
	await page.setInputFiles( '#library input[type=file]', { name: 'S-101.pdf', mimeType: 'application/pdf', buffer: Buffer.from( bytes ) } );
	await page.waitForSelector( '.cad-import-card:not([hidden])' );
	assert.match( await page.textContent( '.cad-import-card .file' ), /S-101\.pdf · PDF 1\.7 · page 1 of 2 · \d+ × \d+ mm sheet/ );
	assert.equal( await page.inputValue( '.cad-import-card .pdf-scale' ), '1:100' );
	assert.equal( await page.$( '.cad-import-card .units' ), null );
	const width = async () => Number( /linework is ([\d.]+) ×/.exec( await page.textContent( '.cad-import-card .units-hint' ) )[ 1 ] );
	assert.ok( Math.abs( await width() - 44 ) < 0.5, String( await width() ) );
	await page.fill( '.cad-import-card .pdf-scale', '1:50' );
	await page.dispatchEvent( '.cad-import-card .pdf-scale', 'change' );
	assert.ok( Math.abs( await width() - 22 ) < 0.3, String( await width() ) );
	await page.fill( '.cad-import-card .pdf-scale', 'nonsense' );
	await page.dispatchEvent( '.cad-import-card .pdf-scale', 'change' );
	assert.equal( await page.evaluate( () => document.querySelector( '.cad-import-card .pdf-scale' ).classList.contains( 'invalid' ) ), true );
	await page.fill( '.cad-import-card .pdf-scale', '1:100' );
	await page.dispatchEvent( '.cad-import-card .pdf-scale', 'change' );
	const names = await page.evaluate( () => [ ...document.querySelectorAll( '.cad-import-card .layer .name' ) ].map( n => n.textContent ) );
	for ( const name of [ 'C-PIT', 'C-TRENCH', 'S-COLS' ] ) assert.ok( names.includes( name ), name );
	await shot( 'pdf-import-card' );
	await page.click( '.cad-import-card .go' );
	await page.waitForFunction( () => window.twin.cadUnderlays.underlays().length === 1 );
	await settle( 500 );
	const u = await underlay();
	assert.equal( u.name, 'S-101' );
	assert.equal( u.params.units, 'mm' );
	assert.equal( u.params.file, 'S-101.pdf' );
	assert.ok( u.drawn[ 'S-COLS' ].pieces >= 8 );
	// As wide on the site as the DXF (44 m), in millimetres.
	const across = await page.evaluate( () => {

		const { min, max } = window.twin.cadUnderlays.underlays()[ 0 ].params.extents;
		return max[ 0 ] - min[ 0 ];

	} );
	assert.ok( Math.abs( across - 44000 ) < 500, String( across ) );
	await shot( 'pdf-imported' );
	const scan = rasterPdf();
	await page.setInputFiles( '#library input[type=file]', { name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from( scan ) } );
	// A scan has no linework: its page is drawn as a picture (pdf.js) and opened in the image import's
	// card, scaled as a scan at the dpi it was drawn at (a letter sheet, 11 in tall: 372 dpi to fit
	// 4096 px), so 1:100 makes it the sheet's size a hundred times over.
	await page.waitForFunction( () => window.twin.imageUnderlays.pending?.fitted, null, { timeout: 30000 } );
	assert.equal( await page.evaluate( () => document.querySelector( '.cad-import-card:not(.image-import-card)' ).hidden ), true );
	const scanned = await page.evaluate( () => window.twin.imageUnderlays.pending );
	assert.equal( scanned.name, 'scan.png' );
	assert.equal( scanned.dpi, 372 );
	assert.deepEqual( [ scanned.width, scanned.height ], [ Math.round( 8.5 * 372 ), Math.round( 11 * 372 ) ] );
	const card = await page.evaluate( () => {

		const c = window.twin.imageUnderlays.card;
		return { by: c.querySelector( 'input[name="image-scale"]:checked' ).value, dpi: c.querySelector( '.dpi' ).value, file: c.querySelector( '.file' ).textContent, hint: c.querySelector( '.scale-hint' ).textContent };

	} );
	assert.equal( card.by, 'scan' );
	assert.equal( card.dpi, '372' );
	assert.match( card.file, /scanned PDF · 215\.9 × 279\.4 mm sheet/ );
	assert.match( card.hint, /^21\.59 × 27\.94 m on the ground/ );
	await shot( 'pdf-scan-card' );
	await page.evaluate( () => window.twin.imageUnderlays.close() );

} );

test( 'draped over a building in the map, its lines stay on the ground beside it in place of climbing its roof', async () => {

	await page.evaluate( () => {

		const { sidebar, cadUnderlays, models } = window.twin;
		sidebar.deselect();
		cadUnderlays.close();
		for ( const entry of cadUnderlays.underlays() ) models.remove( entry );

	} );
	await planView( 0, 0, 30 );
	await importFixture( SITE_DXF, { where: 'origin' } );
	await page.click( '.cad-import-card .go' );
	await page.waitForFunction( () => window.twin.cadUnderlays.underlays().length === 1 );
	await page.waitForFunction( () => window.twin.cadUnderlays.drapeOf( window.twin.cadUnderlays.underlays()[ 0 ] )?.grid );
	// A roof 12 m square, 10 m up, in the map under the drawing's middle (as Google's tiles have).
	await page.evaluate( () => {

		const { scene, cadUnderlays } = window.twin;
		const entry = cadUnderlays.underlays()[ 0 ];
		const job = cadUnderlays.drapeOf( entry );
		const ground = scene.getObjectByName( 'placeholder-ground' );
		const land = ground.children.find( o => o.isMesh );
		const roof = new land.constructor( new land.geometry.constructor( 12, 12 ), land.material );
		roof.name = 'test-roof';
		roof.rotation.x = - Math.PI / 2;
		const middle = new entry.pivot.position.constructor( job.x0 + ( job.nx - 1 ) * job.dx / 2, 0, job.z0 + ( job.nz - 1 ) * job.dz / 2 );
		entry.pivot.localToWorld( middle );
		roof.position.set( middle.x, middle.y + 10, middle.z );
		ground.add( roof );
		roof.updateMatrixWorld( true );

	} );
	// Read again (as sharper tiles load) with the roof there: the roof read, the lines kept down.
	await page.waitForFunction( () => {

		const job = window.twin.cadUnderlays.drapeOf( window.twin.cadUnderlays.underlays()[ 0 ] );
		return job?.done && Math.max( ...job.heights ) > 9;

	}, null, { timeout: 30000 } );
	const drawn = await page.evaluate( () => {

		const entry = window.twin.cadUnderlays.underlays()[ 0 ];
		const data = entry.pivot.children[ 0 ].userData.underlay;
		const job = window.twin.cadUnderlays.drapeOf( entry );
		let low = Infinity, high = - Infinity;
		for ( const layer of data.layers ) {

			const position = layer.lines?.geometry.getAttribute( 'position' );
			for ( let i = 0; i < ( position?.count ?? 0 ); i ++ ) ( low = Math.min( low, position.getY( i ) ), high = Math.max( high, position.getY( i ) ) );

		}

		const middle = [ job.x0 + ( job.nx - 1 ) * job.dx / 2, - ( job.z0 + ( job.nz - 1 ) * job.dz / 2 ) ];
		return { low, high, read: Math.max( ...job.heights ), atMiddle: data.heightAt( ...middle ), atCorner: data.heightAt( job.x0, - job.z0 ) };

	} );
	assert.ok( drawn.read > 9, `the roof was read: ${ drawn.read }` );
	assert.ok( drawn.high - drawn.low < 0.3, `lines between ${ drawn.low } and ${ drawn.high } m` );
	// Clicks and snaps follow the same heights: on the ground under the roof too.
	assert.ok( Math.abs( drawn.atMiddle - drawn.atCorner ) < 0.3, `${ drawn.atMiddle } in the middle, ${ drawn.atCorner } at a corner` );
	await shot( 'draped-beside-a-roof' );
	await page.evaluate( () => {

		const { scene, sidebar, cadUnderlays, models } = window.twin;
		scene.getObjectByName( 'test-roof' ).removeFromParent();
		sidebar.deselect();
		for ( const entry of cadUnderlays.underlays() ) models.remove( entry );

	} );

} );

test( 'a DWG, or a binary DXF, is refused saying what to do', async () => {

	await page.setInputFiles( '#library input[type=file]', { name: 'site.dwg', mimeType: 'application/octet-stream', buffer: Buffer.from( 'AC1032\0\0\0\0' ) } );
	await page.waitForSelector( '#banner:not([hidden])' );
	assert.match( await page.textContent( '#banner' ), /DWG.*Save As.*DXF.*ODA File Converter/ );
	await page.setInputFiles( '#library input[type=file]', join( FIXTURES, 'binary.dxf' ) );
	await page.waitForFunction( () => /binary DXF/.test( document.getElementById( 'banner' ).textContent ) );
	assert.match( await page.textContent( '#banner' ), /ASCII/ );
	assert.equal( await page.evaluate( () => document.querySelector( '.cad-import-card' ).hidden ), true );
	await shot( 'dwg-refused' );
	assert.deepEqual( errors, [] );

} );
