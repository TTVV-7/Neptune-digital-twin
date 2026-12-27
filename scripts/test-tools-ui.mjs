// node --test scripts/test-tools-ui.mjs: the tool bar (src/tools.js) in a real browser, against the
// Vite dev server with no Google tiles. It starts on Select: a selected pour shows no handles, and
// dragging it moves nothing. Move (J) shows the east, north and up arrows and the turning ring, and
// a drag on the pour slides it. Push/Pull (K) shows no move arrows: a click on the pour's east side
// picks it, and then its arrow is all that shows (its top's push/pull arrow before that). Measure (M) starts the Measure
// tool, and Esc ends it, back on Push/Pull. The edit bar keeps clear of Below ground. With the
// library closed the bar and its keys work on what's selected, M measures, and the Controls panel
// lists only keys that work.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port (default 5213), or TEST_BASE=<url>
// uses a dev server that's already running; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5213;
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


function screenOf( east, north, up ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		camera.updateMatrixWorld();
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

const types = list => [ ...new Set( list.map( h => h.type ) ) ].sort();
const toolNow = () => page.evaluate( () => ( { tool: window.twin.tools.tool, handles: window.twin.sidebar.handles.tool, pressed: [ ...document.querySelectorAll( '.tool-bar button[aria-pressed="true"]' ) ].map( b => b.dataset.tool ) } ) );

test( 'it starts on Select: a selected pour has no handles, and dragging it moves nothing', async () => {

	assert.deepEqual( await page.evaluate( () => [ ...document.querySelectorAll( '.tool-bar button' ) ].map( b => b.dataset.tool ) ), [ 'select', 'move', 'push', 'measure' ] );
	assert.ok( await page.isVisible( '.tool-bar' ), 'the tool bar shows while building' );
	assert.deepEqual( await toolNow(), { tool: 'select', handles: 'select', pressed: [ 'select' ] } );
	await page.evaluate( async ( { at, params } ) => {

		const { models, controls, camera, sidebar } = window.twin;
		window.block = await models.load( { kind: 'extrude', name: 'P1', params, east: at[ 0 ], north: at[ 1 ], heading: 0, up: null } );
		const ground = window.block.state.up;
		controls.setPose( camera.position.clone().set( - ( at[ 0 ] + 5 ), ground + 6, at[ 1 ] - 7 ), 330, - 32 );

	}, { at: AT, params: BLOCK } );
	await page.evaluate( async () => {

		const { getKind } = await import( '/src/kinds.js' );
		window.extrudeLevels = entry => getKind( entry.kind ).lift.levels( entry );

	} );
	await frames( 4 );
	const was = await block();
	const middle = await screenOf( was.east, was.north, was.levels.top );
	await page.mouse.click( middle.x, middle.y );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected() === window.block ), true, 'a click selects it' );
	assert.deepEqual( await handlesNow(), [], 'no handles' );
	await shot( 'tools-select' );
	await page.mouse.move( middle.x, middle.y );
	await page.mouse.down();
	await page.mouse.move( middle.x + 80, middle.y + 10, { steps: 8 } );
	await page.mouse.up();
	await frames( 3 );
	const now = await block();
	assert.deepEqual( [ now.east, now.north ], [ was.east, was.north ], 'it stayed put' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected() === window.block ), true, 'still selected' );

} );

test( 'Move (J): the arrows and the ring, and a drag on it slides it', async () => {

	await page.keyboard.press( 'KeyJ' );
	await frames( 3 );
	assert.deepEqual( await toolNow(), { tool: 'move', handles: 'move', pressed: [ 'move' ] } );
	const shown = await handlesNow();
	assert.deepEqual( types( shown ), [ 'axis', 'turn' ], JSON.stringify( shown ) );
	for ( const axis of [ 'east', 'north', 'up' ] ) assert.ok( shown.some( h => h.axis === axis ), `the ${ axis } arrow` );
	await shot( 'tools-move' );
	const was = await block();
	const middle = await screenOf( was.east, was.north, was.levels.top );
	await page.mouse.move( middle.x, middle.y );
	await page.mouse.down();
	await page.mouse.move( middle.x + 80, middle.y + 10, { steps: 8 } );
	await page.mouse.up();
	await frames( 3 );
	const now = await block();
	assert.ok( Math.hypot( now.east - was.east, now.north - was.north ) > 0.3, `it moved: ${ JSON.stringify( [ now.east - was.east, now.north - was.north ] ) }` );
	await undo();
	assert.deepEqual( ( ( { east, north } ) => [ east, north ] )( await block() ), [ was.east, was.north ], 'undone' );

} );

