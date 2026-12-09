// npm run test:dimensions-ui: dimensions on pits and flatten areas drawn by their points
// (handles.js, polygon-edit.js, placement.js) in a real browser, against the Vite dev server with
// no Google tiles on flat stand-in ground; every request that isn't to the local server is
// blocked. Selected, an L-shaped pit has each edge's length written beside it, the right way up in
// 3D and in plan view. A click on one types a length in: the edge's end point moves along it, the
// rest stay where they are on the ground, the readouts follow, and one undo puts it back; a length
// that would cross the edges is refused, saying so. A point picked out has a box with the angle
// inside the outline there and its exact east and north to type in. A flatten area drawn by its
// points is the same, its points' heights kept. The P panel's points table edits each value as
// one step: lengths, east and north, adding a point mid-edge and taking one out (not below three).
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev
// server that's already running (started without a Maps key); TEST_SCREENSHOTS=<folder> saves
// pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5197;
const SHOTS = process.env.TEST_SCREENSHOTS;

let browser;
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
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.layout && window.twin.terrain && window.twin.planView && ! window.twin.layout.loading );
	await dropProjectModels( page );
	await page.evaluate( async () => {

		const { models, sidebar } = window.twin;
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		// Build mode, where pits show.
		if ( ! sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();
		window.edit = await import( '/src/polygon-edit.js' );
		window.kinds = await import( '/src/kinds.js' );

	} );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

function frames( n = 3 ) {

	return page.evaluate( n => new Promise( resolve => {

		const step = () => n -- <= 0 ? resolve() : requestAnimationFrame( step );
		step();

	} ), n );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// Looking down at (east, north) from `distance` m, from the south, `elevation` degrees down.
async function look( { east, north, distance, from = 180, elevation = 60 } ) {

	await page.evaluate( ( { east, north, distance, from, elevation } ) => {

		const { controls, camera, planView } = window.twin;
		planView.exit();
		controls.setMode( 'fly' );
		const r = Math.PI / 180;
		const h = distance * Math.cos( elevation * r );
		const ce = east + h * Math.sin( from * r );
		const cn = north + h * Math.cos( from * r );
		const heading = ( Math.atan2( east - ce, north - cn ) / r + 360 ) % 360;
		controls.setPose( camera.position.clone().set( - ce, distance * Math.sin( elevation * r ), cn ), heading, - elevation );

	}, { east, north, distance, from, elevation } );
	await frames();

}

// Placed and selected, the P panel shut, waiting for its handles.
async function placed( kind, params, east, north, heading = 0, view = { distance: 40 } ) {

	const i = await page.evaluate( async ( { kind, params, east, north, heading } ) => {

		const { models, sidebar, panel } = window.twin;
		sidebar.deselect();
		const entry = await models.load( { kind, params, east, north, heading, up: null } );
		window.placed = [ ...window.placed ?? [], entry ];
		sidebar.select( entry );
		panel.gui.hide();
		document.activeElement?.blur?.();
		return window.placed.length - 1;

	}, { kind, params, east, north, heading } );
	await look( { east, north, ...view } );
	await page.waitForFunction( n => window.twin.sidebar.handles.positions().filter( h => h.type === 'point' ).length === n, params.points.length );
	await frames();
	return i;

}

const dimensions = () => page.evaluate( () => window.twin.sidebar.handles.dimensions() );
const handleList = () => page.evaluate( () => window.twin.sidebar.handles.positions().map( ( { type, index, screen } ) => ( { type, index, x: screen.x, y: screen.y } ) ) );

// An entry's points as metres east and north of the site point, and its state and params.
const siteOf = i => page.evaluate( i => {

	const { state, params } = window.placed[ i ];
	return { points: params.points.map( p => [ ...window.edit.ownToSite( state, p ), ...p.slice( 2 ) ] ), params: JSON.parse( JSON.stringify( params ) ), state: { east: state.east, north: state.north, heading: state.heading } };

}, i );

const readout = ( i, label ) => page.evaluate( ( [ i, label ] ) => {

	const entry = window.placed[ i ];
	return window.kinds.getKind( entry.kind ).readouts.find( r => r.label === label ).get( entry );

}, [ i, label ] );

const near = ( a, b, within, what = '' ) => assert.ok( Math.abs( a - b ) <= within, `${ what } ${ a } vs ${ b } (within ${ within })` );

function samePoints( a, b, within, what ) {

	assert.equal( a.length, b.length, `${ what }: as many points` );
	a.forEach( ( p, k ) => {

		near( p[ 0 ], b[ k ][ 0 ], within, `${ what }: point ${ k + 1 } east` );
		near( p[ 1 ], b[ k ][ 1 ], within, `${ what }: point ${ k + 1 } north` );

	} );

}

async function undo() {

	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await frames();

}

const L = [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, - 1 ], [ - 1, - 1 ], [ - 1, 5 ], [ - 5, 5 ] ];

test( 'an L pit: each edge\'s length beside it, the right way up in 3D and in plan view', async () => {

	await placed( 'excavation', { width: 10, length: 10, depth: 2, method: 'slope', points: L }, 40, 30, 0, { distance: 24, elevation: 65 } );
	const list = await dimensions();
	assert.deepEqual( list.map( d => d.text ), [ 'E1 10.00 m', 'E2 4.00 m', 'E3 6.00 m', 'E4 6.00 m', 'E5 4.00 m', 'E6 10.00 m' ] );
	for ( const d of list ) assert.ok( d.angle > - 90 && d.angle <= 90, `E${ d.index + 1 } reads at ${ d.angle }°` );
	await shot( 'pit-3d' );

	await page.evaluate( () => window.twin.planView.enter( { east: 40, north: 30, halfHeight: 12 } ) );
	await frames( 4 );
	const flat = await dimensions();
	assert.equal( flat.length, 6, 'all six in plan view' );
	for ( const d of flat ) assert.ok( d.angle > - 90 && d.angle <= 90, `E${ d.index + 1 } reads at ${ d.angle }° in plan view` );
	// North up: the south edge (E1) reads straight across, below the pit; the east edge (E2) up the
	// screen, to its right.
	const handles = await handleList();
	const p1 = handles.find( h => h.type === 'point' && h.index === 0 );
	const e1 = flat.find( d => d.index === 0 );
	const e2 = flat.find( d => d.index === 1 );
	near( e1.angle, 0, 0.5, 'E1 across' );
	assert.ok( e1.screen.y > p1.y + 10, 'E1 below the south edge' );
	near( Math.abs( e2.angle ), 90, 0.5, 'E2 along the east edge' );
	assert.ok( e2.screen.x > handles.find( h => h.type === 'point' && h.index === 1 ).x + 10, 'E2 outside the east edge' );
	await shot( 'pit-plan' );
	// None while nothing is selected.
	await page.evaluate( () => window.twin.sidebar.deselect() );
	await frames();
	assert.equal( ( await dimensions() ).length, 0 );
	await page.evaluate( () => window.twin.planView.exit() );

} );

test( 'a click on a length types one in: only the end point moves, one undo puts it back; a crossing length is refused', async () => {

	const i = await placed( 'excavation', { width: 10, length: 10, depth: 2, method: 'slope', points: L }, 80, 30 );
	await page.evaluate( () => window.twin.planView.enter( { east: 80, north: 30, halfHeight: 12 } ) );
	await frames( 4 );
	const before = await siteOf( i );
	const top = await readout( i, 'top of the cut' );
	const e2 = ( await dimensions() ).find( d => d.index === 1 );
	await page.mouse.click( e2.screen.x, e2.screen.y );
	const input = page.locator( '.dimension-input' );
	await input.waitFor( { state: 'visible' } );
	assert.equal( await input.inputValue(), '4.00', 'its length, to type over' );
	await page.keyboard.type( '7.25' );
	await page.keyboard.press( 'Enter' );
	await frames();
	assert.ok( await input.isHidden(), 'closed' );
	const after = await siteOf( i );
	const own = after.params.points;
	assert.equal( await page.evaluate( p => window.edit.edgeLength( p, 1 ), own ), 7.25, 'edge 2 is 7.25 m' );
	samePoints( after.points.filter( ( _, k ) => k !== 2 ), before.points.filter( ( _, k ) => k !== 2 ), 0.005, 'the rest stay' );
	samePoints( [ after.points[ 2 ] ], [ [ before.points[ 2 ][ 0 ], before.points[ 1 ][ 1 ] + 7.25 ] ], 0.005, 'point 3 moved north along edge 2' );
	assert.notEqual( await readout( i, 'top of the cut' ), top, 'the readouts follow' );
	assert.match( ( await dimensions() ).find( d => d.index === 1 ).text, /^E2 7\.25 m$/ );
	await shot( 'pit-typed' );

	await undo();
	const back = await siteOf( i );
	assert.deepEqual( back.params.points, before.params.points, 'undone: its points exactly' );
	assert.deepEqual( back.state, before.state, 'and where it is' );

	// Edge 3 at 11 m would cross edge 6.
	const e3 = ( await dimensions() ).find( d => d.index === 2 );
	await page.mouse.click( e3.screen.x, e3.screen.y );
	await input.waitFor( { state: 'visible' } );
	await page.keyboard.type( '11' );
	await page.keyboard.press( 'Enter' );
	await frames();
	assert.ok( await input.isVisible(), 'still open' );
	assert.equal( await input.getAttribute( 'title' ), 'The edges would cross' );
	assert.ok( await input.evaluate( el => el.classList.contains( 'refused' ) ), 'marked' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.handles.label() ), 'The edges would cross' );
	await shot( 'pit-refused' );
	assert.deepEqual( ( await siteOf( i ) ).params, before.params, 'nothing changed' );
	await page.keyboard.press( 'Escape' );
	await frames();
	assert.ok( await input.isHidden(), 'Esc leaves it' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelection().length ), 1, 'still selected' );
	await page.evaluate( () => window.twin.planView.exit() );

} );

