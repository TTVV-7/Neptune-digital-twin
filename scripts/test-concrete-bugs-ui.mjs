// npm run test:concrete-bugs-ui: regressions for bugs found building real concrete jobs in the editor
// (footings, pedestals, anchor rods, dowels and extruded pours), in a real browser against the Vite
// dev server with no Google tiles. Each test loads a small layout away from the twin's own model and
// checks one thing that was wrong: P panel edits that Ctrl+Z didn't take back, anchor rods left
// behind when their pour moved, turned or was deleted, a pedestal's bars through its base plate, cast
// dowels on top of the column's own, an extruded pour with no forms, and the P panel's headings.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5197;
const SHOTS = process.env.TEST_SCREENSHOTS;
// Open ground east of the twin's own model, where nothing else stands.
const AT = [ 1500, 1085 ];

let browser;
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
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.terrain && window.twin.concrete && ! window.twin.layout.loading );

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

// Loads items (east and north from AT, levels above the site point) as the whole layout, nothing
// selected, the library and P panel open.
async function load( items, extras = {} ) {

	const layout = { version: 2, extras, items: items.map( item => ( { up: null, heading: 0, scale: 1, ...item, name: item.name ?? item.params?.label ?? item.kind, east: AT[ 0 ] + ( item.east ?? 0 ), north: AT[ 1 ] + ( item.north ?? 0 ) } ) ) };
	await page.evaluate( async layout => {

		const { sidebar, controls } = window.twin;
		sidebar.cancelDrawing();
		sidebar.deselect();
		controls.setMode( 'fly' );
		await window.twin.layout.replace( layout );
		if ( ! sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();
		const gui = document.querySelector( '.lil-gui.lil-root' );
		if ( gui.style.display === 'none' ) window.dispatchEvent( new KeyboardEvent( 'keydown', { code: 'KeyP' } ) );

	}, layout );
	await frames( 3 );

}

const indexOf = label => page.evaluate( label => window.twin.models.entries.findIndex( e => e.params?.label === label ), label );
const entryOf = label => page.evaluate( label => {

	const e = window.twin.models.entries.find( e => e.params?.label === label );
	return e && { id: e.id, kind: e.kind, east: e.state.east, north: e.state.north, heading: e.state.heading, params: e.params };

}, label );
const select = label => page.evaluate( label => window.twin.sidebar.select( window.twin.models.entries.find( e => e.params?.label === label ) ), label );
const undo = () => page.evaluate( () => window.dispatchEvent( new KeyboardEvent( 'keydown', { code: 'KeyZ', key: 'z', ctrlKey: true, bubbles: true } ) ) );
const redo = () => page.evaluate( () => window.dispatchEvent( new KeyboardEvent( 'keydown', { code: 'KeyY', key: 'y', ctrlKey: true, bubbles: true } ) ) );

// Sets the first showing P panel field whose label starts with `label`, as typing it and leaving.
const setField = ( label, value ) => page.evaluate( ( [ label, value ] ) => {

	const row = [ ...document.querySelectorAll( '.lil-gui.lil-root .lil-controller' ) ].find( c => c.offsetParent && c.querySelector( '.lil-name' )?.textContent.trim().toLowerCase().startsWith( label.toLowerCase() ) );
	if ( ! row ) throw new Error( `no field ${ label }` );
	const select = row.querySelector( 'select' );
	if ( select ) {

		const option = [ ...select.options ].find( o => o.textContent.trim() === value || o.value === String( value ) );
		select.value = option.value;
		select.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		return;

	}

	const box = row.querySelector( 'input[type=checkbox]' );
	if ( box ) {

		box.checked = !! value;
		box.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		return;

	}

	const input = row.querySelector( 'input' );
	input.focus();
	input.value = String( value );
	input.dispatchEvent( new Event( 'input', { bubbles: true } ) );
	input.dispatchEvent( new Event( 'change', { bubbles: true } ) );
	input.blur();

}, [ label, value ] );

const PAD = { name: 'F1', kind: 'footing', id: 'padf1', params: { label: 'F1', shape: 'pad', width: 2.4, length: 2.4, depth: 0.6, levelBy: 'level', bottom: - 1.5, matSize: '20M', topMatAt: 0.3 } };
const PEDESTAL = { name: 'C1', kind: 'column', id: 'pedc1', params: { label: 'C1', width: 0.6, height: 1.2, levelBy: 'footing', on: 'padf1', grout: 0.025, barSize: '20M' } };
const RODS = { name: 'AR1', kind: 'embed', params: { label: 'AR1', size: '1"', pattern: 'grid', embed: 0.45, plateWidth: 0.45, plateLength: 0.45, plateThickness: 0.032, on: 'pedc1' } };

test( 'every P panel edit to a pour, an extruded pour, existing work and anchor rods is a step Ctrl+Z takes back', async () => {

	await load( [ PAD, PEDESTAL, RODS,
		{ kind: 'extrude', east: 10, params: { label: 'TB1', points: [ [ - 1.5, - 1 ], [ 1, - 1 ], [ 1.5, 0 ], [ 1, 1 ], [ - 1.5, 1 ] ], height: 1.1, levelBy: 'level', bottom: - 1.2 } },
		{ kind: 'existing-structure', east: - 10, params: { label: 'EW1', points: [ [ - 2, - 0.15 ], [ 2, - 0.15 ], [ 2, 0.15 ], [ - 2, 0.15 ] ], height: 3 } },
	] );
	for ( const [ label, field, value, key ] of [ [ 'C1', 'height', 2, 'height' ], [ 'F1', 'depth', 0.8, 'depth' ], [ 'TB1', 'height', 1.6, 'height' ], [ 'EW1', 'height', 4, 'height' ], [ 'AR1', 'embed', 0.6, 'embed' ] ] ) {

		await select( label );
		await frames( 2 );
		const was = ( await entryOf( label ) ).params[ key ];
		await setField( field, value );
		await frames( 2 );
		assert.equal( ( await entryOf( label ) ).params[ key ], value, `${ label } ${ key } set` );
		await undo();
		await frames( 2 );
		assert.equal( ( await entryOf( label ) ).params[ key ], was, `${ label } ${ key } back after Ctrl+Z` );
		await redo();
		await frames( 2 );
		assert.equal( ( await entryOf( label ) ).params[ key ], value, `${ label } ${ key } again after Ctrl+Y` );

	}

	assert.deepEqual( errors, [] );

} );

const key = ( code, opts = {} ) => page.evaluate( ( [ code, opts ] ) => window.dispatchEvent( new KeyboardEvent( 'keydown', { code, key: code.replace( 'Key', '' ).toLowerCase(), shiftKey: !! opts.shift, bubbles: true } ) ), [ code, opts ] );
const rounded = v => Math.round( v * 1000 ) / 1000;
// Moves an item by (east, north), as dragging it does.
const shove = ( label, east, north ) => page.evaluate( ( [ label, east, north ] ) => {

	const e = window.twin.models.entries.find( e => e.params?.label === label );
	e.state.east += east;
	e.state.north += north;
	window.twin.models.apply( e );

}, [ label, east, north ] );

test( 'anchor rods move and turn with the pedestal they\'re set in, back with Ctrl+Z, and are deleted with it', async () => {

	// The rods 100 mm east of the pedestal's middle, so turning it swings them round.
	await load( [ PAD, PEDESTAL, { ...RODS, east: 0.1 } ] );
	await select( 'C1' );
	await frames( 2 );
	await key( 'KeyR' );
	await frames( 3 );
	const column = await entryOf( 'C1' );
	const rods = await entryOf( 'AR1' );
	assert.notEqual( column.heading, 0, 'R turned the pedestal' );
	assert.equal( rods.heading, column.heading, 'the rods turned with it' );
	const a = column.heading * Math.PI / 180;
	assert.equal( rounded( rods.east - column.east ), rounded( 0.1 * Math.cos( a ) ), 'the rods swung round its middle (east)' );
	assert.equal( rounded( rods.north - column.north ), rounded( - 0.1 * Math.sin( a ) ), 'the rods swung round its middle (north)' );
	await shot( 'rods-turned-with-pedestal' );

	// Moved: they keep where they stood in it.
	await shove( 'C1', 2, - 1 );
	await frames( 2 );
	const movedRods = await entryOf( 'AR1' );
	assert.equal( rounded( movedRods.east - rods.east ), 2, 'moved east with it' );
	assert.equal( rounded( movedRods.north - rods.north ), - 1, 'moved north with it' );
	await shove( 'C1', - 2, 1 );
	await frames( 2 );

	// Undone, they turn back.
	await undo();
	await frames( 3 );
	assert.equal( ( await entryOf( 'C1' ) ).heading, 0 );
	const back = await entryOf( 'AR1' );
	assert.equal( back.heading, 0, 'the rods turned back' );
	assert.equal( rounded( back.east - column.east ), 0.1, 'and are back where they were' );

	// Rods moved by themselves stay where they're put in it.
	await shove( 'AR1', 0, 0.05 );
	await frames( 2 );
	await select( 'C1' );
	await key( 'KeyR' );
	await frames( 3 );
	const turned = await entryOf( 'AR1' );
	const c = await entryOf( 'C1' );
	const b = c.heading * Math.PI / 180;
	assert.equal( rounded( turned.east - c.east ), rounded( 0.1 * Math.cos( b ) + 0.05 * Math.sin( b ) ) );
	assert.equal( rounded( turned.north - c.north ), rounded( 0.05 * Math.cos( b ) - 0.1 * Math.sin( b ) ) );

	// Deleted with it, and back with it.
	await select( 'C1' );
	await key( 'Delete' );
	await frames( 3 );
	assert.equal( await indexOf( 'C1' ), - 1, 'the pedestal is deleted' );
	assert.equal( await indexOf( 'AR1' ), - 1, 'its anchor rods went with it' );
	await undo();
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.params?.label === 'AR1' ) && window.twin.models.entries.some( e => e.params?.label === 'C1' ) );
	assert.deepEqual( errors, [] );

} );

