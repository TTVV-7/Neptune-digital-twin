// npm run test:drafting-ui: drafting with the markup tools (src/markups.js) in a real browser
// against the Vite dev server with no Google tiles (every request that isn't to the local server is
// blocked). A line (Shift squares it); a polyline clicked point by point, Backspace taking the last
// back, finished with Enter or a double-click, or closed with a click on its first point (its area);
// a three-point arc, a circle and a rectangle, each with what it comes to in the P panel; its line
// weight, style, closed and label in the P panel, each one undo step; a polyline's pluses and a
// line's none; undo and redo, copy and paste, save and reload; on a print sheet as lines; and drawn
// in plan view and in 3D (TEST_SCREENSHOTS=<folder> saves pictures of each).
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key).

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5229;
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
	context = await browser.newContext( { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } );
	await context.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	// Object snaps off (snap-view.js), so every click lands where these tests mean it to.
	await context.addInitScript( () => localStorage.setItem( 'twin.snaps', 'off' ) );
	page = await context.newPage();
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await ready();
	await page.evaluate( () => window.twin.layout.clear() );
	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );
	await lookDown();

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function ready( p = page ) {

	await p.waitForFunction( () => window.twin?.sidebar && window.twin.markups && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( p );

}

// Straight down on the site from above (20, 10), 70 m up: the scene's left part, clear of the
// panels on the right.
async function lookDown( p = page ) {

	await p.evaluate( () => {

		const { controls, camera } = window.twin;
		controls.setPose( camera.position.clone().set( - 20, 70, 10 ), 0, - 89.9 );

	} );
	await settle( p );

}

async function settle( p = page, ms = 300 ) {

	await p.waitForTimeout( ms );

}

// Where a point on the site (east, north, up) is on screen.
async function screen( east, north, up = 0, p = page ) {

	return p.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

async function clickAt( { x, y }, modifiers = [], p = page, wait = 150 ) {

	await p.mouse.move( x - 3, y - 3 );
	for ( const key of modifiers ) await p.keyboard.down( key );
	await p.mouse.move( x, y, { steps: 2 } );
	await p.mouse.down();
	await p.mouse.up();
	for ( const key of modifiers ) await p.keyboard.up( key );
	await settle( p, wait );

}

async function startTool( name, p = page ) {

	await p.keyboard.press( 'Escape' );
	await p.evaluate( key => window.twin.markups.tools[ key ].card.click(), name );
	await settle( p, 100 );

}

// The markups placed: name, type, where on the site each point is, and their params.
async function markups( p = page ) {

	return p.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'markup' && ! e.placing ).map( e => {

		const { east, north, up, heading } = e.state;
		const rad = heading * Math.PI / 180;
		const points = e.params.points.map( ( [ pe, pn, pu ] ) => ( { east: east + pe * Math.cos( rad ) + pn * Math.sin( rad ), north: north - pe * Math.sin( rad ) + pn * Math.cos( rad ), up: up + pu } ) );
		return { name: e.state.name, type: e.params.type, points, params: e.params };

	} ) );

}

async function labels( p = page ) {

	return p.evaluate( () => [ ...document.querySelectorAll( '.markup-label' ) ].filter( l => ! l.hidden ).map( l => l.textContent ) );

}

async function clearMarkups( p = page ) {

	await p.evaluate( () => {

		window.twin.sidebar.deselect();
		for ( const entry of [ ...window.twin.models.entries ] ) window.twin.models.remove( entry );
		window.twin.sidebar.history.clear();

	} );

}

// The P panel's readout or field value by its name ('area', 'length'...), or null if it isn't shown.
async function panel( name, p = page ) {

	return p.evaluate( name => {

		const row = [ ...document.querySelectorAll( '.lil-gui .lil-controller' ) ].find( c => c.querySelector( '.lil-name' )?.textContent.trim().toLowerCase() === name && c.offsetParent !== null );
		if ( ! row ) return null;
		const input = row.querySelector( 'input, select' );
		return input?.type === 'checkbox' ? input.checked : input?.value ?? null;

	}, name );

}

function controller( name, p = page ) {

	return p.locator( '.lil-gui .lil-controller', { has: p.locator( '.lil-name', { hasText: new RegExp( `^${ name }$`, 'i' ) } ) } );

}

function near( a, b, message, tolerance = 0.15 ) {

	assert.ok( Math.abs( a - b ) <= tolerance, `${ message }: ${ a } vs ${ b }` );

}

