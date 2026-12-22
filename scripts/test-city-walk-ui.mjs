// npm run test:city-walk-ui: walking in City Drive (src/drive-app/on-foot.js's `follow`), in a real
// browser against World Drive's dev server, with real keys and the mouse: getting out, with the camera
// gliding round behind; W, A and S going the way the camera looks; the jog, the run and the stick's
// paces; a jump pressed just before landing; a wall walked into without a shake and vaulted only at a
// run; the mouse locked to the view and what losing it does; a gamepad's sticks and buttons; and
// pausing and getting back in. Most of it on a slab put up over the city, where nothing's in the way.
//
// The scene isn't drawn while it's tested, as in test-city-main-game-ui.mjs, so it runs at real speed.
// Needs Playwright with Chromium. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves
// pictures (slow: those frames are drawn).

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5212;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;

let vite, browser, page;
const errors = [];

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = spawn( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], {
		cwd: ROOT, stdio: [ 'ignore', 'pipe', 'pipe' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) },
	} );
	await new Promise( ( resolve, reject ) => {

		const timer = setTimeout( () => reject( new Error( 'The dev server didn\'t start' ) ), 60000 );
		vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && ( clearTimeout( timer ), resolve() ) );

	} );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const context = await browser.newContext( { viewport: { width: 1280, height: 760 } } );
	page = await context.newPage();
	page.on( 'pageerror', e => errors.push( e.stack ?? String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?${ process.env.TEST_QUERY ?? 'trees=0&grass=0&worldmap=0&loan=0' }` );
	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 400000 } );
	await page.evaluate( () => {

		const { renderer, game, camera } = window.cityDrive;
		const render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );
		const { onFoot } = game;
		window.shot = () => {

			const { position: p, velocity: v, heading, grounded, move, near, view } = onFoot;
			return { t: performance.now() / 1000, x: p.x, y: p.y, z: p.z, vy: v.y, speed: Math.hypot( v.x, v.z ), way: ( Math.atan2( - v.x, v.z ) * 180 / Math.PI + 360 ) % 360, heading, grounded, move, near, yaw: view.yaw, pitch: view.pitch, dist: view.dist, cam: camera.position.toArray(), fov: camera.fov };

		};

		// Every frame for `ms`.
		window.film = ms => new Promise( done => {

			const frames = [], end = performance.now() + ms;
			const next = () => {

				frames.push( window.shot() );
				performance.now() < end ? requestAnimationFrame( next ) : done( frames );

			};

			next();

		} );

	} );
	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.driver.grounded, null, { timeout: 60000 } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

const off = ( a, b ) => Math.abs( ( ( a - b + 540 ) % 360 ) - 180 );
const now = () => page.evaluate( () => window.shot() );
const film = ms => page.evaluate( n => window.film( n ), ms );
const walking = () => page.evaluate( () => window.cityDrive.game.walking );
const locked = () => page.evaluate( () => !! document.pointerLockElement );

// Held for `ms`, filmed, then let go of.
async function hold( keys, ms ) {

	for ( const key of keys ) await page.keyboard.down( key );
	const frames = await film( ms );
	for ( const key of keys ) await page.keyboard.up( key );
	return frames;

}

// The middle of the slab, standing still and facing north, the camera behind and just turned by hand.
async function place( east = 0, north = 0, yaw = 0 ) {

	await page.evaluate( ( [ e, n, y ] ) => {

		const { onFoot } = window.cityDrive.game;
		onFoot.position.set( - e, window.slabTop, n );
		onFoot.velocity.set( 0, 0, 0 );
		onFoot.view.yaw = y;
		onFoot.view.idle = 0;

	}, [ east, north, yaw ] );
	await page.waitForTimeout( 250 );

}

async function picture( name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => { window.drawing = true; } );
	await page.evaluate( () => new Promise( done => { let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

test( 'G gets out, the camera gliding round behind', async () => {

	const before = await page.evaluate( () => window.cityDrive.camera.position.toArray() );
	const filming = page.evaluate( () => new Promise( done => {

		const wait = () => window.cityDrive.game.walking ? done( window.film( 900 ) ) : requestAnimationFrame( wait );
		wait();

	} ) );
	await page.keyboard.press( 'KeyG' );
	const frames = await filming;
	const from = ( f, p ) => Math.hypot( ...f.cam.map( ( v, i ) => v - p[ i ] ) );
	const last = frames.at( - 1 );
	assert.ok( from( frames[ 0 ], before ) < 0.7 * from( last, before ), `starts by the driving camera (${ from( frames[ 0 ], before ).toFixed( 2 ) } m of ${ from( last, before ).toFixed( 2 ) })` );
	const settled = frames.findIndex( f => from( f, last.cam ) < 0.05 );
	const took = frames[ settled ].t - frames[ 0 ].t;
	assert.ok( took > 0.2 && took < 0.7, `${ took.toFixed( 2 ) } s` );
	assert.ok( off( last.yaw, last.heading ) < 1, 'behind the walker' );
	const behind = ( last.cam[ 0 ] - last.x ) * - Math.sin( last.heading * Math.PI / 180 ) + ( last.cam[ 2 ] - last.z ) * Math.cos( last.heading * Math.PI / 180 );
	assert.ok( behind < - 0.5, `${ behind.toFixed( 2 ) } m` );
	// Its line of keys fits the window.
	const line = await page.evaluate( () => { const b = document.querySelector( '.walk-keys' ).getBoundingClientRect(); return [ b.left, b.right, innerWidth ]; } );
	assert.ok( line[ 0 ] >= 0 && line[ 1 ] <= line[ 2 ], JSON.stringify( line ) );
	console.log( `frames a second: ${ Math.round( frames.length / ( last.t - frames[ 0 ].t ) ) }; glide ${ took.toFixed( 2 ) } s; keys line ${ line }` );
	await picture( 'out' );

} );

test( 'on the street: W walks, on the ground', async () => {

	const start = await now();
	const frames = await hold( [ 'KeyW' ], 1500 );
	const end = frames.at( - 1 );
	assert.ok( Math.hypot( end.x - start.x, end.z - start.z ) > 1, 'walked' );
	const ground = await page.evaluate( () => { const { x, y, z } = window.cityDrive.game.onFoot.position; return y - ( window.cityDrive.groundAt( - x, z, y + 1 )?.y ?? 1e9 ); } );
	assert.ok( Math.abs( ground ) < 0.7, `${ ground }` );
	await picture( 'street' );

} );

test( 'W goes the way the camera looks, and A and S its left and back', async () => {

	// The slab, 90 m across, well over the roofs; a wall 3 m high at 20 m north, a waist-high one 20 m
	// south, both 12 m long.
	await page.evaluate( () => {

		const { city, game } = window.cityDrive;
		window.slabTop = 300;
		game.onFoot.position.set( 0, 300, 0 );
		// (Made with the page's own three.js, by way of a mesh of the city's.)
		let some = null;
		city.colliders.traverse( o => { if ( ! some && o.isMesh && ! o.isInstancedMesh && ! o.isSkinnedMesh ) some = o; } );
		const base = ( thing, name ) => { let p = thing; while ( ( p = Object.getPrototypeOf( p ) ) && ! p.constructor.name.endsWith( name ) ) ; return p.constructor; };
		const Mesh = base( some, 'Mesh' ), Geometry = base( some.geometry, 'BufferGeometry' ), Attribute = base( some.geometry.attributes.position, 'BufferAttribute' );
		// A box's sides, each two triangles facing out.
		const boxOf = ( w, h, d ) => {

			const at = [], out = [];
			for ( const axis of [ 0, 1, 2 ] ) for ( const way of [ - 1, 1 ] ) for ( const [ u, v ] of [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ] ) {

				const corner = [ 0, 0, 0 ], normal = [ 0, 0, 0 ];
				corner[ axis ] = normal[ axis ] = way;
				corner[ ( axis + 1 ) % 3 ] = u * way;
				corner[ ( axis + 2 ) % 3 ] = v;
				at.push( corner[ 0 ] * w / 2, corner[ 1 ] * h / 2, corner[ 2 ] * d / 2 );
				out.push( ...normal );

			}

			const geometry = new Geometry();
			geometry.setAttribute( 'position', new Attribute( new Float32Array( at ), 3 ) );
			geometry.setAttribute( 'normal', new Attribute( new Float32Array( out ), 3 ) );
			return geometry;

		};

		for ( const [ w, h, d, x, y, z ] of [ [ 90, 1, 90, 0, 299.5, 0 ], [ 12, 3, 1, 0, 301.5, 20 ], [ 12, 1, 0.4, 0, 300.5, - 20 ] ] ) {

			const box = new Mesh( boxOf( w, h, d ), window.cityDrive.game.onFoot.figure.getObjectByProperty( 'isMesh', true ).material );
			box.position.set( x, y, z );
			city.colliders.add( box );
			box.updateMatrixWorld( true );

		}

	} );
	await place();
	// Turned 90° by dragging the view 300 px right.
	await page.mouse.move( 400, 300 );
	await page.mouse.down();
	await page.mouse.move( 700, 300, { steps: 10 } );
	await page.mouse.up();
	assert.equal( await locked(), false, 'a drag isn\'t a click' );
	const turned = await now();
	assert.ok( off( turned.yaw, 90 ) < 2, `the camera's turned (${ turned.yaw.toFixed( 1 ) }°)` );
	assert.equal( turned.pitch, - 9 );
	const w = ( await hold( [ 'KeyW' ], 900 ) ).at( - 1 );
	assert.ok( off( w.way, 90 ) < 3 && off( w.heading, 90 ) < 3, `W: ${ w.way.toFixed( 1 ) }°, facing ${ w.heading.toFixed( 1 ) }°` );
	assert.ok( - w.x > 1.5, 'east' );
	assert.ok( Math.abs( w.speed - 3.2 ) < 0.1, `${ w.speed } m/s` );
	await place( 0, 0, 90 );
	const a = ( await hold( [ 'KeyA' ], 900 ) ).at( - 1 );
	assert.ok( off( a.way, 0 ) < 4 && off( a.heading, 0 ) < 4, `A: ${ a.way.toFixed( 1 ) }°` );
	await place( 0, 0, 90 );
	const s = await hold( [ 'KeyS' ], 3500 );
	assert.ok( off( s.at( - 1 ).way, 270 ) < 3, `S: ${ s.at( - 1 ).way.toFixed( 1 ) }°` );
	assert.ok( off( s.at( - 1 ).yaw, 90 ) < 1, 'the camera lets you come toward it' );
	// Smoothly round: never more than 720 °/s.
	const turns = s.slice( 1 ).map( ( f, i ) => off( f.heading, s[ i ].heading ) / Math.max( 0.004, f.t - s[ i ].t ) );
	assert.ok( Math.max( ...s.slice( 1 ).map( ( f, i ) => off( f.heading, s[ i ].heading ) ) ) < 75, 'no snap' );
	console.log( `S: turned round in ${ ( s.find( f => off( f.heading, 270 ) < 5 ).t - s.find( f => off( f.heading, s[ 0 ].heading ) > 1 ).t ).toFixed( 2 ) } s, at most ${ Math.round( Math.max( ...turns ) ) } °/s frame to frame` );

} );

