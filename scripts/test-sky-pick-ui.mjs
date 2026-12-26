// npm run test:sky-pick-ui: the time of day and the weather picked in the pause menu on the real 3D
// Earth (src/drive-app/sky-pick.js) in a real browser on the Vite dev server, the Earth's test pad.
// Checks: a pass holder's sunset, night, rain, snow and clear, over the real weather and with "Real
// time of day" off; the real ones back in a challenge's run and on the globe; without the pass, its
// sheet and nothing picked; the menu on a phone. TEST_SCREENSHOTS=<folder> saves pictures;
// TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const PORT = Number( process.env.TEST_VITE_PORT ?? 5615 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const REAL = { kind: 'snow', strength: 'heavy', temp: - 6.2, text: 'heavy snow', wind: 4, windFrom: 0, cloud: 1, visibility: 400, until: Date.now() + 15 * 60e3 };
let browser, vite;
before( async () => {

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	const { chromium } = createRequire( import.meta.url )( 'playwright' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

} );
after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function drivingPage( { pass = true, ...options } = {} ) {

	const context = await browser.newContext( { viewport: { width: 1000, height: 600 }, ...options } );
	const page = await context.newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.addInitScript( on => {

		localStorage.setItem( 'world-drive.vehicle', 'pickup' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at: Date.UTC( 2026, 5, 18, 20, 0 ) };
		window.worldDriveSkyTest = { satellites: [], aurora: null };
		if ( on ) window.worldDriveWeatherTest = { supporter: true };

	}, pass );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.route( `${ BASE }/api/weather**`, route => pass ? route.fulfill( { status: 200, contentType: 'application/json', body: JSON.stringify( REAL ) } ) : route.fulfill( { status: 204 } ) );
	await page.goto( `${ BASE }/?at=49.2847,-123.1224&heading=128&name=Downtown%20Vancouver` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' && window.drive.panel.pinned && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => document.querySelector( '.pin-card .go' ).click() );
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	return page;

}

const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) : null;
const button = ( page, kind, id ) => page.locator( `#pause .sky-row:${ kind === 'time' ? 'first' : 'last' }-child [data-pick="${ id }"]` );
const sun = page => page.evaluate( () => window.drive.daylight.sun );
const weather = page => page.evaluate( () => window.drive.weather.drawn );
// Paused, picked, and back to the drive, the weather given its while to come round.
async function pick( page, picks ) {

	await page.keyboard.press( 'Escape' );
	for ( const [ kind, id ] of Object.entries( picks ) ) {

		await button( page, kind, id ).click();
		assert.equal( await button( page, kind, id ).getAttribute( 'aria-checked' ), 'true' );

	}

	await page.locator( '#pause .resume' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving' );
	await page.waitForTimeout( 4000 );

}

test( 'a pass holder\'s picks, over what it is there now', async () => {

	const page = await drivingPage();
	await page.locator( '#drive-ui .weather-chip' ).waitFor( { state: 'visible', timeout: 30000 } );
	assert.ok( ( await sun( page ) ).height > 50, 'June\'s early afternoon' );
	await page.keyboard.press( 'Escape' );
	assert.equal( await button( page, 'time', 'live' ).getAttribute( 'aria-checked' ), 'true' );
	assert.ok( await page.locator( '#pause .sky-star' ).first().isHidden() );
	await shot( page, 'menu' );
	await page.locator( '#pause .resume' ).click();

	await pick( page, { time: 'sunset', weather: 'clear' } );
	assert.ok( Math.abs( ( await sun( page ) ).height - 4 ) < 2, JSON.stringify( await sun( page ) ) );
	const clear = await weather( page );
	assert.deepEqual( [ clear.snow, clear.rain, clear.dome ], [ 0, 0, false ] );
	assert.ok( await page.locator( '#drive-ui .weather-chip' ).isHidden(), 'the real weather isn\'t said' );
	await shot( page, 'sunset' );

	await pick( page, { time: 'night', weather: 'rain' } );
	assert.equal( ( await sun( page ) ).day, 0 );
	const rain = await weather( page );
	assert.ok( rain.rain > 0 && rain.snow === 0, JSON.stringify( rain ) );
	await shot( page, 'night-rain' );

	await pick( page, { time: 'day', weather: 'snow' } );
	assert.ok( ( await sun( page ) ).day === 1 && ( await weather( page ) ).snow > 0 );
	await shot( page, 'snow' );

	// A challenge's run: what it is there now, for everyone (the run stood in for).
	await pick( page, { time: 'night', weather: 'fog' } );
	await page.evaluate( () => window.drive.openChallenges() );
	await page.waitForFunction( () => !! window.drive.challenges );
	await page.evaluate( () => {

		document.querySelector( '#challenges' ).close();
		window.realRun = Object.getOwnPropertyDescriptor( window.drive.challenges, 'run' );
		Object.defineProperty( window.drive.challenges, 'run', { configurable: true, get: () => ( { phase: 'racing', challenge: { kind: 'race' } } ) } );

	} );
	await page.waitForFunction( () => window.drive.daylight.sun.height > 50 && window.drive.skyPick.weather === null );
	await page.evaluate( () => Object.defineProperty( window.drive.challenges, 'run', window.realRun ) );
	await page.waitForFunction( () => window.drive.daylight.sun.day === 0 );

	// "Real time of day" off is always day; a time picked still comes.
	if ( await page.evaluate( () => window.drive.mode ) === 'driving' ) await page.keyboard.press( 'Escape' );
	await page.locator( '#pause .daylight-toggle' ).click();
	await page.waitForFunction( () => window.drive.daylight.on && window.drive.daylight.sun.day === 0 );
	await button( page, 'time', 'live' ).click();
	await page.waitForFunction( () => ! window.drive.daylight.on );
	await button( page, 'time', 'night' ).click();
	// On the globe, the Earth as it is.
	await page.evaluate( () => window.drive.toGlobe() );
	await page.waitForFunction( () => window.drive.mode === 'globe' && ! window.drive.daylight.on );
	assert.deepEqual( page.errors, [] );
	await page.context().close();

} );

test( 'without the pass: its sheet, and nothing picked; on a phone the menu fits', async () => {

	const page = await drivingPage( { pass: false, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } );
	await page.evaluate( () => document.querySelector( '#drive-ui .pause' )?.click() );
	if ( await page.evaluate( () => window.drive.mode ) !== 'paused' ) await page.keyboard.press( 'Escape' );
	await button( page, 'time', 'sunset' ).scrollIntoViewIfNeeded();
	assert.ok( await page.locator( '#pause .sky-star' ).first().isVisible() );
	for ( const box of await page.locator( '#pause .sky-row button' ).evaluateAll( all => all.map( b => b.getBoundingClientRect().toJSON() ) ) ) assert.ok( box.left >= 0 && box.right <= 390 && box.height >= 40, JSON.stringify( box ) );
	await shot( page, 'phone-menu' );
	await button( page, 'time', 'sunset' ).tap();
	await page.waitForFunction( () => [ ...document.querySelectorAll( 'dialog[open]' ) ].some( d => /Supporter Pass/.test( d.textContent ) ) );
	await shot( page, 'phone-pass' );
	assert.equal( await page.evaluate( () => window.drive.skyPick.time ), null );
	assert.equal( await button( page, 'time', 'live' ).getAttribute( 'aria-checked' ), 'true' );
	assert.deepEqual( page.errors, [] );
	await page.context().close();

} );
