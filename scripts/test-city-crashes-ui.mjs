// npm run test:city-crashes-ui: bad crashes in City Drive (src/drive-app/city/crashes.js), in a real browser
// against World Drive's dev server: a plane flown at a building loses its wings and is in on that floor as
// a car; with the ram it's in and out again, still a plane; at a slant it scrapes along; off what doesn't
// break it falls to the street and rights itself; a car down on its roof at speed rolls over and over, and
// a wrecked one's blown up and mended. And what flew off is cleared away.
//
// Nothing's drawn (a city takes a software renderer seconds a frame). Needs Playwright with Chromium.
// TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { along, put, wallAhead } from './city-wall.mjs';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5198;
const BASE = `http://localhost:${ PORT }`;
const errors = [];
let vite, browser, page, run;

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
	page = await browser.newPage( { viewport: { width: 1000, height: 600 } } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => m.type() === 'error' && ! /ERR_FAILED|Failed to load resource/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?grass=0&wild=0&warmup=0&under=0&loan=0` );
	await page.waitForFunction( () => window.cityDrive?.workshop && ! document.getElementById( 'menu' ).hidden, null, { timeout: 300000 } );
	await page.evaluate( () => { const { renderer, chase } = window.cityDrive; chase.on = false; renderer.render = () => {}; } );
	run = await wallAhead( page );
	assert.ok( run, 'a building to fly at' );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

const wait = ( test, arg ) => page.waitForFunction( test, arg, { timeout: 60000 } );
// A plane in the air `up` m over the street at a spot, going `speed` m/s.
async function fly( [ e, n, heading ], up, speed ) {

	await put( page, [ e, n, heading ], 0 );
	await page.evaluate( () => { const { driver } = window.cityDrive; driver.y += 150; driver.grounded = false; driver.aircraft.toggle(); driver.speed = 20; } );
	await wait( () => window.cityDrive.driver.aircraft.phase === 'flying' );
	await page.evaluate( ( [ e, n, heading, up, speed ] ) => { const { driver, city } = window.cityDrive; Object.assign( driver, { east: e, north: n, heading, course: heading, speed, pitch: 0, roll: 0, y: city.heightAt( e, n ) + up } ); driver.aircraft.vy = 0; }, [ e, n, heading, up, speed ] );

}

const now = () => page.evaluate( () => { const { driver, crashes, workshop, insides, damage } = window.cityDrive; return { plane: driver.aircraft.on, y: driver.y, speed: driver.speed, street: window.cityDrive.city.heightAt( driver.east, driver.north ), holes: workshop.holes, storey: insides.state.inside?.storey, wrecked: damage.state.wrecked, ...crashes.state }; } );

test( 'a plane flown at a building is in on that floor, a car, its wings off outside', async () => {

	await fly( run, 6, 45 );
	await wait( () => window.cityDrive.crashes.state.crashes === 1 );
	assert.ok( ( await now() ).bits >= 3, 'its wings and fin, thrown' );
	await wait( () => window.cityDrive.driver.grounded && Math.abs( window.cityDrive.driver.speed ) < 0.3 );
	const got = await now(), middle = await along( page, run );
	assert.equal( got.plane, false );
	assert.ok( got.storey > 0, `on an upper floor: ${ got.storey }` );
	assert.equal( got.holes, 1 );
	assert.ok( middle > run[ 3 ] && middle < run[ 3 ] + run[ 4 ], `in it, not out the far side: ${ middle }` );
	assert.equal( got.wrecked, 0 );

} );

test( 'with the ram it goes in and out of the far side, still flying', async () => {

	await page.evaluate( () => { const { workshop } = window.cityDrive; Object.assign( workshop.store.have, { wood: 200, metal: 200, stone: 100 } ); } );
	await put( page, run, 0 );
	await page.keyboard.press( 'KeyO' );
	for ( const id of [ 'bar', 'blade', 'ram' ] ) await page.click( `#workshop-list [data-item="${ id }"] button.primary` );
	await page.click( '#workshop .close' );
	await wait( () => window.cityDrive.driver.power?.through );
	const { crashes, holes } = await now();
	// (Beside the hole there is, a floor up from the street.)
	await fly( run, 9.5, 45 );
	await wait( ( [ e, n, h, far ] ) => { const { driver } = window.cityDrive; return ( driver.east - e ) * Math.sin( h ) + ( driver.north - n ) * Math.cos( h ) > far; }, [ run[ 0 ], run[ 1 ], run[ 2 ] * Math.PI / 180, run[ 3 ] + run[ 4 ] + 6 ] );
	const got = await now();
	assert.equal( got.plane, true );
	assert.equal( got.crashes, crashes );
	assert.ok( got.holes > holes && got.speed > 25, JSON.stringify( got ) );
	await page.evaluate( () => { const { store } = window.cityDrive.workshop; store.on = false; Object.defineProperty( window.cityDrive.driver, 'power', { configurable: true, get: () => null, set() {} } ); } );

} );

