// npm run test:drive-flight-ui: the plane's stick on a touch screen (src/drive-app/flight-stick.js),
// in a real browser on the Vite dev server, the Earth's test pad: shown only in the plane, steering
// and climbing by how far it's dragged, centred let go, two flicks a dash; and "Tilt to fly", off by
// default, its re-centre, a tilt read as the stick. TEST_SCREENSHOTS=<folder> saves a picture.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5584 );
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

// A phone driving the go-kart at the Golden Gate on the test pad.
// `init`: more set up before the page loads (run in it).
async function phone( init ) {

	const context = await browser.newContext( { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } );
	await context.addInitScript( () => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );

	} );
	if ( init ) await context.addInitScript( init );
	const page = await context.newPage();
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.goto( BASE );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await page.evaluate( () => document.body.classList.add( 'touch' ) );
	await page.locator( '.spots button', { hasText: 'Golden Gate Bridge' } ).click();
	await page.waitForFunction( () => window.drive.panel.pinned?.name === 'Golden Gate Bridge' );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	return page;

}

const stick = page => page.locator( '#drive-ui .flight-stick' );
const toPlane = async page => {

	await page.keyboard.press( 'KeyT' );
	await page.waitForFunction( () => window.drive.driver.aircraft?.on && window.drive.driver.aircraft.phase === 'flying', null, { timeout: 30000 } );

};
// Drags the stick from its middle by ( x, y ) of its radius (y up), and holds.
async function drag( page, x, y ) {

	const box = await stick( page ).boundingBox();
	const r = box.width / 2;
	await page.mouse.move( box.x + r, box.y + r );
	await page.mouse.down();
	await page.mouse.move( box.x + r + x * r, box.y + r - y * r, { steps: 4 } );

}

