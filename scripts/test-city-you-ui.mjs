// npm run test:city-you-ui: City Drive as part of World Drive (src/drive-app/city/you.js) in a real
// browser, against the real Worker (`wrangler dev`) behind Vite's proxy: the level and coins on the
// screen, points won driving there as XP and on City Drive's own leaderboard under a nickname, the
// sheet with the account, a goal done and the next one, a place to reach with its beam, the rides a
// level brings, and the way back to the globe at the spot you're at; on a phone, none of it over the
// buttons, upright or on its side; and with no Worker at all, still a level and goals.
//
// The scene isn't drawn while it's tested, as in test-city-main-game-ui.mjs. TEST_VITE_PORT picks
// Vite's port (the Worker-less one is the next), TEST_DRIVE_WORKER_PORT the Worker's;
// TEST_SCREENSHOTS=<folder> saves pictures (slow: those frames are drawn).

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { makeVisit } from '../worker/drive/visits.js';
import { startVite, startWorker } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5205;
const WORKER_PORT = Number( process.env.TEST_DRIVE_WORKER_PORT ) || 9231;
const SHOTS = process.env.TEST_SCREENSHOTS;
const SECRET = '1x0000000000000000000000000000000AA';

let worker, vite, alone, browser, visit, desk, phone, none, asPutDown;
const errors = [];

async function open( options, port = PORT, visit = null ) {

	const base = `http://127.0.0.1:${ port }`;
	const context = await browser.newContext( options );
	if ( visit ) await context.addInitScript( token => sessionStorage.setItem( 'world-drive.city-visit', token ), visit );
	const page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
	page.on( 'response', async res => /\/api\/(score|player)/.test( res.url() ) && res.status() >= 400 && errors.push( `${ res.url() } ${ res.status() } ${ res.request().postData() } ${ await res.text().catch( () => '' ) }` ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( base ) ? route.continue() : route.abort() );
	await page.goto( `${ base }/city/?${ process.env.TEST_QUERY ?? 'trees=0&grass=0&loan=0' }` );
	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
	await page.evaluate( () => {

		const { renderer } = window.cityDrive;
		const render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );

	} );
	return page;

}

