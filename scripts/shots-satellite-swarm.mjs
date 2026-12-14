// node scripts/shots-satellite-swarm.mjs <folder> [before]: pictures of the globe's satellites
// (satellite-swarm.js) on the Vite dev server, desktop and phone, on 2026-12-13 05:00 UTC (night
// over the Americas, the Pacific in sun). The ~17,000 are swarm-fixture.mjs's made-up shells packed by
// the Worker's own swarmOf; the bright ones are CelesTrak's real orbits of 2026-12-11. "before" leaves
// the crowd out, as the globe was.

import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { satellitesOf, swarmOf } from '../worker/drive/sky-feeds.js';
import { swarmCsv } from './swarm-fixture.mjs';

const [ folder, mode ] = process.argv.slice( 2 );
const before = mode === 'before';
const AT = Date.UTC( 2026, 11, 13, 5, 0 );
const PORT = 5597;
const satellites = satellitesOf( readFileSync( new URL( './fixtures/satellites-2026-12-11.txt', import.meta.url ), 'utf8' ) ).satellites;
const swarm = before ? null : swarmOf( swarmCsv( AT ), AT );
mkdirSync( folder, { recursive: true } );
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	for ( const [ name, options, view ] of [
		[ 'desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }, [ 20, - 100, 2.2e7 ] ],
		[ 'desktop-close', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }, [ 35, - 95, 7e6 ] ],
		[ 'desktop-day', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }, [ 10, 170, 2.2e7 ] ],
		[ 'phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, [ 20, - 100, 3.2e7 ] ],
	] ) {

		const context = await browser.newContext( options );
		await context.addInitScript( ( { at, satellites, swarm } ) => {

			localStorage.setItem( 'world-drive.pads', 'off' );
			window.worldDriveDaylightTest = { at };
			window.worldDriveSkyTest = { satellites, ...( swarm ? { swarm } : {} ) };

		}, { at: AT, satellites, swarm } );
		const page = await context.newPage();
		page.on( 'pageerror', err => console.error( 'page error:', err.message ) );
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
		await page.route( /\/api\/satellites\/all/, route => route.fulfill( { status: 204 } ) );
		await page.goto( `http://127.0.0.1:${ PORT }/` );
		await page.waitForFunction( () => window.drive?.mode === 'globe' && ! window.drive.globe.flight, null, { timeout: 90000 } );
		await page.evaluate( ( [ lat, lon, distance ] ) => window.drive.globe.flyTo( { lat, lon, height: 0, distance, heading: 0, pitch: - 90 }, { duration: 0.2 } ), view );
		await page.waitForFunction( () => ! window.drive.globe.flight && window.drive.satellites.drawn > 0, null, { timeout: 60000 } );
		await page.waitForTimeout( 4000 );
		console.log( name, 'bright', await page.evaluate( () => window.drive.satellites.drawn ), 'swarm', await page.evaluate( () => window.drive.satelliteSwarm.drawn ) );
		await page.screenshot( { path: join( folder, `${ before ? 'before' : 'after' }-${ name }.png` ) } );
		await context.close();

	}

} finally {

	await browser.close();
	vite.stop();

}
