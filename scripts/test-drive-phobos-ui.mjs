// npm run test:drive-phobos-ui: World Drive's Phobos (src/drive-app/body.js, worlds.js,
// phobos-places.js, docs/world-drive.md) in a real browser, on the Vite dev server with no Maps key.
// Phobos needs none, so it's the real Phobos here, as Venus is in test-drive-venus-ui.mjs: without the
// Supporter Pass, picking it opens the pass's sheet and stays on the Earth; with it (?pro=1, this
// computer only), the globe turned to it (its two files fetched only then, no other world's credit, no
// glow and no sky over it from space), its spots, its own search (its craters, Under Mars, the lowest
// place, coordinates on Phobos, nothing found) and its recent places kept apart; a drop-in under Mars,
// on its ground, driven in the Moon's gravity (its own is far too weak: worlds.js's realGravity), Mars
// overhead and 42° across, the Moon's rules for boost pads and its own credit, the drop-in counted for
// the play stats as its cell of Phobos's grid; Mars 49° from overhead in Stickney, and under the
// ground on the far side; drop-ins by the poles (Grildrig, Hall, the south pole) that reach driving;
// a hop as on the Moon; its plane held to WORLDS.phobos.plane; the frame following the car past
// WORLDS.phobos.recentre; M back to its globe and on to the Earth; links to a Phobos spot and to a pin
// on it; and the Worlds button and the orrery's arrow keys round to it, its sheet saying its real
// gravity and the game's. Every request that isn't to the local server is blocked.
//
// The tests drive the go-kart (drawn in code), on a small window: Phobos's ground is as heavy to
// draw as the Moon's without a GPU, about a frame a second.
//
// Needs Playwright with Chromium, as test-drive-ui.mjs does. TEST_VITE_PORT picks the port (5594);
// TEST_SCREENSHOTS=<folder> saves pictures, Mars in Phobos's sky among them.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { PHOBOS_PLACES, PHOBOS_SPOTS } from '../src/drive-app/phobos-places.js';
import { SPOTS } from '../src/drive-app/places.js';
import { cellOf } from '../src/drive-app/dropin-cells.js';
import { WORLDS } from '../src/drive-app/worlds.js';
import { startVite } from './worker-harness.mjs';
import { HOP, OPENER, ORRERY, openWorlds, pickWorld, radio, worldShown } from './worlds-ui.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5594;
const SHOTS = process.env.TEST_SCREENSHOTS;
const BASE = `http://127.0.0.1:${ PORT }`;
const place = id => PHOBOS_PLACES.find( p => p.id === `phobos-${ id }` );
const UNDER = place( 'sub-mars' );
const LOWEST = place( 'lowest' );
// Phobos is driven in the Moon's gravity (1.62 m/s²) as a share of the Earth's, not its own 0.0057.
const GRAVITY = 1.62 / 9.81;
const LEAP = Math.sqrt( GRAVITY );
// Mars from Phobos: 3,389.5 km across its middle, 9,378 km off, so 42° across.
const MARS_ACROSS = 2 * Math.asin( 3389.5 / 9378 ) * 180 / Math.PI;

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

// The globe, with the Supporter Pass on for testing (?pro=1: Phobos is a supporter's world) unless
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

async function toPhobos( page ) {

	await pickWorld( page, 'phobos' );
	await page.waitForFunction( () => window.drive.world === 'phobos', null, { timeout: 90000 } );
	await flown( page );

}

// Dropped in at `spot` (one of PHOBOS_PLACES) from the globe, and driving.
async function dropIn( page, spot ) {

	if ( await page.evaluate( () => window.drive.mode ) !== 'globe' ) {

		await page.keyboard.press( 'KeyM' );
		await page.waitForFunction( () => window.drive.mode === 'globe', null, { timeout: 30000 } );
		await flown( page );

	}

	await page.evaluate( spot => window.drive.dropIn( spot ), spot );
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 180000 } );
	// (A frame or two for the sky to be placed.)
	await page.waitForTimeout( 1500 );

}

