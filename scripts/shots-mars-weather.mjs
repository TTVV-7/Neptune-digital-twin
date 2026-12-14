// Screenshots of Mars's dust devils and dust storms (mars-weather.js) for the PR: node scripts/shots-mars-weather.mjs <folder>
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const SPOT = process.argv[ 3 ] || 'Bradbury Landing';
mkdirSync( OUT, { recursive: true } );
const PORT = 5593, BASE = `http://127.0.0.1:${ PORT }`;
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
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await pickWorld( page, 'mars' );
	await page.waitForFunction( () => window.drive.world === 'mars', null, { timeout: 90000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	// A spot's name, or "lat, lon".
	if ( /^-?[\d.]+, ?-?[\d.]+$/.test( SPOT ) ) {
		const search = page.locator( '#globe-ui .search input' );
		await search.fill( SPOT );
		await search.press( 'Enter' );
	} else await page.locator( '#globe-ui .spots button', { hasText: SPOT } ).click();
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
	await page.waitForTimeout( 4000 );
	const info = await page.evaluate( () => ( { devils: window.drive.marsWeather.devils.slice( 0, 4 ), storm: window.drive.marsWeather.storm, heading: window.drive.driver.heading } ) );
	console.log( JSON.stringify( info ) );
	// Devils put ahead of the car (its heading), at these distances and angles off it.
	const place = async list => page.evaluate( list => {
		const h = window.drive.driver.heading * Math.PI / 180;
		window.drive.marsWeather.force( { devils: ( car, ms ) => list.map( ( [ away, off, radius, height ], n ) => {
			const a = h + off * Math.PI / 180;
			const R = 3389500 * Math.PI / 180;
			return { id: `shot-${ n }`, lat: car.lat + away * Math.cos( a ) / R, lon: car.lon + away * Math.sin( a ) / ( R * Math.cos( car.lat * Math.PI / 180 ) ), radius, height, strength: 1, spin: n % 2 ? 1 : - 1, age: 0.5, away };
		} ) } );
	}, list );
	await place( [ [ 140, -8, 14, 700 ], [ 520, 25, 30, 1500 ], [ 1100, -35, 10, 600 ] ] );
	await page.waitForTimeout( 6000 );
	await page.screenshot( { path: join( OUT, 'devils-ahead.png' ) } );
	await place( [ [ 45, 0, 20, 900 ] ] );
	await page.waitForTimeout( 5000 );
	await page.screenshot( { path: join( OUT, 'devil-close.png' ) } );
	// A storm.
	await page.evaluate( () => window.drive.marsWeather.force( { storm: 0.6 } ) );
	await page.waitForTimeout( 9000 );
	await page.screenshot( { path: join( OUT, 'storm-heavy.png' ) } );
	await page.evaluate( () => window.drive.marsWeather.force( { storm: 1 } ) );
	await page.waitForTimeout( 9000 );
	await page.screenshot( { path: join( OUT, 'storm-thick.png' ) } );
	await page.evaluate( () => window.drive.marsWeather.force( { storm: 0 } ) );
	await page.waitForTimeout( 9000 );
	await page.screenshot( { path: join( OUT, 'clear.png' ) } );
	console.log( JSON.stringify( await page.evaluate( () => ( { storm: window.drive.marsWeather.storm, chip: document.querySelector( '.mars-chip' ).textContent } ) ) ) );
} finally {
	await browser.close();
	vite.stop();
}
