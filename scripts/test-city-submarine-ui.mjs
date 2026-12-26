// npm run test:city-submarine-ui: City Drive's submarine in a real browser, in Vancouver's harbour: down, about, what
// there is to find, paused, and up again (its rules alone are test:city-submarine).
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves pictures (SHARP=2:
// twice as sharp); PHONE=1: a phone's size and buttons.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5196;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS, PHONE = !! process.env.PHONE, SHARP = Number( process.env.SHARP ) || 1;
// (ONLY=beaver,kelp: pictures of just those.)
const ONLY = process.env.ONLY?.split( ',' );

let vite, browser, page;
const errors = [];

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
	// (Small unless it's for pictures: software rendering takes a second or more over each frame of sea.)
	page = await browser.newPage( PHONE ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHARP } : { viewport: SHOTS ? { width: 1120, height: 630 } : { width: 320, height: 200 }, deviceScaleFactor: SHARP } );
	page.on( 'console', m => { if ( /error|warning/.test( m.type() ) && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) ) console.log( m.type(), m.text().slice( 0, 700 ) ); } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( BASE ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	await page.goto( `${ BASE }/city/?trees=0&loan=0` );
	await page.waitForFunction( () => ! document.getElementById( 'menu' ).hidden, null, { timeout: 400000 } );
	// (From the starting place out on the water.)
	await page.evaluate( () => {

		const start = document.getElementById( 'start' );
		start.value = [ ...start.options ].find( option => /submarine/.test( option.textContent ) ).value;
		document.getElementById( 'go' ).click();

	} );
	await page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.city.harbour?.boat(), null, { timeout: 120000 } );
	await page.evaluate( () => localStorage.removeItem( 'city-dive-vancouver' ) );

}, { timeout: 600000 } );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

const shot = async name => SHOTS && page.screenshot( { path: join( SHOTS, `${ PHONE ? 'phone-' : '' }${ name }.png` ), timeout: 240000 } );
// The game's own seconds gone by (a frame here can take a second or more, and counts for 0.1).
const pass = seconds => page.evaluate( seconds => new Promise( done => {

	let last = window.cityDrive.driver.clock;
	const until = last + seconds;
	const step = () => ( last = window.cityDrive.driver.clock ) >= until ? done() : requestAnimationFrame( step );
	step();

} ), seconds );
const state = () => page.evaluate( () => {

	const { submarine: s, driver, scene, city, sky } = window.cityDrive;
	return { on: s.on, under: s.under, y: s.sub?.y, east: driver.east, north: driver.north, speed: driver.speed, grounded: driver.grounded, machine: !! driver.machine, ride: driver.entry.pivot.visible, fog: scene.fog.far, sea: city.sea.visible, far: window.cityDrive.camera.far, found: s.sea?.found.slice(), panel: document.querySelector( '.dive-panel' )?.innerText, points: driver.score };

} );
const waitFor = ( fn, arg ) => page.waitForFunction( fn, arg, { timeout: 180000 } );

test( 'on the harbour the boat dives, down through the surface', async () => {

	await waitFor( () => window.cityDrive.driver.entry.pivot.children[ 1 ]?.visible );
	await waitFor( () => window.cityDrive.submarine.sea && ! document.getElementById( 'dive' ).hidden );
	await pass( 0.3 );
	await shot( '0-boat' );
	if ( PHONE ) await page.tap( '#dive' ); else await page.keyboard.press( 'KeyP' );
	await waitFor( () => window.cityDrive.submarine.on );
	await waitFor( () => window.cityDrive.submarine.under );
	await pass( 1.5 );
	const now = await state();
	console.log( JSON.stringify( now ) );
	assert.ok( now.under && now.machine && ! now.ride && ! now.sea && now.y < - 1.5 && now.fog < 100, JSON.stringify( now ) );
	// (No further than the water lets it: the town on the shore would flicker through the surface.)
	assert.ok( now.far < 200, JSON.stringify( now ) );
	await shot( '1-under' );

} );

