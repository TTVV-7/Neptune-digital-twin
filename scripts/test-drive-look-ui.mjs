// npm run test:drive-look-ui: free look (src/drive-app/look.js, drive.js's lookBy), in a real browser
// on the Vite dev server, the Earth's test pad: a mouse dragged over the view turns it round the car
// without steering, staying put while stopped and swinging back behind once moving; a swipe on a
// phone does the same with another finger holding GAS, and the plane looks round and comes back too.
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5586 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

let browser;
let vite;

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

// Driving the go-kart at the Golden Gate on the test pad, on a desktop or (phone) a phone.
async function drive( phone ) {

	const context = await browser.newContext( phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( () => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );

	} );
	const page = await context.newPage();
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.goto( BASE );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	if ( phone ) await page.evaluate( () => document.body.classList.add( 'touch' ) );
	await page.locator( '.spots button', { hasText: 'Golden Gate Bridge' } ).click();
	await page.waitForFunction( () => window.drive.panel.pinned?.name === 'Golden Gate Bridge' );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	await page.waitForTimeout( 1000 );
	return page;

}

const state = page => page.evaluate( () => {

	const { driver } = window.drive;
	const { camera } = driver;
	const base = driver.entry.pivot.getWorldPosition( camera.position.clone() );
	return {
		yaw: driver.look.yaw, pitch: driver.look.pitch, heading: driver.heading, steer: driver.steer, speed: driver.speed,
		// The camera's bearing round the car, against the car's heading (0: straight behind; the
		// camera of a look right, +90, on its left: −90).
		around: ( ( Math.atan2( camera.position.x - base.x, camera.position.z - base.z ) * 180 / Math.PI - ( 180 - driver.heading ) ) % 360 + 540 ) % 360 - 180,
		up: camera.position.y - base.y,
	};

} );

// Drags the mouse over the view from its middle by ( dx, dy ) px.
async function dragView( page, dx, dy, { button = 'left', release = true } = {} ) {

	const { width, height } = page.viewportSize();
	await page.mouse.move( width / 2, height / 2 );
	await page.mouse.down( { button } );
	await page.mouse.move( width / 2 + dx, height / 2 + dy, { steps: 10 } );
	if ( release ) await page.mouse.up( { button } );

}

describe( 'World Drive: free look', () => {

	test( 'desktop: a drag looks round without steering; stays while stopped, swings back once moving', async () => {

		const page = await drive( false );
		const before = await state( page );
		assert.equal( before.yaw, 0 );
		assert.ok( Math.abs( before.around ) < 15, JSON.stringify( before ) );
		assert.match( await page.locator( '.dhud-keys' ).innerHTML(), /look around/ );
		assert.match( await page.locator( '#drive-ui .keys' ).innerHTML(), /Look around/ );
		await dragView( page, 300, 0, { release: false } );
		await page.waitForTimeout( 1200 );
		const turned = await state( page );
		assert.ok( Math.abs( turned.yaw - 90 ) < 2, JSON.stringify( turned ) );
		assert.equal( turned.heading, before.heading, 'it only looks' );
		assert.equal( turned.steer, 0 );
		assert.ok( Math.abs( turned.around + 90 ) < 25, `the camera's round to the side: ${ JSON.stringify( turned ) }` );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'look-desktop-side.png' ) } );
		await page.mouse.up();
		// Stopped: it stays.
		await page.waitForTimeout( 2500 );
		assert.ok( Math.abs( ( await state( page ) ).yaw - 90 ) < 2 );
		// Up and down, with the right button too: up looks up (the camera lower), down from above.
		await dragView( page, 0, 400, { button: 'right' } );
		const down = await state( page );
		assert.equal( down.pitch, - 55 );
		await page.waitForTimeout( 1200 );
		assert.ok( ( await state( page ) ).up > before.up + 1, 'looking down from higher up' );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'look-desktop-above.png' ) } );
		// Moving: back behind within a few seconds.
		await page.keyboard.down( 'KeyW' );
		await page.waitForFunction( () => window.drive.driver.look.yaw === 0 && window.drive.driver.look.pitch === 0, null, { timeout: 15000 } );
		await page.keyboard.up( 'KeyW' );
		await page.waitForTimeout( 1200 );
		const back = await state( page );
		assert.ok( Math.abs( back.around ) < 20, JSON.stringify( back ) );
		// C snaps it back at once.
		await dragView( page, - 200, 0 );
		assert.ok( ( await state( page ) ).yaw < - 50 );
		await page.keyboard.press( 'KeyC' );
		assert.equal( ( await state( page ) ).yaw, 0 );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'phone: a swipe on the view looks while another finger holds GAS; buttons keep their own finger', async () => {

		const page = await drive( true );
		const { width, height } = page.viewportSize();
		// The middle of the view is the view itself, not something over it.
		assert.equal( await page.evaluate( ( [ x, y ] ) => document.elementFromPoint( x, y )?.tagName, [ width / 2, height / 2 ] ), 'CANVAS' );
		const gas = await page.locator( '.dhud .dhud-touch [data-key="KeyW"]' ).first().boundingBox();
		const cdp = await page.context().newCDPSession( page );
		const gasAt = { x: gas.x + gas.width / 2, y: gas.y + gas.height / 2, id: 1 };
		const touch = ( type, points ) => cdp.send( 'Input.dispatchTouchEvent', { type, touchPoints: points } );
		await touch( 'touchStart', [ gasAt ] );
		await page.waitForTimeout( 300 );
		// A second finger swipes left across the middle: the view turns left.
		await touch( 'touchStart', [ gasAt, { x: width / 2, y: height / 2, id: 2 } ] );
		for ( let i = 1; i <= 10; i ++ ) await touch( 'touchMove', [ gasAt, { x: width / 2 - i * 20, y: height / 2, id: 2 } ] );
		await page.waitForTimeout( 500 );
		const looked = await state( page );
		// (Left: about 90°, less what the touch's slop keeps back.)
		assert.ok( looked.yaw < - 60 && looked.yaw > - 95, JSON.stringify( looked ) );
		assert.equal( looked.steer, 0, 'the swipe never steers' );
		assert.ok( await page.evaluate( () => window.drive.driver.keys.has( 'KeyW' ) ), 'GAS still held' );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'look-phone-side.png' ) } );
		await touch( 'touchEnd', [ gasAt ] );
		await page.waitForTimeout( 500 );
		assert.equal( ( await state( page ) ).yaw, looked.yaw, 'held while the finger stays' );
		await touch( 'touchEnd', [] );
		// Let go while moving: back behind.
		await page.waitForFunction( () => window.drive.driver.look.yaw === 0, null, { timeout: 15000 } );
		await cdp.detach();
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'the plane: looks round, and swings back behind on its own', async () => {

		const page = await drive( false );
		await page.keyboard.press( 'KeyT' );
		await page.waitForFunction( () => window.drive.driver.aircraft?.on && window.drive.driver.aircraft.phase === 'flying', null, { timeout: 30000 } );
		await page.waitForTimeout( 1000 );
		const heading = ( await state( page ) ).heading;
		await dragView( page, 600, 0, { release: false } );
		await page.waitForTimeout( 800 );
		const looked = await state( page );
		assert.ok( Math.abs( Math.abs( looked.yaw ) - 180 ) < 2, JSON.stringify( looked ) );
		assert.ok( Math.abs( ( ( looked.heading - heading ) % 360 + 540 ) % 360 - 180 ) < 5, 'still flying the same way' );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'look-plane-behind.png' ) } );
		await page.mouse.up();
		await page.waitForFunction( () => window.drive.driver.look.yaw === 0, null, { timeout: 15000 } );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