test( 'Push/Pull (K): no move arrows; a click on its east side picks it, with its arrow, and the top arrow', async () => {

	await page.click( '.tool-bar button[data-tool="push"]' );
	await frames( 3 );
	assert.deepEqual( await toolNow(), { tool: 'push', handles: 'push', pressed: [ 'push' ] } );
	let shown = await handlesNow();
	assert.ok( ! shown.some( h => h.type === 'axis' || h.type === 'turn' ), `no move arrows or ring: ${ JSON.stringify( types( shown ) ) }` );
	assert.ok( shown.some( h => h.type === 'top' ), 'its top\'s push/pull arrow' );
	const was = await block();
	const side = await screenOf( was.east + 1, was.north - 0.3, was.levels.bottom + 0.5 );
	await page.mouse.click( side.x, side.y );
	await frames( 3 );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'side', index: 1 } );
	shown = await handlesNow();
	assert.deepEqual( types( shown ), [ 'face' ], 'the face\'s arrow alone' );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.dimensions() ), [], 'no lengths' );
	await shot( 'tools-push' );
	const now = await block();
	assert.deepEqual( [ now.east, now.north ], [ was.east, was.north ], 'the click moved nothing' );
	// The same side clicked again lets it go: its corners and edge lengths are back.
	await page.mouse.click( side.x, side.y );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.handles.face ), null, 'let go' );
	assert.ok( ( await handlesNow() ).some( h => h.type === 'point' ), 'its corners' );
	assert.ok( ( await page.evaluate( () => window.twin.sidebar.handles.dimensions() ) ).length > 0, 'its lengths' );

} );

test( 'Esc while a corner is dragged puts it back, and Push/Pull stays', async () => {

	const was = await block();
	const corner = ( await handlesNow() ).find( h => h.type === 'point' );
	assert.ok( corner, 'a corner to drag' );
	await page.mouse.move( corner.screen.x, corner.screen.y );
	await page.mouse.down();
	await page.mouse.move( corner.screen.x + 30, corner.screen.y + 10, { steps: 4 } );
	await frames( 2 );
	await page.keyboard.press( 'Escape' );
	await frames( 2 );
	await page.mouse.up();
	await frames( 3 );
	assert.deepEqual( ( await block() ).params.points, was.params.points, 'put back' );
	assert.equal( ( await toolNow() ).tool, 'push', 'still Push/Pull' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected() === window.block ), true, 'still selected' );

} );

test( 'in plan view, a click on a pour in Push/Pull picks the side nearest, whose arrow shows', async () => {

	const was = await block();
	await page.evaluate( ( [ east, north ] ) => window.twin.planView.enter( { east, north, halfHeight: 6 } ), [ was.east, was.north ] );
	await frames( 4 );
	await page.evaluate( () => window.twin.sidebar.handles.clearFace() );
	const near = await screenOf( was.east + 0.8, was.north + 0.1, was.levels.top );
	await page.mouse.click( near.x, near.y );
	await frames( 3 );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'side', index: 1 }, 'its east side' );
	assert.ok( ( await handlesNow() ).some( h => h.type === 'face' ), 'with its arrow' );
	await shot( 'tools-plan-push' );
	await page.evaluate( () => window.twin.planView.exit() );
	await frames( 3 );

} );

test( 'Push/Pull picks a face with the first click on an item not yet selected', async () => {

	await page.keyboard.press( 'Escape' );
	await frames( 2 );
	// Esc lets go of it, and goes back to Select.
	assert.equal( ( await toolNow() ).tool, 'select' );
	await page.evaluate( () => window.twin.sidebar.select( null ) );
	await page.keyboard.press( 'KeyK' );
	await frames( 2 );
	const was = await block();
	const side = await screenOf( was.east + 1, was.north - 0.3, was.levels.bottom + 0.5 );
	await page.mouse.click( side.x, side.y );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected() === window.block ), true, 'selected' );
	assert.deepEqual( await page.evaluate( () => window.twin.sidebar.handles.face ), { kind: 'side', index: 1 } );
	assert.ok( ( await handlesNow() ).some( h => h.type === 'face' ), 'the face\'s arrow' );

} );

test( 'Measure (M) starts the Measure tool, and Esc ends it, back on Push/Pull', async () => {

	await page.keyboard.press( 'KeyM' );
	await frames( 3 );
	assert.deepEqual( await toolNow(), { tool: 'measure', handles: 'select', pressed: [ 'measure' ] } );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool() === window.twin.measure.tool ), true, 'measuring' );
	await shot( 'tools-measure' );
	await page.keyboard.press( 'Escape' );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool() ), null, 'stopped measuring' );
	assert.deepEqual( await toolNow(), { tool: 'push', handles: 'push', pressed: [ 'push' ] } );
	// Its button too; Select on the bar ends it.
	await page.click( '.tool-bar button[data-tool="measure"]' );
	await frames( 3 );
	assert.equal( ( await toolNow() ).tool, 'measure' );
	await page.click( '.tool-bar button[data-tool="select"]' );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool() ), null, 'Select ends measuring' );
	assert.deepEqual( await toolNow(), { tool: 'select', handles: 'select', pressed: [ 'select' ] } );

} );

test( 'the edit bar keeps clear of Below ground', async () => {

	await page.evaluate( () => window.twin.sidebar.select( window.block ) );
	await frames( 3 );
	await page.waitForTimeout( 400 );
	await frames( 2 );
	const [ bar, below ] = await page.evaluate( () => [ '.edit-bar', '#below-toggle' ].map( s => {

		const r = document.querySelector( s )?.getBoundingClientRect();
		return r && r.width ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null;

	} ) );
	assert.ok( bar && below, JSON.stringify( { bar, below } ) );
	const overlap = bar.left < below.right && below.left < bar.right && bar.top < below.bottom && below.top < bar.bottom;
	assert.ok( ! overlap, `apart: ${ JSON.stringify( { bar, below } ) }` );
	await shot( 'tools-edit-bar' );

} );

