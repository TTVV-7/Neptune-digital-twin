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
	// (No Worker here: its /api/config isn't there, nor Wikipedia for the sights, nor Overture's tiles of
	// the names of areas (areas.js), and the page does without.)
	page.on( 'console', m => m.type() === 'error' && ! /\/api\/|wikipedia\.org|overturemaps-extras/.test( m.location().url ) && errors.push( m.text() ) );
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
	await page.goto( `${ BASE }/city/?trees=0&loan=0` );
	await page.waitForFunction( () => ! document.getElementById( 'menu' ).hidden, null, { timeout: 400000 } );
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
	assert.equal( menu.url, '?trees=0&loan=0&city=vancouver' );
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
	// (The pickup, for a new player. Glass three.js sees through draws the whole city twice a frame:
	// vehicles.js's plainGlass.)
	const ride = await page.evaluate( () => {

		const seeThrough = [];
		window.cityDrive.models.group.traverse( o => { for ( const m of [ o.material ?? [] ].flat() ) if ( m.transmission > 0 ) seeThrough.push( m.name ); } );
		return { id: document.getElementById( 'ride' ).value, seeThrough };

	} );
	assert.deepEqual( ride, { id: 'pickup-truck', seeThrough: [] } );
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

// After dark (daytime.js, lighting.js): the clock's chip changes the hour, and the lamps come on.
test( 'the time of day changes, and the city lights up at night', async () => {

	// (Whatever the ride was left doing by the tests before: driving, on Robson Street.)
	await page.selectOption( '#start', '0' );
	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 60000 } );
	const sky = () => page.evaluate( () => {

		const { daytime, city } = window.cityDrive;
		return { name: document.getElementById( 'time' ).textContent, night: daytime.state.night, lamps: city.lights.count.lamps, glow: !! city.lights.heads?.visible };

	} );
	assert.equal( ( await sky() ).night, 0, 'a day starts in the afternoon' );
	const names = [];
	for ( let i = 0; i < 5; i ++ ) {

		// (Pressed by the page itself: a mouse's click waits on frames, which software draws too slowly.)
		await page.evaluate( () => document.getElementById( 'time' ).click() );
		names.push( ( await sky() ).name );

	}

	assert.equal( new Set( names ).size, 5, `five to pick from: ${ names }` );
	await page.evaluate( () => window.cityDrive.daytime.hold( 22.5 ) );
	await page.waitForFunction( () => window.cityDrive.daytime.state.night > 0.95 && window.cityDrive.city.lights.heads.visible, null, { timeout: 60000 } );
	assert.ok( ( await sky() ).lamps > 1000, 'street lamps all over the city' );
	await shot( 'city-night' );
	await page.evaluate( () => window.cityDrive.daytime.hold( 14.9 ) );

} );

// Traffic's off until it's switched on in the menu, and off again it's gone at once.
test( 'the streets are empty of traffic until the menu\'s switch is on', async () => {

	const count = () => page.evaluate( () => window.cityDrive.city.traffic.cars.filter( car => car.on ).length );
	const clock = () => page.evaluate( () => window.cityDrive.city.traffic.clock );
	const flick = () => page.evaluate( () => document.getElementById( 'traffic' ).click() );
	const was = await clock();
	assert.equal( await page.evaluate( () => document.getElementById( 'traffic' ).checked ), false );
	assert.equal( await count(), 0 );
	await page.waitForFunction( was => window.cityDrive.city.traffic.clock > was, was, { timeout: 60000 } );
	assert.equal( await count(), 0, 'the lights go on without it' );
	await flick();
	await page.waitForFunction( () => window.cityDrive.city.traffic.cars.filter( car => car.on ).length > 5, null, { timeout: 60000 } );
	assert.equal( await page.evaluate( () => localStorage.getItem( 'city-traffic' ) ), 'on' );
	await shot( 'traffic-on' );
	await flick();
	await page.waitForFunction( () => window.cityDrive.city.traffic.cars.every( car => ! car.on ), null, { timeout: 60000 } );
	// (The cars' own meshes: a crash's bits have theirs in the group too.)
	assert.equal( await page.evaluate( () => window.cityDrive.city.traffic.group.children.some( mesh => mesh.geometry?.attributes.drive && mesh.visible ) ), false );

} );

