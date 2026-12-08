// node --test scripts/test-extrude-ui.mjs: extruded pours (src/extrude.js) and stepped, chamfered,
// cut and VERIFY ON SITE existing work (src/existing.js) in a real browser, against the Vite dev
// server with no Google tiles: an L-shaped notched block in two tiers with chamfers, drawn as one pour
// with its exact volume, forms and P panel; the Extruded pour tool clicked round an outline; an
// existing pedestal cut (partial demo) from its P panel, drawn two-tone (hatched grey below, red above)
// with the VERIFY ON SITE tag; a section through them; and saved as given (an old existing structure
// byte for byte).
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
// Open, level ground (as test-existing-ui.mjs lays out on).
const AT = [ 1500, 1085 ];
const L1 = [ [ - 1.5, - 1 ], [ 1.5, - 1 ], [ 1.5, 0 ], [ - 0.5, 0 ], [ - 0.5, 1 ], [ - 1.5, 1 ] ];
const L2 = [ [ - 1.5, - 1 ], [ 1, - 1 ], [ 1, 0 ], [ - 0.5, 0 ], [ - 0.5, 1 ], [ - 1.5, 1 ] ];
const NOTCHED = { label: 'X1', points: L1, steps: [ { points: L1, from: 0, to: 0.6 }, { points: L2, from: 0.6, to: 1.2 } ], chamferTop: 0.05, chamferVertical: 0.05, against: [ 2 ] };
const PEDESTAL = { label: 'E1', points: [ [ - 0.5, - 0.5 ], [ 0.5, - 0.5 ], [ 0.5, 0.5 ], [ - 0.5, 0.5 ] ], height: 2, verify: true, condition: 'delaminated' };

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
		const gui = document.querySelector( '.lil-gui.lil-root' );
		if ( gui.style.display === 'none' ) window.dispatchEvent( new KeyboardEvent( 'keydown', { code: 'KeyP' } ) );
		window.placed = [];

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

async function pose( east, north, up, heading, pitch ) {

	await page.evaluate( ( [ east, north, up, heading, pitch ] ) => {

		const { controls, camera } = window.twin;
		controls.setMode( 'fly' );
		controls.setPose( camera.position.clone().set( - east, up, north ), heading, pitch );

	}, [ east, north, up, heading, pitch ] );
	await frames( 3 );

}

function screenOf( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		camera.updateMatrixWorld();
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

function place( kind, params, east, north ) {

	return page.evaluate( async ( { kind, params, east, north } ) => {

		const entry = await window.twin.models.load( { kind, name: params.label || kind, params, east, north, heading: 0, up: null } );
		window.placed = [ ...window.placed, entry ];
		return window.placed.length - 1;

	}, { kind, params, east, north } );

}

async function focus( i ) {

	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );

}

const saved = i => page.evaluate( i => JSON.parse( JSON.stringify( window.twin.models.toConfig( window.placed[ i ] ).params ) ), i );
const readout = label => page.evaluate( label => {

	const all = [ ...document.querySelectorAll( '.lil-gui .lil-controller' ) ];
	const found = all.filter( c => c.querySelector( '.lil-name' )?.textContent === label ).at( - 1 );
	return found ? found.querySelector( '.readout-note' )?.textContent ?? found.querySelector( 'input' )?.value ?? null : `no ${ label } in ${ all.map( c => c.querySelector( '.lil-name' )?.textContent ).join( '|' ) }`;

}, label );

async function shot( name ) {

	if ( ! SHOTS ) return;
	// The scene alone: deselected, every panel and label over it hidden while it's taken.
	await page.evaluate( () => {

		window.twin.sidebar.deselect();
		const canvas = window.twin.renderer.domElement;
		window.shotHidden = [];
		for ( let e = canvas; e && e !== document.body; e = e.parentElement ) {

			for ( const sibling of e.parentElement.children ) {

				if ( sibling === e || sibling.style.visibility === 'hidden' ) continue;
				sibling.style.visibility = 'hidden';
				window.shotHidden.push( sibling );

			}

		}

	} );
	await frames( 3 );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );
	await page.evaluate( () => {

		for ( const e of window.shotHidden ) e.style.visibility = '';

	} );

}

test( 'an L-shaped notched block in two tiers, chamfered: one pour, its exact volume, forms and P panel', async () => {

	const x = await place( 'extrude', NOTCHED, AT[ 0 ], AT[ 1 ] );
	assert.deepEqual( await saved( x ), NOTCHED, 'saved as given' );
	await focus( x );
	assert.match( await readout( 'size' ), /^2 tiers, 4\.00 m² on plan, 1\.20 m tall: \d\.\d{3} m³$/ );
	assert.match( await readout( 'order' ), /m³ neat, order/ );
	assert.match( await readout( 'forms' ), /m² contact \(\d+ ft², faces 1-1[0-9]\)/ );
	assert.equal( await readout( 'rebar' ), 'none' );
	// Its meshes: concrete, with no forms drawn (the quantities are in the P panel).
	const meshes = await page.evaluate( i => {

		const names = [];
		window.placed[ i ].pivot.traverse( o => o.isMesh && names.push( o.material.name ) );
		return names;

	}, x );
	assert.ok( meshes.includes( 'concrete concrete' ), meshes.join() );
	await pose( AT[ 0 ] + 2.5, AT[ 1 ] - 5.5, 4, - 20, - 30 );
	await shot( 'extrude-l-notched-chamfered' );

} );

