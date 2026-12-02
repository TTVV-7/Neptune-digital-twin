// npm run test:drive-weather-ui: World Drive's live weather (src/drive-app/weather.js) in a real
// browser on the Vite dev server, the Earth's test pad, with /api/weather answered here (the
// Worker's half is test-drive-weather.mjs) and the page told it's a supporter's through its seam
// (window.worldDriveWeatherTest, dev only). Checks: a supporter in moderate rain gets the chip, the
// rain, the drops on the screen, fog no nearer than 250 m and the wind; Live weather off takes it
// all away; Weather effects off keeps the looks and stops the wind; signed out (no seam), no chip
// and nothing asked; on the Moon it all goes; and a challenge's run has no wind.
// TEST_SCREENSHOTS=<folder> saves pictures; TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5583 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const RAIN = { kind: 'rain', strength: 'moderate', temp: 11.2, text: 'moderate rain', wind: 12.5, windFrom: 270, cloud: 0.9, visibility: 6000, until: Date.now() + 15 * 60e3 };
const SNOW = { kind: 'snow', strength: 'heavy', temp: - 6.2, text: 'heavy snow', wind: 4, windFrom: 0, cloud: 1, visibility: 400, until: Date.now() + 15 * 60e3 };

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

// A page driving on the Earth's test pad at the Golden Gate, a supporter's (`supporter`), with
// /api/weather answering `weather` (null: 204). page.asked counts the weather asked for.
async function drivingPage( { supporter = true, weather = RAIN } = {} ) {

	const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
	await context.addInitScript( on => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		if ( on ) window.worldDriveWeatherTest = { supporter: true };

	}, supporter );
	const page = await context.newPage();
	page.errors = [];
	page.asked = 0;
	page.weather = weather;
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.route( `${ BASE }/api/weather**`, route => {

		page.asked ++;
		if ( ! page.weather ) return route.fulfill( { status: 204 } );
		route.fulfill( { status: 200, contentType: 'application/json', body: JSON.stringify( page.weather ) } );

	} );
	await page.goto( BASE );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await page.locator( '.spots button', { hasText: 'Golden Gate Bridge' } ).click();
	await page.waitForFunction( () => window.drive.panel.pinned?.name === 'Golden Gate Bridge' );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	return page;

}

