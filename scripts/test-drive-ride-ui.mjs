// npm run test:drive-ride-ui: World Drive's ride mode (src/drive-app/ride-mode.js) in a real browser
// on the Vite dev server, with Web Bluetooth stood in for by fake sensors (a smart trainer speaking FTMS
// and a heart rate strap, answering as real ones do: the Bluetooth SIG's byte layouts). Checks: without
// the pass, Ride mode opens the pass sheet; with it, the trainer and strap pair, the watts move the
// bike, the HUD shows them, the trainer is taken control of and sent the road's grade; the simulated
// rider rides too; ending the ride shows the summary and a .FIT file that checks out (header, CRC).
// TEST_SCREENSHOTS=<folder> saves pictures; TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';
import { crcOf } from '../src/drive-app/ride-fit.js';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5611 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const PLACE = '/?at=37.8199,-122.4783&heading=0&name=Golden%20Gate';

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

// A fake navigator.bluetooth: requestDevice hands back a trainer (FTMS: Indoor Bike Data at
// window.fakeWatts, and a control point that records what it's sent in window.ftmsWrites) or a heart
// rate strap (window.fakeHr), by the services asked for.
function fakeBluetooth() {

	window.fakeWatts = 250;
	window.fakeHr = 142;
	window.ftmsWrites = [];
	const characteristic = ( uuid, start ) => {

		const listeners = [];
		return {
			uuid,
			addEventListener( type, fn ) {

				listeners.push( fn );

			},
			async startNotifications() {

				if ( start ) setInterval( () => {

					const value = start();
					for ( const fn of listeners ) fn( { target: { value } } );

				}, 250 );

			},
			async writeValueWithResponse( data ) {

				window.ftmsWrites.push( [ ...new Uint8Array( data.buffer ?? data ) ] );

			},
		};

	};

	const bikeData = () => {

		// Flags 0x0044: speed (bit 0 clear), cadence (bit 2), power (bit 6).
		const view = new DataView( new ArrayBuffer( 8 ) );
		view.setUint16( 0, 0x0044, true );
		view.setUint16( 2, 3000, true );
		view.setUint16( 4, 90 * 2, true );
		view.setInt16( 6, window.fakeWatts, true );
		return view;

	};

	const heartRate = () => new DataView( new Uint8Array( [ 0, window.fakeHr ] ).buffer );
	const device = ( name, services ) => ( {
		name,
		addEventListener() {},
		gatt: {
			async connect() {

				return {
					async getPrimaryService( uuid ) {

						const chars = services[ uuid ];
						if ( ! chars ) throw new DOMException( 'No service', 'NotFoundError' );
						return { async getCharacteristic( c ) {

							if ( ! chars[ c ] ) throw new DOMException( 'No characteristic', 'NotFoundError' );
							return chars[ c ];

						} };

					},
				};

			},
			disconnect() {},
		},
	} );
	Object.defineProperty( navigator, 'bluetooth', { configurable: true, value: {
		async requestDevice( { filters } ) {

			const wants = filters.flatMap( f => f.services );
			if ( wants.includes( 0x180d ) ) return device( 'Fake HRM', { 0x180d: { 0x2a37: characteristic( 0x2a37, heartRate ) } } );
			return device( 'Fake Trainer', { 0x1826: { 0x2ad2: characteristic( 0x2ad2, bikeData ), 0x2ad9: characteristic( 0x2ad9, null ) } } );

		},
	} } );

}

async function openPage( { pro = true, bluetooth = true, weather = null } = {} ) {

	const context = await browser.newContext( { viewport: { width: 1180, height: 820 } } );
	await context.addInitScript( () => {

		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.ride-kg', '75' );

	} );
	if ( bluetooth ) await context.addInitScript( fakeBluetooth );
	else await context.addInitScript( () => Object.defineProperty( navigator, 'bluetooth', { configurable: true, value: undefined } ) );
	if ( weather ) await context.addInitScript( () => window.worldDriveWeatherTest = { supporter: true } );
	const page = await context.newPage();
	if ( weather ) await page.route( `${ BASE }/api/weather**`, route => route.fulfill( { status: 200, contentType: 'application/json', body: JSON.stringify( { ...weather, until: Date.now() + 15 * 60e3 } ) } ) );
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.goto( `${ BASE }${ PLACE }${ pro ? '&pro=1' : '' }` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 60000 } );
	if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

		await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
		await page.locator( '.pin-card .go' ).click();

	}

	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	return page;

}