test( 'A alone walks a wide curve, once the view\'s been left alone', async () => {

	await place();
	const frames = await hold( [ 'KeyA' ], 5000 );
	const [ first, last ] = [ frames.find( f => f.speed > 3 ), frames.at( - 1 ) ];
	const came = off( last.yaw, first.yaw );
	assert.ok( came > 30 && came < 28 * 5, `${ came.toFixed( 0 ) }° in 5 s` );
	const rates = frames.slice( 1 ).map( ( f, i ) => off( f.yaw, frames[ i ].yaw ) );
	assert.ok( Math.max( ...rates ) < 4, 'gently' );

} );

test( 'Shift runs, quickly up and quickly stopped, the view a little wider', async () => {

	await place( - 20, 0, 90 );
	await page.keyboard.down( 'ShiftLeft' );
	const frames = await hold( [ 'KeyW' ], 2000 );
	const last = frames.at( - 1 );
	assert.ok( Math.abs( last.speed - 6.5 ) < 0.1, `${ last.speed } m/s` );
	const started = frames.find( f => f.speed > 0.1 ).t, full = frames.find( f => f.speed > 6 ).t;
	assert.ok( full - started < 0.8, `${ ( full - started ).toFixed( 2 ) } s to a run` );
	assert.ok( last.fov > 62 && last.fov < 66, `${ last.fov }° wide` );
	const stop = await film( 700 );
	await page.keyboard.up( 'ShiftLeft' );
	assert.ok( stop.at( - 1 ).speed < 0.01 );
	if ( SHOTS ) {

		await place( - 20, 0, 90 );
		await page.keyboard.down( 'ShiftLeft' );
		await page.keyboard.down( 'KeyW' );
		await page.waitForTimeout( 600 );
		await page.evaluate( () => window.cityDrive.game.onFoot.view.yaw = 20 );
		await picture( 'run' );
		await page.keyboard.up( 'KeyW' );
		await page.keyboard.up( 'ShiftLeft' );

	}

	console.log( `to a run in ${ ( full - started ).toFixed( 2 ) } s; stopped ${ ( stop.find( f => f.speed < 0.01 ).t - stop[ 0 ].t ).toFixed( 2 ) } s later; ${ last.fov.toFixed( 1 ) }°` );

} );

