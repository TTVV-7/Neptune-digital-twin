// npm run test:transform-ui: the edit tools (src/transform-tool.js, the selection toolbar's Precise)
// in a real browser against the Vite dev server with no Google tiles. In plan view, with two 20 ft
// containers A (0, 0) and B (8, 1):
// - Move: A's corner picked, then B's: A lands corner on corner, exactly; one undo puts it back.
// - Move typed: a base picked, "3.5" typed toward the pointer: exactly 3.5 m east.
// - Copy: two copies from one base, each where it was picked.
// - Rotate: about A's corner by a typed 90°: its heading and where it is, exactly.
// - Mirror (kept): a copy mirrored in a north-south line, the original left.
// - Array: a row of three copies 3 m apart east.
// - Array spacing: starts at the item's size along the row plus a small gap, follows which way until
//   it's typed; in feet and inches too; and on the C32 pedestals' pours.
// - Units: feet and inches on the clearances, typed there too.
// - Survey grid: UTM against PROJ, tied to a control point, a site grid; DXF on the grid.
// - Keep: a distance locked on the clearance is kept when the other moves.
// - Offset: a pit's floor out 0.5 m (a rectangle and an outline), and an outline mirrored point by
//   point.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev
// server that's already running (started without a Maps key); TEST_SCREENSHOTS=<folder> saves
// pictures.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5217;
const SHOTS = process.env.TEST_SCREENSHOTS;

