// node scripts/shots-typhoon.mjs <folder> [before]: pictures of a typhoon on the globe (events.js), desktop
// and phone, from JMA's feed as the Worker reads it (earth-events.js's jmaStormsOf, the made-up storm
// of scripts/fixtures/jma-typhoon.mjs east of the Philippines). "before": the NHC's feed alone, which
// has nothing in December.

import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { jmaStormsOf } from '../worker/drive/earth-events.js';
import { JMA_SPECS, JMA_TARGETS } from './fixtures/jma-typhoon.mjs';

const [ folder, mode ] = process.argv.slice( 2 );
const before = mode === 'before';
const AT = Date.UTC( 2026, 11, 13, 5, 0 );
const PORT = 5598;
const answer = { quakes: [], storms: before ? [] : jmaStormsOf( JMA_TARGETS.map( t => [ t, JMA_SPECS[ t.tropicalCyclone ] ] ) ) };
mkdirSync( folder, { recursive: true } );
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	for ( const [ name, options, view ] of [
		[ 'desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }, [ 12, 128, 1.6e7 ] ],
		[ 'phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, [ 5, 136, 2.6e7 ] ],
	] ) {

		const context = await browser.newContext( options );
		await context.addInitScript( ( { at, answer } ) => {

			localStorage.setItem( 'world-drive.pads', 'off' );
			window.worldDriveDaylightTest = { at };
			window.worldDriveEventsTest = { answer: () => answer, launches: [] };
			window.worldDriveSkyTest = { satellites: [] };

		}, { at: AT, answer } );
		const page = await context.newPage();
		page.on( 'pageerror', err => console.error( 'page error:', err.message ) );
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
		await page.route( /\/api\/satellites/, route => route.fulfill( { status: 204 } ) );
		await page.goto( `http://127.0.0.1:${ PORT }/` );
		await page.waitForFunction( () => window.drive?.mode === 'globe' && ! window.drive.globe.flight, null, { timeout: 90000 } );
		await page.evaluate( ( [ lat, lon, distance ] ) => window.drive.globe.flyTo( { lat, lon, height: 0, distance, heading: 0, pitch: - 90 }, { duration: 0.2 } ), view );
		await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
		await page.waitForTimeout( 4000 );
		console.log( name, await page.locator( '.storm-mark:not([hidden])' ).allTextContents() );
		await page.screenshot( { path: join( folder, `typhoon-${ before ? 'before' : 'after' }-${ name }.png` ) } );
		await context.close();

	}

} finally {

	await browser.close();
	vite.stop();

}
