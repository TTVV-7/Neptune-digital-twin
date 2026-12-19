// Screenshots and a clip of your Mars colony (mars-colony.js, colony-panel.js) for the PR, in the
// browser-only test colony (?coins=, colony.js's testing): node scripts/shots-mars-colony.mjs <folder>
// [built: a colony with one of everything (default) or "new"].
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const BUILT = process.argv[ 3 ] !== 'new';
mkdirSync( OUT, { recursive: true } );
const PORT = 5594, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const now = Date.now();
const colony = {
	at: now, trip: now - 3600000, spent: 600, rocks: {},
	stock: { steel: 148, ore: 72, water: 96 },
	places: [
		{ k: 'solar', x: 2, y: 4 }, { k: 'solar', x: 2, y: 5 }, { k: 'solar', x: 3, y: 6 }, { k: 'solar', x: 2, y: 3 },
		{ k: 'drill', x: 1, y: 7 }, { k: 'drill', x: 2, y: 7 }, { k: 'smelter', x: 6, y: 4 }, { k: 'smelter', x: 6, y: 5 },
		{ k: 'depot', x: 4, y: 3 }, { k: 'digger', x: 6, y: 3 }, { k: 'reactor', x: 7, y: 6 },
	],
};
try {
	const context = await browser.newContext( { viewport: { width: 1280, height: 720 }, recordVideo: process.env.CLIP ? { dir: join( OUT, 'video' ), size: { width: 1280, height: 720 } } : undefined } );
	await context.addInitScript( ( [ colony, built ] ) => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
		if ( built && ! localStorage.getItem( 'world-drive.colony-test' ) ) localStorage.setItem( 'world-drive.colony-test', JSON.stringify( colony ) );
	}, [ colony, BUILT ] );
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
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
	await page.waitForTimeout( 8000 );
	console.log( JSON.stringify( await page.evaluate( () => ( { built: window.drive.marsColony.built, colony: window.drive.colonyNow()?.stock } ) ) ) );
	await page.screenshot( { path: join( OUT, '1-colony-from-drop-in.png' ) } );
	// Drive up toward the lander a little.
	await page.keyboard.down( 'KeyW' );
	await page.waitForTimeout( 5000 );
	await page.keyboard.up( 'KeyW' );
	await page.waitForTimeout( 3000 );
	await page.screenshot( { path: join( OUT, '2-colony-closer.png' ) } );
	// The planner.
	await page.evaluate( () => window.drive.colonyPanel.open( { near: true } ) );
	await page.waitForTimeout( 1500 );
	await page.screenshot( { path: join( OUT, '3-planner.png' ) } );
	await page.locator( '#colony-panel .kind', { hasText: 'Solar array' } ).click();
	await page.waitForTimeout( 500 );
	await page.screenshot( { path: join( OUT, '4-planner-placing.png' ) } );
	await page.locator( '#colony-panel .close' ).click();
	// The quarry.
	await page.evaluate( () => window.drive.goToColony( 'quarry' ) );
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
	await page.waitForTimeout( 8000 );
	await page.screenshot( { path: join( OUT, '5-quarry.png' ) } );
	// Floor it into the rocks.
	await page.keyboard.down( 'KeyW' );
	for ( let i = 0; i < 8; i ++ ) {
		await page.waitForTimeout( 2500 );
		await page.screenshot( { path: join( OUT, `6-smash-${ i }.png` ) } );
		console.log( JSON.stringify( await page.evaluate( () => ( { speed: window.drive.driver.speed, load: JSON.parse( localStorage.getItem( 'world-drive.colony-haul' ) || '[]' ) } ) ) ) );
	}
	await page.keyboard.up( 'KeyW' );
	await context.close();
	if ( process.env.CLIP ) for ( const file of readdirSync( join( OUT, 'video' ) ) ) renameSync( join( OUT, 'video', file ), join( OUT, 'colony-clip.webm' ) );
} finally {
	await browser.close();
	vite.stop();
}
