// npm run test:drive-glow-ui: the glow (src/drive-app/screen-fx.js: postprocessing's bloom and a light
// grade, docs/world-drive.md "The glow"), in a real browser on the Vite dev server, on the Earth's
// test pad at the Golden Gate. This browser draws in software, so there's none unless forced;
// forced, it loads and draws (with contact shading), the picture's colours as they were (no sRGB taken twice), the switch
// in the pause menu turns it off, and a rush still smears the view through it.
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5592 );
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

async function drive( { force = false, at = '2026-12-14T20:30:00Z', watch = false } = {} ) {

	const context = await browser.newContext( { viewport: { width: 960, height: 540 } } );
	await context.addInitScript( ( [ force, at, watch ] ) => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at };
		if ( force ) window.worldDriveGlowTest = { force: true };
		if ( watch ) window.worldDriveQualityTest = { watch: true };

	}, [ force, at, watch ] );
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


// The view's mean colour (0..255), drawn now, as it shows.
const mean = page => page.evaluate( () => new Promise( resolve => requestAnimationFrame( () => {

	const { renderer, scene, camera, screenFx } = window.drive;
	screenFx.render( scene, camera );
	const canvas = renderer.domElement;
	const probe = document.createElement( 'canvas' );
	probe.width = 160;
	probe.height = 90;
	const g = probe.getContext( '2d' );
	g.drawImage( canvas, 0, 0, 160, 90 );
	const data = g.getImageData( 0, 0, 160, 90 ).data;
	const sum = [ 0, 0, 0 ];
	for ( let i = 0; i < data.length; i += 4 ) for ( let c = 0; c < 3; c ++ ) sum[ c ] += data[ i + c ];
	resolve( sum.map( v => v / ( data.length / 4 ) ) );

} ) ) );

describe( 'World Drive: the glow', () => {

	test( 'a software GPU: no glow', async () => {

		const page = await drive();
		await page.waitForTimeout( 2000 );
		assert.equal( await page.evaluate( () => window.drive.screenFx.glowing ), false );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'forced: it loads and draws, colours as they were, the switch turns it off, a rush still smears', async () => {

		const page = await drive( { force: true } );
		await page.waitForFunction( () => window.drive.screenFx.glowing, null, { timeout: 60000 } );
		// Contact shading (N8AO) comes with it, at half resolution, before the rush and the bloom.
		assert.deepEqual( await page.evaluate( () => {

			const { glow } = window.drive.screenFx;
			const passes = glow.composer.passes;
			return { ao: !! glow.ao?.enabled, half: glow.ao?.configuration.halfRes, order: passes.indexOf( glow.ao ) > passes.indexOf( glow.render ) && passes.indexOf( glow.ao ) < passes.indexOf( glow.effects ) };

		} ), { ao: true, half: true, order: true } );
		await page.waitForTimeout( 500 );
		const on = await mean( page );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'glow-on.png' ) } );
		await page.evaluate( () => window.drive.screenFx.setEnabled( false ) );
		await page.waitForFunction( () => ! window.drive.screenFx.glowing );
		const off = await mean( page );
		// The grade and the bloom move it a little; sRGB taken twice would lift it by 40 or more.
		for ( let c = 0; c < 3; c ++ ) assert.ok( Math.abs( on[ c ] - off[ c ] ) < 15, `on ${ on } off ${ off }` );
		await page.evaluate( () => window.drive.screenFx.setEnabled( true ) );
		await page.waitForFunction( () => window.drive.screenFx.glowing );
		// A rush (as boosting flat out makes): its pass is on, in front of the glow.
		const rush = await page.evaluate( () => new Promise( resolve => {

			const { screenFx, driver } = window.drive;
			const keep = { firing: driver.firing, speed: driver.speed };
			let frames = 0;
			const tick = () => {

				driver.firing = true;
				driver.speed = 400;
				if ( screenFx.rush > 0.3 || ++ frames > 300 ) {

					resolve( { rush: screenFx.rush, pass: screenFx.glow.rush.enabled } );
					Object.assign( driver, keep );
					return;

				}
				requestAnimationFrame( tick );

			};
			tick();

		} ) );
		assert.ok( rush.rush > 0.3 && rush.pass, JSON.stringify( rush ) );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	// quality.js: this software GPU draws a frame or two a second, so watched, the view steps down
	// (contact shading off, then the glow), and the step is kept for the next visit. Unwatched (the
	// other tests), it's left at the top.
	test( 'a slow frame rate steps the effects down', async () => {

		const page = await drive( { force: true, watch: true } );
		assert.equal( await page.evaluate( () => window.drive.quality.watching ), true );
		await page.waitForFunction( () => window.drive.quality.level >= 2, null, { timeout: 90000 } );
		const now = await page.evaluate( () => ( {
			step: window.drive.quality.step,
			glowing: window.drive.screenFx.glowing,
			ao: window.drive.screenFx.glow?.ao?.enabled ?? false,
			kept: localStorage.getItem( 'world-drive.quality' ),
		} ) );
		assert.deepEqual( now, { step: { ratio: 1, ao: false, glow: false }, glowing: false, ao: false, kept: '2' } );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
