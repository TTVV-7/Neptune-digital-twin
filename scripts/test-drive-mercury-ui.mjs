// npm run test:drive-mercury-ui: World Drive's Mercury (src/drive-app/body.js, worlds.js,
// mercury-places.js, docs/world-drive.md) in a real browser, on the Vite dev server with no Maps key.
// Mercury needs none, so it's the real Mercury here, as Mars is in test-drive-mars-ui.mjs: the globe
// turned to it (its two files fetched only then, no other world's credit, no glow round it from space
// since it has no air, the stars behind it), its spots, its own search (its basins, craters and
// cliffs, MESSENGER's impact site, the lowest place, coordinates on Mercury, nothing found) and its
// recent places kept apart; a drop-in at MESSENGER's impact site, on its ground, with its gravity,
// under a black sky with no haze and nothing hanging in it, no water, the Moon's rules for boost pads
// and its own credit, the drop-in counted for the play stats as its cell of Mercury's grid; a hop as
// high as on the Earth that stays up about 1.6 times as long and isn't scored as big air; the frame
// following the car past WORLDS.mercury.recentre; M back to its globe and on to the Earth; links to a
// Mercury spot and to a pin on Mercury; and the Worlds button and the orrery's arrow keys round to it.
// Every request that isn't to the local server is blocked.
//
// The tests drive the go-kart (drawn in code), on a small window: Mercury's ground is as heavy to
// draw as the Moon's without a GPU, about a frame a second.
//
// Needs Playwright with Chromium, as test-drive-ui.mjs does. TEST_VITE_PORT picks the port (5592);
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { MERCURY_PLACES, MERCURY_SPOTS } from '../src/drive-app/mercury-places.js';
import { SPOTS } from '../src/drive-app/places.js';
import { cellOf } from '../src/drive-app/dropin-cells.js';
import { WORLDS } from '../src/drive-app/worlds.js';
import { planeTopSpeed } from '../src/plane.js';
import { startVite } from './worker-harness.mjs';
import { HOP, OPENER, pickWorld, worldShown } from './worlds-ui.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5592;
const SHOTS = process.env.TEST_SCREENSHOTS;
const BASE = `http://127.0.0.1:${ PORT }`;
const MESSENGER = MERCURY_SPOTS.find( spot => spot.id === 'mercury-messenger' );
const LOWEST = MERCURY_PLACES.find( place => place.id === 'mercury-lowest' );
// Mercury's gravity as a share of the Earth's (3.7 m/s²), and what a hop's speed is multiplied by there.
const GRAVITY = 3.7 / 9.81;
const LEAP = Math.sqrt( GRAVITY );

let chromium;
let browser;
let vite;

before( async () => {

	try {

		( { chromium } = require( 'playwright' ) );

	} catch {

		throw new Error( 'Playwright is needed: npm i -D playwright && npx playwright install chromium' );

	}

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

// A page with everything off this machine blocked, the go-kart picked unless a ride is, and boost
// pads off (they'd only slow the drawing). worlds: the other worlds' files asked for, in order.
async function newPage( { viewport = { width: 800, height: 500 }, touch = false } = {} ) {

	const context = await browser.newContext( { viewport, hasTouch: touch, isMobile: touch } );
	await context.addInitScript( () => {

		if ( ! localStorage.getItem( 'world-drive.vehicle' ) ) localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		// Trick mode on (walls bounce the car off), as the stunt tests were written for.
		if ( ! localStorage.getItem( 'world-drive.tricks' ) ) localStorage.setItem( 'world-drive.tricks', 'on' );

	} );
	const page = await context.newPage();
	page.outside = [];
	page.errors = [];
	page.worlds = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	page.on( 'request', request => /^\/(moon|mars|vesta|ceres|mercury|venus|phobos|pluto|charon|enceladus|deimos|bennu)\//.test( new URL( request.url() ).pathname ) && page.worlds.push( new URL( request.url() ).pathname ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => {

		// (The Earth's made-up cars ask where its roads are, traffic.js.)
		if ( ! route.request().url().startsWith( 'https://tiles.openfreemap.org/' ) ) page.outside.push( route.request().url() );
		route.abort();

	} );
	return page;

}

// With the Supporter Pass on for testing (?pro=1: a supporter's, though Mercury is free).
async function openGlobe( page, path = '/' ) {

	const url = new URL( path, BASE );
	url.searchParams.set( 'pro', '1' );
	await page.goto( url.href );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 30000 } );

}

