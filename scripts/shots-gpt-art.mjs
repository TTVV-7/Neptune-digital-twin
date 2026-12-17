// Screenshots of the ChatGPT-painted art (wait-art.js slideshow, me-panel.js covers, art-icons.js):
// node scripts/shots-gpt-art.mjs <folder> [phone]. The test colony and coins come from ?coins=.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium, devices } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const PHONE = process.argv[ 3 ] === 'phone';
mkdirSync( OUT, { recursive: true } );
const PORT = PHONE ? 5631 : 5632, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const tag = PHONE ? 'phone' : 'desktop';
const shot = async ( page, name ) => {
	await page.waitForTimeout( 900 );
	await page.screenshot( { path: join( OUT, `${ tag }-${ name }.png` ) } );
	console.log( 'shot', name );
};
try {
	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( () => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?coins=80000' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
	await page.waitForTimeout( 3000 );
	await shot( page, '0-start' );
	// The Mini games covers in Account & settings.
	await page.locator( '.me-open:visible' ).first().click();
	await page.locator( '#me .games-part' ).scrollIntoViewIfNeeded();
	await page.waitForTimeout( 1500 );
	await shot( page, '1-mini-games' );
	await page.keyboard.press( 'Escape' );
	// The loading card's slideshow, dropping in at your Mars colony.
	await pickWorld( page, 'mars', { tap: PHONE } );
	await page.waitForFunction( () => window.drive.world === 'mars' && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => window.drive.goToColony( 'colony' ) );
	await page.locator( '#loading:not([hidden]) .art.in' ).first().waitFor( { timeout: 60000 } ).catch( () => console.log( 'no loading art seen' ) );
	await shot( page, '2-loading-a' );
	await page.waitForTimeout( 5400 );
	await shot( page, '3-loading-b' );
	console.log( 'slides', await page.evaluate( () => [ ...document.querySelectorAll( '#loading .art' ) ].map( img => img.dataset.art ) ) );
	await page.waitForFunction( () => window.drive.colonyView?.isOpen, null, { timeout: 300000 } );
	await page.waitForTimeout( 4000 );
	await shot( page, '4-colony-build' );
	await page.evaluate( () => window.drive.colonyView.close?.() );
	// The coin shop's Moon base items.
	await page.evaluate( () => window.drive.coinShop.open() );
	await page.waitForTimeout( 1200 );
	await page.locator( 'dialog#coin-shop [data-item^="base-"]' ).first().scrollIntoViewIfNeeded().catch( () => {} );
	await shot( page, '5-coin-shop' );
} finally {
	await browser.close();
	vite.kill?.();
	process.exit( 0 );
}