let browser;
let context;
let vite;
let page;
let base;
const errors = [];

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	base = process.env.TEST_BASE;
	if ( ! base ) {

		vite = await startVite( PORT );
		base = vite.base;

	}

	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	context = await browser.newContext( { viewport: { width: 1280, height: 800 } } );
	await context.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.transform && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( page );
	await page.evaluate( () => window.twin.layout.clear() );
	await page.evaluate( () => {

		// Closed: the library would cover the containers' west side.
		if ( window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

const settle = ( ms = 250 ) => page.waitForTimeout( ms );
const near = ( a, b, what, tol = 2e-3 ) => assert.ok( Math.abs( a - b ) < tol, `${ what }: ${ a } is not ${ b }` );

async function screen( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

async function clickAt( east, north ) {

	const at = await screen( east, north );
	await page.mouse.move( at.x - 8, at.y - 6 );
	await page.mouse.move( at.x, at.y, { steps: 3 } );
	await page.mouse.click( at.x, at.y );
	await settle( 120 );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// The two containers (and anything else taken away), A selected, in plan view; their
// corners as the snaps see them.
async function setUp( { select = 'A' } = {} ) {

	await page.evaluate( () => window.twin.transform.stop() );
	await page.keyboard.press( 'Escape' );
	const out = await page.evaluate( async select => {

		const { sidebar, models, planView } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		const { loadLibrary, itemConfig } = await import( '/src/library.js' );
		const library = await loadLibrary();
		const item = library.find( i => i.id === 'container-20' );
		const a = await models.load( itemConfig( item, { east: 0, north: 0, heading: 0 } ) );
		// (East 8: clear of the Show panel and the controls, bottom right.)
		const b = await models.load( itemConfig( item, { east: 8, north: 1, heading: 0 } ) );
		a.state.name = 'A';
		b.state.name = 'B';
		models.apply( a );
		models.apply( b );
		planView.exit();
		planView.enter( { east: 6, north: 0, halfHeight: 12 } );
		await new Promise( resolve => setTimeout( resolve, 500 ) );
		if ( select ) sidebar.select( models.entries.find( e => e.state.name === select ) );
		const corners = name => window.twin.snaps.candidates().points.filter( p => p.kind === 'end' && p.of === name ).map( p => p.at );
		return { a: corners( 'A' ), b: corners( 'B' ) };

	}, select );
	await settle( 300 );
	return out;

}

const stateOf = name => page.evaluate( name => {

	const e = window.twin.models.entries.find( x => x.state.name === name );
	return e && { east: e.state.east, north: e.state.north, heading: e.state.heading };

}, name );

const all = () => page.evaluate( () => window.twin.models.entries.map( e => ( { name: e.state.name, east: e.state.east, north: e.state.north, heading: e.state.heading, kind: e.kind ?? null, params: e.params ?? null } ) ) );

const start = op => page.evaluate( op => window.twin.transform.start( op ), op );
const active = () => page.evaluate( () => window.twin.transform.active );

const minOf = ( list, i ) => Math.min( ...list.map( p => p[ i ] ) );
const maxOf = ( list, i ) => Math.max( ...list.map( p => p[ i ] ) );

test( 'the Precise button opens the edit tools', async () => {

	await setUp();
	await page.evaluate( () => window.twin.sidebar.update?.() );
	await settle( 300 );
	const button = page.locator( 'button.precise' );
	await button.waitFor( { state: 'visible', timeout: 5000 } );
	await button.click();
	const items = await page.locator( '.transform-menu:not([hidden]) button:not([hidden])' ).allTextContents();
	assert.deepEqual( items, [ 'Move', 'Copy', 'Rotate', 'Mirror', 'Array', 'Sketch on a face', 'Dimension it' ] );
	await page.locator( '.transform-menu button[data-op="move"]' ).click();
	assert.equal( ( await active() ).op, 'move' );
	assert.match( await page.locator( '.transform-card .hint' ).textContent(), /base point/ );
	await shot( 'transform-menu' );
	await page.keyboard.press( 'Escape' );
	assert.equal( await active(), null );

} );

test( 'move: corner to corner, exactly, and one undo puts it back', async () => {

	const { a, b } = await setUp();
	const from = [ maxOf( a, 0 ), maxOf( a, 1 ) ]; // A's north-east corner
	const to = [ minOf( b, 0 ), minOf( b, 1 ) ]; // B's south-west corner
	assert.ok( await start( 'move' ) );
	await clickAt( from[ 0 ] + 0.1, from[ 1 ] - 0.1 );
	assert.equal( ( await active() ).step, 1 );
	await clickAt( to[ 0 ] - 0.1, to[ 1 ] + 0.1 );
	await settle( 200 );
	assert.equal( await active(), null );
	const s = await stateOf( 'A' );
	near( s.east, to[ 0 ] - from[ 0 ], 'east' );
	near( s.north, to[ 1 ] - from[ 1 ], 'north' );
	await shot( 'transform-move' );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 150 );
	const back = await stateOf( 'A' );
	near( back.east, 0, 'east after undo' );
	near( back.north, 0, 'north after undo' );

} );

test( 'move typed: "3.5" toward the pointer moves it exactly 3.5 m', async () => {

	const { a } = await setUp();
	assert.ok( await start( 'move' ) );
	await clickAt( maxOf( a, 0 ) + 0.1, maxOf( a, 1 ) - 0.1 );
	const east = await screen( 6, 3.04 );
	await page.mouse.move( east.x, east.y, { steps: 4 } );
	await page.keyboard.type( '3.5' );
	assert.match( await page.locator( '.transform-card .typed' ).textContent(), /3\.5/ );
	await page.keyboard.press( 'Enter' );
	await settle( 200 );
	const s = await stateOf( 'A' );
	near( s.east, 3.5, 'east' );
	near( s.north, 0, 'north' );

} );

test( 'copy: two copies from one base, each where it was picked', async () => {

	const { a } = await setUp();
	const base = [ minOf( a, 0 ), minOf( a, 1 ) ]; // A's south-west corner
	assert.ok( await start( 'copy' ) );
	await clickAt( base[ 0 ] - 0.1, base[ 1 ] + 0.1 );
	// Typed: 4 m east, then @0,-8 (8 m south).
	const pointer = await screen( 6, - 2 );
	await page.mouse.move( pointer.x, pointer.y, { steps: 3 } );
	await page.keyboard.type( '@4,0' );
	await page.keyboard.press( 'Enter' );
	await settle( 600 );
	await page.keyboard.type( '@0,-8' );
	await page.keyboard.press( 'Enter' );
	await settle( 600 );
	assert.equal( ( await active() )?.copies, 2 );
	await page.keyboard.press( 'Escape' );
	const containers = ( await all() ).filter( e => e.name !== 'B' );
	assert.equal( containers.length, 3 );
	const spots = containers.map( c => `${ c.east.toFixed( 3 ) },${ c.north.toFixed( 3 ) }` ).sort();
	assert.deepEqual( spots, [ '0.000,-8.000', '0.000,0.000', '4.000,0.000' ].sort() );

} );

test( 'rotate: 90° typed, about A\'s corner', async () => {

	const { a } = await setUp();
	const pivot = [ maxOf( a, 0 ), minOf( a, 1 ) ]; // A's south-east corner
	assert.ok( await start( 'rotate' ) );
	await clickAt( pivot[ 0 ] + 0.1, pivot[ 1 ] - 0.1 );
	assert.equal( ( await active() ).step, 1 );
	await page.keyboard.type( '90' );
	await page.keyboard.press( 'Enter' );
	await settle( 200 );
	const s = await stateOf( 'A' );
	near( s.heading, 90, 'heading' );
	// The middle, (0, 0), turned 90° clockwise about the pivot.
	const [ pe, pn ] = pivot;
	near( s.east, pe + ( 0 - pn ), 'east' );
	near( s.north, pn - ( 0 - pe ), 'north' );

} );

test( 'mirror kept: a mirrored copy over a north-south line, the original left', async () => {

	await setUp();
	await page.evaluate( () => window.twin.snaps.on || null );
	assert.ok( await start( 'mirror' ) );
	await page.locator( '.transform-card .keep-original input' ).check();
	// A line at east 6 (Ctrl: no snaps).
	await page.keyboard.down( 'Control' );
	await clickAt( 6, - 9 );
	await clickAt( 6, 9 );
	await page.keyboard.up( 'Control' );
	await settle( 800 );
	const containers = ( await all() ).filter( e => e.name !== 'B' );
	assert.equal( containers.length, 2, JSON.stringify( containers ) );
	const copy = containers.find( c => c.east > 6 );
	assert.ok( copy, 'a copy east of the line' );
	near( copy.north, 0, 'copy north', 0.05 );
	near( copy.east, 12, 'copy east', 0.05 );
	const original = await stateOf( 'A' );
	near( original.east, 0, 'original east' );

} );

test( 'array: three copies in a row, 3 m apart east', async () => {

	await setUp();
	assert.ok( await start( 'array' ) );
	const form = page.locator( '.transform-card .array-form' );
	await form.locator( 'input[name="count"]' ).fill( '3' );
	await form.locator( 'input[name="spacing"]' ).fill( '3' );
	await form.locator( 'select[name="dir"]' ).selectOption( 'east' );
	await form.locator( 'button[type="submit"]' ).click();
	await settle( 900 );
	assert.equal( await active(), null );
	const easts = ( await all() ).filter( e => e.name !== 'B' ).map( e => e.east ).sort( ( x, y ) => x - y );
	assert.deepEqual( easts, [ 0, 3, 6, 9 ] );

} );

test( 'array spacing: the item\'s own size and a small gap, following which way until it\'s typed', async () => {

	const { a } = await setUp();
	const wide = maxOf( a, 0 ) - minOf( a, 0 ), long = maxOf( a, 1 ) - minOf( a, 1 );
	assert.ok( await start( 'array' ) );
	const form = page.locator( '.transform-card .array-form' );
	const spacing = form.locator( 'input[name="spacing"]' );
	const dir = form.locator( 'select[name="dir"]' );
	const fits = async ( size, what ) => {

		const value = Number( await spacing.inputValue() );
		assert.ok( value >= size + 0.1 && value <= size + 0.55, `${ what }: ${ value } for ${ size }` );

	};

	await fits( wide, 'east' );
	await shot( 'array-spacing' );
	await dir.selectOption( 'north' );
	await fits( long, 'north' );
	await dir.selectOption( 'angle' );
	await form.locator( 'input[name="bearing"]' ).fill( '90' );
	await fits( wide, 'bearing 90' );
	// Typed: it stays, whichever way. Emptied: back to the item's own.
	await spacing.fill( '4' );
	await dir.selectOption( 'north' );
	assert.equal( await spacing.inputValue(), '4' );
	await spacing.fill( '' );
	await dir.selectOption( 'east' );
	await fits( wide, 'emptied' );
	// Made as it stands: none over the one beside it.
	await form.locator( 'button[type="submit"]' ).click();
	await settle( 900 );
	const easts = ( await all() ).filter( e => e.name !== 'B' ).map( e => e.east ).sort( ( x, y ) => x - y );
	assert.equal( easts.length, 4 );
	for ( let i = 1; i < easts.length; i ++ ) assert.ok( easts[ i ] - easts[ i - 1 ] >= wide + 0.099, JSON.stringify( easts ) );

	// Turned 90°: east is its long way, its front its long way too.
	await setUp();
	await page.evaluate( () => {

		const { models } = window.twin;
		const e = models.entries.find( x => x.state.name === 'A' );
		e.state.heading = 90;
		models.apply( e );

	} );
	await settle( 200 );
	assert.ok( await start( 'array' ) );
	await fits( long, 'turned, east' );
	await dir.selectOption( 'right' );
	await fits( wide, 'turned, its right' );
	await page.evaluate( () => window.twin.transform.stop() );

} );

test( 'array spacing in feet and inches, and changed with the units', async () => {

	const { a } = await setUp();
	const wide = maxOf( a, 0 ) - minOf( a, 0 );
	assert.ok( await start( 'array' ) );
	const form = page.locator( '.transform-card .array-form' );
	const spacing = form.locator( 'input[name="spacing"]' );
	await form.locator( 'select[name="dir"]' ).selectOption( 'east' );
	try {

		await page.click( '#units-toggle' );
		const text = await spacing.inputValue();
		const found = text.match( /^(\d+)'-(\d+)"$/ );
		assert.ok( found, `whole inches: ${ text }` );
		const metres = Number( found[ 1 ] ) * 0.3048 + Number( found[ 2 ] ) * 0.0254;
		assert.ok( metres >= wide + 0.1 && metres <= wide + 0.55, `${ text } for ${ wide }` );
		assert.match( await form.locator( 'label:has(input[name="spacing"])' ).textContent(), /ft/ );
		// A typed one is the same length in the other units.
		await spacing.fill( '10' );
		await page.click( '#units-toggle' );
		assert.equal( await spacing.inputValue(), '3.048' );
		await form.locator( 'input[name="count"]' ).fill( '1' );
		await form.locator( 'button[type="submit"]' ).click();
		await settle( 700 );
		const easts = ( await all() ).filter( e => e.name !== 'B' ).map( e => e.east ).sort( ( x, y ) => x - y );
		assert.deepEqual( easts, [ 0, 3.048 ] );

	} finally {

		if ( await page.textContent( '#units-toggle' ) === 'ft-in' ) await page.click( '#units-toggle' );

	}

} );

test( 'array spacing on the C32 pedestals: every pour clears its own copy', async () => {

	await setUp( { select: null } );
	const items = JSON.parse( readFileSync( new URL( './fixtures/c32-pedestals.json', import.meta.url ), 'utf8' ) );
	const names = await page.evaluate( async items => {

		const { models } = window.twin;
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		for ( const item of items ) await models.load( item );
		return models.entries.filter( e => e.kind === 'extrude' ).map( e => e.state.name );

	}, items.items ?? items );
	assert.ok( names.length > 1, JSON.stringify( names ) );
	const form = page.locator( '.transform-card .array-form' );
	for ( const name of names ) {

		await page.evaluate( name => {

			const { sidebar, models } = window.twin;
			sidebar.deselect();
			sidebar.select( models.entries.find( e => e.state.name === name ) );

		}, name );
		await settle( 100 );
		assert.ok( await start( 'array' ), name );
		await form.locator( 'select[name="dir"]' ).selectOption( 'east' );
		const width = await page.evaluate( name => {

			// Its own outline, turned by its heading.
			const e = window.twin.models.entries.find( x => x.state.name === name );
			const r = e.state.heading * Math.PI / 180;
			const easts = e.params.points.map( ( [ u, v ] ) => u * Math.cos( r ) + v * Math.sin( r ) );
			return Math.max( ...easts ) - Math.min( ...easts );

		}, name );
		const value = Number( await form.locator( 'input[name="spacing"]' ).inputValue() );
		assert.ok( value >= width + 0.1 - 1e-6 && value <= width + 0.55, `${ name }: ${ value } for ${ width }` );
		await page.evaluate( () => window.twin.transform.stop() );

	}

} );

test( 'offset: a pit\'s floor out 0.5 m, as a rectangle and as an outline; an outline mirrored point by point', async () => {

	await setUp( { select: null } );
	const ids = await page.evaluate( async () => {

		const { models, sidebar } = window.twin;
		const rect = await models.load( { kind: 'excavation', east: 0, north: - 8, heading: 0, params: { width: 6, length: 4, depth: 1.5 } } );
		const outline = await models.load( { kind: 'excavation', east: 0, north: 8, heading: 0, params: { points: [ [ - 3, - 2 ], [ 3, - 2 ], [ 3, 0 ], [ 0, 0 ], [ 0, 2 ], [ - 3, 2 ] ], depth: 1.5 } } );
		rect.state.name = 'R';
		outline.state.name = 'L';
		sidebar.select( rect );
		return { rect: models.entries.indexOf( rect ), outline: models.entries.indexOf( outline ) };

	} );
	assert.ok( ids.rect >= 0 && ids.outline >= 0 );
	assert.ok( await start( 'offset' ) );
	await page.locator( '.transform-card .offset-form input[name="distance"]' ).fill( '0.5' );
	await page.locator( '.transform-card .offset-form button[type="submit"]' ).click();
	await settle( 300 );
	const r = ( await all() ).find( e => e.name === 'R' );
	assert.deepEqual( [ r.params.width, r.params.length ], [ 7, 5 ] );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 150 );
	assert.deepEqual( await page.evaluate( () => {

		const e = window.twin.models.entries.find( x => x.state.name === 'R' );
		return [ e.params.width, e.params.length ];

	} ), [ 6, 4 ] );

	await page.evaluate( () => window.twin.sidebar.select( window.twin.models.entries.find( x => x.state.name === 'L' ) ) );
	assert.ok( await start( 'offset' ) );
	await page.locator( '.transform-card .offset-form input[name="distance"]' ).fill( '0.5' );
	await page.locator( '.transform-card .offset-form button[type="submit"]' ).click();
	await settle( 300 );
	const l = ( await all() ).find( e => e.name === 'L' );
	assert.deepEqual( l.params.points, [ [ - 3.5, - 2.5 ], [ 3.5, - 2.5 ], [ 3.5, 0.5 ], [ 0.5, 0.5 ], [ 0.5, 2.5 ], [ - 3.5, 2.5 ] ] );

	// Mirrored in place (not kept) over the north-south line through its middle: the notch on the
	// other side.
	assert.ok( await start( 'mirror' ) );
	await page.keyboard.down( 'Control' );
	await clickAt( 0, 4 );
	await clickAt( 0, 12 );
	await page.keyboard.up( 'Control' );
	await settle( 300 );
	const m = ( await all() ).find( e => e.name === 'L' );
	near( m.east, 0, 'mirrored east', 0.05 );
	const xs = m.params.points.map( p => p[ 0 ] );
	near( Math.min( ...xs ), - 3.5, 'min u', 0.05 );
	near( Math.max( ...xs ), 3.5, 'max u', 0.05 );
	// The notch's corner (0.5, 0.5) is now at (-0.5, 0.5).
	assert.ok( m.params.points.some( ( [ u, v ] ) => Math.abs( u + 0.5 ) < 0.05 && Math.abs( v - 0.5 ) < 0.05 ), JSON.stringify( m.params.points ) );
	await shot( 'transform-offset-mirror' );

} );

test( 'a kept distance: locked on the clearance, it moves to stay that far when the other moves', async () => {

	await setUp();
	await settle( 500 );
	const shown = await page.evaluate( () => window.twin.sidebar.handles.clearances() );
	const right = shown.find( c => c.side === 'right' && c.of === 'B' );
	assert.ok( right, `right clearance to B: ${ JSON.stringify( shown ) }` );
	await page.click( '.handles .clearance[data-side="right"] .keep' );
	await settle( 200 );
	assert.equal( ( await page.evaluate( () => window.twin.sidebar.handles.clearances() ) ).find( c => c.side === 'right' ).kept, true );
	const saved = await page.evaluate( () => {

		const { models } = window.twin;
		const a = models.entries.find( e => e.state.name === 'A' );
		return models.toConfig( a ).keep;

	} );
	assert.equal( saved.length, 1 );
	assert.equal( saved[ 0 ].side, 'right' );
	near( saved[ 0 ].distance, right.distance, 'kept distance' );
	await shot( 'transform-kept' );
	// B moved 2 m east and 0.5 m north: A follows east only (out from its right side).
	await page.evaluate( () => {

		const { models } = window.twin;
		const b = models.entries.find( e => e.state.name === 'B' );
		b.state.east += 2;
		b.state.north += 0.5;
		models.apply( b );

	} );
	await settle( 200 );
	let a = await stateOf( 'A' );
	near( a.east, 2, 'A followed east' );
	near( a.north, 0, 'A stayed north' );
	// A moved by hand 1 m west: it keeps the new distance from then on.
	await page.evaluate( () => {

		const { models } = window.twin;
		const e = models.entries.find( x => x.state.name === 'A' );
		e.state.east -= 1;
		models.apply( e );

	} );
	await settle( 200 );
	near( ( await page.evaluate( () => window.twin.models.entries.find( e => e.state.name === 'A' ).keep[ 0 ].distance ) ), right.distance + 1, 'new kept distance' );
	// Unlocked: B moves, A stays.
	await page.click( '.handles .clearance[data-side="right"] .keep' );
	await settle( 100 );
	assert.equal( await page.evaluate( () => window.twin.models.entries.find( e => e.state.name === 'A' ).keep ), null );
	await page.evaluate( () => {

		const { models } = window.twin;
		const b = models.entries.find( e => e.state.name === 'B' );
		b.state.east += 3;
		models.apply( b );

	} );
	await settle( 200 );
	a = await stateOf( 'A' );
	near( a.east, 1, 'A stayed' );

} );

test( 'feet and inches: shown on the clearances, and typed there', async () => {

	await setUp();
	await page.click( '#units-toggle' );
	assert.equal( await page.textContent( '#units-toggle' ), 'ft-in' );
	await settle( 400 );
	const label = page.locator( '.handles .clearance[data-side="right"] .value' );
	assert.match( await label.textContent(), /^\d+'-[\d /]+"$/ );
	await page.click( '.handles .clearance[data-side="right"] .value' );
	const input = page.locator( '.handles .clearance-input' );
	await input.fill( '10\' 6"' );
	await input.press( 'Enter' );
	await settle( 400 );
	const right = ( await page.evaluate( () => window.twin.sidebar.handles.clearances() ) ).find( c => c.side === 'right' );
	near( right.distance, 3.2004, 'right clearance 10\' 6"' );
	assert.equal( await label.textContent(), '10\'-6"' );
	await shot( 'units-imperial' );
	await page.click( '#units-toggle' );
	assert.equal( await page.textContent( '#units-toggle' ), 'm' );
	await settle( 300 );
	assert.equal( await label.textContent(), '3.200' );

} );

test( 'Export DXF: the plan, the containers on EQUIPMENT with their names', async () => {

	await setUp();
	const out = await page.evaluate( () => window.twin.planExport.exportNow() );
	assert.ok( out.counts.polylines >= 2, JSON.stringify( out.counts ) );
	assert.match( out.text, /\r\nEQUIPMENT\r\n/ );
	assert.match( out.text, /\r\n1\r\nA\r\n/ );
	assert.equal( out.units, 'm' );
	assert.ok( await page.locator( '#library .export-dxf' ).count() );

} );

test( 'Dimension it: A\'s size squared to it and its clearance to B, as dimension markups; one undo', async () => {

	const { a, b } = await setUp();
	const width = maxOf( a, 0 ) - minOf( a, 0 ), length = maxOf( a, 1 ) - minOf( a, 1 );
	await page.evaluate( () => window.twin.sidebar.update?.() );
	await settle( 300 );
	await page.locator( 'button.precise' ).click();
	await page.locator( '.transform-menu button[data-op="dimension"]' ).click();
	await settle( 500 );
	const dims = await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'markup' && e.params.type === 'dimension' ).map( e => {

		const [ p, q ] = e.params.points;
		return Math.round( Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) * 1000 ) / 1000;

	} ) );
	assert.ok( dims.length >= 3, JSON.stringify( dims ) );
	// (To the millimetre the markups are saved at.)
	const has = v => dims.some( d => Math.abs( d - v ) <= 0.0015 );
	assert.ok( has( width ), `${ width } in ${ dims }` );
	assert.ok( has( length ), `${ length } in ${ dims }` );
	// East of A to B's west side.
	const gap = minOf( b, 0 ) - maxOf( a, 0 );
	assert.ok( has( gap ), `${ gap } in ${ dims }` );
	await shot( 'dimension-it' );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle( 300 );
	assert.equal( await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'markup' ).length ), 0 );

} );

