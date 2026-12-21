// npm run test:city-drive-ui: City Drive (/city/, src/drive-app/city/) in a real browser against
// World Drive's dev server, with every request that isn't to it blocked. The city loads and builds
// with its menu, starts and the free rides; a ride is put down on a street and drives along it; the
// bridges are decks over the water that the ground under them is found on; and the OpenStreetMap
// credit shows.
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
const PORT = Number( process.env.TEST_VITE_PORT ) || 5192;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

let vite;
let browser;
let page;
const errors = [];

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	// Vite itself (not through npx, whose own child would outlive it and keep the test running).
	vite = spawn( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], {
		cwd: ROOT, stdio: [ 'ignore', 'pipe', 'pipe' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) },
	} );
	await new Promise( ( resolve, reject ) => {

		const timer = setTimeout( () => reject( new Error( 'The dev server didn\'t start' ) ), 60000 );
		vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && ( clearTimeout( timer ), resolve() ) );

	} );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	page = await browser.newPage( { viewport: { width: 1280, height: 760 } } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && errors.push( m.text() ) );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( BASE ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

test( 'the city loads with its menu, starts, free rides and credit', async () => {

	// Without the parks' trees: software rendering (no GPU here) is slow enough without them.
	await page.goto( `${ BASE }/city/?trees=0` );
	await page.waitForFunction( () => ! document.getElementById( 'menu' ).hidden, null, { timeout: 120000 } );
	const menu = await page.evaluate( () => ( {
		cities: [ ...document.querySelectorAll( '#city option' ) ].map( o => o.value ),
		starts: [ ...document.querySelectorAll( '#start option' ) ].map( o => o.textContent ),
		rides: [ ...document.querySelectorAll( '#ride option' ) ].map( o => o.value ),
		credit: document.getElementById( 'credit' ).textContent,
		url: location.search,
	} ) );
	assert.deepEqual( menu.cities, [ 'vancouver' ] );
	assert.ok( menu.starts.includes( 'Robson Street' ) && menu.starts.includes( 'Stanley Park' ), menu.starts.join() );
	assert.ok( menu.rides.includes( 'go-kart' ) && menu.rides.includes( 'pickup-truck' ), `the free rides, from the site's root: ${ menu.rides }` );
	assert.match( menu.credit, /OpenStreetMap contributors/ );
	assert.equal( menu.url, '?trees=0&city=vancouver' );
	await shot( 'city-menu' );

} );

test( 'a ride is put down on a street and drives along it', async () => {

	await page.selectOption( '#start', '0' );
	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 60000 } );
	const where = () => page.evaluate( () => {

		const { driver, groundAt } = window.cityDrive;
		return { east: driver.east, north: driver.north, y: driver.y, ground: groundAt( driver.east, driver.north )?.y ?? null, terrain: window.cityDrive.city.heightAt( driver.east, driver.north ) };

	} );
	const start = await where();
	assert.ok( Math.abs( start.y - start.ground ) < 0.5, `on the street, not under or over it (${ start.y.toFixed( 2 ) } m, the street at ${ start.ground?.toFixed( 2 ) } m)` );
	// Robson Street is on the downtown ridge, well above the sea: the ground's heights are in.
	assert.ok( start.terrain > 15, `the ground has its real height there (${ start.terrain.toFixed( 1 ) } m above sea level)` );
	// Held down till it's gone 20 m (software rendering can be slow, so by distance, not time: the
	// Blender-kit buildings draw at under a frame a second in SwiftShader, and each frame steps the
	// ride at most 0.1 s, so allow it three minutes).
	await page.keyboard.down( 'KeyW' );
	const went = await page.waitForFunction( ( { east, north } ) => Math.hypot( window.cityDrive.driver.east - east, window.cityDrive.driver.north - north ) > 20, start, { timeout: 180000 } ).then( () => true, () => false );
	await shot( 'city-driving' );
	await page.keyboard.up( 'KeyW' );
	const end = await where();
	const moved = Math.hypot( end.east - start.east, end.north - start.north );
	assert.ok( went, `it drove (${ moved.toFixed( 1 ) } m)` );
	assert.ok( Math.abs( end.y - end.ground ) < 1, `still on the ground, not fallen through (${ end.y.toFixed( 2 ) } m, the ground at ${ end.ground?.toFixed( 2 ) } m)` );

	// Esc: the menu again, with Resume.
	await page.keyboard.press( 'Escape' );
	await page.waitForFunction( () => ! document.getElementById( 'menu' ).hidden );
	assert.equal( await page.evaluate( () => document.getElementById( 'resume' ).hidden ), false );

} );

