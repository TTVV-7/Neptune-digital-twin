// Phone-sized screenshots of the Mars colony redesign (2026-12-19: light and beacons, deposits to
// scout, stores by type, the guide's goals) in the browser-only test colony (?coins=, colony.js's
// testing): node scripts/shots-colony-redesign.mjs <folder> [fresh|grown] (both by default).
// WIDE=1 shoots at 1280x720 instead.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const ONLY = process.argv[ 3 ];
mkdirSync( OUT, { recursive: true } );
const PORT = 5620 + Math.floor( Math.random() * 300 ), BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const now = Date.now();
const START = { cash: 350, steel: 100, ore: 0, water: 0 };
const colonies = {
	fresh: { at: now, trip: now, spent: 0, rocks: {}, stock: START, places: [], goals: [], scouted: [] },
	grown: {
		at: now, trip: now - 3600000, spent: 300, rocks: {}, people: 0, filled: [], orders: 0, hauled: 3,
		stock: { cash: 260, steel: 140, ore: 180, water: 290 },
		goals: [ 'solar', 'drill', 'haul', 'smelter', 'scout' ], scouted: [ 'ice-dune' ],
		places: [
			{ k: 'solar', x: 3, y: 3 }, { k: 'solar', x: 4, y: 3 }, { k: 'solar', x: 2, y: 3 },
			{ k: 'drill', x: 2, y: 7 }, { k: 'drill', x: 1, y: 7 }, { k: 'smelter', x: 6, y: 7 }, { k: 'digger', x: 7, y: 7 },
			{ k: 'beacon', x: 0, y: 5 }, { k: 'beacon', x: - 3, y: 5 }, { k: 'digger', x: - 4, y: 4 },
			{ k: 'yard', x: 8, y: 6 }, { k: 'tank', x: 3, y: 8 }, { k: 'rack', x: 6, y: 8 },
		],
	},
};
// A Base with its factories, their stores part full (the stacks beside them show it).
colonies.town = {
	...colonies.grown, spent: 2600, people: 8, goals: [ 'solar', 'drill', 'haul', 'smelter', 'scout', 'beacon', 'store', 'outpost', 'habitat', 'air', 'food', 'base' ],
	stock: { cash: 900, steel: 260, ore: 420, water: 380, oxygen: 120, food: 90, glass: 140, parts: 60, plastics: 90, fuel: 40, electronics: 0 },
	places: [ ...colonies.grown.places,
		{ k: 'solar', x: 3, y: 2 }, { k: 'solar', x: 4, y: 2 }, { k: 'solar', x: 5, y: 3 }, { k: 'reactor', x: 8, y: 4 },
		{ k: 'drill', x: 7, y: 1 }, { k: 'drill', x: 8, y: 2 }, { k: 'pilot', x: 7, y: 2 }, { k: 'plastics', x: 6, y: 2 }, { k: 'fab', x: 6, y: 1 },
		{ k: 'workshop', x: 5, y: 7 }, { k: 'habitat', x: 4, y: 8 }, { k: 'greenhouse', x: 5, y: 8 }, { k: 'habitat', x: 5, y: 9 }, { k: 'electrolyser', x: 3, y: 7 },
		{ k: 'beacon', x: 9, y: 5 }, { k: 'beacon', x: 12, y: 5 }, { k: 'digger', x: 13, y: 4 }, { k: 'glassworks', x: 12, y: 4 }, { k: 'smelter', x: 12, y: 3 }, { k: 'warehouse', x: 11, y: 5 },
	],
};
const shot = async ( page, name ) => {
	await page.waitForTimeout( 1500 );
	await page.screenshot( { path: join( OUT, name ) } );
	console.log( 'shot', name );
};
const wide = !! process.env.WIDE;
try {
	for ( const [ name, colony ] of Object.entries( colonies ) ) {
		if ( ONLY && ONLY !== name ) continue;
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
		await shot( page, `${ name }-1-overhead.png` );
		await page.evaluate( () => Object.assign( window.drive.colonyView.view, { east: - 20, north: 10, aim: 260, pitch: 62, heading: 0 } ) );
		await page.waitForTimeout( 3000 );
		await shot( page, `${ name }-2-wide.png` );
		await page.evaluate( () => Object.assign( window.drive.colonyView.view, { east: 0, north: 0, aim: 90, pitch: 38, heading: 25 } ) );
		await page.waitForTimeout( 3000 );
		await shot( page, `${ name }-3-close.png` );
		if ( name === 'town' ) {

			await page.evaluate( () => Object.assign( window.drive.colonyView.view, { east: 30, north: - 48, aim: 75, pitch: 40, heading: 200 } ) );
			await page.waitForTimeout( 3000 );
			await shot( page, `${ name }-5-springs.png` );
			await page.evaluate( () => Object.assign( window.drive.colonyView.view, { east: 105, north: - 12, aim: 70, pitch: 40, heading: 160 } ) );
			await page.waitForTimeout( 3000 );
			await shot( page, `${ name }-6-works.png` );

		}
		// A project from the bar: the view flies to its plot and its card opens.
		await page.locator( '#colony-view .cv-kind' ).first().click();
		await page.waitForTimeout( 3500 );
		await shot( page, `${ name }-4-plot.png` );
		await context.close();
	}
} catch ( error ) {
	console.log( 'failed', error.message );
} finally {
	await browser.close();
	await vite.close?.();
	process.exit( 0 );
}
