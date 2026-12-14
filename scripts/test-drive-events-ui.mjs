// npm run test:drive-events-ui: World Drive's earthquakes, storms and wildfires (src/drive-app/
// events.js, fires.js) in a real browser on the Vite dev server, with the clock set
// (window.worldDriveDaylightTest) and the Worker's answers handed in through the events' seam
// (window.worldDriveEventsTest: the USGS's and the NHC's in their real shapes, trimmed by the Worker's
// own quakesOf and stormsOf, and FIRMS's hotspots by its firesOf). Checks: on the globe the quakes
// and storms are marked and a tap pins one, named; driving near Fairbanks the quake's chip, and a
// fresh one near enough shakes the camera; at night by a wildfire, its smoke, glow and chip; rocket
// launches (Launch Library 2's, trimmed by the Worker's launchesOf) marked on the globe counting down,
// and one flown up the night sky off Cape Canaveral with its chip.
// TEST_SCREENSHOTS=<folder> saves pictures; TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';
import { firesOf, quakesOf, stormsOf } from '../worker/drive/earth-events.js';
import { FIRMS, NHC, USGS } from './test-drive-events.mjs';
import { launchesOf } from '../worker/drive/launches.js';
import { LL2 } from './test-drive-launches.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5597 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
// The clock, and the answers as of then (USGS's times are relative to the fixtures' NOW, the same).
const WHEN = '2026-12-11T06:30:00Z';
const NOW = Date.parse( WHEN );
// A quake round the world for the globe's marks wherever it faces, and one striking a minute ago by
// Fairbanks.
const AROUND = [ [ 0, 0 ], [ 0, 90 ], [ 0, - 90 ], [ 0, 180 ], [ 45, - 100 ], [ - 30, 140 ], [ 40, 20 ] ].map( ( [ lat, lon ], i ) => [ `w${ i }`, lat, lon, 10, 5, NOW - 3600e3, `test ${ i }`, 0 ] );
const FRESH = [ 'fresh1', 64.8, - 147.6, 8, 5.4, NOW - 60e3, 'near Fairbanks, Alaska', 0 ];
const ANSWER = { quakes: [ ...quakesOf( USGS ), ...AROUND, FRESH ], storms: stormsOf( NHC ) };
const FIRES = firesOf( [ FIRMS.replaceAll( '34.2', '34.1' ) ], NOW ).fires;
const LAUNCHES = launchesOf( LL2 );
// The Falcon 9 lifted off 45 s ago.
const LIFTOFF = LAUNCHES.map( launch => launch[ 0 ] === 'a1f0' ? [ launch[ 0 ], launch[ 1 ], NOW - 45e3, 'In Flight', ...launch.slice( 4 ) ] : launch );

let browser;
let vite;

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function openPage( path, { fires = null, launches = LAUNCHES, storms = null } = {} ) {

	const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
	await context.addInitScript( ( { when, answer, fires, launches } ) => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at: when };
		window.worldDriveEventsTest = { answer: () => answer, fires, launches };

	}, { when: WHEN, answer: storms ? { ...ANSWER, storms } : ANSWER, fires, launches } );
	const page = await context.newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.goto( `${ BASE }${ path }` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 60000 } );
	return page;

}

async function drive( page ) {

	if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

		await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
		await page.locator( '.pin-card .go' ).click();

	}

	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );

}

const chips = page => page.evaluate( () => [ ...document.querySelectorAll( '#drive-ui .feed-chips span' ) ].map( s => s.hidden ? null : s.textContent ) );
const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) : null;

