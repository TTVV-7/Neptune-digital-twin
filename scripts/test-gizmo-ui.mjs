// node --test scripts/test-gizmo-ui.mjs: the move and push/pull arrows over a selected item
// (src/handles.js, src/lift.js) in a real browser, against the Vite dev server with no Google
// tiles: an extruded pour moved east only by dragging its red arrow, its top pulled up by its
// push/pull arrow (bottom kept), moved up by a typed distance after a click on its up arrow, moved an
// exact distance typed while its arrow is held, each step undone with Ctrl+Z; a second click on it
// picking its east side, pushed out by its orange arrow (the west side kept); its bottom lowered by
// a typed distance, its top kept; and a move east snapping its side onto a second pour's.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server
// that's already running; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5199;
const SHOTS = process.env.TEST_SCREENSHOTS;
// Open, level ground (as test-extrude-ui.mjs lays out on).
const AT = [ 1500, 1085 ];
const BLOCK = { label: 'P1', points: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], height: 1 };

let browser;
let vite;
let page;
let base;
const errors = [];

before( async () => {

	const { chromium } = require( 'playwright' );
	base = process.env.TEST_BASE;
	if ( ! base ) {

		vite = await startVite( PORT );
		base = vite.base;

	}

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	page = await browser.newPage( { viewport: { width: 1280, height: 800 } } );
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.terrain && window.twin.extrude && ! window.twin.layout.loading );
	await page.evaluate( () => {

		const { sidebar, layout, controls } = window.twin;
		layout.clear();
		controls.setMode( 'fly' );
		if ( ! sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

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

const handlesNow = () => page.evaluate( () => window.twin.sidebar.handles.positions().map( h => ( { type: h.type, axis: h.axis, screen: h.screen } ) ) );
const handleOf = async ( type, axis ) => ( await handlesNow() ).find( h => h.type === type && ( ! axis || h.axis === axis ) );
const block = () => page.evaluate( () => {

	const entry = window.block;
	const levels = window.twin.models.entries.includes( entry ) && entry.kind ? window.extrudeLevels( entry ) : null;
	return { east: entry.state.east, north: entry.state.north, params: JSON.parse( JSON.stringify( entry.params ) ), levels };

} );

// A drag from a handle by (dx, dy) pixels, in steps.
async function drag( handle, dx, dy, { before: during = null } = {} ) {

	const { x, y } = handle.screen;
	await page.mouse.move( x, y );
	await page.mouse.down();
	await page.mouse.move( x + dx / 2, y + dy / 2, { steps: 4 } );
	await page.mouse.move( x + dx, y + dy, { steps: 4 } );
	if ( during ) await during();
	await page.mouse.up();
	await frames( 3 );

}

async function undo() {

	await page.keyboard.down( 'Control' );
	await page.keyboard.press( 'KeyZ' );
	await page.keyboard.up( 'Control' );
	await frames( 3 );

}

test( 'a selected pour has move arrows east, north and up, and a push/pull arrow on its top', async () => {

	await page.evaluate( async ( { at, params } ) => {

		const { models, controls, camera, sidebar } = window.twin;
		window.block = await models.load( { kind: 'extrude', name: 'P1', params, east: at[ 0 ], north: at[ 1 ], heading: 0, up: null } );
		const ground = window.block.state.up;
		controls.setPose( camera.position.clone().set( - ( at[ 0 ] + 5 ), ground + 6, at[ 1 ] - 7 ), 330, - 32 );
		sidebar.select( window.block );

	}, { at: AT, params: BLOCK } );
	await page.evaluate( async () => {

		const { getKind } = await import( '/src/kinds.js' );
		window.extrudeLevels = entry => getKind( entry.kind ).lift.levels( entry );

	} );
	await frames( 4 );
	await shot( 'gizmo-selected' );
	const shown = await handlesNow();
	for ( const axis of [ 'east', 'north', 'up' ] ) assert.ok( shown.some( h => h.type === 'axis' && h.axis === axis ), `the ${ axis } arrow is there: ${ JSON.stringify( shown.map( h => h.axis ?? h.type ) ) }` );
	assert.ok( shown.some( h => h.type === 'top' ), 'the push/pull arrow is there' );

} );

test( 'dragging the east arrow moves it east only, in 0.05 m steps', async () => {

	const was = await block();
	const east = await handleOf( 'axis', 'east' );
	// Two metres east on screen: the way the arrow runs.
	const ruler = await page.evaluate( ( [ e, n, u ] ) => {

		const { camera, renderer } = window.twin;
		const rect = renderer.domElement.getBoundingClientRect();
		const at = v => {

			const p = v.project( camera );
			return [ rect.left + ( p.x + 1 ) / 2 * rect.width, rect.top + ( 1 - p.y ) / 2 * rect.height ];

		};
		const a = at( camera.position.clone().set( - e, u, n ) );
		const b = at( camera.position.clone().set( - ( e + 1 ), u, n ) );
		return [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ];

	}, [ was.east, was.north, was.levels.bottom ] );
	await drag( east, ruler[ 0 ] * 2, ruler[ 1 ] * 2 + 15 );
	const now = await block();
	assert.ok( Math.abs( now.east - was.east - 2 ) < 0.25, `moved east about 2 m: ${ now.east - was.east }` );
	assert.equal( now.north, was.north );
	assert.ok( Math.abs( Math.round( ( now.east - was.east ) / 0.05 ) * 0.05 - ( now.east - was.east ) ) < 1e-6, 'in 0.05 m steps' );
	await shot( 'gizmo-moved-east' );
	await undo();
	assert.equal( ( await block() ).east, was.east, 'undone' );

} );

test( 'the push/pull arrow sets its height, its bottom kept', async () => {

	const was = await block();
	const top = await handleOf( 'top' );
	await drag( top, 0, - 60 );
	const now = await block();
	assert.ok( now.params.height > was.params.height, `taller: ${ now.params.height }` );
	assert.ok( Math.abs( now.levels.bottom - was.levels.bottom ) < 1e-6, 'its bottom kept' );
	assert.ok( Math.abs( now.levels.top - was.levels.top - ( now.params.height - was.params.height ) ) < 1e-6 );
	await shot( 'gizmo-pulled-top' );
	await undo();
	assert.equal( ( await block() ).params.height, was.params.height, 'undone' );

} );

test( 'a click on the up arrow opens a box: 0.5 and Enter lifts it 0.5 m, at a level', async () => {

	const was = await block();
	const up = await handleOf( 'axis', 'up' );
	await page.mouse.click( up.screen.x, up.screen.y );
	await frames( 2 );
	assert.equal( await page.evaluate( () => document.querySelector( '.value-box' ).hidden ), false );
	await shot( 'gizmo-value-box' );
	await page.keyboard.type( '0.5' );
	await page.keyboard.press( 'Enter' );
	await frames( 3 );
	const now = await block();
	assert.equal( now.params.levelBy, 'level' );
	assert.ok( Math.abs( now.levels.bottom - was.levels.bottom - 0.5 ) < 1e-3, `0.5 m up: ${ now.levels.bottom - was.levels.bottom }` );
	assert.equal( now.params.height, was.params.height, 'as tall as it was' );
	assert.equal( await page.evaluate( () => document.querySelector( '.value-box' ).hidden ), true );
	await undo();
	const back = await block();
	assert.equal( back.params.levelBy, 'ground', 'undone' );

} );

test( 'typing a number while the north arrow is held moves it exactly that far', async () => {

	const was = await block();
	const north = await handleOf( 'axis', 'north' );
	await drag( north, 0, - 25, { before: async () => {

		await page.keyboard.type( '1.234' );
		await frames( 2 );
		assert.match( await page.evaluate( () => window.twin.sidebar.handles.label() ), /typed 1\.234 m/ );
		await page.keyboard.press( 'Enter' );

	} } );
	const now = await block();
	assert.ok( Math.abs( now.north - was.north - 1.234 ) < 1e-6, `1.234 m north: ${ now.north - was.north }` );
	assert.equal( now.east, was.east );
	await undo();
	assert.equal( ( await block() ).north, was.north, 'undone' );

} );

// Where a point (east, north, up) is on screen.
function screenOf( east, north, up ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		camera.updateMatrixWorld();
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

const span = ( points, k ) => [ Math.min( ...points.map( p => p[ k ] ) ), Math.max( ...points.map( p => p[ k ] ) ) ];

test( 'a second click picks the side under the pointer: its arrow pushes it out, the far side kept', async () => {

	const was = await block();
	const at = await screenOf( was.east + 1, was.north - 0.3, was.levels.bottom + 0.5 );
	await page.mouse.click( at.x, at.y );
	await frames( 3 );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'side', index: 1 } );
	const face = await handleOf( 'face' );
	assert.ok( face, 'its arrow is there' );
	await shot( 'gizmo-face-picked' );
	await drag( face, 60, 0, { before: async () => {

		await page.keyboard.type( '0.75' );
		await page.keyboard.press( 'Enter' );

	} } );
	const now = await block();
	// In the site: its west side where it was, its east side 0.75 m further.
	const west = n => n.east + span( n.params.points, 0 )[ 0 ];
	const east = n => n.east + span( n.params.points, 0 )[ 1 ];
	assert.ok( Math.abs( west( now ) - west( was ) ) < 0.011, `west kept: ${ west( now ) } vs ${ west( was ) }` );
	assert.ok( Math.abs( east( now ) - east( was ) - 0.75 ) < 0.011, `east out 0.75: ${ east( now ) - east( was ) }` );
	await shot( 'gizmo-face-pushed' );
	await undo();
	assert.deepEqual( ( await block() ).params.points, was.params.points, 'undone' );

} );

test( 'its bottom, picked, goes down a typed distance, its top kept', async () => {

	const was = await block();
	await page.evaluate( ( [ e, n, y ] ) => window.twin.sidebar.handles.pickFace( window.block, window.twin.camera.position.clone().set( - e, y, n ) ), [ was.east, was.north, was.levels.bottom + 0.01 ] );
	await frames( 3 );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'bottom', index: undefined } );
	const face = await handleOf( 'face' );
	await page.mouse.click( face.screen.x, face.screen.y );
	await frames( 2 );
	await page.keyboard.type( '0.4' );
	await page.keyboard.press( 'Enter' );
	await frames( 3 );
	const now = await block();
	assert.ok( Math.abs( now.levels.bottom - ( was.levels.bottom - 0.4 ) ) < 1e-3, `0.4 m lower: ${ was.levels.bottom - now.levels.bottom }` );
	assert.ok( Math.abs( now.levels.top - was.levels.top ) < 1e-3, 'its top kept' );
	await undo();
	await page.evaluate( () => window.twin.sidebar.handles.clearFace() );

} );

test( 'moved east, its side snaps onto a second pour\'s side, saying so', async () => {

	const was = await block();
	await page.evaluate( async ( { at, params } ) => {

		window.other = await window.twin.models.load( { kind: 'extrude', name: 'P2', params, east: at[ 0 ] + 4, north: at[ 1 ] + 3, heading: 0, up: null } );
		window.twin.sidebar.select( window.block );

	}, { at: [ was.east, was.north ], params: { ...BLOCK, label: 'P2' } } );
	await frames( 4 );
	// P2's west side is 3 m east of P1's middle; P1's east side is 1 m east of it: 2 m to go. Drag 1.94 m.
	const east = await handleOf( 'axis', 'east' );
	const a = await screenOf( was.east, was.north, was.levels.bottom );
	const b = await screenOf( was.east + 1.94, was.north, was.levels.bottom );
	const { x, y } = east.screen;
	await page.mouse.move( x, y );
	await page.mouse.down();
	await page.mouse.move( x + ( b.x - a.x ) / 2, y + ( b.y - a.y ) / 2, { steps: 4 } );
	await page.mouse.move( x + b.x - a.x, y + b.y - a.y, { steps: 4 } );
	assert.match( await page.evaluate( () => window.twin.sidebar.handles.label() ), /to P2/ );
	await page.mouse.up();
	await frames( 3 );
	const now = await block();
	assert.ok( Math.abs( now.east - was.east - 2 ) < 1e-6, `snapped to 2 m: ${ now.east - was.east }` );
	await undo();

} );

test( 'an existing structure has an up arrow too: 0.3 and Enter lifts it, its height kept', async () => {

	await page.evaluate( async ( { at } ) => {

		const { models, sidebar } = window.twin;
		window.exist = await models.load( { kind: 'existing-structure', name: 'EX', params: { label: 'EX', points: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], height: 0.6 }, east: at[ 0 ] - 5, north: at[ 1 ], heading: 0, up: null } );
		const { getKind } = await import( '/src/kinds.js' );
		window.existLevels = () => getKind( 'existing-structure' ).lift.levels( window.exist );
		sidebar.select( window.exist );

	}, { at: AT } );
	await frames( 4 );
	const was = await page.evaluate( () => window.existLevels() );
	const up = await handleOf( 'axis', 'up' );
	assert.ok( up, 'an up arrow' );
	assert.ok( await handleOf( 'top' ), 'a push/pull arrow on its top' );
	await page.mouse.click( up.screen.x, up.screen.y );
	await frames( 2 );
	await page.keyboard.type( '0.3' );
	await page.keyboard.press( 'Enter' );
	await frames( 3 );
	const now = await page.evaluate( () => ( { levels: window.existLevels(), params: window.exist.params } ) );
	assert.ok( Math.abs( now.levels.bottom - was.bottom - 0.3 ) < 1e-3, `0.3 m up: ${ now.levels.bottom - was.bottom }` );
	assert.equal( now.params.levelBy, 'level' );
	assert.equal( now.params.height, 0.6 );
	await undo();

} );