async function shot( name, p = page ) {

	if ( SHOTS ) await p.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

const undoLabel = () => page.evaluate( () => window.twin.sidebar.history.undoLabel );

test( 'a line: two clicks, Shift squares it; its length in the P panel, no pluses, one undo step', async () => {

	await clearMarkups();
	await startTool( 'line' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool()?.name ), 'Line' );
	await clickAt( await screen( 0, 0 ) );
	// Half drawn, its length follows the pointer.
	const to = await screen( 10, 0 );
	await page.mouse.move( to.x, to.y, { steps: 3 } );
	await settle( page, 150 );
	assert.ok( ( await labels() ).some( t => /^\d+\.\d m$/.test( t ) ), JSON.stringify( await labels() ) );
	await clickAt( await screen( 12, 1.5 ), [ 'Shift' ] );
	const [ line ] = await markups();
	assert.equal( line.name, 'Line' );
	assert.equal( line.type, 'line' );
	near( line.points[ 1 ].north, line.points[ 0 ].north, 'squared east', 0.001 );
	near( line.points[ 1 ].east - line.points[ 0 ].east, 12, 'its length' );
	// Finished, its figure is the P panel's (no label on it unless asked for).
	assert.deepEqual( await labels(), [] );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected()?.state.name ), 'Line' );
	assert.equal( await panel( 'length' ), `${ ( line.points[ 1 ].east - line.points[ 0 ].east ).toFixed( 1 ) } m` );
	assert.equal( await panel( 'area' ), null );
	assert.equal( await page.evaluate( () => document.querySelectorAll( '.handles .handle[data-handle=point]:not([hidden])' ).length ), 2 );
	assert.equal( await page.evaluate( () => document.querySelectorAll( '.handles .handle[data-handle=insert]:not([hidden])' ).length ), 0 );
	assert.equal( await undoLabel(), 'add line' );
	// No words for a drafted line: no Text on its toolbar.
	assert.equal( await page.evaluate( () => [ ...document.querySelectorAll( '.selection-toolbar button' ) ].some( b => ! b.hidden && /^text$/i.test( b.textContent.trim() ) ) ), false );

} );

test( 'a polyline: points clicked, Backspace takes one back, Enter finishes it; its running length; pluses to add a point', async () => {

	await clearMarkups();
	await startTool( 'polyline' );
	await clickAt( await screen( 0, 0 ) );
	await clickAt( await screen( 10, 0 ) );
	await clickAt( await screen( 10, 8 ) );
	// A stray point, taken back.
	await clickAt( await screen( 3, 14 ) );
	assert.equal( await page.evaluate( () => window.twin.markups.drawing.points.length ), 4 );
	await page.keyboard.press( 'Backspace' );
	await settle( page, 100 );
	assert.equal( await page.evaluate( () => window.twin.markups.drawing.points.length ), 3 );
	await clickAt( await screen( 20, 8 ) );
	// The length so far, the pointer's stretch with it, on the drawing and in the Controls panel.
	const pointer = await screen( 20, 8 );
	await page.mouse.move( pointer.x, pointer.y + 1 );
	await settle( page, 150 );
	assert.ok( ( await labels() ).some( t => /^2\d\.\d m$/.test( t ) ), JSON.stringify( await labels() ) );
	await page.keyboard.press( 'Enter' );
	await settle( page, 200 );
	const [ poly ] = await markups();
	assert.equal( poly.name, 'Polyline' );
	assert.equal( poly.params.points.length, 4 );
	assert.equal( 'closed' in poly.params, false );
	near( poly.points[ 3 ].east, 20, 'last point east' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool() ), null );
	const length = await panel( 'length' );
	near( Number.parseFloat( length ), 28, 'its length', 0.4 );
	assert.equal( await panel( 'area' ), null );
	assert.equal( await undoLabel(), 'add polyline' );
	// A plus between each two points to add one (a polyline's points aren't fixed).
	await settle( page, 200 );
	assert.equal( await page.evaluate( () => document.querySelectorAll( '.handles .handle[data-handle=point]:not([hidden])' ).length ), 4 );
	assert.equal( await page.evaluate( () => document.querySelectorAll( '.handles .handle[data-handle=insert]:not([hidden])' ).length ), 3 );
	const plus = await page.evaluate( () => {

		const r = document.querySelector( '.handles .handle[data-handle=insert]:not([hidden])' ).getBoundingClientRect();
		return { x: r.left + r.width / 2, y: r.top + r.height / 2 };

	} );
	await page.mouse.click( plus.x, plus.y );
	await settle( page, 300 );
	assert.equal( ( await markups() )[ 0 ].params.points.length, 5 );
	await page.keyboard.press( 'Control+Z' );
	await settle( page, 300 );
	assert.equal( ( await markups() )[ 0 ].params.points.length, 4 );

	// Finished with a double-click instead, where its last point goes.
	await startTool( 'polyline' );
	await clickAt( await screen( 0, - 10 ) );
	await clickAt( await screen( 8, - 10 ) );
	const end = await screen( 8, - 16 );
	await page.mouse.move( end.x, end.y, { steps: 2 } );
	await page.mouse.dblclick( end.x, end.y );
	await settle( page, 300 );
	const twice = ( await markups() ).at( - 1 );
	assert.equal( twice.params.points.length, 3 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getTool() ), null );

} );

