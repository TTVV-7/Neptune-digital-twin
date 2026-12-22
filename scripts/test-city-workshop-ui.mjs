// npm run test:city-workshop-ui: the Workshop in City Drive (src/drive-app/city/workshop.js), in a real
// browser against World Drive's dev server: what's smashed is counted and shown, the sheet builds each
// fitting and puts it on the car, a blade goes through a grown tree that stops a plain car, a ram goes
// into a building and out again, a ramp is solid, and it's all there after a reload; and the sheet
// fits a phone.
//
// The scene isn't drawn but where it says (a city takes a software renderer seconds a frame). Needs
// Playwright with Chromium. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5199;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const KEY = 'world-drive.city-workshop';

let vite, browser, desk;
const errors = [];

async function load( page ) {

	await page.goto( `${ BASE }/city/?grass=0&wild=0&warmup=0&under=0&loan=0` );
	await page.waitForFunction( () => window.cityDrive?.workshop && ! document.getElementById( 'menu' ).hidden, null, { timeout: 300000 } );
	await page.evaluate( () => {

		const { renderer, chase } = window.cityDrive, render = renderer.render.bind( renderer );
		chase.on = false;
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );

	} );

}

async function open( options, store = null ) {

	const context = await browser.newContext( options );
	if ( store ) await context.addInitScript( ( [ key, value ] ) => { if ( ! localStorage.getItem( key ) ) localStorage.setItem( key, value ); }, [ KEY, JSON.stringify( store ) ] );
	const page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => ( m.type() === 'error' || /THREE\.|WebGL/.test( m.text() ) && m.type() === 'warning' ) && ! /ERR_FAILED|Failed to load resource|skinIndex|GPU stall due to ReadPixels/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await load( page );
	return page;

}

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => new Promise( done => { window.drawing = true; let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; } );

}