// Mars in the sky from where the car is: shown or not, how high (degrees over the level ground of
// the scene, whose Y is up where the car is) and how big (degrees across).
const marsSeen = page => page.evaluate( () => {

	const { camera, bodies: { phobos } } = window.drive;
	const mars = phobos.inSky;
	const eye = camera.getWorldPosition( camera.position.clone() );
	const to = mars.position.clone().sub( eye );
	const distance = to.length();
	return {
		name: mars.name, shown: mars.visible,
		high: Math.asin( to.y / distance ) * 180 / Math.PI,
		across: 2 * Math.asin( mars.scale.x / distance ) * 180 / Math.PI,
		round: Math.abs( mars.scale.x - mars.scale.y ) < 1e-6 * mars.scale.x && Math.abs( mars.scale.x - mars.scale.z ) < 1e-6 * mars.scale.x,
	};

} );

// For a picture of Mars in the sky: the car turned to face it, and the chase camera tipped up `up`
// degrees from level (the car low in the picture, Mars over it), until `look( page, null )`.
async function lookAtMars( page, up ) {

	await page.evaluate( up => {

		const { driver: d, camera, bodies: { phobos } } = window.drive;
		const eye = camera.getWorldPosition( camera.position.clone() );
		const to = phobos.inSky.position.clone().sub( eye );
		// (Forward is ( - sin h, 0, cos h ): drive.js's placeCamera.)
		const heading = ( Math.atan2( - to.x, to.z ) * 180 / Math.PI + 360 ) % 360;
		Object.assign( d, { heading, course: heading, view: heading, speed: 0 } );
		d.placeCameraPlain ??= d.placeCamera;
		if ( up === null ) {

			d.placeCamera = d.placeCameraPlain;
			return;

		}

		d.placeCamera = function ( dt ) {

			this.placeCameraPlain( dt );
			const rad = this.heading * Math.PI / 180;
			const lift = up * Math.PI / 180;
			const at = this.camera.position.clone();
			at.x += - Math.sin( rad ) * Math.cos( lift ) * 10;
			at.z += Math.cos( rad ) * Math.cos( lift ) * 10;
			at.y += Math.sin( lift ) * 10;
			this.camera.lookAt( at );

		};

	}, up );
	await page.waitForTimeout( 2500 );

}

describe( 'World Drive\'s Phobos without the Supporter Pass', () => {

	test( 'picking Phobos opens the Supporter Pass\'s sheet, and the game stays on the Earth with nothing of Phobos\'s fetched', async () => {

		const page = await newPage();
		try {

			await openGlobe( page, '/', { pro: false } );
			await openWorlds( page );
			await page.locator( radio( 'phobos' ) ).click();
			// A click on a world drives there at once; if its sheet is shown instead, its Drive.
			if ( await page.evaluate( () => document.querySelector( '#orrery' ).open ) ) {

				const drive = page.locator( `${ ORRERY } .orrery-drive` );
				await drive.waitFor();
				assert.match( await drive.textContent(), /^⭐ Drive on Phobos/ );
				await drive.click();

			}

			await page.locator( 'dialog#pass[open]' ).waitFor( { timeout: 30000 } );
			assert.equal( await page.evaluate( () => window.drive.world ), 'earth' );
			assert.equal( await worldShown( page ), 'earth' );
			assert.deepEqual( page.worlds, [], 'nothing of Phobos\'s fetched' );
			assert.deepEqual( page.errors, [] );
			assert.deepEqual( page.outside, [] );

		} finally {

			await page.context().close();

		}

	} );

} );

