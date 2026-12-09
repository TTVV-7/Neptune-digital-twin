// npm run test:drive-rocket: World Drive's rocket mode (src/drive-app/rocket.js, rocket-rules.js,
// rocket.css; main.js's launchRocket and openRocket; docs/world-drive.md, "Rocket mode"). Its numbers
// (distances, each trip's length, the belt), then in a real browser on the Vite dev server with no
// Maps key: the orrery's Fly there on Mars's sheet launching from the Earth's globe, the flight's
// HUD over the hidden globe, the booster speeding it up, and it landing as a drop-in at one of
// Mars's first spots; Esc giving up (back on the Earth's globe, nothing left over); a Supporter Pass
// world without the pass opening the pass's sheet instead; the pause menu's rocket opening the
// picker (every other world, the pass ones locked; Not now staying paused); and a phone held upright:
// the HUD in view and BOOST big enough to tap. Every request that isn't to the local server is
// blocked.
//
// Needs Playwright with Chromium, as test-drive-ui.mjs does. TEST_VITE_PORT picks the port;
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { MARS_SPOTS } from '../src/drive-app/mars-places.js';
import { BELT, PLACES, TRIP, crossesBelt, destinations, distanceKm, kmText, speedText, tripSeconds } from '../src/drive-app/rocket-rules.js';
import { PASS_WORLDS, WORLD_IDS } from '../src/drive-app/worlds.js';
import { startVite } from './worker-harness.mjs';
import { openWorlds, showSheet } from './worlds-ui.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5641;
const SHOTS = process.env.TEST_SCREENSHOTS;
const BASE = `http://127.0.0.1:${ PORT }`;

describe( 'Rocket mode\'s numbers (rocket-rules.js)', () => {

	test( 'every world has a place, and every pair a distance and a trip in range', () => {

		for ( const id of WORLD_IDS ) assert.ok( PLACES[ id ], `${ id } has no place` );
		for ( const a of WORLD_IDS ) for ( const b of WORLD_IDS ) {

			if ( a === b ) {

				assert.equal( distanceKm( a, b ), 0 );
				continue;

			}

			assert.ok( distanceKm( a, b ) > 0, `${ a } to ${ b }` );
			assert.equal( distanceKm( a, b ), distanceKm( b, a ) );
			const seconds = tripSeconds( a, b );
			assert.ok( seconds >= TRIP.short && seconds <= TRIP.long, `${ a } to ${ b }: ${ seconds } s` );

		}

	} );

	test( 'the Moon is the quick hop, Mars longer, Pluto the longest', () => {

		assert.equal( distanceKm( 'earth', 'moon' ), 384400 );
		assert.equal( tripSeconds( 'earth', 'moon' ), TRIP.short );
		assert.ok( tripSeconds( 'earth', 'mars' ) > tripSeconds( 'earth', 'moon' ) + 8 );
		assert.ok( tripSeconds( 'earth', 'pluto' ) > tripSeconds( 'earth', 'mars' ) );
		assert.ok( tripSeconds( 'earth', 'pluto' ) < TRIP.long );
		// A moon and its planet: by how far out it goes, not their distance from the Sun.
		assert.equal( distanceKm( 'mars', 'phobos' ), 9376 );
		assert.equal( distanceKm( 'pluto', 'charon' ), 19591 );

	} );

	test( 'the asteroid belt is crossed going out past Mars, not to the inner worlds', () => {

		assert.deepEqual( BELT, [ 2.1, 3.3 ] );
		for ( const id of [ 'vesta', 'ceres', 'pluto', 'charon', 'enceladus' ] ) assert.ok( crossesBelt( 'earth', id ), id );
		for ( const id of [ 'moon', 'mars', 'phobos', 'mercury', 'venus' ] ) assert.ok( ! crossesBelt( 'earth', id ), id );
		assert.ok( crossesBelt( 'vesta', 'ceres' ) );

	} );

	test( 'destinations: every other world, the pass ones locked without the pass', () => {

		const free = destinations( 'earth' );
		assert.equal( free.length, WORLD_IDS.length - 1 );
		assert.ok( ! free.some( world => world.id === 'earth' ) );
		for ( const world of free ) assert.equal( world.locked, PASS_WORLDS.includes( world.id ), world.id );
		assert.ok( destinations( 'earth', { pro: true } ).every( world => ! world.locked ) );

	} );

	test( 'the HUD\'s words', () => {

		assert.equal( kmText( 384400 ), '384,400 km' );
		assert.equal( kmText( 77.8e6 ), '77.8 million km' );
		assert.equal( kmText( 5.76e9 ), '5.8 billion km' );
		assert.equal( speedText( 1000 ), '1,000 km/s' );
		assert.equal( speedText( 299792 * 12.4 ), '12× light speed' );

	} );

} );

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

const json = ( route, body, status = 200 ) => route.fulfill( { status, contentType: 'application/json', body: JSON.stringify( body ) } );
const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } ) : null;

