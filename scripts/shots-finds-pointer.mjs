// Screenshots of the Discoveries pointer (finds.js) for the PR: node scripts/shots-finds-pointer.mjs <folder> <name> [world] ["lat, lon"]
// Drops in at "lat, lon" on the world and takes <name>.png once the pointer has had its say.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const [ OUT = 'shots', NAME = 'pointer', WORLD = 'mars', SPOT = '10, 150' ] = process.argv.slice( 2 );
mkdirSync( OUT, { recursive: true } );
const PORT = 5594, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {
	const context = await browser.newContext( { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( () => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
		localStorage.setItem( 'world-drive.moon-strikes', 'off' );
	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await pickWorld( page, WORLD );
	await page.waitForFunction( w => window.drive.world === w, WORLD, { timeout: 90000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	const search = page.locator( '#globe-ui .search input' );
	await search.fill( SPOT );
	await search.press( 'Enter' );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
	await page.waitForTimeout( 8000 );
	const pointer = await page.evaluate( () => { const p = document.querySelector( '.finds-pointer' ); return p.hidden ? '(hidden)' : p.textContent; } );
	console.log( NAME, pointer );
	await page.screenshot( { path: join( OUT, `${ NAME }.png` ) } );
} finally {
	await browser.close();
	vite.stop();
}
