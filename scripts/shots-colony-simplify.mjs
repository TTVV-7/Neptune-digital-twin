// Phone-sized screenshots of the calmer Mars colony (2026-12-19: no zone squares, streets, the pin on
// the plot, an older colony's tidy-up offer): node scripts/shots-colony-simplify.mjs <folder> [plan|old].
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
const now = Date.now(), MODE = process.argv[ 3 ] || 'plan';
const base = { at: now, trip: now - 3600000, spent: 500, rocks: {}, people: 4, filled: [], orders: 0, hauled: 3, seed: 7,
	stock: { cash: 1400, steel: 300, ore: 120, water: 180, oxygen: 120, food: 90, glass: 40, parts: 10 } };
const colony = MODE === 'old' ? { ...base,
	goals: [ 'solar', 'drill', 'haul', 'smelter' ], zones: { '9,9': 'power', '10,9': 'power', '9,10': 'homes', '10,10': 'homes', '11,10': 'works' },
	places: [
		{ k: 'solar', x: 9, y: 9 }, { k: 'solar', x: 10, y: 9, mk: 2 }, { k: 'solar', x: 3, y: 3 }, { k: 'drill', x: 12, y: 8 }, { k: 'smelter', x: 11, y: 10 },
		{ k: 'digger', x: 12, y: 10 }, { k: 'habitat', x: 9, y: 11 }, { k: 'habitat', x: 10, y: 11 }, { k: 'greenhouse', x: 8, y: 10 }, { k: 'tank', x: 8, y: 9 },
	] } : { ...base,
	goals: [ 'solar', 'drill', 'haul', 'smelter', 'scout', 'beacon' ], scouted: [ 'ice-dune' ],
	places: [
		{ k: 'solar', x: 3, y: 3 }, { k: 'solar', x: 4, y: 3 }, { k: 'solar', x: 2, y: 3 }, { k: 'solar', x: 3, y: 2 },
		{ k: 'drill', x: 2, y: 7 }, { k: 'smelter', x: 6, y: 7 }, { k: 'digger', x: 7, y: 7 }, { k: 'beacon', x: 0, y: 5 },
		{ k: 'tank', x: 3, y: 8 }, { k: 'habitat', x: 4, y: 8 }, { k: 'greenhouse', x: 5, y: 8 }, { k: 'electrolyser', x: 3, y: 7 },
	] };
const shot = async ( page, name ) => {
	await page.waitForTimeout( 1500 );
	await page.screenshot( { path: join( OUT, name ) } );
	console.log( 'shot', name );
};
const look = ( page, view, wait = 3000 ) => page.evaluate( view => Object.assign( window.drive.colonyView.view, view ), view ).then( () => page.waitForTimeout( wait ) );
try {
	const context = await browser.newContext( { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } );
	await context.addInitScript( colony => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
		localStorage.setItem( 'world-drive.colony-guide', '1' );
		if ( ! localStorage.getItem( 'world-drive.colony-test' ) ) localStorage.setItem( 'world-drive.colony-test', JSON.stringify( colony ) );
	}, colony );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	page.on( 'console', m => m.type() === 'error' && console.log( 'console', m.text().slice( 0, 200 ) ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?coins=8000' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
	await pickWorld( page, 'mars' );
	await page.waitForFunction( () => window.drive.world === 'mars', null, { timeout: 90000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.evaluate( () => window.drive.goToColony( 'colony' ) );
	await page.waitForFunction( () => window.drive.colonyView?.isOpen, null, { timeout: 300000 } );
	await page.waitForTimeout( 6000 );
	await page.evaluate( () => document.querySelectorAll( 'dialog[open]' ).forEach( d => d.close() ) );
	await shot( page, `simple-${ MODE }-1-overhead.png` );
	if ( MODE === 'old' ) {

		await page.locator( '#colony-view .cv-fix-move' ).click();
		await page.waitForTimeout( 5000 );
		await shot( page, 'simple-old-2-tidied.png' );

	} else {

		await look( page, { east: 0, north: 10, aim: 75, pitch: 36, heading: 20 } );
		await shot( page, 'simple-plan-2-streets.png' );
		await look( page, { east: 0, north: 0, aim: 230, pitch: 34, heading: 40 } );
		await shot( page, 'simple-plan-5-craters.png' );
		await look( page, { east: 0, north: 10, aim: 150, pitch: 55, heading: 0 }, 1500 );
		const kind = page.locator( '#colony-view .cv-kinds [role=option], #colony-view .cv-kinds button' );
		console.log( 'kinds', await kind.count() );
		if ( await kind.count() ) await kind.first().click();
		await page.waitForTimeout( 3500 );
		await shot( page, 'simple-plan-3-where.png' );
		await page.evaluate( () => window.drive.colonyView.clear?.() );
		await page.locator( '#colony-view .cv-drive' ).click();
		await page.waitForFunction( () => ! window.drive.colonyView.isOpen, null, { timeout: 20000 } );
		await page.waitForTimeout( 7000 );
		await shot( page, 'simple-plan-4-driving.png' );

	}
	await context.close();
} catch ( error ) {
	console.log( 'failed', error.message );
} finally {
	await browser.close();
	await vite.close?.();
	process.exit( 0 );
}