// Looking at a point from the south-west, a few metres off, with nothing picked.
async function lookAt( entry ) {

	await page.evaluate( name => {

		const { controls, camera, sidebar, models } = window.twin;
		const entry = models.entries.find( e => e.params?.label === name );
		controls.setPose( camera.position.clone().set( - ( entry.state.east + 5 ), entry.state.up + 6, entry.state.north - 7 ), 330, - 32 );
		sidebar.select( entry );
		sidebar.handles.clearFace();

	}, entry );
	await frames( 4 );

}

// An item by its label: where it is, its params and its levels.
const item = name => page.evaluate( async name => {

	const { models } = window.twin;
	const { getKind } = await import( '/src/kinds.js' );
	const entry = models.entries.find( e => e.params?.label === name );
	const lift = getKind( entry.kind ).lift;
	return { east: entry.state.east, north: entry.state.north, heading: entry.state.heading, params: JSON.parse( JSON.stringify( entry.params ) ), levels: lift ? lift.levels( entry ) : null };

}, name );

// Pick a face of the selected item: the side nearest (u, v) in its frame, at mid height, or its bottom.
async function pickSide( name, [ u, v ], bottom = false ) {

	await page.evaluate( ( { name, u, v, bottom } ) => {

		const { models, camera, sidebar } = window.twin;
		const { getKind } = window.kindsModule;
		const entry = models.entries.find( e => e.params?.label === name );
		const levels = getKind( entry.kind ).lift.levels( entry );
		const a = entry.state.heading * Math.PI / 180;
		const east = entry.state.east + u * Math.cos( a ) + v * Math.sin( a );
		const north = entry.state.north - u * Math.sin( a ) + v * Math.cos( a );
		const y = bottom ? levels.bottom + 0.005 : ( levels.bottom + levels.top ) / 2;
		sidebar.handles.pickFace( entry, camera.position.clone().set( - east, y, north ) );

	}, { name, u, v, bottom } );
	await frames( 3 );

}