test( 'a pedestal\'s verticals stop under its top once anchor rods are set in it, and lap above again when they go', async () => {

	await load( [ PAD, PEDESTAL ].map( item => ( { ...item, params: { ...item.params, grout: 0 } } ) ) );
	const topOfBars = () => page.evaluate( () => {

		const e = window.twin.models.entries.find( e => e.params?.label === 'C1' );
		const bars = window.twin.concrete.designOf( e ).rebar.bars.filter( b => b.where.startsWith( 'verticals' ) );
		return Math.max( ...bars.flatMap( b => b.runs.flatMap( run => run.map( p => p[ 1 ] ) ) ) );

	} );
	assert.ok( await topOfBars() > 1.6, 'lapped above, nothing on it' );
	await page.evaluate( async () => {

		const c = window.twin.models.entries.find( e => e.params?.label === 'C1' );
		await window.twin.models.load( { kind: 'embed', name: 'AR1', params: { label: 'AR1', on: c.id }, east: c.state.east, north: c.state.north, heading: 0, up: null } );

	} );
	await frames( 3 );
	assert.ok( Math.abs( await topOfBars() - 1.17 ) < 0.002, 'under its top with rods in it' );
	await shot( 'pedestal-bars-under-rods' );
	await select( 'AR1' );
	await page.evaluate( () => window.dispatchEvent( new KeyboardEvent( 'keydown', { code: 'Delete', key: 'Delete', bubbles: true } ) ) );
	await frames( 3 );
	assert.ok( await topOfBars() > 1.6, 'lapped above again' );
	assert.deepEqual( errors, [] );

} );