// On the test pad's globe (the Earth), past the Worker's "maps are resting" notice, signed out (or a
// supporter), with the go-kart picked and its counts posted to page.stats.
async function testPad( { viewport = { width: 1000, height: 620 }, touch = false, supporter = false } = {} ) {

	const context = await browser.newContext( { viewport, hasTouch: touch, isMobile: touch } );
	await context.addInitScript( () => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );

	} );
	const page = await context.newPage();
	page.errors = [];
	page.stats = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.route( `${ BASE }/api/config`, route => json( route, { turnstileSiteKey: '1x00000000000000000000AA', mapsOn: false } ) );
	await page.route( `${ BASE }/api/me`, route => json( route, { signedIn: false, supporter: false } ) );
	await page.route( `${ BASE }/api/stats`, route => {

		try {

			page.stats.push( JSON.parse( route.request().postData() ?? 'null' ) );

		} catch {}

		route.fulfill( { status: 204 } );

	} );
	// (A supporter: ?pro=1, which pro.js takes on this computer only.)
	await page.goto( `${ BASE }/${ supporter ? '?pro=1' : '' }` );
	await page.locator( '#notice button', { hasText: 'Drive the test pad' } ).click();
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	return page;

}

const flying = page => page.waitForFunction( () => window.drive.rocket && document.querySelector( '.rocket-hud' ), null, { timeout: 30000 } );
const phase = page => page.evaluate( () => window.drive.rocket?.phase ?? null );

