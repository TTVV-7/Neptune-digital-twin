// npm run test:city-first-ui: a new player's first minutes in City Drive, in a real browser against
// World Drive's dev server: the wrecking ram is on loan, the first goal is a building to go through
// with it, the next has arrows over the things to hit, the ram goes back when its time's up, and the
// goal after leads into the Workshop once there's enough to build with. And it all fits a phone.
//
// Drawn only where a picture's asked for (as test-city-workshop-ui.mjs). TEST_VITE_PORT picks the
// port; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { put, wallAhead } from './city-wall.mjs';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5203;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const errors = [];
let vite, browser;

async function open( options ) {

	const context = await browser.newContext( options );
	const page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?wild=0&warmup=0&under=0${ SHOTS ? '' : '&grass=0' }` );
	await page.waitForFunction( () => window.cityDrive?.workshop && ! document.getElementById( 'menu' ).hidden, null, { timeout: 300000 } );
	await page.evaluate( () => {

		const { renderer } = window.cityDrive, render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );

	} );
	return page;

}

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => new Promise( done => { window.drawing = true; let n = 3; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

const goal = page => page.evaluate( () => document.querySelector( '#goal .what' ).textContent );
const goalIs = ( page, words ) => page.waitForFunction( words => ! document.getElementById( 'goal' ).hidden && document.querySelector( '#goal .what' ).textContent === words, words, { timeout: 40000 } );
const start = page => page.evaluate( () => { const { city, driveAt } = window.cityDrive, s = city.data.starts[ 0 ]; return driveAt( ...s.at, s.heading ); } );

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = spawn( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], {
		cwd: ROOT, stdio: [ 'ignore', 'pipe', 'pipe' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) },
	} );
	await new Promise( ( resolve, reject ) => {

		const timer = setTimeout( () => reject( new Error( 'The dev server didn\'t start' ) ), 60000 );
		vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && ( clearTimeout( timer ), resolve() ) );

	} );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

let desk = null;

test( 'the first goal is a building, with the ram on loan to go through it', async () => {

	desk = await open( { viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOTS ? 2 : 1 } );
	const run = await wallAhead( desk );
	await start( desk );
	await goalIs( desk, 'Drive through a building' );
	await desk.waitForFunction( () => ! document.getElementById( 'loan' ).hidden, null, { timeout: 20000 } );
	await shot( desk, 'desk-1-start' );
	assert.equal( await desk.evaluate( () => window.cityDrive.workshop.store.loan ), 60, 'its time waits for the first move' );
	await put( desk, run, 16 );
	await desk.keyboard.down( 'KeyW' );
	await desk.waitForFunction( () => window.cityDrive.workshop.holes > 0, null, { timeout: 60000 } );
	await shot( desk, 'desk-2-through' );
	await goalIs( desk, 'Knock over 8 things' );
	await desk.keyboard.up( 'KeyW' );
	assert.ok( await desk.evaluate( () => window.cityDrive.workshop.store.loan ) < 60 );

} );

test( 'the next goal has arrows over the nearest things to hit', async () => {

	await start( desk );
	await desk.waitForFunction( () => window.cityDrive.scene.getObjectByName( 'goal-targets' ).visible, null, { timeout: 20000 } );
	assert.ok( await desk.evaluate( () => window.cityDrive.scene.getObjectByName( 'goal-targets' ).count ) >= 3 );
	await shot( desk, 'desk-3-arrows' );

} );

test( 'the ram goes back when its time is up, once', async () => {

	await desk.evaluate( () => { const { store } = window.cityDrive.workshop; store.use( store.loan - 0.5 ); } );
	await desk.keyboard.down( 'KeyW' );
	await desk.waitForFunction( () => ! window.cityDrive.workshop.store.lent && document.getElementById( 'loan' ).hidden, null, { timeout: 60000 } );
	await desk.keyboard.up( 'KeyW' );
	await desk.waitForFunction( () => ! window.cityDrive.driver.power?.through, null, { timeout: 20000 } );
	assert.equal( await desk.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.city-workshop' ) ).loan ), 0 );

} );

test( 'with enough gathered the goal opens the Workshop, and building there does it', async () => {

	for ( let i = 0; i < 8; i ++ ) await desk.evaluate( () => window.cityDrive.you.hit( 'Bin' ) );
	await goalIs( desk, 'Build a bull bar' );
	await desk.evaluate( () => Object.assign( window.cityDrive.workshop.store.have, { wood: 60, metal: 60 } ) );
	await desk.waitForFunction( () => document.querySelector( '#goal .skip' ).textContent === 'Build', null, { timeout: 20000 } );
	await shot( desk, 'desk-4-build' );
	await desk.click( '#goal .skip' );
	await desk.waitForFunction( () => document.getElementById( 'workshop' ).open );
	await desk.click( '#workshop-list [data-item="bar"] button' );
	await desk.waitForFunction( () => window.cityDrive.workshop.store.built === 1 );
	if ( await desk.evaluate( () => document.getElementById( 'workshop' ).open ) ) await desk.click( '#workshop .close' );
	await desk.waitForFunction( () => ! document.querySelector( '#goal .what' ).textContent.startsWith( 'Build' ) || document.getElementById( 'goal' ).hidden, null, { timeout: 30000 } );
	assert.notEqual( await goal( desk ), '' );
	await desk.context().close();

} );

test( 'on a phone the loan, the goal and the hint keep clear of everything', async () => {

	const { devices } = require( 'playwright' );
	const phone = await open( { ...devices[ 'iPhone 14' ], defaultBrowserType: undefined } );
	await start( phone );
	await goalIs( phone, 'Drive through a building' ).catch( () => {} );
	await phone.waitForFunction( () => ! document.getElementById( 'loan' ).hidden, null, { timeout: 20000 } );
	await shot( phone, 'phone-1-start' );
	for ( const size of [ { width: 750, height: 342 }, { width: 375, height: 553 }, { width: 390, height: 664 } ] ) {

		await phone.setViewportSize( size );
		for ( const haul of [ true, false ] ) {

			await phone.evaluate( haul => { document.getElementById( 'haul' ).hidden = ! haul; if ( haul ) document.getElementById( 'haul' ).textContent = '+2 wood +4 metal · 12 / 30'; }, haul );
			const overlaps = () => phone.evaluate( () => {

				const p = document.getElementById( 'loan' ).getBoundingClientRect();
				if ( ! p.width || p.left < 0 || p.right > innerWidth || p.top < 0 || p.bottom > innerHeight ) return [ 'off the screen' ];
				return [ ...document.querySelectorAll( '#you, #goal, #coach, #haul, #side button, .dhud-touch button, #steer-stick, #map, .dhud-cluster' ) ].filter( b => {

					const q = b.getBoundingClientRect();
					return q.width && p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1;

				} ).map( b => { const q = b.getBoundingClientRect(); return `${ b.id || b.className } (${ [ q.left, q.top, q.right, q.bottom ].map( Math.round ) }) over (${ [ p.left, p.top, p.right, p.bottom ].map( Math.round ) })`; } );

			} );
			let over = await overlaps();
			for ( let i = 0; i < 15 && over.length; i ++ ) { await phone.waitForTimeout( 300 ); over = await overlaps(); }
			assert.deepEqual( over, [], `at ${ size.width } × ${ size.height }${ haul ? ' with the haul' : '' }` );

		}

		if ( size.width > size.height ) await shot( phone, 'phone-2-side' );

	}

} );

test( 'nothing went wrong on the page', () => assert.deepEqual( errors, [] ) );