test( 'at a slant it scrapes along the wall and flies on', async () => {

	const turn = run[ 2 ] * Math.PI / 180, near = run[ 3 ] - 9;
	const { slides } = await now();
	await fly( [ run[ 0 ] + Math.sin( turn ) * near, run[ 1 ] + Math.cos( turn ) * near, run[ 2 ] + 66 ], 5, 30 );
	await wait( was => window.cityDrive.crashes.state.slides > was, slides );
	await page.waitForTimeout( 500 );
	const got = await now();
	assert.ok( got.plane && got.speed > 12, JSON.stringify( got ) );

} );

test( 'off what does not break it falls to the street, and rights itself there', async () => {

	const { crashes } = await now();
	await page.evaluate( () => { const { driver } = window.cityDrive; driver.wasThrough = driver.goesThrough; driver.goesThrough = () => false; } );
	await fly( run, 14, 40 );
	await wait( was => window.cityDrive.crashes.state.crashes > was, crashes );
	await wait( () => window.cityDrive.driver.grounded && ! window.cityDrive.driver.air );
	const got = await now();
	assert.equal( got.plane, false );
	assert.ok( Math.abs( got.y - got.street ) < 1.5 && await along( page, run ) < run[ 3 ], 'on the street before it' );
	await page.evaluate( () => { const { driver } = window.cityDrive; driver.goesThrough = driver.wasThrough; } );

} );

const street = () => page.evaluate( () => { const s = window.cityDrive.city.data.starts[ 0 ]; return [ ...s.at, s.heading ]; } );

test( 'down on its roof at speed a car rolls over and over, then drives on', async () => {

	const { tumbles } = await now();
	const [ e, n, heading ] = await street();
	await put( page, [ e, n, heading ], 24 );
	await page.evaluate( () => { const { driver } = window.cityDrive; driver.y += 2; driver.vy = - 4; driver.grounded = false; driver.enterAir(); driver.air.q.multiply( driver.air.q.clone().set( 0, 0, 1, 0.15 ).normalize() ); } );
	await wait( was => window.cityDrive.crashes.state.tumbles > was, tumbles );
	assert.ok( await page.evaluate( () => window.cityDrive.driver.air?.tumble?.left ) >= 1, 'more bounces to come' );
	await wait( () => window.cityDrive.driver.grounded && ! window.cityDrive.driver.air );
	const off = await page.evaluate( was => Math.abs( ( window.cityDrive.driver.heading - was + 540 ) % 360 - 180 ), heading );
	assert.ok( off < 25, `still facing the way it was going: ${ off }° off` );
	await page.keyboard.down( 'KeyW' );
	await wait( () => window.cityDrive.driver.speed > 5 );
	await page.keyboard.up( 'KeyW' );

} );

// What the car's missing, what's hanging off it, and how it's hurt and standing.
const car = () => page.evaluate( () => { const { crashes, damage, driver } = window.cityDrive, { state } = crashes.worn, content = driver.entry.pivot.children[ 0 ]; return { parts: state.parts, lost: state.lost, loose: state.loose, dents: state.dents, hurt: damage.state.car, low: content.position.y, off: driver.entry.pivot.getObjectByName( 'off-door' ) ? 1 : 0 }; } );

