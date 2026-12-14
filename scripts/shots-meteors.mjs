// Pictures of the meteor showers (src/drive-app/meteors.js) for the PR and the docs: on the Vite dev
// server, the clock set to the Geminids' peak night. node scripts/shots-meteors.mjs <folder> ["lat,lon"]
// [ISO time] [heading]. REAL=1 hands the dev server the environment's Maps key (google_api) so
// Google's real tiles load; else the test pad.

import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const [ out = 'meteor-shots', at = '49.30,-123.14', when = '2026-12-14T10:00:00Z', heading = '180' ] = process.argv.slice( 2 );
const PORT = 5598;
mkdirSync( out, { recursive: true } );
let vite = null;
process.on( 'exit', () => vite?.stop() );
vite = await startVite( PORT, process.env.REAL ? { GOOGLE_API: process.env.google_api ?? process.env.GOOGLE_API ?? '' } : {}, 'vite.drive.config.js' );
const { chromium } = require( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const page = await browser.newPage( { viewport: { width: 1280, height: 720 } } );
await page.addInitScript( ( { when } ) => {

	localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
	localStorage.setItem( 'world-drive.pads', 'off' );
	window.worldDriveDaylightTest = { at: when };
	window.worldDriveMeteorTest = { many: 0 };
	window.worldDriveSkyTest = { satellites: [], aurora: null };

}, { when } );
page.on( 'pageerror', err => console.log( 'page error:', err.message ) );
await page.goto( `http://127.0.0.1:${ PORT }/?at=${ at }&heading=${ heading }&name=Geminids` );
await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 90000 } );
if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

	await page.waitForFunction( () => window.drive && ! window.drive.globe.flight, null, { timeout: 90000 } );
	await page.locator( '.pin-card .go' ).click();

}

await page.waitForFunction( () => window.drive?.mode === 'driving', null, { timeout: 180000 } );
await page.evaluate( () => document.querySelector( '#drive-ui .keys' )?.setAttribute( 'hidden', '' ) );
await page.waitForTimeout( Number( process.env.SETTLE ?? 8000 ) );
console.log( await page.evaluate( () => ( { chip: document.querySelector( '#drive-ui .meteor-chip' ).textContent, far: window.drive.camera.far } ) ) );
// A few meteors, then a picture as they fly; then a fireball, at its burst and its train.
for ( let n = 0; n < 4; n ++ ) {

	await page.evaluate( () => { for ( let k = 0; k < 6; k ++ ) window.drive.meteors.spawn(); } );
	await page.waitForTimeout( 250 );
	await page.screenshot( { path: join( out, `geminids-${ n }.png` ) } );
	await page.waitForTimeout( 1500 );

}
await page.waitForTimeout( 3000 );
await page.evaluate( () => window.drive.meteors.spawn( 'fireball' ) );
await page.waitForTimeout( Number( process.env.BURST ?? 700 ) );
await page.screenshot( { path: join( out, 'fireball.png' ) } );
await page.waitForTimeout( 1200 );
await page.screenshot( { path: join( out, 'fireball-train.png' ) } );
await browser.close();
vite.stop();