// The picked face's arrow clicked, a value typed in its box and Enter.
async function typeInFace( value ) {

	const face = await handleOf( 'face' );
	assert.ok( face, 'the face\'s arrow is there' );
	await page.mouse.click( face.screen.x, face.screen.y );
	await frames( 2 );
	await page.keyboard.type( value );
	await page.keyboard.press( 'Enter' );
	await frames( 3 );

}

test( 'a pad\'s side pushed out leaves the column on it, and its rods, where they stand; a move takes them along', async () => {

	await page.evaluate( async at => {

		const { models } = window.twin;
		window.kindsModule = await import( '/src/kinds.js' );
		const F1 = await models.load( { kind: 'footing', name: 'F1', params: { label: 'F1', shape: 'pad', width: 2.4, length: 2.4, depth: 0.6 }, east: at[ 0 ], north: at[ 1 ], heading: 0, up: null } );
		const C1 = await models.load( { kind: 'column', name: 'C1', params: { label: 'C1', width: 0.4, height: 1.2, levelBy: 'footing', on: models.idOf( F1 ) }, east: at[ 0 ], north: at[ 1 ], heading: 0, up: null } );
		await models.load( { kind: 'embed', name: 'AR1', params: { label: 'AR1', on: models.idOf( C1 ) }, east: at[ 0 ], north: at[ 1 ], heading: 0, up: null } );

	}, [ AT[ 0 ], AT[ 1 ] - 12 ] );
	await frames( 6 );
	await lookAt( 'F1' );
	const [ f, c, r ] = [ await item( 'F1' ), await item( 'C1' ), await item( 'AR1' ) ];
	await pickSide( 'F1', [ 1.19, 0 ] );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'side', index: 1 } );
	await typeInFace( '0.6' );
	let [ f2, c2, r2 ] = [ await item( 'F1' ), await item( 'C1' ), await item( 'AR1' ) ];
	assert.equal( f2.params.width, 3, 'the pad is 3 m wide' );
	assert.ok( Math.abs( ( f2.east - 1.5 ) - ( f.east - 1.2 ) ) < 1e-6, `its west side kept: ${ f2.east - 1.5 } vs ${ f.east - 1.2 }` );
	assert.deepEqual( [ c2.east, c2.north, r2.east, r2.north ], [ c.east, c.north, r.east, r.north ], 'the column and its rods stay where they stand' );
	await shot( 'gizmo-pad-pushed' );
	await undo();
	[ f2, c2, r2 ] = [ await item( 'F1' ), await item( 'C1' ), await item( 'AR1' ) ];
	assert.deepEqual( [ f2.east, f2.params.width ], [ f.east, f.params.width ], 'undone' );
	assert.deepEqual( [ c2.east, c2.north, r2.east, r2.north ], [ c.east, c.north, r.east, r.north ], 'the column and rods still where they stood' );

	// Moved north 1 m (its north arrow, a typed distance): what's on it goes too. (The east arrow is
	// under the Controls panel from here.)
	await lookAt( 'F1' );
	const north = await handleOf( 'axis', 'north' );
	await page.mouse.click( north.screen.x, north.screen.y );
	await frames( 2 );
	await page.keyboard.type( '1' );
	await page.keyboard.press( 'Enter' );
	await frames( 4 );
	[ f2, c2, r2 ] = [ await item( 'F1' ), await item( 'C1' ), await item( 'AR1' ) ];
	assert.equal( f2.north, f.north + 1 );
	assert.deepEqual( [ c2.north, r2.north ], [ c.north + 1, r.north + 1 ], 'the column and its rods moved with it' );
	await undo();
	await frames( 2 );
	[ c2, r2 ] = [ await item( 'C1' ), await item( 'AR1' ) ];
	assert.deepEqual( [ c2.north, r2.north ], [ c.north, r.north ], 'and back' );

} );

