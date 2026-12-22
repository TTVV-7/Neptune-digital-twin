// npm run test:drive-venus-ui: World Drive's Venus (src/drive-app/body.js, worlds.js,
// venus-places.js, docs/world-drive.md) in a real browser, on the Vite dev server with no Maps key.
// Venus needs none, so it's the real Venus here, as Mercury is in test-drive-mercury-ui.mjs, and with
// air, as Mars is in test-drive-mars-ui.mjs: without the Supporter Pass, picking it opens the pass's
// sheet and stays on the Earth; with it (?pro=1, this computer only), the globe turned to it (its two
// files fetched only then, no other world's credit, the pale glow of its clouds from space, no sky over
// it from there), its spots, its own search (its mountains, volcanoes, the Venera landers, the lowest
// place, coordinates on Venus, nothing found) and its recent places kept apart; a drop-in at Venera
// 13's landing site, on its ground, with its gravity, under its orange sky with its haze and nothing
// hanging in it, no water, the Moon's rules for boost pads and its own credit, the drop-in counted for
// the play stats as its cell of Venus's grid; a hop nearly as long as on the Earth that isn't scored
// as big air; the frame following the car past WORLDS.venus.recentre; M back to its globe and on to
// the Earth; links to a Venus spot and to a pin on Venus; and the Worlds button and the orrery's arrow
// keys round to it. Every request that isn't to the local server is blocked.
//
// The tests drive the go-kart (drawn in code), on a small window: Venus's ground is as heavy to draw
// as the Moon's without a GPU, about a frame a second.
//
// Needs Playwright with Chromium, as test-drive-ui.mjs does. TEST_VITE_PORT picks the port (5593);
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { VENUS_PLACES, VENUS_SPOTS } from '../src/drive-app/venus-places.js';
import { SPOTS } from '../src/drive-app/places.js';
import { cellOf } from '../src/drive-app/dropin-cells.js';
import { WORLDS } from '../src/drive-app/worlds.js';
import { planeTopSpeed } from '../src/plane.js';
import { startVite } from './worker-harness.mjs';
import { HOP, OPENER, ORRERY, openWorlds, pickWorld, radio, worldShown } from './worlds-ui.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5593;
const SHOTS = process.env.TEST_SCREENSHOTS;
const BASE = `http://127.0.0.1:${ PORT }`;
const VENERA = VENUS_SPOTS.find( spot => spot.id === 'venus-venera-13' );
const LOWEST = VENUS_PLACES.find( place => place.id === 'venus-lowest' );
// Venus's gravity as a share of the Earth's (8.87 m/s²), and what a hop's speed is multiplied by there.
const GRAVITY = 8.87 / 9.81;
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

// The globe, with the Supporter Pass on for testing (?pro=1: Venus is a supporter's world) unless
// `pro` is false.
async function openGlobe( page, path = '/', { pro = true } = {} ) {

	const url = new URL( path, BASE );
	if ( pro ) url.searchParams.set( 'pro', '1' );
	await page.goto( url.href );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 30000 } );

}

const flown = page => page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } ) : null;
const names = page => page.locator( '#globe-ui .spots button b' ).allTextContents();
const results = page => page.locator( '#globe-ui .results button b' ).allTextContents();

async function toVenus( page ) {

	await pickWorld( page, 'venus' );
	await page.waitForFunction( () => window.drive.world === 'venus', null, { timeout: 90000 } );
	await flown( page );

}

describe( 'World Drive\'s Venus without the Supporter Pass', () => {

	test( 'picking Venus opens the Supporter Pass\'s sheet, and the game stays on the Earth with nothing of Venus\'s fetched', async () => {

		const page = await newPage();
		try {

			await openGlobe( page, '/', { pro: false } );
			await openWorlds( page );
			await page.locator( radio( 'venus' ) ).click();
			// A click on a world drives there at once; if its sheet is shown instead, its Drive.
			if ( await page.evaluate( () => document.querySelector( '#orrery' ).open ) ) {

				const drive = page.locator( `${ ORRERY } .orrery-drive` );
				await drive.waitFor();
				assert.match( await drive.textContent(), /^⭐ Drive on Venus/ );
				await drive.click();

			}

			await page.locator( 'dialog#pass[open]' ).waitFor( { timeout: 30000 } );
			assert.equal( await page.evaluate( () => window.drive.world ), 'earth' );
			assert.equal( await worldShown( page ), 'earth' );
			assert.deepEqual( page.worlds, [], 'nothing of Venus\'s fetched' );
			assert.deepEqual( page.errors, [] );
			assert.deepEqual( page.outside, [] );

		} finally {

			await page.context().close();

		}

	} );

} );

