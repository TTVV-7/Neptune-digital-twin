// npm run test:city-friends-ui: friends in City Drive (src/drive-app/friend-list.js, city/others.js) in a real
// browser, against the real Worker (`wrangler dev`) behind Vite's proxy, with the friend, Zoe, played by the
// test over a WebSocket of her own: a nickname picked in the list; Add friend on someone driving near by, and
// her yes; her on the big map, in another city; Go to there, which finds her in her area's room before the
// place is built, and puts you beside where she's driven to since; going to someone who's just left, which
// goes nowhere; and on a phone, the list and the map. The place gone to is one built ahead
// (city/ready-spots.js), taken from dist-drive: run `npm run build:drive` first.
//
// The scene isn't drawn while it's tested, as in test-city-others-ui.mjs. TEST_VITE_PORT picks Vite's port,
// TEST_DRIVE_WORKER_PORT the Worker's; TEST_SCREENSHOTS=<folder> saves pictures (slow).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { startNear, unpackPlace } from '../src/drive-app/city/ready-spots.js';
import { CITY_AREA, FLAGS, PAGE_PROTOCOLS, cellOf, packState, toEcef } from '../src/drive-app/live-protocol.js';
import { makeVisit } from '../worker/drive/visits.js';
import { ROOT, startVite, startWorker } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const WebSocket = require( 'ws' );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5233;
const WORKER_PORT = Number( process.env.TEST_DRIVE_WORKER_PORT ) || 9273;
const SHOTS = process.env.TEST_SCREENSHOTS;
const SECRET = '1x0000000000000000000000000000000AA';
const RAD = Math.PI / 180;
const EIFFEL = { name: 'Eiffel Tower', lat: 48.85837, lon: 2.29448, height: 0, city: true };
const EIFFEL_ROOM = cellOf( EIFFEL.lat, EIFFEL.lon, 'earth', CITY_AREA );
const READY = join( ROOT, 'dist-drive/cities/ready' );

// On a street there, so many metres north and east of its middle.
function street( north, east ) {

	const bytes = gunzipSync( readFileSync( join( READY, 'eiffel.gz' ) ) );
	const { at } = startNear( unpackPlace( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + bytes.length ) ).city, east, north );
	return metresNorth( EIFFEL, at[ 1 ], at[ 0 ] );

}

let worker, vite, browser, desk, phone, zoe, car, three;
const errors = [];
const token = () => makeVisit( { TURNSTILE_SECRET: SECRET }, Date.now() );
const sleep = ms => new Promise( done => setTimeout( done, ms ) );
const metresNorth = ( place, north, east = 0 ) => ( { lat: place.lat + north / 111200, lon: place.lon + east / ( 111320 * Math.cos( place.lat * RAD ) ) } );

async function api( path, body ) {

	const res = await fetch( worker.base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: worker.base }, body: JSON.stringify( body ) } );
	return res.json();

}

async function open( options, player = null ) {

	const base = `http://127.0.0.1:${ PORT }`;
	const context = await browser.newContext( options );
	await context.addInitScript( ( [ visit, player ] ) => {

		if ( ! sessionStorage.getItem( 'world-drive.city-visit' ) ) sessionStorage.setItem( 'world-drive.city-visit', visit );
		if ( player ) localStorage.setItem( 'world-drive.player', JSON.stringify( player ) );
		// (Only while a picture's taken: drawing here is slow.)
		let made = null;
		Object.defineProperty( window, 'cityDrive', { configurable: true, get: () => made, set( value ) {

			made = value;
			const { renderer } = value, render = renderer.render.bind( renderer );
			renderer.render = ( ...args ) => window.drawing && render( ...args );

		} } );

	}, [ await token(), player ] );
	const page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( base ) ? route.continue() : route.abort() );
	await page.route( '**/cities/ready/*.gz', route => route.fulfill( { path: join( READY, new URL( route.request().url() ).pathname.split( '/' ).at( - 1 ) ), contentType: 'application/gzip' } ) );
	// The big map: a plain one, but for the pictures.
	await page.route( 'https://tiles.openfreemap.org/**', route => {

		if ( ! SHOTS ) return /styles\/liberty$/.test( route.request().url() ) ? route.fulfill( { json: { version: 8, sources: {}, layers: [ { id: 'back', type: 'background', paint: { 'background-color': '#dfe6ea' } } ] } } ) : route.abort();
		try {

			route.fulfill( { body: execFileSync( 'curl', [ '-sSf', '-m', '20', '--compressed', route.request().url() ], { maxBuffer: 1e8 } ), headers: { 'Access-Control-Allow-Origin': '*' } } );

		} catch {

			route.abort();

		}

	} );
	await page.route( '**/api/online', route => route.fulfill( { json: { on: true, total: 1, areas: [ { lat: 35.66, lon: 139.7, height: 40, count: 1, city: 1 } ] } } ) );
	await page.goto( `${ base }/city/?trees=0&grass=0&loan=0` );
	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await driving( page );
	return page;

}