// The Controls panel's keys now, once it has caught up: [ keys, text ] a row.
async function legendNow() {

	await page.waitForTimeout( 500 );
	return page.evaluate( () => [ ...document.querySelectorAll( '#legend .rows dt' ) ].map( dt => [ dt.textContent.trim(), dt.nextElementSibling.textContent ] ) );

}

test( 'library closed: the bar comes and goes with the selection, by the left edge, and J and K work', async () => {

	await page.evaluate( () => window.twin.sidebar.select( null ) );
	await page.keyboard.press( 'KeyL' );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.isOpen() ), false, 'closed' );
	assert.equal( await page.isVisible( '.tool-bar' ), false, 'nothing selected: no bar' );
	await page.keyboard.press( 'KeyJ' );
	await frames( 2 );
	assert.equal( ( await toolNow() ).tool, 'select', 'and J does nothing' );

	const was = await block();
	const middle = await screenOf( was.east, was.north, was.levels.top );
	await page.mouse.click( middle.x, middle.y );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected() === window.block ), true, 'a click selects it' );
	assert.ok( await page.isVisible( '.tool-bar' ), 'the bar shows' );
	const left = await page.evaluate( () => document.querySelector( '.tool-bar' ).getBoundingClientRect().left );
	assert.ok( left >= 0 && left < 40, `by the left edge, not where the library was: ${ left }` );
	assert.ok( ( await legendNow() ).some( ( [ keys ] ) => keys === 'J/K' ), 'the Controls panel lists J / K' );

	await page.keyboard.press( 'KeyJ' );
	await frames( 3 );
	assert.deepEqual( await toolNow(), { tool: 'move', handles: 'move', pressed: [ 'move' ] } );
	assert.deepEqual( types( await handlesNow() ), [ 'axis', 'turn' ] );
	await shot( 'tools-library-closed' );
	await page.keyboard.press( 'KeyK' );
	await frames( 3 );
	assert.deepEqual( await toolNow(), { tool: 'push', handles: 'push', pressed: [ 'push' ] } );
	await page.click( '.tool-bar button[data-tool="move"]' );
	await frames( 3 );
	assert.equal( ( await toolNow() ).tool, 'move', 'its buttons too' );

	// Esc lets go of it and goes back to Select, so the next click on something can't slide it.
	await page.keyboard.press( 'Escape' );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected() ?? null ), null, 'let go' );
	assert.equal( ( await toolNow() ).tool, 'select' );
	assert.equal( await page.isVisible( '.tool-bar' ), false, 'the bar is gone' );

} );

test( 'library closed: M measures, listed in the Controls panel, and Esc ends it', async () => {

	assert.ok( ( await legendNow() ).some( ( [ keys, text ] ) => keys === 'M' && /measure/i.test( text ) ), 'listed while flying' );
	await page.keyboard.press( 'KeyM' );
	await frames( 3 );
	assert.equal( ( await toolNow() ).tool, 'measure' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool() === window.twin.measure.tool ), true, 'measuring' );
	assert.ok( await page.isVisible( '.tool-bar' ), 'the bar shows while measuring' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.isOpen() ), false, 'the library stays closed' );
	const was = await block();
	for ( const [ east, north ] of [ [ - 1, - 1 ], [ 1, - 1 ] ] ) {

		const at = await screenOf( was.east + east, was.north + north, was.levels.top );
		await page.mouse.move( at.x, at.y );
		await page.mouse.click( at.x, at.y );
		await frames( 3 );

	}

	assert.equal( await page.evaluate( () => window.twin.measure.done ), true, 'two clicks measure' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.isOpen() ), false, 'still closed' );
	await shot( 'tools-measure-closed' );
	await page.keyboard.press( 'Escape' );
	await frames( 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool() ), null, 'ended' );
	assert.equal( ( await toolNow() ).tool, 'select' );
	assert.equal( await page.isVisible( '.tool-bar' ), false );

} );

test( 'walking, K is the next character: the Controls panel lists J alone for what\'s selected', async () => {

	await page.evaluate( () => {

		window.twin.controls.setMode( 'walk' );
		window.twin.sidebar.select( window.block );

	} );
	await frames( 3 );
	const keys = ( await legendNow() ).map( ( [ keys ] ) => keys );
	assert.ok( keys.includes( 'J' ) && ! keys.includes( 'J/K' ), JSON.stringify( keys ) );
	await page.keyboard.press( 'KeyJ' );
	await frames( 2 );
	assert.equal( ( await toolNow() ).tool, 'move' );
	await page.keyboard.press( 'Escape' );
	await page.evaluate( () => window.twin.controls.setMode( 'fly' ) );
	await frames( 2 );
	assert.deepEqual( errors, [] );

} );