test( 'a jump pressed just before landing jumps again', async () => {

	await place();
	// Pressed by the page itself, on the frame that it's 0.1 s off the ground.
	const jumps = await page.evaluate( () => new Promise( done => {

		const key = ( type, code ) => window.dispatchEvent( new KeyboardEvent( type, { code, bubbles: true, cancelable: true } ) );
		const tap = () => { key( 'keydown', 'Space' ); key( 'keyup', 'Space' ); };
		let ups = 0, was = 0, pressed = false;
		const end = performance.now() + 2600;
		tap();
		const next = () => {

			const s = window.shot();
			if ( s.vy > 3 && was <= 0 ) ups ++;
			was = s.vy;
			if ( ! pressed && s.vy < - 1 && ( s.y - window.slabTop ) / - s.vy < 0.09 && ! s.grounded ) { pressed = true; tap(); }
			performance.now() < end ? requestAnimationFrame( next ) : done( { ups, pressed, grounded: s.grounded } );

		};

		next();

	} ) );
	assert.deepEqual( jumps, { ups: 2, pressed: true, grounded: true } );

} );

test( 'a wall stops a jog without a shake, and only a run vaults a low one', async () => {

	await place( 0, 17 );
	await page.keyboard.down( 'KeyW' );
	await page.waitForTimeout( 1500 );
	const still = await film( 1500 );
	await picture( 'wall' );
	await page.keyboard.up( 'KeyW' );
	const spread = pick => { const v = still.map( pick ); return Math.max( ...v ) - Math.min( ...v ); };
	assert.ok( Math.abs( still.at( - 1 ).z - ( 19.5 - 0.35 ) ) < 0.03, `at the wall (${ still.at( - 1 ).z.toFixed( 3 ) })` );
	const shake = { body: spread( f => f.z ), camera: Math.max( ...[ 0, 1, 2 ].map( i => spread( f => f.cam[ i ] ) ) ), turn: spread( f => f.heading > 180 ? f.heading - 360 : f.heading ) };
	console.log( `at the wall, over 1.5 s: ${ JSON.stringify( shake ) }` );
	assert.ok( shake.body < 0.003 && shake.camera < 0.005 && shake.turn < 0.1, JSON.stringify( shake ) );
	// Slantwise it slides along it, steadily.
	await place( 0, 17, 45 );
	const slid = ( await hold( [ 'KeyW' ], 1800 ) ).slice( - 20 );
	assert.ok( slid.every( f => f.speed > 1.2 && Math.abs( f.speed - slid[ 0 ].speed ) < 0.15 ), slid.map( f => f.speed.toFixed( 2 ) ).join( ' ' ) );
	// The camera, backed against the wall: in front of it, not behind.
	await place( 0, 18, 0 );
	await place( 0, 18, 180 );
	await page.waitForTimeout( 500 );
	const backed = await now();
	assert.ok( backed.cam[ 2 ] < 19.4 && backed.dist < 2, `${ backed.cam[ 2 ].toFixed( 2 ) }, ${ backed.dist.toFixed( 2 ) } m behind` );
	// The waist-high wall.
	await place( 0, - 17, 180 );
	const jog = await hold( [ 'KeyW' ], 1500 );
	assert.ok( jog.every( f => f.move === null ) && jog.at( - 1 ).z > - 19.6, 'jogging stops at it' );
	await place( 0, - 12, 180 );
	const run = await hold( [ 'ShiftLeft', 'KeyW' ], 2000 );
	assert.ok( run.some( f => f.move === 'vault' ) && run.at( - 1 ).z < - 21, 'running goes over it' );

} );

