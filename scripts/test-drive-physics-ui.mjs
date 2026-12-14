// npm run test:drive-physics-ui: real physics (src/drive-physics.js, Rapier; docs/world-drive.md "Real
// physics") in a real browser on the Vite dev server, on the Earth's test pad at the Golden Gate. Off by
// default, Rapier isn't fetched; turned on in the pause menu it loads, the car drives on it (the gas takes
// it forward on its wheels, and Space is a handbrake on the HUD), and turned off again it's driven as
// before. A challenge's run is never on it.
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5593 );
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

async function drive( { physics = false } = {} ) {

	const context = await browser.newContext( { viewport: { width: 960, height: 540 } } );
	await context.addInitScript( physics => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		if ( physics ) localStorage.setItem( 'world-drive.physics', 'on' );

	}, physics );
	const page = await context.newPage();
	page.errors = [];
	page.rapier = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	page.on( 'request', request => /rapier/i.test( request.url() ) && page.rapier.push( request.url() ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.goto( BASE );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await page.locator( '.spots button', { hasText: 'Golden Gate Bridge' } ).click();
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	return page;

}

const state = page => page.evaluate( () => {

	const d = window.drive.driver;
	return { state: d.physicsState, physical: d.physical, east: d.east, north: d.north, y: d.y, speed: d.speed, grounded: d.grounded, handbrake: d.handbrake, space: document.querySelector( '#hud .drift' )?.textContent ?? '' };

} );

describe( 'World Drive real physics', () => {

	test( 'off by default: Rapier is not fetched, and the car drives as before', async () => {

		const page = await drive();
		await page.waitForTimeout( 3000 );
		const s = await state( page );
		assert.equal( s.state, 'off' );
		assert.equal( s.physical, false );
		assert.deepEqual( page.rapier, [] );
		assert.equal( await page.locator( '#pause .physics-toggle' ).isChecked(), false );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'on: it loads, the car drives on its wheels, and off again it is the arcade car', async () => {

		const page = await drive( { physics: true } );
		await page.waitForFunction( () => window.drive.driver.physical, null, { timeout: 120000 } );
		assert.ok( page.rapier.length > 0, 'Rapier fetched' );
		const start = await state( page );
		assert.ok( start.handbrake, 'Space is a handbrake' );
		await page.keyboard.down( 'KeyW' );
		await page.waitForFunction( () => Math.abs( window.drive.driver.speed ) > 3, null, { timeout: 60000 } );
		await page.waitForTimeout( 1500 );
		await page.keyboard.up( 'KeyW' );
		const moved = await state( page );
		assert.ok( moved.physical, 'still on real physics' );
		assert.ok( Math.hypot( moved.east - start.east, moved.north - start.north ) > 1, 'went somewhere' );
		assert.ok( Math.abs( moved.y - start.y ) < 3, `on the pad (${ start.y.toFixed( 2 ) } → ${ moved.y.toFixed( 2 ) })` );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'physics-on.png' ) } );

		// Off in the pause menu.
		await page.keyboard.press( 'KeyP' ).catch( () => {} );
		await page.evaluate( () => {

			const toggle = document.querySelector( '#pause .physics-toggle' );
			toggle.checked = false;
			toggle.dispatchEvent( new Event( 'change' ) );

		} );
		await page.waitForFunction( () => ! window.drive.driver.physical, null, { timeout: 10000 } );
		assert.equal( await page.evaluate( () => localStorage.getItem( 'world-drive.physics' ) ), 'off' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