describe( 'Rocket mode in the page', () => {

	test( 'Fly there on Mars\'s sheet: a flight from the Earth, landing on Mars as a drop-in', async () => {

		const page = await testPad();
		await openWorlds( page );
		await showSheet( page, 'mars' );
		const fly = page.locator( '#orrery .orrery-rocket' );
		assert.equal( await fly.textContent(), '🚀 Fly there' );
		await fly.click();
		await flying( page );
		assert.equal( await page.evaluate( () => document.querySelector( '#orrery' ).open ), false );
		assert.equal( await page.locator( '.rocket-route' ).textContent(), 'Earth → Mars' );
		assert.equal( await page.evaluate( () => document.body.dataset.rocket ), 'on' );
		assert.equal( await page.locator( '#globe-ui' ).evaluate( el => getComputedStyle( el ).visibility ), 'hidden' );
		assert.equal( await phase( page ), 'launch' );
		await shot( page, 'rocket-launch' );
		await page.waitForFunction( () => window.drive.rocket?.phase === 'trip', null, { timeout: 30000 } );

		// The booster: held, the trip goes faster than without it.
		const rate = async keys => {

			for ( const key of keys ) await page.keyboard.down( key );
			const before = await page.evaluate( () => [ window.drive.rocket.progress, performance.now() ] );
			await page.waitForTimeout( 1200 );
			const now = await page.evaluate( () => [ window.drive.rocket.progress, performance.now() ] );
			for ( const key of keys ) await page.keyboard.up( key );
			return ( now[ 0 ] - before[ 0 ] ) / ( now[ 1 ] - before[ 1 ] );

		};

		const plain = await rate( [] );
		const boosted = await rate( [ 'ShiftLeft' ] );
		assert.ok( plain > 0, 'the trip goes on' );
		assert.ok( boosted > plain * 1.05, `boosted ${ boosted } vs ${ plain }` );
		await shot( page, 'rocket-trip' );

		// (The rest of the trip, as if flown.)
		await page.evaluate( () => window.drive.rocket.skip() );
		await page.waitForFunction( () => ! window.drive.rocket, null, { timeout: 30000 } );
		await page.waitForFunction( () => window.drive.world === 'mars' && [ 'dropping', 'driving' ].includes( window.drive.mode ), null, { timeout: 60000 } );
		const spots = MARS_SPOTS.slice( 0, 4 ).map( spot => spot.name );
		const place = await page.evaluate( () => window.drive.place?.name );
		assert.ok( spots.includes( place ), `${ place } is one of ${ spots }` );
		await page.waitForFunction( () => ! document.querySelector( '.rocket-hud' ) && ! document.body.dataset.rocket, null, { timeout: 20000 } );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'Esc gives up: back on the Earth\'s globe, nothing of the flight left', async () => {

		const page = await testPad();
		assert.equal( await page.evaluate( () => window.drive.launchRocket( 'moon' ) ), true );
		await flying( page );
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => ! window.drive.rocket && ! document.querySelector( '.rocket-hud' ), null, { timeout: 20000 } );
		assert.equal( await page.evaluate( () => window.drive.world ), 'earth' );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'globe' );
		assert.equal( await page.locator( '#globe-ui' ).evaluate( el => getComputedStyle( el ).visibility ), 'visible' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'a Supporter Pass world without the pass: the pass\'s sheet, no flight; with it, a flight', async () => {

		const page = await testPad();
		assert.equal( await page.evaluate( () => window.drive.launchRocket( 'venus' ) ), false );
		await page.locator( '#pass[open]' ).waitFor( { timeout: 10000 } );
		assert.match( await page.locator( '#pass .why' ).textContent(), /Venus is for supporters/ );
		assert.equal( await page.evaluate( () => window.drive.rocket ), null );
		await page.context().close();

		const supporter = await testPad( { supporter: true } );
		assert.equal( await supporter.evaluate( () => window.drive.launchRocket( 'venus' ) ), true );
		await flying( supporter );
		assert.equal( await supporter.locator( '.rocket-route' ).textContent(), 'Earth → Venus' );
		await supporter.context().close();

	} );

	test( 'the pause menu\'s rocket: the picker, every other world, Not now staying paused', async () => {

		const page = await testPad();
		// Driving first (on the Moon, by rocket: the test pad has no Earth to drive).
		await page.evaluate( () => window.drive.launchRocket( 'moon' ) );
		await flying( page );
		await page.evaluate( () => window.drive.rocket.skip() );
		await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.world === 'moon', null, { timeout: 90000 } );
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => window.drive.mode === 'paused' );
		await page.locator( '#pause .rocket-open' ).click();
		await page.locator( 'dialog.rocket-pick[open]' ).waitFor();
		const worlds = await page.locator( '.rocket-pick-world' ).evaluateAll( buttons => buttons.map( b => [ b.dataset.world, b.classList.contains( 'locked' ) ] ) );
		assert.equal( worlds.length, WORLD_IDS.length - 1 );
		assert.ok( ! worlds.some( ( [ id ] ) => id === 'moon' ) );
		for ( const [ id, locked ] of worlds ) assert.equal( locked, PASS_WORLDS.includes( id ), id );
		// Nearest first: the Earth.
		assert.equal( worlds[ 0 ][ 0 ], 'earth' );
		await shot( page, 'rocket-picker' );
		await page.locator( '.rocket-pick-cancel' ).click();
		await page.waitForFunction( () => ! document.querySelector( 'dialog.rocket-pick' ) && ! window.drive.rocketPicker );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'paused' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'from driving: the 🚀 button, the car taking off from the ground, then the flight with no launch of its own', async () => {

		const page = await testPad();
		await page.evaluate( () => window.drive.launchRocket( 'moon' ) );
		await flying( page );
		await page.evaluate( () => window.drive.rocket.skip() );
		await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.world === 'moon', null, { timeout: 90000 } );
		const button = page.locator( '#drive-ui .rocket-launch' );
		await button.waitFor( { state: 'visible', timeout: 10000 } );
		const box = await button.boundingBox();
		assert.ok( box.height >= 44, 'big enough to tap' );
		await button.click();
		await page.locator( 'dialog.rocket-pick[open] [data-world="mars"]' ).click();
		// The car going up from where it was, with no flight yet.
		const up = () => page.evaluate( () => {

			const { camera } = window.drive;
			const pivot = window.drive.driver.entry?.pivot ?? window.drive.models.entries.at( -1 )?.pivot;
			return pivot ? pivot.getWorldPosition( camera.position.clone() ).length() : null;

		} );
		await page.waitForFunction( () => document.body.dataset.rocket === 'on' && ! window.drive.rocket );
		const before = await up();
		await page.waitForTimeout( 1500 );
		const after = await up();
		assert.ok( before !== null && after > before + 5, `it rose: ${ before } to ${ after }` );
		await shot( page, 'rocket-liftoff' );
		await page.waitForFunction( () => window.drive.rocket, null, { timeout: 30000 } );
		assert.equal( await phase( page ), 'trip', 'no launch of its own' );
		assert.equal( await page.locator( '.rocket-route' ).textContent(), 'Moon → Mars' );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'globe' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'a phone held upright: the HUD in view, BOOST big enough, no sideways scroll', async () => {

		const page = await testPad( { viewport: { width: 360, height: 640 }, touch: true } );
		await page.evaluate( () => window.drive.launchRocket( 'mars' ) );
		await flying( page );
		const boost = await page.locator( '.rocket-boost' ).boundingBox();
		assert.ok( boost && boost.width >= 44 && boost.height >= 44 );
		const abort = await page.locator( '.rocket-abort' ).boundingBox();
		assert.ok( abort && abort.width >= 44 && abort.height >= 44 );
		const top = await page.locator( '.rocket-top' ).boundingBox();
		assert.ok( top.x >= 0 && top.x + top.width <= 360, JSON.stringify( top ) );
		assert.ok( top.x + top.width <= abort.x, 'the route clears the ✕' );
		assert.equal( await page.evaluate( () => document.documentElement.scrollWidth <= window.innerWidth ), true );
		await page.waitForFunction( () => window.drive.rocket?.phase === 'trip', null, { timeout: 30000 } );
		await shot( page, 'rocket-phone' );
		await page.context().close();

	} );

} );