test( 'a slide, a flip and the jetpack', async () => {

	await place( - 30, 0, 90 );
	await page.keyboard.down( 'ShiftLeft' );
	await page.keyboard.down( 'KeyW' );
	await page.waitForTimeout( 700 );
	await page.keyboard.press( 'KeyQ' );
	assert.ok( ( await film( 200 ) ).some( f => f.move === 'slide' ) );
	await page.keyboard.up( 'ShiftLeft' );
	await page.keyboard.up( 'KeyW' );
	// Space gets up out of the slide, and held, it's the jetpack.
	await page.keyboard.down( 'Space' );
	await page.waitForFunction( () => window.shot().y > window.slabTop + 4, null, { timeout: 10000 } );
	await page.keyboard.press( 'KeyF' );
	assert.equal( await page.evaluate( () => window.cityDrive.game.onFoot.spin ), 'flip' );
	await page.keyboard.down( 'KeyD' );
	const flown = ( await film( 1500 ) ).at( - 1 );
	await page.keyboard.up( 'KeyD' );
	await page.keyboard.up( 'Space' );
	assert.ok( flown.speed > 8 && off( flown.way, 180 ) < 30, `D flies right of the view (${ flown.way.toFixed( 0 ) }° at ${ flown.speed.toFixed( 1 ) } m/s)` );

} );

