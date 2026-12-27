// npm run test:city-gamepad-ui: a game controller in City Drive (src/drive-app/city/gamepad.js): its
// sums on their own (the dead zone, the curve, the edges), then in a real browser against World
// Drive's dev server with a made-up controller: a drive started, steered, looked round, boosted,
// paused and resumed from it, the keyboard's keys and its own kept apart, the plane, walking, the
// menu, the rumble, and unplugging it.
//
// The scene isn't drawn while it's tested (a city takes a software renderer seconds a frame), so
// the drive runs at real speed. Needs Playwright with Chromium. TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';
import { asKey, curve, DEAD, deadZone, edges, kindOf, trigger, usable } from '../src/drive-app/city/gamepad.js';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5211;
const BASE = `http://localhost:${ PORT }`;

test( 'the dead zone is round, and the push starts from nothing at its edge', () => {

	assert.deepEqual( deadZone( 0.1, - 0.1 ), { x: 0, y: 0 } );
	assert.deepEqual( deadZone( NaN, 0 ), { x: 0, y: 0 } );
	const edge = deadZone( DEAD + 0.01, 0 );
	assert.ok( edge.x > 0 && edge.x < 0.03, `${ edge.x }` );
	assert.equal( deadZone( 1, 0 ).x, 1 );
	const corner = deadZone( 1, - 1 );
	assert.ok( Math.abs( Math.hypot( corner.x, corner.y ) - 1 ) < 1e-9, 'never past the rim' );
	const slant = deadZone( 0.3, 0.4 );
	assert.ok( Math.abs( slant.y / slant.x - 4 / 3 ) < 1e-9, 'the same way as it was pushed' );

} );

test( 'the curve is gentler in the middle and whole at the ends', () => {

	assert.equal( curve( 1, 0.4 ), 1 );
	assert.equal( curve( - 1, 0.4 ), - 1 );
	assert.ok( curve( 0.5, 0.4 ) < 0.5 && curve( 0.5, 0.4 ) > 0.25 );
	assert.equal( trigger( 0.03 ), 0 );
	assert.equal( trigger( 1 ), 1 );
	assert.ok( trigger( 0.5 ) > 0.4 && trigger( 0.5 ) < 0.5 );

} );

