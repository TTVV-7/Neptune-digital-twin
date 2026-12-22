// npm run test:city-main-game-ui: what City Drive has from the main game (src/drive-app/city/
// main-game.js), in a real browser against World Drive's dev server: a drag of the mouse and a
// finger's swipe look round the ride (with a thumb on the steering stick and another on GAS), the
// menu's switches are the main game's own and kept, H honks, a boost pad fills the gauge, and G gets
// out to walk and back in, with the phone's buttons for all of it.
//
// The scene isn't drawn while it's tested (a city takes a software renderer seconds a frame), so
// the drive runs at real speed. Needs Playwright with Chromium. TEST_VITE_PORT picks the port;
// TEST_SCREENSHOTS=<folder> saves pictures (slow: those frames are drawn).

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5193;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

let vite, browser, desk, phone;
const errors = [];

async function open( options ) {

	const context = await browser.newContext( options );
	const page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?${ process.env.TEST_QUERY ?? 'trees=0&grass=0' }` );
	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
	// Not drawn, from here on (but for the pictures).
	await page.evaluate( () => {

		const { renderer } = window.cityDrive;
		const render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );

	} );
	return page;

}

const go = async page => {

	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.driver.grounded, null, { timeout: 60000 } );

};
const look = page => page.evaluate( () => ( { ...window.cityDrive.driver.look } ) );
const hidden = ( page, id ) => page.evaluate( name => document.getElementById( name ).hidden, id );

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => { window.drawing = true; } );
	// (Three whole frames, however long they take: a second or more each.)
	await page.evaluate( () => new Promise( done => { let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

// None of the phone's buttons and readouts lies over another, held upright or on its side.
async function clear( name ) {

	for ( const size of [ { width: 390, height: 664 }, { width: 750, height: 342 } ] ) {

		await phone.setViewportSize( size );
		await phone.waitForTimeout( 300 );
		const over = await phone.evaluate( () => {

			const all = [ ...document.querySelectorAll( '#you, #goal, #side button, .dhud-touch button, #steer-stick, #map, #weather, #time, #damage:not( [hidden] ), .dhud-cluster, .walk-stick, .walk-buttons button, .walk-get-in, .walk-fuel' ) ].filter( b => b.offsetWidth );
			const boxes = all.map( b => [ b.className || b.id || b.textContent.trim(), b.getBoundingClientRect() ] );
			const hits = [];
			for ( const [ i, [ a, p ] ] of boxes.entries() ) for ( const [ b, q ] of boxes.slice( i + 1 ) ) if ( p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1 ) hits.push( `${ a } / ${ b }` );
			return hits;

		} );
		assert.deepEqual( over, [], `${ name } at ${ size.width } × ${ size.height }` );
		await shot( phone, `${ name }-${ size.width }` );

	}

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
	desk = await open( { viewport: { width: 1280, height: 760 } } );
	phone = await open( { ...devices[ 'iPhone 14' ], defaultBrowserType: undefined } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

test( 'dragging the view with the mouse looks round the ride', async () => {

	await go( desk );
	assert.equal( ( await look( desk ) ).yaw, 0 );
	await desk.mouse.move( 640, 300 );
	await desk.mouse.down();
	await desk.mouse.move( 840, 260, { steps: 8 } );
	const held = await look( desk );
	assert.ok( Math.abs( held.yaw - 60 ) < 2, `200 px right is about 60° (${ held.yaw.toFixed( 1 ) }°)` );
	assert.ok( held.pitch > 8, `and up (${ held.pitch.toFixed( 1 ) }°)` );
	assert.equal( held.held, true );
	await shot( desk, 'desktop-look' );
	await desk.mouse.up();
	assert.equal( ( await look( desk ) ).held, false );
	// C is straight back behind.
	await desk.keyboard.press( 'KeyC' );
	await desk.keyboard.press( 'KeyC' );

} );

test( 'H honks, a pad fills the gauge, and the view widens with speed', async () => {

	await desk.keyboard.press( 'KeyH' );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.honks ), 1 );
	const filled = await desk.evaluate( async () => {

		const { driver, game, camera } = window.cityDrive;
		game.pads.enabled = true;
		driver.gauge = 0.1;
		game.pads.place( 'big', driver.east, driver.north );
		await new Promise( done => setTimeout( done, 600 ) );
		const gauge = driver.gauge;
		game.pads.enabled = false;
		const still = camera.fov;
		driver.speed = 60;
		await new Promise( done => setTimeout( done, 500 ) );
		return { gauge, still, fast: camera.fov };

	} );
	assert.ok( filled.gauge > 0.2, `the pad's boost (${ filled.gauge })` );
	assert.ok( Math.abs( filled.still - 60 ) < 1 && filled.fast > 62, `wider at speed (${ filled.still.toFixed( 1 ) } to ${ filled.fast.toFixed( 1 ) }°)` );

} );