test( 'a polyline closed by clicking its first point: a polygon, its area; closed, weight, style and label in the P panel, one step each', async () => {

	await clearMarkups();
	await startTool( 'polyline' );
	for ( const [ e, n ] of [ [ 0, 0 ], [ 10, 0 ], [ 10, 6 ], [ 0, 6 ] ] ) await clickAt( await screen( e, n ), [], page, 250 );
	// On the first point it shows closed, and its area.
	const first = await screen( 0, 0 );
	await page.mouse.move( first.x + 2, first.y + 1, { steps: 2 } );
	await settle( page, 150 );
	assert.ok( ( await labels() ).some( t => /^\d+\.\d m²$/.test( t ) ), JSON.stringify( await labels() ) );
	await clickAt( first );
	const [ polygon ] = await markups();
	assert.equal( polygon.params.closed, true );
	assert.equal( polygon.params.points.length, 4 );
	const area = Number.parseFloat( await panel( 'area' ) );
	near( area, 60, 'its area', 3 );
	near( Number.parseFloat( await panel( 'length' ) ), 32, 'round it', 0.6 );
	assert.equal( await panel( 'closed (a polygon)' ), true );

	// Its weight, its style and its label: one undo step each.
	await controller( 'line weight' ).locator( 'select' ).selectOption( { label: 'thick' } );
	await settle( page, 200 );
	assert.equal( ( await markups() )[ 0 ].params.weight, 'thick' );
	assert.match( await undoLabel(), /line weight/ );
	await controller( 'line style' ).locator( 'select' ).selectOption( { label: 'dashed' } );
	await settle( page, 200 );
	assert.equal( ( await markups() )[ 0 ].params.style, 'dashed' );
	assert.equal( await page.evaluate( () => {

		let dashed = false;
		window.twin.models.entries.find( e => e.kind === 'markup' ).pivot.traverse( o => {

			if ( o.material?.dashed ) dashed = true;

		} );
		return dashed;

	} ), true );
	assert.deepEqual( await labels(), [] );
	await controller( 'show its area' ).locator( 'input' ).check();
	await settle( page, 200 );
	assert.equal( ( await markups() )[ 0 ].params.label, true );
	assert.deepEqual( await labels(), [ `${ area.toFixed( 1 ) } m²` ] );
	await shot( 'polygon-3d' );
	// Opened: no area, the label its length.
	await controller( 'closed \\(a polygon\\)' ).locator( 'input' ).uncheck();
	await settle( page, 200 );
	assert.equal( 'closed' in ( await markups() )[ 0 ].params, false );
	assert.equal( await panel( 'area' ), null );
	assert.match( ( await labels() )[ 0 ], /^\d+\.\d m$/ );
	// Undone one at a time: closed again, then no label, solid, medium.
	for ( const [ key, value ] of [ [ 'closed', true ], [ 'label', undefined ], [ 'style', undefined ], [ 'weight', undefined ] ] ) {

		await page.evaluate( () => {

			document.activeElement?.blur();
			window.twin.sidebar.history.undo();

		} );
		await settle( page, 200 );
		assert.equal( ( await markups() )[ 0 ].params[ key ], value, `${ key } after undo` );

	}

	const plain = ( await markups() )[ 0 ].params;
	assert.equal( 'weight' in plain || 'style' in plain || 'label' in plain, false );
	assert.equal( plain.closed, true );

} );

