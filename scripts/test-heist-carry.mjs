// node --test scripts/test-heist-carry.mjs: Highway Heist's garage going with the account from one device to
// another (carry.js, worker/drive/heist-saves.js): the sums, the Worker's handlers over node's SQLite, and two
// browsers at the real page on the dev server. SHOTS=<dir> keeps pictures of it.

import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { after, before, beforeEach, describe, test } from 'node:test';
import { buyCar, buyUpgrade, freshSave, joinSaves, priceOf, readSave, sameSave } from '../src/drive-app/heist/highway/jobs.js';
import { errorResponse, json, sha256Hex } from '../worker/http.js';
import { getMe, signOut } from '../worker/drive/accounts.js';
import { getHeistSave, postHeistSave } from '../worker/drive/heist-saves.js';
import { startVite } from './worker-harness.mjs';

const { chromium } = createRequire( import.meta.url )( 'playwright' ), PORT = 5604, BASE = `http://127.0.0.1:${ PORT }`, SHOTS = process.env.SHOTS;
const DIR = new URL( '../worker/drive/migrations/', import.meta.url );
const career = ( more, buys = [] ) => { const save = { ...freshSave(), ...more }; for ( const id of buys ) assert.ok( id === 'estate' || id === 'muscle' ? buyCar( save, id ) : buyUpgrade( save, id ), id ); return readSave( JSON.stringify( save ) ); };

test( 'two careers that never met: everything from both, and what both bought is paid for once', () => {

	const phone = career( { cash: 20000, done: { vegas: 80, tahoe: 90 }, medals: { vegas: 3, tahoe: 1 }, runs: 4, at: 'keywest' }, [ 'engine', 'engine', 'estate' ] ), pc = career( { cash: 9000, done: { vegas: 70 }, medals: { vegas: 5 }, runs: 2 }, [ 'engine', 'dot' ] );
	const both = joinSaves( phone, pc );
	assert.equal( both.cash, phone.cash + pc.cash + priceOf( 'engine', 0 ) );
	assert.deepEqual( [ both.ups.engine, both.ups.dot, both.cars.join(), both.done.vegas, both.medals.vegas, both.done.tahoe, both.runs, both.at, both.car ], [ 2, 1, 'banger,estate', 70, 7, 90, 6, 'keywest', 'estate' ] );
	assert.ok( sameSave( joinSaves( phone, pc ), { ...joinSaves( pc, phone ), at: both.at, car: both.car } ), 'whichever way round' );

} );

test( 'later on, only what\'s new since is added; nothing\'s counted twice', () => {

	const was = career( { cash: 5000, runs: 3, done: { vegas: 80 }, medals: { vegas: 1 } } );
	assert.ok( sameSave( joinSaves( was, was, was ), was ) );
	const phone = structuredClone( was ), pc = structuredClone( was );
	phone.cash += 3000; phone.runs ++; assert.ok( buyUpgrade( pc, 'engine' ) );
	const both = joinSaves( phone, pc, was );
	assert.deepEqual( [ both.cash, both.runs, both.ups.engine ], [ 5000 + 3000 - priceOf( 'engine', 0 ), 4, 1 ] );
	assert.ok( sameSave( joinSaves( both, both, both ), both ) );

} );

let vite, browser, db, env, lose, down;
if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
function d1() {

	const sql = new DatabaseSync( ':memory:' );
	for ( const file of readdirSync( DIR ).sort() ) sql.exec( readFileSync( new URL( file, DIR ), 'utf8' ) );
	const run = ( text, args ) => { const s = sql.prepare( text ); if ( /^\s*(SELECT|WITH)/i.test( text ) ) return { results: s.all( ...args ), meta: { changes: 0 } }; return { results: [], meta: { changes: Number( s.run( ...args ).changes ) } }; };
	const prepare = text => { let args = []; const one = { bind: ( ...v ) => { args = v; return one; }, all: async () => run( text, args ), run: async () => run( text, args ), first: async () => run( text, args ).results[ 0 ] ?? null, now: () => run( text, args ) }; return one; };
	return { sql, prepare, batch: async list => list.map( s => s.now() ) };

}
// (A session's token is 43 letters.)
const whole = token => token.padEnd( 43, 'x' );
const signIn = async ( account, token ) => db.sql.prepare( 'INSERT INTO sessions ( token_hash, account_id, created_at, expires_at ) VALUES ( ?, ?, 0, ? )' ).run( await sha256Hex( whole( token ) ), account, Date.now() + 1e9 );
const kept = ( id = 1 ) => { const row = db.sql.prepare( 'SELECT save, rev FROM heist_saves WHERE account_id = ?' ).get( id ); return row && { rev: row.rev, ...JSON.parse( row.save ) }; };
async function answerTo( asked, token ) {

	const url = new URL( asked.url ), body = asked.body, request = new Request( url.href.replace( 'http:', 'https:' ), { method: asked.method, headers: { 'Content-Type': 'application/json', ...token ? { Cookie: COOKIES.map( name => `${ name }=${ whole( token ) }` ).join( '; ' ) } : {} }, ...body ? { body } : {} } );
	const context = { request, env, url: new URL( request.url ), now: Date.now(), limits: { take: async () => ( { ok: true } ) } };
	try {

		if ( url.pathname === '/api/config' ) return json( { turnstileSiteKey: 'k', passwords: true } );
		if ( url.pathname === '/api/me' ) return await getMe( context );
		if ( url.pathname === '/api/heist-save' ) return await ( asked.method === 'POST' ? postHeistSave : getHeistSave )( context );
		if ( url.pathname === '/api/session' && asked.method === 'DELETE' ) return await signOut( context );
		if ( url.pathname === '/api/player/mine' ) return json( { player: null } );
		return json( { error: 'no' }, 404 );

	} catch ( err ) { return errorResponse( err ); }

}
const COOKIES = [ '__Host-wd_session', 'wd_session' ];
beforeEach( () => { db = d1(); env = { DB: db }; lose = down = false; for ( const id of [ 1, 2 ] ) db.sql.prepare( 'INSERT INTO accounts ( id, google_sub, email, name, created_at, last_login_at ) VALUES ( ?, ?, \'\', ?, 0, 0 )' ).run( id, `none:${ id }`, `Driver ${ id }` ); } );