test( 'a point picked out: its angle, east and north, each typed in', async () => {

	const i = await placed( 'excavation', { width: 10, length: 10, depth: 2, method: 'slope', points: L }, 120, 30, 30 );
	const before = await siteOf( i );
	const p4 = ( await handleList() ).find( h => h.type === 'point' && h.index === 3 );
	await page.mouse.click( p4.x, p4.y );
	await frames();
	const box = page.locator( '.point-box' );
	await box.waitFor( { state: 'visible' } );
	assert.equal( await box.locator( 'input[name=angle]' ).inputValue(), '270.0', 'the inside corner' );
	assert.equal( await box.locator( '.point-title' ).textContent(), 'point 4' );
	near( Number( await box.locator( 'input[name=east]' ).inputValue() ), before.points[ 3 ][ 0 ], 0.005, 'its east' );
	await shot( 'pit-point-box' );

	// Its exact east and north, typed in.
	const [ e, n ] = [ Math.round( ( before.points[ 3 ][ 0 ] + 0.8 ) * 100 ) / 100, Math.round( ( before.points[ 3 ][ 1 ] - 0.6 ) * 100 ) / 100 ];
	await box.locator( 'input[name=east]' ).fill( String( e ) );
	await box.locator( 'input[name=east]' ).press( 'Enter' );
	await frames();
	await box.locator( 'input[name=north]' ).fill( String( n ) );
	await box.locator( 'input[name=north]' ).press( 'Enter' );
	await frames();
	const after = await siteOf( i );
	samePoints( [ after.points[ 3 ] ], [ [ e, n ] ], 0.01, 'point 4 where it was typed' );
	samePoints( after.points.filter( ( _, k ) => k !== 3 ), before.points.filter( ( _, k ) => k !== 3 ), 0.012, 'the rest stay' );
	await undo();
	await undo();
	samePoints( ( await siteOf( i ) ).points, before.points, 0.012, 'two steps undone' );

	// Its angle: 250° turns edge 4 about it, keeping its length.
	await frames();
	await box.locator( 'input[name=angle]' ).fill( '250' );
	await box.locator( 'input[name=angle]' ).press( 'Enter' );
	await frames();
	const turned = ( await siteOf( i ) ).params.points;
	near( await page.evaluate( p => window.edit.interiorAngle( p, 3 ), turned ), 250, 0.2, 'the angle' );
	near( await page.evaluate( p => window.edit.edgeLength( p, 3 ), turned ), 6, 0.011, 'edge 4 keeps its length' );
	assert.equal( await box.locator( 'input[name=angle]' ).inputValue(), '250.0' );
	// One that turns it inside out or crosses is refused.
	await box.locator( 'input[name=angle]' ).fill( '20' );
	await box.locator( 'input[name=angle]' ).press( 'Enter' );
	await frames();
	assert.equal( await box.locator( 'input[name=angle]' ).getAttribute( 'title' ), 'The edges would cross' );
	assert.deepEqual( ( await siteOf( i ) ).params.points, turned, 'nothing changed' );
	// Delete still takes the point out while no box has focus.
	await page.evaluate( () => document.activeElement?.blur?.() );
	await page.keyboard.press( 'Delete' );
	await frames();
	assert.equal( ( await siteOf( i ) ).params.points.length, 5, 'taken out' );
	await page.evaluate( () => window.twin.sidebar.deselect() );

} );

