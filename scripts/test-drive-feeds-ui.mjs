// npm run test:drive-feeds-ui: World Drive's live planes and live waves (src/drive-app/planes.js,
// waves.js) in a real browser on the Vite dev server, the Earth's test pad, with /api/planes and
// /api/waves answered here from real answers off San Francisco (scripts/fixtures/live-feeds-sf.json,
// trimmed by the Worker's own planesOf and wavesOf; the Worker's half is test-drive-feeds.mjs). The
// page is told it's a supporter's through its seam (window.worldDrivePlanesTest, dev only). Checks: a
// supporter sees the planes and the chip, and the Live planes switch takes them away; signed out,
// nothing is asked and the switch opens the pass; the open sea laid there gets the real waves, their
// chip, and a surface that moves under the rays; off the Earth it all goes. TEST_SCREENSHOTS=<folder>
// saves pictures (the test pad's: real tiles need a Maps key, which tests never have); TEST_VITE_PORT
// picks the port.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';
import { planesOf, wavesOf } from '../worker/drive/live-feeds.js';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5592 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const FIXTURE = JSON.parse( readFileSync( new URL( './fixtures/live-feeds-sf.json', import.meta.url ), 'utf8' ) );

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

// A page driving on the Earth's test pad off San Francisco, a supporter's (`supporter`).
async function drivingPage( { supporter = true } = {} ) {

	const context = await browser.newContext( { viewport: { width: 1000, height: 600 } } );
	await context.addInitScript( on => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		if ( on ) window.worldDrivePlanesTest = { supporter: true };

	}, supporter );
	const page = await context.newPage();
	page.errors = [];
	page.asked = { planes: 0, waves: 0 };
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.route( `${ BASE }/api/planes**`, route => {

		page.asked.planes ++;
		route.fulfill( { status: 200, contentType: 'application/json', body: JSON.stringify( { ...planesOf( FIXTURE.adsb, 37.75, - 122.25 ), at: Date.now() } ) } );

	} );
	await page.route( `${ BASE }/api/waves**`, route => {

		page.asked.waves ++;
		route.fulfill( { status: 200, contentType: 'application/json', body: JSON.stringify( wavesOf( FIXTURE.erddap ) ) } );

	} );
	await page.goto( `${ BASE }/?at=37.72,-122.65&heading=270&name=Pacific` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 60000 } );
	if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

		await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
		await page.locator( '.pin-card .go' ).click();

	}

	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	return page;

}

// The sea's chip and the planes' (by class: the tide's and the sea ice's came between them, PR 145),
// then the rest in the page's order.
const chips = page => page.evaluate( () => {

	const all = [ ...document.querySelectorAll( '#drive-ui .feed-chips span' ) ];
	const first = [ all.find( s => s.classList.contains( 'sea-chip' ) ), all.find( s => s.classList.contains( 'planes-chip' ) ) ];
	return [ ...first, ...all.filter( s => ! first.includes( s ) ) ].map( s => s.hidden ? null : s.textContent );

} );
const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) : null;

