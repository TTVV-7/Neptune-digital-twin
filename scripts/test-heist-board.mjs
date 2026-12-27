// node --test scripts/test-heist-board.mjs: the 2D heists' all-time boards in the real pages
// (src/drive-app/heist/board.js) on the dev server, with the Worker's own handlers over node's SQLite
// behind them and a stand-in for Cloudflare's robot check. SHOTS=<dir> keeps pictures of it.

import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { after, before, beforeEach, describe, test } from 'node:test';
import { errorResponse } from '../worker/http.js';
import { miniBoard, postMini } from '../worker/drive/mini-boards.js';
import { createPlayer } from '../worker/drive/players.js';
import { nameKey } from '../worker/drive/names.js';
import { makeVisit } from '../worker/drive/visits.js';
import { robot } from './heist-robot.mjs';
import { startVite } from './worker-harness.mjs';

const { chromium } = createRequire( import.meta.url )( 'playwright' ), PORT = 5603, BASE = `http://127.0.0.1:${ PORT }`, SHOTS = process.env.SHOTS;
const DIR = new URL( '../worker/drive/migrations/', import.meta.url );
let vite, browser, db, env, visits, down;
if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
// (Each board's order straight from the rows.)
globalThis.caches = { default: { match: async () => null, put: async () => {}, delete: async () => true } };

function d1() {

	const sql = new DatabaseSync( ':memory:' );
	for ( const file of readdirSync( DIR ).sort() ) sql.exec( readFileSync( new URL( file, DIR ), 'utf8' ) );
	const run = ( text, args ) => { const s = sql.prepare( text ); if ( /^\s*(SELECT|WITH)/i.test( text ) ) return { results: s.all( ...args ), meta: { changes: 0 } }; return { results: [], meta: { changes: Number( s.run( ...args ).changes ) } }; };
	const prepare = text => { let args = []; const one = { bind: ( ...v ) => { args = v; return one; }, all: async () => run( text, args ), run: async () => run( text, args ), first: async () => run( text, args ).results[ 0 ] ?? null, now: () => run( text, args ) }; return one; };
	return { sql, prepare, batch: async list => list.map( s => s.now() ) };

}

before( async () => { vite = await startVite( PORT, {}, 'vite.drive.config.js' ); browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } ); } );
after( async () => { await browser?.close(); vite?.stop(); } );
beforeEach( () => { db = d1(); env = { DB: db, TURNSTILE_SECRET: 'x'.repeat( 40 ) }; visits = 0; down = false; } );

// Others on a board already.
function others( game, scores ) { scores.forEach( ( [ name, score ], n ) => { const id = `Other${ game.slice( 0, 4 ) }${ String( n ).padStart( 7, '0' ) }`; db.sql.prepare( 'INSERT INTO players ( id, secret_hash, name, name_key, created_at, last_seen_at ) VALUES ( ?, ?, ?, ?, ?, ? )' ).run( id, 'x', name, nameKey( name ), n, n ); db.sql.prepare( 'INSERT INTO loading_bests ( game, player_id, score, seconds, created_at, posted_at ) VALUES ( ?, ?, ?, 60, ?, ? )' ).run( game, id, score, Date.now(), 0 ); } ); }

