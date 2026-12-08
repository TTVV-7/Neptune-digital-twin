// npm run test:cad-layers-ui: drawing layers (src/layers.js's Your layers, cad-layers.js) in a real
// browser against the Vite dev server with no Google tiles (every request that isn't to the local
// server is blocked). + Layer adds one, renamed "Existing services" by a double-click, current; two
// dimensions and a section drawn go on it, by layer; coloured green, the dimensions and the section
// turn green and a red note on it doesn't; off, they're hidden and can't be clicked; locked, click,
// Ctrl+A and a box pass them by, a copy pasted from one goes on no layer, they're greyed, and the
// Locked items count (an item's own lock) is unaffected; a container put on it from the P panel is
// one undo step; deleting it frees what was on it and Undo puts it back; Excavations locked, a pit
// can't be selected; dimensions to 0.01 m say 24.57 m (24.6 m as before by default); saved,
// reloaded and opened by another viewer with the layer off as saved; and a layout from before saves
// the same after a reload, with no cadLayers in it.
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
const PORT = Number( process.env.TEST_VITE_PORT ) || 5218;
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

	await p.waitForFunction( () => window.twin?.sidebar && window.twin.markups && window.twin.sections && window.twin.layers && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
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

async function planView( east = 21, north = 0, halfHeight = 40 ) {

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

async function clickNear( east, north, modifiers = [] ) {

	const { x, y } = await screen( east, north );
	await page.mouse.move( x - 4, y - 4 );
	await page.mouse.move( x + 2, y - 1, { steps: 2 } );
	await settle( 80 );
	for ( const key of modifiers ) await page.keyboard.down( key );
	await page.mouse.down();
	await page.mouse.up();
	for ( const key of modifiers ) await page.keyboard.up( key );
	await settle( 200 );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

async function startTool( name ) {

	await page.keyboard.press( 'Escape' );
	await page.evaluate( key => window.twin.markups.tools[ key ].card.click(), name );
	await settle( 100 );

}

// Everything placed: kind (or library), layer, colour and whether it's drawn.
const placed = () => page.evaluate( () => window.twin.models.entries.filter( e => ! e.placing ).map( e => ( { kind: e.kind ?? e.library, type: e.params?.type, layer: e.layer, colour: e.params?.colour, visible: e.pivot.visible, name: e.state.name } ) ) );
const selection = () => page.evaluate( () => window.twin.sidebar.getSelection().map( e => e.kind ?? e.library ) );
const cad = () => page.evaluate( () => window.twin.layers.drawing );
// A markup's (or section's) line colour and opacity, and its labels' colour and greying.
const looks = which => page.evaluate( which => {

	const entry = window.twin.models.entries.filter( e => e.kind === which.kind && ! e.placing )[ which.index ?? 0 ];
	const content = entry.pivot.children[ 0 ];
	const parts = content.userData.markup ?? content.userData.section;
	const [ material ] = parts.materials;
	return { colour: `#${ material.color.getHexString() }`, opacity: material.opacity };

}, which );

let dims = [];

test( '+ Layer, renamed Existing services and current: two dimensions and a section drawn go on it, by layer', async () => {

	await page.evaluate( async () => {

		const { models, sidebar, layers, legend } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		const { loadLibrary, itemConfig } = await import( '/src/library.js' );
		const library = await loadLibrary();
		await models.load( { kind: 'excavation', params: { width: 10, length: 8, depth: 2, slope: 0, support: 'none' }, east: - 6, north: - 14, up: null, heading: 0 } );
		await models.load( itemConfig( library.find( i => i.id === 'container-20' ), { east: 24, north: - 12, heading: 0 } ) );
		legend.hold( false );
		layers.setOpen( true );

	} );
	// The site in the left of the view, clear of the Show and P panels on the right.
	await planView( 21, 0, 40 );
	await page.click( '#layers .add-layer' );
	await settle( 200 );
	assert.deepEqual( ( await cad() ).layers.map( l => [ l.id, l.name ] ), [ [ 'l1', 'Layer 1' ] ] );
	assert.equal( ( await cad() ).current, 'l1' );
	await page.dblclick( '#layers [data-cad-layer="l1"] .name' );
	await page.fill( '#layers [data-cad-layer="l1"] .rename', 'Existing services' );
	await page.keyboard.press( 'Enter' );
	await settle( 200 );
	assert.equal( ( await cad() ).layers[ 0 ].name, 'Existing services' );
	assert.equal( await page.textContent( '#layers [data-cad-layer="l1"] .name' ), 'Existing services' );

	// Two dimensions along the top, and a section across the site.
	for ( const [ a, b, c ] of [ [ [ - 10, 10 ], [ 10, 10 ], [ 0, 13 ] ], [ [ 14, 4 ], [ 30, 4 ], [ 22, 7 ] ] ] ) {

		await startTool( 'dimension' );
		await clickNear( ...a, [ 'Control' ] );
		await clickNear( ...b, [ 'Control' ] );
		await clickNear( ...c, [ 'Control' ] );

	}

	await page.keyboard.press( 'Escape' );
	await page.evaluate( () => window.twin.sections.tool.card.click() );
	await settle( 150 );
	await clickNear( - 14, - 4, [ 'Control' ] );
	await clickNear( 34, - 4, [ 'Control' ] );
	await clickNear( 10, - 12, [ 'Control' ] );
	await page.keyboard.press( 'Escape' );
	await settle( 300 );
	const all = await placed();
	dims = all.filter( e => e.type === 'dimension' );
	assert.equal( dims.length, 2 );
	for ( const d of dims ) assert.deepEqual( [ d.layer, d.colour ], [ 'l1', 'layer' ] );
	assert.equal( all.find( e => e.kind === 'section' ).layer, 'l1' );
	// The pit and the container were there before: on no layer.
	assert.equal( all.find( e => e.kind === 'excavation' ).layer, null );
	assert.equal( await page.textContent( '#layers [data-cad-layer="l1"] .count' ), '3' );

} );

test( 'coloured green: the dimensions and the section turn green; a red note on it stays red', async () => {

	await page.evaluate( () => window.twin.markups.add( [ { type: 'note', colour: 'red', text: 'Gas main', points: [ { east: 0, north: 0, up: 0 } ] } ], 'add note' ) );
	await settle( 200 );
	await page.keyboard.press( 'Escape' );
	await page.evaluate( () => {

		const input = document.querySelector( '#layers [data-cad-layer="l1"] .colour' );
		input.value = '#34d06b';
		input.dispatchEvent( new Event( 'input', { bubbles: true } ) );

	} );
	await settle( 200 );
	assert.equal( ( await looks( { kind: 'markup', index: 0 } ) ).colour, '#34d06b' );
	assert.equal( ( await looks( { kind: 'markup', index: 1 } ) ).colour, '#34d06b' );
	assert.equal( ( await looks( { kind: 'section' } ) ).colour, '#34d06b' );
	const note = await page.evaluate( () => window.twin.models.entries.find( e => e.params?.type === 'note' ) );
	assert.equal( note.layer, 'l1' );
	assert.equal( ( await looks( { kind: 'markup', index: 2 } ) ).colour, '#ff453a' );
	const labels = await page.evaluate( () => [ ...document.querySelectorAll( '.markup-label' ) ].map( e => [ e.dataset.type, e.style.getPropertyValue( '--colour' ) ] ) );
	assert.deepEqual( labels.filter( ( [ type ] ) => type === 'dimension' ).map( ( [ , c ] ) => c ), [ '#34d06b', '#34d06b' ] );
	assert.deepEqual( labels.filter( ( [ type ] ) => type === 'note' ).map( ( [ , c ] ) => c ), [ '#ff453a' ] );
	await shot( 'layers-panel' );

} );

test( 'off: what is on it is hidden and can\'t be clicked', async () => {

	await page.click( '#layers [data-cad-layer="l1"] .eye' );
	await settle( 200 );
	const all = await placed();
	for ( const e of all.filter( e => e.layer === 'l1' ) ) assert.equal( e.visible, false, `${ e.name } hidden` );
	assert.equal( all.find( e => e.kind === 'excavation' ).visible, true );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	await clickNear( 0, 13 );
	assert.deepEqual( await selection(), [] );
	await page.click( '#layers [data-cad-layer="l1"] .eye' );
	await settle( 200 );
	for ( const e of ( await placed() ).filter( e => e.layer === 'l1' ) ) assert.equal( e.visible, true );
	// On, a click on a dimension's line selects it.
	await clickNear( 0, 13 );
	assert.deepEqual( await selection(), [ 'markup' ] );

} );

test( 'locked: click, Ctrl+A and a box pass them by; a pasted copy goes on no layer; greyed; item locks unaffected', async () => {

	// Copied while it can be: a dimension.
	await page.keyboard.press( 'Control+c' );
	const opacity = ( await looks( { kind: 'markup', index: 0 } ) ).opacity;
	await page.click( '#layers [data-cad-layer="l1"] .lock' );
	await settle( 200 );
	assert.equal( ( await cad() ).layers[ 0 ].locked, true );
	// What was selected on it is let go.
	assert.deepEqual( await selection(), [] );
	await clickNear( 0, 13 );
	assert.deepEqual( await selection(), [] );
	await page.keyboard.press( 'Control+a' );
	await settle( 200 );
	assert.deepEqual( ( await selection() ).sort(), [ 'container-20', 'excavation' ] );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	// A box round everything, in box mode.
	await page.evaluate( () => window.twin.sidebar.setBoxMode( true ) );
	const from = await screen( - 14, 22 );
	const to = await screen( 34, - 22 );
	await page.mouse.move( from.x, from.y );
	await page.mouse.down();
	await page.mouse.move( to.x, to.y, { steps: 8 } );
	await page.mouse.up();
	await settle( 200 );
	await page.evaluate( () => window.twin.sidebar.setBoxMode( false ) );
	assert.deepEqual( ( await selection() ).sort(), [ 'container-20', 'excavation' ] );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	// Greyed: its lines and labels at 60 %.
	const greyed = await looks( { kind: 'markup', index: 0 } );
	assert.ok( Math.abs( greyed.opacity - opacity * 0.6 ) < 1e-6, `greyed ${ greyed.opacity } of ${ opacity }` );
	assert.ok( await page.evaluate( () => [ ...document.querySelectorAll( '.markup-label[data-type=dimension]' ) ].every( e => e.classList.contains( 'greyed' ) ) ) );
	// The copy pasted goes on no layer, selectable; the ones on the layer stay where they were.
	const before = await page.evaluate( () => window.twin.models.entries.filter( e => e.layer === 'l1' ).map( e => [ e.state.east, e.state.north ] ) );
	await page.evaluate( () => window.twin.sidebar.paste() );
	await settle( 500 );
	const pasted = ( await placed() ).filter( e => e.type === 'dimension' );
	assert.equal( pasted.length, 3 );
	assert.equal( pasted.filter( e => e.layer === null ).length, 1 );
	assert.deepEqual( await selection(), [ 'markup' ] );
	assert.deepEqual( await page.evaluate( () => window.twin.models.entries.filter( e => e.layer === 'l1' ).map( e => [ e.state.east, e.state.north ] ) ), before );
	await page.keyboard.press( 'Delete' );
	await settle( 200 );
	// An item's own lock is something else: none here.
	assert.equal( await page.evaluate( () => document.querySelector( '#layers .locked-items' ).hidden ), true );
	await shot( 'layer-locked' );
	await page.click( '#layers [data-cad-layer="l1"] .lock' );
	await settle( 200 );
	assert.equal( ( await looks( { kind: 'markup', index: 0 } ) ).opacity, opacity );

} );

test( 'a container put on the layer from the P panel, as one undo step', async () => {

	await page.evaluate( () => window.twin.sidebar.select( window.twin.models.entries.find( e => e.library === 'container-20' ) ) );
	await settle( 300 );
	const chose = await page.evaluate( () => {

		// The container's folder in the P panel, and its layer dropdown.
		const entry = window.twin.models.entries.find( e => e.library === 'container-20' );
		const folder = window.twin.panel.gui.folders.find( f => f._title === entry.state.name && ! f._closed );
		const controller = folder.controllers.find( c => c.property === 'layer' );
		const options = [ ...controller.domElement.querySelectorAll( 'option' ) ].map( o => o.textContent );
		controller.setValue( 'l1' );
		return options;

	} );
	assert.deepEqual( chose, [ 'no layer', 'Existing services' ] );
	await settle( 200 );
	const layerOf = () => page.evaluate( () => window.twin.models.entries.find( e => e.library === 'container-20' ).layer );
	assert.equal( await layerOf(), 'l1' );
	await page.keyboard.press( 'Control+z' );
	await settle( 200 );
	assert.equal( await layerOf(), null );
	await page.keyboard.press( 'Control+Shift+z' );
	await settle( 200 );
	assert.equal( await layerOf(), 'l1' );

} );

test( 'deleting the layer frees what was on it; Undo brings it all back', async () => {

	await page.evaluate( () => window.twin.sidebar.deselect() );
	await page.click( '#layers [data-cad-layer="l1"] .delete' );
	await settle( 300 );
	assert.deepEqual( ( await cad() ).layers, [] );
	assert.equal( ( await cad() ).current, null );
	assert.ok( ( await placed() ).every( e => e.layer === null ) );
	// By layer on no layer: white.
	assert.equal( ( await looks( { kind: 'markup', index: 0 } ) ).colour, '#f4f7fa' );
	await page.keyboard.press( 'Control+z' );
	await settle( 300 );
	assert.equal( ( await cad() ).layers[ 0 ].name, 'Existing services' );
	assert.equal( ( await placed() ).filter( e => e.layer === 'l1' ).length, 5 );
	assert.equal( ( await looks( { kind: 'markup', index: 0 } ) ).colour, '#34d06b' );

} );

test( 'Excavations locked in the Show panel: the pit can\'t be selected', async () => {

	await page.click( '#layers [data-lock="kind:excavation"]' );
	await settle( 200 );
	await clickNear( - 6, - 14 );
	assert.deepEqual( await selection(), [] );
	await page.keyboard.press( 'Control+a' );
	await settle( 200 );
	assert.ok( ! ( await selection() ).includes( 'excavation' ) );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	await shot( 'layers-kind-locked' );
	await page.click( '#layers [data-lock="kind:excavation"]' );
	await settle( 200 );
	await clickNear( - 6, - 14 );
	assert.deepEqual( await selection(), [ 'excavation' ] );
	await page.evaluate( () => window.twin.sidebar.deselect() );

} );

test( 'dimensions to 0.01 m: 24.57 m; to 0.1 m as before, 24.6 m', async () => {

	await page.evaluate( () => window.twin.markups.add( [ { type: 'dimension', offset: 2, points: [ { east: - 10, north: 18, up: 0 }, { east: 14.567, north: 18, up: 0 } ] } ], 'add dimension' ) );
	await settle( 300 );
	const text = () => page.evaluate( () => [ ...document.querySelectorAll( '.markup-label[data-type=dimension]' ) ].map( e => e.textContent ) );
	assert.ok( ( await text() ).includes( '24.6 m' ), ( await text() ).join() );
	await page.selectOption( '#layers .precision', '0.01' );
	await settle( 300 );
	assert.ok( ( await text() ).includes( '24.57 m' ), ( await text() ).join() );
	assert.equal( ( await cad() ).precision, 0.01 );
	await shot( 'layers-precision' );

} );

test( 'saved with the project; back after a reload, and another viewer sees the layer off as saved', async () => {

	await page.click( '#layers [data-cad-layer="l1"] .eye' );
	await settle( 800 );
	const data = await page.evaluate( () => window.twin.layout.getData() );
	assert.deepEqual( data.extras.cadLayers, { layers: [ { id: 'l1', name: 'Existing services', colour: '#34d06b', shown: false } ], current: 'l1', precision: 0.01 } );
	// The two dimensions, the section, the note, the container and the dimension added since.
	assert.equal( data.items.filter( i => i.layer === 'l1' ).length, 6 );
	const saved = JSON.stringify( data );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing ).length === n, data.items.length, { timeout: 30000 } );
	await settle( 1000 );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );
	assert.ok( ( await placed() ).filter( e => e.layer === 'l1' ).every( e => ! e.visible ) );
	// Another viewer (a browser of their own) opening the project: the layer is off for them too.
	const other = await browser.newContext( { viewport: { width: 1200, height: 800 } } );
	await other.route( '**/*', route => route.request().url().startsWith( base ) ? route.continue() : route.abort() );
	const viewer = await other.newPage();
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await viewer.addInitScript( () => { window.WD_TOOL = 'all'; } );
	await viewer.goto( `${ base }/?prompt` );
	await viewer.click( '#skip' );
	await ready( viewer );
	await viewer.evaluate( value => window.twin.layout.replace( value ), data );
	await viewer.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing ).length === n, data.items.length, { timeout: 30000 } );
	await viewer.waitForTimeout( 800 );
	const shown = await viewer.evaluate( () => window.twin.models.entries.filter( e => e.layer === 'l1' ).map( e => e.pivot.visible ) );
	assert.deepEqual( shown, [ false, false, false, false, false, false ] );
	await other.close();

} );

