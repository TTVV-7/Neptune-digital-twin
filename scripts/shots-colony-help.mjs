// Screenshots of the Mars colony's help (2026-12-18): the first-time guide, a store's explainer
// (where it comes from), a building's status (what's holding it back), and Earth's aid for a stuck
// colony, in the browser-only test colony (?coins=): node scripts/shots-colony-help.mjs <folder> [phone].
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
const PORT = Number( process.env.SHOTS_PORT ) || ( PHONE ? 5671 : 5672 ), BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const tag = PHONE ? 'phone' : 'desktop';
const now = Date.now();
// A young colony whose smelter has run out of ore.
const young = {
	at: now, trip: now - 3600000, spent: 160, rocks: {},
	stock: { cash: 140, steel: 40, ore: 0, water: 85 }, people: 0, filled: [], orders: 0,
	places: [ { k: 'solar', x: 2, y: 4 }, { k: 'drill', x: 1, y: 7 }, { k: 'drill', x: 2, y: 7 }, { k: 'smelter', x: 6, y: 4 } ],
};
// One that sold everything: no steel, no dollars.
const broke = { ...young, stock: { cash: 12, steel: 2, ore: 0, water: 4 } };
const shot = async ( page, name ) => {
	await page.waitForTimeout( 1200 );
	await page.screenshot( { path: join( OUT, `${ tag }-${ name }.png` ) } );
	console.log( 'shot', name );
};
async function into( context, colony, guideSeen ) {
	await context.addInitScript( ( [ colony, seen ] ) => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
		localStorage.setItem( 'world-drive.colony-test', JSON.stringify( colony ) );
		if ( seen ) localStorage.setItem( 'world-drive.colony-guide', '1' );
		else localStorage.removeItem( 'world-drive.colony-guide' );
	}, [ colony, guideSeen ] );
	const page = await context.newPage();
	page.setDefaultTimeout( 30000 );
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?coins=8000' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
	await pickWorld( page, 'mars', { tap: PHONE } );
	await page.waitForFunction( () => window.drive.world === 'mars' && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => window.drive.goToColony( 'colony' ) );
	await page.waitForFunction( () => window.drive.colonyView?.isOpen, null, { timeout: 400000 } );
	await page.waitForTimeout( 5000 );
	return page;
}
// The screen point over cell ( x, y ), found by asking the view what's under a sweep of points.
async function cellPoint( page, x, y ) {
	return page.evaluate( ( [ x, y ] ) => {
		const view = window.drive.colonyView;
		for ( let sy = 80; sy < innerHeight - 160; sy += 6 ) for ( let sx = 10; sx < innerWidth - 10; sx += 6 ) {
			const cell = view.cellUnder( sx, sy );
			if ( cell && cell.x === x && cell.y === y ) return { sx: sx + 9, sy: sy + 9 };
		}
		return null;
	}, [ x, y ] );
}
try {
	const options = PHONE ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 };
	let context = await browser.newContext( options );
	let page = await into( context, young, false );
	await shot( page, '1-guide' );
	await page.locator( '.cv-guide-close' ).click();
	await page.locator( '#colony-view .cv-store[data-res="water"]' ).click( { force: true } );
	await shot( page, '2-where-water-comes-from' );
	await page.locator( '#colony-view .cv-store[data-res="water"]' ).click( { force: true } );
	await page.evaluate( () => Object.assign( window.drive.colonyView.view, { east: 20, north: -5, aim: 110, pitch: 70 } ) );
	await page.waitForTimeout( 6000 );
	const at = await cellPoint( page, 6, 4 );
	console.log( 'smelter at', JSON.stringify( at ) );
	if ( at ) {
		await ( PHONE ? page.touchscreen.tap( at.sx, at.sy ) : page.mouse.click( at.sx, at.sy ) );
		await shot( page, '3-smelter-out-of-ore' );
	}
	await context.close();
	context = await browser.newContext( options );
	page = await into( context, broke, true );
	await shot( page, '4-stuck' );
	await page.locator( '#colony-view .cv-aid' ).click();
	await shot( page, '5-aid-sent' );
} catch ( err ) {
	console.log( 'failed', err.message.split( '\n' ).slice( 0, 8 ).join( '\n' ) );
} finally {
	await browser.close();
	vite.kill?.();
	process.exit( 0 );
}
