// Screenshots of the mini games' picture bubbles on the galaxy start (orrery.js) and the Mars colony on
// the Mars globe: node scripts/shots-mini-games.mjs <folder> [phone].
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const PHONE = process.argv[ 3 ] === 'phone';
mkdirSync( OUT, { recursive: true } );
const PORT = Number( process.env.SHOTS_PORT ) || ( PHONE ? 5643 : 5644 ), BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const tag = PHONE ? 'phone' : 'desktop';
const shot = async ( page, name ) => {
	await page.waitForTimeout( 900 );
	await page.screenshot( { path: join( OUT, `${ tag }-${ name }.png` ) } );
	console.log( 'shot', name );
};
try {
	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 } );
	await context.addInitScript( () => {
		window.worldDriveOrreryTest = { first: true };
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/' );
	await page.locator( '#orrery[open] .orrery-worlds [role=radio]' ).first().waitFor( { timeout: 120000 } );
	await page.waitForTimeout( 4000 );
	await shot( page, '1-galaxy' );
	const mode = process.argv[ 4 ] ?? 'mars';
	if ( mode === 'mars' ) {
		const pick = page.locator( '#orrery .orrery-worlds [role=radio][data-world="mars"]' );
		await ( PHONE ? pick.tap() : pick.click() );
		await page.waitForFunction( () => window.drive.world === 'mars' && window.drive.mode === 'globe' && ! window.drive.globe.flight, null, { timeout: 120000 } );
		await page.waitForTimeout( 4000 );
		await shot( page, '2-mars-globe' );
	} else {
		const bubble = page.locator( `#orrery .orrery-games [data-game="${ mode }"]` );
		await ( PHONE ? bubble.tap() : bubble.click() );
		await page.waitForTimeout( 1500 );
		await shot( page, '2-after-tap' );
		await page.waitForFunction( () => window.drive.mode === 'drive' || window.drive.colonyView?.isOpen, null, { timeout: 300000 } );
		await page.waitForTimeout( 5000 );
		await shot( page, `3-in-${ mode }` );
	}
} finally {
	await browser.close();
	vite.kill?.();
	process.exit( 0 );
}