test( 'the Worker: nobody\'s signed out, one write at a time, and only your own', async () => {

	await signIn( 1, 'a' ); await signIn( 2, 'b' );
	const get = async token => ( await answerTo( { url: `${ BASE }/api/heist-save`, method: 'GET' }, token ) ).json(), post = async ( token, body ) => { const r = await answerTo( { url: `${ BASE }/api/heist-save`, method: 'POST', body: JSON.stringify( body ) }, token ); return { status: r.status, ...await r.json() }; };
	assert.deepEqual( await get(), { by: null } );
	assert.equal( ( await post( undefined, { by: '1', rev: 0, mark: 'mark-one', save: {} } ) ).status, 401 );
	assert.deepEqual( await get( 'a' ), { by: '1', rev: 0, save: null, marks: [] } );
	const first = await post( 'a', { by: '1', rev: 0, mark: 'mark-one', save: { cash: 500, car: 'tank', junk: 1 } } );
	assert.deepEqual( [ first.rev, first.save.cash, first.save.car, first.save.junk, first.marks.join(), first.stale ], [ 1, 500, 'banger', undefined, 'mark-one', undefined ] );
	assert.ok( ( await post( 'a', { by: '1', rev: 0, mark: 'mark-two', save: { cash: 9 } } ) ).stale );
	assert.ok( ( await post( 'b', { by: '1', rev: 1, mark: 'mark-two', save: { cash: 9 } } ) ).stale );
	assert.equal( kept().cash, 500 ); assert.equal( kept( 2 ), undefined );
	assert.equal( ( await post( 'a', { by: '1', rev: 1, mark: 'no', save: {} } ) ).status, 400 );
	db.sql.exec( 'PRAGMA foreign_keys = ON; DELETE FROM accounts WHERE id = 1' ); assert.equal( kept(), undefined, 'gone with the account' );

} );