test( 'a square column\'s front pushed out makes it bigger, its back kept; a pad\'s bottom stops at its deepest, its top kept', async () => {

	await lookAt( 'C1' );
	const c = await item( 'C1' );
	await pickSide( 'C1', [ 0, 0.19 ] );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'side', index: 2 } );
	await typeInFace( '0.2' );
	const now = await item( 'C1' );
	assert.deepEqual( [ now.params.width, now.params.length ], [ 0.6, 0.6 ], 'a 0.6 m square' );
	assert.ok( Math.abs( ( now.north - 0.3 ) - ( c.north - 0.2 ) ) < 1e-6, `its back kept: ${ now.north - 0.3 } vs ${ c.north - 0.2 }` );
	assert.equal( now.east, c.east, 'grown both ways across' );
	await undo();
	assert.equal( ( await item( 'C1' ) ).params.width, 0.4, 'undone' );

	await lookAt( 'F1' );
	const f = await item( 'F1' );
	await pickSide( 'F1', [ 0.5, 0.5 ], true );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'bottom', index: undefined } );
	await typeInFace( '3' );
	const deep = await item( 'F1' );
	assert.equal( deep.params.depth, 3, 'as deep as a pad goes' );
	assert.ok( Math.abs( deep.levels.top - f.levels.top ) < 1e-3, `its top kept: ${ deep.levels.top } vs ${ f.levels.top }` );
	assert.ok( Math.abs( deep.levels.bottom - ( f.levels.top - 3 ) ) < 1e-3, `its bottom 3 m under its top: ${ deep.levels.bottom }` );
	await undo();
	assert.equal( ( await item( 'F1' ) ).params.depth, 0.6, 'undone' );

} );