test( 'an arc through three points, a circle and a rectangle: their figures; a click in a line is refused', async () => {

	await clearMarkups();
	// An arc from (0, 0) over (5, 5) to (10, 0): half a circle of radius 5, 15.7 m long.
	await startTool( 'arc' );
	await clickAt( await screen( 0, 0 ) );
	await clickAt( await screen( 5, 5 ) );
	// Its end in a line with the first two isn't an arc.
	await clickAt( await screen( 10, 10 ) );
	assert.equal( await page.evaluate( () => window.twin.markups.drawing?.points.length ), 2 );
	await clickAt( await screen( 10, 0 ) );
	const [ arc ] = await markups();
	assert.equal( arc.name, 'Arc' );
	assert.equal( arc.params.points.length, 3 );
	near( Number.parseFloat( await panel( 'radius' ) ), 5, 'arc radius', 0.2 );
	near( Number.parseFloat( await panel( 'length' ) ), 5 * Math.PI, 'arc length', 0.4 );
	// Drawn round it, not through its points: no handles' line through the dots.
	assert.equal( await page.evaluate( () => document.querySelectorAll( '.handles .handle[data-handle=point]:not([hidden])' ).length ), 3 );

	await startTool( 'circle' );
	await clickAt( await screen( 20, 0 ) );
	await clickAt( await screen( 24, 3 ) );
	const circle = ( await markups() ).at( - 1 );
	assert.equal( circle.name, 'Circle' );
	near( Number.parseFloat( await panel( 'radius' ) ), 5, 'circle radius', 0.2 );
	near( Number.parseFloat( await panel( 'area' ) ), 78.5, 'circle area', 4 );
	assert.equal( await undoLabel(), 'add circle' );

	await startTool( 'rectangle' );
	await clickAt( await screen( 0, 10 ) );
	await clickAt( await screen( 12, 18 ) );
	const rectangle = ( await markups() ).at( - 1 );
	assert.equal( rectangle.name, 'Rectangle' );
	near( rectangle.points[ 1 ].east - rectangle.points[ 0 ].east, 12, 'rectangle east-west' );
	near( rectangle.points[ 1 ].north - rectangle.points[ 0 ].north, 8, 'rectangle north-south' );
	near( Number.parseFloat( await panel( 'area' ) ), 96, 'rectangle area', 4 );
	assert.match( await panel( 'sides' ), /^1\d\.\d × \d\.\d m$/ );
	assert.equal( ( await markups() ).length, 3 );

} );

test( 'drawn in plan view and in 3D, labelled, with Esc cancelling one half drawn', async () => {

	await clearMarkups();
	await page.evaluate( async () => {

		const { markups } = window.twin;
		const p = ( east, north, up = 0 ) => ( { east, north, up, attach: null } );
		await markups.add( [
			{ type: 'line', label: true, points: [ p( - 2, 22 ), p( 12, 22 ) ] },
			{ type: 'polyline', label: true, colour: 'amber', weight: 'thick', points: [ p( 0, 0 ), p( 8, 0 ), p( 12, 6 ), p( 4, 9 ) ], closed: true },
			{ type: 'polyline', colour: 'green', style: 'dashed', points: [ p( - 6, - 6 ), p( 6, - 10 ), p( 16, - 6 ), p( 22, - 12 ) ] },
			{ type: 'arc', label: true, colour: 'blue', points: [ p( 16, 0 ), p( 22, 6 ), p( 28, 0 ) ] },
			{ type: 'circle', label: true, colour: 'red', points: [ p( 30, 16 ), p( 34, 16 ) ] },
			{ type: 'rectangle', label: true, weight: 'thin', points: [ p( 16, 12 ), p( 24, 20 ) ] },
		], 'add drafting' );
		window.twin.sidebar.deselect();

	} );
	await settle( page, 400 );
	assert.equal( ( await markups() ).length, 6 );
	assert.equal( ( await labels() ).length, 5 );
	assert.ok( ( await labels() ).includes( 'R 4.0 m' ), JSON.stringify( await labels() ) );
	assert.ok( ( await labels() ).includes( '8.0 × 8.0 m' ), JSON.stringify( await labels() ) );
	await shot( 'drafting-3d-top' );
	// In 3D, from the side and above.
	await page.evaluate( () => {

		const { controls, camera } = window.twin;
		controls.setPose( camera.position.clone().set( - 12, 25, - 30 ), 0, - 35 );

	} );
	await settle( page, 400 );
	await shot( 'drafting-3d' );
	await page.evaluate( () => window.twin.planView.enter( { east: 14, north: 5, halfHeight: 22 } ) );
	await settle( page, 500 );
	assert.ok( ( await labels() ).length >= 5 );
	await shot( 'drafting-plan' );

	// Esc on a polyline half drawn takes it away.
	await startTool( 'polyline' );
	await clickAt( await screen( - 10, 30 ) );
	await clickAt( await screen( - 4, 30 ) );
	await page.keyboard.press( 'Escape' );
	await settle( page, 150 );
	assert.equal( ( await markups() ).length, 6 );
	assert.equal( await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'markup' && e.placing ).length ), 0 );
	await page.evaluate( () => window.twin.planView.exit() );
	await lookDown();

} );