describe( 'World Drive on Phobos', () => {

	let page;

	before( async () => {

		page = await newPage();
		page.posts = [];
		await page.addInitScript( () => {

			window.worldDriveStatsTest = { visit: 'v1.phobos-stats-test' };

		} );
		await page.route( `${ BASE }/api/stats`, route => {

			page.posts.push( JSON.parse( route.request().postData() ) );
			route.fulfill( { status: 204 } );

		} );

	} );

	after( () => page?.context().close() );

	test( 'the globe turns to Phobos: its spots and words, its two files fetched only now, its credit alone, no glow and no sky over it from space', async () => {

		await openGlobe( page );
		assert.deepEqual( page.worlds, [], 'nothing of the other worlds\' is fetched on the Earth' );
		assert.equal( await worldShown( page ), 'earth' );

		await toPhobos( page );
		assert.deepEqual( [ ...page.worlds ].sort(), [ '/phobos/colour.webp', '/phobos/height.bin' ], 'Phobos\'s files, and no other world\'s' );
		assert.equal( await worldShown( page ), 'phobos' );
		assert.equal( await page.locator( OPENER ).getAttribute( 'aria-label' ), 'Change world. On Phobos now' );
		assert.equal( await page.evaluate( () => document.body.dataset.world ), 'phobos' );
		assert.deepEqual( await names( page ), PHOBOS_SPOTS.map( spot => spot.name ) );
		assert.equal( await page.locator( '#globe-ui .tagline' ).textContent(), 'Pick anywhere on Phobos. Drop in. Drive.' );
		assert.equal( await page.locator( '#globe-ui .search input' ).getAttribute( 'placeholder' ), 'A crater, or lat, lon' );
		assert.equal( await page.locator( '#globe-ui .osm' ).isVisible(), false );
		await page.locator( '#phobos-credit' ).waitFor();
		assert.equal( await page.locator( '#phobos-credit' ).textContent(), WORLDS.phobos.credit );
		for ( const other of [ 'moon', 'mars', 'vesta', 'ceres', 'mercury', 'venus' ] ) assert.equal( await page.locator( `#${ other }-credit` ).isVisible(), false, other );
		const globe = await page.evaluate( () => {

			const { globe, bodies: { phobos, ...others }, scene } = window.drive;
			return {
				body: globe.earth === phobos.group, surface: globe.surface === phobos.terrain, stars: scene.background === phobos.stars,
				drawn: phobos.stats().drawn, others: Object.values( others ).some( body => body.group.visible ), earthShown: scene.getObjectByName( 'test-globe' ).visible,
				altitude: globe.altitude(), sky: !! phobos.sky?.visible, mars: phobos.inSky.visible,
			};

		} );
		assert.ok( globe.altitude > WORLDS.phobos.radius * 0.5 && globe.altitude < WORLDS.phobos.radius * 6, JSON.stringify( globe ) );
		// From space: the stars, no sky of its own, and Mars not hung in front of the globe.
		assert.deepEqual( { ...globe, drawn: globe.drawn > 0, altitude: 0 }, { body: true, surface: true, stars: true, drawn: true, others: false, earthShown: false, altitude: 0, sky: false, mars: false }, JSON.stringify( globe ) );
		assert.deepEqual( page.outside, [] );
		await shot( page, 'phobos-1-globe' );

	} );

	test( 'its own search: craters, Under Mars, the lowest place, coordinates, and nothing asked of anyone', async () => {

		const search = page.locator( '#globe-ui .search input' );
		await search.fill( 'Stickney' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Stickney' ] );
		await search.fill( 'Limtoc' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Limtoc' ] );
		await search.fill( 'Sub-Mars point' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Under Mars' ] );
		await search.fill( 'lowest' );
		await search.press( 'Enter' );
		assert.deepEqual( await results( page ), [ 'Phobos\'s lowest ground' ] );
		await search.fill( 'Gotham' );
		await search.press( 'Enter' );
		assert.match( await page.locator( '#globe-ui .search-status' ).textContent(), /Nothing found for "Gotham"\. Try a crater \(Stickney, Hall, Gulliver\)/ );

		// Coordinates are Phobos's: pinned there, by Hall, its ground nearest its middle.
		await search.fill( `${ LOWEST.lat }, ${ LOWEST.lon }` );
		await search.press( 'Enter' );
		await flown( page );
		assert.equal( await page.locator( '.pin-card .coords' ).textContent(), 'Phobos coordinates · 84.1900° S, 175.1900° W' );
		const pin = await page.evaluate( () => window.drive.panel.pinned );
		assert.equal( pin.world, 'phobos' );
		// Its height, worked out rather than looked for: kilometres under its sphere.
		assert.ok( pin.height < - 1500 && pin.height > WORLDS.phobos.lowest, JSON.stringify( pin ) );
		assert.deepEqual( page.outside, [] );

	} );

	test( 'dropped in under Mars: on its ground, the Moon\'s gravity, Mars overhead and 42° across, no sky or water, its credit', async () => {

		await page.locator( '#globe-ui .spots button', { hasText: UNDER.name } ).click();
		await flown( page );
		assert.equal( await page.locator( '.pin-card .name' ).textContent(), 'Under Mars' );
		await page.locator( '.pin-card .go' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 180000 } );
		await page.waitForTimeout( 1500 );
		const here = await page.evaluate( () => {

			const { driver: d, ground, water, sea, scene, bodies: { phobos }, place, pads, entry } = window.drive;
			const under = ground.heightAt( - d.east, d.north, d.y + 30, 60 );
			return {
				world: window.drive.world, place: place.world, name: entry.state.name,
				gravity: d.gravity, water: d.water, none: water.none, sea: sea.shown,
				above: d.y - under, stars: scene.background === phobos.stars, sky: !! phobos.sky?.visible, rules: pads.rules.tilt,
				dust: d.dust, ceiling: d.planeCeiling, top: d.planeTop,
				grounds: ground.getColliders().map( o => o.name ),
			};

		} );
		assert.ok( Math.abs( here.gravity - GRAVITY ) < 1e-6, JSON.stringify( here ) );
		assert.ok( Math.abs( here.gravity - WORLDS.phobos.gravity ) < 1e-9, JSON.stringify( here ) );
		assert.ok( Math.abs( here.above ) < 0.3, JSON.stringify( here ) );
		// The stars by day (no air), the Moon's rules for boost pads, its dark grey dust, its plane held
		// low and slow (WORLDS.phobos.plane: under its orbital speed in the game's gravity).
		assert.deepEqual( { ...here, gravity: 0, above: 0 }, {
			world: 'phobos', place: 'phobos', name: 'Go-kart', gravity: 0, water: null, none: true, sea: false,
			above: 0, stars: true, sky: false, rules: 0.9, dust: 0x6a625a, ceiling: WORLDS.phobos.plane.ceiling, top: WORLDS.phobos.plane.top,
			grounds: [ 'phobos-terrain', 'hardware-colliders', 'boulder-colliders', 'home-garage-colliders', 'moon-base-colliders', 'arena-colliders', 'ball-arena-colliders' ],
		} );
		const mars = await marsSeen( page );
		assert.equal( mars.name, 'mars-in-the-sky' );
		assert.equal( mars.shown, true );
		// Straight overhead (Phobos's ground is lumpy, so not quite), and as big as it really looks.
		assert.ok( mars.high > 75, JSON.stringify( mars ) );
		assert.ok( Math.abs( mars.across - MARS_ACROSS ) < 0.5 && mars.round, JSON.stringify( mars ) );
		assert.equal( await page.locator( '#attribution' ).isVisible(), false );
		assert.equal( await page.locator( '#phobos-credit' ).isVisible(), true );
		assert.equal( await page.locator( '#drive-ui .place' ).textContent(), 'Under Mars' );
		await page.evaluate( () => window.drive.stats.post() );
		const posted = page.posts.find( post => post.places );
		assert.deepEqual( posted?.places, [ cellOf( 'phobos', UNDER.lat, UNDER.lon ) ], JSON.stringify( page.posts ) );
		assert.match( posted.places[ 0 ], /^phobos:\d+:\d+$/ );
		assert.equal( posted.counts[ 'dropin:phobos' ], 1 );
		assert.equal( posted.counts[ 'world:phobos' ], 1 );

		await shot( page, 'phobos-2-under-mars' );
		await lookAtMars( page, 60 );
		await shot( page, 'phobos-2-under-mars-looking-up' );
		await lookAtMars( page, null );
		assert.deepEqual( page.errors, [] );

	} );

	test( 'a hop goes as high as on the Earth and stays up as long as on the Moon, and isn\'t big air', async () => {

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
			for ( ; i < 1800; i ++ ) {

				d.update( 1 / 60 );
				top = Math.max( top, d.y );
				if ( i > 10 && d.grounded && ! d.air ) break;

			}

			return { speed, high: top - start.y, time: i / 60, landed: d.grounded, scored: d.score - start.score };

		} );
		assert.ok( Math.abs( hop.speed - HOP.speed * LEAP ) < 1e-6, JSON.stringify( hop ) );
		assert.ok( hop.high > HOP.high * 0.7 && hop.high < HOP.high * 1.3, JSON.stringify( hop ) );
		const times = hop.time / ( HOP.time / LEAP );
		assert.ok( times > 0.75 && times < 1.3, `${ times.toFixed( 2 ) } of what it should be: ${ JSON.stringify( hop ) }` );
		assert.equal( hop.landed, true, JSON.stringify( hop ) );

	} );

	test( 'driven past WORLDS.phobos.recentre, the frame follows the car: nothing jumps, its speed carried', async () => {

		const most = WORLDS.phobos.recentre;
		assert.equal( most, 150 );
		assert.equal( await page.evaluate( () => window.drive.recentring ), most );
		const before = await page.evaluate( () => window.drive.recentres );
		const placed = await page.evaluate( z => {

			const { ground, moveCar, driver } = window.drive;
			const ok = moveCar( { local: { x: 0, y: ground.heightAt( 0, z ), z }, heading: 0 } );
			Object.assign( driver, { speed: 12, course: 0, view: 0 } );
			return { ok, recentres: window.drive.recentres };

		}, most - 8 );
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
		const [ last, next ] = [ frames[ at - 1 ], frames[ at ] ];
		assert.ok( last.off > most - 5, JSON.stringify( last ) );
		assert.ok( next.off < 6, JSON.stringify( next ) );
		const moved = Math.hypot( ...last.at.map( ( v, i ) => v - next.at[ i ] ) );
		assert.ok( moved < 5, `${ moved } m: ${ JSON.stringify( [ last, next ] ) }` );
		assert.ok( Math.abs( next.speed - last.speed ) < 1.5 && next.speed > 5, JSON.stringify( [ last, next ] ) );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'driving' );
		assert.deepEqual( page.errors, [] );

	} );

	test( 'in Stickney Mars hangs about 49° from overhead; on the far side it\'s under the ground', async () => {

		const stickney = place( 'stickney' );
		await dropIn( page, stickney );
		const there = await marsSeen( page );
		assert.equal( there.shown, true );
		// 41° up on a sphere; Stickney's floor is tipped, so give or take.
		assert.ok( there.high > 20 && there.high < 65, JSON.stringify( there ) );
		await shot( page, 'phobos-3-stickney' );
		await lookAtMars( page, 25 );
		await shot( page, 'phobos-3-stickney-mars' );
		await lookAtMars( page, null );

		await dropIn( page, place( 'anti-mars' ) );
		const far = await marsSeen( page );
		assert.ok( far.high < - 60, JSON.stringify( far ) );
		await shot( page, 'phobos-4-far-side' );
		// Looking up the way Mars is (straight down through Phobos): only stars.
		await lookAtMars( page, 25 );
		await shot( page, 'phobos-4-far-side-looking-up' );
		await lookAtMars( page, null );
		assert.deepEqual( page.errors, [] );

	} );

	test( 'drop-ins by the poles reach driving: Grildrig, Hall, the south pole', async () => {

		for ( const id of [ 'grildrig', 'hall', 'south-pole' ] ) {

			const spot = place( id );
			await dropIn( page, spot );
			const here = await page.evaluate( () => {

				const { driver: d, ground } = window.drive;
				return { above: d.y - ground.heightAt( - d.east, d.north, d.y + 30, 60 ), name: document.querySelector( '#drive-ui .place' ).textContent };

			} );
			assert.ok( Math.abs( here.above ) < 0.5, `${ id }: ${ JSON.stringify( here ) }` );
			assert.equal( here.name, spot.name, id );

		}

		await shot( page, 'phobos-5-south-pole' );
		assert.deepEqual( page.errors, [] );

	} );

	test( 'M goes back to Phobos\'s globe, its recent places its own; then on to the Earth, Phobos let go of', async () => {

		await page.keyboard.press( 'KeyM' );
		await page.waitForFunction( () => window.drive.mode === 'globe', null, { timeout: 30000 } );
		await flown( page );
		assert.equal( await page.evaluate( () => window.drive.world ), 'phobos' );
		assert.equal( await worldShown( page ), 'phobos' );
		const recent = await page.locator( '#globe-ui .recent button b' ).allTextContents();
		assert.ok( recent.includes( 'Under Mars' ), JSON.stringify( recent ) );
		assert.deepEqual( await page.evaluate( () => [
			localStorage.getItem( 'world-drive.recent' ), localStorage.getItem( 'world-drive.recent-venus' ), localStorage.getItem( 'world-drive.recent-mars' ),
		] ), [ null, null, null ], 'the other worlds\' recent places are untouched' );
		assert.equal( await page.evaluate( () => window.drive.bodies.phobos.inSky.visible ), false );

		await pickWorld( page, 'earth' );
		await page.waitForFunction( () => window.drive.world === 'earth', null, { timeout: 30000 } );
		await flown( page );
		const earth = await page.evaluate( () => {

			const { globe, bodies, scene } = window.drive;
			return { body: globe.earth === scene.getObjectByName( 'test-globe' ), others: Object.values( bodies ).some( body => body.group.visible ), shown: scene.getObjectByName( 'test-globe' ).visible, world: document.body.dataset.world, drawn: bodies.phobos.stats().drawn };

		} );
		assert.deepEqual( earth, { body: true, others: false, shown: true, world: 'earth', drawn: 0 } );
		assert.deepEqual( await names( page ), SPOTS.map( spot => spot.name ) );
		assert.equal( await page.locator( '#phobos-credit' ).isVisible(), false );

		// And driving on the Earth is as it was: its gravity, its plane's own ceiling and speed.
		await page.evaluate( () => window.drive.dropIn( { name: 'Test pad', lat: 46.5725, lon: 8.4153 } ) );
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 60000 } );
		assert.deepEqual( await page.evaluate( () => {

			const { driver: d, water } = window.drive;
			return { gravity: d.gravity, water: d.water === water, ceiling: d.planeCeiling, top: d.planeTop };

		} ), { gravity: 1, water: true, ceiling: null, top: null } );
		assert.deepEqual( page.errors, [] );
		assert.deepEqual( page.outside, [] );

	} );

} );