test( 'a layout from before saves the same after a reload, with no drawing layers in it', async () => {

	const old = [
		{ name: 'Excavation', kind: 'excavation', params: { width: 16, length: 14, depth: 3, slope: 0, support: 'none' }, east: 0, north: 0, up: null, heading: 0, scale: 1 },
		{ name: 'Dimension', kind: 'markup', params: { type: 'dimension', points: [ [ - 10, 0, 0 ], [ 10, 0, 0 ] ], colour: 'white', text: '', offset: 9.5, vertical: false }, east: 0, north: 20, up: 0, heading: 0, scale: 1 },
		{ name: 'Laydown A', kind: 'laydown', params: { label: 'Laydown A', colour: '#ffd60a', width: 20, length: 15, note: '' }, east: 30, north: 0, up: null, heading: 0, scale: 1 },
	];
	assert.equal( await page.evaluate( items => window.twin.layout.replace( items ), old ), 0 );
	await page.waitForFunction( () => window.twin.layout.getData().items?.length === 3, null, { timeout: 30000 } );
	await settle( 1000 );
	const saved = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) );
	assert.ok( ! saved.includes( 'cadLayers' ) && ! saved.includes( '"layer"' ), saved );
	for ( const item of old ) assert.ok( saved.includes( JSON.stringify( item.params ) ), `${ item.name } saved as it was: ${ saved }` );
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'laydown' ), null, { timeout: 30000 } );
	await settle( 1000 );
	assert.equal( await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ) ), saved );
	assert.deepEqual( errors, [] );

} );