describe( 'World Drive: the plane\'s stick on a phone', () => {

	test( 'tilt refused: the switch goes back off', async () => {

		const page = await phone();
		await page.evaluate( () => {

			window.DeviceOrientationEvent.requestPermission = async () => 'denied';

		} );
		await page.keyboard.press( 'Escape' );
		await page.locator( '#pause .tilt-toggle' ).click();
		await page.waitForTimeout( 200 );
		assert.equal( await page.locator( '#pause .tilt-toggle' ).isChecked(), false );
		assert.ok( await page.locator( '#pause .tilt-centre' ).isHidden() );
		await page.context().close();

	} );

	test( 'tilt left on where it must be asked for (iOS): off again after a reload, until switched on', async () => {

		const page = await phone( () => {

			localStorage.setItem( 'world-drive.tilt', 'on' );
			window.DeviceOrientationEvent.requestPermission = async () => 'granted';

		} );
		await page.keyboard.press( 'Escape' );
		await page.locator( '#pause .tilt-toggle' ).waitFor( { state: 'visible' } );
		assert.equal( await page.locator( '#pause .tilt-toggle' ).isChecked(), false );
		assert.ok( await page.locator( '#pause .tilt-centre' ).isHidden() );
		await page.context().close();

	} );

	test( 'the stick: only in the plane, steering and climbing by its share, centred let go, two flicks a dash', async () => {

		const page = await phone();
		assert.ok( await stick( page ).isHidden(), 'not driving' );
		await toPlane( page );
		await stick( page ).waitFor( { state: 'visible', timeout: 10000 } );
		await page.waitForTimeout( 1500 );
		for ( const button of [ '.left', '.right', '.drift', '.fly' ] ) assert.ok( await page.locator( `.dhud .dhud-touch ${ button }` ).isHidden(), `${ button } gives way to the stick` );
		// BOOST (the plane's boost, B) and ROLL stay; flips are the stick's own (STICK_FLIP), no button.
		assert.equal( ( await page.locator( '.dhud .dhud-touch .booster' ).textContent() ).trim(), 'BOOST' );
		assert.ok( await page.locator( '.dhud .dhud-touch .booster' ).isVisible() );
		assert.equal( await page.locator( '.dhud .dhud-touch .flip' ).count(), 0 );
		assert.equal( ( await page.locator( '.dhud .dhud-touch .reset' ).textContent() ).trim(), 'ROLL' );
		await page.screenshot( SHOTS ? { path: join( SHOTS, 'flight-stick.png' ) } : {} );
		const heading = await page.evaluate( () => window.drive.driver.heading );
		await drag( page, 0.6, 0.6 );
		const held = await page.evaluate( () => window.drive.driver.stick );
		assert.ok( held.x > 0.4 && held.y > 0.4, JSON.stringify( held ) );
		await page.waitForTimeout( 1500 );
		assert.ok( await page.evaluate( h => window.drive.driver.heading !== h, heading ) );
		await page.mouse.up();
		const let_ = await page.evaluate( () => window.drive.driver.stick );
		assert.ok( ! let_ || ( let_.x === 0 && let_.y === 0 ), JSON.stringify( let_ ) );
		// Two quick flicks left: a dash.
		const flashes = await page.evaluate( () => {

			window.flashes = [];
			const flash = window.drive.driver.hud.flash.bind( window.drive.driver.hud );
			window.drive.driver.hud.flash = ( text, ...rest ) => ( window.flashes.push( text ), flash( text, ...rest ) );
			return true;

		} );
		assert.ok( flashes );
		// Two quick flicks left, as a thumb does them (at once: the test's browser draws a frame in
		// about 0.7 s, and Playwright's mouse waits on each).
		await page.evaluate( () => {

			const stick = document.querySelector( '#drive-ui .flight-stick' );
			const box = stick.getBoundingClientRect();
			const r = box.width / 2, cx = box.left + r, cy = box.top + r;
			const at = ( type, x ) => stick.dispatchEvent( new PointerEvent( type, { pointerId: 7, clientX: cx + x * r, clientY: cy, bubbles: true } ) );
			for ( let i = 0; i < 2; i ++ ) {

				at( 'pointerdown', 0 );
				for ( const x of [ - 0.3, - 0.6, - 0.95 ] ) at( 'pointermove', x );
				at( 'pointerup', - 0.95 );

			}

		} );
		for ( let tries = 0; tries < 50 && ! await page.evaluate( () => window.flashes.includes( 'Dash!' ) ); tries ++ ) await page.waitForTimeout( 100 );
		assert.ok( await page.evaluate( () => window.flashes.includes( 'Dash!' ) ), await page.evaluate( () => JSON.stringify( { flashes: window.flashes, made: window.drive.driver.stickDashes } ) ) );
		// Back to a car: the stick goes, the buttons come back.
		await page.keyboard.press( 'KeyT' );
		await page.waitForFunction( () => ! window.drive.driver.aircraft?.on || window.drive.driver.aircraft.phase !== 'flying', null, { timeout: 30000 } );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'tilt to fly: off by default; on, a re-centre, and a tilt read as the stick', async () => {

		const page = await phone();
		// (Chrome asks for the motion sensors as iOS does: given here, as a player's tap would.)
		await page.context().grantPermissions( [ 'accelerometer', 'gyroscope' ] );
		const toggle = page.locator( '#pause .tilt-toggle' );
		await page.keyboard.press( 'Escape' );
		await toggle.waitFor( { state: 'visible' } );
		assert.equal( await toggle.isChecked(), false );
		assert.ok( await page.locator( '#pause .tilt-centre' ).isHidden() );
		await toggle.click();
		assert.ok( await page.locator( '#pause .tilt-centre' ).isVisible() );
		// (The phone's on its side, as a phone flying is: steering is its beta, a wheel's turn.)
		assert.equal( await page.evaluate( () => screen.orientation?.angle ), 90 );
		const tilt = beta => page.evaluate( b => window.dispatchEvent( Object.assign( new Event( 'deviceorientation' ), { alpha: 0, beta: b, gamma: 0 } ) ), beta );
		// Held level, re-centred (in the pause menu, before taking off: pausing lands the plane).
		await tilt( 0 );
		await page.locator( '#pause .tilt-centre' ).click();
		await page.locator( '#pause .resume' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		await toPlane( page );
		// A hand's shake (under 4°) is nothing; past it, 15° more is half the stick.
		await tilt( 3 );
		await page.waitForTimeout( 200 );
		const still = await page.evaluate( () => window.drive.driver.stick );
		assert.ok( still.x === 0 && still.y === 0, JSON.stringify( still ) );
		await tilt( 19 );
		await page.waitForTimeout( 200 );
		const at = await page.evaluate( () => window.drive.driver.stick );
		assert.ok( Math.abs( at.x - 0.5 ) < 0.1, JSON.stringify( at ) );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