test( 'an extruded pour draws its forms, each tier\'s from its own bottom, while formed or poured and the Formwork row is on', async () => {

	const square = h => [ [ - h, - 1 ], [ h, - 1 ], [ h, 1 ], [ - h, 1 ] ];
	await load( [ { kind: 'extrude', params: { label: 'TB2', points: square( 1.5 ), height: 1.5, levelBy: 'level', bottom: 0, stage: 'formed', steps: [ { points: square( 1.5 ), from: 0, to: 0.6 }, { points: [ [ - 0.5, - 0.5 ], [ 0.5, - 0.5 ], [ 0.5, 0.5 ], [ - 0.5, 0.5 ] ], from: 0.6, to: 1.5 } ] } } ] );
	const forms = () => page.evaluate( () => {

		const e = window.twin.models.entries.find( e => e.params?.label === 'TB2' );
		return e.pivot.children[ 0 ].children.filter( c => c.name === 'forms' ).map( g => {

			let top = - Infinity;
			g.traverse( o => {

				if ( ! o.geometry ) return;
				o.geometry.computeBoundingBox();
				top = Math.max( top, o.geometry.boundingBox.max.y + g.position.y );

			} );
			return { from: g.position.y, top: Math.round( top * 100 ) / 100, visible: g.visible, meshes: g.children.length };

		} );

	} );
	const formed = await forms();
	assert.equal( formed.length, 2, 'a set of forms for each tier' );
	assert.deepEqual( formed.map( f => [ f.from, f.top, f.visible ] ), [ [ 0, 0.6, true ], [ 0.6, 1.5, true ] ] );
	assert.ok( formed.every( f => f.meshes > 0 ) );
	await shot( 'extrude-formed' );
	// Hidden with the Show panel's Formwork row, and gone once stripped.
	await page.evaluate( () => window.twin.layers.setLayerShown( 'formwork', false ) );
	assert.ok( ( await forms() ).every( f => ! f.visible ) );
	await page.evaluate( () => window.twin.layers.setLayerShown( 'formwork', true ) );
	await select( 'TB2' );
	await setField( 'show', 'stripped' );
	await frames( 2 );
	assert.equal( ( await forms() ).length, 0 );
	assert.deepEqual( errors, [] );

} );

