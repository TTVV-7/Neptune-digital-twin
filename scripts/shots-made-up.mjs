// node scripts/shots-made-up.mjs <folder>: pictures of the made-up boats and planes (made-up-rules.js)
// off Vancouver's English Bay, desktop and phone, driving on the Earth's test pad (real tiles need a
// Maps key) with the sea's surface laid as on the open sea, /api/planes and /api/ships answering
// nothing, as a supporter. [lat lon heading]: somewhere else (by default the bay's mouth).

import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';

const [ folder, ...at ] = process.argv.slice( 2 );
const PORT = 5598;
const [ LAT, LON, HEADING ] = at.length === 3 ? at.map( Number ) : [ 49.2785, - 123.19, 270 ];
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
		await context.addInitScript( () => {

			localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
			localStorage.setItem( 'world-drive.pads', 'off' );
			window.worldDriveDaylightTest = { at: Date.UTC( 2026, 11, 18, 20, 0 ) };
			window.worldDriveShipsTest = {};
			window.worldDrivePlanesTest = { supporter: true };
			window.worldDriveSkyTest = { satellites: [] };

		} );
		const page = await context.newPage();
		page.on( 'pageerror', err => console.error( 'page error:', err.message ) );
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
		await page.route( /\/api\/(satellites|events|fires|launches|waves|planes|weather|ships)/, route => route.fulfill( { status: 204 } ) );
		await page.goto( `http://127.0.0.1:${ PORT }/?at=${ LAT },${ LON }&heading=${ HEADING }&name=English%20Bay` );
		await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 90000 } );
		if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

			await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 90000 } );
			await page.locator( '.pin-card .go' ).click();

		}

		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
		await page.evaluate( ( [ lat, lon ] ) => window.drive.sea.start( { lat, lon, height: 0 } ), [ LAT, LON ] );
		await page.waitForFunction( () => window.drive.realShips.shown.length > 0, null, { timeout: 60000 } );
		await page.evaluate( () => {

			const { sea, driver, realShips } = window.drive;
			const ship = realShips.shown.sort( ( a, b ) => a.far - b.far )[ 0 ];
			const origin = ship.position.clone().setY( 2000 );
			driver.raycaster.set( origin, origin.clone().set( 0, - 1, 0 ) );
			driver.raycaster.far = 10000;
			const hit = driver.raycaster.intersectObject( sea.mesh, false )[ 0 ];
			window.worldDriveShipsTest.lift = ( hit?.point.y ?? 0 ) - ship.position.y;

		} );
		await page.waitForTimeout( 6000 );
		console.log( name, await page.evaluate( () => window.drive.realShips.shown.map( s => `${ s.name } ${ s.kind } ${ Math.round( s.far ) } m${ s.labelled ? ' (label)' : '' }${ s.wake ? ' (wake)' : '' }` ) ) );
		console.log( name, 'planes', await page.evaluate( () => window.drive.livePlanes.shown.length ) );
		console.log( name, await page.evaluate( () => [ ...document.querySelectorAll( '#drive-ui .ships-chip, #drive-ui .planes-chip' ) ].map( c => c.hidden ? '(hidden)' : c.textContent ) ) );
		await page.screenshot( { path: join( folder, `made-up-${ name }.png` ) } );
		await context.close();

	}

} finally {

	await browser.close();
	vite.stop();

}