test( 'pads that lay themselves lie on dry streets', async () => {

	const laid = await desk.evaluate( async () => {

		const { game, driver, city } = window.cityDrive;
		driver.speed = 0;
		window.cityDrive.driveAt( city.data.starts[ 0 ].at[ 0 ], city.data.starts[ 0 ].at[ 1 ], city.data.starts[ 0 ].heading );
		await new Promise( done => setTimeout( done, 2000 ) );
		game.pads.enabled = true;
		for ( let i = 0; i < 40 && game.pads.pads.filter( p => p.state === 'lit' ).length < 2; i ++ ) await new Promise( done => setTimeout( done, 500 ) );
		const spots = game.pads.pads.filter( p => p.state !== 'free' ).map( p => ( { street: city.roadsNear( - p.at.x, p.at.z, 0 ), up: city.heightAt( - p.at.x, p.at.z ) } ) );
		game.pads.enabled = false;
		return spots;

	} );
	assert.ok( laid.length >= 2, `${ laid.length } laid` );
	assert.ok( laid.every( p => p.street && p.up > 0.5 ), JSON.stringify( laid ) );

} );

test( 'G gets out to walk, and back in', async () => {

	await desk.waitForFunction( () => window.cityDrive.driver.active && Math.abs( window.cityDrive.driver.speed ) < 1 );
	// Not with the police after you.
	assert.match( await desk.evaluate( () => {

		const stars = document.getElementById( 'wanted' );
		stars.hidden = false;
		window.cityDrive.game.getOut();
		stars.hidden = true;
		return document.getElementById( 'note' ).textContent;

	} ), /police/ );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.walking ), false );
	await desk.keyboard.press( 'KeyG' );
	await desk.waitForFunction( () => window.cityDrive.game.walking );
	assert.equal( await hidden( desk, 'menu' ), true, 'no menu over the walk' );
	const at = () => desk.evaluate( () => {

		const { x, y, z } = window.cityDrive.game.onFoot.position;
		return { x, y, z, ground: window.cityDrive.groundAt( - x, z, y + 1 )?.y ?? null };

	} );
	const start = await at();
	await desk.keyboard.down( 'KeyW' );
	await desk.waitForTimeout( 3000 );
	await desk.keyboard.up( 'KeyW' );
	const end = await at();
	assert.ok( Math.hypot( end.x - start.x, end.z - start.z ) > 2, 'walked' );
	assert.ok( Math.abs( end.y - end.ground ) < 0.7, `on the ground (${ end.y.toFixed( 2 ) }, ${ end.ground?.toFixed( 2 ) })` );
	assert.equal( await hidden( desk, 'map' ), false, 'the map shows where you are' );
	await shot( desk, 'desktop-walk' );
	// Esc pauses the walk; Resume carries on with it.
	await desk.keyboard.press( 'Escape' );
	assert.equal( await hidden( desk, 'menu' ), false );
	assert.equal( await desk.evaluate( () => document.getElementById( 'resume' ).textContent ), 'Keep walking' );
	await desk.click( '#resume' );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.walking ), true );
	await desk.keyboard.press( 'KeyR' );
	await desk.waitForFunction( () => window.cityDrive.game.onFoot.near, null, { timeout: 10000 } );
	await desk.keyboard.press( 'KeyG' );
	await desk.waitForFunction( () => window.cityDrive.driver.active );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.onFoot.active ), false );
	assert.equal( await desk.evaluate( () => window.cityDrive.camera.near ), 1 );
	// Picking another ride from a walk puts the walk away.
	await desk.keyboard.press( 'KeyG' );
	await desk.waitForFunction( () => window.cityDrive.game.walking );
	await desk.keyboard.press( 'Escape' );
	await go( desk );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.onFoot.active ), false );

} );