// A straight run at a building's wall square on, over ground that's level and open: found by looking
// from the streets, [ east, north, heading, metres to the wall, metres through it ].
const wallAhead = page => page.evaluate( () => {

	const { city, driver, groundAt } = window.cityDrive;
	const cast = ( e, n, y, sin, cos, far ) => {

		const { raycaster } = driver;
		raycaster.set( raycaster.ray.origin.clone().set( - e, y, n ), raycaster.ray.direction.clone().set( - sin, 0, cos ) );
		raycaster.far = far;
		return raycaster.intersectObjects( [ city.colliders ], true );

	};
	const deep = city.footprints.filter( f => ! f.raised && ! f.wet && f.p.length === 4 && f.top - f.foot > 7 && f.top - f.foot < 40 );
	for ( const f of deep ) {

		const p = f.p, sides = p.map( ( a, i ) => { const b = p[ ( i + 1 ) % 4 ]; return { a, b, long: Math.hypot( b.x - a.x, b.y - a.y ) }; } );
		for ( const [ i, side ] of sides.entries() ) {

			const through = sides[ ( i + 1 ) % 4 ].long;
			if ( side.long < 14 || through < 9 || through > 30 ) continue;
			const mx = ( side.a.x + side.b.x ) / 2, my = ( side.a.y + side.b.y ) / 2;
			for ( const s of [ - 1, 1 ] ) {

				const sin = s * ( side.b.y - side.a.y ) / side.long, cos = - s * ( side.b.x - side.a.x ) / side.long;
				const e = mx - sin * 26, n = my - cos * 26, y = groundAt( e, n )?.y;
				if ( y === undefined || y < 1 ) continue;
				// (Open and level all the way there, and out past the other side.)
				let ok = true;
				for ( let d = 0; d < 26 + through + 22 && ok; d += 3 ) { const g = city.heightAt( e + sin * d, n + cos * d ); ok = Math.abs( g - y ) < 0.7; }
				if ( ! ok || Math.abs( groundAt( e, n ).y - city.heightAt( e, n ) ) > 0.5 ) continue;
				const hits = cast( e, n, y + 0.6, sin, cos, 26 + through + 25 ), walls = hits.filter( h => h.object.name === 'buildings' );
				if ( walls.length !== 2 || hits.length !== 2 || walls[ 0 ].distance < 22 || walls[ 1 ].distance - walls[ 0 ].distance < 8 ) continue;
				if ( [ - 1.6, 1.6 ].some( side => cast( e + cos * side, n - sin * side, y + 0.6, sin, cos, 26 + through + 20 ).length !== 2 ) ) continue;
				if ( city.smash.near( e + sin * 10, n + cos * 10, 17 ).some( item => [ 'car', 'truck' ].includes( item.name ) ) ) continue;
				return [ e, n, Math.atan2( sin, cos ) * 180 / Math.PI, walls[ 0 ].distance, walls[ 1 ].distance - walls[ 0 ].distance ];

			}

		}

	}

	return null;

} );
const put = ( page, [ e, n, heading ], speed ) => page.evaluate( async ( [ e, n, heading, speed ] ) => { const { driveAt, driver } = window.cityDrive; await driveAt( e, n, heading ); driver.speed = speed; }, [ e, n, heading, speed ] );
const along = ( page, [ e, n, heading ] ) => page.evaluate( ( [ e, n, h ] ) => { const { driver } = window.cityDrive; return ( driver.east - e ) * Math.sin( h ) + ( driver.north - n ) * Math.cos( h ); }, [ e, n, heading * Math.PI / 180 ] );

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
	desk = await open( { viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOTS ? 2 : 1 } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

let run = null;

test( 'a plain car stops at a wall, and what it breaks is counted and shown', async () => {

	run = await wallAhead( desk );
	assert.ok( run, 'a building to drive at' );
	console.log( 'the building', JSON.stringify( run.map( n => Math.round( n * 10 ) / 10 ) ) );
	await put( desk, run, 16 );
	await desk.keyboard.down( 'KeyW' );
	await desk.waitForFunction( () => window.cityDrive.workshop.store.have.stone >= 4, null, { timeout: 60000 } );
	await desk.waitForFunction( () => ! document.getElementById( 'haul' ).hidden, null, { timeout: 20000 } );
	await desk.keyboard.up( 'KeyW' );
	assert.match( await desk.evaluate( () => document.getElementById( 'haul' ).textContent ), /stone/ );
	assert.ok( await along( desk, run ) < run[ 3 ], 'still outside' );
	assert.equal( await desk.evaluate( () => window.cityDrive.workshop.holes ), 0 );

} );

test( 'the sheet builds each fitting in turn and puts it on the car', async () => {

	await desk.evaluate( () => Object.assign( window.cityDrive.workshop.store.have, { wood: 200, metal: 200, stone: 100 } ) );
	await put( desk, run, 0 );
	await desk.keyboard.press( 'KeyO' );
	await desk.waitForFunction( () => document.getElementById( 'workshop' ).open );
	await shot( desk, 'desk-sheet' );
	for ( const id of [ 'bar', 'blade', 'ram' ] ) {

		await desk.click( `#workshop-list [data-item="${ id }"] button.primary` );
		assert.equal( await desk.evaluate( () => window.cityDrive.workshop.store.fitted.id ), id );
		await desk.click( '#workshop .close' );
		await desk.waitForFunction( name => window.cityDrive.driver.active && window.cityDrive.workshop.fitting?.name === `fitting-${ name }`, id, { timeout: 20000 } );
		await shot( desk, `desk-${ id }` );
		await desk.keyboard.press( 'KeyO' );
		await desk.waitForFunction( () => document.getElementById( 'workshop' ).open );

	}

	await desk.click( '#workshop .close' );

} );

test( 'the ram goes into a building and out of the other side', async () => {

	await put( desk, run, 22 );
	await desk.keyboard.down( 'KeyW' );
	await desk.waitForFunction( () => window.cityDrive.workshop.holes > 0, null, { timeout: 60000 } );
	if ( SHOTS ) await shot( desk, 'desk-going-in' );
	await desk.waitForFunction( ( [ e, n, h, far ] ) => { const { driver } = window.cityDrive; return ( driver.east - e ) * Math.sin( h ) + ( driver.north - n ) * Math.cos( h ) > far; }, [ run[ 0 ], run[ 1 ], run[ 2 ] * Math.PI / 180, run[ 3 ] + run[ 4 ] + 5 ], { timeout: 90000 } );
	await desk.keyboard.up( 'KeyW' );
	const now = await desk.evaluate( () => ( { holes: window.cityDrive.workshop.holes, y: window.cityDrive.driver.y, wrecked: window.cityDrive.damage.state.wrecked } ) );
	assert.ok( now.holes >= 2, `a way in and a way out: ${ now.holes }` );
	assert.equal( now.wrecked, 0 );
	assert.ok( Math.abs( now.y - await desk.evaluate( ( [ e, n ] ) => window.cityDrive.city.heightAt( e, n ), run ) ) < 1.5, 'on the ground, not the roof' );
	if ( SHOTS ) {

		// Looking back at it from the street, near enough to see through.
		const back = run[ 2 ] * Math.PI / 180;
		await put( desk, [ run[ 0 ] + Math.sin( back ) * 13, run[ 1 ] + Math.cos( back ) * 13, run[ 2 ] ], 0 );
		await shot( desk, 'desk-hole' );

	}

} );

test( 'a grown tree stops a plain car and falls to the blade', async () => {

	const spot = await desk.evaluate( () => window.cityDrive.city.data.starts[ 0 ].at );
	const fell = await desk.evaluate( async ( [ e, n ] ) => {

		const { streetImpacts } = await import( '/src/drive-app/city/impacts.js' );
		const { FITTINGS } = await import( '/src/drive-app/city/workshop-rules.js' );
		const { scene } = window.cityDrive, m = scene.matrixWorld.clone().identity();
		const out = [];
		for ( const power of [ null, ...FITTINGS.map( f => f.power ) ] ) {

			const told = [], impacts = streetImpacts( scene, () => 0, kind => told.push( kind ) );
			const mesh = { getMatrixAt: ( i, to ) => to.copy( m ), setMatrixAt() {}, instanceMatrix: { addUpdateRange() {} } };
			m.setPosition( - e, 0, n );
			impacts.add( e, n, 'tree', [ mesh ], 0, [], 12 );
			const car = { active: true, east: e, north: n - 1.5, y: 0, heading: 0, course: 0, speed: 10, front: 2, rear: 2, width: 2, power };
			impacts.update( car, 0.05, e, n - 2 );
			out.push( [ told[ 0 ], car.speed ] );
			impacts.dispose();

		}

		return out;

	}, spot );
	assert.deepEqual( fell.map( ( [ kind ] ) => kind ), [ 'treeStop', 'treeStop', 'treeFelled', 'treeFelled' ] );
	assert.ok( fell[ 0 ][ 1 ] < 0 && fell[ 2 ][ 1 ] > 9 );

} );

test( 'a ramp is built on the street ahead, and it is solid', async () => {

	const at = await desk.evaluate( async () => { const { city, driveAt } = window.cityDrive, s = city.data.starts.find( one => one.name === 'Gastown' ) ?? city.data.starts[ 0 ]; await driveAt( ...s.at, s.heading ); return [ ...s.at, s.heading ]; } );
	const wood = await desk.evaluate( () => window.cityDrive.workshop.store.have.wood );
	await desk.keyboard.press( 'KeyO' );
	await desk.click( '#workshop-list [data-item="ramp"] button' );
	await desk.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 20000 } );
	assert.equal( await desk.evaluate( () => window.cityDrive.workshop.ramps ), 1 );
	assert.equal( await desk.evaluate( () => window.cityDrive.workshop.store.have.wood ), wood - 15 );
	const up = await desk.evaluate( ( [ e, n, h ] ) => { const { city, groundAt } = window.cityDrive, d = 16 + 7, x = e + Math.sin( h ) * d, z = n + Math.cos( h ) * d; return groundAt( x, z ).y - city.heightAt( x, z ); }, [ at[ 0 ], at[ 1 ], at[ 2 ] * Math.PI / 180 ] );
	assert.ok( up > 1.4, `its lip is up: ${ up }` );
	await shot( desk, 'desk-ramp' );

} );