describe( 'in the page', { timeout: 4 * 60000 }, () => {

	before( async () => { vite = await startVite( PORT, {}, 'vite.drive.config.js' ); browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } ); } );
	after( async () => { await browser?.close(); vite?.stop(); } );
	async function device( save, token, phone = false ) {

		const context = await browser.newContext( phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } } ), page = await context.newPage(), errors = [], who = { token };
		page.on( 'pageerror', e => errors.push( e.message ) );
		await context.addInitScript( save => { if ( save && ! localStorage.getItem( 'highway-heist.save' ) ) localStorage.setItem( 'highway-heist.save', JSON.stringify( save ) ); }, save );
		await page.route( '**/api/**', async route => {

			const asked = route.request();
			if ( ! new URL( asked.url() ).pathname.startsWith( '/api/' ) ) return route.fallback();
			if ( down ) return route.abort();
			const answer = await answerTo( { url: asked.url(), method: asked.method(), body: asked.postData() }, who.token );
			if ( lose && asked.method() === 'POST' ) { lose = false; return route.abort(); }
			await route.fulfill( { status: answer.status, headers: Object.fromEntries( answer.headers ), body: await answer.text() } );

		} );
		const open = async () => { await page.goto( `${ BASE }/heist/highway/index.html` ); await page.waitForFunction( () => window.highway ); };
		await open();
		const until = cash => page.waitForFunction( cash => window.highway.save.cash === cash, cash, { timeout: 15000 } );
		return { page, errors, open, who, until, cash: () => page.evaluate( () => window.highway.save.cash ), line: () => page.locator( '#carry' ).textContent(), back: () => page.evaluate( async () => { const now = Date.now; Date.now = () => now() + 60000; document.dispatchEvent( new Event( 'visibilitychange' ) ); Date.now = now; } ) };

	}
	const settled = async ( rev, id = 1 ) => { for ( let i = 0; i < 100 && ( kept( id )?.rev ?? 0 ) < rev; i ++ ) await new Promise( r => setTimeout( r, 100 ) ); assert.equal( kept( id )?.rev, rev ); };

	test( 'a phone and a computer, each with a career: one garage, and it keeps up', async () => {

		await signIn( 1, 'a' );
		const phone = await device( career( { cash: 7000, done: { vegas: 80, tahoe: 80 } } ), 'a', true );
		await settled( 1 ); assert.match( await phone.line(), /Saved to your account/ );
		const pc = await device( career( { cash: 1000, done: { vegas: 90 } } ), 'a' );
		await pc.until( 8000 ); await settled( 2 );
		assert.equal( await pc.page.locator( '#jobs button:not(:disabled)' ).count(), 3 );
		await pc.page.click( '[data-up=dot]' ); await settled( 3 );
		await phone.back(); await phone.until( 8000 - priceOf( 'dot', 0 ) );
		assert.equal( await phone.page.evaluate( () => window.highway.save.ups.dot ), 1 );
		// Opened again, nothing's added twice, and nothing's written that's the same.
		await pc.open(); await phone.open(); await new Promise( r => setTimeout( r, 1800 ) );
		assert.deepEqual( [ await pc.cash(), await phone.cash(), kept().rev ], [ 5500, 5500, 3 ] );
		if ( SHOTS ) { await pc.page.screenshot( { path: `${ SHOTS }/carry-pc.png` } ); await phone.page.screenshot( { path: `${ SHOTS }/carry-phone.png` } ); }
		assert.deepEqual( [ ...phone.errors, ...pc.errors ], [] );

	} );

	test( 'an answer that\'s lost, and no connection: caught up later, counted once', async () => {

		await signIn( 1, 'a' );
		lose = true;
		const pc = await device( career( { cash: 7000 } ), 'a' );
		await settled( 1 ); await new Promise( r => setTimeout( r, 300 ) );
		await pc.open(); await new Promise( r => setTimeout( r, 1500 ) );
		assert.deepEqual( [ await pc.cash(), kept().cash, kept().rev ], [ 7000, 7000, 1 ] );
		down = true;
		await pc.page.click( '[data-up=dot]' ); await new Promise( r => setTimeout( r, 1800 ) );
		assert.equal( kept().cash, 7000 );
		down = false;
		await pc.open(); await settled( 2 ); assert.equal( kept().cash, 4500 ); assert.equal( await pc.cash(), 4500 );

	} );

	test( 'signed out it\'s this browser\'s; signing in takes it along; somebody else gets their own', async () => {

		const pc = await device( career( { cash: 7000 } ), null, true );
		await pc.page.waitForSelector( '#carry:not([hidden])' ); assert.match( await pc.line(), /Sign in/ );
		assert.ok( await pc.page.evaluate( () => document.querySelector( '#sign-in' ).getBoundingClientRect().right <= innerWidth - 20 ), 'the line runs off a phone\'s screen' );
		await pc.page.click( '#sign-in' ); await pc.page.waitForSelector( '#account[open] input' );
		if ( SHOTS ) await pc.page.screenshot( { path: `${ SHOTS }/carry-sign-in.png` } );
		await pc.page.click( '#account button.close' );
		assert.equal( kept(), undefined );
		await signIn( 1, 'a' ); await signIn( 2, 'b' );
		pc.who.token = 'a'; await pc.open(); await settled( 1 ); assert.equal( kept().cash, 7000 );
		pc.who.token = 'b'; await pc.open(); await pc.until( 0 ); assert.equal( kept( 2 ), undefined );
		pc.who.token = 'a'; await pc.open(); await pc.until( 7000 ); assert.equal( kept().rev, 1 );
		// Out by the panel, playing on, and in again: what was won signed out goes along too.
		await pc.page.click( '#sign-in' ); await pc.page.waitForSelector( '#account[open] .account-out' );
		if ( SHOTS ) await pc.page.screenshot( { path: `${ SHOTS }/carry-signed-in.png` } );
		await pc.page.click( '#account .account-out button' ); await pc.page.waitForFunction( () => /Sign in/.test( document.querySelector( '#carry' ).textContent ) );
		await pc.page.click( '[data-up=dot]' ); await signIn( 1, 'c' ); pc.who.token = 'c'; await pc.open(); await settled( 2 ); assert.equal( kept().cash, 4500 );
		assert.deepEqual( pc.errors, [] );

	} );

} );
