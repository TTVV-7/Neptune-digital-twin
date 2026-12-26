// npm run test:city-others-ui: driving with others in City Drive (src/drive-app/city/others.js) in a real
// browser, against the real Worker (`wrangler dev`) behind Vite's proxy, with other drivers played by the
// test over WebSockets of their own (a second city takes a few GB): someone driving near by is a car on the
// right spot of the road, facing the right way, with their name over it; what this page sends is where its
// car is; the list, Go to and Hide; honks and points; a party made in the menu, its link, and a friend on
// Google's Earth listed but not drawn; where others are driving elsewhere; and on a phone, the chip and the
// list clear of the rest of the screen.
//
// The scene isn't drawn while it's tested, as in test-city-you-ui.mjs. TEST_VITE_PORT picks Vite's port,
// TEST_DRIVE_WORKER_PORT the Worker's; TEST_SCREENSHOTS=<folder> saves pictures (slow).

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { CITY_AREA, FLAGS, PAGE_PROTOCOLS, cellOf, packState, toEcef, toGeodetic } from '../src/drive-app/live-protocol.js';
import { makeVisit } from '../worker/drive/visits.js';
import { startVite, startWorker } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const WebSocket = require( 'ws' );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5231;
const WORKER_PORT = Number( process.env.TEST_DRIVE_WORKER_PORT ) || 9257;
const SHOTS = process.env.TEST_SCREENSHOTS;
const SECRET = '1x0000000000000000000000000000000AA';
const RAD = Math.PI / 180;

let worker, vite, browser, desk, phone, bob;
const errors = [];
const token = () => makeVisit( { TURNSTILE_SECRET: SECRET }, Date.now() );
const sleep = ms => new Promise( done => setTimeout( done, ms ) );

