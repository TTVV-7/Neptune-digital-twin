// npm run test:loading-games-ui: the loading games' all-time boards in a real browser (city/index.html's
// cityLoad, city/loading-bests.js), against the real Worker (`wrangler dev`) behind Vite's proxy: a run
// played with the mouse while a city loads, a name put to it by the Enter button, its place on the board
// in the game and in the Leaderboard, a run finished before the cover's lifted, and on a phone (the game
// in a worker) a run posted for a player who has a name already.
//
// Nothing of the city's drawn. TEST_VITE_PORT, TEST_DRIVE_WORKER_PORT: the ports;
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { makeVisit } from '../worker/drive/visits.js';
import { startVite, startWorker } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5215;
const WORKER_PORT = Number( process.env.TEST_DRIVE_WORKER_PORT ) || 9241;
const SHOTS = process.env.TEST_SCREENSHOTS;
const SECRET = '1x0000000000000000000000000000000AA';
const BASE = `http://127.0.0.1:${ PORT }`;

let worker, vite, browser, desk;
const errors = [];

async function open( options, query, stored = {} ) {

	const visit = await makeVisit( { TURNSTILE_SECRET: SECRET }, Date.now() );
	const context = await browser.newContext( options );
	await context.addInitScript( ( { visit, stored } ) => {

		if ( window !== top ) return;
		sessionStorage.setItem( 'world-drive.city-visit', visit );
		for ( const [ key, value ] of Object.entries( stored ) ) localStorage.setItem( key, value );

	}, { visit, stored } );
	const page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'response', async res => /\/api\/(loading-best|player)/.test( res.url() ) && res.status() >= 400 && errors.push( `${ res.url() } ${ res.status() } ${ await res.text().catch( () => '' ) }` ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?trees=0&grass=0&loan=0&wild=0&under=0&${ query }`, { waitUntil: 'commit' } );
	return page;

}

const shot = async ( page, name ) => { if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } ); };
const api = async query => ( await fetch( `${ worker.base }/api/loading-best${ query }` ) ).json();
// The game, in its frame.
// (window.game is the canvas of that id until the game itself is there, so its look() is what to wait for.)
const gameOf = async page => { await page.waitForFunction( () => document.querySelector( '#warmup iframe' ), null, { timeout: 120000 } ); const frame = await ( await page.$( '#warmup iframe' ) ).contentFrame(); await frame.waitForFunction( () => window.game?.look ); return frame; };
// Floors dropped on the tower, when the block's over it, till there are this many.
const build = ( frame, floors ) => frame.evaluate( floors => new Promise( done => {

	const next = () => {

		const { stack, streak, over } = window.game.look();
		if ( streak >= floors || over ) return done( streak );
		if ( stack.block && Math.abs( stack.block.x - stack.floors[ stack.floors.length - 1 ].x ) < 12 ) dispatchEvent( new PointerEvent( 'pointerdown', { clientX: 30, clientY: 300, cancelable: true } ) );
		setTimeout( next, 4 );

	};
	next();

} ), floors );

// The city's not drawn from here on (a software renderer takes seconds a frame).
const undrawn = page => page.evaluate( () => { window.cityDrive.renderer.render = () => {}; } );

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	[ worker, vite ] = await Promise.all( [
		startWorker( { port: WORKER_PORT, config: 'wrangler.drive.jsonc', vars: { GOOGLE_MAPS_API_KEY: '', TURNSTILE_SECRET: SECRET, TURNSTILE_SITE_KEY: '1x00000000000000000000AA', NAMES_PER_VISITOR_DAILY: '1000' } } ),
		startVite( PORT, { DRIVE_API: `http://127.0.0.1:${ WORKER_PORT }` }, 'vite.drive.config.js' ),
	] );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--site-per-process' ] } );

} );

after( async () => {

	await browser?.close();
	vite?.stop();
	worker?.stop();

} );

test( 'a run played while the city loads is asked a name for, and goes on the all-time board', async () => {

	desk = await open( { viewport: { width: 1280, height: 760 } }, 'warmup=1&game=stack' );
	const frame = await gameOf( desk );
	const got = await build( frame, 6 );
	assert.ok( got >= 3, `floors ${ got }` );
	await shot( desk, '1-playing' );
	await desk.waitForSelector( '#warmup .enter', { timeout: 240000 } );
	await undrawn( desk );
	if ( got < 5 ) await build( frame, 6 );
	await desk.waitForSelector( '#warmup .loading-name' );
	assert.match( await desk.textContent( '.loading-name .say' ), /^Tower stack: \d+ floors\./ );
	await shot( desk, '2-name' );
	// Enter in the name's box posts it, and doesn't go into the city.
	await desk.fill( '.loading-name input', 'Stacker' );
	await desk.press( '.loading-name input', 'Enter' );
	await desk.waitForSelector( '.loading-name', { state: 'detached', timeout: 20000 } );
	assert.equal( await desk.evaluate( () => window.cityLoad.active ), true );
	await desk.waitForFunction( () => Object.values( JSON.parse( localStorage.getItem( 'world-drive.loading-runs' ) ) ).every( run => run.by ), null, { timeout: 20000 } );
	const { rows } = await api( '?game=stack' );
	assert.equal( rows.length, 1 );
	assert.equal( rows[ 0 ].name, 'Stacker' );
	assert.ok( rows[ 0 ].score >= 5 );
	await desk.waitForTimeout( 1500 );
	await shot( desk, '3-on-the-board' );

} );

