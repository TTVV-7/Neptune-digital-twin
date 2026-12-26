// npm run test:earth-stunts-ui: the stunt ramps and the police on the real 3D Earth (earth-stunts.js,
// city/chase.js by way of earth-tour.js) in a real browser on the Vite dev server, on the Earth's test
// pad laid at downtown Vancouver with a real tile (scripts/fixtures/open-vancouver). Checks: ramps up,
// one driven up and jumped, paid and kept; none in a challenge's run; the police off at first, a word
// about them, on, after you, silent while paused, lost, and gone in a run.
// TEST_SCREENSHOTS=<folder> saves pictures; TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const PORT = Number( process.env.TEST_VITE_PORT ?? 5618 );
const SHOTS = process.env.TEST_SCREENSHOTS;
const TILE = [ ...readFileSync( new URL( './fixtures/open-vancouver/14-2588-5606.pbf', import.meta.url ) ) ];

let browser, vite, page;
before( async () => {

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	const { chromium } = createRequire( import.meta.url )( 'playwright' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const phone = process.env.PHONE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 800, height: 480 } };
	page = await ( await browser.newContext( phone ) ).newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.addInitScript( tile => {

		localStorage.setItem( 'world-drive.vehicle', 'pickup' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.walk-hint', '1' );
		window.worldDriveDaylightTest = { at: Date.UTC( 2026, 5, 18, 20, 0 ) };
		window.worldDriveSkyTest = { satellites: [], aurora: null };
		window.worldDriveTrafficTest = { tile: ( { x, y } ) => x === 2588 && y === 5606 ? new Uint8Array( tile ) : null };

	}, TILE );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.route( /\/api\/(satellites|events|fires|launches|waves|planes|weather|ships|tides)/, route => route.fulfill( { status: 204 } ) );
	await page.goto( `http://127.0.0.1:${ PORT }/?at=49.2847,-123.1224&heading=128&name=Downtown%20Vancouver` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' && window.drive.panel.pinned && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => document.querySelector( '.pin-card .go' ).click() );
	await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.earthTour, null, { timeout: 120000 } );

} );
after( async () => {

	await browser?.close();
	vite?.stop();

} );