test( 'an outline whose edges would cross isn\'t taken, typed in the box or while its arrow is held, and says why', async () => {

	const U = [ [ - 3, - 2 ], [ 3, - 2 ], [ 3, 2 ], [ 1, 2 ], [ 1, 0 ], [ - 1, 0 ], [ - 1, 2 ], [ - 3, 2 ] ];
	await page.evaluate( async ( { at, points } ) => {

		await window.twin.models.load( { kind: 'extrude', name: 'U1', params: { label: 'U1', points, height: 1 }, east: at[ 0 ], north: at[ 1 ], heading: 0, up: null } );

	}, { at: [ AT[ 0 ] - 12, AT[ 1 ] - 12 ], points: U } );
	await frames( 4 );
	await lookAt( 'U1' );
	const was = await item( 'U1' );
	// The right prong's inner side (x = 1, facing west into the notch) pushed 2.5 m: past the left prong.
	await pickSide( 'U1', [ 0.98, 1 ] );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'side', index: 3 } );
	await typeInFace( '2.5' );
	const box = page.locator( '.value-box input' );
	assert.ok( await box.evaluate( el => el.classList.contains( 'refused' ) ), 'the box says no' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.handles.label() ), 'Edges can\'t cross: move it back' );
	assert.deepEqual( await item( 'U1' ), was, 'nothing changed' );
	await shot( 'gizmo-crossing-refused' );
	await page.keyboard.press( 'Escape' );
	await frames( 2 );

	const face = await handleOf( 'face' );
	await drag( face, 0, 0, { before: async () => {

		await page.keyboard.type( '3' );
		await frames( 2 );
		assert.equal( await page.evaluate( () => window.twin.sidebar.handles.label() ), 'Edges can\'t cross: move it back' );
		await page.keyboard.press( 'Enter' );
		await frames( 2 );
		assert.equal( await page.evaluate( () => window.twin.sidebar.handles.label() ), 'Edges can\'t cross: move it back', 'Enter isn\'t taken' );

	} } );
	assert.deepEqual( ( await item( 'U1' ) ).params.points, was.params.points, 'still a U' );
	// 1.5 m is fine.
	await typeInFace( '1.5' );
	assert.deepEqual( ( await item( 'U1' ) ).params.points[ 3 ], [ - 0.5, 2 ] );
	await undo();
	assert.deepEqual( ( await item( 'U1' ) ).params.points, was.params.points, 'undone' );

} );