test( 'the Extruded pour tool, clicked round an outline', async () => {

	await pose( AT[ 0 ] + 6, AT[ 1 ] - 10, 16, 0, - 55 );
	await page.evaluate( () => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === 'Extruded pour' ).click() );
	const corners = [ [ 4, - 1 ], [ 7, - 1 ], [ 7, 1 ], [ 5, 2 ] ].map( ( [ e, n ] ) => [ AT[ 0 ] + e, AT[ 1 ] + n ] );
	for ( const [ e, n ] of corners.slice( 0, - 1 ) ) {

		const s = await screenOf( e, n );
		await page.mouse.click( s.x, s.y );
		await page.waitForTimeout( 350 );

	}

	const last = await screenOf( ...corners.at( - 1 ) );
	await page.mouse.move( last.x, last.y, { steps: 3 } );
	await page.mouse.dblclick( last.x, last.y );
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'extrude' ).length === 2 );
	const made = await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'extrude' ).map( e => e.params ).at( - 1 ) );
	assert.equal( made.label, 'X2' );
	assert.equal( made.points.length, 4 );

} );

test( 'an existing pedestal cut from its P panel: two-tone, VERIFY ON SITE, the demo in its readouts', async () => {

	const old = { label: 'E9', points: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], height: 0.8 };
	const o = await place( 'existing-structure', old, AT[ 0 ] - 6, AT[ 1 ] );
	assert.equal( JSON.stringify( await saved( o ) ), JSON.stringify( old ), 'an old existing structure saves byte for byte' );
	const e = await place( 'existing-structure', PEDESTAL, AT[ 0 ] + 2.7, AT[ 1 ] + 0.5 );
	await focus( e );
	assert.ok( await page.evaluate( i => !! window.placed[ i ].pivot.getObjectByName( 'VERIFY ON SITE' ), e ) );
	await page.evaluate( () => [ ...document.querySelectorAll( '.lil-gui button' ) ].find( b => b.textContent.trim() === 'Cut (partial demo)' && b.offsetParent ).click() );
	await frames( 2 );
	const p = await page.evaluate( i => window.placed[ i ].params, e );
	assert.equal( p.levelBy, 'level' );
	assert.ok( Math.abs( p.cutAt - ( p.bottom + 1 ) ) < 1e-3, JSON.stringify( p ) );
	assert.match( await readout( 'demo' ), /^1\.00 m³ to break out \(about 2\.4 t\), 1\.00 m³ left; saw cut 4\.00 m round, 1\.00 m²$/ );
	const paints = await page.evaluate( i => {

		const names = new Set();
		window.placed[ i ].pivot.traverse( o => o.isMesh && names.add( o.material.name ) );
		return [ ...names ];

	}, e );
	assert.ok( paints.includes( 'concrete existing' ) && paints.includes( 'concrete demo' ), paints.join() );
	const kept = await saved( e );
	assert.equal( kept.verify, true );
	assert.equal( kept.condition, 'delaminated' );
	await pose( AT[ 0 ] + 1, AT[ 1 ] - 6, 3.2, 0, - 14 );
	await shot( 'existing-cut-pedestal-verify' );

} );

test( 'a section through the block and the pedestal: tiers, the cut two-tone, VERIFY ON SITE', async () => {

	await page.evaluate( async at => {

		const entry = await window.twin.models.load( { kind: 'section', name: 'Section A-A', params: { points: [ [ - 3, 0 ], [ 6, 0 ] ], label: 'A' }, east: at[ 0 ] + 0.5, north: at[ 1 ] + 1.6, up: null, heading: 0 } );
		window.twin.sections.card.open( entry );

	}, [ AT[ 0 ], AT[ 1 ] - 1.1 ] );
	await page.waitForSelector( '.site-section-card:not([hidden]) .drawing svg' );
	await frames( 3 );
	const seen = await page.evaluate( () => ( {
		parts: [ ...document.querySelectorAll( '.site-section-card .parts li' ) ].map( li => `${ li.dataset.kind }:${ li.dataset.name }` ),
		text: document.querySelector( '.site-section-card .drawing svg' ).textContent,
	} ) );
	assert.ok( seen.parts.some( p => /^existing:E1/.test( p ) ) && seen.parts.some( p => /^demo:E1/.test( p ) ), seen.parts.join() );
	assert.ok( seen.parts.some( p => /X1/.test( p ) ), seen.parts.join() );
	assert.match( seen.text, /VERIFY ON SITE/ );
	await page.evaluate( () => document.querySelector( '.site-section-card [data-zoom=fit]' )?.click() );
	if ( SHOTS ) await page.locator( '.site-section-card' ).screenshot( { path: join( SHOTS, 'extrude-section-card.png' ) } );
	await page.evaluate( () => window.twin.sections.card.close?.() );
	assert.deepEqual( errors, [] );

} );