const flown = page => page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } ) : null;
const names = page => page.locator( '#globe-ui .spots button b' ).allTextContents();
const results = page => page.locator( '#globe-ui .results button b' ).allTextContents();

async function toMercury( page ) {

	await pickWorld( page, 'mercury' );
	await page.waitForFunction( () => window.drive.world === 'mercury', null, { timeout: 90000 } );
	await flown( page );

}

describe( 'World Drive on Mercury', () => {

	let page;

	before( async () => {

		page = await newPage();
		// The play stats counted (with a visit made up for them, as test-drive-ui.mjs's are), their
		// posts kept in page.posts.
		page.posts = [];
		await page.addInitScript( () => {

			window.worldDriveStatsTest = { visit: 'v1.mercury-stats-test' };

		} );
		await page.route( `${ BASE }/api/stats`, route => {

			page.posts.push( JSON.parse( route.request().postData() ) );
			route.fulfill( { status: 204 } );

		} );

	} );

	after( () => page?.context().close() );

	test( 'the globe turns to Mercury: its spots and words, its two files fetched only now, its credit alone, no glow from space, the stars', async () => {

		await openGlobe( page );
		assert.deepEqual( page.worlds, [], 'nothing of the other worlds\' is fetched on the Earth' );
		assert.equal( await worldShown( page ), 'earth' );

		await toMercury( page );
		assert.deepEqual( [ ...page.worlds ].sort(), [ '/mercury/colour.webp', '/mercury/height.bin' ], 'Mercury\'s files, and no other world\'s' );
		assert.equal( await worldShown( page ), 'mercury' );
		assert.equal( await page.locator( OPENER ).getAttribute( 'aria-label' ), 'Change world. On Mercury now' );
		assert.equal( await page.evaluate( () => document.body.dataset.world ), 'mercury' );
		assert.deepEqual( await names( page ), MERCURY_SPOTS.map( spot => spot.name ) );
		assert.equal( await page.locator( '#globe-ui .tagline' ).textContent(), 'Pick anywhere on Mercury. Drop in. Drive.' );
		assert.equal( await page.locator( '#globe-ui .search input' ).getAttribute( 'placeholder' ), 'A crater, a cliff, or lat, lon' );
		// No map search's credit, and NASA's for Mercury's maps (no other world's).
		assert.equal( await page.locator( '#globe-ui .osm' ).isVisible(), false );
		await page.locator( '#mercury-credit' ).waitFor();
		assert.equal( await page.locator( '#mercury-credit' ).textContent(), WORLDS.mercury.credit );
		for ( const other of [ 'moon', 'mars', 'vesta', 'ceres', 'venus', 'phobos', 'pluto', 'charon', 'enceladus', 'deimos', 'bennu' ] ) assert.equal( await page.locator( `#${ other }-credit` ).isVisible(), false, other );
		const globe = await page.evaluate( () => {

			const { globe, bodies: { mercury, ...others }, scene } = window.drive;
			return {
				body: globe.earth === mercury.group, surface: globe.surface === mercury.terrain, air: globe.air.visible, stars: scene.background === mercury.stars,
				drawn: mercury.stats().drawn, others: Object.values( others ).some( body => body.group.visible ), earthShown: scene.getObjectByName( 'test-globe' ).visible,
				altitude: globe.altitude(), sky: mercury.sky, inSky: mercury.inSky,
			};

		} );
		// From space: no glow round it (it has no air, as the Moon hasn't), the stars, and no sky of its
		// own nor anything hanging in one.
		assert.ok( globe.altitude > WORLDS.mercury.radius * 0.5 && globe.altitude < WORLDS.mercury.radius * 3, JSON.stringify( globe ) );
		assert.deepEqual( { ...globe, drawn: globe.drawn > 0, altitude: 0 }, { body: true, surface: true, air: false, stars: true, drawn: true, others: false, earthShown: false, altitude: 0, sky: null, inSky: null }, JSON.stringify( globe ) );
		assert.deepEqual( page.outside, [] );
		await shot( page, 'mercury-1-globe' );

	} );

	test( 'its own search: basins, cliffs, MESSENGER, the lowest place, coordinates, and nothing asked of anyone', async () => {

		const search = page.locator( '#globe-ui .search input' );
		await search.fill( 'caloris' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Caloris Montes', 'Caloris Planitia' ] );
		await search.fill( 'Rachmaninoff' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Rachmaninoff', 'Rachmaninoff\'s floor' ] );
		// The spacecraft by its name: where it came down.
		await search.fill( 'MESSENGER' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'MESSENGER impact site' ] );
		// The lowest place, by what it is.
		await search.fill( 'lowest' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Rachmaninoff\'s floor' ] );
		// A name without its accent.
		await search.fill( 'kertesz' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Kertész' ] );
		await search.fill( 'Gotham' );
		await search.press( 'Enter' );
		assert.match( await page.locator( '#globe-ui .search-status' ).textContent(), /Nothing found for "Gotham"\. Try a crater, a basin or a cliff/ );

		// Coordinates are Mercury's: pinned there, on Rachmaninoff's floor.
		await search.fill( `${ LOWEST.lat }, ${ LOWEST.lon }` );
		await search.press( 'Enter' );
		await flown( page );
		assert.equal( await page.locator( '.pin-card .coords' ).textContent(), 'Mercury coordinates · 27.6020° N, 57.0390° E' );
		const pin = await page.evaluate( () => window.drive.panel.pinned );
		assert.equal( pin.world, 'mercury' );
		// Its height, worked out rather than looked for: the floor, about 5.4 km under the sphere.
		assert.ok( pin.height < - 4000 && pin.height > WORLDS.mercury.lowest, JSON.stringify( pin ) );
		assert.deepEqual( page.outside, [] );

	} );

	test( 'dropped in at MESSENGER\'s impact site: on its ground, its gravity, a black sky with no haze and nothing in it, no water, its credit', async () => {

		await page.locator( '#globe-ui .spots button', { hasText: MESSENGER.name } ).click();
		await flown( page );
		assert.equal( await page.locator( '.pin-card .name' ).textContent(), 'MESSENGER impact site' );
		await page.locator( '.pin-card .go' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 180000 } );
		// (A frame or two for the sky to be placed.)
		await page.waitForTimeout( 1500 );
		const here = await page.evaluate( () => {

			const { driver: d, ground, water, sea, scene, bodies: { mercury }, place, pads, globe, entry } = window.drive;
			const under = ground.heightAt( - d.east, d.north, d.y + 30, 60 );
			return {
				world: window.drive.world, place: place.world, name: entry.state.name,
				gravity: d.gravity, water: d.water, none: water.none, dry: water.look( d.east, d.north, d.y ), sea: sea.shown,
				above: d.y - under, stars: scene.background === mercury.stars, sky: mercury.sky, inSky: mercury.inSky, air: globe.air.visible, rules: pads.rules.tilt,
				haze: mercury.material.uniforms.haze.value.w, hazeHalf: mercury.material.uniforms.hazeHalf.value, dust: d.dust,
				grounds: ground.getColliders().map( o => o.name ), body: globe.earth === mercury.group,
			};

		} );
		assert.ok( Math.abs( here.gravity - GRAVITY ) < 1e-6, JSON.stringify( here ) );
		assert.ok( Math.abs( here.gravity - WORLDS.mercury.gravity ) < 1e-9, JSON.stringify( here ) );
		assert.ok( Math.abs( here.above ) < 0.3, JSON.stringify( here ) );
		// No air: no haze at all, no sky of its own, the stars by day and nothing hanging over it (no
		// moons). The Moon's rules for boost pads (open ground, no roofs or banks), its grey dust.
		assert.deepEqual( { ...here, gravity: 0, above: 0 }, {
			world: 'mercury', place: 'mercury', name: 'Go-kart', gravity: 0, water: null, none: true, dry: { level: null, dry: true }, sea: false,
			above: 0, stars: true, sky: null, inSky: null, air: false, rules: 0.9, haze: 0, hazeHalf: 0, dust: 0xa59d92,
			grounds: [ 'mercury-terrain', 'hardware-colliders', 'boulder-colliders', 'home-garage-colliders', 'moon-base-colliders', 'arena-colliders', 'ball-arena-colliders' ], body: true,
		} );
		// NASA's credit, not Google's.
		assert.equal( await page.locator( '#attribution' ).isVisible(), false );
		assert.equal( await page.locator( '#mercury-credit' ).isVisible(), true );
		assert.equal( await page.locator( '#drive-ui .place' ).textContent(), 'MESSENGER impact site' );
		// Where, for the owner's map of where people drop in: posted with the drop-in as its cell of
		// Mercury's grid, never where in it.
		await page.evaluate( () => window.drive.stats.post() );
		const posted = page.posts.find( post => post.places );
		assert.deepEqual( posted?.places, [ cellOf( 'mercury', MESSENGER.lat, MESSENGER.lon ) ], JSON.stringify( page.posts ) );
		assert.match( posted.places[ 0 ], /^mercury:\d+:\d+$/ );
		assert.equal( posted.counts[ 'dropin:mercury' ], 1 );
		assert.equal( posted.counts[ 'world:mercury' ], 1 );
		assert.doesNotMatch( JSON.stringify( page.posts ), /54\.439|149\.879/ );

		await page.keyboard.down( 'KeyW' );
		await page.waitForFunction( () => window.drive.driver.speed > 4, null, { timeout: 120000 } );
		await page.keyboard.up( 'KeyW' );
		assert.ok( await page.evaluate( () => window.drive.driver.grounded ) );
		await shot( page, 'mercury-2-driving' );
		assert.deepEqual( page.errors, [] );

	} );

	test( 'a hop goes as high as on the Earth and stays up about 1.6 times as long, and isn\'t big air', async () => {

		const hop = await page.evaluate( () => {

			const { driver: d } = window.drive;
			for ( const code of [ ...d.keys ] ) d.release?.( code );
			d.keys.clear();
			Object.assign( d, { speed: 0, vy: 0, pitch: 0, roll: 0 } );
			for ( let i = 0; i < 30; i ++ ) d.update( 1 / 60 );
			const start = { y: d.y, score: d.score };
			d.hop();
			const speed = d.vy;
			let top = d.y;
			let i = 0;
			for ( ; i < 1200; i ++ ) {

				d.update( 1 / 60 );
				top = Math.max( top, d.y );
				if ( i > 10 && d.grounded && ! d.air ) break;

			}

			return { speed, high: top - start.y, time: i / 60, landed: d.grounded, scored: d.score - start.score };

		} );
		// The Earth's hop (worlds-ui.mjs's HOP: 10 m/s, 5.1 m up, 2.04 s in the air), 10 √g here (6.1
		// m/s): as high, and 1 / √0.377 (1.63) times as long (3.3 s).
		assert.ok( Math.abs( hop.speed - HOP.speed * LEAP ) < 1e-6, JSON.stringify( hop ) );
		assert.ok( hop.high > HOP.high * 0.8 && hop.high < HOP.high * 1.2, JSON.stringify( hop ) );
		const times = hop.time / ( HOP.time / LEAP );
		assert.ok( times > 0.85 && times < 1.2, `${ times.toFixed( 2 ) } of what it should be: ${ JSON.stringify( hop ) }` );
		// As long in Earth time as the Earth's hop, and a hop's own time isn't big air: nothing scored.
		assert.deepEqual( [ hop.landed, hop.scored ], [ true, 0 ], JSON.stringify( hop ) );

	} );

	test( 'driven past WORLDS.mercury.recentre, the frame follows the car: nothing jumps, its speed carried; its plane goes WORLDS.mercury.planeReach times faster at the ceiling', async () => {

		const most = WORLDS.mercury.recentre;
		const reach = await page.evaluate( () => ( { recentring: window.drive.recentring, planeReach: window.drive.driver.planeReach } ) );
		assert.deepEqual( reach, { recentring: most, planeReach: WORLDS.mercury.planeReach } );
		assert.ok( Math.abs( planeTopSpeed( 12000, WORLDS.mercury.planeReach ) - planeTopSpeed( 12000 ) * WORLDS.mercury.planeReach ) < 1e-6 );
		const before = await page.evaluate( () => window.drive.recentres );
		// Put a little short of it, facing north at 30 m/s, and driven on over it.
		const placed = await page.evaluate( z => {

			const { ground, moveCar, driver } = window.drive;
			const ok = moveCar( { local: { x: 0, y: ground.heightAt( 0, z ), z }, heading: 0 } );
			Object.assign( driver, { speed: 30, course: 0, view: 0 } );
			return { ok, recentres: window.drive.recentres };

		}, most - 15 );
		assert.deepEqual( placed, { ok: true, recentres: before } );
		// Each frame: where the car is in Mercury's own frame (m), its speed, how far it is from the
		// scene's middle and the recentres so far.
		const frames = await page.evaluate( () => new Promise( resolve => {

			const drive = window.drive;
			const V = drive.camera.position.constructor;
			const sample = () => {

				const at = new V();
				drive.entry.pivot.getWorldPosition( at ).applyMatrix4( drive.body.group.matrixWorld.clone().invert() );
				const d = drive.driver;
				return { at: at.toArray(), speed: d.speed, off: Math.hypot( d.east, d.north ), recentres: drive.recentres };

			};
			const out = [ sample() ];
			let after = 0;
			const step = () => {

				out.push( sample() );
				if ( out.at( - 1 ).recentres > out[ 0 ].recentres ) after ++;
				if ( after >= 4 || out.length > 80 ) return resolve( out );
				requestAnimationFrame( step );

			};
			requestAnimationFrame( step );

		} ) );
		const at = frames.findIndex( car => car.recentres > before );
		assert.ok( at > 0, `no recentre: ${ JSON.stringify( frames.at( - 1 ) ) }` );
		assert.equal( frames.at( - 1 ).recentres, before + 1, 'once' );
		const [ last, next ] = [ frames[ at - 1 ], frames[ at ] ];
		assert.ok( last.off > most - 5, JSON.stringify( last ) );
		assert.ok( next.off < 6, JSON.stringify( next ) );
		// Where it is on Mercury unbroken (no further than a frame's driving), and its speed carried.
		const moved = Math.hypot( ...last.at.map( ( v, i ) => v - next.at[ i ] ) );
		assert.ok( moved < 5, `${ moved } m: ${ JSON.stringify( [ last, next ] ) }` );
		assert.ok( Math.abs( next.speed - last.speed ) < 1.5 && next.speed > 15, JSON.stringify( [ last, next ] ) );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'driving' );
		assert.deepEqual( page.errors, [] );

	} );

	test( 'M goes back to Mercury\'s globe, its recent places its own; then on to the Earth, Mercury let go of', async () => {

		await page.keyboard.press( 'KeyM' );
		await page.waitForFunction( () => window.drive.mode === 'globe', null, { timeout: 30000 } );
		await flown( page );
		assert.equal( await page.evaluate( () => window.drive.world ), 'mercury' );
		assert.equal( await worldShown( page ), 'mercury' );
		assert.deepEqual( await page.locator( '#globe-ui .recent button b' ).allTextContents(), [ 'MESSENGER impact site' ] );
		assert.deepEqual( await page.evaluate( () => [
			localStorage.getItem( 'world-drive.recent' ), localStorage.getItem( 'world-drive.recent-moon' ), localStorage.getItem( 'world-drive.recent-mars' ),
			JSON.parse( localStorage.getItem( 'world-drive.recent-mercury' ) ).map( place => place.name ),
		] ), [ null, null, null, [ 'MESSENGER impact site' ] ], 'the other worlds\' recent places are untouched' );
		await shot( page, 'mercury-3-back' );

		await pickWorld( page, 'earth' );
		await page.waitForFunction( () => window.drive.world === 'earth', null, { timeout: 30000 } );
		await flown( page );
		const earth = await page.evaluate( () => {

			const { globe, bodies, scene } = window.drive;
			return { body: globe.earth === scene.getObjectByName( 'test-globe' ), others: Object.values( bodies ).some( body => body.group.visible ), shown: scene.getObjectByName( 'test-globe' ).visible, world: document.body.dataset.world, drawn: bodies.mercury.stats().drawn };

		} );
		assert.deepEqual( earth, { body: true, others: false, shown: true, world: 'earth', drawn: 0 } );
		assert.deepEqual( await names( page ), SPOTS.map( spot => spot.name ) );
		assert.equal( await page.locator( '#mercury-credit' ).isVisible(), false );
		assert.equal( await page.locator( OPENER ).getAttribute( 'aria-label' ), 'Change world. On the Earth now' );

		// And driving on the Earth is as it was: its gravity, its water, its dust.
		await page.evaluate( () => window.drive.dropIn( { name: 'Test pad', lat: 46.5725, lon: 8.4153 } ) );
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 60000 } );
		assert.deepEqual( await page.evaluate( () => {

			const { driver: d, water, pads, ground } = window.drive;
			return { gravity: d.gravity, water: d.water === water, none: water.none, rules: pads.rules.tilt, grounds: ground.getColliders().length, dust: d.dust };

		} ), { gravity: 1, water: true, none: false, rules: 0.96, grounds: 1, dust: null } );
		assert.deepEqual( page.errors, [] );
		assert.deepEqual( page.outside, [] );

	} );

} );

