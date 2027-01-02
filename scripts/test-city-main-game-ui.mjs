// npm run test:city-main-game-ui: what City Drive has from the main game (src/drive-app/city/
// main-game.js), in a real browser against World Drive's dev server: a drag of the mouse and a
// finger's swipe look round the ride (with a thumb on the steering stick and another on GAS), the
// menu's switches are the main game's own and kept, H honks, a boost pad fills the gauge, and G gets
// out to walk and back in, with the phone's buttons for all of it.
//
// The scene isn't drawn while it's tested (a city takes a software renderer seconds a frame), so
// the drive runs at real speed. Needs Playwright with Chromium. TEST_VITE_PORT picks the port;
// TEST_SCREENSHOTS=<folder> saves pictures (slow: those frames are drawn).

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5193;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

let vite, browser, desk, phone;
const errors = [];

async function open( options ) {

	const context = await browser.newContext( options );
	const page = await context.newPage();
	// (Vite's dev server answers the street map's `?url` import with the worker itself, not its address,
	// so MapLibre can't start it here. The built site has the address.)
	page.on( 'pageerror', e => ! ( /endsWith is not a function/.test( e.message ) && /maplibre/.test( e.stack ) ) && errors.push( String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?${ process.env.TEST_QUERY ?? 'trees=0&grass=0&loan=0' }` );
	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
	// Not drawn, from here on (but for the pictures).
	await page.evaluate( () => {

		const { renderer } = window.cityDrive;
		const render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );

	} );
	return page;

}

const go = async page => {

	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.driver.grounded, null, { timeout: 60000 } );

};
const look = page => page.evaluate( () => ( { ...window.cityDrive.driver.look } ) );
const hidden = ( page, id ) => page.evaluate( name => document.getElementById( name ).hidden, id );

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => { window.drawing = true; } );
	// (Three whole frames, however long they take: a second or more each.)
	await page.evaluate( () => new Promise( done => { let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

// Small and big iPhones and an iPad, both ways up, in Safari (whose bars take from the height) and
// from the home screen, with the insets iOS gives for the notch and the home bar.
const SIZES = {
	se: [ 375, 667 ], 'se-safari': [ 375, 553 ], i14: [ 390, 664 ], promax: [ 430, 932, { top: 59, bottom: 34 } ],
	'se-side': [ 667, 375 ], 'se-side-safari': [ 667, 325 ], 'i14-side-safari': [ 750, 342, { left: 47, right: 47, bottom: 21 } ], 'i14-side': [ 844, 390, { left: 47, right: 47, bottom: 21 } ],
	ipad: [ 820, 1180, { bottom: 20 } ], 'ipad-side': [ 1180, 820, { bottom: 20 } ],
};
const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };
let phoneCdp;

async function atEachSize( check ) {

	for ( const [ name, [ width, height, insets ] ] of Object.entries( SIZES ) ) {

		const inset = { ...NO_INSETS, ...insets };
		await phoneCdp.send( 'Emulation.setSafeAreaInsetsOverride', { insets: inset } );
		await phone.setViewportSize( { width, height } );
		await phone.waitForTimeout( 300 );
		await check( name, inset );

	}

	await phoneCdp.send( 'Emulation.setSafeAreaInsetsOverride', { insets: NO_INSETS } );
	await phone.setViewportSize( { width: 390, height: 664 } );
	await phone.waitForTimeout( 300 );

}

// None of the phone's buttons and readouts lies over another, off the screen or under the notch, and
// every button's big enough for a thumb. (The police, what's wrong with the car, OVERDRIVE and the
// score are all shown for it, as they'd be at the busiest.)
async function clear( name ) {

	await atEachSize( async ( size, inset ) => {

		const wrong = await phone.evaluate( inset => {

			const $ = s => document.querySelector( s );
			const driving = document.body.dataset.mode === 'driving';
			const shown = [], said = [];
			if ( driving ) {

				for ( const s of [ '#damage', '#repair', '#wanted', '.dhud-score', '.dhud-sonic', '.dhud-boost' ] ) if ( $( s ).hidden ) { $( s ).hidden = false; shown.push( s ); }
				$( '#wanted b' ).textContent = '★★★'; $( '#wanted span' ).textContent = 'Losing them… 10';
				for ( const [ s, text ] of [ [ '.dhud-points', '128,450' ], [ '.dhud-mult', '×8' ] ] ) { said.push( [ s, $( s ).textContent ] ); $( s ).textContent = text; }
				// (OVERDRIVE slams in from nearly twice its size: measured once it's landed.)
				for ( const a of $( '.dhud-sonic' ).getAnimations() ) if ( a.effect.getTiming().iterations !== Infinity ) a.finish();

			}

			// The row kept for the level and the goal (--row-top and the rest, in the page's styles), held
			// by stand-ins while there's none on the page.
			for ( const [ id, left, width ] of [ [ 'you', '--l', '130px' ], [ 'goal', '--goal-left', 'var( --goal-width )' ] ] ) {

				if ( $( `#${ id }` ) ) continue;
				const stand = Object.assign( document.createElement( 'div' ), { id, className: 'stand-in' } );
				stand.style.cssText = `position: fixed; top: var( --row-top ); left: var( ${ left } ); width: ${ width }; height: 32px;`;
				document.body.append( stand );

			}

			const all = [ ...document.querySelectorAll( '#you, #goal, #side button, .dhud-touch button, #steer-stick, #map, #damage, #repair, #wanted, .dhud-cluster, .credit-chip, .walk-stick, .walk-buttons button, .walk-get-in, .walk-fuel' ) ].filter( b => b.offsetWidth && getComputedStyle( b ).visibility !== 'hidden' );
			const boxes = all.map( b => [ b.getAttribute( 'aria-label' ) || b.className || b.id || b.textContent.trim(), b.getBoundingClientRect(), b ] );
			const hits = [];
			for ( const [ i, [ a, p, element ] ] of boxes.entries() ) {

				// (What's wrong with the car is shown on the map's foot.)
				for ( const [ b, q, other ] of boxes.slice( i + 1 ) ) if ( ! ( element.id === 'map' && other.id === 'damage' ) && p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1 ) hits.push( `${ a } over ${ b }` );
				// (The credits' chip may sit beside the home bar.)
				const chip = element.matches( '.credit-chip' );
				if ( p.left < inset.left || p.right > innerWidth - inset.right || p.top < inset.top || p.bottom > innerHeight - ( chip ? 0 : inset.bottom ) ) hits.push( `${ a } off the edge` );
				if ( ! chip && element.id !== 'you' && element.matches( 'button, canvas' ) && ( p.width < 44 || p.height < 44 ) ) hits.push( `${ a } too small` );
				if ( element.matches( '#wanted, .dhud-cluster, #you, #goal' ) && element.scrollWidth > element.clientWidth + 1 ) hits.push( `${ a } cut off` );

			}

			for ( const s of shown ) $( s ).hidden = true;
			for ( const [ s, text ] of said ) $( s ).textContent = text;
			for ( const stand of document.querySelectorAll( '.stand-in' ) ) stand.remove();
			return hits;

		}, inset );
		assert.deepEqual( wrong, [], `${ name } at ${ size }` );
		await shot( phone, `${ name }-${ size }` );

	} );

}

