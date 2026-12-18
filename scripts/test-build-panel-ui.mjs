// npm run test:build-panel-ui: World Drive Build's P panel (placement.js, panel-dress.js) as Tom's
// Figma design (Dec 2026), in a real browser against the Vite dev server in worlddrive mode with no
// Google tiles:
// - Only the selected item's settings are in the panel; selecting another swaps them, and
//   deselecting takes the panel away (it used to keep a folder for everything ever selected, open).
// - A header with the kind over the name; no "Model placement" bar.
// - Units in the boxes, not the labels (Height, [ 1 m ]); no sliders.
// - "Made by" and "Drawn" as buttons to tap, which change the solid as the dropdown did.
// - Read-only figures as readouts; Layer & phases after Position; Remove last, in red.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a
// worlddrive-mode dev server that's already running (started without a Maps key);
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5243;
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

		vite = await startVite( PORT, {}, null, [ '--mode', 'worlddrive' ] );
		base = vite.base;

	}

	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const context = await browser.newContext( { viewport: { width: 1400, height: 900 } } );
	await context.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => {

		if ( m.type() === 'error' && ! /Failed to load resource|net::ERR/.test( m.text() ) ) errors.push( m.text() );

	} );
	await page.goto( `${ base }/?prompt` );
	if ( await page.locator( '#skip' ).isVisible().catch( () => false ) ) await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.solids && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 90000 } );
	await page.evaluate( () => window.twin.solids.ready );
	await dropProjectModels( page );
	await page.evaluate( () => window.twin.layout.clear() );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

const settle = ms => page.waitForTimeout( ms );

async function shot( name ) {

	if ( SHOTS ) await page.locator( '.lil-gui.lil-root' ).screenshot( { path: join( SHOTS, `build-panel-${ name }.png` ) } );

}

async function addSolid( name, east ) {

	return page.evaluate( async ( { name, east } ) => {

		const { models } = window.twin;
		const entry = await models.load( { kind: 'solid', name, params: { profile: [ [ - 1, - 0.5 ], [ 1, - 0.5 ], [ 1, 0.5 ], [ - 1, 0.5 ] ], height: 1 }, east, north: 0, up: 0, heading: 0 } );
		return models.entries.indexOf( entry );

	}, { name, east } );

}

const select = index => page.evaluate( i => {

	const entry = window.twin.models.entries[ i ];
	window.twin.sidebar.select( entry );
	window.twin.panel.focus( entry, true );

}, index );

// What the panel shows: whether it's there, the folders shown (by title) and the open one's rows.
const panel = () => page.evaluate( () => {

	const root = document.querySelector( '.lil-gui.lil-root' );
	const shown = el => !! el && getComputedStyle( el ).display !== 'none' && el.getClientRects().length > 0;
	const folders = [ ...root.querySelectorAll( ':scope > .lil-children > .lil-gui' ) ].filter( f => f.style.display !== 'none' );
	const folder = folders[ 0 ];
	const rows = folder ? [ ...folder.querySelectorAll( '.lil-controller' ) ].filter( shown ) : [];
	return {
		visible: shown( root ),
		folders: folders.map( f => f.querySelector( '.lil-title' ).textContent ),
		kind: folder?.querySelector( '.lil-title' ).dataset.kind,
		rootTitle: shown( root.querySelector( ':scope > .lil-title' ) ),
		rows: rows.map( r => ( {
			label: r.querySelector( '.lil-name' )?.textContent,
			unit: r.querySelector( '.unit' )?.textContent ?? null,
			segments: [ ...r.querySelectorAll( '.segmented button' ) ].map( b => b.textContent + ( b.getAttribute( 'aria-checked' ) === 'true' ? '*' : '' ) ),
			slider: shown( r.querySelector( '.lil-slider' ) ),
			readout: r.classList.contains( 'readout' ),
			danger: r.classList.contains( 'danger' ),
			section: r.dataset.section ?? null,
		} ) ),
		order: folder ? [ ...folder.querySelectorAll( '.lil-controller' ) ].map( r => r.dataset.section ?? '' ) : [],
	};

} );

test( 'only the selected item is in the panel, and deselecting takes the panel away', async () => {

	const a = await addSolid( 'Pedestal A', 0 );
	const b = await addSolid( 'Pedestal B', 6 );
	await select( a );
	await settle( 200 );
	let view = await panel();
	assert.equal( view.visible, true );
	assert.deepEqual( view.folders, [ 'Pedestal A' ] );
	await select( b );
	await settle( 200 );
	view = await panel();
	assert.deepEqual( view.folders, [ 'Pedestal B' ], 'A\'s settings went when B was selected' );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	await settle( 200 );
	view = await panel();
	assert.equal( view.visible, false, 'deselected, the panel goes' );
	assert.deepEqual( view.folders, [] );
	// P still brings it back (with nothing in it but what's selected: nothing).
	await select( a );
	await settle( 200 );
	assert.deepEqual( ( await panel() ).folders, [ 'Pedestal A' ] );

} );

