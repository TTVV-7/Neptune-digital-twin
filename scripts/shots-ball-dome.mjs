// Playtest of the giant ball's dome, forward hits and ball cam (ball-roll.js) for the PR:
// node scripts/shots-ball-dome.mjs <folder> [ride] [phone]
// Drops in on Ceres, checks the dome is round the ball and the car, the car's gravity under it and
// the ball cam, then drives into the ball at several speeds and angles (the speed held by setting
// driver.speed every frame: SwiftShader runs a few frames a second) and logs which way each hit
// sent it, with screenshots.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
import { BALL, DOME, GOAL, GOAL_LINE } from '../src/drive-app/ball-rules.js';
// Half its width (to the doors, either side) and half its length (ahead and behind).
const [ SIDE, END ] = [ DOME.width / 2, DOME.length / 2 ];
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const RIDE = process.argv[ 3 ] || 'go-kart';
const PHONE = process.argv[ 4 ] === 'phone';
// SPOT=<a Ceres spot's name> for another drop-in; QUICK=1 for the drop-in's pictures only.
const SPOT = process.env.SPOT || 'Cerealia Facula';
const QUICK = !! process.env.QUICK;
// GOALS=1: the drop-in, then only the goals (a driven goal, a kick into the other, the car in a
// goal's box) and a close look at the ball.
const GOALS = !! process.env.GOALS;
mkdirSync( OUT, { recursive: true } );
const PORT = process.env.PORT ? + process.env.PORT : PHONE ? 5598 : 5596, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const log = [];
const say = ( ...words ) => {
	const line = words.map( w => typeof w === 'string' ? w : JSON.stringify( w ) ).join( ' ' );
	console.log( line );
	log.push( line );
};
const state = page => page.evaluate( () => ( { ...window.drive.ballRoll.state, heading: window.drive.driver.heading, speed: window.drive.driver.speed, gravity: window.drive.driver.gravity } ) );
// The ball put { ahead, side, up } m from the car along its heading, going `speed` m/s ahead.
const put = ( page, { ahead = 0, side = 0, up = 0, speed = 0, rise = 0, across = 0 } ) => page.evaluate( ( [ ahead, side, up, speed, rise, across ] ) => {
	const h = window.drive.driver.heading * Math.PI / 180;
	const [ fx, fy ] = [ Math.sin( h ), Math.cos( h ) ];
	const [ rx, ry ] = [ fy, - fx ];
	window.drive.ballRoll.place( { x: fx * ahead + rx * side, y: fy * ahead + ry * side, z: up, vx: fx * speed + rx * across, vy: fy * speed + ry * across, vz: rise } );
}, [ ahead, side, up, speed, rise, across ] );
// Drives into the ball at `speed` m/s (held) until it's touched; the ball's velocity just after,
// as { ahead, right, up } m/s along the car, its angle up and off the car's way.
const driveInto = ( page, speed ) => page.evaluate( speed => new Promise( done => {
	const { ballRoll, driver } = window.drive;
	const before = ballRoll.state.touches;
	const start = performance.now();
	const frame = () => {
		const s = ballRoll.state;
		if ( s.touches > before ) {
			const h = driver.heading * Math.PI / 180;
			const [ fx, fy ] = [ Math.sin( h ), Math.cos( h ) ];
			const b = s.ball;
			const ahead = b.vx * fx + b.vy * fy;
			const right = b.vx * fy - b.vy * fx;
			done( { ahead: + ahead.toFixed( 1 ), right: + right.toFixed( 1 ), up: + b.vz.toFixed( 1 ), upAngle: Math.round( Math.atan2( b.vz, Math.hypot( b.vx, b.vy ) ) * 180 / Math.PI ), offWay: Math.round( Math.atan2( right, ahead ) * 180 / Math.PI ), carSpeed: + driver.speed.toFixed( 1 ) } );
			return;
		}
		if ( performance.now() - start > 60000 ) return done( null );
		driver.speed = speed;
		requestAnimationFrame( frame );
	};
	frame();
} ), speed );
// Waits for the ball's highest point over the ground for `ms`.
const watchTop = ( page, ms ) => page.evaluate( ms => new Promise( done => {
	const { ballRoll } = window.drive;
	let top = 0;
	const start = performance.now();
	const frame = () => {
		const s = ballRoll.state;
		top = Math.max( top, s.ball.z - 2.6 - ( s.dome?.z ?? 0 ) );
		if ( performance.now() - start > ms ) return done( + top.toFixed( 1 ) );
		requestAnimationFrame( frame );
	};
	frame();
} ), ms );
const stop = page => page.evaluate( () => { window.drive.driver.speed = 0; } );
// The car put `back` m short of the dome's middle (or `out` m from it, toward `toward`° from the
// way it faced on dropping in), facing `heading`.
const carTo = ( page, heading, { back = 20, out = null, toward = 0 } = {} ) => page.evaluate( ( [ heading, back, out, toward, start ] ) => {
	const { ballRoll, driver } = window.drive;
	const { dome, car } = ballRoll.state;
	const h = heading * Math.PI / 180;
	const t = ( start + toward ) * Math.PI / 180;
	const [ x, y ] = out == null ? [ dome.x - Math.sin( h ) * back, dome.y - Math.cos( h ) * back ] : [ dome.x + Math.sin( t ) * out, dome.y + Math.cos( t ) * out ];
	driver.speed = 0;
	return driver.moveBy( x - car.x, y - car.y, heading );
}, [ heading, back, out, toward, startHeading ] );
// How far the car is from the dome's middle (m), and whether it's under it.
const carPlace = page => page.evaluate( () => {
	const { dome, car, carIn } = window.drive.ballRoll.state;
	// (Its bearing from the dome's middle, from the way the car faced on dropping in: the doors are at ±90°.)
	const bearing = Math.round( ( ( Math.atan2( car.x - dome.x, car.y - dome.y ) * 180 / Math.PI - window.dropHeading ) % 360 + 540 ) % 360 - 180 );
	return { fromMiddle: + Math.hypot( car.x - dome.x, car.y - dome.y ).toFixed( 1 ), bearing, carIn, gravity: + window.drive.driver.gravity.toFixed( 3 ) };
} );
// Holds `speed` m/s for `ms`, or until the car's `until` m from the dome's middle.
const hold = ( page, speed, ms, until = Infinity ) => page.evaluate( ( [ speed, ms, until ] ) => new Promise( done => {
	const start = performance.now();
	const frame = () => {
		const { dome, car } = window.drive.ballRoll.state;
		if ( performance.now() - start > ms || Math.hypot( car.x - dome.x, car.y - dome.y ) > until ) return done();
		window.drive.driver.speed = speed;
		requestAnimationFrame( frame );
	};
	frame();
} ), [ speed, ms ] );
let startHeading = 0;
try {
	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } );
	await context.addInitScript( ride => {
		localStorage.setItem( 'world-drive.vehicle', ride );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.tricks', 'on' );
	}, RIDE );
	const page = await context.newPage();
	page.on( 'pageerror', e => say( 'pageerror', e.message ) );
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
	const first = await state( page );
	say( 'dropped in:', { dome: first.dome, domeShown: first.domeShown, carIn: first.carIn, cam: first.cam, camNow: first.camNow, gravity: first.gravity, ceres: 0.284 / 9.81 } );
	await page.screenshot( { path: join( OUT, '1-dome-ball-cam.png' ) } );
	if ( QUICK ) {
		// The dome from outside, looking back at it, the ball cam off.
		startHeading = first.heading;
		await page.keyboard.press( 'y' );
		await carTo( page, startHeading, { out: END + 60, toward: 180 } );
		await page.waitForTimeout( 5000 );
		await page.screenshot( { path: join( OUT, '1b-dome-from-outside.png' ) } );
		await carTo( page, ( startHeading + 270 ) % 360, { out: SIDE + 25, toward: 90 } );
		await page.waitForTimeout( 5000 );
		await page.screenshot( { path: join( OUT, '1c-door-from-outside.png' ) } );
		await page.keyboard.press( 'y' );
		writeFileSync( join( OUT, 'playtest.txt' ), log.join( '\n' ) + '\n' );
		await browser.close();
		vite.stop();
		process.exit( 0 );
	}
	startHeading = first.heading;
	await page.evaluate( h => { window.dropHeading = h; }, startHeading );
	if ( GOALS ) {

		const scoredNow = async ( name, ms = 150000 ) => {
			const t0 = Date.now();
			const got = await page.waitForFunction( () => window.drive.ballRoll.state.scored, null, { timeout: ms } ).then( () => true, () => false );
			const s = await state( page );
			say( `${ name }:`, { scored: s.scored, goals: s.goals, seconds: ( ( Date.now() - t0 ) / 1000 ).toFixed( 1 ), got } );
			return got;
		};
		// The new ball, close.
		await carTo( page, startHeading, { back: 9 } );
		await page.waitForTimeout( 2500 );
		await page.screenshot( { path: join( OUT, '0-ball-close.png' ) } );
		// A driven goal: the car 45 m short of the goal ahead, the ball 12 m in front of it.
		await carTo( page, startHeading, { out: GOAL_LINE - 45, toward: 0 } );
		await page.waitForTimeout( 1500 );
		await put( page, { ahead: 12 } );
		await page.waitForTimeout( 300 );
		say( 'driven at the goal ahead:', await driveInto( page, 22 ) );
		await stop( page );
		if ( await scoredNow( 'driven goal' ) ) {
			await page.waitForTimeout( 350 );
			await page.screenshot( { path: join( OUT, '9-goal-burst.png' ) } );
			await page.waitForTimeout( 900 );
			await page.screenshot( { path: join( OUT, '9b-goal-banner.png' ) } );
			await page.waitForFunction( () => ! window.drive.ballRoll.state.scored, null, { timeout: 150000 } );
			const s = await state( page );
			say( 'kickoff:', { ballFromMiddle: + Math.hypot( s.ball.x - s.dome.x, s.ball.y - s.dome.y ).toFixed( 1 ), up: + ( s.ball.z - s.dome.z ).toFixed( 1 ) } );
		}
		// The other goal (behind), from inside the arena, the ball cam off.
		await page.keyboard.press( 'y' );
		await carTo( page, ( startHeading + 180 ) % 360, { out: GOAL_LINE - 35, toward: 180 } );
		await page.waitForTimeout( 3000 );
		await page.screenshot( { path: join( OUT, '10-goal-behind.png' ) } );
		await put( page, { ahead: 8, speed: 35, rise: 2 } );
		await scoredNow( 'kicked at the goal behind' );
		await page.waitForTimeout( 500 );
		await page.screenshot( { path: join( OUT, '10b-goal-behind-burst.png' ) } );
		await page.keyboard.press( 'y' );
		await page.waitForFunction( () => ! window.drive.ballRoll.state.scored, null, { timeout: 150000 } );
		// The car driven into the goal ahead and on: its back net stops it.
		await carTo( page, startHeading, { out: GOAL_LINE - 20, toward: 0 } );
		await page.waitForTimeout( 1000 );
		let deepest = 0;
		for ( let i = 0; i < 24; i ++ ) {
			await hold( page, 15, 400 );
			deepest = Math.max( deepest, ( await carPlace( page ) ).fromMiddle );
		}
		say( 'drove into the goal for 10 s:', { deepest, backNetAt: + ( GOAL_LINE + GOAL.deep ).toFixed( 1 ), carIn: ( await carPlace( page ) ).carIn } );
		await page.screenshot( { path: join( OUT, '11-car-in-goal.png' ) } );
		await stop( page );
		writeFileSync( join( OUT, 'playtest.txt' ), log.join( '\n' ) + '\n' );
		await browser.close();
		vite.stop();
		process.exit( 0 );

	}
	// Hits: square on at three speeds, off the nose's corners, and going other ways across the dome.
	const hits = [
		[ 'square, 8 m/s (29 km/h)', 0, 8, 0 ], [ 'square, 20 m/s (72 km/h)', 0, 20, 0 ], [ 'square, 28 m/s (100 km/h)', 0, 28, 0 ],
		[ 'right corner, 18 m/s', 1.2, 18, 0 ], [ 'left corner, 18 m/s', - 1.2, 18, 0 ],
		[ 'square, 20 m/s, car turned 120°', 0, 20, 120 ], [ 'square, 20 m/s, car turned 240°', 0, 20, 240 ], [ 'right corner, 12 m/s, car turned 200°', 1.5, 12, 200 ],
	];
	for ( const [ name, side, speed, turned ] of hits ) {
		await carTo( page, ( startHeading + turned ) % 360 );
		await page.waitForTimeout( 1200 );
		await put( page, { ahead: 10, side } );
		await page.waitForTimeout( 400 );
		const hit = await driveInto( page, speed );
		const top = await watchTop( page, 3000 );
		say( `hit ${ name }:`, hit, 'top over the floor (m):', top );
		if ( speed === 20 && side === 0 && ! turned ) await page.screenshot( { path: join( OUT, '2-forward-hit.png' ) } );
		if ( side > 0 && ! turned ) await page.screenshot( { path: join( OUT, '3-corner-hit.png' ) } );
		await stop( page );
	}
	// Kicked hard at the glass: it comes back.
	await carTo( page, startHeading );
	await page.waitForTimeout( 1000 );
	await put( page, { ahead: 10, speed: 45, rise: 6 } );
	let far = 0;
	for ( let i = 0; i < 20; i ++ ) {
		await page.waitForTimeout( 300 );
		const s = await state( page );
		far = Math.max( far, Math.hypot( s.ball.x - s.dome.x, s.ball.y - s.dome.y ) );
	}
	say( 'kicked at the glass:', { farthestFromMiddle: + far.toFixed( 1 ), insideLimit: END - BALL.radius } );
	await page.screenshot( { path: join( OUT, '4-off-the-glass.png' ) } );
	// A ball high overhead: the ball cam looks up only so far.
	await carTo( page, startHeading );
	await page.waitForTimeout( 1000 );
	await put( page, { ahead: 6, up: 20 } );
	await page.waitForTimeout( 1200 );
	await page.screenshot( { path: join( OUT, '4b-ball-overhead.png' ) } );
	// The ball cam off, for comparison.
	await page.keyboard.press( 'y' );
	await page.waitForTimeout( 2500 );
	say( 'Y pressed:', { cam: ( await state( page ) ).cam } );
	await page.screenshot( { path: join( OUT, '5-ball-cam-off.png' ) } );
	await page.keyboard.press( 'y' );
	// Into the glass away from the doors, holding the gas (W) for a while: the car's stopped by it.
	await carTo( page, startHeading, { back: - 40 } );
	await page.waitForTimeout( 800 );
	await page.keyboard.down( 'w' );
	let farthest = 0;
	let out = null;
	for ( let i = 0; i < 60; i ++ ) {
		await page.waitForTimeout( 500 );
		const at = await carPlace( page );
		if ( at.fromMiddle > farthest ) farthest = at.fromMiddle;
		if ( at.fromMiddle > END && ! out ) out = at;
	}
	await page.keyboard.up( 'w' );
	say( 'held W into the glass (no door) for 30 s:', { farthestFromMiddle: farthest, glassAt: END, firstSeenOutside: out } );
	await page.screenshot( { path: join( OUT, '6-at-the-glass.png' ) } );
	// Out by a door (90° right of the way the car faced on dropping in): out from under the dome, Ceres's gravity again.
	await carTo( page, ( startHeading + 90 ) % 360, { out: SIDE - 25, toward: 90 } );
	await page.waitForTimeout( 1000 );
	say( 'at the door, inside:', await carPlace( page ) );
	await page.screenshot( { path: join( OUT, '7-door.png' ) } );
	await page.keyboard.down( 'w' );
	for ( let i = 0; i < 120 && ( await carPlace( page ) ).fromMiddle < SIDE + 15; i ++ ) await page.waitForTimeout( 500 );
	await page.keyboard.up( 'w' );
	say( 'driven out the door (W):', await carPlace( page ) );
	await page.screenshot( { path: join( OUT, '8-outside.png' ) } );
	await stop( page );
	writeFileSync( join( OUT, 'playtest.txt' ), log.join( '\n' ) + '\n' );
} finally {
	await browser.close();
	vite.stop();
}