before( async () => {

	const { chromium, devices } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = spawn( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], {
		cwd: ROOT, stdio: [ 'ignore', 'pipe', 'pipe' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) },
	} );
	await new Promise( ( resolve, reject ) => {

		const timer = setTimeout( () => reject( new Error( 'The dev server didn\'t start' ) ), 60000 );
		vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && ( clearTimeout( timer ), resolve() ) );

	} );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	// (One at a time: two cities building at once starve each other of the processor.)
	desk = await open( { viewport: { width: 1280, height: 760 } } );
	phone = await open( { ...devices[ 'iPhone 14' ], defaultBrowserType: undefined } );
	phoneCdp = await phone.context().newCDPSession( phone );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

test( 'dragging the view with the mouse looks round the ride', async () => {

	await go( desk );
	assert.equal( ( await look( desk ) ).yaw, 0 );
	await desk.mouse.move( 640, 300 );
	await desk.mouse.down();
	await desk.mouse.move( 840, 260, { steps: 8 } );
	const held = await look( desk );
	assert.ok( Math.abs( held.yaw - 60 ) < 2, `200 px right is about 60° (${ held.yaw.toFixed( 1 ) }°)` );
	assert.ok( held.pitch > 8, `and up (${ held.pitch.toFixed( 1 ) }°)` );
	assert.equal( held.held, true );
	await shot( desk, 'desktop-look' );
	await desk.mouse.up();
	assert.equal( ( await look( desk ) ).held, false );
	// C is straight back behind.
	await desk.keyboard.press( 'KeyC' );
	await desk.keyboard.press( 'KeyC' );

} );