async function open( path, { phone = false, wide = false, stored = {} } = {} ) {

	const context = await browser.newContext( phone ? { viewport: wide ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOTS ? 2 : 1 } );
	await context.addInitScript( stored => { window.turnstile = { render( box, { callback } ) { setTimeout( () => callback( 'token' ), 30 ); return 'w'; }, remove() {} }; for ( const [ k, v ] of Object.entries( stored ) ) localStorage.setItem( k, v ); }, stored );
	const page = await context.newPage(), errors = [];
	page.on( 'pageerror', e => errors.push( e.message ) );
	const limits = { take: async () => ( { ok: true } ) };
	await page.route( '**/api/**', async route => {

		const asked = route.request(), url = new URL( asked.url() ), now = Date.now(), body = asked.postData();
		if ( ! /^\/api\//.test( url.pathname ) ) return route.fallback();
		if ( down ) return route.abort();
		let answer;
		try {

			const request = new Request( url, { method: asked.method(), headers: { 'Content-Type': 'application/json' }, ...body ? { body } : {} } );
			if ( url.pathname === '/api/config' ) answer = Response.json( { turnstileSiteKey: 'k' } );
			else if ( url.pathname === '/api/visit' ) { visits ++; assert.equal( JSON.parse( body ).start, 'heist' ); answer = Response.json( { free: true, globe: true, world: 'earth', visit: await makeVisit( env, now, 'free' ) } ); }
			else if ( url.pathname === '/api/player' ) answer = await createPlayer( { request, env, limits, now } );
			else if ( url.pathname === '/api/mini-board' ) answer = await ( asked.method() === 'POST' ? postMini : miniBoard )( { request, env, url, now, limits } );
			else return route.fulfill( { status: 404, body: '{}' } );

		} catch ( err ) { answer = errorResponse( err ); }
		await route.fulfill( { status: answer.status, headers: Object.fromEntries( answer.headers ), body: await answer.text() } );

	} );
	await page.goto( BASE + path );
	const shot = name => SHOTS ? page.screenshot( { path: `${ SHOTS }/${ name }.png` } ) : null;
	return { page, context, errors, shot };

}
// A getaway with this much still in the boot, or one that went wrong.
const getaway = ( page, cash, how = 'MADE IT' ) => page.evaluate( async ( [ cash, how ] ) => { const h = window.highway; h.byHand(); h.begin(); h.frame( 1 / 30 ); Object.assign( h.run.state, { loot: cash, full: Math.max( cash, h.run.state.full ), over: how, on: false, time: 71.4 } ); h.over(); }, [ cash, how ] ).then( () => page.waitForSelector( '#end:not([hidden])' ) );
const NAMES = [ 'Getaway Gail', 'Two Lane Tony', 'ferrywoman', 'Slow Eddie', 'Nitro Nan', 'Bumper', 'Marta', 'K-9', 'Late Again', 'Oil Slick', 'Kerb Crawler', 'Sunday Driver', 'Aunt Vera', 'Lefty', 'Hugo', 'Mirrors', 'No Plates', 'Tailgate', 'Pit Stop', 'Zed', 'Clutch', 'Wren' ];

describe( 'the heists\' all-time boards', { timeout: 6 * 60000 }, () => {

	test( 'Highway Heist: no name yet, one is asked for, and the run goes up; the next best goes up by itself', async () => {

		others( 'highway-heist', NAMES.map( ( name, i ) => [ name, 180000 - i * 8100 ] ) );
		const { page, context, errors, shot } = await open( '/heist/highway/index.html' );
		await page.waitForFunction( () => window.highway );
		assert.equal( visits, 0, 'nobody is checked for just playing' );
		await getaway( page, 4330 );
		await page.waitForSelector( '#end-board form' );
		await shot( 'highway-end-ask' );
		await page.fill( '#end-board input', 'x' );
		await page.click( '#end-board button' );
		await page.waitForFunction( () => /3 to 16/.test( document.querySelector( '#end-board .say' ).textContent ) );
		await page.fill( '#end-board input', 'getaway gail' );
		await page.click( '#end-board button' );
		await page.waitForFunction( () => /taken/.test( document.querySelector( '#end-board .say' ).textContent ) );
		await page.fill( '#end-board input', 'Tyre Kicker' );
		await page.press( '#end-board input', 'Enter' );
		await page.waitForFunction( () => /#23 of 23 all time/.test( document.querySelector( '#end-board' ).textContent ) );
		assert.equal( visits, 1 );
		await shot( 'highway-end-posted' );
		await page.click( '#top-end' );
		await page.waitForSelector( '#board li.me' );
		assert.equal( await page.locator( '#board li' ).count(), 21 );
		assert.match( await page.textContent( '#board li.me' ), /23Tyre Kicker\$4,3/ );
		await shot( 'highway-board' );
		// Esc shuts the board and nothing else.
		await page.keyboard.press( 'Escape' );
		assert.equal( await page.evaluate( () => [ document.querySelector( '#board' ).open, window.highway.mode ].join() ), 'false,end' );
		// A lost one doesn't count, nor a smaller one.
		db.sql.exec( 'UPDATE loading_bests SET posted_at = 0' );
		await getaway( page, 9000, 'WRECKED' );
		assert.equal( await page.textContent( '#end-board' ), '' );
		await getaway( page, 20000 );
		await page.waitForFunction( () => /#1[0-9]|#2[0-2]/.test( document.querySelector( '#end-board' ).textContent ) );
		assert.equal( visits, 1 );
		assert.deepEqual( errors, [] );
		await context.close();

	} );

	test( 'no answer: the run is kept, the game goes on, and it goes up after the next one', async () => {

		const { page, context, errors } = await open( '/heist/highway/index.html' );
		await page.waitForFunction( () => window.highway );
		await getaway( page, 500 );
		await page.fill( '#end-board input', 'Offline Olga' );
		down = true;
		await page.click( '#end-board button' );
		await page.waitForFunction( () => /isn't answering/.test( document.querySelector( '#end-board .say' ).textContent ) );
		down = false;
		await page.click( '#end-board button' );
		await page.waitForFunction( () => /#1 of 1 all time/.test( document.querySelector( '#end-board' ).textContent ) );
		db.sql.exec( 'UPDATE loading_bests SET posted_at = 0' );
		down = true;
		await getaway( page, 30000 );
		await page.waitForFunction( () => /Your best is kept/.test( document.querySelector( '#end-board' ).textContent ) );
		down = false;
		await getaway( page, 0, 'BUSTED' );
		await page.waitForFunction( () => /#1 of 1 all time/.test( document.querySelector( '#end-board' ).textContent ) );
		assert.ok( db.sql.prepare( 'SELECT score FROM loading_bests' ).get().score >= 30000 );
		assert.deepEqual( errors, [] );
		await context.close();

	} );

	test( 'on a phone, either way up, the end and the board fit', async () => {

		others( 'highway-heist', NAMES.map( ( name, i ) => [ name, 180000 - i * 8100 ] ) );
		others( 'hometown-heist', NAMES.map( ( name, i ) => [ `${ name.slice( 0, 14 ) } 2`, 250000 - i * 9870 ] ) );
		for ( const wide of [ false, true ] ) for ( const path of [ '/heist/highway/index.html', '/heist/index.html' ] ) {

			const { page, context, errors, shot } = await open( path, { phone: true, wide } ), tag = `${ path.includes( 'highway' ) ? 'highway' : 'hometown' }-phone${ wide ? '-wide' : '' }`;
			await page.waitForFunction( () => window.highway || window.heist );
			await shot( `${ tag }-title` );
			if ( path.includes( 'highway' ) ) { await getaway( page, 4330 ); await page.waitForSelector( '#end-board form' ); await shot( `${ tag }-end` ); await page.click( '#top-end' ); } else await page.click( '#top' );
			await page.waitForSelector( '#board li' );
			await shot( `${ tag }-board` );
			const box = await page.locator( '#board' ).boundingBox(), { width, height } = page.viewportSize();
			assert.ok( box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height, JSON.stringify( box ) );
			assert.equal( await page.evaluate( () => document.querySelector( '#board' ).scrollWidth <= document.querySelector( '#board' ).clientWidth ), true );
			const shut = await page.locator( '#board .close' ).boundingBox();
			assert.ok( shut.y + shut.height <= height, 'BACK is in sight' );
			await page.click( '#board .close' );
			assert.deepEqual( errors, [] );
			await context.close();

		}

	} );

	// (Its map comes from the net: only looked at by hand, with SHOTS.)
	test( 'Hometown Heist: a run\'s cash goes up', { skip: ! SHOTS }, async () => {

		others( 'hometown-heist', NAMES.map( ( name, i ) => [ name, 250000 - i * 9870 ] ) );
		const { page, context, errors, shot } = await open( '/heist/index.html?place=38.7115,-9.1375&name=Lisbon' );
		await page.waitForFunction( () => window.heist?.ready, null, { timeout: 60000 } );
		await shot( 'hometown-title' );
		await page.evaluate( robot );
		const cash = await page.evaluate( async () => { const h = window.heist; h.byHand(); h.begin(); for ( let i = 0; i < 1500 && h.mode !== 'over'; i ++ ) { h.frame( 1 / 15 ); if ( h.mode === 'loading' || i % 10 === 0 ) await new Promise( r => setTimeout( r, 10 ) ); if ( h.mode === 'play' && h.game.state.time > 8 ) { h.game.state.cash += 1000; h.game.state.over = 'WRECKED'; } } return h.game.state.cash; } );
		await page.waitForSelector( '#end-board form', { timeout: 20000 } );
		await shot( 'hometown-end-ask' );
		await page.fill( '#end-board input', 'Tyre Kicker' );
		await page.click( '#end-board button' );
		await page.waitForFunction( () => /all time$/.test( document.querySelector( '#end-board' ).textContent ) );
		await shot( 'hometown-end-posted' );
		assert.equal( db.sql.prepare( 'SELECT score FROM loading_bests ORDER BY created_at DESC, seconds DESC' ).all().some( row => row.score === cash ), true );
		await page.click( '#top-end' ); await page.waitForSelector( '#board li' ); await shot( 'hometown-board' );
		assert.deepEqual( errors, [] );
		await context.close();

	} );

} );
