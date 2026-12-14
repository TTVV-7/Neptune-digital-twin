// node scripts/shots-ships.mjs <folder> [night]: pictures of the real ships (ships.js) off Helsinki's
// West Harbour, desktop and phone, driving on the Earth's test pad (real tiles need a Maps key) with
// the sea's surface laid as on the open sea, from a real Digitraffic answer as the Worker trims it
// (scripts/fixtures/ships-helsinki-2026-12-13.json). By day, or "night" at the real time it was heard.

import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { shipsOf } from '../worker/drive/ships.js';

const [ folder, mode ] = process.argv.slice( 2 );
const night = mode === 'night';
const FIXTURE = JSON.parse( readFileSync( new URL( './fixtures/ships-helsinki-2026-12-13.json', import.meta.url ), 'utf8' ) );
const ANSWER = shipsOf( FIXTURE.places, FIXTURE.vessels, FIXTURE.at );
const AT = night ? FIXTURE.at : Date.UTC( 2026, 11, 13, 10, 30 );
const PORT = 5599;
const [ LAT, LON, HEADING ] = [ 60.1428, 24.9175, 330 ];
mkdirSync( folder, { recursive: true } );
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	for ( const [ name, options ] of [
		[ 'desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 } ],
		[ 'phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } ],
	] ) {

		const context = await browser.newContext( options );
		await context.addInitScript( ( { at, answer } ) => {

			localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
			localStorage.setItem( 'world-drive.pads', 'off' );
			window.worldDriveDaylightTest = { at };
			window.worldDriveShipsTest = { answer: () => ( { ...answer, at: Date.now() } ) };
			window.worldDriveSkyTest = { satellites: [] };

		}, { at: AT, answer: ANSWER } );
		const page = await context.newPage();
		page.on( 'pageerror', err => console.error( 'page error:', err.message ) );
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
		await page.route( /\/api\/(satellites|events|fires|launches|waves|planes|weather)/, route => route.fulfill( { status: 204 } ) );
		await page.goto( `http://127.0.0.1:${ PORT }/?at=${ LAT },${ LON }&heading=${ HEADING }&name=West%20Harbour` );
		await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 90000 } );
		if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

			await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 90000 } );
			await page.locator( '.pin-card .go' ).click();

		}

		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
		await page.evaluate( ( [ lat, lon ] ) => window.drive.sea.start( { lat, lon, height: 0 } ), [ LAT, LON ] );
		await page.waitForFunction( () => window.drive.realShips.shown.length > 0, null, { timeout: 60000 } );
		// The test pad's frame isn't the Earth's: lift the ships onto its sea (the waves' surface over the
		// nearest).
		await page.evaluate( () => {

			const { sea, driver, realShips } = window.drive;
			const ship = realShips.shown.sort( ( a, b ) => a.far - b.far )[ 0 ];
			const origin = ship.position.clone().setY( 2000 );
			driver.raycaster.set( origin, origin.clone().set( 0, - 1, 0 ) );
			driver.raycaster.far = 10000;
			const hit = driver.raycaster.intersectObject( sea.mesh, false )[ 0 ];
			window.worldDriveShipsTest.lift = ( hit?.point.y ?? 0 ) - ship.position.y;

		} );
		await page.waitForTimeout( 5000 );
		console.log( name, await page.evaluate( () => window.drive.realShips.shown.map( s => `${ s.name } ${ s.kind } ${ Math.round( s.far ) } m${ s.labelled ? ' (label)' : '' }${ s.wake ? ' (wake)' : '' }` ) ) );
		console.log( name, await page.evaluate( () => document.querySelector( '#drive-ui .ships-chip' )?.textContent ) );
		await page.screenshot( { path: join( folder, `ships-${ night ? 'night' : 'day' }-${ name }.png` ) } );
		await context.close();

	}

} finally {

	await browser.close();
	vite.stop();

}