test( 'the stick: a gentle push walks, further jogs, the edge runs', async () => {

	await page.evaluate( () => document.body.classList.add( 'touch' ) );
	const middle = await page.evaluate( () => { const b = document.querySelector( '.walk-stick' ).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, half: b.width / 2 }; } );
	const speeds = [];
	for ( const push of [ 0.35, 0.86, 1.2 ] ) {

		await place( - 30, 0, 90 );
		await page.mouse.move( middle.x, middle.y );
		await page.mouse.down();
		await page.mouse.move( middle.x, middle.y - middle.half * push, { steps: 3 } );
		await page.waitForTimeout( 1200 );
		const at = await now();
		assert.ok( off( at.way, 90 ) < 2 );
		speeds.push( at.speed );
		await page.mouse.up();

	}

	await page.evaluate( () => document.body.classList.remove( 'touch' ) );
	console.log( `stick: ${ speeds.map( s => s.toFixed( 2 ) ).join( ', ' ) } m/s` );
	assert.ok( speeds[ 0 ] > 0.9 && speeds[ 0 ] < 1.7 && Math.abs( speeds[ 1 ] - 3.2 ) < 0.1 && Math.abs( speeds[ 2 ] - 6.5 ) < 0.1, `${ speeds }` );

} );

test( 'a gamepad\'s stick moves, its other turns the camera, and its buttons are keys', async () => {

	await place();
	await page.evaluate( () => { const { pad } = window.cityDrive.game.onFoot; pad.lookX = 90; pad.lookY = 5; pad.y = 1; } );
	await page.waitForTimeout( 900 );
	const at = await now();
	assert.ok( off( at.way, 90 ) < 2 && Math.abs( at.speed - 3.2 ) < 0.1 && at.pitch === - 4, JSON.stringify( at ) );
	await page.evaluate( () => { window.cityDrive.game.onFoot.pad.run = true; window.cityDrive.game.onFoot.press( 'Space' ); window.cityDrive.game.onFoot.release( 'Space' ); } );
	assert.ok( ( await film( 500 ) ).some( f => f.vy > 2 && f.speed > 4 ) );
	await page.keyboard.press( 'Escape' );
	assert.deepEqual( await page.evaluate( () => ( { ...window.cityDrive.game.onFoot.pad } ) ), { x: 0, y: 0, lookX: 0, lookY: 0, run: false } );
	await page.click( '#resume' );
	assert.equal( await walking(), true );
	assert.equal( await locked(), false, 'it wasn\'t locked before' );

} );

