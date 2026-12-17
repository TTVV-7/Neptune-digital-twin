// A clip of a new Mars colony's first loop (mars-colony.js, colony-panel.js) for the PR, in the
// browser-only test colony (?coins=): land, place a solar array, an ice drill and a smelter, smash
// rocks in the quarry, bring the ore home and unload it. node scripts/clip-mars-colony.mjs <folder>
// writes <folder>/colony-loop.webm and a few stills.
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'clip';
mkdirSync( OUT, { recursive: true } );
const PORT = 5595, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const log = ( ...a ) => console.log( new Date().toISOString().slice( 11, 19 ), ...a );
try {
	const context = await browser.newContext( { viewport: { width: 1280, height: 720 }, recordVideo: { dir: join( OUT, 'video' ), size: { width: 1280, height: 720 } } } );
	await context.addInitScript( () => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?coins=8000' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await pickWorld( page, 'mars' );
	await page.waitForFunction( () => window.drive.world === 'mars', null, { timeout: 90000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	const land = async where => {
		await page.evaluate( where => window.drive.goToColony( where ), where );
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
		await page.waitForTimeout( 6000 );
	};
	await land( 'colony' );
	log( 'landed' );
	await page.screenshot( { path: join( OUT, 'a-new-colony.png' ) } );
	// The planner from the HUD's Build button, and the first three buildings.
	await page.locator( '.colony-hud .plan' ).click();
	await page.locator( '#colony-panel[open]' ).waitFor();
	await page.waitForTimeout( 1500 );
	for ( const [ kind, x, y ] of [ [ 'Solar array', 3, 3 ], [ 'Ice drill', 1, 7 ], [ 'Smelter', 6, 4 ] ] ) {
		await page.locator( '#colony-panel .kind', { hasText: kind } ).click();
		await page.waitForTimeout( 900 );
		await page.locator( `#colony-panel .colony-grid .cell[data-x="${ x }"][data-y="${ y }"]` ).click();
		await page.waitForTimeout( 1200 );
	}
	await page.screenshot( { path: join( OUT, 'b-first-buildings.png' ) } );
	await page.locator( '#colony-panel .close' ).click();
	await page.locator( '#pause .resume' ).click().catch( () => {} );
	await page.waitForTimeout( 6000 );
	await page.screenshot( { path: join( OUT, 'c-built.png' ) } );
	log( 'built' );
	// The quarry: floor it through the rocks.
	await land( 'quarry' );
	await page.keyboard.down( 'KeyW' );
	for ( let i = 0; i < 9; i ++ ) {
		await page.waitForTimeout( 2500 );
		if ( i === 5 ) await page.screenshot( { path: join( OUT, 'd-smash.png' ) } );
	}
	await page.keyboard.up( 'KeyW' );
	const haul = await page.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.colony-haul' ) || '[]' ) );
	log( 'haul', haul );
	// Home with the ore: into the lander's ring, slowly.
	await land( 'colony' );
	await page.keyboard.down( 'KeyW' );
	for ( let i = 0; i < 40; i ++ ) {
		await page.waitForTimeout( 1000 );
		const at = await page.evaluate( () => ( { speed: window.drive.driver.speed, haul: JSON.parse( localStorage.getItem( 'world-drive.colony-haul' ) || '[]' ).length } ) );
		if ( at.speed > 9 ) await page.keyboard.up( 'KeyW' );
		else if ( at.speed < 6 ) await page.keyboard.down( 'KeyW' );
		if ( ! at.haul ) break;
	}
	await page.keyboard.up( 'KeyW' );
	await page.waitForTimeout( 1500 );
	await page.screenshot( { path: join( OUT, 'e-unloaded.png' ) } );
	log( 'stock', JSON.stringify( await page.evaluate( () => window.drive.colonyNow().stock ) ) );
	await page.waitForTimeout( 3000 );
	await page.locator( '.colony-hud .plan' ).click().catch( () => {} );
	await page.waitForTimeout( 3000 );
	await page.screenshot( { path: join( OUT, 'f-planner-after.png' ) } );
	await context.close();
	for ( const file of readdirSync( join( OUT, 'video' ) ) ) renameSync( join( OUT, 'video', file ), join( OUT, 'colony-loop.webm' ) );
} finally {
	await browser.close();
	vite.stop();
}
