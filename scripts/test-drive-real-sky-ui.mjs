// npm run test:drive-real-sky-ui: the real sky (src/drive-app/atmosphere-sky.js, docs/world-drive.md "The
// sky"), in a real browser on the Vite dev server, on the Earth's test pad at the Golden Gate. This
// browser draws in software (SwiftShader), so it keeps the flat sky unless forced; forced, the sky's
// tables are worked out (slowly, in software), and then it's drawn behind everything, with the flat
// colour gone; at sunset it's mostly orange low down; off the Earth it's gone.
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5591 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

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

async function drive( { force = false, at = '2026-12-14T20:30:00Z' } = {} ) {

	const context = await browser.newContext( { viewport: { width: 960, height: 540 } } );
	await context.addInitScript( ( [ force, at ] ) => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at };
		if ( force ) window.worldDriveRealSkyTest = { force: true };

	}, [ force, at ] );
	const page = await context.newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.goto( BASE );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await page.locator( '.spots button', { hasText: 'Golden Gate Bridge' } ).click();
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	return page;

}

const sky = page => page.evaluate( () => {

	const s = window.drive.realSky;
	return { usable: s.usable, asked: s.asked, ready: s.ready, shown: s.mesh.visible, background: window.drive.scene.background?.isColor ? window.drive.scene.background.getHexString() : null };

} );

// The colour (0..255) at a share of the way across and down the view.
const pixel = ( page, x, y ) => page.evaluate( ( [ x, y ] ) => new Promise( resolve => requestAnimationFrame( () => {

	const canvas = window.drive.renderer.domElement;
	const probe = document.createElement( 'canvas' );
	probe.width = canvas.width;
	probe.height = canvas.height;
	const g = probe.getContext( '2d' );
	window.drive.renderer.render( window.drive.scene, window.drive.camera );
	g.drawImage( canvas, 0, 0 );
	resolve( [ ...g.getImageData( Math.floor( x * canvas.width ), Math.floor( y * canvas.height ), 1, 1 ).data ] );

} ) ), [ x, y ] );

describe( 'World Drive: the real sky', () => {

	test( 'a software GPU keeps the flat sky', async () => {

		const page = await drive();
		await page.waitForTimeout( 3000 );
		const s = await sky( page );
		assert.equal( s.usable, false );
		assert.equal( s.asked, false );
		assert.equal( s.shown, false );
		assert.ok( s.background, 'the flat colour' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'forced: worked out, then drawn behind everything, the flat colour gone; orange at sunset', async () => {

		const page = await drive( { force: true } );
		await page.waitForFunction( () => window.drive.realSky.ready, null, { timeout: 240000, polling: 1000 } );
		await page.waitForTimeout( 1000 );
		let s = await sky( page );
		assert.ok( s.shown && s.background === null, JSON.stringify( s ) );
		// Blue overhead (the top of the view), and the kart still drawn over it.
		const top = await pixel( page, 0.5, 0.03 );
		assert.ok( top[ 2 ] > top[ 0 ] + 30, `blue overhead: ${ top }` );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'sky-noon.png' ) } );
		await page.evaluate( () => { window.worldDriveDaylightTest.at = '2026-12-15T00:45:00Z'; } );
		await page.waitForTimeout( 1500 );
		const low = await pixel( page, 0.1, 0.3 );
		assert.ok( low[ 0 ] > low[ 2 ] + 20, `orange low down at sunset: ${ low }` );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'sky-sunset.png' ) } );
		// Off to the globe: gone.
		await page.keyboard.press( 'KeyM' );
		await page.waitForFunction( () => window.drive.mode === 'globe', null, { timeout: 60000 } );
		s = await sky( page );
		assert.equal( s.shown, false );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
