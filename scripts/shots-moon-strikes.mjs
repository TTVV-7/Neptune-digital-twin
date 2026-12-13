// Screenshots of meteorite strikes on the Moon (moon-strikes.js) for the PR: node scripts/shots-moon-strikes.mjs <folder> [spot]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const SPOT = process.argv[ 3 ] || 'Tranquility Base';
mkdirSync( OUT, { recursive: true } );
const PORT = 5597, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {
	const context = await browser.newContext( { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( () => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	page.on( 'console', m => m.type() === 'error' && ! /Failed to load/.test( m.text() ) && console.log( 'console', m.text().slice( 0, 200 ) ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await pickWorld( page, 'moon' );
	await page.waitForFunction( () => window.drive.world === 'moon', null, { timeout: 90000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	// A spot's name, or "lat, lon".
	if ( /^-?[\d.]+, ?-?[\d.]+$/.test( SPOT ) ) {
		const search = page.locator( '#globe-ui .search input' );
		await search.fill( SPOT );
		await search.press( 'Enter' );
	} else await page.locator( '#globe-ui .spots button', { hasText: SPOT } ).first().click();
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
	await page.waitForTimeout( 3000 );
	console.log( JSON.stringify( await page.evaluate( () => ( { shower: window.drive.moonStrikes.shower, strikes: window.drive.moonStrikes.strikes.length } ) ) ) );
	// A strike `away` m ahead (off the heading by `off` degrees), `age` s ago.
	const strike = async ( away, off, age, size = 1.4 ) => page.evaluate( ( [ away, off, age, size ] ) => {
		const h = window.drive.driver.heading * Math.PI / 180, a = h + off * Math.PI / 180, R = 1737400 * Math.PI / 180;
		// (Made again at each look, so it stays that age: the shots take seconds to draw here.)
		window.drive.moonStrikes.force( { strikes: ( car, ms ) => [ { id: 'shot', lat: car.lat + away * Math.cos( a ) / R, lon: car.lon + away * Math.sin( a ) / ( R * Math.cos( car.lat * Math.PI / 180 ) ), at: ms - age * 1000, size, seed: 0.6, away } ] } );
	}, [ away, off, age, size ] );
	for ( const [ name, away, off, age ] of [ [ 'flash', 260, 6, 0.15 ], [ 'ejecta-1s', 220, 6, 1.2 ], [ 'ejecta-6s', 220, 6, 6 ], [ 'ejecta-18s', 220, 6, 18 ], [ 'crater-glow', 60, 0, 30 ] ] ) {
		await strike( away, off, age );
		await page.waitForTimeout( 1500 );
		await page.screenshot( { path: join( OUT, `moon-${ name }.png` ) } );
	}
	console.log( JSON.stringify( await page.evaluate( () => document.querySelector( '.moon-chip' ).textContent ) ) );
} finally {
	await browser.close();
	vite.stop();
}