async function pause( page ) {

	await page.keyboard.press( 'Escape' );
	await page.waitForFunction( () => window.drive.mode === 'paused', null, { timeout: 10000 } );

}

const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) : null;
const hud = page => page.evaluate( () => Object.fromEntries( [ ...document.querySelectorAll( '#ride-hud .cell' ) ].map( c => [ c.querySelector( 'span' ).textContent, c.querySelector( 'b' ).textContent ] ) ) );

describe( 'World Drive: ride mode', () => {

	test( 'without the pass, Ride mode opens the pass sheet', async () => {

		const page = await openPage( { pro: false } );
		await pause( page );
		assert.equal( await page.locator( '#pause .ride-star' ).isVisible(), true );
		// A chip like the menu's other ways out (pro.css), not the browser's plain grey button.
		const look = await page.locator( '#pause .ride-open' ).evaluate( b => {

			const style = getComputedStyle( b );
			return { radius: style.borderTopLeftRadius, background: style.backgroundColor };

		} );
		const rocket = await page.locator( '#pause .rocket-open' ).evaluate( b => getComputedStyle( b ).backgroundColor );
		assert.deepEqual( look, { radius: '12px', background: rocket } );
		await page.locator( '#pause .ride-open' ).click();
		await page.waitForFunction( () => document.querySelector( 'dialog#pass' )?.open, null, { timeout: 5000 } );
		assert.match( await page.locator( 'dialog#pass .why' ).textContent(), /Ride mode is part of the Supporter Pass/ );
		assert.equal( await page.evaluate( () => !! document.querySelector( 'dialog#ride-mode' )?.open ), false );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'a trainer and a strap pair, the watts ride the bike, the trainer feels the road', async () => {

		const page = await openPage();
		await pause( page );
		await page.locator( '#pause .ride-open' ).click();
		await page.waitForFunction( () => document.querySelector( 'dialog#ride-mode' )?.open );
		assert.equal( await page.locator( '#ride-mode .no-bluetooth' ).isHidden(), true );
		assert.equal( await page.locator( '#ride-mode .start' ).isDisabled(), true );
		await page.locator( '#ride-mode .pair[data-kind="power"]' ).click();
		await page.waitForFunction( () => document.querySelector( '#ride-mode .sensor[data-kind="power"]' ).classList.contains( 'paired' ) );
		assert.match( await page.locator( '#ride-mode .sensor[data-kind="power"] .status' ).textContent(), /Fake Trainer: connected, hills on/ );
		await page.locator( '#ride-mode .pair[data-kind="hr"]' ).click();
		await page.waitForFunction( () => document.querySelector( '#ride-mode .sensor[data-kind="hr"]' ).classList.contains( 'paired' ) );
		// Took control of the trainer and started it (FTMS op codes 0x00 and 0x07).
		const writes = await page.evaluate( () => window.ftmsWrites );
		assert.deepEqual( writes.slice( 0, 2 ), [ [ 0x00 ], [ 0x07 ] ] );
		await shot( page, 'ride-sheet' );
		await page.locator( '#ride-mode .start' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.rideMode.riding, null, { timeout: 60000 } );
		// On the bike.
		assert.equal( await page.evaluate( () => {

			let bike = false;
			window.drive.entry.pivot.traverse( o => bike ||= o.name === 'Road bike' );
			return bike;

		} ), true );
		// 250 W on the level: the bike gets going (most of 36 km/h within a few seconds).
		await page.waitForFunction( () => document.querySelector( '#ride-hud .watts' ).textContent === '250', null, { timeout: 15000 } );
		await page.waitForTimeout( 6000 );
		const shown = await hud( page );
		assert.equal( shown.bpm, '142' );
		assert.equal( shown.rpm, '90' );
		assert.ok( Number( shown[ 'km/h' ] ) > 15, JSON.stringify( shown ) );
		assert.ok( Number( shown.km ) > 0, JSON.stringify( shown ) );
		// The grade went to the trainer: Set Indoor Bike Simulation Parameters (0x11).
		const sims = ( await page.evaluate( () => window.ftmsWrites ) ).filter( w => w[ 0 ] === 0x11 );
		assert.ok( sims.length >= 1, JSON.stringify( sims ) );
		assert.equal( sims[ 0 ].length, 7 );
		await shot( page, 'ride-riding' );
		// Stop pedalling: it coasts, slowing, and still goes on down the road.
		await page.evaluate( () => window.fakeWatts = 0 );
		await page.waitForFunction( () => document.querySelector( '#ride-hud .watts' ).textContent === '0', null, { timeout: 10000 } );
		const coasting = () => page.evaluate( () => [ window.drive.rideMode.ride.totals.metres, Math.abs( window.drive.driver.speed ) ] );
		const [ m1, s1 ] = await coasting();
		await page.waitForTimeout( 4000 );
		const [ m2, s2 ] = await coasting();
		assert.ok( s2 < s1 && m2 > m1, JSON.stringify( [ m1, s1, m2, s2 ] ) );
		// End the ride: the summary and its .FIT file.
		await page.locator( '#ride-hud .end' ).click();
		await page.waitForFunction( () => document.querySelector( 'dialog#ride-summary' )?.open );
		const numbers = await page.locator( '#ride-summary .numbers' ).textContent();
		assert.match( numbers, /Avg power/ );
		assert.match( numbers, /Avg heart rate/ );
		assert.equal( await page.locator( '#ride-summary .export.fit' ).isVisible(), true );
		const fit = await page.evaluate( () => [ ...window.drive.rideMode.lastFit ] );
		const bytes = Uint8Array.from( fit );
		assert.equal( String.fromCharCode( ...bytes.slice( 8, 12 ) ), '.FIT' );
		assert.equal( crcOf( bytes ), 0, 'a whole FIT file checks to 0 with its CRC' );
		await shot( page, 'ride-summary' );
		// Off the bike's pedals: the game's own again.
		assert.equal( await page.evaluate( () => window.drive.rideMode.riding ), false );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'no Web Bluetooth: says to use Bluefy or Chrome, and the simulated rider still rides', async () => {

		const page = await openPage( { bluetooth: false } );
		await pause( page );
		await page.locator( '#pause .ride-open' ).click();
		await page.waitForFunction( () => document.querySelector( 'dialog#ride-mode' )?.open );
		assert.equal( await page.locator( '#ride-mode .no-bluetooth' ).isVisible(), true );
		assert.match( await page.locator( '#ride-mode .no-bluetooth' ).textContent(), /Chrome or Edge/ );
		assert.equal( await page.locator( '#ride-mode .pair[data-kind="power"]' ).isDisabled(), true );
		await page.locator( '#ride-mode .sim' ).click();
		await page.locator( '#ride-mode .start' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.rideMode.riding, null, { timeout: 60000 } );
		assert.equal( await page.locator( '#ride-hud .sim-row' ).isVisible(), true );
		await page.locator( '#ride-hud .sim-watts' ).fill( '400' );
		await page.waitForTimeout( 6000 );
		const shown = await hud( page );
		assert.ok( Number( shown.W ) > 300, JSON.stringify( shown ) );
		assert.ok( Number( shown[ 'km/h' ] ) > 15, JSON.stringify( shown ) );
		assert.notEqual( shown.bpm, '--' );
		await shot( page, 'ride-simulated' );
		// Back to the globe ends it, with the summary.
		await page.keyboard.press( 'KeyM' );
		await page.waitForFunction( () => document.querySelector( 'dialog#ride-summary' )?.open, null, { timeout: 10000 } );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'the real wind: into a headwind it goes slower, and the trainer is told', async () => {

		// 12 m/s from the north (blowing south); the bike faces north (heading=0): straight into it.
		const page = await openPage( { weather: { kind: 'clear', strength: 'light', temp: 12, text: 'clear sky', wind: 12, windFrom: 0, cloud: 0, visibility: 10000 } } );
		await page.waitForFunction( () => !! window.drive.driver.wind, null, { timeout: 30000 } );
		await pause( page );
		await page.locator( '#pause .ride-open' ).click();
		await page.locator( '#ride-mode .pair[data-kind="power"]' ).click();
		await page.waitForFunction( () => document.querySelector( '#ride-mode .sensor[data-kind="power"]' ).classList.contains( 'paired' ) );
		await page.locator( '#ride-mode .start' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.rideMode.riding, null, { timeout: 60000 } );
		await page.waitForFunction( () => /Headwind/.test( document.querySelector( '#ride-hud .wind' ).textContent ), null, { timeout: 15000 } );
		const ride = await page.evaluate( () => window.drive.rideMode.ride.headwind );
		assert.ok( ride > 6, String( ride ) );
		// FTMS's wind (bytes 1-2, 0.001 m/s) went to the trainer, into it.
		await page.waitForFunction( () => window.ftmsWrites.some( w => w[ 0 ] === 0x11 && new DataView( Uint8Array.from( w ).buffer ).getInt16( 1, true ) > 1000 ), null, { timeout: 15000 } );
		await shot( page, 'ride-headwind' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'a set route: dropped in at its start, the bike steers itself along it, the climb ahead shows', async () => {

		const page = await openPage();
		await pause( page );
		await page.locator( '#pause .ride-open' ).click();
		await page.waitForFunction( () => document.querySelectorAll( '#ride-mode .route' ).length >= 4 );
		// Free ride first, then the routes, each with its distance and climb; the roads credited.
		const names = await page.locator( '#ride-mode .route b' ).allTextContents();
		assert.deepEqual( names, [ 'Free ride, right here', 'Twin Peaks', 'Golden Gate to Hawk Hill', 'Lions Gate Bridge', 'Cypress Mountain', 'Flagstaff Mountain' ] );
		assert.match( await page.locator( '#ride-mode .route[data-id="twin-peaks"] .facts' ).textContent(), /San Francisco · 3\.0 km · \d+ m up/ );
		assert.match( await page.locator( '#ride-mode .credit' ).textContent(), /OpenStreetMap/ );
		await page.locator( '#ride-mode .route[data-id="golden-gate-hawk-hill"]' ).click();
		assert.equal( await page.locator( '#ride-mode .route[data-id="golden-gate-hawk-hill"]' ).getAttribute( 'aria-checked' ), 'true' );
		await page.evaluate( () => window.fakeWatts = 300 );
		await page.locator( '#ride-mode .pair[data-kind="power"]' ).click();
		await page.waitForFunction( () => document.querySelector( '#ride-mode .sensor[data-kind="power"]' ).classList.contains( 'paired' ) );
		await shot( page, 'ride-routes' );
		await page.locator( '#ride-mode .start' ).click();
		// The test page's ground is anywhere; the route's start is 1.3 km from where it was driving.
		await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.rideMode.riding, null, { timeout: 180000 } );
		const start = await page.evaluate( () => window.drive.rideMode.ride.route.start );
		assert.ok( Math.abs( start.lat - 37.808 ) < 0.001, JSON.stringify( start ) );
		assert.equal( await page.locator( '#ride-ahead' ).isVisible(), true );
		// Its finish arch (ride-arch.js) stands at the route's end, facing the way ridden.
		await page.waitForFunction( () => window.drive.finishArch?.object.visible, null, { timeout: 30000 } );
		const arch = await page.evaluate( () => window.drive.finishArch.shown.spot );
		assert.ok( Math.abs( arch.lat - 37.827 ) < 0.001 && Math.abs( arch.lon + 122.4993 ) < 0.001, JSON.stringify( arch ) );
		await page.waitForFunction( () => /to the finish/.test( document.querySelector( '#ride-ahead .finish' ).textContent ), null, { timeout: 15000 } );
		assert.match( await page.locator( '#ride-ahead .climb' ).textContent(), /Next climb in [\d.]+ k?m: [\d.]+ km at [\d.]+%/ );
		assert.ok( await page.locator( '#ride-ahead svg polygon' ).count() > 10 );
		// No keys pressed, it rides along the road, on it.
		await page.waitForFunction( () => window.drive.rideMode.ride.follow.along > 60, null, { timeout: 60000 } );
		const { along, off } = await page.evaluate( () => ( { along: window.drive.rideMode.ride.follow.along, off: window.drive.rideMode.ride.follow.off } ) );
		assert.ok( off < 10, JSON.stringify( { along, off } ) );
		await shot( page, 'ride-route' );
		await page.locator( '#ride-hud .end' ).click();
		await page.waitForFunction( () => document.querySelector( 'dialog#ride-summary' )?.open );
		assert.equal( await page.evaluate( () => window.drive.finishArch.object.visible ), false );
		assert.match( await page.locator( '#ride-summary h2' ).textContent(), /Golden Gate to Hawk Hill/ );
		assert.match( await page.locator( '#ride-summary .where' ).textContent(), /of its 5\.8 km/ );
		assert.equal( await page.locator( '#ride-ahead' ).isVisible(), false );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'on an iPad (as Safari says it is): the Bluefy browser is suggested', async () => {

		const context = await browser.newContext( { viewport: { width: 1180, height: 820 }, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', hasTouch: true } );
		const page = await context.newPage();
		await page.goto( `${ BASE }/` );
		const words = await page.evaluate( async () => {

			const { isApple } = await import( '/src/drive-app/ride-sensors.js' );
			return isApple( { userAgent: navigator.userAgent, maxTouchPoints: 5 } );

		} );
		assert.equal( words, true );
		await context.close();

	} );

} );