async function setSwitch( page, on ) {

	await page.keyboard.press( 'Escape' );
	const box = page.locator( '#pause .planes-toggle' );
	await box.waitFor( { state: 'visible' } );
	if ( ( await box.isChecked() ) !== on ) await box.click();
	await page.locator( '#pause .resume' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving' );

}

describe( 'World Drive: live planes and waves', () => {

	test( 'a supporter: the planes round them, the chip, and the switch', async () => {

		const page = await drivingPage();
		await page.waitForFunction( () => window.drive.livePlanes.shown.length > 0, null, { timeout: 30000 } );
		const shown = await page.evaluate( () => window.drive.livePlanes.shown.map( p => ( { hex: p.hex, kind: p.kind, y: p.position.y, name: p.name, aircraft: p.aircraft, labelled: p.labelled } ) ) );
		// The eighteen in the air within 90 km (all but the one furthest off); the wide-bodies as such;
		// every one over the scene's level ground but UAL97, landing at SFO 20 km off (the Earth curves
		// away 31 m in that).
		assert.equal( shown.length, 17 );
		assert.equal( shown.find( p => p.hex === 'aad012' ).kind, 'heavy' );
		assert.ok( shown.every( p => p.y > 0 || p.hex === 'aa931d' && p.y > - 60 ), JSON.stringify( shown ) );
		// Each named by its airline and flight, and its aircraft; the nearest few (within 12 km) labelled.
		const ual = shown.find( p => p.hex === 'aa931d' );
		assert.equal( ual.name, 'United 97' );
		assert.equal( ual.aircraft, 'Boeing 777-200' );
		assert.equal( shown.find( p => p.hex === 'a9fb67' ).kind, 'regional' );
		const [ labelled, near ] = await page.evaluate( () => {

			const { livePlanes, camera } = window.drive;
			const at = camera.getWorldPosition( livePlanes.shown[ 0 ].position.clone() );
			const list = livePlanes.shown;
			return [ list.filter( p => p.labelled ).length, list.filter( p => p.position.distanceTo( at ) < 12000 ).length ];

		} );
		assert.equal( labelled, Math.min( 4, near ), `${ labelled } labelled, ${ near } near` );
		const [ , planes ] = await chips( page );
		assert.match( planes, /^✈ \d+ planes? nearby$/ );
		await shot( page, 'planes-pad' );
		await setSwitch( page, false );
		assert.equal( await page.evaluate( () => window.drive.livePlanes.group.parent ), null );
		assert.equal( ( await chips( page ) )[ 1 ], null );
		await setSwitch( page, true );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'signed out: no planes asked, and the switch opens the pass', async () => {

		const page = await drivingPage( { supporter: false } );
		await page.waitForTimeout( 3000 );
		assert.equal( page.asked.planes, 0 );
		await page.keyboard.press( 'Escape' );
		assert.ok( await page.locator( '#pause .planes-star' ).isVisible() );
		const box = page.locator( '#pause .planes-toggle' );
		if ( await box.isChecked() ) await box.click();
		await box.click();
		assert.equal( await box.isChecked(), false );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( "the open sea: the real waves, their chip, and a surface that moves under the rays", async () => {

		const page = await drivingPage();
		// The test pad has no sea bed: the sea's surface laid here as a drop-in on it would be.
		await page.evaluate( () => window.drive.sea.start( { lat: 37.72, lon: - 122.65, height: 0 } ) );
		await page.waitForFunction( () => window.drive.liveWaves.sea, null, { timeout: 30000 } );
		const sea = await page.evaluate( () => window.drive.liveWaves.sea );
		assert.equal( sea.swell.period, 16.79 );
		assert.ok( Math.abs( sea.height - 2.07 ) < 0.01 );
		await page.waitForFunction( () => [ ...document.querySelectorAll( '#drive-ui .sea-chip' ) ].some( s => ! s.hidden ) );
		assert.equal( ( await chips( page ) )[ 0 ], '🌊 2.1 m waves from the WNW, every 17 s' );
		// (The waves ease in over a few seconds of the page's time: slow under a software renderer.)
		await page.waitForFunction( () => window.drive.liveWaves.settled, null, { timeout: 60000 } );
		// Rays straight down at the surface meet it where the waves (and the real tide, tides.js) have
		// it, and it moves.
		const heights = [];
		for ( let i = 0; i < 4; i ++ ) {

			heights.push( await page.evaluate( () => {

				const { sea, driver, liveWaves } = window.drive;
				const origin = driver.raycaster.ray.origin.clone().set( - driver.east + 20, 500, driver.north + 20 );
				const down = origin.clone().set( 0, - 1, 0 );
				driver.raycaster.set( origin, down );
				driver.raycaster.far = 5000;
				const hit = driver.raycaster.intersectObject( sea.mesh, false )[ 0 ];
				return { hit: hit?.point.y ?? null, wave: liveWaves.heightAt( - driver.east + 20, driver.north + 20 ), flat: sea.mesh.geometry.attributes.position.getY( 0 ) + sea.tide };

			} ) );
			await page.waitForTimeout( 1500 );

		}

		for ( const { hit, wave, flat } of heights ) assert.ok( hit !== null && Math.abs( hit - ( flat + wave ) ) < 0.35, JSON.stringify( heights ) );
		assert.ok( Math.max( ...heights.map( h => h.hit ) ) - Math.min( ...heights.map( h => h.hit ) ) > 0.02, JSON.stringify( heights ) );
		// Riding them, the vehicle leans with their slope (main.js's tiltOnWaves): some lean, never past
		// WAVE_TILT_MOST; off them, none.
		const tilts = [];
		// (On the test pad the kart stays at the still sea's height, so it's on the water only while the
		// surface under it passes that height: up to half a swell's period, slow under a software
		// renderer. Watched until it leans, for at most 30 looks.)
		for ( let i = 0; i < 30; i ++ ) {

			tilts.push( await page.evaluate( () => ( { ...window.drive.driver.waveTilt, y: window.drive.driver.y } ) ) );
			if ( i >= 5 && tilts.some( t => Math.abs( t.pitch ) + Math.abs( t.roll ) > 0.002 ) ) break;
			await page.waitForTimeout( 700 );

		}
		console.log( 'tilts', JSON.stringify( tilts ) );
		assert.ok( tilts.every( t => Math.abs( t.pitch ) <= 0.14 && Math.abs( t.roll ) <= 0.14 ), JSON.stringify( tilts ) );
		assert.ok( tilts.some( t => Math.abs( t.pitch ) + Math.abs( t.roll ) > 0.002 ), JSON.stringify( tilts ) );
		await shot( page, 'waves-pad' );
		// Extreme waves, from the pause menu: the chip says so (and the real sea), the surface is far
		// higher; off again, the real sea back.
		const highest = () => page.evaluate( () => Math.max( ...window.drive.liveWaves.waves.map( w => w.amp ) ) );
		const real = await highest();
		await page.keyboard.press( 'Escape' );
		await page.locator( '#pause .extreme-waves-toggle' ).click();
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		assert.equal( await page.evaluate( () => window.drive.liveWaves.extreme ), true );
		await page.waitForFunction( () => document.querySelector( '#drive-ui .sea-chip' ).textContent.startsWith( '🌊 Extreme waves' ) );
		assert.equal( ( await chips( page ) )[ 0 ], '🌊 Extreme waves · real 2.1 m waves from the WNW, every 17 s' );
		await page.waitForFunction( () => window.drive.liveWaves.settled, null, { timeout: 60000 } );
		assert.ok( await highest() > 3 * real, JSON.stringify( [ real, await highest() ] ) );
		assert.equal( await page.evaluate( () => localStorage.getItem( 'world-drive.extreme-waves' ) ), 'on' );
		await shot( page, 'waves-extreme' );
		await page.keyboard.press( 'Escape' );
		await page.locator( '#pause .extreme-waves-toggle' ).click();
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => ! window.drive.liveWaves.extreme && document.querySelector( '#drive-ui .sea-chip' ).textContent.startsWith( '🌊 2.1' ) );
		// Off the Earth it all goes.
		await page.keyboard.press( 'KeyM' );
		await page.waitForFunction( () => window.drive.mode === 'globe' );
		assert.ok( ( await chips( page ) ).every( c => c === null ), JSON.stringify( await chips( page ) ) );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
