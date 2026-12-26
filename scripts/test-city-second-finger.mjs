// npm run test:city-second-finger: a button tapped with one finger while another holds a pedal
// (src/drive-app/city/second-finger.js), with real touches in a real browser, on a page of its own.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const SOURCE = readFileSync( new URL( '../src/drive-app/city/second-finger.js', import.meta.url ), 'utf8' ).replace( /^export /m, '' );
const PAGE = `<meta name="viewport" content="width=device-width">
<style>body { margin: 0; } button { position: absolute; width: 100px; height: 60px; }</style>
<button id="you" style="left: 0; top: 0"><b>Lv 1</b></button>
<div class="dhud-touch"><button id="gas" style="left: 200px; top: 200px">GAS</button><button id="brake" style="left: 0; top: 200px">BRAKE</button></div>`;
const YOU = { x: 50, y: 30, id: 2 }, GAS = { x: 250, y: 230, id: 1 }, BRAKE = { x: 50, y: 230, id: 3 };

let browser, page, cdp;

const touch = ( type, ...touchPoints ) => cdp.send( 'Input.dispatchTouchEvent', { type, touchPoints } );
const clicks = () => page.evaluate( () => new Promise( done => setTimeout( () => done( window.clicked.splice( 0 ) ), 100 ) ) );

before( async () => {

	browser = await chromium.launch();
	const context = await browser.newContext( { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true } );
	page = await context.newPage();
	await page.setContent( PAGE );
	await page.addScriptTag( { content: `${ SOURCE }\nsecondFingerTaps(); window.clicked = []; document.addEventListener( 'click', e => window.clicked.push( e.target.closest( 'button' ).id ) );` } );
	cdp = await context.newCDPSession( page );

} );

after( () => browser?.close() );

test( 'a tap on its own is one click', async () => {

	await touch( 'touchStart', YOU );
	await touch( 'touchEnd' );
	assert.deepEqual( await clicks(), [ 'you' ] );

} );

test( 'with a thumb on GAS, a tap elsewhere is one click', async () => {

	await touch( 'touchStart', GAS );
	await touch( 'touchStart', GAS, YOU );
	// (A touchEnd names the finger that lifts: the second one, here.)
	await touch( 'touchEnd', YOU );
	assert.deepEqual( await clicks(), [ 'you' ] );
	await touch( 'touchEnd' );
	await clicks();

} );

test( 'a second finger that slides off the button clicks nothing', async () => {

	await touch( 'touchStart', GAS );
	await touch( 'touchStart', GAS, YOU );
	await touch( 'touchMove', GAS, { ...YOU, x: 300, y: 400 } );
	await touch( 'touchEnd', { ...YOU, x: 300, y: 400 } );
	assert.deepEqual( await clicks(), [] );
	await touch( 'touchEnd' );
	await clicks();

} );

test( 'a second pedal is held, not clicked', async () => {

	await touch( 'touchStart', GAS );
	await touch( 'touchStart', GAS, BRAKE );
	await touch( 'touchEnd', BRAKE );
	assert.deepEqual( await clicks(), [] );
	await touch( 'touchEnd' );

} );