test( 'a stepped pour\'s side isn\'t pushed (its steps set its outline), and it doesn\'t move', async () => {

	const L1 = [ [ - 1.5, - 1 ], [ 1.5, - 1 ], [ 1.5, 0 ], [ - 0.5, 0 ], [ - 0.5, 1 ], [ - 1.5, 1 ] ];
	const L2 = [ [ - 1.5, - 1 ], [ 1, - 1 ], [ 1, 0 ], [ - 0.5, 0 ], [ - 0.5, 1 ], [ - 1.5, 1 ] ];
	await page.evaluate( async ( { at, params } ) => {

		await window.twin.models.load( { kind: 'extrude', name: 'X1', params, east: at[ 0 ], north: at[ 1 ], heading: 0, up: null } );

	}, { at: [ AT[ 0 ] + 12, AT[ 1 ] - 12 ], params: { label: 'X1', points: L1, steps: [ { points: L1, from: 0, to: 0.6 }, { points: L2, from: 0.6, to: 1.2 } ] } } );
	await frames( 4 );
	await lookAt( 'X1' );
	const was = await item( 'X1' );
	await pickSide( 'X1', [ - 1.49, 0 ] );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'side', index: 5 } );
	await typeInFace( '0.5' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.handles.label() ), 'Its steps set its outline: it can\'t be pushed here' );
	assert.deepEqual( await item( 'X1' ), was, 'not moved, nor changed' );
	await page.keyboard.press( 'Escape' );
	await frames( 2 );

} );

