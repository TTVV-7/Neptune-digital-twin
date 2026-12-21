// Screenshots of the Discovery cube (finds-cube.js): node scripts/shots-find-cube.mjs <folder> [phone] [place name]
// Drops in on the named Discovery (the car starts a little way off, facing it) and looks at its cube.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const [ OUT = 'shots', MODE = 'desktop', NAME = 'Olympus Mons' ] = process.argv.slice( 2 );
const PHONE = MODE === 'phone';
mkdirSync( OUT, { recursive: true } );
const PORT = PHONE ? 5633 : 5634, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const tag = PHONE ? 'phone' : 'desktop';
try {
	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( () => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
	await pickWorld( page, 'mars', { tap: PHONE } );
	await page.waitForFunction( () => window.drive.world === 'mars' && ! window.drive.globe.flight, null, { timeout: 120000 } );
	const search = page.locator( '#globe-ui .search input' );
	await search.fill( NAME );
	await search.press( 'Enter' );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 300000 } );
	for ( const [ i, wait ] of [ [ 1, 9000 ], [ 2, 4000 ], [ 3, 4000 ] ] ) {
		await page.waitForTimeout( wait );
		await page.screenshot( { path: join( OUT, `${ tag }-cube-${ i }.png` ) } );
		console.log( 'shot', i );
	}
	// Up close: hold the throttle a while towards it.
	await page.keyboard.down( 'KeyW' );
	await page.waitForTimeout( 15000 );
	await page.keyboard.up( 'KeyW' );
	await page.screenshot( { path: join( OUT, `${ tag }-cube-4.png` ) } );
	// The card's postcard strip, as on collecting it.
	await page.evaluate( id => window.drive.finds.showCard( id ), process.env.FIND || 'mars-olympus-mons' );
	await page.waitForTimeout( 2500 );
	await page.screenshot( { path: join( OUT, `${ tag }-cube-5-card.png` ) } );
} catch ( e ) {
	console.log( "error", e.message );
} finally {
	await browser.close();
	vite.stop?.();
	process.exit( 0 );
}