test( 'each P panel section has one heading: a pour\'s dowel, grout, faces and quantities rows go in theirs', async () => {

	await load( [ PAD, PEDESTAL, RODS,
		{ kind: 'extrude', east: 10, params: { label: 'TB1', points: [ [ - 1.5, - 1 ], [ 1, - 1 ], [ 1.5, 0 ], [ 1, 1 ], [ - 1.5, 1 ] ], height: 1.1, levelBy: 'level', bottom: - 1.2 } },
		{ kind: 'concrete-wall', east: - 10, params: { label: 'W1', points: [ [ - 3, 0 ], [ 3, 0 ] ] } },
		{ kind: 'slab', east: - 10, north: 10, params: { label: 'S1', points: [ [ - 3, - 3 ], [ 3, - 3 ], [ 3, 3 ], [ - 3, 3 ] ] } },
	] );
	for ( const label of [ 'F1', 'C1', 'AR1', 'TB1', 'W1', 'S1' ] ) {

		await select( label );
		await frames( 2 );
		const headings = await page.evaluate( () => [ ...document.querySelectorAll( '.lil-gui.lil-root .panel-section' ) ].filter( h => h.offsetParent ).map( h => h.dataset.name ) );
		assert.ok( headings.length > 2, label );
		assert.deepEqual( headings, [ ...new Set( headings ) ], `${ label }: ${ headings.join( ', ' ) }` );

	}

	// The rows stay with their heading: the pour field under Size, grout under Level.
	await select( 'C1' );
	const under = await page.evaluate( () => {

		const rows = [ ...document.querySelectorAll( '.lil-gui.lil-root .panel-section, .lil-gui.lil-root .lil-controller' ) ].filter( e => e.offsetParent );
		const at = text => rows.findIndex( e => e.classList.contains( 'lil-controller' ) && e.querySelector( '.lil-name' )?.textContent.startsWith( text ) );
		const heading = i => rows.slice( 0, i ).reverse().find( e => e.classList.contains( 'panel-section' ) )?.dataset.name;
		return { pour: heading( at( 'pour (' ) ), grout: heading( at( 'non-shrink grout on top' ) ) };

	} );
	assert.deepEqual( under, { pour: 'Size', grout: 'Level' } );
	await shot( 'panel-headings' );
	assert.deepEqual( errors, [] );

} );

test( 'a pedestal on a new footing calls its dowels cast in, with no adhesive; on existing work, epoxied', async () => {

	await load( [ PAD, PEDESTAL, { name: 'SOG', kind: 'existing-structure', id: 'sog', east: 10, params: { label: 'SOG', points: [ [ - 3, - 3 ], [ 3, - 3 ], [ 3, 3 ], [ - 3, 3 ] ], levelBy: 'level', bottom: - 0.3, height: 0.3 } },
		{ name: 'P2', kind: 'column', east: 10, params: { label: 'P2', width: 0.6, height: 1, levelBy: 'footing', on: 'sog' } } ] );
	const labels = async label => {

		await select( label );
		await frames( 2 );
		return page.evaluate( () => [ ...document.querySelectorAll( '.lil-gui.lil-root .lil-controller' ) ].filter( c => c.offsetParent ).map( c => c.querySelector( '.lil-name' )?.textContent.trim() ).filter( t => /dowel|adhesive/.test( t ) ) );

	};
	const cast = await labels( 'C1' );
	assert.ok( cast.includes( 'cast-in dowels' ) && ! cast.some( t => /epoxied|adhesive/.test( t ) ), cast.join( '; ' ) );
	const drilled = await labels( 'P2' );
	assert.ok( drilled.includes( 'epoxied dowels' ) && drilled.includes( 'adhesive' ), drilled.join( '; ' ) );
	assert.deepEqual( errors, [] );

} );