test( 'on a print sheet: drafted lines as lines, dashed and closed as drawn, the label as words', async () => {

	await page.evaluate( () => window.twin.legend.hold?.( true ) );
	await page.click( '#print-toggle' );
	await settle( page, 600 );
	const drawing = await page.evaluate( () => window.twin.print.drawing() );
	assert.ok( drawing, 'a sheet' );
	// The amber polygon closed, thick (0.7 mm); the green one dashed; a circle round (72 points).
	const amber = drawing.lines.filter( l => l.colour === '#c77700' );
	assert.ok( amber.some( l => l.closed && l.width === 0.7 && l.points.length === 4 ), JSON.stringify( amber ) );
	assert.ok( drawing.lines.some( l => l.dash && l.points.length === 4 && ! l.closed ) );
	assert.ok( drawing.lines.some( l => l.closed && l.points.length === 72 ) );
	assert.ok( drawing.texts.some( t => t.text === 'R 4.0 m' ) );
	assert.ok( drawing.texts.some( t => t.text === '8.0 × 8.0 m' ) );
	await shot( 'drafting-print-card' );
	await page.keyboard.press( 'Escape' );
	await page.evaluate( () => window.twin.print.close?.() );
	await settle( page, 300 );
	await page.evaluate( () => {

		window.twin.legend.hold?.( false );
		if ( window.twin.planView.on ) window.twin.planView.exit();
		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );
	await lookDown();

} );

test( 'copied and pasted, deleted and undone, saved and back after a reload as they were', async () => {

	await page.evaluate( () => window.twin.sidebar.setSelection( window.twin.models.entries.filter( e => e.kind === 'markup' && [ 'polyline', 'circle' ].includes( e.params.type ) ) ) );
	await settle( page, 200 );
	await page.keyboard.press( 'Control+C' );
	const spot = await screen( 30, - 20 );
	await page.mouse.move( spot.x, spot.y );
	await page.keyboard.press( 'Control+V' );
	await settle( page, 600 );
	const all = await markups();
	assert.equal( all.length, 9 );
	const pasted = all.slice( 6 );
	assert.deepEqual( pasted.map( m => m.type ).sort(), [ 'circle', 'polyline', 'polyline' ] );
	const polygon = all.find( m => m.params.closed );
	const copy = pasted.find( m => m.params.closed );
	assert.ok( copy, 'the polygon pasted closed' );
	assert.deepEqual( [ copy.params.weight, copy.params.colour, copy.params.label ], [ polygon.params.weight, polygon.params.colour, polygon.params.label ] );
	assert.ok( Math.abs( copy.points[ 0 ].east - polygon.points[ 0 ].east ) > 10, 'pasted elsewhere' );
	await page.keyboard.press( 'Delete' );
	await settle( page, 200 );
	assert.equal( ( await markups() ).length, 6 );
	await page.keyboard.press( 'Control+Z' );
	await settle( page, 400 );
	assert.equal( ( await markups() ).length, 9 );
	await page.keyboard.press( 'Control+Z' );
	await settle( page, 400 );
	assert.equal( ( await markups() ).length, 6 );

	// Saved: the defaults left out (no text, weight, style, closed or label unless set).
	await settle( page, 800 );
	const saved = await page.evaluate( () => window.twin.layout.getData().items.filter( i => i.kind === 'markup' ).map( i => i.params ) );
	assert.equal( saved.length, 6 );
	assert.ok( saved.every( p => ! ( 'text' in p ) && ! ( 'offset' in p ) && ! ( 'vertical' in p ) ) );
	const dashed = saved.find( p => p.style === 'dashed' );
	assert.deepEqual( Object.keys( dashed ), [ 'type', 'points', 'colour', 'style' ] );
	const before = await markups();
	await page.reload();
	await page.click( '#skip' );
	await ready();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'markup' ).length === 6 );
	await page.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );
	await lookDown();
	await settle( page, 400 );
	const after = await markups();
	assert.deepEqual( after.map( m => m.params ), before.map( m => m.params ) );
	assert.equal( ( await labels() ).length, 5 );
	assert.deepEqual( errors, [] );

} );
