// npm run test:drive-finds-ui: the Discoveries (src/drive-app/finds.js, docs/world-drive.md,
// "Discoveries") in a real browser, on the Vite dev server with no Maps key: on the Moon's globe its
// finds are pins (gold, cyan once found); a drop-in on Tranquility Base from the search starts the car
// about 1.3 km out, facing it; driving in to it (the frames' positions stepped toward it, under a
// live room's TELEPORT a step, through finds.update as main.js calls it each frame) opens its card,
// with its name, what you're looking at and its height in the map; the book says 1 / 21, the orrery's
// sheet "1 / 21 discovered" and the Moon's data line; while driving the pointer names the nearest one
// not yet found however far it is; a plane's pass 500 m over one collects it; and a reload keeps them.
// Every request that isn't to the local server is blocked.
//
// Uses the hooks main.js gives the tests: window.drive.finds (createFinds') and window.drive.carLatLon
// ({ lat, lon, above } of the car, or null). Needs Playwright with Chromium, as test-drive-ui.mjs
// does. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { FINDS_ON } from '../src/drive-app/finds-data.js';
import { APPROACH, bearing, destination, distance, placeOf } from '../src/drive-app/finds-rules.js';
import { TELEPORT } from '../src/drive-app/live-protocol.js';
import { WORLDS } from '../src/drive-app/worlds.js';
import { startVite } from './worker-harness.mjs';
import { pickWorld, openWorlds, showSheet } from './worlds-ui.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5583;
const SHOTS = process.env.TEST_SCREENSHOTS;
const BASE = `http://127.0.0.1:${ PORT }`;
const R = WORLDS.moon.radius;
const BASE_ID = 'moon-apollo-11';
const STEP = TELEPORT - 10;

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

const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } ) : null;
const flown = page => page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );

