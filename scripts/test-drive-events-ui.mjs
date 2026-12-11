// npm run test:drive-events-ui: World Drive's earthquakes, storms and wildfires (src/drive-app/
// events.js, fires.js) in a real browser on the Vite dev server, with the clock set
// (window.worldDriveDaylightTest) and the Worker's answers handed in through the events' seam
// (window.worldDriveEventsTest: the USGS's and the NHC's in their real shapes, trimmed by the Worker's
// own quakesOf and stormsOf, and FIRMS's hotspots by its firesOf). Checks: on the globe the quakes
// and storms are marked and a tap pins one, named; driving near Fairbanks the quake's chip, and a
// fresh one near enough shakes the camera; at night by a wildfire, its smoke, glow and chip.
// TEST_SCREENSHOTS=<folder> saves pictures; TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';
import { firesOf, quakesOf, stormsOf } from '../worker/drive/earth-events.js';
import { FIRMS, NHC, USGS } from './test-drive-events.mjs';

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

async function openPage( path, { fires = null } = {} ) {

	const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
	await context.addInitScript( ( { when, answer, fires } ) => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at: when };
		window.worldDriveEventsTest = { answer: () => answer, fires };

	}, { when: WHEN, answer: ANSWER, fires } );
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
		// (Only magnitude 4 and up: not Hawaii's 2.7.)
		assert.ok( ! marks.includes( 'q:hv75083397' ), JSON.stringify( marks ) );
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

} );