test( 'a flatten area by its points: the same, its points\' heights kept', async () => {

	const points = [ [ - 8, - 5, 0.5 ], [ 8, - 5, - 0.25 ], [ 8, 5 ], [ - 8, 5, 1 ] ];
	const i = await placed( 'flatten-zone', { width: 16, length: 10, surface: 'gravel', grade: 'points', points }, 160, 30 );
	const list = await dimensions();
	assert.deepEqual( list.map( d => d.text ), [ 'E1 16.00 m', 'E2 10.00 m', 'E3 16.00 m', 'E4 10.00 m' ] );
	const before = await siteOf( i );
	const e1 = list.find( d => d.index === 0 );
	await page.mouse.click( e1.screen.x, e1.screen.y );
	await page.locator( '.dimension-input' ).waitFor( { state: 'visible' } );
	await page.keyboard.type( '18.5' );
	await page.keyboard.press( 'Enter' );
	await frames();
	const after = await siteOf( i );
	near( after.points[ 1 ][ 0 ] - after.points[ 0 ][ 0 ], 18.5, 0.005, 'edge 1' );
	assert.equal( after.points[ 0 ][ 2 ], 0.5, 'point 1 keeps its height' );
	assert.equal( after.points[ 1 ][ 2 ], - 0.25, 'point 2, moved, keeps its height' );
	assert.equal( after.points[ 3 ][ 2 ], 1 );
	samePoints( [ after.points[ 0 ], after.points[ 2 ], after.points[ 3 ] ], [ before.points[ 0 ], before.points[ 2 ], before.points[ 3 ] ], 0.005, 'the rest stay' );
	await shot( 'flatten-typed' );
	await undo();
	assert.deepEqual( ( await siteOf( i ) ).params.points, before.params.points, 'undone' );
	await page.evaluate( () => window.twin.sidebar.deselect() );

} );

