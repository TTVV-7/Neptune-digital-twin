// npm run test:drive-meteors-ui: World Drive's meteor showers (src/drive-app/meteors.js) in a real
// browser on the Vite dev server, the Earth's test pad, with the clock set by the day and night's seam
// (window.worldDriveDaylightTest). Checks: near Vancouver on the Geminids' peak night the chip names
// them and streaks fly; a fireball gives a boost rush and its toast; by day there are none; the night
// sky's switch takes them away. TEST_SCREENSHOTS=<folder> saves pictures; TEST_VITE_PORT picks the
// port; window.worldDriveMeteorTest = { many } (dev only) draws that many times as many.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5596 );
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

// A page driving on the Earth's test pad at `at` ("lat,lon"), the clock at `when`.
async function drivingPage( at, when, { heading = 0, many = 1 } = {} ) {

	const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
	await context.addInitScript( ( { when, many } ) => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at: when };
		window.worldDriveMeteorTest = { many };
		window.worldDriveSkyTest = { satellites: [], aurora: null };

	}, { when, many } );
	const page = await context.newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.goto( `${ BASE }/?at=${ at }&heading=${ heading }&name=Sky` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 60000 } );
	if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

		await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
		await page.locator( '.pin-card .go' ).click();

	}

	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	return page;

}

const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) : null;

describe( 'World Drive: meteor showers', () => {

	test( 'the Geminids\' peak night near Vancouver: the chip, streaks, and a fireball\'s boost rush', async () => {

		const page = await drivingPage( '49.30,-123.14', '2026-12-14T10:00:00Z', { heading: 180, many: 25 } );
		await page.waitForFunction( () => document.querySelector( '#drive-ui .meteor-chip' ).textContent.includes( 'Geminids' ), null, { timeout: 30000 } );
		const chip = await page.evaluate( () => document.querySelector( '#drive-ui .meteor-chip' ).textContent );
		assert.match( chip, /^☄️ Geminids at their peak: ~1\d\d an hour, from the S/ );
		await page.waitForFunction( () => window.drive.meteors.flying > 0, null, { timeout: 30000 } );
		await page.waitForFunction( () => window.drive.meteors.flying >= 3, null, { timeout: 30000 } ).catch( () => {} );
		await shot( page, 'meteors-geminids' );
		// A fireball: its toast and the boost rush.
		assert.ok( await page.evaluate( () => window.drive.meteors.spawn( 'fireball' ) ) );
		await page.waitForFunction( () => document.body.textContent.includes( 'Geminid fireball! Boost rush' ), null, { timeout: 5000 } );
		await page.waitForTimeout( 900 );
		await shot( page, 'meteors-fireball' );
		await page.waitForTimeout( 1200 );
		await shot( page, 'meteors-fireball-train' );
		// The switch.
		await page.keyboard.press( 'Escape' );
		await page.locator( '#pause .sky-toggle' ).click();
		await page.locator( '#pause .resume' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		await page.waitForTimeout( 400 );
		assert.equal( await page.evaluate( () => window.drive.meteors.flying ), 0 );
		assert.equal( await page.evaluate( () => window.drive.meteors.mesh.parent ), null );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'by day: no meteors, no chip', async () => {

		const page = await drivingPage( '49.30,-123.14', '2026-12-14T21:00:00Z', { many: 25 } );
		await page.waitForTimeout( 3000 );
		assert.equal( await page.evaluate( () => window.drive.meteors.flying ), 0 );
		assert.equal( await page.evaluate( () => document.querySelector( '#drive-ui .meteor-chip' ).hidden ), true );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