async function go( page ) {

	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.driver.grounded, null, { timeout: 60000 } );

}

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => { window.drawing = true; } );
	await page.evaluate( () => new Promise( done => { let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

const goal = page => page.evaluate( () => window.cityDrive.you.goals.goal );
// What the ride's measured as (m): the camera sits as far back as that asks for.
const rideSize = page => page.evaluate( () => Object.fromEntries( [ 'length', 'width', 'height', 'front', 'rear' ].map( side => [ side, Math.round( window.cityDrive.driver[ side ] * 100 ) / 100 ] ) ) );
// Skips to a goal of this kind.
const goalOf = ( page, id ) => page.waitForFunction( id => {

	const { goals } = window.cityDrive.you;
	if ( goals.goal?.id !== id ) goals.skip();
	return goals.goal?.id === id;

}, id, { timeout: 30000, polling: 50 } );

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	worker = await startWorker( { port: WORKER_PORT, config: 'wrangler.drive.jsonc', vars: { GOOGLE_MAPS_API_KEY: '', GOOGLE_CLIENT_ID: 'test.apps.googleusercontent.com', TURNSTILE_SECRET: SECRET, TURNSTILE_SITE_KEY: '1x00000000000000000000AA', NAMES_PER_VISITOR_DAILY: '1000' } } );
	vite = await startVite( PORT, { DRIVE_API: worker.base }, 'vite.drive.config.js' );
	alone = await startVite( PORT + 1, {}, 'vite.drive.config.js' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	visit = await makeVisit( { TURNSTILE_SECRET: SECRET }, Date.now() );
	// (One city open at a time: each takes a few GB in a software renderer.)
	desk = await open( { viewport: { width: 1280, height: 760 } }, PORT, visit );

} );

after( async () => {

	await browser?.close();
	vite?.stop();
	alone?.stop();
	worker?.stop();

} );

test( 'the menu has the leaderboard, the account and the globe, and the board is all worlds\' together', async () => {

	await shot( desk, 'you-menu' );
	await desk.click( '#menu .to-board' );
	await desk.waitForSelector( '#leaderboard[open]' );
	assert.equal( await desk.getAttribute( '#leaderboard [data-world=""]', 'aria-pressed' ), 'true' );
	await desk.click( '#leaderboard .close' );
	// Opened from the menu, it goes back to the menu.
	assert.equal( await desk.evaluate( () => window.cityDrive.driver.active ), false );
	assert.equal( await desk.isVisible( '#menu' ), true );

} );

test( 'your level and coins show as you drive, and a goal comes up', async () => {

	await go( desk );
	asPutDown = await rideSize( desk );
	await desk.waitForSelector( '#you:visible' );
	assert.match( await desk.textContent( '#you' ), /Lv 1.*🪙 \d/ );
	await desk.waitForSelector( '#goal:visible' );
	assert.match( await desk.textContent( '#goal .what' ), /\w+ / );
	await shot( desk, 'you-goal' );

} );

test( 'a goal done pays points, is XP, and another comes', async () => {

	await goalOf( desk, 'street' );
	const xp = await desk.evaluate( () => window.cityDrive.you.progress.progress.xp );
	await desk.evaluate( () => { for ( let i = 0; i < 15; i ++ ) window.cityDrive.you.hit( 'Trash can' ); } );
	await desk.waitForFunction( () => window.cityDrive.you.goals.total === 1 );
	await desk.waitForFunction( xp => window.cityDrive.you.progress.progress.xp > xp, xp );
	assert.ok( await desk.evaluate( () => window.cityDrive.driver.score ) >= 500 );
	await desk.waitForFunction( () => window.cityDrive.you.goals.goal && window.cityDrive.you.goals.goal.id !== 'street', null, { timeout: 15000 } );
	assert.equal( ( await desk.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.city-goals' ) ) ) ).done.street, 1 );

} );

test( 'a place to reach has a beam and a dot, and getting there does it', async () => {

	await goalOf( desk, 'reach' );
	const { place } = await goal( desk );
	await desk.waitForFunction( () => window.cityDrive.scene.getObjectByName( 'goal-beacon' ).visible );
	assert.match( await desk.textContent( '#goal .count' ), /\d+ ?k?m/ );
	await shot( desk, 'you-reach' );
	// (Put there by hand, as the test can't drive the streets: the page takes a long jump for the map's.)
	await desk.evaluate( ( { east, north } ) => window.cityDrive.you.goals.drive( 0.1, { east, north } ), place );
	assert.equal( await desk.evaluate( () => window.cityDrive.you.goals.total ), 2 );

} );

test( 'the score goes up on the board for all worlds and City Drive\'s under a nickname, and the tasks done on theirs', async () => {

	await desk.click( '#you' );
	await desk.waitForSelector( '#you-sheet[open]' );
	assert.equal( await desk.evaluate( () => window.cityDrive.driver.active ), false );
	await desk.waitForFunction( () => ! document.querySelector( '#you-sheet .account' ).hidden, null, { timeout: 60000 } );
	await shot( desk, 'you-sheet' );
	await desk.click( '#you-sheet .rename' );
	await desk.waitForSelector( '#leaderboard[open]' );
	await desk.fill( '#board-name', 'City Tester' );
	await desk.click( '#leaderboard .name-form .primary' );
	await desk.waitForSelector( '#leaderboard .rows li:has-text( "City Tester" )', { timeout: 20000 } );
	await shot( desk, 'you-board' );
	const rows = worker.d1( 'SELECT place FROM scores' );
	assert.ok( JSON.stringify( rows ).includes( 'City Drive' ), JSON.stringify( rows ) );
	assert.equal( await desk.getAttribute( '#leaderboard [data-world=""]', 'aria-pressed' ), 'true' );
	await desk.click( '#leaderboard [data-world="earth"]' );
	await desk.waitForFunction( () => ! document.querySelector( '#leaderboard .rows' ).textContent.includes( 'City Tester' ) );
	await desk.click( '#leaderboard [data-world="city"]' );
	await desk.waitForSelector( '#leaderboard .rows li:has-text( "City Tester" )' );
	// The one done before there was a name (the other was told to the goals alone, by the test); and a
	// landmark, as sights.js tells it.
	await desk.click( '#leaderboard [data-kind="tasks"]' );
	await desk.waitForSelector( '#leaderboard .rows li:has-text( "task done" ) .score:text-is( "1" )', { timeout: 20000 } );
	assert.equal( await desk.isVisible( '#leaderboard [data-world="city"]' ), false );
	await shot( desk, 'you-board-tasks' );
	await desk.click( '#leaderboard .here input' );
	await desk.waitForSelector( '#leaderboard .rows li:has-text( "City Tester" )' );
	await desk.evaluate( () => window.cityDrive.you.deeds.landmark( { id: 7, name: 'Science World' } ) );
	await desk.click( '#leaderboard [data-kind="landmarks"]' );
	await desk.waitForSelector( '#leaderboard .rows li:has-text( "1 landmark found" ), #leaderboard .rows li:has-text( "Science World" )', { timeout: 30000 } );
	await shot( desk, 'you-board-landmarks' );
	await desk.click( '#leaderboard .here input' );
	// Streets driven, as uncover.js tells them: the world's board, and their area's.
	await desk.evaluate( () => {

		const { driven, open } = window.cityDrive.you.streetBoards, area = { id: 'gas', name: 'Gastown', label: 'Gastown, Vancouver', town: { id: 'van', name: 'Vancouver' } };
		driven.drove( area, Array.from( { length: 80 }, ( _, i ) => ( { block: '5441.1450', cell: i * 4, length: 15 } ) ) );
		driven.changed();
		open( area );

	} );
	await desk.waitForSelector( '#leaderboard .rows li:has-text( "City Tester" ):has-text( "1.2 km" ):has-text( "Gastown" )', { timeout: 40000 } );
	assert.equal( await desk.textContent( '#leaderboard .streets [aria-pressed="true"]' ), 'Gastown' );
	await shot( desk, 'you-board-streets' );
	await desk.click( '#leaderboard .streets button:text-is( "Whole world" )' );
	await desk.waitForSelector( '#leaderboard .rows li:has-text( "City Tester" )' );
	assert.equal( await desk.isVisible( '#leaderboard .here' ), false );
	await desk.click( '#leaderboard [data-kind="runs"]' );
	await desk.click( '#leaderboard [data-world=""]' );
	await desk.click( '#leaderboard .close' );
	await desk.click( '#you-sheet .close' );
	await desk.waitForFunction( () => window.cityDrive.driver.active );

} );

test( 'the board shows while you drive, with who to pass, and a press opens the whole of it', async () => {

	await desk.waitForSelector( '#ranks:visible .row.me:has-text( "City Tester" )', { timeout: 20000 } );
	assert.equal( await desk.textContent( '#ranks .chase' ), 'You\'re in front' );
	assert.deepEqual( await desk.evaluate( () => {

		const box = id => document.querySelector( id ).getBoundingClientRect();
		const ranks = box( '#ranks' );
		return [ '#damage', '.dhud-cluster', '#top' ].filter( id => { const q = box( id ); return q.width && ranks.left < q.right && q.left < ranks.right && ranks.top < q.bottom && q.top < ranks.bottom; } );

	} ), [] );
	await shot( desk, 'ranks' );
	await desk.click( '#ranks' );
	await desk.waitForSelector( '#leaderboard[open] .rows li:has-text( "City Tester" )' );
	assert.equal( await desk.getAttribute( '#leaderboard [data-world=""]', 'aria-pressed' ), 'true' );
	// (A click beside it closes it.)
	await desk.mouse.click( 8, 400 );
	await desk.waitForFunction( () => window.cityDrive.driver.active );
	await shot( desk, 'ranks-closed' );
	// The ride's as big on the screen as it was, however many times the board's been open: measured
	// again as it drives on, it once took in the hidden boat it turns into on water.
	assert.deepEqual( await rideSize( desk ), asPutDown );

} );

test( 'the globe button goes to the globe at the spot you\'re at', async () => {

	const at = await desk.evaluate( () => { const { driver, city } = window.cityDrive; return { east: driver.east, north: driver.north, origin: city.data.origin }; } );
	await desk.route( `http://127.0.0.1:${ PORT }/?**`, route => route.fulfill( { contentType: 'text/html', body: 'globe' } ) );
	await desk.click( '#side [data-do="globe"]' );
	await desk.waitForURL( url => url.pathname === '/' );
	const url = new URL( desk.url() );
	assert.match( url.search, /at=/ );
	assert.ok( at.origin, url.href );
	assert.match( decodeURIComponent( url.search ), /49\.\d+/ );
	await desk.close();

} );

test( 'on a phone nothing lies over anything else, upright or on its side', async () => {

	phone = await open( { ...require( 'playwright' ).devices[ 'iPhone 14' ], defaultBrowserType: undefined }, PORT, visit );
	await go( phone );
	// (A beginner's hint takes the goal's place on a phone until it's done or closed, coach.js.)
	await phone.evaluate( () => window.cityDrive.coach.lessons.dismiss() );
	await phone.waitForSelector( '#goal:visible' );
	await phone.waitForSelector( '#ranks:visible' );
	await goalOf( phone, 'street' );
	for ( const size of [ { width: 390, height: 664 }, { width: 375, height: 553 }, { width: 750, height: 342 } ] ) {

		await phone.setViewportSize( size );
		await phone.waitForTimeout( 300 );
		const { over, height } = await phone.evaluate( () => {

			const all = [ ...document.querySelectorAll( '#you, #goal, #ranks, #side button, .dhud-touch button, #steer-stick, #map, #weather, #time, #credit, #damage:not( [hidden] ), .dhud-cluster' ) ].filter( b => b.offsetWidth );
			const boxes = all.map( b => [ b.id || b.className || b.textContent.trim(), b.getBoundingClientRect() ] );
			const hits = [];
			for ( const [ i, [ a, p ] ] of boxes.entries() ) for ( const [ b, q ] of boxes.slice( i + 1 ) ) if ( p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1 ) hits.push( `${ a } / ${ b }` );
			return { over: hits, height: document.getElementById( 'goal' ).offsetHeight };

		} );
		await shot( phone, `phone-${ size.width }` );
		assert.deepEqual( over, [], `at ${ size.width } × ${ size.height }` );
		assert.ok( height < 60, `the goal's ${ height } px tall` );

	}

	await phone.setViewportSize( { width: 390, height: 664 } );
	await phone.waitForTimeout( 300 );
	const size = await rideSize( phone );
	await phone.tap( '#ranks' );
	await phone.waitForSelector( '#leaderboard[open]' );
	await phone.touchscreen.tap( 195, 3 );
	await phone.waitForFunction( () => window.cityDrive.driver.active );
	await shot( phone, 'phone-closed' );
	assert.deepEqual( await rideSize( phone ), size );
	assert.deepEqual( await phone.evaluate( () => [ visualViewport.scale, innerWidth ] ), [ 1, 390 ] );
	await phone.tap( '#you' );
	await phone.waitForSelector( '#you-sheet[open]' );
	await shot( phone, 'phone-sheet' );
	await phone.tap( '#you-sheet .board' );
	await phone.waitForSelector( '#leaderboard[open]' );
	await phone.waitForSelector( '#leaderboard .rows li:has-text( "City Tester" )' );
	await shot( phone, 'phone-board' );
	await phone.tap( '#leaderboard [data-kind="landmarks"]' );
	await phone.waitForSelector( '#leaderboard .rows li:has-text( "Science World" )' );
	await shot( phone, 'phone-board-landmarks' );
	for ( const width of [ 390, 340 ] ) {

		await phone.setViewportSize( { width, height: 664 } );
		assert.ok( await phone.evaluate( () => { const row = document.querySelector( '#leaderboard .kinds' ); return row.scrollWidth <= row.clientWidth; } ), `the five kinds fit at ${ width }` );

	}

	await phone.close();

} );

test( 'with no Worker there\'s still a level and goals, and the switch turns goals off', async () => {

	none = await open( { viewport: { width: 1280, height: 760 } }, PORT + 1 );
	await go( none );
	await none.waitForSelector( '#you:visible' );
	await none.waitForSelector( '#goal:visible' );
	assert.equal( await none.isVisible( '#ranks' ), false );
	await none.evaluate( () => document.getElementById( 'goals' ).click() );
	await none.waitForFunction( () => document.getElementById( 'goal' ).hidden );

} );

test( 'nothing went wrong on the pages', () => assert.deepEqual( errors, [] ) );