test( 'the Leaderboard has the loading games, a board for each', async () => {

	await desk.click( '#warmup #enter' );
	await desk.waitForSelector( '#menu:visible' );
	await desk.click( '#menu .to-board' );
	await desk.click( '#leaderboard [data-world="games"]' );
	await desk.click( '#leaderboard [data-game="stack"]' );
	await desk.waitForSelector( '#leaderboard .rows li.me' );
	assert.match( await desk.textContent( '#leaderboard .rows li' ), /Stacker.*floors/ );
	assert.equal( await desk.isVisible( '#leaderboard .tabs' ), false, 'all time only' );
	assert.equal( await desk.locator( '#leaderboard .games button' ).count(), 7 );
	await shot( desk, '4-leaderboard' );
	await desk.click( '#leaderboard [data-game="park"]' );
	await desk.waitForFunction( () => /No one.s on Park it/.test( document.querySelector( '#leaderboard .status' ).textContent ) );
	await desk.click( '#leaderboard [data-world="city"]' );
	assert.equal( await desk.isVisible( '#leaderboard .tabs' ), true );
	assert.equal( await desk.isVisible( '#leaderboard .games' ), false );
	await desk.click( '#leaderboard .close' );

} );

test( 'going straight in waits for a run that\'s under way, and not for anyone who isn\'t playing', async () => {

	assert.equal( await desk.evaluate( async () => { window.cityLoad.start( 'Testville' ); await window.cityLoad.finish(); return window.cityLoad.active; } ), false );
	await desk.evaluate( () => { window.cityLoad.start( 'Testville' ); } );
	let frame = await gameOf( desk );
	await frame.evaluate( () => { for ( let i = 0; i < 9 && window.game.look().mode !== 'stack'; i ++ ) { const { next } = window.game.look(); window.game.tap( next.x + 5, next.y + 5 ); } } );
	assert.ok( await build( frame, 4 ) >= 3 );
	await desk.evaluate( () => { window.done = false; window.cityLoad.finish().then( () => { window.done = true; } ); } );
	await desk.waitForSelector( '#warmup .enter' );
	assert.deepEqual( await desk.evaluate( () => [ window.cityLoad.holding, window.cityLoad.active, window.done, !! window.cityLoad.box ] ), [ true, true, false, true ] );
	// The run over (a floor dropped on nothing): how it went for a moment, then in.
	await frame.evaluate( () => new Promise( done => { const next = () => { const { stack, over } = window.game.look(); if ( over ) return done(); const under = stack.floors[ stack.floors.length - 1 ]; if ( Math.abs( stack.block.x - under.x ) > under.w ) window.game.tap( 30, 300 ); setTimeout( next, 4 ); }; next(); } ) );
	await desk.waitForFunction( () => window.done && ! window.cityLoad.active && ! window.cityLoad.holding, null, { timeout: 15000 } );
	await desk.context().close();

} );

test( 'on a phone, a player with a name has their best posted without a word', async () => {

	const visit = await makeVisit( { TURNSTILE_SECRET: SECRET }, Date.now() );
	const made = await ( await fetch( `${ worker.base }/api/player`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: worker.base }, body: JSON.stringify( { name: 'Thumbs', visit } ) } ) ).json();
	assert.ok( made.id, JSON.stringify( made ) );
	const phone = await open( { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }, 'warmup=1&game=stack', { 'world-drive.player': JSON.stringify( made ) } );
	await phone.waitForSelector( '#warmup', { timeout: 120000 } );
	const framed = await phone.$( '#warmup iframe' );
	await phone.waitForSelector( '#warmup .enter', { timeout: 240000 } );
	await undrawn( phone );
	await shot( phone, '5-phone' );
	// (The game's out of reach in a worker: a run is told as it tells one.)
	if ( framed ) await ( await framed.contentFrame() ).evaluate( () => parent.postMessage( { cityWarmup: { run: { game: 'odd', score: 7, seconds: 20 } } }, '*' ) );
	else await phone.evaluate( () => window.cityLoad.told( { run: { game: 'odd', score: 7, seconds: 20 } } ) );
	assert.equal( await phone.$( '.loading-name' ), null );
	await phone.evaluate( () => document.getElementById( 'enter' ).click() );
	// (It's up for a few seconds only, which a busy test machine may miss: its words stay.)
	await phone.waitForFunction( () => /./.test( document.querySelector( '#best-card .title' ).textContent ), null, { timeout: 30000 } );
	assert.match( await phone.textContent( '#best-card' ), /Odd one out: 7\s+Your best yet · #1 all time/ );
	await shot( phone, '6-phone-card' );
	assert.deepEqual( ( await api( '?game=odd' ) ).rows.map( row => [ row.name, row.score ] ), [ [ 'Thumbs', 7 ] ] );

} );

test( 'nothing went wrong on the way', () => assert.deepEqual( errors, [] ) );