test( 'Survey grid: UTM from the map, tied to a control point, a site grid; DXF on the grid; undo', async () => {

	await setUp( { select: null } );
	await page.click( '#grid-toggle' );
	await page.selectOption( '.survey-card .kind', 'utm' );
	await settle();
	assert.equal( ( await page.textContent( '#grid-toggle' ) ).trim(), 'UTM zone 10N' );
	// PROJ (pyproj) puts the site point (49.3054, -123.0491) at E 496430.7106, N 5461407.7121.
	const [ E, N ] = await page.evaluate( () => window.twin.survey.grid.at( 0, 0 ) );
	assert.ok( Math.abs( E - 496430.7106 ) < 0.005 && Math.abs( N - 5461407.7121 ) < 0.005, `${ E }, ${ N }` );
	assert.match( await page.textContent( '.survey-card .note' ), /WGS84/ );
	const dxf = await page.evaluate( () => window.twin.planExport.exportNow() );
	assert.equal( dxf.grid, 'UTM zone 10N (from the map, WGS84)' );
	assert.match( dxf.text, /\r\n10\r\n49643\d\.\d+\r\n/ );
	assert.deepEqual( await page.evaluate( () => window.twin.survey.setting ), { kind: 'utm' } );

	// Tied: the site point's surveyed E and N.
	await page.fill( '.survey-card .at-e', '496432' );
	await page.fill( '.survey-card .at-n', '5461406' );
	await page.press( '.survey-card .at-n', 'Enter' );
	await settle();
	const tied = await page.evaluate( () => [ window.twin.survey.grid.at( 0, 0 ), window.twin.survey.grid.from( 496432 + 10, 5461406 ) ] );
	assert.deepEqual( tied[ 0 ], [ 496432, 5461406 ] );
	await page.mouse.move( 640, 420 );
	await settle( 400 );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'survey-grid.png' ) } );
	assert.ok( Math.abs( Math.hypot( ...tied[ 1 ] ) - 10 / 0.9996 ) < 0.01, JSON.stringify( tied[ 1 ] ) );

	// A site grid: origin 1000, 2000, grid north 90° from true: a point 1 m north is 1 m grid east.
	await page.selectOption( '.survey-card .kind', 'site' );
	await page.fill( '.survey-card .at-e', '1000' );
	await page.fill( '.survey-card .at-n', '2000' );
	await page.fill( '.survey-card .rotation', '90' );
	await page.press( '.survey-card .rotation', 'Enter' );
	await settle();
	const site = await page.evaluate( () => window.twin.survey.grid.at( 0, 1 ).map( v => Math.round( v * 1e6 ) / 1e6 ) );
	// (Grid north is true east, so true north is grid west.)
	assert.deepEqual( site, [ 999, 2000 ] );
	assert.equal( ( await page.textContent( '#grid-toggle' ) ).trim(), 'site grid' );

	// Undo, step by step, back to none.
	for ( let i = 0; i < 10 && await page.evaluate( () => !! window.twin.survey.setting ); i ++ ) await page.evaluate( () => window.twin.sidebar.history.undo() );
	assert.equal( await page.evaluate( () => window.twin.survey.setting ), null );
	assert.equal( ( await page.textContent( '#grid-toggle' ) ).trim(), 'Grid' );
	await page.keyboard.press( 'Escape' );

} );

test( 'no page errors', () => {

	assert.deepEqual( errors, [] );

} );
