// npm run test:tides-ui: real tides and sea ice (src/drive-app/tides.js, seaice.js) in a real browser
// on the Vite dev server, the Earth's test pad, the tide tiles served from drive/public/tides as they
// are, /api/seaice answered here (scripts/tides/out's NOAA sample if it's there, else a made-up Arctic).
// Checks: in English Bay the tide's the page's own sum, the chip says it, and the sea's water eases to
// it; a vehicle on dry ground keeps clear of it; out on the frozen Gulf of Bothnia the sea's ice, the
// chip says so and the waves are stilled; the globe has the ice layer. TEST_SCREENSHOTS=<folder> saves
// pictures; TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5594 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const ARCTIC = { at: Date.UTC( 2026, 11, 13 ), grid: Array.from( { length: 180 }, ( _, r ) => r >= 152 ? 'A'.repeat( 360 ) : r >= 150 ? '6'.repeat( 360 ) : '0'.repeat( 360 ) ) };
const BOTHNIA = { at: ARCTIC.at, points: [ [ 64.125, 22.125, 0.9 ], [ 64.125, 22.375, 0.95 ], [ 64.375, 22.125, 0.85 ], [ 64.375, 22.375, 0.9 ] ] };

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

// (when: the page's clock, ms; daylight.js's test seam, so the pictures are by day.)
async function drivingPage( at, heading = 270, when = undefined ) {

	const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
	await context.addInitScript( time => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		if ( time !== null ) window.worldDriveDaylightTest = { at: time };

	}, when ?? null );
	const page = await context.newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.route( `${ BASE }/api/seaice**`, route => {

		const local = new URL( route.request().url() ).searchParams.has( 'lat' );
		// (The Gulf of Bothnia, 64° N 22° E: row 154, square 202, frozen in the made-up grid too.)
		const rows = ARCTIC.grid.slice();
		rows[ 154 ] = rows[ 154 ].slice( 0, 202 ) + '9' + rows[ 154 ].slice( 203 );
		route.fulfill( { status: 200, contentType: 'application/json', body: JSON.stringify( local ? BOTHNIA : { at: ARCTIC.at, grid: rows } ) } );

	} );
	await page.route( `${ BASE }/api/waves**`, route => route.fulfill( { status: 204 } ) );
	await page.goto( `${ BASE }/?at=${ at }&heading=${ heading }&name=Sea` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 60000 } );
	if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

		await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
		await page.locator( '.pin-card .go' ).click();

	}

	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	// (The keys' card, open on a first drive, off the pictures.)
	if ( await page.locator( '#drive-ui .keys' ).isVisible() ) await page.locator( '#drive-ui .keys-toggle' ).click();
	return page;

}

const chip = ( page, name ) => page.evaluate( n => {

	const span = document.querySelector( `#drive-ui .${ n }` );
	return span && ! span.hidden ? span.textContent : null;

}, name );
const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) : null;

