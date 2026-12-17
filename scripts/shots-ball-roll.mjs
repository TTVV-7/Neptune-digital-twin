// Screenshots of the giant ball on Ceres (ball-roll.js) for the PR: node scripts/shots-ball-roll.mjs <folder> [ride] [spot] [phone]
// (SwiftShader runs a couple of frames a second, so the ball's put by window.drive.ballRoll.place
// rather than steered to.)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const RIDE = process.argv[ 3 ] || 'go-kart';
const SPOT = process.argv[ 4 ] || 'Cerealia Facula';
// 'phone': an upright phone's screen, by touch.
const PHONE = process.argv[ 5 ] === 'phone';
mkdirSync( OUT, { recursive: true } );
const PORT = 5595, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const state = page => page.evaluate( () => ( { ...window.drive.ballRoll.state, heading: window.drive.driver.heading, speed: window.drive.driver.speed, score: window.drive.driver.score } ) );
// { ahead, side, up } m from the car along its heading, going `speed` m/s ahead and `rise` up.
const put = ( page, { ahead = 0, side = 0, up = 0, speed = 0, rise = 0, across = 0 } ) => page.evaluate( ( [ ahead, side, up, speed, rise, across ] ) => {
	const h = window.drive.driver.heading * Math.PI / 180;
	const [ fx, fy ] = [ Math.sin( h ), Math.cos( h ) ];
	const [ rx, ry ] = [ fy, - fx ];
	window.drive.ballRoll.place( { x: fx * ahead + rx * side, y: fy * ahead + ry * side, z: up, vx: fx * speed + rx * across, vy: fy * speed + ry * across, vz: rise } );
}, [ ahead, side, up, speed, rise, across ] );
try {
	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } );
	await context.addInitScript( ride => {
		localStorage.setItem( 'world-drive.vehicle', ride );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.tricks', 'on' );
	}, RIDE );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await pickWorld( page, 'ceres' );
	await page.waitForFunction( () => window.drive.world === 'ceres', null, { timeout: 90000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '#globe-ui .spots button', { hasText: SPOT } ).first().click();
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
	await page.waitForFunction( () => window.drive.ballRoll.state.model, null, { timeout: 120000 } );
	await page.waitForTimeout( 6000 );
	console.log( 'dropped', JSON.stringify( await state( page ) ) );
	await page.screenshot( { path: join( OUT, '1-ball-ahead.png' ) } );
	// Closer, to one side, to see the model.
	await put( page, { ahead: 11, side: 3 } );
	await page.waitForTimeout( 4000 );
	await page.screenshot( { path: join( OUT, '2-close.png' ) } );
	// Drive into it.
	await put( page, { ahead: 9 } );
	await page.waitForTimeout( 2000 );
	await page.keyboard.down( 'w' );
	for ( let i = 0; i < 40; i ++ ) {
		await page.waitForTimeout( 400 );
		const s = await state( page );
		if ( s.touches > 0 ) { console.log( 'hit', JSON.stringify( s ) ); break; }
	}
	await page.waitForTimeout( 600 );
	await page.screenshot( { path: join( OUT, '3-hit.png' ) } );
	await page.keyboard.up( 'w' );
	// The car stopped, and the ball flying off ahead after a big kick, then rolling on.
	await page.evaluate( () => { window.drive.driver.speed = 0; } );
	await page.waitForTimeout( 2000 );
	await page.evaluate( () => { window.drive.driver.speed = 0; } );
	await put( page, { ahead: 12, up: 1, speed: 10, rise: 4, across: 1.5 } );
	await page.waitForTimeout( 2000 );
	await page.screenshot( { path: join( OUT, '4-flying.png' ) } );
	await page.waitForTimeout( 5000 );
	await page.screenshot( { path: join( OUT, '5-rolling-away.png' ) } );
	console.log( 'end', JSON.stringify( await state( page ) ) );
} finally {
	await browser.close();
	vite.stop();
}
