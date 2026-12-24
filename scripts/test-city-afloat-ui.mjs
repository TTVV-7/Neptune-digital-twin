// npm run test:city-afloat-ui: City Drive's boat in a real browser, on the real keys: Space's hop off
// the water, a plane and a dock (the rules alone are test:city-afloat).
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves
// pictures.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5197;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

let vite, browser, page, spots;
const errors = [];

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = spawn( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], {
		cwd: ROOT, stdio: [ 'ignore', 'pipe', 'pipe' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) },
	} );
	await new Promise( ( resolve, reject ) => {

		const timer = setTimeout( () => reject( new Error( 'The dev server didn\'t start' ) ), 60000 );
		vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && ( clearTimeout( timer ), resolve() ) );

	} );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	// (Small unless it's for pictures: software rendering takes a second or more over each frame of sea.)
	page = await browser.newPage( { viewport: SHOTS ? { width: 960, height: 540 } : { width: 320, height: 200 } } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( BASE ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	await page.goto( `${ BASE }/city/?trees=0&loan=0` );
	await page.waitForFunction( () => ! document.getElementById( 'menu' ).hidden, null, { timeout: 400000 } );
	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.city.harbour?.boat(), null, { timeout: 120000 } );
	// Open water with nothing over it, a pier's deck, and a street.
	spots = await page.evaluate( () => {

		const { city, groundAt } = window.cityDrive, out = { street: city.data.starts[ 0 ].at };
		const open = ( e, n ) => city.heightAt( e, n ) < 1 && groundAt( e, n )?.what === 'water';
		for ( let e = - 1900; e < 1900 && ! ( out.water && out.dock ); e += 31 ) for ( let n = - 1900; n < 1900; n += 31 ) {

			if ( city.heightAt( e, n ) >= 1 ) continue;
			const { y, what } = groundAt( e, n ) ?? {};
			if ( ! out.dock && what !== 'land' && y > 0.65 && y < 2 ) out.dock = [ e, n, y, what ];
			if ( ! out.water && open( e, n ) && [ 60, 150 ].every( d => [ [ d, 0 ], [ - d, 0 ], [ 0, d ], [ 0, - d ] ].every( ( [ a, b ] ) => open( e + a, n + b ) ) ) ) out.water = [ e, n ];
			if ( out.water && out.dock ) break;

		}

		return out;

	} );

}, { timeout: 600000 } );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

const shot = async name => SHOTS && page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );
// What's seen: the ride's own model or the boat, and the wake behind it.
const look = () => page.evaluate( () => {

	const { driver } = window.cityDrive, [ ride, ...rest ] = driver.entry.pivot.children;
	const boat = rest.find( o => o.isMesh && o.children.length && o.visible );
	return { boat: !! boat && ! ride.visible, ride: ride.visible, wake: !! boat?.children.some( o => o.visible && o.material?.transparent ), grounded: driver.grounded, y: driver.y, plane: driver.aircraft.phase };

} );
const put = ( at, up = 0.05, speed = 0 ) => page.evaluate( ( { at, up, speed } ) => {

	const { driver, groundAt } = window.cityDrive;
	Object.assign( driver, { east: at[ 0 ], north: at[ 1 ], y: groundAt( ...at ).y + up, vy: 0, air: null, speed, grounded: up < 1 } );

}, { at, up, speed } );
// Every frame till `seconds` of the game's own time have gone by, or it's down: whether the boat showed.
const watch = ( until = 'down' ) => page.evaluate( until => new Promise( done => {

	const { driver } = window.cityDrive, ride = driver.entry.pivot.children[ 0 ], start = driver.clock;
	const seen = { air: 0, car: 0, high: 0 };
	const step = () => {

		if ( ! driver.grounded ) seen.air = driver.clock - start, seen.high = Math.max( seen.high, driver.y ), seen.car += ride.visible ? 1 : 0;
		if ( until === 'down' ? driver.grounded && seen.air > 0 || driver.clock - start > 20 : driver.clock - start > until ) return done( seen );
		requestAnimationFrame( step );

	};
	step();

} ), until );
const isBoat = want => page.waitForFunction( want => window.cityDrive.driver.entry.pivot.children[ 0 ].visible !== want, want, { timeout: 60000 } );

test( 'Space on the water hops, a boat all the way up and down', async () => {

	assert.ok( spots.water && spots.dock, JSON.stringify( spots ) );
	await put( spots.water, 0.05, 15 );
	await isBoat( true );
	await shot( 'boat' );
	const watching = watch();
	await page.keyboard.press( 'Space' );
	await page.waitForFunction( () => ! window.cityDrive.driver.grounded && window.cityDrive.driver.airTime + ( window.cityDrive.driver.air ? 1 : 0 ) > 0.1, null, { timeout: 30000 } );
	await shot( 'hop' );
	const seen = await watching;
	console.log( 'hop', JSON.stringify( seen ) );
	assert.ok( seen.air > 0.3, `it was in the air (${ JSON.stringify( seen ) })` );
	assert.equal( seen.car, 0, 'never the car in the air' );
	assert.ok( ( await look() ).boat );

} );

test( 'a drift on the water stays a boat', async () => {

	await put( spots.water, 0.05, 20 );
	await isBoat( true );
	await page.keyboard.down( 'KeyD' );
	await page.keyboard.down( 'Space' );
	const seen = await watch( 1.5 );
	await page.keyboard.up( 'Space' );
	await page.keyboard.up( 'KeyD' );
	console.log( 'drift', JSON.stringify( seen ) );
	assert.equal( seen.car, 0 );

} );

test( 'as a plane off the water it\'s still a boat, and the ride again once it\'s down on a dock or a street', async () => {

	for ( const land of [ 'dock', 'street' ] ) {

		await put( spots.water, 0.05, 25 );
		await isBoat( true );
		await page.keyboard.press( 'KeyT' );
		await page.waitForFunction( () => window.cityDrive.driver.aircraft.phase === 'flying', null, { timeout: 60000 } );
		const up = await look();
		await shot( `plane-${ land }` );
		assert.ok( up.boat && ! up.wake, JSON.stringify( up ) );
		await page.evaluate( () => window.cityDrive.driver.aircraft.reset() );
		await put( spots[ land ], 6 );
		const seen = await watch();
		console.log( land, JSON.stringify( seen ) );
		assert.equal( seen.car, 0, 'a boat till it\'s down' );
		await isBoat( false );
		await shot( `down-${ land }` );

	}

} );

test( 'falling into the water it\'s the ride till it\'s in', async () => {

	await put( spots.street );
	await isBoat( false );
	await put( spots.water, 15 );
	const fell = await watch();
	console.log( 'fall', JSON.stringify( fell ) );
	assert.ok( fell.car > 0 );
	await isBoat( true );

} );

test( 'no page errors', () => assert.deepEqual( errors, [] ) );