describe( 'World Drive on Venus', () => {

	let page;

	before( async () => {

		page = await newPage();
		// The play stats counted (with a visit made up for them, as test-drive-ui.mjs's are), their
		// posts kept in page.posts.
		page.posts = [];
		await page.addInitScript( () => {

			window.worldDriveStatsTest = { visit: 'v1.venus-stats-test' };

		} );
		await page.route( `${ BASE }/api/stats`, route => {

			page.posts.push( JSON.parse( route.request().postData() ) );
			route.fulfill( { status: 204 } );

		} );

	} );

	after( () => page?.context().close() );

	test( 'the globe turns to Venus: its spots and words, its two files fetched only now, its credit alone, the glow of its clouds from space, no sky over it from there', async () => {

		await openGlobe( page );
		assert.deepEqual( page.worlds, [], 'nothing of the other worlds\' is fetched on the Earth' );
		assert.equal( await worldShown( page ), 'earth' );

		await toVenus( page );
		assert.deepEqual( [ ...page.worlds ].sort(), [ '/venus/colour.webp', '/venus/height.bin' ], 'Venus\'s files, and no other world\'s' );
		assert.equal( await worldShown( page ), 'venus' );
		assert.equal( await page.locator( OPENER ).getAttribute( 'aria-label' ), 'Change world. On Venus now' );
		assert.equal( await page.evaluate( () => document.body.dataset.world ), 'venus' );
		assert.deepEqual( await names( page ), VENUS_SPOTS.map( spot => spot.name ) );
		assert.equal( await page.locator( '#globe-ui .tagline' ).textContent(), 'Pick anywhere on Venus. Drop in. Drive.' );
		assert.equal( await page.locator( '#globe-ui .search input' ).getAttribute( 'placeholder' ), 'A volcano, a mountain, or lat, lon' );
		// No map search's credit, and NASA's for Venus's maps (no other world's).
		assert.equal( await page.locator( '#globe-ui .osm' ).isVisible(), false );
		await page.locator( '#venus-credit' ).waitFor();
		assert.equal( await page.locator( '#venus-credit' ).textContent(), WORLDS.venus.credit );
		for ( const other of [ 'moon', 'mars', 'vesta', 'ceres', 'mercury', 'phobos', 'pluto', 'charon', 'enceladus', 'deimos', 'bennu' ] ) assert.equal( await page.locator( `#${ other }-credit` ).isVisible(), false, other );
		const globe = await page.evaluate( () => {

			const { globe, bodies: { venus, ...others }, scene } = window.drive;
			return {
				body: globe.earth === venus.group, surface: globe.surface === venus.terrain, air: globe.air.visible, stars: scene.background === venus.stars,
				drawn: venus.stats().drawn, others: Object.values( others ).some( body => body.group.visible ), earthShown: scene.getObjectByName( 'test-globe' ).visible,
				altitude: globe.altitude(), sky: venus.sky.visible, inSky: venus.inSky,
			};

		} );
		// From space: a glow round it (its clouds), the stars, no sky of its own shown and nothing to
		// hang in one.
		assert.ok( globe.altitude > WORLDS.venus.radius * 0.5 && globe.altitude < WORLDS.venus.radius * 3, JSON.stringify( globe ) );
		assert.deepEqual( { ...globe, drawn: globe.drawn > 0, altitude: 0 }, { body: true, surface: true, air: true, stars: true, drawn: true, others: false, earthShown: false, altitude: 0, sky: false, inSky: null }, JSON.stringify( globe ) );
		assert.deepEqual( page.outside, [] );
		await shot( page, 'venus-1-globe' );

	} );

	test( 'its own search: mountains, volcanoes, the Venera landers, the lowest place, coordinates, and nothing asked of anyone', async () => {

		const search = page.locator( '#globe-ui .search input' );
		await search.fill( 'Maxwell' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Maxwell Montes' ] );
		await search.fill( 'Maat' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Maat Mons' ] );
		// The landers by name: where they came down.
		await search.fill( 'Venera 13' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Venera 13 landing site' ] );
		// The lowest place, by what it is.
		await search.fill( 'lowest' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Venus\'s lowest ground' ] );
		await search.fill( 'Gotham' );
		await search.press( 'Enter' );
		assert.match( await page.locator( '#globe-ui .search-status' ).textContent(), /Nothing found for "Gotham"\. Try a volcano, a mountain or a crater/ );

		// Coordinates are Venus's: pinned there, on its lowest ground.
		await search.fill( `${ LOWEST.lat }, ${ LOWEST.lon }` );
		await search.press( 'Enter' );
		await flown( page );
		assert.equal( await page.locator( '.pin-card .coords' ).textContent(), 'Venus coordinates · 11.4400° N, 161.5600° W' );
		const pin = await page.evaluate( () => window.drive.panel.pinned );
		assert.equal( pin.world, 'venus' );
		// Its height, worked out rather than looked for: about 3 km under the mean radius.
		assert.ok( pin.height < - 2000 && pin.height > WORLDS.venus.lowest, JSON.stringify( pin ) );
		assert.deepEqual( page.outside, [] );

	} );

	test( 'dropped in at Venera 13\'s landing site: on its ground, its gravity, its orange sky and haze with nothing hanging in it, no water, its credit', async () => {

		await page.locator( '#globe-ui .spots button', { hasText: VENERA.name } ).click();
		await flown( page );
		assert.equal( await page.locator( '.pin-card .name' ).textContent(), 'Venera 13 landing site' );
		await page.locator( '.pin-card .go' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 180000 } );
		// (A frame or two for the sky to be placed.)
		await page.waitForTimeout( 1500 );
		const here = await page.evaluate( () => {

			const { driver: d, ground, water, sea, scene, bodies: { venus }, place, pads, entry } = window.drive;
			const under = ground.heightAt( - d.east, d.north, d.y + 30, 60 );
			return {
				world: window.drive.world, place: place.world, name: entry.state.name,
				gravity: d.gravity, water: d.water, none: water.none, dry: water.look( d.east, d.north, d.y ), sea: sea.shown,
				above: d.y - under, stars: scene.background === venus.stars, sky: venus.sky.visible, inSky: venus.inSky, rules: pads.rules.tilt,
				haze: venus.material.uniforms.haze.value.w, dust: d.dust,
				grounds: ground.getColliders().map( o => o.name ),
			};

		} );
		assert.ok( Math.abs( here.gravity - GRAVITY ) < 1e-6, JSON.stringify( here ) );
		assert.ok( Math.abs( here.gravity - WORLDS.venus.gravity ) < 1e-9, JSON.stringify( here ) );
		assert.ok( Math.abs( here.above ) < 0.3, JSON.stringify( here ) );
		// Its haze, as Mars's: there, full.
		assert.ok( here.haze > 0.99, JSON.stringify( here ) );
		// Its own sky over it (no stars by day), nothing hanging in it, the Moon's rules for boost pads
		// (open ground, no roofs or banks), its dark lava dust.
		assert.deepEqual( { ...here, gravity: 0, above: 0, haze: 0 }, {
			world: 'venus', place: 'venus', name: 'Go-kart', gravity: 0, water: null, none: true, dry: { level: null, dry: true }, sea: false,
			above: 0, stars: true, sky: true, inSky: null, rules: 0.9, haze: 0, dust: 0x6e5238,
			grounds: [ 'venus-terrain', 'hardware-colliders', 'boulder-colliders', 'home-garage-colliders', 'moon-base-colliders', 'arena-colliders', 'ball-arena-colliders' ],
		} );
		// NASA's credit, not Google's.
		assert.equal( await page.locator( '#attribution' ).isVisible(), false );
		assert.equal( await page.locator( '#venus-credit' ).isVisible(), true );
		assert.equal( await page.locator( '#drive-ui .place' ).textContent(), 'Venera 13 landing site' );
		// Where, for the owner's map of where people drop in: posted with the drop-in as its cell of
		// Venus's grid, never where in it.
		await page.evaluate( () => window.drive.stats.post() );
		const posted = page.posts.find( post => post.places );
		assert.deepEqual( posted?.places, [ cellOf( 'venus', VENERA.lat, VENERA.lon ) ], JSON.stringify( page.posts ) );
		assert.match( posted.places[ 0 ], /^venus:\d+:\d+$/ );
		assert.equal( posted.counts[ 'dropin:venus' ], 1 );
		assert.equal( posted.counts[ 'world:venus' ], 1 );
		assert.doesNotMatch( JSON.stringify( page.posts ), /-7\.5,|-57\b/ );

		await page.keyboard.down( 'KeyW' );
		await page.waitForFunction( () => window.drive.driver.speed > 4, null, { timeout: 120000 } );
		await page.keyboard.up( 'KeyW' );
		assert.ok( await page.evaluate( () => window.drive.driver.grounded ) );
		await shot( page, 'venus-2-driving' );
		assert.deepEqual( page.errors, [] );

	} );

	test( 'a hop goes as high as on the Earth and stays up about 1.05 times as long, and isn\'t big air', async () => {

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
		// The Earth's hop (worlds-ui.mjs's HOP), 10 √g here (9.5 m/s): as high, and 1 / √0.904 (1.05)
		// times as long.
		assert.ok( Math.abs( hop.speed - HOP.speed * LEAP ) < 1e-6, JSON.stringify( hop ) );
		assert.ok( hop.high > HOP.high * 0.8 && hop.high < HOP.high * 1.2, JSON.stringify( hop ) );
		const times = hop.time / ( HOP.time / LEAP );
		assert.ok( times > 0.85 && times < 1.2, `${ times.toFixed( 2 ) } of what it should be: ${ JSON.stringify( hop ) }` );
		assert.deepEqual( [ hop.landed, hop.scored ], [ true, 0 ], JSON.stringify( hop ) );

	} );

	test( 'driven past WORLDS.venus.recentre, the frame follows the car: nothing jumps, its speed carried; its plane goes WORLDS.venus.planeReach times faster at the ceiling', async () => {

		const most = WORLDS.venus.recentre;
		const reach = await page.evaluate( () => ( { recentring: window.drive.recentring, planeReach: window.drive.driver.planeReach } ) );
		assert.deepEqual( reach, { recentring: most, planeReach: WORLDS.venus.planeReach } );
		assert.ok( Math.abs( planeTopSpeed( 12000, WORLDS.venus.planeReach ) - planeTopSpeed( 12000 ) * WORLDS.venus.planeReach ) < 1e-6 );
		const before = await page.evaluate( () => window.drive.recentres );
		// Put a little short of it, facing north at 30 m/s, and driven on over it.
		const placed = await page.evaluate( z => {

			const { ground, moveCar, driver } = window.drive;
			const ok = moveCar( { local: { x: 0, y: ground.heightAt( 0, z ), z }, heading: 0 } );
			Object.assign( driver, { speed: 30, course: 0, view: 0 } );
			return { ok, recentres: window.drive.recentres };

		}, most - 15 );
		assert.deepEqual( placed, { ok: true, recentres: before } );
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
		const moved = Math.hypot( ...last.at.map( ( v, i ) => v - next.at[ i ] ) );
		assert.ok( moved < 5, `${ moved } m: ${ JSON.stringify( [ last, next ] ) }` );
		assert.ok( Math.abs( next.speed - last.speed ) < 1.5 && next.speed > 15, JSON.stringify( [ last, next ] ) );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'driving' );
		assert.deepEqual( page.errors, [] );

	} );

	test( 'M goes back to Venus\'s globe, its recent places its own and no sky over it; then on to the Earth, Venus let go of', async () => {

		await page.keyboard.press( 'KeyM' );
		await page.waitForFunction( () => window.drive.mode === 'globe', null, { timeout: 30000 } );
		await flown( page );
		assert.equal( await page.evaluate( () => window.drive.world ), 'venus' );
		assert.equal( await worldShown( page ), 'venus' );
		assert.deepEqual( await page.locator( '#globe-ui .recent button b' ).allTextContents(), [ 'Venera 13 landing site' ] );
		assert.deepEqual( await page.evaluate( () => [
			localStorage.getItem( 'world-drive.recent' ), localStorage.getItem( 'world-drive.recent-mercury' ), localStorage.getItem( 'world-drive.recent-mars' ),
			JSON.parse( localStorage.getItem( 'world-drive.recent-venus' ) ).map( place => place.name ),
		] ), [ null, null, null, [ 'Venera 13 landing site' ] ], 'the other worlds\' recent places are untouched' );
		// From space again: no sky over it.
		assert.equal( await page.evaluate( () => window.drive.bodies.venus.sky.visible ), false );
		await shot( page, 'venus-3-back' );

		await pickWorld( page, 'earth' );
		await page.waitForFunction( () => window.drive.world === 'earth', null, { timeout: 30000 } );
		await flown( page );
		const earth = await page.evaluate( () => {

			const { globe, bodies, scene } = window.drive;
			return { body: globe.earth === scene.getObjectByName( 'test-globe' ), others: Object.values( bodies ).some( body => body.group.visible ), shown: scene.getObjectByName( 'test-globe' ).visible, world: document.body.dataset.world, drawn: bodies.venus.stats().drawn };

		} );
		assert.deepEqual( earth, { body: true, others: false, shown: true, world: 'earth', drawn: 0 } );
		assert.deepEqual( await names( page ), SPOTS.map( spot => spot.name ) );
		assert.equal( await page.locator( '#venus-credit' ).isVisible(), false );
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

describe( 'World Drive\'s Venus, by a link and from the keyboard', () => {

	test( '?spot=venus-maxwell-montes opens Venus\'s globe pinned on Maxwell Montes; ?at= with world=venus pins a spot there', async () => {

		const page = await newPage();
		try {

			await openGlobe( page, '/?spot=venus-maxwell-montes' );
			await page.waitForFunction( () => window.drive.world === 'venus' && window.drive.panel.pinned?.id === 'venus-maxwell-montes', null, { timeout: 90000 } );
			await flown( page );
			assert.equal( await page.locator( '.pin-card .name' ).textContent(), 'Maxwell Montes' );
			assert.equal( await worldShown( page ), 'venus' );
			// Out of the address once used.
			assert.equal( new URL( page.url() ).searchParams.get( 'spot' ), null );
			// Its height worked out: kilometres over the mean radius.
			const height = await page.evaluate( () => window.drive.panel.pinned.height );
			assert.ok( height > 4000 && height < WORLDS.venus.highest, String( height ) );

			await openGlobe( page, '/?at=0.5,-165.4&world=venus&name=Volcano' );
			await page.waitForFunction( () => window.drive.world === 'venus' && window.drive.panel.pinned?.name === 'Volcano', null, { timeout: 90000 } );
			await flown( page );
			assert.equal( await page.evaluate( () => window.drive.panel.pinned.world ), 'venus' );
			// The link's name on the card, and under it the world it's on.
			assert.equal( await page.locator( '.pin-card .name' ).textContent(), 'Volcano' );
			assert.equal( await page.locator( '.pin-card .coords' ).textContent(), 'Venus · 0.5000° N, 165.4000° W' );
			assert.deepEqual( page.worlds.filter( path => ! path.startsWith( '/venus/' ) ), [], 'no other world\'s files' );
			assert.deepEqual( page.errors, [] );
			assert.deepEqual( page.outside, [] );

		} finally {

			await page.context().close();

		}

	} );

	test( 'the worlds: Venus the seventh of the ten radios, left from the Earth round past Charon, Pluto and Phobos to it, and Enter drives there', async () => {

		const page = await newPage();
		try {

			await openGlobe( page );
			await page.locator( OPENER ).focus();
			await page.keyboard.press( 'Enter' );
			await page.locator( '#orrery[open] .orrery-worlds [role=radio]' ).first().waitFor( { timeout: 60000 } );
			assert.deepEqual( await page.locator( '#orrery .orrery-worlds [role=radio]' ).evaluateAll( buttons => buttons.map( b => b.dataset.world ) ), [ 'earth', 'moon', 'mars', 'vesta', 'ceres', 'mercury', 'venus', 'phobos', 'pluto', 'charon', 'enceladus', 'deimos', 'bennu' ] );
			assert.equal( await page.locator( '#orrery .orrery-worlds [role=radio][data-world="venus"] .orrery-name' ).textContent(), 'Venus' );
			// It's a world to drive on now, not one of the rest of the Solar System's.
			assert.equal( await page.locator( '#orrery .orrery-others [data-body="venus"]' ).count(), 0 );
			const tabs = () => page.locator( '#orrery .orrery-worlds [role=radio]' ).evaluateAll( buttons => buttons.map( b => b.tabIndex ) );
			await page.waitForFunction( () => document.activeElement?.dataset.world === 'earth' );
			assert.deepEqual( await tabs(), [ 0, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1 ] );
			// Left from the Earth, round to the last (Charon), then Pluto, Phobos and Venus: its sheet shown, the game still on the Earth.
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
			assert.deepEqual( await tabs(), [ - 1, - 1, - 1, - 1, - 1, - 1, 0, - 1, - 1, - 1, - 1, - 1, - 1 ] );
			await page.waitForFunction( () => ! document.querySelector( '#orrery .orrery-sheet' ).hidden );
			assert.equal( await page.locator( '#orrery-sheet-name' ).textContent(), 'Venus' );
			// Its gravity said as nearly the Earth's, not as a long, slow hop.
			assert.match( await page.locator( '#orrery .orrery-sheet' ).textContent(), /Gravity there is 8\.87 m\/s², nearly the Earth's\./ );
			assert.equal( await page.evaluate( () => window.drive.world ), 'earth' );
			assert.deepEqual( page.worlds, [], 'nothing of Venus\'s ground fetched for its sheet' );
			await page.keyboard.press( 'Enter' );
			await page.waitForFunction( () => window.drive.world === 'venus', null, { timeout: 90000 } );
			assert.equal( await page.evaluate( () => document.querySelector( '#orrery' ).open ), false );
			assert.equal( await page.locator( OPENER ).getAttribute( 'aria-label' ), 'Change world. On Venus now' );
			assert.deepEqual( page.errors, [] );

		} finally {

			await page.context().close();

		}

	} );

} );
