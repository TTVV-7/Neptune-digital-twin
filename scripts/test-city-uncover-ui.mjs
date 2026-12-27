// npm run test:city-uncover-ui: Uncover the Earth in City Drive (src/drive-app/city/uncover.js), in a
// real browser against World Drive's dev server, on a computer and a phone: a street driven is lit and
// counted and still is after a reload, a jump and a plane light
// what's under them, the menu's switch puts the gold on the road (off to start), and the
// city from above opens over the drive, turns, and gives the drive back.
//
// The scene isn't drawn but where it says (a city takes a software renderer seconds a frame). Needs
// Playwright with Chromium. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5197;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
// (On its own street, a straight one with room to drive.)
const START = 'Gastown';

let vite, browser, desk, phone;
const errors = [];

async function load( page ) {

	await page.goto( `${ BASE }/city/?trees=0&grass=0&wild=0&warmup=0&loan=0` );
	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
	await page.evaluate( () => {

		const { renderer } = window.cityDrive, render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );

	} );

}

async function open( options ) {

	const page = await ( await browser.newContext( options ) ).newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	// (The stall is the test's own screenshots being read back; the missing extension is this browser's.)
	page.on( 'console', m => ( m.type() === 'error' || /THREE\.|WebGL/.test( m.text() ) && m.type() === 'warning' ) && ! /ERR_FAILED|Failed to load resource|skinIndex|parallel_shader_compile|GPU stall due to ReadPixels/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await load( page );
	return page;

}

const go = page => page.evaluate( async name => {

	const { city, driveAt } = window.cityDrive, start = city.data.starts.find( s => s.name === name );
	await driveAt( ...start.at, start.heading );

}, START );
const streets = page => page.evaluate( () => { const { uncover } = window.cityDrive; return { lit: uncover.streets.pieces.filter( p => p.on ).length, share: uncover.streets.all.lit, metres: uncover.lit.metres }; } );
const tap = ( page, id ) => page.evaluate( name => document.querySelector( name ).click(), id );

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => new Promise( done => { window.drawing = true; let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

before( async () => {

	const { chromium, devices } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = spawn( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], {
		cwd: ROOT, stdio: [ 'ignore', 'pipe', 'pipe' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) },
	} );
	await new Promise( ( resolve, reject ) => {

		const timer = setTimeout( () => reject( new Error( 'The dev server didn\'t start' ) ), 60000 );
		vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && ( clearTimeout( timer ), resolve() ) );

	} );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	// (One at a time: two cities building at once starve each other of the processor.)
	desk = await open( { viewport: { width: 960, height: 600 } } );
	phone = await open( { ...devices[ 'iPhone 14' ], defaultBrowserType: undefined } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

test( 'a street driven is lit, counted, shown, and kept', async () => {

	await go( desk );
	assert.equal( ( await streets( desk ) ).lit, 0, 'a new browser has a dark city' );
	await desk.keyboard.down( 'KeyW' );
	await desk.waitForFunction( () => window.cityDrive.uncover.lit.metres > 60, null, { timeout: 60000 } );
	const words = await desk.evaluate( () => document.getElementById( 'lit' ).textContent );
	assert.match( words, /^\+\d+ mnew road$/ );
	await desk.keyboard.up( 'KeyW' );
	await desk.waitForFunction( () => /%/.test( document.getElementById( 'lit' ).textContent ), null, { timeout: 30000 } );
	assert.match( await desk.evaluate( () => document.getElementById( 'lit' ).textContent ), /^[\d.]+%Gastown$/ );
	await shot( desk, 'desk-drive' );
	const before = await streets( desk );
	await load( desk );
	const again = await streets( desk );
	assert.equal( again.lit, before.lit );
	assert.ok( Math.abs( again.metres - before.metres ) < 2 );

} );

test( 'put down somewhere else lights nothing on the way; a jump and a plane light what\'s under them', async () => {

	const robson = () => desk.evaluate( () => { const s = window.cityDrive.city.data.starts.find( one => one.name === 'Robson Street' ); return window.cityDrive.driveAt( ...s.at, s.heading ); } );
	await go( desk );
	const before = await streets( desk );
	await robson();
	await desk.waitForTimeout( 1500 );
	assert.equal( ( await streets( desk ) ).lit, before.lit );
	// Off the ground at speed: what lights between leaving it and landing.
	await desk.keyboard.down( 'KeyW' );
	await desk.waitForFunction( () => window.cityDrive.driver.speed > 12, null, { timeout: 30000 } );
	const jumped = await desk.evaluate( () => new Promise( done => {

		const { driver, uncover } = window.cityDrive;
		driver.vy = 14;
		driver.grounded = false;
		let from = null, frames = 0;
		const look = () => {

			if ( from === null ) from = uncover.lit.metres;
			if ( driver.grounded || ++ frames > 400 ) return done( { lit: uncover.lit.metres - from, frames } );
			requestAnimationFrame( look );

		};
		requestAnimationFrame( () => requestAnimationFrame( look ) );

	} ) );
	assert.ok( jumped.lit > 10, JSON.stringify( jumped ) );
	await desk.keyboard.up( 'KeyW' );
	await robson();
	await desk.keyboard.press( 'KeyT' );
	// (Space climbs, off over the roofs.)
	await desk.keyboard.down( 'Space' );
	await desk.keyboard.down( 'KeyW' );
	await desk.waitForFunction( () => window.cityDrive.driver.aircraft?.on && window.cityDrive.driver.y - window.cityDrive.city.heightAt( window.cityDrive.driver.east, window.cityDrive.driver.north ) > 15, null, { timeout: 60000 } );
	const flying = await streets( desk );
	await desk.waitForFunction( from => window.cityDrive.uncover.lit.metres > from + 150, flying.metres, { timeout: 60000 } );
	assert.ok( await desk.evaluate( () => window.cityDrive.driver.aircraft.on ) );
	await shot( desk, 'desk-plane' );
	await desk.keyboard.up( 'KeyW' );
	await desk.keyboard.up( 'Space' );

} );

for ( const name of [ 'computer', 'phone' ] ) test( `the city from above, on a ${ name }`, async () => {

	const page = name === 'phone' ? phone : desk;
	await go( page );
	await page.waitForFunction( () => ! document.getElementById( 'lit' ).hidden, null, { timeout: 30000 } );
	if ( name === 'phone' ) await tap( page, '#lit' );
	else await page.keyboard.press( 'KeyU' );
	await page.waitForFunction( () => window.cityDrive.uncover.view.since > 2.4, null, { timeout: 60000 } );
	const seen = await page.evaluate( () => ( {
		menu: document.getElementById( 'menu' ).offsetWidth, hud: document.getElementById( 'hud' ).offsetWidth, words: document.querySelector( '#uncover header' ).innerText,
		high: window.cityDrive.camera.position.y, tags: document.querySelectorAll( '#uncover .tags p:not( [hidden] )' ).length, driving: window.cityDrive.driver.active,
	} ) );
	assert.deepEqual( [ seen.menu, seen.hud, seen.driving ], [ 0, 0, false ] );
	assert.match( seen.words, /^Vancouver\s+[\d.]+%\s/ );
	assert.ok( seen.high > 400 && seen.tags >= 2, JSON.stringify( seen ) );
	// No name on the city under the words, the list or the button.
	assert.deepEqual( await page.evaluate( () => {

		const boxes = [ 'header', '.areas', '.close' ].map( part => document.querySelector( `#uncover ${ part }` ).getBoundingClientRect() ).filter( box => box.width );
		return [ ...document.querySelectorAll( '#uncover .tags p:not( [hidden] )' ) ].filter( tag => { const t = tag.getBoundingClientRect(); return boxes.some( b => t.left < b.right && t.right > b.left && t.top < b.bottom && t.bottom > b.top ); } ).map( tag => tag.innerText );

	} ), [] );
	// Drawn for real, once: its shaders and pictures are good ones.
	await page.evaluate( () => new Promise( done => { window.drawing = true; let n = 3; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await shot( page, `${ name }-above` );
	await page.evaluate( () => { window.drawing = false; } );
	// Turned by hand.
	const yaw = await page.evaluate( () => window.cityDrive.uncover.view.yaw );
	const box = page.viewportSize();
	await page.mouse.move( box.width / 2, box.height / 2 );
	await page.mouse.down();
	await page.mouse.move( box.width / 2 + 100, box.height / 2, { steps: 4 } );
	await page.mouse.up();
	assert.ok( await page.evaluate( () => window.cityDrive.uncover.view.yaw ) > yaw + 15 );
	if ( name === 'phone' ) {

		const button = await page.evaluate( () => { const { width, height, bottom } = document.querySelector( '#uncover .close' ).getBoundingClientRect(); return { width, height, bottom }; } );
		assert.ok( button.height >= 44 && button.width >= 44 && button.bottom <= box.height, JSON.stringify( button ) );
		await tap( page, '#uncover .close' );

	} else await page.keyboard.press( 'Escape' );
	await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 20000 } );
	assert.deepEqual( await page.evaluate( () => [ document.getElementById( 'uncover' ).hidden, document.getElementById( 'menu' ).hidden, window.cityDrive.camera.near < 2 ] ), [ true, true, true ] );
	await shot( page, `${ name }-back` );

} );

test( 'the gold on the road starts off, and the switch turns it on and off', async () => {

	const state = () => desk.evaluate( () => [ document.getElementById( 'gold-streets' ).checked, localStorage.getItem( 'world-drive.gold-road' ) ] );
	assert.deepEqual( await state(), [ false, null ] );
	await desk.evaluate( () => document.getElementById( 'gold-streets' ).click() );
	assert.deepEqual( await state(), [ true, 'on' ] );
	// (The road's drawn with it: a shader that won't compile is caught at the end.)
	await shot( desk, 'desk-gold-on' );
	await desk.evaluate( () => document.getElementById( 'gold-streets' ).click() );
	assert.deepEqual( await state(), [ false, 'off' ] );

} );

test( 'another place opened under the small map breaks nothing', async () => {

	await go( desk );
	await desk.waitForFunction( () => /%/.test( document.getElementById( 'lit' ).textContent ), null, { timeout: 30000 } );
	// (What opening a place does, a few times: the words' half second falls differently each time.)
	for ( let k = 0; k < 4; k ++ ) {

		await desk.evaluate( () => window.cityDrive.uncover.opened() );
		await desk.waitForTimeout( 1700 );

	}

	assert.deepEqual( await desk.evaluate( () => [ ...window.cityDrive.guard.failed.keys() ] ), [] );

} );

test( 'nothing went wrong on the way', () => assert.deepEqual( errors, [] ) );
