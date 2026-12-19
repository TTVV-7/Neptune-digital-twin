// Screenshots of your Mars colony's overhead view (colony-view.js) in the browser-only test colony
// (?coins=, colony.js's testing): node scripts/shots-colony-view.mjs <folder>. CLIP=1 records it too.
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
mkdirSync( OUT, { recursive: true } );
const PORT = 5596, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const now = Date.now();
const colony = {
	at: now, trip: now - 3600000, spent: 600, rocks: {},
	stock: { cash: 420, steel: 148, ore: 72, water: 96, oxygen: 64, food: 52 }, people: 5, filled: [], orders: 0,
	places: [
		{ k: 'solar', x: 2, y: 4 }, { k: 'solar', x: 2, y: 5 }, { k: 'solar', x: 3, y: 6 }, { k: 'solar', x: 2, y: 3 },
		{ k: 'drill', x: 1, y: 7 }, { k: 'drill', x: 2, y: 7 }, { k: 'smelter', x: 6, y: 4 }, { k: 'smelter', x: 6, y: 5 },
		{ k: 'depot', x: 4, y: 3 }, { k: 'digger', x: 6, y: 3 }, { k: 'reactor', x: 7, y: 6 },
		{ k: 'habitat', x: 3, y: 3 }, { k: 'habitat', x: 5, y: 6 }, { k: 'electrolyser', x: 7, y: 4 }, { k: 'greenhouse', x: 7, y: 3 },
	],
};
const shot = async ( page, name ) => {
	await page.waitForTimeout( 1200 );
	await page.screenshot( { path: join( OUT, name ) } );
	console.log( 'shot', name );
};
try {
	const context = await browser.newContext( { viewport: { width: 1280, height: 720 }, recordVideo: process.env.CLIP ? { dir: join( OUT, 'video' ), size: { width: 1280, height: 720 } } : undefined } );
	await context.addInitScript( colony => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
		if ( ! localStorage.getItem( 'world-drive.colony-test' ) ) localStorage.setItem( 'world-drive.colony-test', JSON.stringify( colony ) );
	}, colony );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	page.on( 'console', m => m.type() === 'error' && console.log( 'console', m.text().slice( 0, 200 ) ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?coins=8000' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await pickWorld( page, 'mars' );
	await page.waitForFunction( () => window.drive.world === 'mars', null, { timeout: 90000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.evaluate( () => window.drive.goToColony( 'colony' ) );
	// Down, then up into the view by itself.
	await page.waitForFunction( () => window.drive.colonyView?.isOpen, null, { timeout: 300000 } );
	await page.waitForTimeout( 6000 );
	console.log( JSON.stringify( await page.evaluate( () => ( { built: window.drive.marsColony.built, view: window.drive.colonyView.view } ) ) ) );
	await shot( page, '1-overhead.png' );
	// Close, low, then zoom out a little with the wheel, turn with a right-drag.
	await page.evaluate( () => Object.assign( window.drive.colonyView.view, { aim: 75, pitch: 32, heading: 35 } ) );
	await page.waitForTimeout( 3000 );
	await shot( page, '1b-close.png' );
	await page.evaluate( () => Object.assign( window.drive.colonyView.view, { aim: 60, pitch: 28, heading: 210 } ) );
	await page.waitForTimeout( 3000 );
	await shot( page, '1c-close-north.png' );
	await page.evaluate( () => Object.assign( window.drive.colonyView.view, { aim: 150, pitch: 50, heading: 20 } ) );
	await page.mouse.move( 640, 360 );
	for ( let i = 0; i < 2; i ++ ) await page.mouse.wheel( 0, 200 );
	await shot( page, '2-zoomed-out.png' );
	await page.mouse.down( { button: 'right' } );
	await page.mouse.move( 840, 300, { steps: 12 } );
	await page.mouse.up( { button: 'right' } );
	await shot( page, '3-turned.png' );
	// Pan with a drag.
	await page.mouse.move( 500, 400 );
	await page.mouse.down();
	await page.mouse.move( 700, 450, { steps: 12 } );
	await page.mouse.up();
	await shot( page, '4-panned.png' );
	// Back home, then pick a solar array and hover a free cell.
	await page.locator( '#colony-view .cv-home' ).click();
	await page.waitForTimeout( 2500 );
	const free = await page.evaluate( () => {
		const colony = window.drive.colonyNow();
		for ( let y = 200; y < 560; y += 12 ) for ( let x = 300; x < 980; x += 12 ) {
			const cell = window.drive.colonyView.cellUnder( x, y );
			if ( cell && cell.x >= 4 && cell.y >= 6 && ! colony.places.some( p => p.x === cell.x && p.y === cell.y ) && ! [ [ 1, 7 ], [ 2, 7 ], [ 1, 8 ], [ 2, 8 ], [ 7, 1 ], [ 8, 1 ], [ 8, 2 ] ].some( ( [ a, b ] ) => a === cell.x && b === cell.y ) && ! ( cell.x >= 4 && cell.x < 6 && cell.y >= 4 && cell.y < 6 ) ) return { x, y, cell };
		}
		return null;
	} );
	console.log( 'free', JSON.stringify( free ) );
	await page.locator( '#colony-view .cv-kind', { hasText: 'Solar array' } ).click();
	await page.mouse.move( free.x, free.y, { steps: 5 } );
	await shot( page, '5-placing-solar.png' );
	await page.mouse.click( free.x, free.y );
	await page.waitForTimeout( 2500 );
	console.log( JSON.stringify( await page.evaluate( () => window.drive.colonyNow().places.length ) ) );
	await page.mouse.move( 20, 20 );
	await shot( page, '6-built.png' );
	// Mars dollars: the market, and a sale.
	await page.locator( '#colony-view .cv-sell' ).click();
	await page.waitForTimeout( 800 );
	await shot( page, '6b-market.png' );
	const before = await page.evaluate( () => window.drive.colonyNow().stock.cash );
	await page.locator( '#colony-view .market-row', { hasText: 'Steel' } ).locator( '.sell' ).first().click();
	await page.waitForTimeout( 1500 );
	console.log( 'cash', before, '->', await page.evaluate( () => window.drive.colonyNow().stock.cash ) );
	await shot( page, '6c-sold.png' );
	await page.locator( '#colony-view .cv-sell' ).click();
	// Earth's orders.
	await page.locator( '#colony-view .cv-orders' ).click();
	await page.waitForTimeout( 800 );
	await shot( page, '6d-orders.png' );
	await page.locator( '#colony-view .cv-orders' ).click();
	// Over to the quarry.
	await page.locator( '#colony-view .cv-quarry' ).click();
	await page.waitForTimeout( 5000 );
	await shot( page, '7-quarry.png' );
	// Back to driving.
	await page.locator( '#colony-view .cv-drive' ).click();
	await page.waitForTimeout( 2000 );
	console.log( 'mode', await page.evaluate( () => window.drive.mode ) );
	await shot( page, '8-driving-again.png' );
	await context.close();
	if ( process.env.CLIP ) for ( const file of readdirSync( join( OUT, 'video' ) ) ) renameSync( join( OUT, 'video', file ), join( OUT, 'colony-view.webm' ) );
} finally {
	await browser.close();
	vite.stop();
}