test( 'Space rises, Shift goes down, W goes ahead, and the floor stops it', async () => {

	const before = await state();
	await page.keyboard.down( 'ShiftLeft' );
	await page.keyboard.down( 'KeyW' );
	await pass( 3 );
	const down = await state();
	await page.keyboard.up( 'ShiftLeft' );
	assert.ok( down.y < before.y - 3 && down.speed > 2, JSON.stringify( [ before, down ] ) );
	await page.keyboard.up( 'KeyW' );
	await page.keyboard.down( 'Space' );
	await pass( 1.5 );
	await page.keyboard.up( 'Space' );
	const up = await state();
	assert.ok( up.y > down.y, JSON.stringify( [ down, up ] ) );
	assert.ok( up.y > await page.evaluate( () => { const { sub, sea } = window.cityDrive.submarine; return sea.bed.floor( sub.east, sub.north ); } ) );

} );

test( 'each thing there is to find is there, and found once', async () => {

	const { points } = await state();
	const finds = await page.evaluate( () => window.cityDrive.submarine.sea.finds.map( ( { id, at, near, heading } ) => ( { id, at, near, heading } ) ) );
	for ( const { id, at, near, heading } of finds.filter( f => ! ONLY || ONLY.includes( f.id ) ) ) {

		// From a little way off and over it, looking at it.
		await page.evaluate( ( { at, near, heading } ) => {

			const { submarine, driver } = window.cityDrive, { sub, sea } = submarine, turn = ( heading + 65 ) * Math.PI / 180, off = near * 0.9;
			const e = at[ 0 ] + Math.sin( turn ) * off, n = at[ 1 ] + Math.cos( turn ) * off;
			Object.assign( sub, { east: e, north: n, y: Math.min( - 4, Math.max( sea.bed.floor( e, n ), sea.bed.floor( ...at ) ) + 4.5 ), heading: heading + 65 + 194, speed: 0, vy: 0 } );
			driver.view = sub.heading;
			driver.cameraCut = true;
			sea.water.floorRound( e, n, true );

		}, { at, near, heading } );
		await waitFor( id => window.cityDrive.submarine.sea.found.includes( id ), id );
		await pass( 0.4 );
		await shot( `find-${ id }` );

	}

	const now = await state();
	console.log( JSON.stringify( now ) );
	// (400 each; the last, the chest at 1,500 with 3,000 for the lot, is two at once: half as much again.)
	if ( ! ONLY ) assert.equal( now.found.length, finds.length ), assert.equal( now.points - points, 8 * 400 + 4500 * 1.5 );
	assert.equal( new Set( now.found ).size, now.found.length );
	assert.deepEqual( await page.evaluate( () => JSON.parse( localStorage.getItem( 'city-dive-vancouver' ) ) ), now.found );

} );

test( 'paused under water, it is still under water', async () => {

	const before = await state();
	await page.evaluate( () => window.cityDrive.game.pause() );
	await waitFor( () => ! window.cityDrive.driver.active );
	// (Behind the menu there's the submarine alone, not the boat it was as well.)
	await page.evaluate( () => new Promise( done => requestAnimationFrame( () => requestAnimationFrame( done ) ) ) );
	assert.equal( await page.evaluate( () => window.cityDrive.driver.entry.pivot.visible ), false );
	await page.evaluate( () => document.getElementById( 'resume' ).click() );
	await waitFor( () => window.cityDrive.driver.active && window.cityDrive.driver.machine );
	const now = await state();
	assert.ok( now.on && now.under && Math.hypot( now.east - before.east, now.north - before.north ) < 5, JSON.stringify( [ before, now ] ) );

} );

test( 'P brings it back up, a boat with everything as it was', async () => {

	if ( PHONE ) await page.tap( '#dive' ); else await page.keyboard.press( 'KeyP' );
	await waitFor( () => ! window.cityDrive.submarine.on );
	await pass( 0.4 );
	const now = await state();
	console.log( JSON.stringify( now ) );
	assert.ok( ! now.under && ! now.machine && now.ride && now.sea && now.far > 10000 && now.fog > 1000, JSON.stringify( now ) );
	await shot( '2-back-up' );

} );

test( 'held up at the top it breaks the surface by itself', async () => {

	await page.evaluate( () => window.cityDrive.submarine.dive() );
	await waitFor( () => window.cityDrive.submarine.under );
	await pass( 1 );
	await page.keyboard.down( 'Space' );
	await waitFor( () => ! window.cityDrive.submarine.on );
	await page.keyboard.up( 'Space' );
	assert.ok( ( await state() ).ride );

} );

test( 'no page errors', () => assert.deepEqual( errors, [] ) );
test( 'no part of the game failed', async () => assert.deepEqual( await page.evaluate( () => [ ...window.cityDrive.guard.failed.keys?.() ?? [] ] ), [] ) );