// The police (chase.js), stepped by hand along Robson Street: software rendering is too slow to be
// chased in.
test( 'smashing enough brings the police; standing beside them, you\'re busted, and far off, they\'re lost', async () => {

	const run = await page.evaluate( async () => {

		const { chase, driver, groundAt, city } = window.cityDrive;
		const [ e0, n0 ] = city.data.starts[ 0 ].at, heading = city.data.starts[ 0 ].heading, rad = heading * Math.PI / 180;
		const facing = { e: Math.sin( rad ), n: Math.cos( rad ) };
		let along = - 150;
		const go = ( speed, seconds ) => {

			for ( let i = 0; i < seconds * 30; i ++ ) {

				along += speed / 30;
				Object.assign( driver, { east: e0 + facing.e * along, north: n0 + facing.n * along, heading, course: heading, speed, grounded: true } );
				driver.y = groundAt( driver.east, driver.north )?.y ?? driver.y;
				chase.update( 1 / 30, facing );

			}

		};

		// Nobody comes until they're switched on, in the menu.
		const out = { first: chase.on };
		chase.heat( 3000 );
		go( 10, 1 );
		out.unasked = chase.state.on;
		document.getElementById( 'police' ).click();
		along = - 150;
		chase.reset();
		go( 15, 8 );
		chase.heat( 300 );
		go( 1, 0.2 );
		out.little = chase.state.on;
		chase.heat( 400 );
		for ( let i = 0; i < 100 && ! chase.ready; i ++ ) await new Promise( resolve => setTimeout( resolve, 100 ) );
		// (The page has been drawing meanwhile, and the ride's where it was left.)
		go( 10, 1 );
		chase.heat( 400 );
		go( 10, 2 );
		out.chased = { on: chase.state.on, cars: chase.cars.length, shown: ! document.getElementById( 'wanted' ).hidden };
		driver.mult = 4;
		go( 0, 16 );
		out.busted = { busts: chase.state.busts, on: chase.state.on, mult: driver.mult };
		go( 0, 11 );
		chase.reset();
		along = - 150;
		go( 15, 8 );
		chase.heat( 700 );
		go( 15, 2 );
		const score = driver.score;
		out.again = chase.state.on;
		go( 60, 14 );
		out.lost = { escapes: chase.state.escapes, on: chase.state.on, paid: driver.score - score };
		// Switched off, nobody comes.
		chase.on = false;
		chase.heat( 3000 );
		go( 10, 1 );
		out.off = chase.state.on;
		chase.on = true;
		chase.reset();
		return out;

	} );
	assert.deepEqual( [ run.first, run.unasked ], [ false, false ], 'off to start with' );
	assert.equal( run.little, false, 'a bin or two is nobody\'s business' );
	assert.ok( run.chased.on && run.chased.cars >= 1 && run.chased.shown, JSON.stringify( run.chased ) );
	assert.deepEqual( run.busted, { busts: 1, on: false, mult: 1 } );
	assert.equal( run.again, true );
	assert.ok( run.lost.escapes === 1 && ! run.lost.on && run.lost.paid >= 500, JSON.stringify( run.lost ) );
	assert.equal( run.off, false );

} );

test( 'animals live round the drive: fish and orcas in the harbour, spotted and counted, their makers named', async () => {

	const run = await page.evaluate( async () => {

		const { driver, camera, city } = window.cityDrive, { wildlife } = window.cityDrive, out = {};
		if ( ! wildlife ) return { none: true };
		out.lives = wildlife.lives.sea.pods.map( one => one.id );
		localStorage.removeItem( 'city-wildlife' );
		const step = () => wildlife.update( 1 / 30, { camera, here: { east: - 1500, north: - 1000, y: 0, heading: 60, speed: 0 }, driver, afloat: true, tide: 0, height: 720 } );
		const shoal = wildlife.wild.put( 'herring', - 1500, - 1000 );
		out.shoal = shoal?.folk.length;
		for ( let t = 0; t < 200 && ! wildlife.herds.get( 'herring' ); t ++ ) { step(); await new Promise( done => setTimeout( done, 100 ) ); }
		for ( let t = 0; t < 30; t ++ ) step();
		out.drawn = wildlife.herds.get( 'herring' )?.mesh.count;
		out.wet = shoal.folk.every( fish => city.data.ground && fish.y < 3 );
		return out;

	} );
	assert.ok( ! run.none, 'no wildlife started' );
	assert.ok( run.lives.includes( 'orca' ), run.lives.join() );
	assert.ok( run.shoal > 10 && run.drawn >= run.shoal && run.wet, JSON.stringify( run ) );
	assert.match( await page.locator( '#credit' ).textContent(), /Animals: .*WildMesh/ );

} );

test( 'no page errors', () => {

	assert.deepEqual( errors, [] );

} );
