// Pictures of the Moon base's Mk upgrades and base log (base-rules.js's MKS and LOG; moon-base.js's
// makeMkKit, coin-shop.js, base-panel.js) for the PR, in the browser-only test base (?coins=, coins.js's
// testing): node scripts/shots-moon-base-mk.mjs <folder> [mk: 1 to 5, default 5].
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const MK = Number( process.argv[ 3 ] ?? 5 );
mkdirSync( OUT, { recursive: true } );
const PORT = 5596, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const owned = [ 'base-greenhouse', 'base-dome', 'base-helium', 'base-solar', 'base-drill-near', 'base-statue', 'base-habitat', 'base-lander', 'base-observatory', 'base-refinery', 'base-dome-city' ];
for ( let n = 2; n <= MK; n ++ ) owned.push( `base-greenhouse-mk${ n }`, `base-helium-mk${ n }` );
if ( MK < 5 ) owned.push( 'base-drill-near-mk2' );
const log = { made: { 'base-greenhouse': 1240, 'base-helium': 380 }, ice: 14, pole: 0, claimed: [ 'log-first', 'log-potato-1', 'log-level-2', 'log-level-3' ] };
try {
	const context = await browser.newContext( { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } );
	await context.addInitScript( ( [ owned, log ] ) => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.coins', JSON.stringify( { id: '', spent: 0, owned, drives: 0, base: 0, storms: 0, prizes: 0 } ) );
		localStorage.setItem( 'world-drive.base-test', JSON.stringify( { log } ) );
	}, [ owned, log ] );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?coins=90000' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 240000 } );
	await page.evaluate( () => window.drive.goHome() );
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
	await page.waitForTimeout( 10000 );
	await page.screenshot( { path: join( OUT, `garage-mk${ MK }.png` ) } );
	// Turn round to face the base (south of the garage), and look.
	await page.keyboard.down( 'KeyS' );
	await page.waitForTimeout( 1500 );
	await page.keyboard.down( 'KeyA' );
	await page.waitForTimeout( 3500 );
	await page.keyboard.up( 'KeyS' );
	await page.keyboard.down( 'KeyW' );
	for ( let i = 0; i < 4; i ++ ) {
		await page.waitForTimeout( 1500 );
		await page.screenshot( { path: join( OUT, `base-mk${ MK }-${ i }.png` ) } );
	}
	await page.keyboard.up( 'KeyA' );
	await page.waitForTimeout( 1500 );
	await page.keyboard.up( 'KeyW' );
	await page.waitForTimeout( 3000 );
	await page.screenshot( { path: join( OUT, `base-mk${ MK }.png` ) } );
	// The coin shop's Moon base part.
	await page.evaluate( () => window.drive.coinShop.open() );
	await page.waitForTimeout( 1500 );
	await page.evaluate( () => document.querySelector( '#coin-shop .base-part' ).scrollIntoView() );
	await page.waitForTimeout( 500 );
	await page.screenshot( { path: join( OUT, `shop-mk${ MK }.png` ) } );
	await page.evaluate( () => document.querySelector( '#coin-shop .base .item[data-item="base-helium"]' )?.scrollIntoView( { block: 'center' } ) );
	await page.waitForTimeout( 500 );
	await page.screenshot( { path: join( OUT, `shop-upgrades-mk${ MK }.png` ) } );
	await context.close();
} finally {
	await browser.close();
	vite.stop();
}