test( 'a click locks the mouse to the view; losing it pauses, and Resume has it back', async () => {

	await place();
	await page.mouse.click( 640, 300 );
	await page.waitForFunction( () => document.pointerLockElement, null, { timeout: 5000 } );
	const start = await now();
	// (A driven mouse has no movementX once it's locked, so what a real one sends is sent by hand.)
	await page.evaluate( () => { for ( let i = 0; i < 5; i ++ ) document.pointerLockElement.dispatchEvent( new MouseEvent( 'mousemove', { movementX: 20, movementY: 0, bubbles: true } ) ); } );
	const turned = await now();
	console.log( `locked: 100 px turned it ${ ( turned.yaw - start.yaw ).toFixed( 1 ) }°` );
	assert.ok( Math.abs( turned.yaw - start.yaw - 11 ) < 1, 'the mouse turns the view' );
	// (The city's own map: the world's, worldmap=0 leaves out, has none of its tiles to be had here.)
	// M's map takes the mouse back, without pausing.
	await page.keyboard.press( 'KeyM' );
	await page.waitForFunction( () => ! document.pointerLockElement );
	await page.waitForTimeout( 200 );
	assert.equal( await page.evaluate( () => document.getElementById( 'menu' ).hidden ), true );
	await page.keyboard.press( 'Escape' );
	assert.equal( await page.evaluate( () => document.getElementById( 'bigmap' ).hidden ), true );
	assert.equal( await walking(), true );
	// The browser taking it away (its own Esc: here, let go of behind the game's back).
	await page.mouse.click( 640, 300 );
	await page.waitForFunction( () => document.pointerLockElement, null, { timeout: 5000 } );
	await page.evaluate( () => document.exitPointerLock() );
	await page.waitForFunction( () => ! document.getElementById( 'menu' ).hidden, null, { timeout: 5000 } );
	assert.equal( await walking(), false );
	await page.waitForTimeout( 1500 );
	await page.click( '#resume' );
	assert.equal( await walking(), true );
	await page.waitForFunction( () => document.pointerLockElement, null, { timeout: 5000 } );

} );

test( 'R and G: back in, from a few steps off, and the mouse let go of', async () => {

	await page.keyboard.press( 'KeyR' );
	await page.waitForFunction( () => window.shot().near );
	await page.waitForTimeout( 300 );
	await page.keyboard.press( 'KeyG' );
	await page.waitForFunction( () => window.cityDrive.driver.active );
	await page.waitForFunction( () => ! document.pointerLockElement );
	await page.waitForTimeout( 1500 );
	assert.equal( await page.evaluate( () => document.getElementById( 'menu' ).hidden ), true, 'and not paused by it' );
	assert.ok( Math.abs( ( await page.evaluate( () => window.cityDrive.camera.fov ) ) - 60 ) < 0.5 );

} );

test( 'nothing went wrong on the page', () => assert.deepEqual( errors, [] ) );