test( 'edges, a stick as keys, and which controllers are used', () => {

	assert.deepEqual( edges( [ true, false, true ], [ true, true, false ] ), { down: [ 1 ], up: [ 2 ] } );
	assert.deepEqual( edges( [], [ false, true ] ), { down: [ 1 ], up: [] } );
	assert.equal( asKey( 0.45 ), 0 );
	assert.equal( asKey( 0.45, 1 ), 1, 'still held' );
	assert.equal( asKey( - 0.6, 1 ), - 1 );
	const buttons = n => Array( n ).fill( { pressed: false, value: 0 } );
	assert.ok( usable( { mapping: 'standard', buttons: buttons( 12 ) } ) );
	assert.ok( usable( { mapping: '', buttons: buttons( 17 ) } ) );
	assert.ok( ! usable( { mapping: '', buttons: buttons( 10 ) } ) && ! usable( null ) );
	assert.equal( kindOf( 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)' ), 'playstation' );
	assert.equal( kindOf( 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)' ), 'switch' );
	assert.equal( kindOf( 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02fd)' ), 'xbox' );

} );

describe( 'in the city', { skip: process.env.TEST_SUMS_ONLY === '1' }, () => {

	let vite, browser, page;
	const errors = [];

	before( async () => {

		const { chromium } = require( 'playwright' );
		vite = spawn( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], {
			cwd: ROOT, stdio: [ 'ignore', 'pipe', 'pipe' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) },
		} );
		await new Promise( ( resolve, reject ) => {

			const timer = setTimeout( () => reject( new Error( 'The dev server didn\'t start' ) ), 60000 );
			vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && ( clearTimeout( timer ), resolve() ) );

		} );
		browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
		page = await ( await browser.newContext( { viewport: { width: 1280, height: 760 } } ) ).newPage();
		page.on( 'pageerror', e => errors.push( e.stack ?? String( e ) ) );
		page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
		await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
		// The made-up controller: window.pad, plugged in and out by window.plug( on ).
		await page.addInitScript( () => {

			const pad = window.pad = {
				id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02fd)', index: 0, connected: true, mapping: 'standard',
				axes: [ 0, 0, 0, 0 ], buttons: Array.from( { length: 17 }, () => ( { pressed: false, touched: false, value: 0 } ) ),
				rumbles: [], vibrationActuator: { type: 'dual-rumble', playEffect: async ( kind, how ) => ( pad.rumbles.push( { kind, ...how } ), 'complete' ) },
			};
			let plugged = false;
			window.polls = 0;
			navigator.getGamepads = () => ( window.polls ++, [ plugged ? pad : null, null, null, null ] );
			window.plug = on => {

				plugged = on;
				window.dispatchEvent( Object.assign( new Event( on ? 'gamepadconnected' : 'gamepaddisconnected' ), { gamepad: pad } ) );

			};
			window.set = ( i, value ) => Object.assign( pad.buttons[ i ], { value, pressed: value > 0.1 } );
			window.inputs = [];
			window.addEventListener( 'inputchange', () => window.inputs.push( document.body.dataset.input ) );

		} );
		// (worldmap=0: the big map's own streets come from the network, which there's none of here.)
		await page.goto( `${ BASE }/city/?${ process.env.TEST_QUERY ?? 'trees=0&grass=0&worldmap=0&loan=0' }` );
		await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 400000 } );
		await page.evaluate( () => { window.cityDrive.renderer.render = () => {}; } );

	} );

	after( async () => {

		await browser?.close();
		vite?.kill();

	} );

	// Whole frames of the game's, so what's set has been seen.
	const frames = ( n = 3 ) => page.evaluate( count => new Promise( done => { const next = () => count -- ? requestAnimationFrame( next ) : done(); next(); } ), n );
	const set = async ( i, value ) => { await page.evaluate( ( [ b, v ] ) => window.set( b, v ), [ i, value ] ); await frames(); };
	const tap = async i => { await set( i, 1 ); await set( i, 0 ); };
	const sticks = async ( ...axes ) => { await page.evaluate( a => { window.pad.axes = a; }, axes ); await frames(); };
	const get = read => page.evaluate( read );
	const keys = () => get( () => [ ...window.cityDrive.driver.keys ] );
	const active = () => page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.driver.grounded, null, { timeout: 60000 } );

	test( 'not looked for until one is connected, which says so', async () => {

		const before = await get( () => window.polls );
		await frames( 10 );
		assert.equal( await get( () => window.polls ), before );
		assert.equal( await get( () => document.body.dataset.input ), 'keys' );
		await get( () => window.plug( true ) );
		assert.equal( await get( () => document.getElementById( 'note' ).textContent ), 'Controller connected' );

	} );

	test( 'the card of all the controls is the controller\'s, and B shuts it, not the menu', async () => {

		await page.focus( '#keys-open' );
		await tap( 0 );
		assert.equal( await page.textContent( '#keys-title' ), 'Controller' );
		assert.ok( await page.isVisible( '#keys-card' ) );
		await tap( 1 );
		assert.equal( await page.isVisible( '#keys-card' ), false );
		assert.equal( await get( () => document.activeElement.id ), 'keys-open' );
		await tap( 0 );
		await tap( 0 );
		// (A shut it, and didn't press the menu's button again behind it.)
		assert.equal( await page.isVisible( '#keys-card' ), false );
		assert.ok( await page.isVisible( '#menu' ) );
		await get( () => document.activeElement.blur() );

	} );

	test( 'a dialog over the menu is gone through, and B shuts it, not the menu', async () => {

		await page.click( '#menu .to-board' );
		await page.waitForSelector( '#leaderboard[open]' );
		await get( () => document.activeElement.blur() );
		await tap( 13 );
		assert.equal( await get( () => !! document.activeElement.closest( '#leaderboard' ) ), true );
		await tap( 1 );
		assert.equal( await get( () => document.getElementById( 'leaderboard' ).open ), false );
		assert.ok( await page.isVisible( '#menu' ) );
		await get( () => document.activeElement.blur() );

	} );

	test( 'the D-pad moves through the menu, a list steps, and A ticks', async () => {

		await tap( 13 );
		assert.equal( await get( () => document.activeElement.id ), 'go' );
		await tap( 12 );
		assert.equal( await get( () => document.activeElement.id ), 'gold-streets' );
		await tap( 12 );
		assert.equal( await get( () => document.activeElement.id ), 'goals' );
		await tap( 12 );
		assert.equal( await get( () => document.activeElement.id ), 'police' );
		await tap( 0 );
		assert.equal( await get( () => document.getElementById( 'police' ).checked ), true );
		await tap( 0 );
		await tap( 12 );
		assert.equal( await get( () => document.activeElement.id ), 'traffic' );
		await tap( 12 );
		assert.equal( await get( () => document.activeElement.id ), 'ride' );
		const ride = await get( () => document.activeElement.selectedIndex );
		await tap( 15 );
		assert.equal( await get( () => document.activeElement.selectedIndex ), ride + 1 );
		await tap( 14 );
		assert.equal( await get( () => document.activeElement.selectedIndex ), ride );
		assert.equal( await get( () => document.body.dataset.input ), 'pad' );

	} );

	test( 'Start drives; the stick steers and the triggers are shares', async () => {

		await tap( 9 );
		await active();
		await sticks( 0.1, 0.05, 0, 0 );
		await frames();
		assert.equal( await get( () => window.cityDrive.driver.steerStick ), 0, 'at rest' );
		await sticks( - 0.6, 0, 0, 0 );
		const steer = await get( () => window.cityDrive.driver.steerStick );
		assert.ok( steer < - 0.2 && steer > - 0.6, `part way left (${ steer })` );
		await sticks( 0, 0, 0, 0 );
		assert.equal( await get( () => window.cityDrive.driver.steerStick ), 0 );
		await set( 7, 0.5 );
		await set( 6, 1 );
		const pedals = await get( () => [ window.cityDrive.driver.gasShare, window.cityDrive.driver.brakeShare ] );
		assert.ok( pedals[ 0 ] > 0.4 && pedals[ 0 ] < 0.5 && pedals[ 1 ] === 1, `${ pedals }` );
		await set( 7, 0 );
		await set( 6, 0 );
		assert.deepEqual( await get( () => [ window.cityDrive.driver.gasShare, window.cityDrive.driver.brakeShare ] ), [ 0, 0 ] );

	} );

	test( 'the right stick looks round while it is held over', async () => {

		await sticks( 0, 0, 1, - 0.5 );
		await page.waitForTimeout( 500 );
		const during = await get( () => ( { ...window.cityDrive.driver.look } ) );
		assert.ok( during.yaw > 15 && during.pitch > 1 && during.held, JSON.stringify( during ) );
		await sticks( 0, 0, 0, 0 );
		assert.equal( await get( () => window.cityDrive.driver.look.held ), false );
		await tap( 11 );
		assert.equal( await get( () => window.cityDrive.driver.cameraMode ), 'hood' );
		await tap( 12 );
		assert.equal( await get( () => window.cityDrive.driver.cameraMode ), 'chase' );

	} );

	test( 'its keys and the keyboard\'s are held apart', async () => {

		await set( 1, 1 );
		assert.ok( ( await keys() ).includes( 'KeyB' ) );
		// RB as well, then B up: still boosting. Then the keyboard's own B.
		await set( 5, 1 );
		await set( 1, 0 );
		assert.ok( ( await keys() ).includes( 'KeyB' ), 'RB still holds it' );
		await page.keyboard.down( 'KeyB' );
		await set( 5, 0 );
		assert.ok( ( await keys() ).includes( 'KeyB' ), 'the keyboard still holds it' );
		await set( 1, 1 );
		await page.keyboard.up( 'KeyB' );
		assert.ok( ( await keys() ).includes( 'KeyB' ), 'the controller still holds it' );
		await set( 1, 0 );
		assert.ok( ! ( await keys() ).includes( 'KeyB' ), 'let go of by both' );
		const inputs = await get( () => window.inputs );
		assert.ok( inputs.includes( 'pad' ) && inputs.at( - 1 ) === 'pad' && inputs.includes( 'keys' ), `${ inputs }` );
		await tap( 4 );
		assert.equal( await get( () => window.cityDrive.game.honks ), 1 );

	} );

	test( 'a crash shakes it by how hard, but not with the camera\'s effects off', async () => {

		const hit = into => page.evaluate( async force => {

			await new Promise( done => setTimeout( done, 450 ) );
			window.pad.rumbles.length = 0;
			window.cityDrive.driver.onWall( force, { east: 1, north: 0 } );
			return window.pad.rumbles.map( r => r.strongMagnitude );

		}, into );
		const [ soft ] = await hit( 5 ), [ hard ] = await hit( 11 );
		assert.ok( soft > 0.1 && hard > soft && hard <= 1, `${ soft } ${ hard }` );
		await get( () => { window.motion = window.cityDrive.driver.motion; window.cityDrive.driver.motion = false; } );
		assert.deepEqual( await hit( 11 ), [] );
		await get( () => { window.cityDrive.driver.motion = window.motion; } );

	} );

	test( 'View opens and closes the map; Start pauses and resumes, and A resumes', async () => {

		await tap( 8 );
		assert.equal( await get( () => document.getElementById( 'bigmap' ).hidden ), false );
		await tap( 1 );
		assert.equal( await get( () => document.getElementById( 'bigmap' ).hidden ), true );
		for ( const again of [ 9, 0 ] ) {

			await tap( 9 );
			assert.equal( await get( () => window.cityDrive.driver.active ), false );
			assert.equal( await get( () => document.activeElement.id ), 'resume' );
			await set( again, 1 );
			await active();
			assert.ok( ! ( await keys() ).includes( 'Space' ), 'the press that resumed is not a hop' );
			await set( again, 0 );

		}

	} );

	test( 'D-pad right is the plane, flown by the stick', async () => {

		await tap( 15 );
		await page.waitForFunction( () => window.cityDrive.driver.aircraft.phase === 'flying', null, { timeout: 30000 } );
		await set( 7, 1 );
		assert.ok( ( await keys() ).includes( 'KeyW' ) );
		// (Up to speed: climbing from a standstill it only stalls.)
		const from = await get( () => { window.cityDrive.driver.speed = 60; return window.cityDrive.driver.y; } );
		await sticks( 0.5, - 1, 0, 0 );
		const stick = await get( () => ( { ...window.cityDrive.driver.stick, steer: window.cityDrive.driver.steerStick } ) );
		assert.ok( stick.x > 0.2 && stick.x < 0.5 && stick.y > 0.5 && stick.y < 0.9 && stick.steer === 0, JSON.stringify( stick ) );
		await page.waitForTimeout( 1500 );
		const up = await get( () => ( { y: window.cityDrive.driver.y, stalled: window.cityDrive.driver.aircraft.stalled } ) );
		assert.ok( up.y > from + 3, `up from ${ from } (${ JSON.stringify( up ) })` );
		await sticks( 0, 0, 0, 0 );
		assert.equal( await get( () => window.cityDrive.driver.stick ), null, 'the touch stick\'s own again' );
		await set( 7, 0 );
		assert.ok( ! ( await keys() ).includes( 'KeyW' ) );
		await tap( 15 );
		await page.waitForFunction( () => ! window.cityDrive.driver.aircraft.on && window.cityDrive.driver.grounded, null, { timeout: 60000 } );

	} );

	test( 'Y gets out, and walking is handed over as on-foot.js takes it', async () => {

		await get( () => { const { driver, city } = window.cityDrive, [ start ] = city.data.starts; driver.speed = 0; return window.cityDrive.driveAt( ...start.at, start.heading ); } );
		await active();
		// (What on-foot.js is given: stood in for here, as the rest of it is tested on its own.)
		await get( () => {

			const { onFoot } = window.cityDrive.game;
			window.foot = [];
			onFoot.pad = {};
			onFoot.press = code => window.foot.push( `+${ code }` );
			onFoot.release = code => window.foot.push( `-${ code }` );

		} );
		await tap( 3 );
		await page.waitForFunction( () => window.cityDrive.game.walking );
		await sticks( 0, - 1, 1, 0 );
		await set( 7, 1 );
		const pad = await get( () => ( { ...window.cityDrive.game.onFoot.pad } ) );
		assert.ok( pad.y === 1 && pad.x === 0 && pad.lookX > 0 && pad.run === true, JSON.stringify( pad ) );
		await set( 7, 0 );
		await tap( 0 );
		await tap( 3 );
		assert.deepEqual( await get( () => window.foot ), [ '+Space', '-Space', '+KeyG', '-KeyG' ] );
		await sticks( 0, 0, 0, 0 );
		await tap( 9 );
		assert.equal( await get( () => document.getElementById( 'resume' ).textContent ), 'Keep walking' );
		await tap( 0 );
		assert.equal( await get( () => window.cityDrive.game.walking ), true );
		// On another drive from the menu, by the D-pad.
		await tap( 9 );
		await tap( 13 );
		assert.equal( await get( () => document.activeElement.id ), 'go' );
		await tap( 0 );
		await active();

	} );

	test( 'unplugged mid-drive, it all lets go and waits in the menu', async () => {

		await set( 7, 1 );
		await set( 1, 1 );
		await get( () => window.plug( false ) );
		await frames();
		const left = await get( () => ( { gas: window.cityDrive.driver.gasShare, active: window.cityDrive.driver.active, boost: window.cityDrive.driver.keys.has( 'KeyB' ), menu: ! document.getElementById( 'menu' ).hidden, pad: window.cityDrive.gamepad.connected } ) );
		assert.deepEqual( left, { gas: 0, active: false, boost: false, menu: true, pad: false } );

	} );

	test( 'nothing went wrong on the page', () => assert.deepEqual( errors, [] ) );

} );