test( 'an edge\'s length typed as "600 mm" is 0.6 m', async () => {

	await lookAt( 'P1' );
	const was = await item( 'P1' );
	const e1 = ( await page.evaluate( () => window.twin.sidebar.handles.dimensions() ) ).find( d => d.index === 0 );
	assert.ok( e1, 'edge 1\'s length is written' );
	await page.mouse.click( e1.screen.x, e1.screen.y );
	const input = page.locator( '.dimension-input' );
	await input.waitFor( { state: 'visible' } );
	await page.keyboard.type( '600 mm' );
	await page.keyboard.press( 'Enter' );
	await frames( 3 );
	const now = await item( 'P1' );
	const [ a, b ] = now.params.points;
	assert.ok( Math.abs( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) - 0.6 ) < 0.006, `0.6 m: ${ JSON.stringify( now.params.points ) }` );
	assert.ok( Math.abs( now.east - was.east ) < 1, 'not sent off far away' );
	await undo();
	assert.deepEqual( ( await item( 'P1' ) ).params.points, was.params.points, 'undone' );

} );

test( 'a slab on grade has no up arrow; a column on a footing keeps its, to say why it won\'t go', async () => {

	await page.evaluate( async at => {

		await window.twin.models.load( { kind: 'slab', name: 'SG', params: { label: 'SG', support: 'on-grade', points: [ [ - 2, - 2 ], [ 2, - 2 ], [ 2, 2 ], [ - 2, 2 ] ] }, east: at[ 0 ], north: at[ 1 ], heading: 0, up: null } );

	}, [ AT[ 0 ], AT[ 1 ] + 12 ] );
	await frames( 4 );
	await lookAt( 'SG' );
	assert.ok( await handleOf( 'axis', 'east' ), 'an east arrow' );
	assert.equal( await handleOf( 'axis', 'up' ), undefined, 'no up arrow' );
	await lookAt( 'C1' );
	const up = await handleOf( 'axis', 'up' );
	assert.ok( up, 'the column has one' );
	await drag( up, 0, - 40 );
	assert.equal( ( await item( 'C1' ) ).params.levelBy, 'footing', 'still on its footing' );

} );

test( 'no errors on the page', () => {

	assert.deepEqual( errors, [] );

} );
