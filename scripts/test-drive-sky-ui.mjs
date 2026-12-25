// npm run test:drive-sky-ui: World Drive's live night sky (src/drive-app/satellites.js, aurora.js) in a
// real browser on the Vite dev server, the Earth's test pad, with the clock set by the day and night's
// seam (window.worldDriveDaylightTest) and the orbits and forecast handed in through the sky's
// (window.worldDriveSkyTest: CelesTrak's real orbits captured 2026-12-11, trimmed by the Worker's own
// satellitesOf; an aurora oval packed by its auroraOf). Checks: under the ISS on a dark evening
// (central India, 2026-12-11 00:10 UTC) it and others show and the chip names it; by day there's
// nothing; in northern Canada at night the aurora's drawn and its chip says where; the switch takes it
// all away. TEST_SCREENSHOTS=<folder> saves pictures; TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';
import { auroraOf, satellitesOf } from '../worker/drive/sky-feeds.js';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5594 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const SATELLITES = satellitesOf( readFileSync( new URL( './fixtures/satellites-2026-12-11.txt', import.meta.url ), 'utf8' ) ).satellites;

// An aurora oval round the north pole, 62° to 70° N, likeliest over northern Canada.
function oval() {

	const coordinates = [];
	for ( let lon = 0; lon < 360; lon ++ ) {

		for ( let lat = - 90; lat <= 90; lat ++ ) coordinates.push( [ lon, lat, lat >= 62 && lat <= 70 ? ( lon >= 220 && lon <= 280 ? 70 : 25 ) : 0 ] );

	}

	return { 'Forecast Time': '2026-12-11T05:55:00Z', coordinates };

}

const AURORA = auroraOf( oval() );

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

// A page driving on the Earth's test pad at `at` ("lat,lon"), the clock at `when`.
async function drivingPage( at, when, { heading = 0 } = {} ) {

	const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
	await context.addInitScript( ( { when, satellites, aurora } ) => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at: when };
		window.worldDriveSkyTest = { satellites, aurora };

	}, { when, satellites: SATELLITES, aurora: AURORA } );
	const page = await context.newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.goto( `${ BASE }/?at=${ at }&heading=${ heading }&name=Sky` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 60000 } );
	if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

		await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
		await page.locator( '.pin-card .go' ).click();

	}

	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	return page;

}

const chips = page => page.evaluate( () => [ ...document.querySelectorAll( '#drive-ui .feed-chips span' ) ].map( s => s.hidden ? null : s.textContent ) );
const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) : null;

