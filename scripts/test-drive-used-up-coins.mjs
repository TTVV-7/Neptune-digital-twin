// npm run test:drive-used-up-coins: the used-up notice's coins (screens.js's coinPart, Tom's ask
// 2026-12-11): out of Earth drives, the balance on its way to a bonus Earth drive, where coins come
// from, a buy once there's enough (?coins=N, this browser's test coins), and Drive the Earth now
// after it. On the Vite dev server with the Worker's answers made here; every request off this
// machine blocked. Needs Playwright with Chromium. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS
// =<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { DRIVE_PRICE } from '../src/drive-app/coins-rules.js';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5592;
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const PLAYER = { id: 'usedUpCoins00001', secret: 's'.repeat( 32 ), name: 'Saver' };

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

const json = ( route, body, status = 200 ) => route.fulfill( { status, contentType: 'application/json', body: JSON.stringify( body ) } );

// The Moon (today's Earth drive had), then the Earth picked: the used-up notice.
async function usedUp( coins ) {

	const context = await browser.newContext( { viewport: { width: 800, height: 700 } } );
	await context.addInitScript( player => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.player', JSON.stringify( player ) );

	}, PLAYER );
	const page = await context.newPage();
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.route( 'https://challenges.cloudflare.com/turnstile/**', route => route.fulfill( { contentType: 'text/javascript', body: 'window.turnstile = { render( el, o ) { setTimeout( () => o.callback( \'TOKEN\' ), 50 ); return \'w1\'; }, remove() {}, reset() {} };' } ) );
	await page.route( `${ BASE }/api/config`, route => json( route, { turnstileSiteKey: '1x00000000000000000000AA', mapsOn: true } ) );
	await page.route( `${ BASE }/api/visit`, route => json( route, { error: 'You\'ve had today\'s free drives', reason: 'visitor', retryAfter: 3600, visit: 'v1.used-up' }, 429 ) );
	await page.goto( `${ BASE }/?coins=${ coins }` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' && window.drive.world === 'moon', null, { timeout: 120000 } );
	await pickWorld( page, 'earth' );
	await page.locator( '#notice[data-kind="used-up"] .coins' ).waitFor();
	return { page, context };

}

test( 'out of Earth drives, short of a bonus drive: how many coins, how many more, and where they come from; nothing to buy', async () => {

	const { page, context } = await usedUp( 760 );
	try {

		const part = page.locator( '#notice .coins' );
		assert.match( await part.locator( '.coins-count' ).textContent(), /760 of 2,000/ );
		assert.match( await part.locator( '.coins-line' ).textContent(), /^1,240 more to go\. Drive the Moon or Mars/ );
		assert.equal( await part.locator( '[role=progressbar]' ).getAttribute( 'aria-valuenow' ), '760' );
		assert.equal( await part.locator( 'button' ).count(), 0 );
		if ( SHOTS ) await page.screenshot( { path: `${ SHOTS }/used-up-coins-saving.png` } );

	} finally {

		await context.close();

	}

} );

test( 'out of Earth drives with enough coins: bought there, held, and Drive the Earth now asks for the Earth again', async () => {

	const { page, context } = await usedUp( DRIVE_PRICE + 400 );
	try {

		const part = page.locator( '#notice .coins' );
		const buy = part.locator( '.coin-buy' );
		assert.equal( await buy.textContent(), 'Buy one for 🪙 2,000' );
		await buy.click();
		await part.locator( '.coin-drive' ).waitFor();
		assert.match( await part.locator( '.coins-line' ).textContent(), /^Bought!/ );
		assert.equal( await page.evaluate( () => window.drive.noticeCoins().held ), 1 );
		// The Moon's button no longer the main one.
		assert.equal( await page.locator( '#notice .buttons button.primary' ).count(), 0 );
		if ( SHOTS ) await page.screenshot( { path: `${ SHOTS }/used-up-coins-bought.png` } );
		const asked = page.waitForRequest( `${ BASE }/api/visit` );
		await part.locator( '.coin-drive' ).click();
		await asked;

	} finally {

		await context.close();

	}

} );
