// A new player's first minutes in the Mars colony, tapped through on a phone, a picture at each step:
// node scripts/play-colony-fresh.mjs <folder>.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
mkdirSync( OUT, { recursive: true } );
const PORT = 5620 + Math.floor( Math.random() * 300 ), BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
let n = 0;
const shot = async ( page, name ) => {
	await page.waitForTimeout( 1800 );
	await page.screenshot( { path: join( OUT, `play-${ String( ++ n ).padStart( 2, '0' ) }-${ name }.png` ) } );
	console.log( 'shot', n, name );
};
const tap = async ( page, selector, name ) => {
	const one = page.locator( selector ).first();
	if ( ! await one.count() || ! await one.isVisible() ) return console.log( 'missing', selector ), false;
	await one.click( { timeout: 20000 } ).catch( e => console.log( 'click failed', selector, e.message.split( '\n' )[ 0 ] ) );
	if ( name ) await shot( page, name );
	return true;
};
try {
	const context = await browser.newContext( { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } );
	await context.addInitScript( () => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
		if ( ! localStorage.getItem( 'world-drive.colony-test' ) ) localStorage.setItem( 'world-drive.colony-test', JSON.stringify( { at: Date.now(), places: [], stock: { cash: 400, steel: 60 } } ) );
	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?coins=8000' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
	await pickWorld( page, 'mars' );
	await page.waitForFunction( () => window.drive.world === 'mars', null, { timeout: 90000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.evaluate( () => window.drive.goToColony( 'colony' ) );
	await page.waitForFunction( () => window.drive.colonyView?.isOpen, null, { timeout: 300000 } );
	await page.waitForTimeout( 6000 );
	await shot( page, 'arrive' );
	console.log( 'dialogs', await page.evaluate( () => [ ...document.querySelectorAll( 'dialog[open]' ) ].map( d => d.className + ':' + d.textContent.trim().slice( 0, 300 ) ) ) );
	await page.evaluate( () => document.querySelectorAll( 'dialog[open]' ).forEach( d => d.close() ) );
	await shot( page, 'clear' );
	console.log( 'goal', await page.locator( '#colony-view .cv-goal' ).innerText().catch( () => '' ) );
	console.log( 'next', await page.locator( '#colony-view .cv-next' ).innerText().catch( () => '' ) );
	console.log( 'kinds', await page.locator( '#colony-view .cv-kinds' ).innerText().catch( () => '' ) );
	for ( const step of [ 'solar', 'drill' ] ) {
		const t = Date.now();
		await tap( page, '#colony-view .cv-goal button', step + '-show-me' );
		console.log( 'show took', Date.now() - t );
		console.log( 'info', ( await page.locator( '#colony-view .cv-info:not([hidden])' ).first().innerText().catch( () => '' ) ).slice( 0, 300 ) );
		await tap( page, '#colony-view .cv-info:not([hidden]) button.plot-build', step + '-built' );
		await page.waitForTimeout( 2500 );
		console.log( 'goal', await page.locator( '#colony-view .cv-goal' ).innerText().catch( () => '' ) );
		// (Its pay comes by itself.)
		await page.waitForFunction( id => JSON.parse( localStorage.getItem( 'world-drive.colony-test' ) ).goals?.includes( id ), step, { timeout: 60000 } );
		await shot( page, step + '-claimed' );
	}
	await tap( page, '#colony-view .cv-goal button', 'haul-goal-button' );
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } ).catch( () => console.log( 'never drove' ) );
	await page.waitForTimeout( 9000 );
	await shot( page, 'driving' );
	console.log( 'open', await page.evaluate( () => window.drive.colonyView.isOpen ) );
	await context.close();
} catch ( error ) {
	console.log( 'failed', error.message );
} finally {
	await browser.close();
	await vite.close?.();
	process.exit( 0 );
}