test( 'the menu\'s switches are the main game\'s, and kept', async () => {

	await desk.keyboard.press( 'Escape' );
	await desk.click( '#settings summary' );
	await shot( desk, 'desktop-menu' );
	const before = await desk.evaluate( () => window.cityDrive.driver.walls );
	assert.equal( before, 'slide' );
	for ( const key of [ 'tricks', 'realistic', 'pads', 'camera-fx', 'music' ] ) await desk.click( `[data-set="${ key }"]` );
	const kept = await desk.evaluate( () => ( {
		walls: window.cityDrive.driver.walls, realistic: window.cityDrive.driver.realistic, motion: window.cityDrive.driver.motion, pads: window.cityDrive.game.pads.enabled, music: window.cityDrive.game.music.on,
		stored: [ 'tricks', 'realistic', 'pads', 'camera-fx', 'music' ].map( key => localStorage.getItem( `world-drive.${ key }` ) ),
	} ) );
	assert.deepEqual( kept, { walls: 'bounce', realistic: true, motion: false, pads: true, music: false, stored: [ 'on', 'on', 'on', 'off', 'off' ] } );

} );

test( 'on a phone, a swipe looks round while the stick steers and GAS is held', async () => {

	await go( phone );
	await phone.waitForFunction( () => ! document.getElementById( 'steer-stick' ).hidden );
	const cdp = await phone.context().newCDPSession( phone );
	const middle = selector => phone.evaluate( s => { const b = document.querySelector( s ).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, selector );
	const stick = await middle( '#steer-stick' ), gas = await middle( '.dhud-touch .gas' );
	const send = ( type, points ) => cdp.send( 'Input.dispatchTouchEvent', { type, touchPoints: points } );
	const thumbs = [ { ...stick, id: 1 }, { ...gas, id: 2 } ];
	await send( 'touchStart', [ thumbs[ 0 ] ] );
	await send( 'touchMove', [ { x: stick.x + 40, y: stick.y, id: 1 } ] );
	thumbs[ 0 ] = { x: stick.x + 40, y: stick.y, id: 1 };
	await send( 'touchStart', thumbs );
	await send( 'touchStart', [ ...thumbs, { x: 180, y: 380, id: 3 } ] );
	for ( let x = 190; x <= 280; x += 15 ) await send( 'touchMove', [ ...thumbs, { x, y: 380, id: 3 } ] );
	await phone.waitForTimeout( 300 );
	const during = await phone.evaluate( () => ( { yaw: window.cityDrive.driver.look.yaw, steer: window.cityDrive.driver.steerStick, speed: window.cityDrive.driver.speed } ) );
	assert.ok( during.yaw > 30, `the view turned (${ during.yaw.toFixed( 1 ) }°)` );
	assert.ok( during.steer > 0.3, `still steering (${ during.steer })` );
	assert.ok( during.speed > 0.5, `still on the gas (${ during.speed.toFixed( 1 ) } m/s)` );
	await send( 'touchEnd', [] );
	await shot( phone, 'phone-look' );

} );

test( 'on a phone, buttons for the menu, the horn and walking', async () => {

	await phone.waitForFunction( () => Math.abs( window.cityDrive.driver.speed ) < 3, null, { timeout: 30000 } );
	// None of the buttons lies over another, upright or on its side.
	await clear( 'phone' );
	await phone.setViewportSize( { width: 390, height: 664 } );
	await phone.tap( '[data-do="horn"]' );
	assert.equal( await phone.evaluate( () => window.cityDrive.game.honks ), 1 );
	await phone.tap( '[data-do="out"]' );
	await phone.waitForFunction( () => window.cityDrive.game.walking );
	assert.ok( await phone.isVisible( '.walk-stick' ) && await phone.isVisible( '.walk-jump' ) );
	assert.equal( await hidden( phone, 'steer-stick' ), true );
	await phone.waitForFunction( () => window.cityDrive.game.onFoot.near );
	await clear( 'phone-walk' );
	await phone.setViewportSize( { width: 390, height: 664 } );
	await phone.tap( '[data-do="menu"]' );
	assert.equal( await hidden( phone, 'menu' ), false );
	await phone.tap( '#resume' );
	await phone.waitForFunction( () => window.cityDrive.game.walking );
	await phone.tap( '.walk-back' );
	await phone.tap( '.walk-get-in' );
	await phone.waitForFunction( () => window.cityDrive.driver.active );
	await phone.tap( '[data-do="menu"]' );
	await phone.waitForFunction( () => ! document.getElementById( 'menu' ).hidden );

} );

test( 'nothing went wrong on the pages', () => assert.deepEqual( errors, [] ) );