test( 'H honks, a pad fills the gauge, and the view widens with speed', async () => {

	await desk.keyboard.press( 'KeyH' );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.honks ), 1 );
	const filled = await desk.evaluate( async () => {

		const { driver, game, camera } = window.cityDrive;
		game.pads.enabled = true;
		driver.gauge = 0.1;
		game.pads.place( 'big', driver.east, driver.north );
		await new Promise( done => setTimeout( done, 600 ) );
		const gauge = driver.gauge;
		game.pads.enabled = false;
		const still = camera.fov;
		driver.speed = 60;
		await new Promise( done => setTimeout( done, 500 ) );
		return { gauge, still, fast: camera.fov };

	} );
	assert.ok( filled.gauge > 0.2, `the pad's boost (${ filled.gauge })` );
	assert.ok( Math.abs( filled.still - 60 ) < 1 && filled.fast > 62, `wider at speed (${ filled.still.toFixed( 1 ) } to ${ filled.fast.toFixed( 1 ) }°)` );

} );

test( 'pads that lay themselves lie on dry streets', async () => {

	const laid = await desk.evaluate( async () => {

		const { game, driver, city } = window.cityDrive;
		driver.speed = 0;
		window.cityDrive.driveAt( city.data.starts[ 0 ].at[ 0 ], city.data.starts[ 0 ].at[ 1 ], city.data.starts[ 0 ].heading );
		await new Promise( done => setTimeout( done, 2000 ) );
		game.pads.enabled = true;
		for ( let i = 0; i < 40 && game.pads.pads.filter( p => p.state === 'lit' ).length < 2; i ++ ) await new Promise( done => setTimeout( done, 500 ) );
		const spots = game.pads.pads.filter( p => p.state !== 'free' ).map( p => ( { street: city.roadsNear( - p.at.x, p.at.z, 0 ), up: city.heightAt( - p.at.x, p.at.z ) } ) );
		game.pads.enabled = false;
		return spots;

	} );
	assert.ok( laid.length >= 2, `${ laid.length } laid` );
	assert.ok( laid.every( p => p.street && p.up > 0.5 ), JSON.stringify( laid ) );

} );

test( 'the tyres leave rubber as they scrub on a street, and tracks wherever they roll on grass', async () => {

	const marks = await desk.evaluate( async () => {

		const { driver, city, driveAt, weather } = window.cityDrive;
		const wait = ms => new Promise( done => setTimeout( done, ms ) );
		const start = city.data.starts[ 0 ];
		weather.pick( 'clear' );
		weather.settle();
		await driveAt( ...start.at, start.heading );
		driver.clearTracks();
		// Rolling along a street: none. Then hard on the brakes: two dark strips and the squeal.
		driver.speed = 12;
		await wait( 500 );
		const rolling = driver.tracks.count;
		driver.speed = 30;
		driver.keys.add( 'KeyS' );
		let squeal = 0;
		for ( let i = 0; i < 20; i ++ ) { await wait( 50 ); squeal = Math.max( squeal, driver.scrub ); }
		driver.keys.delete( 'KeyS' );
		const braked = driver.tracks.count;
		// Out on the grass, well away from any road.
		const { ground } = city.data, green = ground.kinds_names.indexOf( 'green' );
		let spot = null;
		for ( let r = 2; r < ground.rows - 2 && ! spot; r ++ ) for ( let c = 2; c < ground.columns - 2 && ! spot; c ++ ) {

			const at = [ ground.west + c * ground.spacing, ground.north - r * ground.spacing ];
			const open = [ - 1, 0, 1 ].every( dr => [ - 1, 0, 1 ].every( dc => ground.kinds[ ( r + dr ) * ground.columns + c + dc ] === green ) );
			if ( open && ! city.roadsNear( ...at, 14 ) && window.cityDrive.groundAt( ...at )?.what === 'land' ) spot = at;

		}

		await driveAt( ...spot, 0 );
		driver.speed = 8;
		let grass = 0;
		for ( let i = 0; i < 10; i ++ ) { await wait( 60 ); grass = Math.max( grass, driver.groove?.count ?? 0 ); }
		const kept = driver.tracks.count;
		// Snow on the street takes them too, and a boat leaves none.
		weather.pick( 'snow' );
		weather.settle();
		await wait( 100 );
		const snow = driver.tyreGround();
		weather.pick( 'clear' );
		weather.settle();
		return { rolling, braked, squeal, grass, kept, snow };

	} );
	assert.equal( marks.rolling, 0, 'none rolling along' );
	assert.ok( marks.braked > 3, `rubber under the brakes (${ marks.braked })` );
	assert.ok( marks.squeal > 0.3, `and the squeal (${ marks.squeal })` );
	assert.ok( marks.grass > 2, `pressed into the grass (${ marks.grass })` );
	assert.equal( marks.kept, marks.braked, 'the street\'s stay where they were' );
	assert.equal( marks.snow?.soft, true );

} );