// The selected item's points table in the P panel: its rows' inputs and buttons.
const table = () => page.locator( '.lil-gui .points-table' ).filter( { visible: true } ).first();
const cell = ( row, key ) => table().locator( `tbody tr:nth-child( ${ row } ) input[data-key=${ key }]` );
const rowCount = () => table().locator( 'tbody tr' ).count();

async function typeCell( row, key, value ) {

	const input = cell( row, key );
	await input.fill( String( value ) );
	await input.press( 'Enter' );
	await frames();

}

async function openPanel( i ) {

	await page.evaluate( i => {

		const { panel } = window.twin;
		panel.focus( window.placed[ i ], true );

	}, i );
	await table().waitFor( { state: 'visible' } );
	await table().scrollIntoViewIfNeeded();

}

test( 'the P panel\'s points table: every value typed in as one step, points added and taken out', async () => {

	const i = await placed( 'excavation', { width: 10, length: 10, depth: 2, method: 'slope', points: L }, 200, 30 );
	await openPanel( i );
	assert.equal( await rowCount(), 6 );
	assert.equal( await cell( 2, 'length' ).inputValue(), '4.00' );
	assert.equal( await cell( 4, 'angle' ).inputValue(), '270.0' );
	assert.equal( await cell( 1, 'east' ).inputValue(), '195.00' );
	assert.equal( await cell( 1, 'north' ).inputValue(), '25.00' );
	await shot( 'table' );
	const before = await siteOf( i );
	const figures = async () => ( { top: await readout( i, 'top of the cut' ), floor: await readout( i, 'floor' ), cut: await readout( i, 'cut (bank)' ) } );
	const was = await figures();

	// Edge 2's length, as on the drawing: one step.
	const steps = await page.evaluate( () => window.twin.sidebar.history.size.undo );
	await typeCell( 2, 'length', 7.25 );
	let now = await siteOf( i );
	assert.equal( await page.evaluate( p => window.edit.edgeLength( p, 1 ), now.params.points ), 7.25 );
	samePoints( now.points.filter( ( _, k ) => k !== 2 ), before.points.filter( ( _, k ) => k !== 2 ), 0.005, 'the rest stay' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.history.size.undo ), steps + 1, 'one step' );
	assert.match( await page.evaluate( () => window.twin.sidebar.history.undoLabel ), /^edge 2 length/ );
	const changed = await figures();
	assert.notEqual( changed.top, was.top, 'the top of the cut follows' );
	assert.notEqual( changed.floor, was.floor, 'the floor follows' );
	assert.notEqual( changed.cut, was.cut, 'the cut follows' );
	assert.equal( await cell( 2, 'length' ).inputValue(), '7.25' );
	await undo();
	assert.deepEqual( ( await siteOf( i ) ).params, before.params, 'undone' );
	assert.equal( await cell( 2, 'length' ).inputValue(), '4.00', 'and the table with it' );

	// Point 3's east.
	await typeCell( 3, 'east', 204 );
	now = await siteOf( i );
	near( now.points[ 2 ][ 0 ], 204, 0.005, 'point 3 east' );
	near( now.points[ 2 ][ 1 ], before.points[ 2 ][ 1 ], 0.005, 'and its north kept' );
	samePoints( now.points.filter( ( _, k ) => k !== 2 ), before.points.filter( ( _, k ) => k !== 2 ), 0.005, 'the rest stay' );
	await undo();

	// One that would cross: marked with the reason, nothing changed.
	await typeCell( 4, 'north', 24 );
	assert.equal( await cell( 4, 'north' ).getAttribute( 'title' ), 'The edges would cross' );
	assert.ok( await cell( 4, 'north' ).evaluate( el => el.classList.contains( 'refused' ) ) );
	assert.equal( await page.locator( '.lil-gui .points-note' ).filter( { visible: true } ).textContent(), 'The edges would cross', 'said under the table' );
	await shot( 'table-refused' );
	assert.deepEqual( ( await siteOf( i ) ).params, before.params, 'nothing changed' );
	await cell( 4, 'north' ).press( 'Escape' );
	assert.equal( await cell( 4, 'north' ).inputValue(), '29.00', 'Esc puts it back' );

	// Row 2's +: a point halfway along edge 2.
	await table().locator( 'tbody tr:nth-child( 2 ) .points-insert' ).click();
	await frames();
	assert.equal( await rowCount(), 7 );
	now = await siteOf( i );
	samePoints( [ now.points[ 2 ] ], [ [ 205, 27 ] ], 0.005, 'mid-edge' );
	// Row 5's ×.
	await table().locator( 'tbody tr:nth-child( 5 ) .points-remove' ).click();
	await frames();
	assert.equal( await rowCount(), 6 );
	await undo();
	await undo();
	assert.deepEqual( ( await siteOf( i ) ).params.points, before.params.points, 'both undone' );

	// A triangle's × are greyed out, saying why.
	const t = await placed( 'excavation', { width: 10, length: 10, depth: 2, method: 'slope', points: [ [ - 5, - 4 ], [ 5, - 4 ], [ 0, 4 ] ] }, 240, 30 );
	await openPanel( t );
	assert.equal( await rowCount(), 3 );
	const remove = table().locator( 'tbody tr:nth-child( 1 ) .points-remove' );
	assert.ok( await remove.isDisabled() );
	assert.equal( await remove.getAttribute( 'title' ), 'An outline keeps at least 3 points' );
	await page.evaluate( () => {

		window.twin.panel.gui.hide();
		window.twin.sidebar.deselect();

	} );

} );

test( 'the points table for a flatten area by its points', async () => {

	const points = [ [ - 8, - 5, 0.5 ], [ 8, - 5, - 0.25 ], [ 8, 5 ], [ - 8, 5, 1 ] ];
	const i = await placed( 'flatten-zone', { width: 16, length: 10, surface: 'gravel', grade: 'points', points }, 280, 30 );
	await openPanel( i );
	assert.equal( await rowCount(), 4 );
	await typeCell( 3, 'length', 12 );
	const now = await siteOf( i );
	near( now.points[ 3 ][ 0 ] - now.points[ 2 ][ 0 ], - 12, 0.005, 'edge 3' );
	assert.equal( now.points[ 3 ][ 2 ], 1, 'point 4 keeps its height' );
	await page.evaluate( () => {

		window.twin.panel.gui.hide();
		window.twin.sidebar.deselect();

	} );

} );

test( 'no errors on the page', () => {

	assert.deepEqual( errors, [] );

} );