describe( 'World Drive: earthquakes, storms and wildfires', () => {

	test( 'the globe: quakes and storms marked, and a tap pins one, named', async () => {

		const page = await openPage( '/' );
		await page.waitForFunction( () => window.drive.earthEvents.marks.length > 0, null, { timeout: 30000 } );
		await page.waitForTimeout( 1000 );
		const marks = await page.evaluate( () => window.drive.earthEvents.marks );
		// (Only magnitude 4.5 and up: not Hawaii's 2.7.)
		assert.ok( ! marks.includes( 'q:hv75083397' ), JSON.stringify( marks ) );
		// Tidy: at most three quakes named beside their marks, and none crowding another.
		const shown = await page.evaluate( () => [ ...document.querySelectorAll( '.quake-mark:not([hidden])' ) ].map( e => {

			const r = e.getBoundingClientRect();
			return { x: r.x + r.width / 2, y: r.y + r.height / 2, named: getComputedStyle( e.querySelector( '.name' ) ).display !== 'none' };

		} ) );
		assert.ok( shown.length > 0 && shown.filter( m => m.named ).length <= 3, JSON.stringify( shown ) );
		for ( const [ i, a ] of shown.entries() ) for ( const b of shown.slice( i + 1 ) ) assert.ok( Math.hypot( a.x - b.x, a.y - b.y ) >= 25, JSON.stringify( [ a, b ] ) );
		await shot( page, 'events-globe' );
		const mark = page.locator( '.event-mark:not([hidden])' ).first();
		const label = await mark.getAttribute( 'aria-label' );
		// (The globe turns slowly by itself, so the mark never stands still for a pointer's click.)
		await mark.dispatchEvent( 'click' );
		await page.waitForFunction( name => document.querySelector( '.pin-card .name' )?.textContent === name, label, { timeout: 30000 } );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( "driving by Fairbanks: the quake's chip, and a fresh one shakes", async () => {

		const page = await openPage( '/?at=64.84,-147.72&heading=0&name=Fairbanks' );
		await drive( page );
		await page.waitForFunction( () => document.querySelector( '#drive-ui .quake-chip' ).textContent.startsWith( '〰️' ), null, { timeout: 30000 } );
		const [ words ] = ( await chips( page ) ).filter( chip => chip?.startsWith( '〰️' ) );
		assert.equal( words, '〰️ M5.4 earthquake 7 km to the SE · just now' );
		assert.ok( await page.evaluate( () => window.drive.earthEvents.shaking > 0 ) );
		assert.equal( await page.evaluate( () => window.drive.earthEvents.marks.length ), 0 );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'at night by a wildfire: its smoke and glow, and its chip', async () => {

		const page = await openPage( '/?at=34.08,-118.50&heading=60&name=Fire', { fires: FIRES } );
		await drive( page );
		await page.waitForFunction( () => window.drive.wildfires.near.length === 2, null, { timeout: 30000 } );
		await page.waitForFunction( () => document.querySelector( '#drive-ui .fire-chip' ).textContent.startsWith( '🔥' ) );
		assert.ok( ( await chips( page ) ).includes( '🔥 2 wildfire hotspots within 60 km' ), JSON.stringify( await chips( page ) ) );
		assert.ok( await page.evaluate( () => window.drive.wildfires.group.parent !== null ) );
		await page.waitForTimeout( 11000 );
		await shot( page, 'events-fire-night' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'by Fairbanks after a fresh quake: the ground rumbles and the car rocks', async () => {

		const page = await openPage( '/?at=64.84,-147.72&heading=0&name=Fairbanks' );
		await drive( page );
		await page.waitForFunction( () => window.drive.earthEvents.felt.rumble !== null, null, { timeout: 30000 } );
		const felt = await page.evaluate( () => window.drive.earthEvents.felt );
		assert.equal( felt.rumble.quake[ 0 ], 'fresh1' );
		assert.ok( felt.level > 0 );
		await page.waitForFunction( () => window.drive.driver.quakeWobble && Math.abs( window.drive.driver.waveTilt.roll ) > 0.001, null, { timeout: 10000 } );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( "inside Hurricane Erin by Miami: its rain, wind and gale, and Storm chaser's coins", async () => {

		// Erin's centre 35 km south of the car: the car's in its eyewall. (?coins=1: coins paid in
		// this browser alone, coins.js's test.)
		const erin = [ 'al052026', 'Erin', 'HU', 25.45, - 80.19, 100, 300, 10, 960 ];
		const page = await openPage( '/?at=25.77,-80.19&heading=0&name=Miami&coins=1', { storms: [ erin ] } );
		await drive( page );
		await page.waitForFunction( () => window.drive.earthEvents.felt.storm !== null, null, { timeout: 30000 } );
		const storm = await page.evaluate( () => window.drive.earthEvents.felt.storm );
		assert.equal( storm.storm[ 0 ], 'al052026' );
		assert.ok( storm.km < 40 && storm.strength > 0.6, JSON.stringify( storm ) );
		await page.waitForFunction( () => window.drive.weather.drawn.rain > 0, null, { timeout: 30000 } );
		assert.ok( await page.evaluate( () => !! window.drive.driver.gale && !! window.drive.driver.wind ) );
		// Driving on for STORM_CHASE_SECONDS: Storm chaser.
		await page.keyboard.down( 'KeyW' );
		await page.waitForFunction( () => window.drive.earthEvents.chasing.chased.includes( 'al052026' ), null, { timeout: 40000 } );
		await page.keyboard.up( 'KeyW' );
		await page.waitForFunction( () => document.querySelector( '#toast' )?.textContent.includes( 'Storm chaser' ), null, { timeout: 10000 } );
		assert.equal( await page.locator( '#toast' ).textContent(), '🌀 Storm chaser! You drove into Hurricane Erin (Cat 3) · 🪙 +50' );
		await shot( page, 'storm-eyewall' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'the globe: launches marked at their pads, counting down', async () => {

		const page = await openPage( '/' );
		await page.waitForFunction( () => window.drive.earthEvents.launches.length > 0, null, { timeout: 30000 } );
		// (Only those on the side of the globe facing the camera are drawn: the Soyuz's, from Baikonur.)
		await page.waitForFunction( () => [ ...document.querySelectorAll( '.launch-mark:not([hidden]) .name' ) ].some( name => name.textContent === 'Soyuz 2.1a · T+3 min' ), null, { timeout: 30000 } );
		await shot( page, 'events-launch-globe' );
		// (The Long March's nine days off: not marked.)
		assert.equal( ( await page.evaluate( () => window.drive.earthEvents.marks ) ).includes( 'l:d4e3' ), false );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'the Worker without launches: the page asks Launch Library 2 itself, once, and keeps its answer', async () => {

		const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
		await context.addInitScript( ( { when, answer } ) => {

			localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
			window.worldDriveDaylightTest = { at: when };
			window.worldDriveEventsTest = { answer: () => answer };

		}, { when: WHEN, answer: ANSWER } );
		const page = await context.newPage();
		page.errors = [];
		page.on( 'pageerror', err => page.errors.push( err.message ) );
		let asked = 0;
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => {

			if ( ! route.request().url().startsWith( 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/' ) ) return route.abort();
			asked ++;
			return route.fulfill( { status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify( LL2 ) } );

		} );
		await page.route( '**/api/launches', route => route.fulfill( { status: 204, body: '' } ) );
		await page.goto( `${ BASE }/` );
		await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
		await page.waitForFunction( () => window.drive.earthEvents.launches.length > 0, null, { timeout: 30000 } );
		assert.equal( asked, 1 );
		const kept = await page.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.launches' ) ) );
		assert.equal( kept.launches.length, LAUNCHES.length );
		// Loaded again within 15 minutes: the kept answer, Launch Library not asked again.
		await page.reload();
		await page.waitForFunction( () => window.drive?.mode === 'globe' && window.drive.earthEvents.launches.length > 0, null, { timeout: 60000 } );
		assert.equal( asked, 1 );
		assert.deepEqual( page.errors, [] );
		await context.close();

	} );

	test( 'by Cape Canaveral at night: a Falcon 9 climbing, and its chip', async () => {

		const page = await openPage( '/?at=28.32,-80.61&heading=0&name=Cocoa%20Beach', { launches: LIFTOFF } );
		await drive( page );
		await page.waitForFunction( () => window.drive.rocketLaunches.flying.length === 1, null, { timeout: 30000 } );
		await page.waitForFunction( () => document.querySelector( '#drive-ui .launch-chip' ).textContent.startsWith( '🚀' ), null, { timeout: 30000 } );
		assert.ok( ( await chips( page ) ).includes( '🚀 Liftoff! Falcon 9 Block 5 · Starlink Group 10-3 · T+45 s' ), JSON.stringify( await chips( page ) ) );
		assert.ok( await page.evaluate( () => window.drive.rocketLaunches.group.parent !== null ) );
		await page.waitForTimeout( 11000 );
		await shot( page, 'events-launch-night' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
