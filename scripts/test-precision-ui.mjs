// npm run test:precision-ui: precise modelling in the editor (src/precision.js, snap-view.js
// moveSnap, clearance-view.js, handles.js's knob, sidebar.js's drag and rectangle) in a real
// browser against the Vite dev server with no Google tiles. In plan view: a container dragged near
// another lands corner on corner, exactly; a distance typed while dragging moves it exactly that
// far; Alt drags it freely; a click on the turning knob types a heading, and a heading typed while
// turning sets it; the distance to the container beside it is shown and, typed, moves it so it's
// exactly that far (one undo step); and an excavation drawn from a container's corner with
// "6 x 4" typed is 6 by 4 m with its corner on the container's.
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
const PORT = Number( process.env.TEST_VITE_PORT ) || 5216;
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
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.snaps && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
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

const settle = ( ms = 250 ) => page.waitForTimeout( ms );

async function screen( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// Two 20 ft containers (2.4 m across, 6.1 m long), A at (0, 0) and B at (12, 1), facing north, in plan view over (6, 0), and
// their corners as the snaps see them.
async function setUp() {

	await page.keyboard.press( 'Escape' );
	const out = await page.evaluate( async () => {

		const { sidebar, models, planView } = window.twin;
		sidebar.deselect();
		for ( const entry of [ ...models.entries ] ) models.remove( entry );
		sidebar.history.clear();
		const { loadLibrary, itemConfig } = await import( '/src/library.js' );
		const library = await loadLibrary();
		const item = library.find( i => i.id === 'container-20' );
		const a = await models.load( itemConfig( item, { east: 0, north: 0, heading: 0 } ) );
		const b = await models.load( itemConfig( item, { east: 12, north: 1, heading: 0 } ) );
		a.state.name = 'A';
		b.state.name = 'B';
		models.apply( a );
		models.apply( b );
		planView.exit();
		planView.enter( { east: 6, north: 0, halfHeight: 12 } );
		await new Promise( resolve => setTimeout( resolve, 500 ) );
		const corners = name => window.twin.snaps.candidates().points.filter( p => p.kind === 'end' && p.of === name ).map( p => p.at );
		return { a: corners( 'A' ), b: corners( 'B' ) };

	} );
	await settle( 300 );
	return out;

}

const stateOf = name => page.evaluate( name => {

	const e = window.twin.models.entries.find( x => x.state.name === name );
	return { east: e.state.east, north: e.state.north, heading: e.state.heading };

}, name );

// A point on A's body that a press reaches the canvas at (not a handle over it).
async function grabPoint() {

	for ( const [ de, dn ] of [ [ - 0.7, - 2.2 ], [ 0.7, - 2.2 ], [ - 0.7, 2.2 ], [ 0, - 1.5 ] ] ) {

		const at = await screen( de, dn );
		const free = await page.evaluate( ( { x, y } ) => document.elementFromPoint( x, y ) === window.twin.renderer.domElement, at );
		if ( free ) return { at, de, dn };

	}

	throw new Error( 'no free point on A' );

}

const max = ( list, i ) => Math.max( ...list.map( p => p[ i ] ) );
const min = ( list, i ) => Math.min( ...list.map( p => p[ i ] ) );

test( 'a dragged container lands corner on corner, exactly', async () => {

	const { a, b } = await setUp();
	// A's north-east corner onto B's north-west corner.
	const target = [ min( b, 0 ) - max( a, 0 ), max( b, 1 ) - max( a, 1 ) ];
	const { at, de, dn } = await grabPoint();
	await page.mouse.move( at.x, at.y );
	await page.mouse.down();
	const near = await screen( de + target[ 0 ] + 0.18, dn + target[ 1 ] - 0.12 );
	await page.mouse.move( ( at.x + near.x ) / 2, ( at.y + near.y ) / 2, { steps: 4 } );
	await page.mouse.move( near.x, near.y, { steps: 4 } );
	await settle( 150 );
	const tip = await page.evaluate( () => document.querySelector( '#snap-marker .tip' ).textContent );
	assert.match( tip, /Corner to corner: B/ );
	assert.match( await page.evaluate( () => document.getElementById( 'move-readout' ).textContent ), /E \+.* N .* m/ );
	await shot( 'precision-snap-drag' );
	await page.mouse.up();
	await settle();
	const s = await stateOf( 'A' );
	assert.ok( Math.abs( s.east - target[ 0 ] ) < 1e-3 && Math.abs( s.north - target[ 1 ] ) < 1e-3, `${ JSON.stringify( s ) } vs ${ target }` );
	assert.equal( await page.evaluate( () => document.getElementById( 'snap-marker' ).hidden ), true, 'marker gone once let go' );
	// One step to undo.
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	const back = await stateOf( 'A' );
	assert.deepEqual( [ back.east, back.north ], [ 0, 0 ] );

} );

test( 'Alt drags freely; a typed distance moves it exactly that far', async () => {

	await setUp();
	const { at } = await grabPoint();
	// Typed: dragged roughly east, "3.25" then Enter.
	await page.mouse.move( at.x, at.y );
	await page.mouse.down();
	await page.mouse.move( at.x + 30, at.y + 2, { steps: 4 } );
	await page.keyboard.type( '3.25' );
	assert.match( await page.evaluate( () => document.getElementById( 'move-readout' ).textContent ), /typed 3\.25, Enter/ );
	await page.keyboard.press( 'Enter' );
	await page.mouse.up();
	await settle();
	let s = await stateOf( 'A' );
	assert.deepEqual( [ s.east, s.north ], [ 3.25, 0 ] );
	// @east,north.
	const again = await screen( 3.25 - 0.7, - 2.2 );
	await page.mouse.move( again.x, again.y );
	await page.mouse.down();
	await page.mouse.move( again.x - 25, again.y + 25, { steps: 4 } );
	await page.keyboard.type( '@-1.5,2' );
	await page.keyboard.press( 'Enter' );
	await page.mouse.up();
	await settle();
	s = await stateOf( 'A' );
	assert.deepEqual( [ s.east, s.north ], [ 1.75, 2 ] );
	// Alt: dragged freely, no snap marker, even past B's corner.
	const { a, b } = await page.evaluate( () => {

		const corners = name => window.twin.snaps.candidates().points.filter( p => p.kind === 'end' && p.of === name ).map( p => p.at );
		return { a: corners( 'A' ), b: corners( 'B' ) };

	} );
	const target = [ min( b, 0 ) - max( a, 0 ), max( b, 1 ) - max( a, 1 ) ];
	const from = await screen( 1.75 - 0.7, 2 - 2.2 );
	const near = await screen( 1.75 - 0.7 + target[ 0 ] + 0.18, 2 - 2.2 + target[ 1 ] - 0.12 );
	await page.mouse.move( from.x, from.y );
	await page.mouse.down();
	await page.keyboard.down( 'Alt' );
	await page.mouse.move( near.x, near.y, { steps: 6 } );
	assert.equal( await page.evaluate( () => window.twin.snaps.marked ), null );
	await page.mouse.up();
	await page.keyboard.up( 'Alt' );
	s = await stateOf( 'A' );
	assert.ok( Math.abs( s.east - ( 1.75 + target[ 0 ] ) ) > 0.05, `moved freely, not snapped: ${ s.east }` );

} );

test( 'the turning knob: a click types a heading, and one typed while turning sets it', async () => {

	await setUp();
	await page.evaluate( () => window.twin.sidebar.select( window.twin.models.entries.find( e => e.state.name === 'A' ) ) );
	await settle( 300 );
	const knob = async () => ( await page.evaluate( () => window.twin.sidebar.handles.positions() ) ).find( h => h.type === 'turn' ).screen;
	let k = await knob();
	await page.mouse.click( k.x, k.y );
	await settle( 150 );
	const input = page.locator( '.handles .value-box input' );
	assert.equal( await input.isVisible(), true, 'a box to type the heading' );
	assert.equal( await page.locator( '.handles .value-box span' ).first().textContent(), 'heading' );
	await input.fill( '30' );
	await input.press( 'Enter' );
	await settle();
	assert.equal( ( await stateOf( 'A' ) ).heading, 30 );
	// Relative, typed while turning.
	k = await knob();
	await page.mouse.move( k.x, k.y );
	await page.mouse.down();
	await page.mouse.move( k.x + 20, k.y + 10, { steps: 3 } );
	await page.keyboard.type( '+15' );
	await page.keyboard.press( 'Enter' );
	await page.mouse.up();
	await settle();
	assert.equal( ( await stateOf( 'A' ) ).heading, 45 );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	assert.equal( ( await stateOf( 'A' ) ).heading, 30 );

} );

test( 'the distance to the container beside it shows, and typed moves it exactly that far', async () => {

	const { a, b } = await setUp();
	await page.evaluate( () => window.twin.sidebar.select( window.twin.models.entries.find( e => e.state.name === 'A' ) ) );
	await settle( 600 );
	const gap = min( b, 0 ) - max( a, 0 );
	const shown = await page.evaluate( () => window.twin.sidebar.handles.clearances() );
	const right = shown.find( c => c.side === 'right' );
	assert.ok( right, `right clearance shown: ${ JSON.stringify( shown ) }` );
	assert.equal( right.of, 'B' );
	assert.ok( Math.abs( right.distance - gap ) < 1e-3, `${ right.distance } vs ${ gap }` );
	await shot( 'precision-clearances' );
	await page.click( '.handles .clearance[data-side="right"]' );
	const input = page.locator( '.handles .clearance-input' );
	assert.equal( await input.isVisible(), true );
	await input.fill( '2.5' );
	await input.press( 'Enter' );
	await settle( 600 );
	const s = await stateOf( 'A' );
	assert.ok( Math.abs( s.east - ( gap - 2.5 ) ) < 1e-3, `moved to ${ s.east }` );
	const now = ( await page.evaluate( () => window.twin.sidebar.handles.clearances() ) ).find( c => c.side === 'right' );
	assert.ok( Math.abs( now.distance - 2.5 ) < 1e-3, `now ${ now.distance }` );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	assert.equal( ( await stateOf( 'A' ) ).east, 0 );

} );

test( 'an excavation drawn from a container\'s corner with 6 x 4 typed', async () => {

	const { a } = await setUp();
	const corner = [ min( a, 0 ), min( a, 1 ) ];
	await page.evaluate( () => [ ...document.querySelectorAll( '.card.tool' ) ].find( c => c.querySelector( '.name' )?.textContent === 'Excavation' ).click() );
	await settle( 200 );
	const start = await screen( corner[ 0 ] - 0.2, corner[ 1 ] + 0.15 );
	await page.mouse.move( start.x, start.y );
	await page.mouse.down();
	await page.mouse.move( start.x - 60, start.y + 40, { steps: 5 } );
	await page.keyboard.type( '6x4' );
	assert.match( await page.evaluate( () => document.getElementById( 'move-readout' ).textContent ), /6\.000 × 4\.000 m/ );
	await shot( 'precision-rectangle' );
	await page.keyboard.press( 'Enter' );
	await page.mouse.up();
	await settle( 800 );
	const pit = await page.evaluate( () => {

		const e = window.twin.models.entries.find( x => x.kind === 'excavation' );
		return e && { width: e.params.width, length: e.params.length, east: e.state.east, north: e.state.north, heading: e.state.heading };

	} );
	assert.ok( pit, 'an excavation' );
	assert.deepEqual( [ pit.width, pit.length ], [ 6, 4 ] );
	// Its floor's corner nearest the container's is on it.
	const rad = pit.heading * Math.PI / 180;
	const floorCorners = [ [ - 3, - 2 ], [ 3, - 2 ], [ 3, 2 ], [ - 3, 2 ] ].map( ( [ u, v ] ) => [ pit.east + u * Math.cos( rad ) + v * Math.sin( rad ), pit.north - u * Math.sin( rad ) + v * Math.cos( rad ) ] );
	const nearest = Math.min( ...floorCorners.map( c => Math.hypot( c[ 0 ] - corner[ 0 ], c[ 1 ] - corner[ 1 ] ) ) );
	assert.ok( nearest < 2e-3, `corner off by ${ nearest }` );

} );

test( 'no page errors', () => {

	assert.deepEqual( errors, [] );

} );