const chip = page => page.locator( '#drive-ui .weather-chip' );
const drawn = page => page.evaluate( () => ( { ...window.drive.weather.drawn, fog: window.drive.scene.fog?.far ?? null, wind: window.drive.driver.wind } ) );
const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) : null;
// Opens the pause menu and sets a switch.
async function setSwitch( page, name, on ) {

	await page.keyboard.press( 'Escape' );
	const box = page.locator( `#pause .${ name }` );
	await box.waitFor( { state: 'visible' } );
	if ( ( await box.isChecked() ) !== on ) await box.click();
	await page.locator( '#pause .resume' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving' );

}

describe( 'World Drive: live weather', () => {

	test( 'a supporter in moderate rain: the chip, rain, drops, fog no nearer than 250 m, the wind', async () => {

		const page = await drivingPage();
		await chip( page ).waitFor( { state: 'visible', timeout: 30000 } );
		assert.equal( await chip( page ).textContent(), '11°C · Moderate rain · 45 km/h wind' );
		await page.waitForTimeout( 6000 );
		const now = await drawn( page );
		assert.ok( now.rain > 0, JSON.stringify( now ) );
		assert.ok( now.drops > 0 );
		assert.ok( now.dome );
		assert.ok( now.fog >= 250, JSON.stringify( now ) );
		assert.ok( now.wind && now.wind.east > 0, JSON.stringify( now ) );
		await shot( page, 'weather-rain' );
		assert.deepEqual( page.errors, [] );

		// Weather effects off: the looks stay, the wind stops.
		await setSwitch( page, 'weather-effects-toggle', false );
		assert.equal( ( await drawn( page ) ).wind, null );
		assert.ok( ( await drawn( page ) ).rain > 0 );
		await setSwitch( page, 'weather-effects-toggle', true );

		// A challenge's run: no wind.
		await page.evaluate( () => window.worldDriveWeatherTest.challenge = true );
		await page.waitForTimeout( 500 );
		assert.equal( ( await drawn( page ) ).wind, null );
		await page.evaluate( () => window.worldDriveWeatherTest.challenge = false );

		// Live weather off: all of it goes.
		await setSwitch( page, 'weather-toggle', false );
		const off = await drawn( page );
		assert.deepEqual( [ off.rain, off.snow, off.drops, off.dome, off.fog, off.wind ], [ 0, 0, 0, false, null, null ] );
		assert.ok( await chip( page ).isHidden() );
		await page.context().close();

	} );

	test( 'heavy snow, for a picture', async () => {

		const page = await drivingPage( { weather: SNOW } );
		await chip( page ).waitFor( { state: 'visible', timeout: 30000 } );
		assert.equal( await chip( page ).textContent(), '−6°C · Heavy snow' );
		await page.waitForTimeout( 6000 );
		const now = await drawn( page );
		assert.ok( now.snow > 0 && now.rain === 0 && now.drops === 0, JSON.stringify( now ) );
		await shot( page, 'weather-snow' );
		await page.context().close();

	} );

	test( 'signed out: no chip, nothing asked, no errors', async () => {

		const page = await drivingPage( { supporter: false } );
		await page.waitForTimeout( 4000 );
		assert.ok( await chip( page ).isHidden() );
		assert.equal( page.asked, 0 );
		const now = await drawn( page );
		assert.deepEqual( [ now.rain, now.dome, now.wind ], [ 0, false, null ] );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'none to be had (204): no chip, no errors', async () => {

		const page = await drivingPage( { weather: null } );
		for ( let tries = 0; tries < 100 && page.asked < 1; tries ++ ) await page.waitForTimeout( 100 );
		assert.ok( page.asked >= 1 );
		await page.waitForTimeout( 1000 );
		assert.ok( await chip( page ).isHidden() );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'off the Earth it all goes', async () => {

		const page = await drivingPage();
		await chip( page ).waitFor( { state: 'visible', timeout: 30000 } );
		await page.keyboard.press( 'KeyM' );
		await page.waitForFunction( () => window.drive.mode === 'globe' );
		const now = await drawn( page );
		assert.deepEqual( [ now.rain, now.snow, now.drops, now.dome, now.fog, now.wind ], [ 0, 0, 0, false, null, null ] );
		assert.ok( await chip( page ).isHidden() );
		await page.context().close();

	} );

} );

describe( 'Live weather: review fixes', () => {

	test( 'paused, the weather stays (its switches are there); the sky never covers what\'s in front of it; the sky painted once a change', async () => {

		const page = await drivingPage();
		await chip( page ).waitFor( { state: 'visible', timeout: 30000 } );
		await page.waitForTimeout( 6000 );
		const sky = await page.evaluate( () => {

			const dome = window.drive.scene.getObjectByName( 'weather-sky' );
			dome.geometry.computeBoundingSphere();
			return { depthTest: dome.material.depthTest, radius: dome.geometry.boundingSphere.radius * dome.scale.x, far: window.drive.camera.far, paints: window.drive.weather.drawn.paints };

		} );
		assert.equal( sky.depthTest, true );
		assert.ok( sky.radius >= sky.far * 0.5, JSON.stringify( sky ) );
		assert.ok( sky.paints <= 2, JSON.stringify( sky ) );
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => window.drive.mode === 'paused' );
		await page.waitForTimeout( 1000 );
		const paused = await drawn( page );
		assert.ok( paused.rain > 0 && paused.dome, JSON.stringify( paused ) );
		assert.ok( await chip( page ).isVisible() );
		await page.context().close();

	} );

} );