const shot = name => SHOTS ? page.screenshot( { path: join( SHOTS, `${ process.env.PHONE ? 'phone-' : '' }${ name }.png` ) } ) : null;
// A challenge's run stood in for (its phase only), on or off.
async function run( on ) {

	if ( ! await page.evaluate( () => !! window.drive.challenges ) ) {

		await page.evaluate( () => window.drive.openChallenges() );
		await page.waitForFunction( () => !! window.drive.challenges );
		await page.evaluate( () => document.querySelector( '#challenges' ).close() );
		await page.waitForTimeout( 300 );
		if ( await page.evaluate( () => window.drive.mode ) === 'paused' ) await page.locator( '#pause .resume' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' );

	}

	await page.evaluate( yes => {

		window.realRun ??= Object.getOwnPropertyDescriptor( window.drive.challenges, 'run' );
		Object.defineProperty( window.drive.challenges, 'run', yes ? { configurable: true, get: () => ( { phase: 'racing', challenge: { kind: 'race' } } ) } : window.realRun );

	}, on );

}

describe( 'stunt ramps and police on the 3D Earth', () => {

	test( 'ramps go up round about, never by the car, seated on the ground', async () => {

		await page.waitForFunction( () => window.drive.earthTour.stunts.spots.length >= 2, null, { timeout: 30000 } );
		const { car, spots } = await page.evaluate( () => ( { car: [ window.drive.driver.east, window.drive.driver.north ], spots: window.drive.earthTour.stunts.spots.map( s => [ s.e, s.n, s.low, s.ramp.position.y ] ) } ) );
		for ( const [ e, n, low, y ] of spots ) assert.ok( Math.hypot( e - car[ 0 ], n - car[ 1 ] ) >= 50 && low === y );

	} );

	test( 'driven up and jumped: found, paid, and kept', async () => {

		await page.evaluate( () => {

			const { driver, earthTour } = window.drive, spot = earthTour.stunts.spots[ 0 ], back = 24;
			window.spot = spot;
			Object.assign( driver, { east: spot.e - Math.sin( spot.heading ) * back, north: spot.n - Math.cos( spot.heading ) * back, y: spot.low + 0.2, heading: spot.heading * 180 / Math.PI, course: spot.heading * 180 / Math.PI, view: spot.heading * 180 / Math.PI, speed: 17 } );
			window.high = 0;
			const watch = () => { window.high = Math.max( window.high, driver.y - spot.low ); requestAnimationFrame( watch ); };
			watch();

		} );
		await page.keyboard.down( 'KeyW' );
		await page.waitForTimeout( 400 );
		await shot( 'ramp' );
		await page.waitForFunction( () => window.drive.earthTour.stunts.found === 1, null, { timeout: 20000 } );
		await page.keyboard.up( 'KeyW' );
		assert.ok( await page.evaluate( () => window.high ) > 1.8, 'up in the air off it' );
		assert.equal( await page.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.earth-stunts' ) ).length ), 1 );
		assert.ok( await page.evaluate( () => window.drive.driver.score ) >= 500 );
		assert.equal( await page.evaluate( () => window.spot.beam.material.color.getHex() ), 0x35d07f );

	} );

	test( 'none in a challenge\'s run, to see or to hit', async () => {

		await run( true );
		await page.waitForFunction( () => window.drive.earthTour.colliders === null && ! window.drive.scene.getObjectByName( 'earth-stunt-beams' ) );
		await run( false );
		await page.waitForFunction( () => window.drive.earthTour.colliders && window.drive.scene.getObjectByName( 'earth-stunt-beams' ) );

	} );

	test( 'no police till they\'re switched on; a word that there are', async () => {

		assert.equal( await page.locator( '#pause .police-toggle' ).isChecked(), false );
		await page.evaluate( () => { for ( let i = 0; i < 4; i ++ ) window.drive.earthTour.smashed(); } );
		assert.equal( await page.evaluate( () => window.drive.earthTour.chase ), null );
		await page.locator( '#toast button', { hasText: 'Switch them on' } ).click();
		assert.equal( await page.locator( '#pause .police-toggle' ).isChecked(), true );
		await page.waitForFunction( () => window.drive.earthTour.chase?.on, null, { timeout: 30000 } );

	} );

	test( 'smash enough and they come, on the ground, behind you', async () => {

		await page.evaluate( () => window.drive.earthTour.smashed() );
		await page.waitForFunction( () => ( window.drive.earthTour.smashed(), window.drive.earthTour.chase.ready ), null, { timeout: 30000 } );
		// (The jump may have ended off the pad, out on the sea: back to the middle of it.) A way driven behind it, as a drive there would have left.
		await page.evaluate( () => {

			const { driver, earthTour } = window.drive;
			Object.assign( driver, { east: 0, north: 0, y: 0.1, speed: 8 } );
			const a = driver.heading * Math.PI / 180, { trail } = earthTour.chase;
			trail.length = 0;
			for ( let d = 150; d > 0; d -= 3 ) trail.push( [ driver.east - Math.sin( a ) * d, driver.north - Math.cos( a ) * d, driver.y ] );
			for ( let i = 0; i < 4; i ++ ) earthTour.smashed();

		} );
		await page.keyboard.down( 'KeyW' );
		await page.locator( '#wanted' ).waitFor( { state: 'visible', timeout: 20000 } );
		assert.match( await page.locator( '#wanted b' ).textContent(), /^★/ );
		await page.waitForFunction( () => window.drive.earthTour.chase.cars.length > 0, null, { timeout: 30000 } );
		await page.waitForTimeout( 3000 );
		await shot( 'police' );
		const cars = await page.evaluate( () => window.drive.earthTour.chase.cars.map( c => ( { y: c.y - window.drive.ground.heightAt( - c.e, c.n, c.y + 2, 40 ), root: !! c.root.parent } ) ) );
		assert.ok( cars.every( c => c.root && Math.abs( c.y ) < 1 ), JSON.stringify( cars ) );
		await page.keyboard.up( 'KeyW' );

	} );

	test( 'out on the water they can\'t follow: lost, and paid for', async () => {

		// (The sea, off the edge of the pad; its way driven with it, as if driven out there.)
		// (The pad's own sea, from 280 m south of its middle, marked as the real one's surface is: sea.js.)
		assert.ok( await page.evaluate( () => {

			const { driver, earthTour: { chase } } = window.drive;
			for ( const ground of driver.getColliders() ) if ( ground.name === 'placeholder-ground' ) ground.children[ 1 ].userData.sea = true;
			chase.trail.length = 0;
			chase.trail.push( [ 0, - 700, - 2 ] );
			Object.assign( driver, { east: 0, north: - 700, y: - 2, speed: 5 } );
			return driver.water.look( 0, - 700, - 2 ).level;

		} ) !== null );
		await page.waitForFunction( () => window.drive.earthTour.chase.state.escapes === 1, null, { timeout: 40000 } );
		assert.equal( await page.locator( '#wanted' ).isHidden(), true );
		// After you again, for what's next.
		await page.evaluate( () => { const { driver, earthTour } = window.drive; Object.assign( driver, { east: 0, north: 0, y: 0.1, speed: 8 } ); earthTour.chase.state.quiet = 0; } );

	} );

	test( 'gone in a run, and none after it', async () => {

		await run( true );
		await page.waitForFunction( () => ! window.drive.earthTour.chase.state.on && ! window.drive.earthTour.chase.cars.length && document.querySelector( '#wanted' ).hidden );
		await run( false );
		await page.waitForTimeout( 500 );
		assert.equal( await page.evaluate( () => window.drive.earthTour.chase.state.on ), false );

	} );

	test( 'off the Earth\'s streets, neither', async () => {

		await page.evaluate( () => window.drive.toGlobe() );
		await page.waitForFunction( () => window.drive.earthTour.colliders === null && ! window.drive.earthTour.stunts.spots.length );
		assert.deepEqual( page.errors, [] );

	} );

} );