test( 'bridges are decks high over the water, found as the ground', async () => {

	const decks = await page.evaluate( () => {

		const { city, groundAt } = window.cityDrive;
		// The highest point of each of a few bridges, and what's found straight down there.
		// (Streets' bridges: a stub of a footbridge past the map's edge was the highest, over no ground.)
		const bridges = city.data.roads.filter( r => r[ 3 ] && r[ 2 ] !== 'path' ).sort( ( a, b ) => Math.max( ...b[ 3 ] ) - Math.max( ...a[ 3 ] ) ).slice( 0, 4 );
		return bridges.map( ( [ line, , , heights ] ) => {

			const i = heights.indexOf( Math.max( ...heights ) );
			const hit = groundAt( line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 );
			return { want: heights[ i ] / 10, got: hit?.y ?? null, what: hit?.what };

		} );

	} );
	assert.ok( decks.length >= 3 );
	for ( const { want, got } of decks ) {

		assert.ok( want > 10, `a bridge rises well over the water (${ want } m above sea level)` );
		assert.ok( got !== null && Math.abs( got - want ) < 1.5, `its deck is found at ${ got?.toFixed( 1 ) } m, wanted about ${ want } m` );

	}

} );

test( 'a car park under a building is driven down into from the street', async () => {

	// From 6 m out from the nearest way in with a hall under it, facing in, held down till it's on
	// the hall's floor: through the wall's opening, down the ramp under the ground.
	const park = await page.evaluate( () => {

		const { driver, city } = window.cityDrive;
		const spot = city.parking.parkades.spots[ 0 ];
		if ( ! spot ) return null;
		const sin = Math.sin( spot.heading ), cos = Math.cos( spot.heading );
		document.getElementById( 'resume' ).click();
		Object.assign( driver, { east: spot.out[ 0 ] + sin * 8, north: spot.out[ 1 ] + cos * 8, y: spot.ground + 0.3, heading: spot.heading * 180 / Math.PI, course: spot.heading * 180 / Math.PI, speed: 0 } );
		return { floor: spot.floor, ground: spot.ground, count: city.parking.count };

	} );
	assert.ok( park, 'there is a car park with a hall under a building' );
	assert.ok( park.count.parkades >= 3 && park.count.cars > 20, `halls with parked cars (${ JSON.stringify( park.count ) })` );
	await page.keyboard.down( 'KeyW' );
	const down = await page.waitForFunction( floor => window.cityDrive.driver.y < floor + 0.6, park.floor, { timeout: 240000 } ).then( () => true, () => false );
	await page.keyboard.up( 'KeyW' );
	await shot( 'city-parkade' );
	const end = await page.evaluate( () => {

		const { driver, groundAt } = window.cityDrive;
		return { y: driver.y, under: groundAt( driver.east, driver.north, driver.y + 1 ) };

	} );
	assert.ok( down, `it drove down to the hall's floor at ${ park.floor.toFixed( 1 ) } m (it's at ${ end.y.toFixed( 1 ) } m, the street at ${ park.ground.toFixed( 1 ) } m)` );
	assert.equal( end.under?.what, 'parkade' );
	await page.keyboard.press( 'Escape' );

} );

test( 'the World Drive globe\'s pin card has a City Drive button for that spot, and on a laptop it keeps off the panel', async () => {

	// (A page of its own: World Drive's dev server has no /api/config, whose 404 isn't City Drive's.)
	for ( const viewport of [ { width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 844, height: 390 } ] ) {

		const globe = await browser.newPage( { viewport } );
		await globe.route( '**/*', route => route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
		await globe.goto( `${ BASE }/?spot=monaco` );
		const card = globe.locator( '.pin-card' );
		await card.waitFor( { timeout: 90000 } );
		await globe.waitForFunction( () => window.drive && ! window.drive.globe.flight, null, { timeout: 60000 } );
		assert.match( await card.locator( '.city-here' ).getAttribute( 'href' ), /^\/city\/\?place=43\.7\d+,7\.4\d+&/ );
		const at = await card.boundingBox();
		const panel = await globe.locator( '#globe-ui .panel' ).boundingBox();
		assert.ok( at.x >= panel.x + panel.width && at.x + at.width <= viewport.width, `${ viewport.width }x${ viewport.height }: ${ JSON.stringify( { at, panel } ) }` );
		// Its buttons all within it, none pushed off.
		for ( const button of [ '.go', '.city-here', '.clear' ] ) {

			const b = await card.locator( button ).boundingBox();
			assert.ok( b.x >= at.x && b.x + b.width <= at.x + at.width + 1, `${ button }: ${ JSON.stringify( { b, at } ) }` );

		}

		await globe.close();

	}

} );

test( 'no page errors', () => {

	assert.deepEqual( errors, [] );

} );