describe( 'World Drive\'s Phobos, by a link and from the keyboard', () => {

	test( '?spot=phobos-stickney opens Phobos\'s globe pinned on Stickney; ?at= with world=phobos pins a spot there', async () => {

		const page = await newPage();
		try {

			await openGlobe( page, '/?spot=phobos-stickney' );
			await page.waitForFunction( () => window.drive.world === 'phobos' && window.drive.panel.pinned?.id === 'phobos-stickney', null, { timeout: 90000 } );
			await flown( page );
			assert.equal( await page.locator( '.pin-card .name' ).textContent(), 'Stickney' );
			assert.equal( await worldShown( page ), 'phobos' );
			assert.equal( new URL( page.url() ).searchParams.get( 'spot' ), null );

			await openGlobe( page, '/?at=19,129&world=phobos&name=Plain' );
			await page.waitForFunction( () => window.drive.world === 'phobos' && window.drive.panel.pinned?.name === 'Plain', null, { timeout: 90000 } );
			await flown( page );
			assert.equal( await page.evaluate( () => window.drive.panel.pinned.world ), 'phobos' );
			assert.equal( await page.locator( '.pin-card .name' ).textContent(), 'Plain' );
			assert.equal( await page.locator( '.pin-card .coords' ).textContent(), 'Phobos · 19.0000° N, 129.0000° E' );
			assert.deepEqual( page.worlds.filter( path => ! path.startsWith( '/phobos/' ) ), [], 'no other world\'s files' );
			assert.deepEqual( page.errors, [] );
			assert.deepEqual( page.outside, [] );

		} finally {

			await page.context().close();

		}

	} );

	test( 'the worlds: Phobos the eighth of the ten radios, left from the Earth round past Charon and Pluto to it, its sheet saying both gravities, and Enter drives there', async () => {

		const page = await newPage();
		try {

			await openGlobe( page );
			await page.locator( OPENER ).focus();
			await page.keyboard.press( 'Enter' );
			await page.locator( '#orrery[open] .orrery-worlds [role=radio]' ).first().waitFor( { timeout: 60000 } );
			assert.deepEqual( await page.locator( '#orrery .orrery-worlds [role=radio]' ).evaluateAll( buttons => buttons.map( b => b.dataset.world ) ), [ 'earth', 'moon', 'mars', 'vesta', 'ceres', 'mercury', 'venus', 'phobos', 'pluto', 'charon', 'enceladus', 'deimos', 'bennu' ] );
			assert.equal( await page.locator( '#orrery .orrery-worlds [role=radio][data-world="phobos"] .orrery-name' ).textContent(), 'Phobos' );
			assert.equal( await page.locator( '#orrery .orrery-others [data-body="phobos"]' ).count(), 0 );
			const tabs = () => page.locator( '#orrery .orrery-worlds [role=radio]' ).evaluateAll( buttons => buttons.map( b => b.tabIndex ) );
			await page.waitForFunction( () => document.activeElement?.dataset.world === 'earth' );
			assert.deepEqual( await tabs(), [ 0, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1, - 1 ] );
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
			assert.deepEqual( await tabs(), [ - 1, - 1, - 1, - 1, - 1, - 1, - 1, 0, - 1, - 1, - 1, - 1, - 1 ] );
			await page.waitForFunction( () => ! document.querySelector( '#orrery .orrery-sheet' ).hidden );
			assert.equal( await page.locator( '#orrery-sheet-name' ).textContent(), 'Phobos' );
			// Its own gravity, far too weak to drive in, and the Moon's that it's driven in.
			const sheet = await page.locator( '#orrery .orrery-sheet' ).textContent();
			assert.match( sheet, /Its own gravity is only 0\.0057 m\/s²: anything faster than about 41 km\/h would fly off it for good\. You drive it in the Moon's, 1\.62 m\/s²\./ );
			assert.equal( await page.evaluate( () => window.drive.world ), 'earth' );
			assert.deepEqual( page.worlds.filter( path => ! path.startsWith( '/orrery/' ) ), [], 'nothing of Phobos\'s ground fetched for its sheet' );
			await page.keyboard.press( 'Enter' );
			await page.waitForFunction( () => window.drive.world === 'phobos', null, { timeout: 90000 } );
			assert.equal( await page.evaluate( () => document.querySelector( '#orrery' ).open ), false );
			assert.equal( await page.locator( OPENER ).getAttribute( 'aria-label' ), 'Change world. On Phobos now' );
			assert.deepEqual( page.errors, [] );

		} finally {

			await page.context().close();

		}

	} );

} );