const driving = page => page.waitForFunction( () => window.cityDrive?.driver.active && window.cityDrive.driver.grounded && window.cityDrive.others.live?.status === 'live', null, { timeout: 150000 } );

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => { window.drawing = true; } );
	await page.evaluate( () => new Promise( done => { let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 180000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

// Zoe driving in a room, saying where she is whenever she's asked, or there's someone to see her.
async function zoeIn( room, place, heading = 70 ) {

	car?.leave();
	const ws = new WebSocket( `${ worker.base.replace( 'http', 'ws' ) }/api/live?room=${ encodeURIComponent( room ) }`, [ ...PAGE_PROTOCOLS, await token() ], { origin: worker.base } );
	let spot = place, others = 0;
	const say = message => ws.readyState === WebSocket.OPEN && ws.send( JSON.stringify( message ) );
	const state = () => packState( toEcef( spot.lat, spot.lon, 0 ), turnOf( spot.lat, spot.lon, heading ), { x: 0, y: 0, z: 0 }, FLAGS.grounded );
	const welcomed = new Promise( done => ws.on( 'message', data => {

		let m;
		try { m = JSON.parse( String( data ) ); } catch { return; }
		if ( m.t === 'welcome' ) { others = m.players.length; done(); }
		if ( m.t === 'join' ) others ++;
		if ( m.t === 'leave' ) others --;
		if ( m.t === 'where' ) say( { t: 'at', s: state() } );

	} ) );
	await new Promise( ( done, fail ) => { ws.on( 'open', done ); ws.on( 'error', fail ); } );
	say( { t: 'hello', player: { id: zoe.id, secret: zoe.secret }, vehicle: 'muscle-car', look: { colour: 'red' }, place: { ...EIFFEL, ...place }, away: false } );
	await welcomed;
	const timer = setInterval( () => others && say( { t: 's', s: state() } ), 400 );
	// (Said again every so often, as her page would: not heard of for a while, she's taken as gone.)
	const here = () => api( '/api/friends', { ...me( zoe ), room } );
	await here();
	const again = setInterval( () => here().catch( () => {} ), 45000 );
	car = { to: next => { spot = next; }, leave() { clearInterval( timer ); clearInterval( again ); ws.close(); } };

}

const me = ( { id, secret } ) => ( { id, secret } );
const friendsOf = page => page.evaluate( () => window.cityDrive.others.friends.pals.friends );

// The turn of a car (built facing -Z, up +Y) level at a spot and facing `heading`, in the Earth's frame.
function turnOf( lat, lon, heading ) {

	const { Matrix4, Quaternion, Vector3 } = three, p = lat * RAD, l = lon * RAD, h = heading * RAD;
	const east = new Vector3( - Math.sin( l ), Math.cos( l ), 0 ), north = new Vector3( - Math.sin( p ) * Math.cos( l ), - Math.sin( p ) * Math.sin( l ), Math.cos( p ) );
	const up = new Vector3( Math.cos( p ) * Math.cos( l ), Math.cos( p ) * Math.sin( l ), Math.sin( p ) );
	const back = east.multiplyScalar( - Math.sin( h ) ).addScaledVector( north, - Math.cos( h ) );
	return new Quaternion().setFromRotationMatrix( new Matrix4().makeBasis( up.clone().cross( back ), up, back ) );

}

before( async () => {

	assert.ok( existsSync( join( READY, 'eiffel.gz' ) ), 'no place built ahead: npm run build:drive first' );
	three = await import( 'three' );
	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	worker = await startWorker( { port: WORKER_PORT, config: 'wrangler.drive.jsonc', vars: { GOOGLE_MAPS_API_KEY: '', GOOGLE_CLIENT_ID: '', TURNSTILE_SECRET: SECRET, TURNSTILE_SITE_KEY: '1x00000000000000000000AA', NAMES_PER_VISITOR_DAILY: '1000' } } );
	vite = await startVite( PORT, { DRIVE_API: worker.base }, 'vite.drive.config.js' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	zoe = await api( '/api/player', { name: 'Zoe Drives', visit: await token() } );
	desk = await open( { viewport: { width: 1280, height: 760 }, deviceScaleFactor: SHOTS ? 2 : 1 } );

} );

after( async () => {

	car?.leave();
	await browser?.close();
	vite?.stop();
	worker?.stop();

} );

test( 'a nickname picked in the list, someone near by added from it, and friends once she says yes', async () => {

	const { place, room } = await desk.evaluate( () => ( { place: window.cityDrive.others.live.place, room: window.cityDrive.others.live.room } ) );
	await zoeIn( room, { ...place, ...metresNorth( place, 20 ) } );
	await desk.click( '#others' );
	await desk.waitForFunction( () => /Zoe Drives/.test( document.querySelector( '#players' ).textContent ) );
	assert.equal( await desk.isVisible( '#players .befriend' ), false, 'nobody to be yet' );
	await desk.fill( '#players .pals input', 'Tester' );
	await desk.click( '#players .pals .add' );
	await desk.waitForSelector( '#players .befriend:visible', { timeout: 15000 } );
	await desk.click( '#players .befriend' );
	await desk.waitForFunction( () => /Asked, not answered yet/.test( document.querySelector( '#players .pals' ).textContent ) );
	assert.equal( await desk.isVisible( '#players .befriend' ), false, 'asked once' );
	assert.deepEqual( ( await api( '/api/friends', { ...me( zoe ), room } ) ).asked, [ 'Tester' ] );
	assert.equal( ( await api( '/api/friends/add', { ...me( zoe ), name: 'Tester' } ) ).friends, true );
	await api( '/api/friends', { ...me( zoe ), room } );
	await desk.waitForFunction( () => /Zoe Drives\s*Driving in City Drive/.test( document.querySelector( '#players .pals li' )?.textContent ), null, { timeout: 30000 } );
	// (Opened again: nothing moves under a finger.)
	await desk.click( '#others' );
	await desk.click( '#others' );
	assert.equal( await desk.evaluate( () => document.querySelector( '#players' ).firstElementChild.classList.contains( 'pals' ) ), true, 'friends first' );
	await shot( desk, 'friends-list' );

} );

test( 'on the big map: her name where she\'s driving, in another city, and a press on it offers to go to her', async () => {

	await zoeIn( EIFFEL_ROOM, street( 120, 60 ) );
	await desk.keyboard.press( 'KeyM' );
	await desk.waitForSelector( '#worldmap .map-friends button', { timeout: 60000 } );
	await desk.waitForFunction( () => /Eiffel/.test( document.querySelector( '.map-friends' ).textContent ), null, { timeout: 30000 } );
	await desk.click( '#worldmap .map-friends button' );
	assert.equal( await desk.textContent( '#mapgo' ), 'Go to Zoe Drives' );
	await sleep( SHOTS ? 9000 : 2000 );
	const off = await desk.evaluate( () => { const a = document.querySelector( '.map-friend' ).getBoundingClientRect(), b = document.getElementById( 'worldmap' ).getBoundingClientRect(); return Math.hypot( a.left + a.width / 2 - b.left - b.width / 2, a.bottom - b.top - b.height / 2 ); } );
	assert.ok( off < 40, `her name in the middle of the map, ${ off } px off` );
	await shot( desk, 'friends-map' );

} );

test( 'Go to: her city built, and you beside where she\'s driven to meanwhile', async () => {

	// (On while the place is built.)
	desk.once( 'framenavigated', () => car.to( street( 60, 300 ) ) );
	await Promise.all( [ desk.waitForURL( /place=48\.8/, { timeout: 30000 } ), desk.click( '#mapgo' ) ] );
	await driving( desk );
	await desk.waitForFunction( () => {

		const { ghosts, live } = window.cityDrive.others, p = [ ...live.players.values() ].find( one => one.name === 'Zoe Drives' ), d = p && ghosts.distanceTo( p.pid );
		return window.cityDrive.driver.active && Number.isFinite( d ) && d < 8;

	}, null, { timeout: 60000 } ).catch( async err => {

		throw new Error( `${ err.message } ${ JSON.stringify( await desk.evaluate( () => { const { driver, others } = window.cityDrive, p = [ ...others.live.players.values() ][ 0 ]; return { url: location.href, toast: document.getElementById( 'toast' ).textContent, at: [ driver.east, driver.north ], room: others.live.room, away: p && others.ghosts.distanceTo( p.pid ), name: p?.name, s: p?.s, meet: sessionStorage.getItem( 'world-drive.city-meet' ) }; } ) ) }` );

	} );
	assert.equal( await desk.evaluate( () => sessionStorage.getItem( 'world-drive.city-meet' ) ), null );
	const at = await desk.evaluate( () => window.cityDrive.others.live.room );
	assert.equal( at, EIFFEL_ROOM );
	await shot( desk, 'friends-beside' );

} );

test( 'someone just gone: you stay where you are, and are told', async () => {

	const before = desk.url(), room = await desk.evaluate( () => window.cityDrive.others.live.room );
	car.leave();
	// (Tokyo, where /api/online says there's someone, and there's nobody.)
	await desk.evaluate( () => { document.getElementById( 'players' ).hidden && document.getElementById( 'others' ).click(); } );
	await desk.waitForSelector( '#players .away .go' );
	await desk.click( '#players .away .go' );
	await desk.waitForFunction( () => /just left/.test( document.getElementById( 'toast' ).textContent ), null, { timeout: 20000 } );
	await desk.waitForFunction( room => window.cityDrive.others.live.room === room && window.cityDrive.others.live.status === 'live', room, { timeout: 20000 } );
	assert.equal( desk.url(), before );
	assert.equal( await desk.evaluate( () => window.cityDrive.driver.active ), true );
	await desk.context().close();

} );

test( 'on a phone, upright and on its side: the friends and the map fit', async () => {

	const devices = require( 'playwright' ).devices[ 'iPhone 13' ];
	const max = await api( '/api/player', { name: 'Max Phone', visit: await token() } );
	await api( '/api/friends/add', { ...me( max ), name: 'Zoe Drives' } );
	await api( '/api/friends/add', { ...me( zoe ), name: 'Max Phone' } );
	await zoeIn( EIFFEL_ROOM, street( 120, 60 ) );
	phone = await open( { ...devices, defaultBrowserType: undefined }, max );
	const fits = selector => phone.evaluate( selector => [ ...document.querySelectorAll( selector ) ].filter( el => el.offsetParent ).every( el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.right <= innerWidth + 1; } ), selector );
	for ( const [ way, size ] of [ [ 'upright', devices.viewport ], [ 'on-its-side', { width: 844, height: 390 } ] ] ) {

		await phone.setViewportSize( size );
		await sleep( 800 );
		await phone.tap( '#others' );
		await phone.waitForFunction( () => /Eiffel/.test( document.querySelector( '#players .pals li.on' )?.textContent ), null, { timeout: 30000 } );
		assert.equal( await fits( '#players, #players .pals *' ), true, way );
		// Nothing of a friend's row past the list's own edge, where it'd be cut off.
		assert.equal( await phone.evaluate( () => { const list = document.getElementById( 'players' ); const edge = list.getBoundingClientRect().right; return list.scrollWidth <= list.clientWidth && [ ...list.querySelectorAll( '.pals li button' ) ].every( el => el.getBoundingClientRect().right <= edge ); } ), true, way );
		await shot( phone, `friends-phone-list-${ way }` );
		await phone.evaluate( () => { if ( ! document.getElementById( 'players' ).hidden ) document.getElementById( 'others' ).click(); } );
		await phone.tap( '#map' );
		await phone.waitForSelector( '#worldmap .map-friends button', { timeout: 60000 } );
		await phone.tap( '#worldmap .map-friends button' );
		assert.equal( await phone.textContent( '#mapgo' ), 'Go to Zoe Drives' );
		await sleep( SHOTS ? 9000 : 1800 );
		assert.equal( await fits( '#mapgo, .map-friends' ), true, way );
		await shot( phone, `friends-phone-map-${ way }` );
		await phone.tap( '#mapclose' );

	}

	assert.equal( ( await friendsOf( phone ) )[ 0 ].name, 'Zoe Drives' );

} );

test( 'nothing went wrong on the way', () => assert.deepEqual( errors, [] ) );