describe( 'World Drive Discoveries', () => {

	let context;
	let page;

	before( async () => {

		context = await browser.newContext( { viewport: { width: 800, height: 500 } } );
		await context.addInitScript( () => {

			if ( ! localStorage.getItem( 'world-drive.vehicle' ) ) localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
			localStorage.setItem( 'world-drive.pads', 'off' );
			// The Moon's meteorite strikes and Mars's weather off (they're the real date's: a boost rush could land mid-test).
			localStorage.setItem( 'world-drive.moon-strikes', 'off' );
			localStorage.setItem( 'world-drive.mars-weather', 'off' );
		// Trick mode on (walls bounce the car off), as the stunt tests were written for; slide mode's own test turns it off.
		if ( ! localStorage.getItem( 'world-drive.tricks' ) ) localStorage.setItem( 'world-drive.tricks', 'on' );
			// The approach to a Discovery not yet found, which the dev server leaves off for the
			// other tests (main.js's FINDS_APPROACH).
			window.worldDriveFindsTest = { approach: true };

		} );
		page = await context.newPage();
		page.errors = [];
		page.outside = [];
		page.on( 'pageerror', err => page.errors.push( err.message ) );
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => {

			page.outside.push( route.request().url() );
			route.abort();

		} );
		await page.goto( BASE + '/' );
		await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 30000 } );

	} );

	after( () => context?.close() );

	test( 'the Moon\'s globe: a gold pin for each find on the side in view, none on the Earth', async () => {

		assert.equal( await page.locator( '.finds-pin' ).count(), 0, 'none on the Earth' );
		await pickWorld( page, 'moon' );
		await page.waitForFunction( () => window.drive.world === 'moon', null, { timeout: 90000 } );
		await flown( page );
		await page.waitForFunction( n => document.querySelectorAll( '.finds-pin' ).length === n, FINDS_ON.moon.length, { timeout: 10000 } );
		await page.waitForFunction( () => [ ...document.querySelectorAll( '.finds-pin' ) ].some( pin => ! pin.hidden ), null, { timeout: 10000 } );
		assert.equal( await page.locator( '.finds-pin.found' ).count(), 0 );
		await shot( page, 'finds-1-globe' );

	} );

	test( 'a drop-in on Tranquility Base from the search starts the car about 1.3 km out, facing it', async () => {

		const search = page.locator( '#globe-ui .search input' );
		await search.fill( 'Apollo 11' );
		await search.press( 'Enter' );
		await page.locator( '#globe-ui .results button', { hasText: 'Tranquility Base' } ).first().click();
		await flown( page );
		await page.locator( '.pin-card .go' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 180000 } );
		const car = await page.evaluate( () => window.drive.carLatLon );
		const metres = distance( car, placeOf( BASE_ID ), R );
		assert.ok( Math.abs( metres - APPROACH ) < 300, `the car is ${ Math.round( metres ) } m from it` );
		assert.equal( await page.evaluate( id => window.drive.finds.has( id ), BASE_ID ), false, 'not collected by dropping in' );
		// The pointer names it.
		await page.waitForFunction( () => /Tranquility Base · /.test( document.querySelector( '.finds-pointer-label' )?.textContent ?? '' ), null, { timeout: 10000 } );
		await shot( page, 'finds-2-approach' );

	} );

	test( 'driven in to it, its card: the name, what you\'re looking at, and its height in the map', async () => {

		const start = await page.evaluate( () => window.drive.carLatLon );
		const target = placeOf( BASE_ID );
		// Each step one frame's, as main.js passes the car's place to finds.update.
		let at = { ...start };
		for ( let i = 0; i < 200; i ++ ) {

			at = destination( at, bearing( at, target ), Math.min( STEP, distance( at, target, R ) ), R );
			if ( await page.evaluate( ( [ id, p ] ) => ( window.drive.finds.update( 0.05, { ...p, above: 0, flying: false } ), window.drive.finds.has( id ) ), [ BASE_ID, at ] ) ) break;

		}

		assert.equal( await page.evaluate( id => window.drive.finds.has( id ), BASE_ID ), true );
		const card = page.locator( '.finds-card' );
		await card.waitFor();
		const text = await card.innerText();
		assert.match( text, /Tranquility Base/ );
		assert.match( text, /What you're looking at:/ );
		assert.match( text, /In this map: [\d,]+ m (above|below) the Moon's 1,737\.4 km reference sphere/ );
		assert.match( text, /You're driving on: NASA LRO: LOLA heights/ );
		assert.match( text, new RegExp( `1 / ${ FINDS_ON.moon.length }` ) );
		// Its kind's hi3D icon (icons.js): a landing site's.
		assert.match( await card.locator( '.finds-card-icon img' ).getAttribute( 'src' ), /\/icons\/finds\/landing\.webp$/ );
		await shot( page, 'finds-3-card' );
		// What it earned (find-rewards.js): the boost rush, free boost that pushes past the booster's
		// usual twice the top speed, up to three times it.
		assert.match( text, /Boost rush: free, faster boost for 20 s/ );
		const rush = await page.evaluate( () => ( { left: window.drive.driver.rushLeft, ratio: window.drive.driver.boostTop() / ( window.drive.driver.spec.topSpeed / 3.6 ) } ) );
		assert.ok( rush.left > 0, `${ rush.left }` );
		assert.ok( Math.abs( rush.ratio - 3 ) < 1e-6, `${ rush.ratio }` );

	} );

	test( 'the book says 1 / 21, and the orrery\'s sheet the count and the Moon\'s data', async () => {

		await page.locator( '.finds-card .finds-open' ).click();
		const book = page.locator( 'dialog.finds-book' );
		await book.waitFor();
		// Opened over the drive, which it paused: no keys reach the car behind it.
		assert.equal( await page.evaluate( () => window.drive.mode ), 'paused' );
		assert.match( await book.locator( '.finds-tab[aria-pressed="true"]' ).textContent(), new RegExp( `Moon 1 / ${ FINDS_ON.moon.length }` ) );
		assert.equal( await book.locator( '.finds-tile.found' ).count(), 1 );
		assert.match( await book.locator( '.finds-footer' ).textContent(), /LOLA/ );
		// The Moon's planet buff, locked till 3 of its Discoveries (planet-buffs.js).
		const buff = book.locator( '.finds-buff' );
		assert.match( await buff.innerText(), /Planet buff: Lunar sprint/ );
		assert.match( await buff.innerText(), /1 \/ 3/ );
		assert.equal( await buff.locator( 'button' ).count(), 0 );
		await shot( page, 'finds-4-book' );
		await book.locator( '.close' ).click();
		await page.evaluate( () => window.drive.resume() );
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 10000 } );
		// The pointer no longer names it: it names another only within 10 km, and none is that near
		// Tranquility Base, so it's gone (finds.js's NEAR: a far one isn't pushed at the player).
		const car = await page.evaluate( () => window.drive.carLatLon );
		const next = Math.min( ...FINDS_ON.moon.filter( id => id !== BASE_ID ).map( id => distance( car, placeOf( id ), R ) ) );
		assert.ok( next > 10000, `${ Math.round( next ) } m` );
		await page.waitForFunction( () => document.querySelector( '.finds-pointer' )?.hidden, null, { timeout: 10000 } );
		// Within 10 km of one not yet found, it names that one; with the pause menu's switch off, nothing.
		const near = placeOf( 'moon-apollo-17' );
		// (Read in the same call: the main loop's next update puts it back where the car really is.)
		const shown = await page.evaluate( p => {

			window.drive.finds.update( 0.6, { lat: p.lat + 0.1, lon: p.lon, above: 0, flying: false } );
			const pointer = document.querySelector( '.finds-pointer' );
			return pointer.hidden ? null : pointer.textContent;

		}, near );
		assert.match( shown ?? '', /Taurus|Apollo 17/ );
		await page.evaluate( () => {

			const box = document.querySelector( '#pause .finds-pointer-toggle' );
			box.checked = false;
			box.dispatchEvent( new Event( 'change' ) );

		} );
		assert.equal( await page.evaluate( p => ( window.drive.finds.update( 0.6, { lat: p.lat + 0.1, lon: p.lon, above: 0, flying: false } ), document.querySelector( '.finds-pointer' ).hidden ), near ), true );
		await page.evaluate( () => {

			const box = document.querySelector( '#pause .finds-pointer-toggle' );
			box.checked = true;
			box.dispatchEvent( new Event( 'change' ) );

		} );

	} );

	test( 'a plane\'s pass 500 m over one collects it; a pass at 2.5 km doesn\'t', async () => {

		const id = 'moon-apollo-17';
		const place = placeOf( id );
		// Put down 2 km west (so it's armed: the 1 km rule), then flown east right over it, 600 m either
		// side, in two frames.
		const pass = above => page.evaluate( ( { far, from, to, above } ) => {

			window.drive.finds.placed( far );
			window.drive.finds.update( 0.05, { ...from, above, flying: true } );
			window.drive.finds.update( 0.05, { ...to, above, flying: true } );

		}, { far: destination( place, 270, 2000, R ), from: destination( place, 270, 600, R ), to: destination( place, 90, 600, R ), above } );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'driving' );
		await pass( 2500 );
		assert.equal( await page.evaluate( i => window.drive.finds.has( i ), id ), false );
		await pass( 500 );
		assert.equal( await page.evaluate( i => window.drive.finds.has( i ), id ), true );

	} );

	test( 'a third on the Moon unlocks its planet buff, worn at once on the car (5% more engine); taken off and worn again from the book', async () => {

		const id = FINDS_ON.moon.find( id => ! [ BASE_ID, 'moon-apollo-17' ].includes( id ) );
		const target = placeOf( id );
		let at = destination( target, 0, 600, R );
		for ( let i = 0; i < 50; i ++ ) {

			at = destination( at, bearing( at, target ), Math.min( STEP, distance( at, target, R ) ), R );
			if ( await page.evaluate( ( [ id, p ] ) => ( window.drive.finds.update( 0.05, { ...p, above: 0, flying: false } ), window.drive.finds.has( id ) ), [ id, at ] ) ) break;

		}

		assert.equal( await page.evaluate( id => window.drive.finds.has( id ), id ), true );
		await page.waitForFunction( () => /Planet buff unlocked: Lunar sprint/.test( document.querySelector( '.finds-card' )?.innerText ?? '' ), null, { timeout: 10000 } );
		assert.equal( await page.evaluate( () => localStorage.getItem( 'worlddrive.buff' ) ), 'moon' );
		await page.locator( '.finds-card .finds-open' ).click();
		const book = page.locator( 'dialog.finds-book' );
		await book.waitFor();
		const wear = book.locator( '.finds-buff-wear' );
		assert.equal( await wear.getAttribute( 'aria-pressed' ), 'true' );
		await wear.click();
		assert.equal( await wear.getAttribute( 'aria-pressed' ), 'false' );
		assert.equal( await page.evaluate( () => localStorage.getItem( 'worlddrive.buff' ) ), null );
		await book.locator( '.close' ).click();
		// On the car within a moment (main.js looks every half second): taken off and worn again, the
		// engine 5% up on whatever the level gives.
		await page.evaluate( () => window.drive.resume() );
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 10000 } );
		await page.waitForTimeout( 800 );
		const plain = await page.evaluate( () => window.drive.driver.tuning.engine );
		await page.evaluate( () => localStorage.setItem( 'worlddrive.buff', 'moon' ) );
		await page.waitForFunction( plain => Math.abs( window.drive.driver.tuning.engine - plain * 1.05 ) < 1e-6, plain, { timeout: 10000 } );

	} );

	test( 'a reload keeps them, and the orrery\'s sheet counts them', async () => {

		await page.reload();
		await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 30000 } );
		assert.equal( await page.evaluate( () => window.drive.finds.ids.length ), 3 );
		assert.ok( await page.evaluate( () => [ 'moon-apollo-11', 'moon-apollo-17' ].every( id => window.drive.finds.ids.includes( id ) ) ) );
		await openWorlds( page );
		await showSheet( page, 'moon' );
		await page.waitForFunction( () => /3 \/ \d+ discovered/.test( document.querySelector( '#orrery' )?.innerText ?? '' ), null, { timeout: 10000 } );
		assert.match( await page.locator( '#orrery' ).innerText(), /laser altimeter/ );
		assert.deepEqual( page.errors, [] );
		assert.deepEqual( page.outside, [] );

	} );

} );
