// npm run test:city-coach-ui: City Drive's hints and keys card (src/drive-app/city/coach.js) in a
// real browser against World Drive's dev server: real key presses take the hints on, one the player
// knows is skipped, the card opens and closes without pausing the drive, coming back later doesn't bring the
// hints back and the menu's button does; and on a phone, upright and on its side, the hint lies over
// none of the buttons.
//
// The scene isn't drawn while it's tested (see test-city-main-game-ui.mjs), so the drive runs at
// real speed. Needs Playwright with Chromium. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder>
// saves pictures (slow: those frames are drawn).

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5213;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

let vite, browser, devices, desk, phone;
const errors = [];

async function ready( page ) {

	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 400000 } ).catch( async e => {

		throw new Error( `${ e.message } ${ await page.evaluate( () => document.getElementById( 'loading' )?.textContent ) } ${ errors }` );

	} );
	// Not drawn, from here on (but for the pictures).
	await page.evaluate( () => {

		const { renderer } = window.cityDrive;
		const render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );

	} );

}

async function open( options, context = null ) {

	context ??= await browser.newContext( options );
	const page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?${ process.env.TEST_QUERY ?? 'trees=0&grass=0&loan=0' }` );
	await ready( page );
	return page;

}

const go = async page => {

	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.driver.grounded, null, { timeout: 60000 } );

};
// Until a hint shows (or says "Nice"), and its words.
const hint = async ( page, id, nice = false, timeout = 20000 ) => {

	try {

		await page.waitForFunction( ( [ want, done ] ) => { const box = document.getElementById( 'coach' ); return ! box.hidden && box.dataset.hint === want && box.classList.contains( 'nice' ) === done; }, [ id, nice ], { timeout, polling: 30 } );

	} catch {

		assert.fail( `no ${ id }${ nice ? ' done' : '' }: ${ JSON.stringify( await page.evaluate( () => ( { hint: document.getElementById( 'coach' ).outerHTML, flash: document.querySelector( '.dhud-flash' ).outerHTML, speed: window.cityDrive.driver.speed, learnt: window.cityDrive.coach.lessons.learnt } ) ) ) }` );

	}

	return page.evaluate( () => document.querySelector( '#coach p' ).textContent );

};
const shows = ( page, selector ) => page.evaluate( s => document.querySelector( s ).checkVisibility(), selector );
const learnt = page => page.evaluate( () => window.cityDrive.coach.lessons.learnt );
const kept = page => page.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.city-hints' ) ) );

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	// (The hints held as they are: each of these frames takes a second or more.)
	await page.evaluate( () => {

		const { coach } = window.cityDrive;
		window.coachUpdate = coach.update;
		coach.update = () => {};
		window.drawing = true;

	} );
	await page.evaluate( () => new Promise( done => { let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; window.cityDrive.coach.update = window.coachUpdate; } );

}

// What the hint lies over, of the buttons and readouts.
const over = page => page.evaluate( () => {

	const box = document.getElementById( 'coach' ).getBoundingClientRect();
	const hits = [ ...document.querySelectorAll( '#side button, #you, .dhud-touch button, #steer-stick, #map, #chips button, #damage, #repair, #wanted, #credit, #keys-chip, .dhud-cluster' ) ].filter( b => b.checkVisibility() ).filter( b => {

		const q = b.getBoundingClientRect();
		return box.left < q.right && q.left < box.right && box.top < q.bottom && q.top < box.bottom;

	} ).map( b => b.id || b.className || b.textContent.trim() );
	if ( box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight ) hits.push( 'the edge' );
	return { hits, box: [ box.left, box.top, box.width, box.height ].map( Math.round ) };

} );

before( async () => {

	const playwright = require( 'playwright' );
	devices = playwright.devices;
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = spawn( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], {
		cwd: ROOT, stdio: [ 'ignore', 'pipe', 'pipe' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) },
	} );
	await new Promise( ( resolve, reject ) => {

		const timer = setTimeout( () => reject( new Error( 'The dev server didn\'t start' ) ), 60000 );
		vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && ( clearTimeout( timer ), resolve() ) );

	} );
	browser = await playwright.chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	desk = await open( { viewport: { width: 1280, height: 760 } } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

test( 'real key presses take the hints on, one at a time', async () => {

	await go( desk );
	assert.equal( await hint( desk, 'go' ), 'Hold W to drive' );
	assert.equal( await shows( desk, '.dhud-keys' ), false, 'the long line of keys is off' );
	assert.deepEqual( ( await over( desk ) ).hits, [] );
	assert.equal( await desk.evaluate( () => document.getElementById( 'coach-said' ).textContent ), 'Hold W to drive', 'read out' );
	await shot( desk, 'desktop-go' );
	await desk.keyboard.down( 'KeyW' );
	assert.match( await hint( desk, 'go', true ), /Nice/ );
	assert.equal( await hint( desk, 'steer' ), 'Steer with A and D' );
	await desk.keyboard.down( 'KeyA' );
	await hint( desk, 'steer', true );
	await desk.keyboard.up( 'KeyA' );
	await desk.keyboard.up( 'KeyW' );
	assert.deepEqual( await learnt( desk ), [ 'go', 'steer' ] );

} );

test( 'the keys card opens and closes, and its Esc doesn\'t pause the drive', async () => {

	const driving = () => desk.evaluate( () => window.cityDrive.driver.active && document.getElementById( 'menu' ).hidden );
	await desk.keyboard.press( 'Shift+Slash' );
	assert.equal( await shows( desk, '#keys-card' ), true );
	assert.match( await desk.innerText( '#keys-card' ), /DRIVING[\s\S]*IN THE AIR[\s\S]*PLANE[\s\S]*ON FOOT[\s\S]*OTHER/ );
	assert.equal( await shows( desk, '#coach' ), false );
	await shot( desk, 'desktop-keys' );
	await desk.keyboard.press( 'Escape' );
	assert.equal( await shows( desk, '#keys-card' ), false );
	assert.equal( await driving(), true, 'still driving' );
	await desk.keyboard.press( 'Shift+Slash' );
	await desk.keyboard.press( 'Shift+Slash' );
	assert.equal( await shows( desk, '#keys-card' ), false, '? closes it too' );
	await desk.click( '#keys-chip' );
	assert.equal( await shows( desk, '#keys-card' ), true );
	await desk.mouse.click( 640, 20 );
	assert.equal( await shows( desk, '#keys-card' ), false, 'and a click' );
	assert.equal( await driving(), true );
	// With it closed, Esc is the menu, which opens the card too.
	await desk.keyboard.press( 'Escape' );
	assert.equal( await shows( desk, '#menu' ), true );
	await desk.click( '#keys-open' );
	assert.equal( await shows( desk, '#keys-card' ), true );
	await desk.keyboard.press( 'Escape' );
	assert.equal( await shows( desk, '#keys-card' ), false );
	assert.equal( await shows( desk, '#menu' ), true );
	await desk.click( '#resume' );
	assert.equal( await driving(), true );

} );

test( 'boost waits for some speed, and drifting unprompted is never taught', async () => {

	await desk.waitForTimeout( 3000 );
	assert.equal( await shows( desk, '#coach' ), false, 'nothing at a standstill' );
	// Down a street again, from its start, held on the gas.
	await desk.evaluate( () => { const { at, heading } = window.cityDrive.city.data.starts[ 0 ]; return window.cityDrive.driveAt( at[ 0 ], at[ 1 ], heading ); } );
	await desk.keyboard.down( 'KeyW' );
	assert.equal( await hint( desk, 'boost' ), 'Hold Shift to boost' );
	assert.ok( await desk.evaluate( () => window.cityDrive.driver.speed > 4 ) );
	await desk.keyboard.down( 'ShiftLeft' );
	await hint( desk, 'boost', true );
	await desk.keyboard.up( 'ShiftLeft' );
	await desk.keyboard.down( 'KeyD' );
	await desk.keyboard.down( 'Space' );
	await desk.waitForFunction( () => window.cityDrive.coach.lessons.learnt.includes( 'drift' ), null, { timeout: 10000 } );
	for ( const key of [ 'Space', 'KeyD', 'KeyW' ] ) await desk.keyboard.up( key );
	// (Standing still over the keys card may have had its own hint.)
	assert.deepEqual( ( await kept( desk ) ).done.filter( id => id !== 'still' ).slice( 0, 4 ), [ 'go', 'steer', 'boost', 'drift' ] );

} );

test( 'looking around is told only once it has been driven a while', async () => {

	// Down the same bit of street over and over.
	await desk.evaluate( () => {

		const { driveAt, driver, city } = window.cityDrive, { at, heading } = city.data.starts[ 0 ];
		const again = async () => { await driveAt( at[ 0 ], at[ 1 ], heading ); driver.speed = 8; };
		again();
		window.laps = setInterval( again, 3000 );

	} );
	assert.equal( await hint( desk, 'look', false, 90000 ), 'Drag with the mouse to look around' );
	await desk.evaluate( () => clearInterval( window.laps ) );
	await desk.mouse.move( 640, 300 );
	await desk.mouse.down();
	await desk.mouse.move( 760, 300, { steps: 6 } );
	await hint( desk, 'look', true );
	await desk.mouse.up();

} );

test( 'a gamepad\'s words when it says so', async () => {

	const words = await desk.evaluate( async () => {

		const { coach } = window.cityDrive;
		document.body.dataset.input = 'pad';
		document.body.dataset.pad = 'playstation';
		window.dispatchEvent( new Event( 'inputchange' ) );
		window.cityDrive.driver.speed = 0;
		coach.lessons.restart();
		await new Promise( done => setTimeout( done, 2500 ) );
		const text = document.querySelector( '#coach p' ).textContent;
		delete document.body.dataset.input;
		delete document.body.dataset.pad;
		window.dispatchEvent( new Event( 'inputchange' ) );
		await new Promise( done => setTimeout( done, 200 ) );
		return [ text, document.querySelector( '#coach p' ).textContent ];

	} );
	assert.deepEqual( words, [ 'Hold R2 to drive', 'Hold W to drive' ] );

} );

test( '× sends them away for good, and in a new tab too, until the menu brings them back', async () => {

	await desk.click( '#coach button' );
	assert.equal( await shows( desk, '#coach' ), false );
	assert.equal( ( await kept( desk ) ).off, true );
	// Back later, in a new tab: what's kept is kept in the browser. (Not a reload: two cities in one
	// tab's memory is more than a small machine has.)
	const context = desk.context();
	await desk.close();
	desk = await open( null, context );
	await go( desk );
	await desk.waitForTimeout( 5000 );
	assert.equal( await shows( desk, '#coach' ), false );
	await desk.keyboard.press( 'Escape' );
	await shot( desk, 'desktop-menu' );
	await desk.click( '#tips-again' );
	await desk.click( '#resume' );
	assert.equal( await hint( desk, 'go' ), 'Hold W to drive' );
	await desk.context().close();

} );

test( 'on a phone, clear of the buttons upright and on its side, and a touch takes it on', async () => {

	phone = await open( { ...devices[ 'iPhone 14' ], defaultBrowserType: undefined } );
	await go( phone );
	for ( const size of [ { width: 390, height: 664 }, { width: 750, height: 342 } ] ) {

		await phone.setViewportSize( size );
		assert.equal( await hint( phone, 'go' ), 'Hold GAS to drive' );
		// The longest of them, and the police's stars up at the same time.
		await phone.waitForTimeout( 800 );
		await shot( phone, `phone-${ size.width }` );
		const short = await over( phone );
		assert.deepEqual( short.hits, [], `${ size.width } × ${ size.height } ${ short.box }` );
		await phone.evaluate( () => {

			document.querySelector( '#coach p' ).textContent = 'Upside down? The round arrow puts you back on the road';
			document.querySelector( '#wanted b' ).textContent = '★★★';
			document.querySelector( '#wanted span' ).textContent = 'Lose the police';
			document.getElementById( 'wanted' ).hidden = false;

		} );
		await phone.waitForTimeout( 800 );
		await shot( phone, `phone-${ size.width }-police` );
		const long = await over( phone );
		assert.deepEqual( long.hits, [], `the longest, ${ size.width } × ${ size.height } ${ long.box }` );
		await phone.evaluate( () => { document.getElementById( 'wanted' ).hidden = true; document.querySelector( '#coach p' ).textContent = 'Hold GAS to drive'; } );

	}

	await phone.setViewportSize( { width: 390, height: 664 } );
	assert.equal( await shows( phone, '#keys-chip' ), false );
	const gas = await phone.evaluate( () => { const b = document.querySelector( '.dhud-touch .gas' ).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }; } );
	const cdp = await phone.context().newCDPSession( phone );
	await cdp.send( 'Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [ gas ] } );
	await hint( phone, 'go', true );
	await cdp.send( 'Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] } );
	await phone.tap( '[data-do="menu"]' );
	await phone.tap( '#keys-open' );
	assert.match( await phone.innerText( '#keys-card' ), /GAS BRAKE/ );
	await shot( phone, 'phone-keys' );
	await phone.tap( '#keys-card h3' );
	assert.equal( await shows( phone, '#keys-card' ), false );

} );

test( 'nothing went wrong on the pages', () => assert.deepEqual( errors, [] ) );