test( 'driven hard into a wall the car itself loses parts and is dented, through a pause too, till it\'s mended', async () => {

	await page.evaluate( () => window.cityDrive.damage.mend() );
	await wait( () => window.cityDrive.crashes.worn.state.ready && ! window.cityDrive.crashes.worn.state.lost.length && ! window.cityDrive.crashes.worn.state.dents );
	const whole = await car();
	assert.ok( [ 'wheel', 'door', 'hood', 'bumper' ].every( kind => whole.parts.includes( kind ) ), whole.parts.join() );
	await put( page, run, 26 );
	await wait( () => window.cityDrive.crashes.worn.state.dents > 0 && window.cityDrive.crashes.worn.state.lost.length );
	await wait( () => Math.abs( window.cityDrive.driver.speed ) < 1 );
	const hit = await car();
	assert.ok( hit.lost.length >= 2 && hit.hurt > 0, JSON.stringify( hit ) );
	// Paused and on again: as it was, and the ride measured whole.
	const length = await page.evaluate( () => window.cityDrive.driver.length );
	await page.evaluate( () => window.cityDrive.game.pause() );
	await wait( () => ! window.cityDrive.driver.active );
	await page.evaluate( () => document.getElementById( 'resume' ).click() );
	await wait( () => window.cityDrive.driver.active );
	assert.ok( Math.abs( await page.evaluate( () => window.cityDrive.driver.length ) - length ) < 0.02 );
	assert.deepEqual( ( await car() ).lost, hit.lost );
	await page.evaluate( () => window.cityDrive.damage.mend() );
	await wait( () => ! window.cityDrive.crashes.worn.state.lost.length && ! window.cityDrive.crashes.worn.state.dents );
	const mended = await car();
	assert.deepEqual( [ mended.loose, mended.low ], [ [], whole.low ] );

} );

test( 'the Repair button and P put the car right, and are there only while it needs it', async () => {

	const button = page.locator( '#repair' );
	await wait( () => document.getElementById( 'repair' ).hidden );
	for ( const how of [ () => button.click(), () => page.keyboard.press( 'KeyP' ) ] ) {

		await put( page, run, 26 );
		await wait( () => window.cityDrive.crashes.worn.state.dents > 0 && ! document.getElementById( 'repair' ).hidden );
		await wait( () => Math.abs( window.cityDrive.driver.speed ) < 1 );
		assert.ok( ( await car() ).hurt > 0 );
		await how();
		await wait( () => document.getElementById( 'repair' ).hidden && document.getElementById( 'damage' ).hidden );
		await wait( () => ! window.cityDrive.crashes.worn.state.lost.length && ! window.cityDrive.crashes.worn.state.dents );
		assert.equal( ( await car() ).hurt, 0 );

	}

	// (Nothing wrong: nothing said.)
	assert.equal( await page.evaluate( () => window.cityDrive.crashes.worn.state.mending ), false );

} );

test( 'wrecked it is blown up, comes down on its wheels and is mended', async () => {

	const { wrecks } = await now();
	await put( page, run, 20 );
	await page.evaluate( () => { const { damage } = window.cityDrive; damage.mend(); damage.hurt( 0.95 ); } );
	await wait( was => window.cityDrive.crashes.state.wrecks > was, wrecks );
	const blown = await now();
	assert.ok( blown.wrecked > 0 && blown.bits >= 4, JSON.stringify( blown ) );
	assert.ok( ( await car() ).lost.length >= 4, 'its own doors, wheels and the rest' );
	await wait( () => window.cityDrive.damage.state.wrecked <= 0 && window.cityDrive.driver.grounded && ! window.cityDrive.driver.air );
	assert.equal( await page.evaluate( () => window.cityDrive.damage.state.car ), 0 );
	await wait( () => ! window.cityDrive.crashes.worn.state.lost.length );

} );

test( 'what flew off goes again, and nothing went wrong on the page', async () => {

	await page.waitForFunction( () => window.cityDrive.crashes.state.bits === 0, null, { timeout: 60000 } );
	assert.deepEqual( errors, [] );

} );
