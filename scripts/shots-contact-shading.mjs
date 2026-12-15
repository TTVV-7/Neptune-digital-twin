// Before/after pictures of contact shading (N8AO, screen-fx.js) for the PR: the same frame with the
// glow on, its ambient-occlusion pass off then on.
//
//   node scripts/shots-contact-shading.mjs <folder> <world> "<spot>" [vehicle] [name]
//
// world: earth (Google's tiles, with google_api in the environment), moon, mars... spot: a quick
// spot's name on the globe, or "lat, lon". Software GPU, so the glow is forced (worldDriveGlowTest).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const [ OUT = 'shots', WORLD = 'moon', SPOT = 'Apollo 11', VEHICLE = 'hypercar', NAME = WORLD ] = process.argv.slice( 2 );
mkdirSync( OUT, { recursive: true } );
const PORT = 5594, BASE = `http://127.0.0.1:${ PORT }`;
const key = process.env.google_api ?? process.env.GOOGLE_API ?? '';
const vite = await startVite( PORT, WORLD === 'earth' ? { google_api: key, GOOGLE_API: key } : {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	const context = await browser.newContext( { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( vehicle => {

		localStorage.setItem( 'world-drive.vehicle', vehicle );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at: '2026-12-15T20:00:00Z' };
		window.worldDriveGlowTest = { force: true };

	}, VEHICLE );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	// Only Google's tiles leave the machine.
	await page.route( /^https?:\/\/(?!127\.0\.0\.1|tile\.googleapis\.com)/, r => r.abort() );
	await page.goto( BASE + '/?pro=1' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
	if ( WORLD !== 'earth' ) {

		await pickWorld( page, WORLD );
		await page.waitForFunction( world => window.drive.world === world, WORLD, { timeout: 120000 } );

	}

	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	if ( /^-?[\d.]+, ?-?[\d.]+$/.test( SPOT ) ) {

		const search = page.locator( '#globe-ui .search input' );
		await search.fill( SPOT );
		await search.press( 'Enter' );

	} else await page.locator( '#globe-ui .spots button', { hasText: SPOT } ).first().click();
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 300000 } );
	page.on( 'console', m => { if ( /glow|shading|N8AO/i.test( m.text() ) ) console.log( m.type(), m.text().slice( 0, 300 ) ); } );
	await page.waitForFunction( () => window.drive.screenFx.glowing && window.drive.screenFx.glow.ao, null, { timeout: 120000 } ).catch( async e => { console.log( await page.evaluate( () => ( { glowing: window.drive.screenFx.glowing, glow: !! window.drive.screenFx.glow, enabled: window.drive.screenFx.enabled } ) ) ); throw e; } );
	// Let the ground sharpen.
	await page.waitForTimeout( WORLD === 'earth' ? 30000 : 12000 );
	for ( const [ on, name ] of [ [ false, 'before' ], [ true, 'after' ] ] ) {

		await page.evaluate( on => {

			window.drive.screenFx.glow.ao.enabled = on;

		}, on );
		await page.waitForTimeout( 1500 );
		await page.screenshot( { path: join( OUT, `${ NAME }-${ name }.png` ) } );

	}

	console.log( 'shot', NAME );

} finally {

	await browser.close();
	vite.stop();

}