describe( 'World Drive\'s Mercury, by a link and from the keyboard', () => {

	test( '?spot=mercury-highest opens Mercury\'s globe pinned on its highest point; ?at= with world=mercury pins a spot there', async () => {

		const page = await newPage();
		try {

			await openGlobe( page, '/?spot=mercury-highest' );
			await page.waitForFunction( () => window.drive.world === 'mercury' && window.drive.panel.pinned?.id === 'mercury-highest', null, { timeout: 90000 } );
			await flown( page );
			assert.equal( await page.locator( '.pin-card .name' ).textContent(), 'Mercury\'s highest point' );
			assert.equal( await worldShown( page ), 'mercury' );
			// Out of the address once used.
			assert.equal( new URL( page.url() ).searchParams.get( 'spot' ), null );
			// Its height worked out: some 4.5 km over the sphere.
			const height = await page.evaluate( () => window.drive.panel.pinned.height );
			assert.ok( height > 3500 && height < WORLDS.mercury.highest, String( height ) );

			await openGlobe( page, '/?at=30.19,162.83&world=mercury&name=Spider' );
			await page.waitForFunction( () => window.drive.world === 'mercury' && window.drive.panel.pinned?.name === 'Spider', null, { timeout: 90000 } );
			await flown( page );
			assert.equal( await page.evaluate( () => window.drive.panel.pinned.world ), 'mercury' );
			// The link's name on the card, and under it the world it's on.
			assert.equal( await page.locator( '.pin-card .name' ).textContent(), 'Spider' );
			assert.equal( await page.locator( '.pin-card .coords' ).textContent(), 'Mercury · 30.1900° N, 162.8300° E' );
			assert.deepEqual( page.worlds.filter( path => ! path.startsWith( '/mercury/' ) ), [], 'no other world\'s files' );
			assert.deepEqual( page.errors, [] );
			assert.deepEqual( page.outside, [] );

		} finally {

			await page.context().close();

		}

	} );

	test( 'the worlds: Mercury the sixth of the ten radios, left from the Earth round past Charon, Pluto, Phobos and Venus to it, and Enter drives there', async () => {

		const page = await newPage();
		try {

			await openGlobe( page );
			await page.locator( OPENER ).focus();
			await page.keyboard.press( 'Enter' );
			await page.locator( '#orrery[open] .orrery-worlds [role=radio]' ).first().waitFor( { timeout: 60000 } );
			assert.deepEqual( await page.locator( '#orrery .orrery-worlds [role=radio]' ).evaluateAll( buttons => buttons.map( b => b.dataset.world ) ), [ 'earth', 'moon', 'mars', 'vesta', 'ceres', 'mercury', 'venus', 'phobos', 'pluto', 'charon', 'enceladus', 'deimos', 'bennu' ] );
			assert.equal( await page.locator( '#orrery .orrery-worlds [role=radio][data-world="mercury"] .orrery-name' ).textContent(), 'Mercury' );
			// It's a world to drive on now, not one of the rest of the Solar System's.
			assert.equal( await page.locator( '#orrery .orrery-others [data-body="mercury"]' ).count(), 0 );
			const tabs = () => page.locator( '#orrery .orrery-worlds [role=radio]' ).evaluateAll( buttons => buttons.map( b => b.tabIndex ) );
			await page.waitForFunction( () => document.activeElement?.dataset.world === 'earth' );
			assert.deepEqual( await tabs(), [ 0, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1 ] );
			// Left from the Earth, round to the last (Charon), then on past Pluto, Phobos and Venus to Mercury: its sheet shown, the game
			// still on the Earth.
			await page.keyboard.press( 'ArrowLeft' );
			assert.equal( await page.evaluate( () => document.activeElement.dataset.world ), 'bennu' );
			await page.keyboard.press( 'ArrowLeft' );
			await page.keyboard.press( 'ArrowLeft' );
			assert.equal( await page.evaluate( () => document.activeElement.dataset.world ), 'enceladus' );
			await page.keyboard.press( 'ArrowLeft' );
			assert.equal( await page.evaluate( () => document.activeElement.dataset.world ), 'charon' );
			await page.keyboard.press( 'ArrowLeft' );
			assert.equal( await page.evaluate( () => document.activeElement.dataset.world ), 'pluto' );
			await page.keyboard.press( 'ArrowLeft' );
			assert.equal( await page.evaluate( () => document.activeElement.dataset.world ), 'phobos' );
			await page.keyboard.press( 'ArrowLeft' );
			assert.equal( await page.evaluate( () => document.activeElement.dataset.world ), 'venus' );
			await page.keyboard.press( 'ArrowLeft' );
			assert.equal( await page.evaluate( () => document.activeElement.dataset.world ), 'mercury' );
			assert.deepEqual( await tabs(), [ - 1, - 1, - 1, - 1, - 1, 0, - 1, - 1, - 1, - 1, - 1, - 1, - 1 ] );
			await page.waitForFunction( () => ! document.querySelector( '#orrery .orrery-sheet' ).hidden );
			assert.equal( await page.locator( '#orrery-sheet-name' ).textContent(), 'Mercury' );
			assert.equal( await page.evaluate( () => window.drive.world ), 'earth' );
			assert.deepEqual( page.worlds, [], 'nothing of Mercury\'s, Venus\'s or Phobos\'s ground fetched for their sheets' );
			await page.keyboard.press( 'Enter' );
			await page.waitForFunction( () => window.drive.world === 'mercury', null, { timeout: 90000 } );
			assert.equal( await page.evaluate( () => document.querySelector( '#orrery' ).open ), false );
			assert.equal( await page.locator( OPENER ).getAttribute( 'aria-label' ), 'Change world. On Mercury now' );
			assert.deepEqual( page.errors, [] );

		} finally {

			await page.context().close();

		}

	} );

} );
