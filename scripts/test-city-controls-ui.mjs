// npm run test:city-controls-ui: City Drive's steering, coasting, chase view and R (src/drive-feel.js,
// src/drive-app/city/road-help.js) in a real browser on the real streets, against World Drive's dev
// server. scripts/test-drive-feel.mjs has the sums; this is that the page uses them. As in
// test-city-main-game-ui.mjs, nothing's drawn while it's tested, so the drive runs at real speed;
// TEST_SCREENSHOTS=<folder> saves pictures (slow), TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5214;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

let vite, browser, desk;
const errors = [];

async function open( options ) {

	const context = await browser.newContext( options );
	const page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?${ process.env.TEST_QUERY ?? 'trees=0&grass=0&loan=0' }` );
	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
	// Not drawn, from here on (but for the pictures).
	await page.evaluate( () => {

		const { renderer } = window.cityDrive;
		const render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );

	} );
	return page;

}

const go = async page => {

	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.driver.grounded, null, { timeout: 60000 } );

};
const look = page => page.evaluate( () => ( { ...window.cityDrive.driver.look } ) );
const hidden = ( page, id ) => page.evaluate( name => document.getElementById( name ).hidden, id );

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => { window.drawing = true; } );
	// (Three whole frames, however long they take: a second or more each.)
	await page.evaluate( () => new Promise( done => { let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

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
	desk = await open( { viewport: { width: 1280, height: 760 } } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

// Put down on the city's first start, still.
const atStart = () => desk.evaluate( async () => {

	const { at, heading } = window.cityDrive.city.data.starts[ 0 ];
	await window.cityDrive.driveAt( at[ 0 ], at[ 1 ], heading );
	await new Promise( done => setTimeout( done, 500 ) );

} );

test( 'a tap at speed nudges it, and let go of the gas it slows by itself', async () => {

	await go( desk );
	const did = await desk.evaluate( async () => {

		const { driver } = window.cityDrive;
		const wait = s => new Promise( done => { const until = driver.clock + s; const look = () => driver.clock >= until ? done() : requestAnimationFrame( look ); look(); } );
		driver.help = false;
		driver.speed = 20;
		const from = driver.heading;
		driver.press( 'KeyD' );
		await wait( 0.1 );
		driver.release( 'KeyD' );
		await wait( 0.4 );
		const turned = driver.heading - from;
		const fast = driver.speed;
		await wait( 1 );
		driver.help = true;
		return { turned, fast, slow: driver.speed };

	} );
	console.log( '     ', JSON.stringify( did ) );
	assert.ok( did.turned > 0.3 && did.turned < 9, `${ did.turned }°` );
	assert.ok( did.fast - did.slow > 1.5, `${ did.fast } to ${ did.slow } m/s` );

} );

test( 'hands off, it straightens up along the real street', async () => {

	await atStart();
	const did = await desk.evaluate( async () => {

		const { driver } = window.cityDrive;
		const off = () => driver.streetWay( driver.east, driver.north, driver.heading );
		driver.heading = driver.course = driver.heading + off() + 9;
		const before = off();
		const until = driver.clock + 2;
		while ( driver.clock < until ) { driver.speed = Math.max( driver.speed, 9 ); await new Promise( requestAnimationFrame ); }
		return { before, after: off() };

	} );
	console.log( '     ', JSON.stringify( did ) );
	assert.ok( Math.abs( did.before ) > 8 && did.after !== null && Math.abs( did.after ) < 3, JSON.stringify( did ) );

} );

test( 'R from off the streets is on one, on the ground, facing along it', async () => {

	const spots = await desk.evaluate( async () => {

		const { driver, city } = window.cityDrive;
		const tried = [];
		const [ e0, n0 ] = city.data.starts[ 0 ].at;
		for ( let i = 0; i < 60 && tried.length < 12; i ++ ) {

			const a = i * 2.4, r = 30 + i * 14;
			const east = e0 + Math.cos( a ) * r, north = n0 + Math.sin( a ) * r;
			if ( city.roadsNear( east, north, 4 ) ) continue;
			Object.assign( driver, { east, north, y: city.heightAt( east, north ) + 0.5, speed: 0, heading: a * 57 % 360 } );
			driver.press( 'KeyR' );
			driver.release( 'KeyR' );
			const way = driver.streetWay( driver.east, driver.north, driver.heading );
			tried.push( { moved: Math.hypot( driver.east - east, driver.north - north ), street: city.roadsNear( driver.east, driver.north, 0.5 ), way, up: driver.y - city.heightAt( driver.east, driver.north ) } );
			await new Promise( requestAnimationFrame );

		}

		return tried;

	} );
	console.log( '     ', JSON.stringify( spots.map( s => [ Math.round( s.moved ), s.street, s.way && Math.round( s.way ), Number( s.up.toFixed( 1 ) ) ] ) ) );
	assert.ok( spots.length >= 8 );
	assert.ok( spots.every( s => s.street && s.way !== null && Math.abs( s.way ) < 3 && Math.abs( s.up ) < 3 ), JSON.stringify( spots ) );

} );

test( 'X looks behind while it\'s held', async () => {

	await atStart();
	const facing = () => desk.evaluate( () => {

		const { camera, driver } = window.cityDrive;
		const way = camera.position.clone();
		camera.getWorldDirection( way );
		const h = driver.heading * Math.PI / 180;
		return way.x * - Math.sin( h ) + way.z * Math.cos( h );

	} );
	assert.ok( await facing() > 0.7 );
	await shot( desk, 'chase' );
	await desk.keyboard.down( 'KeyX' );
	await desk.waitForTimeout( 300 );
	assert.ok( await facing() < - 0.7, `${ await facing() }` );
	await shot( desk, 'behind' );
	await desk.keyboard.up( 'KeyX' );
	await desk.waitForTimeout( 300 );
	assert.ok( await facing() > 0.7 );

} );

test( 'the view glides over bumps that jolt the car', async () => {

	const run = await desk.evaluate( async () => {

		const { driver, camera, city } = window.cityDrive;
		const { at, heading } = city.data.starts[ 0 ];
		await window.cityDrive.driveAt( at[ 0 ], at[ 1 ], heading );
		const seen = { car: 0, view: 0 };
		// Across the kerbs, on a slant, the jolt (m of second difference a frame) in the car and the view.
		let car = [], view = [];
		driver.help = false;
		driver.heading = driver.course = driver.view = heading + 35;
		const until = driver.clock + 3;
		while ( driver.clock < until && driver.active ) {

			driver.speed = 10;
			await new Promise( requestAnimationFrame );
			car = [ ...car.slice( - 2 ), driver.y ];
			view = [ ...view.slice( - 2 ), camera.position.y ];
			if ( car.length === 3 && driver.grounded ) for ( const [ name, y ] of [ [ 'car', car ], [ 'view', view ] ] ) seen[ name ] = Math.max( seen[ name ], Math.abs( y[ 2 ] - 2 * y[ 1 ] + y[ 0 ] ) );

		}

		driver.help = true;
		return seen;

	} );
	console.log( '     ', JSON.stringify( run ) );
	assert.ok( run.view < Math.max( 0.05, run.car * 0.6 ), JSON.stringify( run ) );

} );

test( 'the steering help\'s switch is on, and kept off once it\'s off', async () => {

	const kept = await desk.evaluate( () => {

		const toggle = document.querySelector( '[data-set="steer-help"]' );
		const was = toggle.checked;
		toggle.click();
		return { was, help: window.cityDrive.driver.help, stored: localStorage.getItem( 'world-drive.steer-help' ) };

	} );
	assert.deepEqual( kept, { was: true, help: false, stored: 'off' } );
	assert.deepEqual( errors, [] );

} );
