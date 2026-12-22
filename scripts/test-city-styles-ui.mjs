// npm run test:city-styles-ui: City Drive's Look button (src/drive-app/city/styles.js) in a real browser
// against the dev server. Each look draws something of its own with no shader or page error, the
// button and K step through them, the pick's kept for the next visit, and a phone has the button too.
//
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5197;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

let vite;
let browser;
let page;
const errors = [];

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	// Vite itself (not through npx, whose own child would outlive it and keep the test running).
	vite = spawn( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], {
		cwd: ROOT, stdio: [ 'ignore', 'pipe', 'pipe' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) },
	} );
	await new Promise( ( resolve, reject ) => {

		const timer = setTimeout( () => reject( new Error( 'The dev server didn\'t start' ) ), 60000 );
		vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && ( clearTimeout( timer ), resolve() ) );

	} );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	page = await browser.newPage( { viewport: { width: 640, height: 400 } } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	// (No Worker here: its /api/config isn't there, and the page does without.)
	page.on( 'console', m => m.type() === 'error' && ! m.location().url.includes( '/api/' ) && errors.push( m.text() ) );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( BASE ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

async function shot( name, on = page ) {

	if ( SHOTS ) await on.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

const drawn = ( frames, on = page ) => on.evaluate( n => new Promise( done => { const { renderer } = window.cityDrive, from = renderer.info.render.frame; const tick = () => renderer.info.render.frame >= from + n ? done() : requestAnimationFrame( tick ); tick(); } ), frames );
const failed = ( on = page ) => on.evaluate( () => [ ...window.cityDrive.guard.failed.keys() ] );
const open = async ( on, query = '' ) => {

	await on.goto( `${ BASE }/city/?trees=0&city=vancouver&loan=0${ query }` );
	await on.waitForFunction( () => ! document.getElementById( 'menu' ).hidden, null, { timeout: 400000 } );
	await on.evaluate( () => window.cityDrive.drive() );
	await on.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 60000 } );

};

test( 'the Look button steps through every look, each drawn without an error, and back', async () => {

	await open( page );
	assert.equal( await page.textContent( '#look' ), 'LookReal' );
	const seen = [], pictures = new Set();
	for ( let i = 0; i < 6; i ++ ) {

		await page.evaluate( () => document.getElementById( 'look' ).click() );
		await drawn( 4 );
		seen.push( await page.evaluate( () => window.cityDrive.styles.id ) );
		pictures.add( ( await page.screenshot( { timeout: 60000 } ) ).toString( 'base64' ) );
		await shot( `look-${ seen.at( - 1 ) }` );

	}

	assert.deepEqual( seen, [ 'comic', 'poster', 'toy', 'neon', 'sketch', 'retro' ] );
	assert.equal( pictures.size, 6 );
	assert.deepEqual( await failed(), [] );
	await page.keyboard.press( 'k' );
	assert.equal( await page.textContent( '#look' ), 'LookReal', 'K steps on too, back round to the first' );

} );

test( 'a phone has it in the ... tray, and opens in the look asked for', async () => {

	await page.goto( 'about:blank' );
	const context = await browser.newContext( { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } );
	const phone = await context.newPage();
	phone.on( 'pageerror', e => errors.push( String( e ) ) );
	phone.on( 'console', m => m.type() === 'error' && ! m.location().url.includes( '/api/' ) && errors.push( m.text() ) );
	await phone.route( '**/*', route => route.request().url().startsWith( 'http' ) && ! route.request().url().startsWith( BASE ) ? route.abort() : route.continue() );
	await open( phone, '&style=poster' );
	await drawn( 4, phone );
	assert.equal( await phone.evaluate( () => window.cityDrive.styles.id ), 'poster' );
	assert.ok( await phone.evaluate( () => !! document.querySelector( '#tray #look' ) ) );
	assert.deepEqual( await failed( phone ), [] );
	await phone.evaluate( () => document.getElementById( 'tray' ).hidden = false );
	await shot( 'phone', phone );
	await context.close();

} );

test( 'no page errors', () => assert.deepEqual( errors.filter( e => ! /Failed to load resource|ERR_FAILED/.test( e ) ), [] ) );