test( 'the wheel moves the camera, full boost smears the view, and your level tunes the ride', async () => {

	const seen = await desk.evaluate( async () => {

		const { driver, game, renderer, city, driveAt } = window.cityDrive;
		const wait = ms => new Promise( done => setTimeout( done, ms ) );
		const start = city.data.starts[ 0 ];
		await driveAt( ...start.at, start.heading );
		const zoom = driver.chaseZoom;
		renderer.domElement.dispatchEvent( new WheelEvent( 'wheel', { deltaY: 200, cancelable: true } ) );
		const out = driver.chaseZoom;
		driver.chaseZoom = zoom;
		const still = game.screenFx.rush;
		driver.warp = 1;
		let rush = 0;
		for ( let i = 0; i < 15; i ++ ) { driver.warp = 1; await wait( 40 ); rush = Math.max( rush, game.screenFx.rush ); }
		return { zoom, out, still, rush, tuned: driver.tuning.engine >= 1 };

	} );
	assert.ok( seen.out > seen.zoom, `farther (${ seen.zoom } to ${ seen.out })` );
	assert.equal( seen.still, 0 );
	assert.ok( seen.rush > 0.3, `the rush (${ seen.rush })` );
	assert.ok( seen.tuned );

} );

test( 'G gets out to walk, and back in', async () => {

	await desk.waitForFunction( () => window.cityDrive.driver.active && Math.abs( window.cityDrive.driver.speed ) < 1 );
	// Not with the police after you.
	assert.match( await desk.evaluate( () => {

		const stars = document.getElementById( 'wanted' );
		stars.hidden = false;
		window.cityDrive.game.getOut();
		stars.hidden = true;
		return document.getElementById( 'note' ).textContent;

	} ), /police/ );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.walking ), false );
	await desk.keyboard.press( 'KeyG' );
	await desk.waitForFunction( () => window.cityDrive.game.walking );
	assert.equal( await hidden( desk, 'menu' ), true, 'no menu over the walk' );
	const at = () => desk.evaluate( () => {

		const { x, y, z } = window.cityDrive.game.onFoot.position;
		return { x, y, z, ground: window.cityDrive.groundAt( - x, z, y + 1 )?.y ?? null };

	} );
	const start = await at();
	await desk.keyboard.down( 'KeyW' );
	await desk.waitForTimeout( 3000 );
	await desk.keyboard.up( 'KeyW' );
	const end = await at();
	assert.ok( Math.hypot( end.x - start.x, end.z - start.z ) > 2, 'walked' );
	assert.ok( Math.abs( end.y - end.ground ) < 0.7, `on the ground (${ end.y.toFixed( 2 ) }, ${ end.ground?.toFixed( 2 ) })` );
	assert.equal( await hidden( desk, 'map' ), false, 'the map shows where you are' );
	await shot( desk, 'desktop-walk' );
	// Esc pauses the walk; Resume carries on with it.
	await desk.keyboard.press( 'Escape' );
	assert.equal( await hidden( desk, 'menu' ), false );
	assert.equal( await desk.evaluate( () => document.getElementById( 'resume' ).textContent ), 'Keep walking' );
	await desk.click( '#resume' );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.walking ), true );
	await desk.keyboard.press( 'KeyR' );
	await desk.waitForFunction( () => window.cityDrive.game.onFoot.near, null, { timeout: 10000 } );
	await desk.keyboard.press( 'KeyG' );
	await desk.waitForFunction( () => window.cityDrive.driver.active );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.onFoot.active ), false );
	assert.equal( await desk.evaluate( () => window.cityDrive.camera.near ), 1 );
	// Picking another ride from a walk puts the walk away.
	await desk.keyboard.press( 'KeyG' );
	await desk.waitForFunction( () => window.cityDrive.game.walking );
	await desk.keyboard.press( 'Escape' );
	await go( desk );
	assert.equal( await desk.evaluate( () => window.cityDrive.game.onFoot.active ), false );

} );