describe( 'World Drive: real tides and sea ice', { skip: ! existsSync( new URL( '../drive/public/tides/index.json', import.meta.url ) ) }, () => {

	test( 'English Bay: the tide, its chip, and the sea raised or lowered by it', async () => {

		// (Noon in Vancouver, Dec 14 2026.)
		const page = await drivingPage( '49.29,-123.18', 270, Date.UTC( 2026, 11, 14, 20 ) );
		await page.evaluate( () => window.drive.sea.start( { lat: 49.29, lon: - 123.18, height: 0 } ) );
		await page.waitForFunction( () => window.drive.tides.felt, null, { timeout: 30000 } );
		const [ height, own ] = await page.evaluate( async () => [ window.drive.tides.height, await window.drive.tides.at( 49.29, - 123.18, Date.UTC( 2026, 11, 14, 20 ) ) ] );
		assert.ok( Math.abs( height - own ) < 0.05, `${ height } ${ own }` );
		assert.ok( Math.abs( height ) < 4 );
		await page.waitForFunction( () => [ ...document.querySelectorAll( '#drive-ui .tide-chip' ) ].some( s => ! s.hidden ) );
		assert.match( await chip( page, 'tide-chip' ), /^Tide [+−]\d+\.\d m [↑↓] · (high|low) \d/ );
		const turns = await page.evaluate( () => window.drive.tides.turns );
		assert.ok( turns.length >= 2 && turns.length <= 6 );
		await shot( page, 'tide-english-bay' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'a vehicle on dry ground keeps clear of a high tide', async () => {

		const page = await drivingPage( '49.29,-123.18' );
		// The water laid 1 m under the kart, as watchSurf lays it over Google's water by a beach.
		await page.evaluate( () => {

			const { sea, driver } = window.drive;
			sea.start( { lat: 49.29, lon: - 123.18, height: 0, over: driver.y - 1 } );

		} );
		await page.waitForTimeout( 6000 );
		const { tide, y, level } = await page.evaluate( () => {

			const { sea, driver } = window.drive;
			return { tide: sea.tide, y: driver.y, level: sea.levelAt( driver.east, driver.north ) };

		} );
		assert.ok( level <= y - 0.29, JSON.stringify( { tide, y, level } ) );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( "a low tide never sinks the water laid over Google's own water (the waves on it hidden)", async () => {

		const page = await drivingPage( '49.29,-123.18' );
		const tides = await page.evaluate( () => {

			const { sea } = window.drive;
			// (As watchSurf lays it: just over Google's water by a coast.)
			sea.start( { lat: 49.29, lon: - 123.18, height: 0, over: 0.3, onGoogle: true } );
			sea.setTide( - 1.5 );
			const onGoogle = sea.tide;
			sea.setTide( 1.2 );
			const rising = sea.tide;
			sea.clear();
			// (Out over the bed, as a drop-in or watchSea lays it: the tide falls there too.)
			sea.start( { lat: 49.29, lon: - 123.18, height: 0 } );
			sea.setTide( - 1.5 );
			return { onGoogle, rising, overBed: sea.tide };

		} );
		assert.deepEqual( tides, { onGoogle: 0, rising: 1.2, overBed: - 1.5 } );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'the frozen Gulf of Bothnia: floes, the chip, the waves stilled; and the globe\'s ice', async () => {

		// (Midday on the Gulf of Bothnia: the sun just up.)
		const page = await drivingPage( '64.2,22.3', 160, Date.UTC( 2026, 11, 14, 10, 15 ) );
		// (The sea laid just under the test pad's kart, which sits at the ellipsoid: the sea's height
		// there, from its table, once it's in.)
		await page.evaluate( () => window.drive.sea.start( { lat: 64.2, lon: 22.3, height: 0 } ) );
		await page.waitForTimeout( 4000 );
		await page.evaluate( () => {

			const { sea, driver } = window.drive;
			const geoid = sea.levelAt( driver.east, driver.north ) - sea.tide;
			sea.clear();
			sea.start( { lat: 64.2, lon: 22.3, height: geoid - 0.4 } );

		} );
		await page.waitForFunction( () => window.drive.seaIce.cover > 0.8, null, { timeout: 30000 } );
		await page.waitForFunction( () => [ ...document.querySelectorAll( '#drive-ui .ice-chip' ) ].some( s => ! s.hidden ) );
		assert.match( await chip( page, 'ice-chip' ), /^🧊 (Pack|Sea) ice · \d+% frozen$/ );
		await page.waitForTimeout( 4000 );
		await shot( page, 'ice-bothnia' );
		// Pack ice all but stills the sea (waves.js: its waves' height by the open water left).
		const waves = await page.evaluate( () => window.drive.liveWaves.waves.reduce( ( sum, w ) => sum + w.amp, 0 ) );
		assert.ok( waves < 0.05, `${ waves }` );
		// The globe: the ice layer, drawn where the grid has it.
		await page.keyboard.press( 'm' );
		await page.waitForFunction( () => window.drive.mode === 'globe', null, { timeout: 60000 } );
		await page.waitForFunction( () => window.drive.seaIce.layer.visible, null, { timeout: 60000 } );
		await page.waitForTimeout( 3000 );
		await shot( page, 'ice-globe' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