test( 'it is all there after a reload', async () => {

	const kept = await desk.evaluate( () => window.cityDrive.workshop.store.save() );
	await load( desk );
	assert.deepEqual( await desk.evaluate( () => window.cityDrive.workshop.store.save() ), kept );
	assert.equal( await desk.evaluate( () => window.cityDrive.workshop.holes ), 0 );
	await desk.context().close();

} );

test( 'on a phone it opens from the tray, fits, and closes back to the drive', async () => {

	const { devices } = require( 'playwright' );
	const phone = await open( { ...devices[ 'iPhone 14' ], defaultBrowserType: undefined }, { have: { wood: 34, metal: 41, stone: 8 }, built: 1, on: true } );
	await phone.evaluate( () => { const { city, driveAt } = window.cityDrive, s = city.data.starts[ 0 ]; return driveAt( ...s.at, s.heading ); } );
	await phone.tap( '#side [data-do="more"]' );
	await shot( phone, 'phone-tray' );
	for ( const size of [ { width: 750, height: 342 }, { width: 390, height: 664 } ] ) {

		await phone.setViewportSize( size );
		await phone.waitForTimeout( 300 );
		const tight = await phone.evaluate( () => [ ...document.querySelectorAll( '#tray button' ) ].filter( b => { const box = b.getBoundingClientRect(); return b.scrollWidth > b.clientWidth || box.left < 0 || box.right > innerWidth || box.bottom > innerHeight; } ).map( b => b.textContent.trim() ) );
		assert.deepEqual( tight, [], `the tray's buttons at ${ size.width } × ${ size.height }` );
		if ( size.width > size.height ) await shot( phone, 'phone-tray-side' );

	}

	await phone.tap( '#tray [data-do="workshop"]' );
	await phone.waitForFunction( () => document.getElementById( 'workshop' ).open );
	await shot( phone, 'phone-sheet' );
	const box = await phone.evaluate( () => { const b = document.getElementById( 'workshop' ).getBoundingClientRect(); return { left: b.left, right: b.right, bottom: b.bottom, wide: innerWidth, high: innerHeight, over: document.getElementById( 'workshop' ).scrollWidth - document.getElementById( 'workshop' ).clientWidth, small: [ ...document.querySelectorAll( '#workshop button' ) ].filter( e => e.offsetHeight < 44 ).length }; } );
	assert.ok( box.left >= 0 && box.right <= box.wide && box.bottom <= box.high && box.over <= 0 && box.small === 0, JSON.stringify( box ) );
	await phone.tap( '#workshop .close' );
	await phone.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 20000 } );
	await phone.evaluate( () => { window.cityDrive.workshop.hit( 'Tree felled' ); window.cityDrive.workshop.hit( 'Parked car' ); } );
	await phone.waitForFunction( () => ! document.getElementById( 'haul' ).hidden, null, { timeout: 20000 } );
	// (Its moment is over before a slow picture is taken.)
	await phone.waitForFunction( () => document.getElementById( 'haul' ).hidden, null, { timeout: 20000 } );
	await phone.evaluate( () => { document.getElementById( 'haul' ).hidden = false; } );
	for ( const size of [ { width: 750, height: 342 }, { width: 375, height: 553 }, { width: 390, height: 664 } ] ) {

		await phone.setViewportSize( size );
		await phone.waitForTimeout( 300 );
		const overlaps = () => phone.evaluate( () => {

			const p = document.getElementById( 'haul' ).getBoundingClientRect();
			if ( ! p.width || p.left < 0 || p.right > innerWidth || p.top < 0 || p.bottom > innerHeight ) return [ 'off the screen' ];
			return [ ...document.querySelectorAll( '#you, #goal, #coach, #side button, .dhud-touch button, #steer-stick, #map, .dhud-cluster' ) ].filter( b => {

				const q = b.getBoundingClientRect();
				return q.width && p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1;

			} ).map( b => { const q = b.getBoundingClientRect(); return `${ b.id || b.className } (${ [ q.left, q.top, q.right, q.bottom ].map( Math.round ) }) over (${ [ p.left, p.top, p.right, p.bottom ].map( Math.round ) }): ${ b.textContent.trim().slice( 0, 60 ) }`; } );

		} );
		// (A hint may still be on its way to its new place.)
		let over = await overlaps();
		for ( let i = 0; i < 20 && over.length; i ++ ) { await phone.waitForTimeout( 300 ); over = await overlaps(); }
		assert.deepEqual( over, [], `at ${ size.width } × ${ size.height }` );

	}

	await shot( phone, 'phone-haul' );

} );

test( 'nothing went wrong on the page', () => assert.deepEqual( errors, [] ) );