test( 'the menu\'s switches are the main game\'s, and kept', async () => {

	await desk.keyboard.press( 'Escape' );
	await desk.click( '#settings summary' );
	await shot( desk, 'desktop-menu' );
	const before = await desk.evaluate( () => window.cityDrive.driver.walls );
	assert.equal( before, 'slide' );
	for ( const key of [ 'tricks', 'realistic', 'pads', 'camera-fx', 'music' ] ) await desk.click( `[data-set="${ key }"]` );
	const kept = await desk.evaluate( () => ( {
		walls: window.cityDrive.driver.walls, realistic: window.cityDrive.driver.realistic, motion: window.cityDrive.driver.motion, pads: window.cityDrive.game.pads.enabled, music: window.cityDrive.game.music.on,
		stored: [ 'tricks', 'realistic', 'pads', 'camera-fx', 'music' ].map( key => localStorage.getItem( `world-drive.${ key }` ) ),
	} ) );
	assert.deepEqual( kept, { walls: 'bounce', realistic: true, motion: false, pads: true, music: false, stored: [ 'on', 'on', 'on', 'off', 'off' ] } );

} );

test( 'on a phone, the menu has its rides to tap and Drive in reach, with nothing for a keyboard', async () => {

	await atEachSize( async size => {

		const seen = await phone.evaluate( () => {

			const go = document.getElementById( 'go' ).getBoundingClientRect(), menu = document.getElementById( 'menu' ).getBoundingClientRect();
			return {
				drive: document.elementFromPoint( go.x + go.width / 2, go.y + go.height / 2 )?.id === 'go' && go.height >= 44,
				menu: menu.top >= 0 && menu.bottom <= innerHeight && menu.left >= 0 && menu.right <= innerWidth,
				keys: [ ...document.querySelectorAll( 'kbd' ) ].filter( k => k.offsetWidth ).length,
				// (Under 16 px, iOS zooms the page in on the box and leaves it there.)
				small: [ ...document.querySelectorAll( '#menu select, #menu input[type="search"]' ) ].filter( f => f.offsetWidth && parseFloat( getComputedStyle( f ).fontSize ) < 16 ).length,
				// (The ones to be won come after these, marked locked.)
				rides: [ ...document.querySelectorAll( '#rides button:not( .locked )' ) ].filter( b => b.offsetHeight >= 44 ).length,
				short: [ ...document.querySelectorAll( '#rides button' ) ].filter( b => b.offsetHeight < 44 ).length,
			};

		} );
		assert.deepEqual( seen, { drive: true, menu: true, keys: 0, small: 0, rides: 4, short: 0 }, `the menu at ${ size }` );
		await shot( phone, `phone-menu-${ size }` );

	} );
	await phone.tap( '#rides [data-id="muscle-car"]' );
	assert.equal( await phone.evaluate( () => document.getElementById( 'ride' ).value ), 'muscle-car' );
	assert.equal( await phone.getAttribute( '#rides [data-id="muscle-car"]', 'aria-checked' ), 'true' );
	await phone.tap( '#rides [data-id="go-kart"]' );

} );

