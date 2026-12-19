// Screenshots of the HUD's vector icons (hud-icons.js): node scripts/shots-hud-icons.mjs <folder> [phone].
// Drops in at the Mars colony: its bar (Orders, Sell, Grow...), then driving by it (Get out, Rocket,
// Build, and on a phone the touch buttons), then on foot (Get in).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const PHONE = process.argv[ 3 ] === 'phone';
mkdirSync( OUT, { recursive: true } );
const PORT = PHONE ? 5633 : 5634, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const tag = PHONE ? 'phone' : 'desktop';
const shot = async ( page, name ) => {
	await page.waitForTimeout( 900 );
	await page.screenshot( { path: join( OUT, `${ tag }-${ name }.png` ), timeout: 120000, animations: 'disabled' } );
	console.log( 'shot', name );
};
try {
	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 } );
	await context.addInitScript( () => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?coins=80000' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
	await pickWorld( page, 'mars', { tap: PHONE } );
	await page.waitForFunction( () => window.drive.world === 'mars' && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => window.drive.goToColony( 'colony' ) );
	await page.waitForFunction( () => window.drive.colonyView?.isOpen, null, { timeout: 300000 } );
	await page.waitForTimeout( 4000 );
	await shot( page, '1-colony-bar' );
	await page.evaluate( () => window.drive.colonyView.close?.() );
	await page.keyboard.press( 'Escape' );
	await page.waitForTimeout( 4000 );
	console.log( 'mode', await page.evaluate( () => window.drive.mode ) );
	await shot( page, '2-driving' );
	console.log( 'icons on', await page.evaluate( () => [ ...document.querySelectorAll( '.hud-icon.on' ) ].map( s => s.dataset.hudIcon ) ) );
	console.log( 'emoji left', await page.evaluate( () => [ ...document.querySelectorAll( '.hud-icon:not(.on)' ) ].map( s => s.dataset.hudIcon ) ) );
	if ( PHONE ) await page.locator( '#drive-ui .get-out' ).tap();
	else await page.keyboard.press( 'KeyG' );
	await page.waitForTimeout( 2500 );
	await page.evaluate( () => { const b = document.querySelector( '.walk-get-in' ); if ( b ) b.hidden = false; } );
	await shot( page, '3-on-foot' );
} catch ( e ) {
	console.log( 'failed', e.message );
} finally {
	await browser.close();
	vite.stop();
	process.exit( 0 );
}