describe( 'World Drive: the live night sky', () => {

	test( 'under the ISS on a dark evening: it and others show, and the chip names it', async () => {

		const page = await drivingPage( '22.23,81.53', '2026-12-11T00:10:00Z' );
		await page.waitForFunction( () => window.drive.satellites.known > 0, null, { timeout: 30000 } );
		await page.waitForFunction( () => window.drive.satellites.shown.stations.includes( 'ISS' ), null, { timeout: 30000 } );
		const shown = await page.evaluate( () => window.drive.satellites.shown );
		assert.ok( shown.count >= 1, JSON.stringify( shown ) );
		await page.waitForFunction( () => document.querySelector( '#drive-ui .sky-chip' ).textContent.includes( 'ISS' ) );
		assert.ok( ( await chips( page ) ).includes( '🛰️ ISS passing over now' ), JSON.stringify( await chips( page ) ) );
		assert.ok( await page.evaluate( () => window.drive.satellites.points.parent !== null ) );
		await shot( page, 'sky-iss' );
		// The switch.
		await page.keyboard.press( 'Escape' );
		await page.locator( '#pause .satellites-toggle' ).click();
		await page.locator( '#pause .resume' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		await page.waitForTimeout( 300 );
		assert.equal( await page.evaluate( () => window.drive.satellites.points.parent ), null );
		assert.equal( await page.evaluate( () => localStorage.getItem( 'world-drive.satellites' ) ), 'off' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'on the globe: every satellite going round, the ISS named', async () => {

		const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
		await context.addInitScript( ( { satellites } ) => {

			window.worldDriveDaylightTest = { at: '2026-12-11T00:10:00Z' };
			window.worldDriveSkyTest = { satellites };

		}, { satellites: SATELLITES } );
		const page = await context.newPage();
		page.errors = [];
		page.on( 'pageerror', err => page.errors.push( err.message ) );
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
		await page.goto( `${ BASE }/` );
		await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
		// (Those round the back of the Earth aren't drawn: most of the 14 are in front at any time.)
		await page.waitForFunction( () => window.drive.satellites.drawn >= 3, null, { timeout: 30000 } );
		await page.waitForFunction( () => document.querySelector( '#globe-ui .station-name' ) !== null, null, { timeout: 30000 } );
		await page.waitForTimeout( 1500 );
		await shot( page, 'sky-globe' );
		// The corner switch: all gone, the names and the legend's line too; and back.
		const corner = page.locator( '#globe-ui .satellites-switch' );
		await corner.click();
		await page.waitForFunction( () => window.drive.satellites.points.parent === null && window.drive.satelliteSwarm.drawn === 0 );
		assert.equal( await corner.getAttribute( 'aria-checked' ), 'false' );
		assert.equal( await page.locator( '#globe-ui .station-name:visible' ).count(), 0 );
		assert.equal( await page.locator( '.live-legend .sat-row' ).isVisible(), false );
		await shot( page, 'sky-globe-off' );
		// Kept for the next visit; a phone has the switch too, and it brings them back.
		await page.reload();
		await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
		assert.equal( await corner.getAttribute( 'aria-checked' ), 'false' );
		await page.setViewportSize( { width: 390, height: 780 } );
		await page.waitForTimeout( 500 );
		await shot( page, 'sky-globe-phone-off' );
		await corner.click();
		await page.waitForFunction( () => window.drive.satellites.drawn >= 3, null, { timeout: 30000 } );
		await shot( page, 'sky-globe-phone-on' );
		await page.setViewportSize( { width: 780, height: 360 } );
		await page.waitForTimeout( 500 );
		await shot( page, 'sky-globe-phone-sideways' );
		// Gone when driving.
		assert.deepEqual( page.errors, [] );
		await context.close();

	} );

	test( "on Mars's globe: the spacecraft going round it, named", async () => {

		// Made-up orbits in Horizons's shape as the Worker gives it: [ t, x, y, z ] km, Mars's frame.
		const at = Date.parse( '2026-12-11T00:10:00Z' );
		const orbit = ( height, tilt, phase, minutes ) => Array.from( { length: 120 }, ( _, i ) => {

			const t = at - 60 * 60e3 + i * 120e3;
			const a = phase + ( t - at ) / ( minutes * 60e3 ) * 2 * Math.PI;
			const r = 3389.5 + height;
			const [ x, y ] = [ r * Math.cos( a ), r * Math.sin( a ) ];
			return [ t, x, y * Math.cos( tilt ), y * Math.sin( tilt ) ];

		} );
		const mars = [ { name: 'MRO', orbit: orbit( 300, 1.63, 0.3, 112 ) }, { name: 'MAVEN', orbit: orbit( 2500, 1.29, 2.4, 270 ) }, { name: 'Mars Odyssey', orbit: orbit( 400, 1.6, 4.4, 118 ) }, { name: 'Mars Express', orbit: orbit( 4000, 1.5, 1.1, 400 ) } ];
		const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
		await context.addInitScript( ( { mars } ) => {

			window.worldDriveDaylightTest = { at: '2026-12-11T00:10:00Z' };
			window.worldDriveOrbitersTest = { mars };

		}, { mars } );
		const page = await context.newPage();
		page.errors = [];
		page.on( 'pageerror', err => page.errors.push( err.message ) );
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
		await page.goto( `${ BASE }/` );
		await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
		await page.evaluate( () => window.drive.setWorld( 'mars' ) );
		await page.waitForFunction( () => window.drive.world === 'mars' && ! window.drive.globe.flight, null, { timeout: 120000 } );
		await page.waitForFunction( () => window.drive.orbiters.drawn.length >= 2, null, { timeout: 30000 } );
		const drawn = await page.evaluate( () => window.drive.orbiters.drawn );
		const names = await page.evaluate( () => [ ...document.querySelectorAll( '#globe-ui .orbiter-name:not([hidden])' ) ].map( e => e.textContent ) );
		// (Each one on the screen named: one may be off its edge.)
		assert.ok( names.length >= 2 && names.every( name => drawn.includes( name ) ), JSON.stringify( { names, drawn } ) );
		await page.waitForTimeout( 1500 );
		await shot( page, 'sky-mars-orbiters' );
		// None back on the Earth.
		await page.evaluate( () => window.drive.setWorld( 'earth' ) );
		await page.waitForFunction( () => window.drive.world === 'earth', null, { timeout: 120000 } );
		await page.waitForTimeout( 500 );
		assert.deepEqual( await page.evaluate( () => window.drive.orbiters.drawn ), [] );
		assert.deepEqual( page.errors, [] );
		await context.close();

	} );

	test( 'by day, no satellites and no aurora', async () => {

		const page = await drivingPage( '22.23,81.53', '2026-12-11T06:00:00Z' );
		await page.waitForTimeout( 3000 );
		assert.equal( await page.evaluate( () => window.drive.satellites.points.parent ), null );
		assert.equal( await page.evaluate( () => window.drive.aurora.dome.parent ), null );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'in northern Canada at night: the aurora overhead, and its chip', async () => {

		const page = await drivingPage( '62.45,-114.37', '2026-12-11T06:00:00Z' );
		await page.waitForFunction( () => window.drive.aurora.seen, null, { timeout: 30000 } );
		await page.waitForFunction( () => window.drive.aurora.dome.parent !== null );
		await page.waitForFunction( () => document.querySelector( '#drive-ui .aurora-chip' ).textContent.startsWith( '🌌' ) );
		assert.ok( ( await chips( page ) ).includes( '🌌 Aurora overhead' ), JSON.stringify( await chips( page ) ) );
		await page.waitForTimeout( 1500 );
		await shot( page, 'sky-aurora-overhead' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'farther south: the aurora low to the north', async () => {

		const page = await drivingPage( '56.73,-111.38', '2026-12-11T06:00:00Z', { heading: 0 } );
		await page.waitForFunction( () => window.drive.aurora.seen, null, { timeout: 30000 } );
		await page.waitForFunction( () => document.querySelector( '#drive-ui .aurora-chip' ).textContent.startsWith( '🌌' ) );
		assert.ok( ( await chips( page ) ).includes( '🌌 Aurora to the N' ), JSON.stringify( await chips( page ) ) );
		await page.waitForTimeout( 1500 );
		await shot( page, 'sky-aurora-north' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