test( 'on a phone, a swipe looks round while the stick steers and GAS is held', async () => {

	await go( phone );
	await phone.waitForFunction( () => ! document.getElementById( 'steer-stick' ).hidden );
	const cdp = await phone.context().newCDPSession( phone );
	const middle = selector => phone.evaluate( s => { const b = document.querySelector( s ).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, selector );
	const stick = await middle( '#steer-stick' ), gas = await middle( '.dhud-touch .gas' );
	const send = ( type, points ) => cdp.send( 'Input.dispatchTouchEvent', { type, touchPoints: points } );
	const thumbs = [ { ...stick, id: 1 }, { ...gas, id: 2 } ];
	await send( 'touchStart', [ thumbs[ 0 ] ] );
	await send( 'touchMove', [ { x: stick.x + 40, y: stick.y, id: 1 } ] );
	thumbs[ 0 ] = { x: stick.x + 40, y: stick.y, id: 1 };
	await send( 'touchStart', thumbs );
	await send( 'touchStart', [ ...thumbs, { x: 180, y: 380, id: 3 } ] );
	for ( let x = 190; x <= 280; x += 15 ) await send( 'touchMove', [ ...thumbs, { x, y: 380, id: 3 } ] );
	await phone.waitForTimeout( 300 );
	const during = await phone.evaluate( () => ( { yaw: window.cityDrive.driver.look.yaw, steer: window.cityDrive.driver.steerStick, speed: window.cityDrive.driver.speed } ) );
	assert.ok( during.yaw > 30, `the view turned (${ during.yaw.toFixed( 1 ) }°)` );
	assert.ok( during.steer > 0.3, `still steering (${ during.steer })` );
	assert.ok( during.speed > 0.5, `still on the gas (${ during.speed.toFixed( 1 ) } m/s)` );
	await send( 'touchEnd', [] );
	await shot( phone, 'phone-look' );

} );

test( 'on a phone, buttons for the menu, the horn and walking', async () => {

	await phone.waitForFunction( () => Math.abs( window.cityDrive.driver.speed ) < 3, null, { timeout: 30000 } );
	// None of the buttons lies over another, upright or on its side.
	await clear( 'phone' );
	// The horn, the weather, the time and walking are in the tray, which stays for another honk.
	assert.equal( await phone.isVisible( '[data-do="horn"]' ), false );
	await phone.tap( '[data-do="more"]' );
	await phone.tap( '[data-do="horn"]' );
	assert.equal( await phone.evaluate( () => window.cityDrive.game.honks ), 1 );
	const weather = await phone.textContent( '#weather' );
	await phone.tap( '#weather' );
	assert.notEqual( await phone.textContent( '#weather' ), weather );
	assert.ok( await phone.isVisible( '#time' ) );
	await phone.touchscreen.tap( 100, 330 );
	assert.equal( await hidden( phone, 'tray' ), true, 'a tap on the view puts it away' );
	// The map's buttons are on the screen and apart, at every size.
	await phone.tap( '#map' );
	await atEachSize( async size => {

		const out = await phone.evaluate( () => [ '#mapclose', '#bigmap a', '#bigchart' ].filter( s => {

			const box = document.querySelector( s ).getBoundingClientRect();
			return box.width && ( box.top < 0 || box.bottom > innerHeight || box.left < 0 || box.right > innerWidth || box.height < 44 );

		} ) );
		assert.deepEqual( out, [], `the map at ${ size }` );

	} );
	await phone.tap( '#mapclose' );
	await phone.tap( '[data-do="more"]' );
	await phone.tap( '[data-do="out"]' );
	await phone.waitForFunction( () => window.cityDrive.game.walking );
	assert.ok( await phone.isVisible( '.walk-stick' ) && await phone.isVisible( '.walk-jump' ) );
	assert.equal( await hidden( phone, 'steer-stick' ), true );
	await phone.waitForFunction( () => window.cityDrive.game.onFoot.near );
	await clear( 'phone-walk' );
	await phone.tap( '[data-do="menu"]' );
	assert.equal( await hidden( phone, 'menu' ), false );
	await phone.tap( '#resume' );
	await phone.waitForFunction( () => window.cityDrive.game.walking );
	await phone.tap( '.walk-back' );
	await phone.tap( '.walk-get-in' );
	await phone.waitForFunction( () => window.cityDrive.driver.active );
	// Another ride, from the tray: tapped, it's the one you're in, where you were, and kept for next time.
	const where = () => phone.evaluate( () => ( { picked: document.getElementById( 'ride' ).value, kept: localStorage.getItem( 'world-drive.vehicle' ), at: [ window.cityDrive.driver.east, window.cityDrive.driver.north ], path: location.pathname } ) );
	await phone.tap( '[data-do="more"]' );
	await phone.tap( '[data-do="ride"]' );
	await phone.waitForFunction( () => ! document.getElementById( 'menu' ).hidden );
	const old = await where(), other = old.picked === 'go-kart' ? 'muscle-car' : 'go-kart';
	// One that's not to be had yet says how to get it, and changes nothing.
	await phone.locator( '#rides .locked' ).first().tap();
	await phone.waitForFunction( () => /unlock|Pass/.test( document.getElementById( 'note' ).textContent ) );
	assert.equal( ( await where() ).picked, old.picked );
	await phone.tap( `#rides [data-id="${ other }"]` );
	await phone.waitForFunction( () => window.cityDrive.driver.active && document.getElementById( 'menu' ).hidden );
	const now = await where();
	assert.deepEqual( [ now.picked, now.kept, now.path ], [ other, other, '/city/' ] );
	assert.ok( Math.hypot( now.at[ 0 ] - old.at[ 0 ], now.at[ 1 ] - old.at[ 1 ] ) < 25, `${ old.at } to ${ now.at }` );
	await phone.tap( '[data-do="menu"]' );
	await phone.waitForFunction( () => ! document.getElementById( 'menu' ).hidden );

} );

test( 'nothing went wrong on the pages', () => assert.deepEqual( errors, [] ) );