test( 'an anchor block set on an existing footing: its cage and dowels drawn, P panel bars, following the footing', async () => {

	const [ e0, n0 ] = [ AT[ 0 ] + 14, AT[ 1 ] ];
	const rect = ( a, b, c, d ) => [ [ a, b ], [ c, b ], [ c, d ], [ a, d ] ];
	await page.evaluate( async ( [ e0, n0, fdn, ped ] ) => {

		const { models } = window.twin;
		await models.load( { id: 'exfdn', kind: 'existing-structure', name: 'EX-FDN', params: { label: 'EX-FDN', points: fdn, height: 1 }, east: e0, north: n0, heading: 0, up: null } );
		await models.load( { id: 'exped', kind: 'existing-structure', name: 'PED', params: { label: 'PED', points: ped, height: 3 }, east: e0, north: n0, heading: 0, up: null } );

	}, [ e0, n0, rect( - 1, - 2, 7, 2 ), rect( 6, - 0.5, 7, 0.5 ) ] );
	const BLOCK = { label: 'BLK', points: rect( 0, - 1.5, 6, 1.5 ), height: 2, levelBy: 'footing', on: 'exfdn', pour: 'Pour A', grout: 0.025,
		bars: { cage: { size: '25M', spacing: 0.25, faceSize: '20M', faceSpacing: 0.3 } },
		dowels: [ { into: 'exfdn', face: 'bottom', size: '25M', count: 0, spacing: 0.35, embed: 0, projection: 0, adhesive: 'epoxy' }, { into: 'exped', face: 2, size: '20M', count: 6, spacing: 0, embed: 0, projection: 0, adhesive: 'epoxy' } ], stage: 'bars' };
	const x = await place( 'extrude', BLOCK, e0, n0 );
	assert.deepEqual( await saved( x ), BLOCK, 'saved as given' );
	await focus( x );
	const fdnTop = await page.evaluate( () => {

		const fdn = window.twin.models.entries.find( e => e.id === 'exfdn' );
		return window.twin.existing.levelsOf( fdn ).top;

	} );
	const bottom = () => page.evaluate( i => window.twin.extrude.levelsOf( window.placed[ i ] ).bottom, x );
	assert.ok( Math.abs( await bottom() - fdnTop ) < 1e-6, 'its bottom on the footing\'s top' );
	assert.match( await readout( 'levels' ), /set on EX-FDN/ );
	assert.match( await readout( 'rebar' ), /25M \d+\.\d kg, 20M \d+\.\d kg/ );
	const dowels = await readout( 'dowels' );
	assert.match( dowels, /25M/ );
	assert.match( dowels, /^.*6 20M/ );
	// Bars only: the bars drawn, the concrete left out.
	const shown = await page.evaluate( i => {

		const content = window.placed[ i ].pivot.children[ 0 ];
		return { rebar: content.getObjectByName( 'rebar' )?.visible ?? null, concrete: content.getObjectByName( 'extrude' )?.visible ?? null };

	}, x );
	assert.deepEqual( shown, { rebar: true, concrete: false } );
	// P panel: the cage's spacing and a top mat of its own.
	const setField = ( label, value ) => page.evaluate( ( [ label, value ] ) => {

		const found = [ ...document.querySelectorAll( '.lil-gui .lil-controller' ) ].filter( c => c.querySelector( '.lil-name' )?.textContent === label ).at( - 1 );
		const input = found.querySelector( 'input' );
		input.value = value;
		input.dispatchEvent( new Event( 'input' ) );
		input.dispatchEvent( new Event( 'change' ) );
		input.dispatchEvent( new Event( 'blur' ) );

	}, [ label, value ] );
	await setField( 'cage: bars apart (m, 0 = none)', '0.2' );
	await setField( 'top mat (20M@250, blank = none)', '15M@200' );
	const bars = ( await saved( x ) ).bars;
	assert.equal( bars.cage.spacing, 0.2 );
	assert.deepEqual( bars.top, { size: '15M', spacing: 0.2 } );
	// The footing made taller: the block follows it up.
	await page.evaluate( () => window.twin.models.setParams( window.twin.models.entries.find( e => e.id === 'exfdn' ), { height: 1.5 } ) );
	await frames( 2 );
	assert.ok( Math.abs( await bottom() - ( fdnTop + 0.5 ) ) < 1e-6, 'it follows the footing' );
	await pose( e0 + 3, n0 - 9, 6, 0, - 22 );
	await shot( 'extrude-anchor-block-cage-dowels' );
	// The existing work hidden: the dowels into it show.
	await page.evaluate( () => {

		for ( const e of window.twin.models.entries.filter( e => e.id === 'exfdn' || e.id === 'exped' ) ) e.pivot.visible = false;

	} );
	await shot( 'extrude-anchor-block-dowels-below' );
	await page.evaluate( () => {

		for ( const e of window.twin.models.entries.filter( e => e.id === 'exfdn' || e.id === 'exped' ) ) e.pivot.visible = true;

	} );
	assert.deepEqual( errors, [] );

} );
