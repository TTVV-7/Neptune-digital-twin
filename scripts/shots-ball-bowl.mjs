// Screenshots of the Ball Bowl on Ceres (ball-bowl.js) for the PR: node scripts/shots-ball-bowl.mjs <folder>
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const RIDE = process.argv[ 3 ] || 'go-kart';
mkdirSync( OUT, { recursive: true } );
const PORT = 5594, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const state = page => page.evaluate( () => ( { ...window.drive.ballBowl.state, gravity: window.drive.driver.gravity, east: window.drive.driver.east, north: window.drive.driver.north, speed: window.drive.driver.speed, heading: window.drive.driver.heading, score: window.drive.driver.score } ) );
try {
	const context = await browser.newContext( { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } );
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
	await page.locator( '#globe-ui .spots button', { hasText: 'Ball Bowl' } ).click();
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.screenshot( { path: join( OUT, '0-globe-spot.png' ) } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
	await page.waitForTimeout( 5000 );
	console.log( 'dropped', JSON.stringify( await state( page ) ) );
	await page.screenshot( { path: join( OUT, '1-arrive.png' ) } );
	// Drive in over the berm a little way.
	await page.keyboard.down( 'w' );
	await page.waitForTimeout( 8000 );
	await page.screenshot( { path: join( OUT, '2-over-the-berm.png' ) } );
	await page.keyboard.up( 'w' );
	// Then put the car on the floor (the driver's fields: SwiftShader is too slow to steer by keys),
	// facing the ball, and it rolling at the car.
	const put = ( north, east, heading ) => page.evaluate( ( [ north, east, heading ] ) => {
		const d = window.drive.driver;
		const s = window.drive.ballBowl.state;
		d.north = north;
		d.east = east;
		d.y += 1.5 - ( s.car?.z ?? 0 );
		d.heading = heading;
		d.course = heading;
		d.speed = 0;
		d.vy = 0;
	}, [ north, east, heading ] );
	const s0 = await state( page );
	const north = s0.north + ( - 20 - s0.car.y );
	await put( north, 0, 0 );
	await page.waitForTimeout( 6000 );
	const s1 = await state( page );
	console.log( 'on the floor', JSON.stringify( s1.car ) );
	await page.evaluate( car => window.drive.ballBowl.place( { x: car.x, y: car.y + 16, z: 2.6, vx: 0, vy: - 1, vz: 0 } ), s1.car );
	await page.waitForTimeout( 3000 );
	await page.screenshot( { path: join( OUT, '3-ball-ahead.png' ) } );
	await page.keyboard.down( 'w' );
	for ( let i = 0; i < 30; i ++ ) {
		await page.waitForTimeout( 500 );
		const s = await state( page );
		if ( s.match.touches > 0 ) { console.log( 'hit', JSON.stringify( s ) ); break; }
	}
	await page.keyboard.up( 'w' );
	await page.waitForTimeout( 1500 );
	await page.screenshot( { path: join( OUT, '4-hit.png' ) } );
	// A goal: the car facing the east goal, the ball rolling in ahead of it.
	await put( s1.north - s1.car.y + 0, 18, 90 );
	await page.waitForTimeout( 4000 );
	const s2 = await state( page );
	await page.evaluate( car => window.drive.ballBowl.place( { x: car.x + 12, y: car.y, z: 2.6, vx: 9, vy: 0, vz: 0 } ), s2.car );
	for ( let i = 0; i < 40; i ++ ) {
		await page.waitForTimeout( 700 );
		const s = await state( page );
		if ( s.match.goals > 0 || s.ball.x > 44 ) { console.log( 'goal', JSON.stringify( s ) ); break; }
	}
	await page.screenshot( { path: join( OUT, '5-goal.png' ) } );
	console.log( 'end', JSON.stringify( await state( page ) ) );
} finally {
	await browser.close();
	vite.stop();
}