test( 'a header, units in the boxes, buttons for Made by and Drawn, readouts, Remove last', async () => {

	const view = await panel();
	await shot( 'solid' );
	assert.equal( view.kind, 'Solid' );
	assert.equal( view.rootTitle, false, 'no "Model placement" bar' );
	const row = label => view.rows.find( r => r.label?.toLowerCase() === label.toLowerCase() );
	assert.equal( row( 'Height' )?.unit, 'm', JSON.stringify( view.rows.map( r => r.label ) ) );
	assert.equal( row( 'East' )?.unit, 'm' );
	assert.equal( row( 'Heading' )?.unit, '°' );
	assert.ok( view.rows.every( r => ! r.slider ), 'no sliders' );
	assert.deepEqual( row( 'Made by' )?.segments, [ 'extruded*', 'revolved', 'swept' ] );
	assert.deepEqual( row( 'Drawn' )?.segments, [ 'flat, pushed up*', 'standing' ] );
	assert.equal( row( 'Volume' )?.readout, true );
	assert.equal( row( 'Height' )?.readout, false );
	assert.equal( view.rows.at( - 1 ).label, 'Remove' );
	// Labels are whole: no "(m)" left in them, and none cut off.
	assert.ok( view.rows.every( r => ! /\(/.test( r.label ?? '' ) ), JSON.stringify( view.rows.map( r => r.label ) ) );
	assert.equal( view.rows.at( - 1 ).danger, true );
	// Layer & phases (hidden until the project has layers or phases) come after Position.
	const order = view.order.filter( Boolean );
	assert.ok( order.lastIndexOf( 'Position' ) < order.indexOf( 'Layer & phases' ), order.join( ', ' ) );
	assert.equal( order.at( - 1 ), 'Item' );

} );

test( 'tapping Made by and Drawn changes the solid, as the dropdown did', async () => {

	const tap = async ( label, option ) => {

		await page.locator( '.lil-gui.lil-root .lil-controller.is-segmented:visible', { has: page.locator( '.lil-name', { hasText: new RegExp( `^${ label }$`, 'i' ) } ) } ).locator( '.segmented button', { hasText: new RegExp( `^${ option }$` ) } ).click();
		await settle( 300 );

	};
	const solid = () => page.evaluate( () => {

		const entry = window.twin.sidebar.getSelected();
		return { shape: entry.params.shape, plane: entry.params.plane ?? 'plan', volume: Math.round( window.twin.solids.figures( entry ).volume * 1000 ) / 1000 };

	} );
	await tap( 'Made by', 'swept' );
	assert.equal( ( await solid() ).shape, 'sweep' );
	assert.deepEqual( ( await panel() ).rows.find( r => r.label === 'made by' ).segments, [ 'extruded', 'revolved', 'swept*' ] );
	await tap( 'Made by', 'extruded' );
	assert.deepEqual( await solid(), { shape: 'extrude', plane: 'plan', volume: 2 } );
	await tap( 'Drawn', 'standing' );
	assert.equal( ( await solid() ).plane, 'elevation' );
	assert.deepEqual( ( await panel() ).rows.find( r => r.label === 'drawn' ).segments, [ 'flat, pushed up', 'standing*' ] );
	await tap( 'Drawn', 'flat, pushed up' );
	assert.deepEqual( await solid(), { shape: 'extrude', plane: 'plan', volume: 2 } );
	await shot( 'tapped' );
	assert.deepEqual( errors, [] );

} );

test( 'with ft-in on, length boxes show and take feet and inches; the value stays metres', async () => {

	const box = label => page.locator( '.lil-gui.lil-root .lil-controller:visible', { has: page.locator( '.lil-name', { hasText: new RegExp( `^${ label }$`, 'i' ) } ) } );
	const height = () => page.evaluate( () => window.twin.sidebar.getSelected().params.height );
	const type = async ( label, text, key = 'Enter' ) => {

		const input = box( label ).locator( 'input' );
		await input.click();
		await input.fill( text );
		await input.press( key );
		await settle( 200 );

	};
	assert.equal( await height(), 1 );
	await page.click( '#units-toggle' );
	await settle( 200 );
	assert.equal( await box( 'Height' ).locator( 'input' ).inputValue(), '3\'-3 3/8"' );
	// The box says its own unit: no "m" beside it; Heading keeps its degrees.
	assert.equal( ( await panel() ).rows.find( r => r.label === 'height' ).unit ?? '', '' );
	assert.equal( await box( 'Height' ).evaluate( r => r.classList.contains( 'has-unit' ) ), false );
	assert.equal( ( await panel() ).rows.find( r => r.label === 'heading' ).unit, '°' );
	// Typed as feet and inches, not read as 4 m while typing, and not rounded to a metric step.
	await type( 'Height', '4\' 6"' );
	assert.equal( await height(), 1.3716 );
	assert.equal( await box( 'Height' ).locator( 'input' ).inputValue(), '4\'-6"' );
	// A bare number is feet; metric typed still works.
	await type( 'Height', '2', 'Tab' );
	assert.equal( await height(), 0.6096 );
	await type( 'Height', '750 mm' );
	assert.equal( await height(), 0.75 );
	// Arrow keys go an inch a press.
	await box( 'Height' ).locator( 'input' ).click();
	await box( 'Height' ).locator( 'input' ).press( 'ArrowUp' );
	await box( 'Height' ).locator( 'input' ).press( 'Enter' );
	await settle( 200 );
	assert.equal( Math.round( await height() * 1e6 ) / 1e6, 0.7754 );
	// East is a length too.
	await type( 'East', '-1\' 0"' );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected().state.east ), - 0.3048 );
	await shot( 'imperial' );
	// Back to metres: the boxes show metres and their unit again.
	await page.click( '#units-toggle' );
	await settle( 200 );
	assert.equal( Number( await box( 'Height' ).locator( 'input' ).inputValue() ), 0.7754 );
	assert.equal( ( await panel() ).rows.find( r => r.label === 'height' ).unit, 'm' );
	assert.deepEqual( errors, [] );

} );