async function open( options, query = '' ) {

	const base = `http://127.0.0.1:${ PORT }`;
	const context = await browser.newContext( options );
	await context.addInitScript( visit => { if ( ! sessionStorage.getItem( 'world-drive.city-visit' ) ) sessionStorage.setItem( 'world-drive.city-visit', visit ); }, await token() );
	const page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( base ) ? route.continue() : route.abort() );
	// (Who's where, elsewhere: the test's own answer. The Worker's is test-drive-live.mjs's.)
	await page.route( '**/api/online', route => route.fulfill( { json: { on: true, total: 6, areas: [
		{ lat: 48.86, lon: 2.29, height: 40, count: 3, city: 2 }, { lat: 40.76, lon: - 73.99, height: 10, count: 1 }, { lat: 49.28, lon: - 123.12, height: 0, count: 1, city: 1 },
		{ lat: 45.76, lon: 4.84, height: 170, count: 1, city: 1 },
	] } } ) );
	await page.goto( `${ base }/city/?trees=0&grass=0&loan=0${ query }` );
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
	await page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.driver.grounded, null, { timeout: 90000 } );

}

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => { window.drawing = true; } );
	await page.evaluate( () => new Promise( done => { let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 180000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

// Where this page's car is: on the Earth, its heading, and over its own ground.
const mine = page => page.evaluate( () => {

	const { driver, others } = window.cityDrive;
	return { east: driver.east, north: driver.north, y: driver.y, heading: driver.heading, place: others.live.place, status: others.live.status, room: others.live.room };

} );

// Another driver, over a WebSocket: { say( message ), at( lat, lon, ... ): keeps saying it's there, heard }.
async function another( room, { vehicle = 'muscle-car', place, away = false } ) {

	const ws = new WebSocket( `${ worker.base.replace( 'http', 'ws' ) }/api/live?room=${ encodeURIComponent( room ) }`, [ ...PAGE_PROTOCOLS, await token() ], { origin: worker.base } );
	const heard = [];
	ws.on( 'message', data => { try { heard.push( JSON.parse( String( data ) ) ); } catch { /* a keepalive's answer */ } } );
	await new Promise( ( done, fail ) => { ws.on( 'open', done ); ws.on( 'error', fail ); } );
	ws.send( JSON.stringify( { t: 'hello', player: null, vehicle, look: { colour: 'red' }, place, away } ) );
	for ( let i = 0; i < 200 && ! heard.some( m => m.t === 'welcome' ); i ++ ) await sleep( 25 );
	const welcome = heard.find( m => m.t === 'welcome' );
	assert.ok( welcome, 'welcomed' );
	let timer = null;
	const say = message => ws.send( JSON.stringify( message ) );
	return {
		pid: welcome.you, name: welcome.name, welcome, heard, say,
		// Standing at a spot `height` m over the ground there, facing `heading`.
		at( lat, lon, heading, height = 0, flags = FLAGS.grounded ) {

			clearInterval( timer );
			const { x, y, z } = toEcef( lat, lon, height );
			const s = packState( { x, y, z }, turnOf( lat, lon, heading ), { x: 0, y: 0, z: 0 }, flags );
			say( { t: 's', s } );
			timer = setInterval( () => ws.readyState === WebSocket.OPEN && say( { t: 's', s } ), 400 );

		},
		leave() { clearInterval( timer ); ws.close(); },
	};

}

// The turn of a car (built facing -Z, up +Y) level at a spot and facing `heading`, in the Earth's frame.
function turnOf( lat, lon, heading ) {

	const { Matrix4, Quaternion, Vector3 } = three, p = lat * RAD, l = lon * RAD, h = heading * RAD;
	const east = new Vector3( - Math.sin( l ), Math.cos( l ), 0 ), north = new Vector3( - Math.sin( p ) * Math.cos( l ), - Math.sin( p ) * Math.sin( l ), Math.cos( p ) );
	const up = new Vector3( Math.cos( p ) * Math.cos( l ), Math.cos( p ) * Math.sin( l ), Math.sin( p ) );
	const back = east.multiplyScalar( - Math.sin( h ) ).addScaledVector( north, - Math.cos( h ) );
	return new Quaternion().setFromRotationMatrix( new Matrix4().makeBasis( up.clone().cross( back ), up, back ) );

}

let three;
const ghost = ( page, pid ) => page.evaluate( pid => {

	const found = window.cityDrive.others.ghosts.list().find( g => g.pid === pid );
	return found && { ...found, tag: undefined, label: found.tag.textContent, tagShown: ! found.tag.hidden };

}, pid );
const metresNorth = ( place, north, east = 0 ) => ( { lat: place.lat + north / 111200, lon: place.lon + east / ( 111320 * Math.cos( place.lat * RAD ) ) } );

before( async () => {

	three = await import( 'three' );
	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	worker = await startWorker( { port: WORKER_PORT, config: 'wrangler.drive.jsonc', vars: { GOOGLE_MAPS_API_KEY: '', GOOGLE_CLIENT_ID: '', TURNSTILE_SECRET: SECRET, TURNSTILE_SITE_KEY: '1x00000000000000000000AA', NAMES_PER_VISITOR_DAILY: '1000' } } );
	vite = await startVite( PORT, { DRIVE_API: worker.base }, 'vite.drive.config.js' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	desk = await open( { viewport: { width: 1280, height: 760 }, deviceScaleFactor: SHOTS ? 2 : 1 } );

} );

after( async () => {

	bob?.leave();
	await browser?.close();
	vite?.stop();
	worker?.stop();

} );

test( 'driving, you\'re in the area\'s own room for City Drive, alone till someone comes', async () => {

	await go( desk );
	await desk.waitForFunction( () => window.cityDrive.others.live?.status === 'live', null, { timeout: 30000 } );
	const me = await mine( desk );
	assert.equal( me.place.city, true );
	assert.equal( me.room, cellOf( me.place.lat, me.place.lon, 'earth', CITY_AREA ) );
	assert.equal( await desk.textContent( '#others .long' ), 'Nearby · just you' );
	assert.equal( await desk.evaluate( () => document.getElementById( 'side' ).firstElementChild.id ), 'others' );

} );

test( 'someone driving near by is a car on the road at their spot, facing their way, with their name over it', async () => {

	const { place, room, heading } = await mine( desk );
	// Ahead of the car, along the street it's put down on.
	const ahead = metresNorth( place, 25 * Math.cos( heading * RAD ), 25 * Math.sin( heading * RAD ) );
	bob = await another( room, { place: { ...place, ...ahead } } );
	bob.at( ahead.lat, ahead.lon, 70 );
	await desk.waitForFunction( pid => window.cityDrive.others.ghosts.list().some( g => g.pid === pid && g.visible ), bob.pid, { timeout: 60000 } );
	await sleep( 1500 );
	const seen = await ghost( desk, bob.pid );
	assert.equal( seen.vehicle, 'muscle-car' );
	assert.match( seen.label, new RegExp( bob.name ) );
	assert.equal( seen.tagShown, true );
	const [ x, y, z ] = seen.position;
	const want = await desk.evaluate( ( { lat, lon } ) => {

		const { city, groundAt } = window.cityDrive, [ lat0, lon0 ] = city.data.origin, r = 6371008.8, d = Math.PI / 180;
		const east = ( lon - lon0 ) * d * r * ( city.data.cos ?? Math.cos( lat0 * d ) ), north = ( lat - lat0 ) * d * r;
		return { east, north, ground: groundAt( east, north, city.heightAt( east, north ) + 3 ).y };

	}, ahead );
	assert.ok( Math.hypot( - x - want.east, z - want.north ) < 0.1, `${ - x } ${ z } for ${ JSON.stringify( want ) }` );
	assert.ok( Math.abs( y - want.ground ) < 0.15, `stands at ${ y }, the ground at ${ want.ground }` );
	const forward = new three.Vector3( 0, 0, - 1 ).applyQuaternion( new three.Quaternion( ...seen.quaternion ) );
	assert.ok( Math.abs( Math.atan2( - forward.x, forward.z ) / RAD - 70 ) < 0.5, 'faces its way' );
	assert.ok( Math.abs( forward.y ) < 0.01, 'level' );
	assert.equal( await desk.textContent( '#others .long' ), 'Nearby · 2' );
	await shot( desk, 'others-desk' );

} );

test( 'they\'re sent where your car is, over the ground there', async () => {

	bob.heard.length = 0;
	await sleep( 3000 );
	const [ entry ] = bob.heard.filter( m => m.t === 'S' ).at( - 1 ).s;
	const me = await mine( desk );
	const at = toGeodetic( entry[ 1 ], entry[ 2 ], entry[ 3 ] );
	const now = await desk.evaluate( ( { east, north } ) => {

		const { city } = window.cityDrive, [ lat0, lon0 ] = city.data.origin, r = 6371008.8, d = Math.PI / 180;
		return { lat: lat0 + north / r / d, lon: lon0 + east / ( r * ( city.data.cos ?? Math.cos( lat0 * d ) ) ) / d, over: window.cityDrive.driver.y - city.heightAt( east, north ) };

	}, me );
	assert.ok( Math.hypot( ( at.lat - now.lat ) * 111200, ( at.lon - now.lon ) * 111320 * Math.cos( at.lat * RAD ) ) < 0.2, JSON.stringify( [ at, now ] ) );
	assert.ok( Math.abs( at.height - now.over ) < 0.3, JSON.stringify( [ at, now ] ) );

} );

test( 'their honk and points show over them, and yours go to them', async () => {

	bob.say( { t: 'honk' } );
	bob.say( { t: 'trick', score: 1250 } );
	await desk.waitForFunction( pid => /📣.*1,250/.test( window.cityDrive.others.ghosts.list().find( g => g.pid === pid ).tag.textContent ), bob.pid );
	bob.heard.length = 0;
	await desk.keyboard.press( 'h' );
	for ( let i = 0; i < 80 && ! bob.heard.some( m => m.t === 'honk' ); i ++ ) await sleep( 25 );
	assert.ok( bob.heard.some( m => m.t === 'honk' ) );
	await desk.evaluate( () => window.cityDrive.driver.payTricks( [ { name: 'Test', points: 300 } ], { boost: false } ) );
	for ( let i = 0; i < 200 && ! bob.heard.some( m => m.t === 'trick' ); i ++ ) await sleep( 25 );
	assert.ok( bob.heard.find( m => m.t === 'trick' )?.score >= 300 );

} );

test( 'the list: who, how far, Hide, where others are elsewhere, and Go to puts you beside them', async () => {

	await desk.click( '#others' );
	await desk.waitForSelector( '#players:visible' );
	assert.match( await desk.textContent( '#players li' ), new RegExp( `${ bob.name }.* · \\d+ m` ) );
	await desk.waitForSelector( '#players .away li' );
	await desk.waitForFunction( () => /Lyon/.test( document.querySelector( '#players .away' ).textContent ) );
	// (By no known spot, the nearest town. The one in this area's here already, and the one on Google's Earth isn't in City Drive.)
	assert.deepEqual( await desk.$$eval( '#players .away li', all => all.map( li => li.textContent ) ), [ 'Arc de Triomphe2 driversGo there', 'Near Lyon, France1 driverGo there' ] );
	await shot( desk, 'others-list' );
	await desk.click( '#players .hide' );
	await desk.waitForFunction( pid => ! window.cityDrive.others.ghosts.list().find( g => g.pid === pid ).visible, bob.pid );
	await desk.click( '#players .hide' );
	await desk.waitForFunction( pid => window.cityDrive.others.ghosts.list().find( g => g.pid === pid ).visible, bob.pid );
	await desk.click( '#players .go' );
	await desk.waitForFunction( pid => { const d = window.cityDrive.others.ghosts.distanceTo( pid ); return window.cityDrive.driver.active && d !== null && d < 6; }, bob.pid, { timeout: 60000 } );
	assert.ok( Math.abs( ( await mine( desk ) ).heading - 70 ) < 2, 'facing as they do' );

} );

test( 'a party: made in the menu, its link opens this place with it, a friend on Google\'s Earth is listed and not drawn, and it goes to the globe with you', async () => {

	await desk.keyboard.press( 'Escape' );
	await desk.waitForSelector( '#menu .friends .invite:visible' );
	await desk.click( '#menu .friends .invite' );
	await desk.waitForFunction( () => window.cityDrive.others.live.status === 'live' && window.cityDrive.others.party );
	const code = await desk.evaluate( () => window.cityDrive.others.party );
	const link = new URL( await desk.inputValue( '#menu .friends .link-text' ) );
	const { place } = await mine( desk );
	assert.deepEqual( [ link.pathname, link.searchParams.get( 'party' ), link.searchParams.get( 'go' ) ], [ '/city/', code, '1' ] );
	assert.equal( link.searchParams.get( 'place' ), `${ place.lat.toFixed( 5 ) },${ place.lon.toFixed( 5 ) }` );
	assert.equal( await desk.evaluate( () => sessionStorage.getItem( 'world-drive.city-party' ) ), code );
	assert.equal( new URL( desk.url() ).searchParams.get( 'party' ), code );
	await shot( desk, 'others-party' );
	const spot = metresNorth( place, 30 );
	const friend = await another( `party:${ code }`, { place: { name: 'Vancouver', ...spot, height: 5 } } );
	friend.at( spot.lat, spot.lon, 0, 5 );
	await desk.waitForFunction( pid => window.cityDrive.others.live.players.has( pid ), friend.pid );
	assert.match( await desk.textContent( '#menu .friends .members' ), new RegExp( `${ friend.name } · on the 3D map` ) );
	await desk.click( '#resume' );
	await sleep( 1000 );
	assert.equal( ( await ghost( desk, friend.pid ) ).drawn, false );
	await desk.click( '#others' );
	assert.equal( await desk.isDisabled( '#players .go' ), true );
	// Dropping in to City Drive, they're drawn.
	friend.say( { t: 'place', place: { name: 'Vancouver', ...spot, height: 0, city: true } } );
	friend.at( spot.lat, spot.lon, 0 );
	await desk.waitForFunction( pid => window.cityDrive.others.ghosts.list().find( g => g.pid === pid )?.visible, friend.pid, { timeout: 30000 } );
	friend.leave();
	const to = await desk.evaluate( () => new Promise( done => {

		// (Where the Globe button goes, without going.)
		window.navigation.addEventListener( 'navigate', e => { if ( ! e.hashChange && new URL( e.destination.url ).pathname === '/' ) { e.preventDefault(); done( e.destination.url ); } } );
		window.cityDrive.you.toGlobe();

	} ) );
	assert.equal( new URL( to ).searchParams.get( 'party' ), code );
	await desk.evaluate( () => window.cityDrive.others.live.leaveParty() );
	assert.equal( await desk.evaluate( () => sessionStorage.getItem( 'world-drive.city-party' ) ), null );
	await desk.context().close();

} );

test( 'on a phone, upright and on its side: the chip and the list are clear of the rest', async () => {

	const devices = require( 'playwright' ).devices[ 'iPhone 13' ];
	phone = await open( { ...devices, defaultBrowserType: undefined } );
	await go( phone );
	await phone.waitForFunction( () => window.cityDrive.others.live?.status === 'live', null, { timeout: 30000 } );
	const { place, room, heading } = await mine( phone );
	const ahead = metresNorth( place, 14 * Math.cos( heading * RAD ), 14 * Math.sin( heading * RAD ) );
	bob.leave();
	bob = await another( room, { place: { ...place, ...ahead } } );
	bob.at( ahead.lat, ahead.lon, heading );
	await phone.waitForFunction( pid => window.cityDrive.others.ghosts.list().some( g => g.pid === pid && g.visible ), bob.pid, { timeout: 60000 } );
	for ( const [ way, size ] of [ [ 'upright', devices.viewport ], [ 'on its side', { width: 844, height: 390 } ] ] ) {

		await phone.setViewportSize( size );
		await sleep( 800 );
		const clash = await phone.evaluate( () => {

			const box = el => el.getBoundingClientRect(), me = box( document.getElementById( 'others' ) );
			if ( ! me.width || me.left < 0 || me.right > innerWidth ) return [ 'not on the screen' ];
			const over = [ ...document.querySelectorAll( '#side button, #ranks, #you, #goal, #map, #steer-stick, #hud .dhud-cluster, #hud .dhud-touch button, #wanted' ) ].filter( el => {

				const b = box( el );
				return b.width && getComputedStyle( el ).visibility !== 'hidden' && b.left < me.right && b.right > me.left && b.top < me.bottom && b.bottom > me.top;

			} );
			return over.map( el => el.id || el.className );

		} );
		assert.deepEqual( clash, [], way );
		await shot( phone, `others-phone-${ way.replaceAll( ' ', '-' ) }` );
		await phone.tap( '#others' );
		await phone.waitForSelector( '#players:visible' );
		const list = await phone.evaluate( () => { const { left, right, top, bottom } = document.getElementById( 'players' ).getBoundingClientRect(); return left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight; } );
		assert.equal( list, true, way );
		await shot( phone, `others-phone-list-${ way.replaceAll( ' ', '-' ) }` );
		await phone.tap( '#others', { force: true } ).catch( () => {} );
		await phone.evaluate( () => { if ( ! document.getElementById( 'players' ).hidden ) document.getElementById( 'others' ).click(); } );

	}

} );

test( 'nothing went wrong on the way', () => assert.deepEqual( errors, [] ) );
