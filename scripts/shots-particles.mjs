// Before/after pictures of the three.quarks particles (quarks-fx.js) for the PR: a dust devil close
// ahead on Mars, and a meteorite strike ahead on the Moon, each shot with the particles hidden and
// shown.   node scripts/shots-particles.mjs <folder> [mars|moon]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const [ OUT = 'shots', ...worlds ] = process.argv.slice( 2 );
mkdirSync( OUT, { recursive: true } );
const PORT = 5595, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

async function open( world, spot ) {

	const context = await browser.newContext( { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( () => {

		localStorage.setItem( 'world-drive.vehicle', 'hypercar' );
		localStorage.setItem( 'world-drive.pads', 'off' );

	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	page.on( 'console', m => { if ( /particles|quarks/i.test( m.text() ) ) console.log( m.type(), m.text().slice( 0, 300 ) ); } );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?pro=1' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
	await pickWorld( page, world );
	await page.waitForFunction( w => window.drive.world === w, world, { timeout: 120000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '#globe-ui .spots button', { hasText: spot } ).first().click();
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 300000 } );
	await page.waitForFunction( () => window.drive.particles.loaded, null, { timeout: 60000 } );
	await page.waitForTimeout( 5000 );
	return page;

}

const shown = ( page, on ) => page.evaluate( on => {

	window.drive.scene.getObjectByName( 'particles' ).visible = on;

}, on );

async function pair( page, name ) {

	await shown( page, false );
	await page.waitForTimeout( 800 );
	await page.screenshot( { path: join( OUT, `${ name }-before.png` ) } );
	await shown( page, true );
	await page.waitForTimeout( 800 );
	await page.screenshot( { path: join( OUT, `${ name }-after.png` ) } );
	console.log( 'shot', name, JSON.stringify( await page.evaluate( () => window.drive.particles.count ) ) );

}

try {

	if ( ! worlds.length || worlds.includes( 'mars' ) ) {

		const page = await open( 'mars', 'Bradbury Landing' );
		await page.evaluate( () => {

			const h = window.drive.driver.heading * Math.PI / 180;
			const R = 3389500 * Math.PI / 180;
			window.drive.marsWeather.force( { devils: car => [ [ 70, - 6, 16, 900 ] ].map( ( [ away, off, radius, height ], n ) => {

				const a = h + off * Math.PI / 180;
				return { id: `shot-${ n }`, lat: car.lat + away * Math.cos( a ) / R, lon: car.lon + away * Math.sin( a ) / ( R * Math.cos( car.lat * Math.PI / 180 ) ), radius, height, strength: 1, spin: 1, age: 0.5, away };

			} ) } );

		} );
		// The debris fills in (prewarmed, but the simulation runs at this browser's few frames a second).
		await page.waitForTimeout( 20000 );
		await pair( page, 'mars-devil' );
		await page.context().close();

	}

	if ( ! worlds.length || worlds.includes( 'moon' ) ) {

		const page = await open( 'moon', 'Tycho' );
		await page.evaluate( () => {

			const h = window.drive.driver.heading * Math.PI / 180;
			const R = 1737400 * Math.PI / 180;
			const at = Date.now();
			window.drive.moonStrikes.force( { strikes: car => {

				const a = h + 4 * Math.PI / 180;
				return [ { id: 'shot', lat: car.lat + 180 * Math.cos( a ) / R, lon: car.lon + 180 * Math.sin( a ) / ( R * Math.cos( car.lat * Math.PI / 180 ) ), at, size: 1.2, seed: 0.6, away: 180 } ];

			} } );

		} );
		await page.waitForFunction( () => window.drive.particles.count.particles > 0, null, { timeout: 30000 } );
		await page.waitForTimeout( 2500 );
		await pair( page, 'moon-strike' );
		await page.context().close();

	}

} finally {

	await browser.close();
	vite.stop();

}
