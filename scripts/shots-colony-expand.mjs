// Phone-sized screenshots of the Mars colony's expansion (2026-12-19: building sites, far places to
// find, events, colonists' wishes, the big projects) in the browser-only test colony:
// node scripts/shots-colony-expand.mjs <folder>. WIDE=1 shoots at 1280x720 instead.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
import { eventAt, readColony, EVENT_EVERY } from '../src/drive-app/colony-rules.js';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
mkdirSync( OUT, { recursive: true } );
const PORT = 5620 + Math.floor( Math.random() * 300 ), BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const now = Date.now();
const colony = {
	at: now, trip: now - 3600000, spent: 9000, rocks: {}, people: 10, filled: [], orders: 0, hauled: 3,
	stock: { cash: 5200, steel: 900, ore: 420, water: 380, oxygen: 220, food: 190, glass: 240, parts: 90, plastics: 90, fuel: 40 },
	goals: [ 'solar', 'drill', 'haul', 'smelter', 'scout', 'beacon', 'store', 'outpost', 'explore', 'habitat', 'air', 'food', 'base' ], scouted: [ 'ice-dune' ],
	explored: [ 'basin', 'works', 'pocket' ],
	sites: [ { k: 'habitat', x: 5, y: 13, due: now + 9 * 60000 }, { k: 'reactor', x: 11, y: 2, due: now + 14 * 60000 } ],
	places: [
		{ k: 'solar', x: 3, y: 3 }, { k: 'solar', x: 4, y: 3 }, { k: 'solar', x: 2, y: 3 }, { k: 'solar', x: 3, y: 2 }, { k: 'solar', x: 4, y: 2 }, { k: 'solar', x: 5, y: 3 },
		{ k: 'drill', x: 2, y: 7 }, { k: 'drill', x: 1, y: 7 }, { k: 'smelter', x: 6, y: 7 }, { k: 'digger', x: 7, y: 7 }, { k: 'digger', x: 8, y: 7 },
		{ k: 'beacon', x: 0, y: 5 }, { k: 'yard', x: 8, y: 6 }, { k: 'tank', x: 3, y: 8 }, { k: 'rack', x: 6, y: 8 }, { k: 'reactor', x: 8, y: 4 },
		{ k: 'workshop', x: 5, y: 7 }, { k: 'habitat', x: 4, y: 8 }, { k: 'greenhouse', x: 5, y: 8 }, { k: 'habitat', x: 5, y: 9 }, { k: 'electrolyser', x: 3, y: 7 },
		{ k: 'digger', x: 13, y: 4 }, { k: 'digger', x: 13, y: 3 }, { k: 'glassworks', x: 12, y: 4 }, { k: 'smelter', x: 12, y: 3 }, { k: 'warehouse', x: 11, y: 5 },
		{ k: 'habitat', x: 3, y: 11 }, { k: 'greenhouse', x: 4, y: 11 }, { k: 'habitat', x: 5, y: 11 }, { k: 'habitat', x: 6, y: 12 }, { k: 'pantry', x: 4, y: 10 }, { k: 'greenhouse', x: 6, y: 11 },
		{ k: 'monument', x: 6, y: 5 }, { k: 'dome', x: 7, y: 12 }, { k: 'rail', x: 8, y: 8 }, { k: 'rail', x: 11, y: 4 },
	],
};
// (A seed with a supply pod down now, and something on for a while yet.)
for ( let seed = 1; seed < 5000; seed ++ ) {

	const c = readColony( { ...colony, seed } );
	if ( eventAt( c, now )?.k === 'pod' && eventAt( c, now + EVENT_EVERY ) && Math.floor( ( now + 4 * 60000 ) / EVENT_EVERY ) === Math.floor( now / EVENT_EVERY ) ) {

		colony.seed = seed;
		break;

	}

}
console.log( 'seed', colony.seed );
const wide = !! process.env.WIDE;
const shot = async ( page, name ) => {
	await page.waitForTimeout( 1500 );
	await page.screenshot( { path: join( OUT, name ) } );
	console.log( 'shot', name );
};
const look = ( page, view, wait = 3000 ) => page.evaluate( view => Object.assign( window.drive.colonyView.view, view ), view ).then( () => page.waitForTimeout( wait ) );
try {
	const context = await browser.newContext( wide ? { viewport: { width: 1280, height: 720 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } );
	await context.addInitScript( colony => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
		localStorage.setItem( 'world-drive.colony-guide', '1' );
		localStorage.setItem( 'world-drive.colony-test', JSON.stringify( colony ) );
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
	await shot( page, 'expand-1-overhead.png' );
	await look( page, { east: 20, north: 30, aim: 300, pitch: 62, heading: 0 } );
	await shot( page, 'expand-2-wide.png' );
	await look( page, { east: 10, north: 95, aim: 80, pitch: 38, heading: 20 } );
	await shot( page, 'expand-3-basin-dome.png' );
	await look( page, { east: 85, north: - 10, aim: 85, pitch: 36, heading: 150 } );
	await shot( page, 'expand-4-works-rail.png' );
	await look( page, { east: 18, north: 4, aim: 55, pitch: 30, heading: 30 } );
	await shot( page, 'expand-5-monument.png' );
	for ( const [ cls, name ] of [ [ 'site', '6-site-card' ], [ 'far', '7-flag-card' ], [ 'event', '8-event-card' ], [ 'wish', '9-wish' ] ] ) {

		await look( page, { east: 0, north: 20, aim: 200, pitch: 55, heading: 0 }, 1500 );
		await page.evaluate( () => window.drive.colonyView.clear?.() );
		const chip = page.locator( `#colony-view .cv-news-chip.${ cls }` );
		if ( ! await chip.count() ) {

			console.log( 'no chip', cls );
			continue;

		}
		await chip.first().click();
		await page.waitForTimeout( 3000 );
		await shot( page, `expand-${ name }.png` );
		await page.mouse.click( 30, 300 );

	}
	// Out driving: the jobs' beams.
	await page.locator( '#colony-view .cv-drive' ).click();
	await page.waitForFunction( () => ! window.drive.colonyView.isOpen, null, { timeout: 20000 } );
	await page.waitForTimeout( 7000 );
	await shot( page, 'expand-10-driving.png' );
	await context.close();
} catch ( error ) {
	console.log( 'failed', error.message );
} finally {
	await browser.close();
	await vite.close?.();
	process.exit( 0 );
}
