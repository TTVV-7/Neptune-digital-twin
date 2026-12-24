// npm run test:city-flood-ui: the made-up flood (src/drive-app/city/flood.js) driven in, in a real browser against World
// Drive's dev server, on a computer and a phone: raised from its chip and from Y, the car slowed and then
// afloat, the streets emptied, what's said of it, and everything as it was once it's drained.
//
// The scene isn't drawn but where it says (a city takes a software renderer seconds a frame). Needs
// Playwright with Chromium. ONLY=phone (or computer) for one of the two; TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5207;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS, ONLY = process.env.ONLY;

let vite, browser, desk, phone;
const errors = [];

async function open( options ) {

	const page = await ( await browser.newContext( options ) ).newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => ( m.type() === 'error' || /THREE\.|WebGL/.test( m.text() ) && m.type() === 'warning' ) && ! /ERR_FAILED|Failed to load resource|skinIndex|GPU stall due to ReadPixels/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?trees=0&grass=0&wild=0&warmup=0&loan=0` );
	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
	await page.evaluate( async () => {

		const { renderer, city, driveAt } = window.cityDrive, render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );
		const start = city.data.starts.find( s => s.name === 'Gastown' );
		await driveAt( ...start.at, start.heading );

	} );
	return page;

}

async function shot( page, name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => new Promise( done => { window.drawing = true; let n = 4; const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ) );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ), timeout: 120000 } );
	await page.evaluate( () => { window.drawing = false; } );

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
	if ( ONLY !== 'phone' ) desk = await open( { viewport: { width: 960, height: 600 } } );
	if ( ONLY !== 'computer' ) phone = await open( { ...devices[ 'iPhone 14 landscape' ], defaultBrowserType: undefined } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

const chip = page => page.evaluate( () => document.getElementById( 'flood' ).textContent );
const card = page => page.evaluate( () => { const box = document.getElementById( 'flood-card' ); return box.hidden ? null : box.textContent; } );
const box = ( page, name ) => page.evaluate( at => { const { left, top, right, bottom } = document.querySelector( at ).getBoundingClientRect(); return { left, top, right, bottom }; }, name );
const apart = ( a, b ) => a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
const on = page => page.waitForFunction( () => window.cityDrive.flood.on, null, { timeout: 60000 } );
// The water put at a depth where the car is, by how far over its ground the sea's asked to come.
const deepen = ( page, depth ) => page.evaluate( async deep => {

	const { flood, driver, city } = window.cityDrive;
	flood.raise( Math.min( 12, city.heightAt( driver.east, driver.north ) + deep ) );
	flood.skip( 4000 );
	await new Promise( done => setTimeout( done, 1200 ) );

}, depth );

for ( const [ name, of ] of [ [ 'computer', () => desk ], [ 'phone', () => phone ] ].filter( ( [ name ] ) => ! ONLY || name === ONLY ) ) {

	test( `${ name }: raised from the chip, and said to be made up`, async () => {

		const page = of();
		assert.equal( await chip( page ), 'FloodOff' );
		assert.equal( await card( page ), null );
		if ( name === 'computer' ) await page.keyboard.press( 'KeyY' );
		else {

			await page.evaluate( () => document.querySelector( '#side [data-do="more"]' ).click() );
			await page.locator( '#tray #flood' ).tap();

		}

		await on( page );
		assert.equal( await chip( page ), 'Flood+1 m' );
		assert.match( await card( page ), /not a forecast/ );
		if ( name === 'phone' ) await page.evaluate( () => { if ( ! document.getElementById( 'tray' ).hidden ) document.querySelector( '#side [data-do="more"]' ).click(); } );
		if ( name === 'phone' ) {

			// A beginner's hint finds itself a place clear of it (coach.js looks again twice a second).
			const was = page.viewportSize();
			await page.evaluate( () => window.cityDrive.coach.lessons.restart() );
			for ( const at of [ was, { width: 390, height: 664 } ] ) {

				await page.setViewportSize( at );
				await page.waitForSelector( '#coach:visible', { timeout: 30000 } );
				await page.waitForTimeout( 1500 );
				const both = [ await box( page, '#flood-card' ), await box( page, '#coach' ) ];
				assert.ok( apart( ...both ), `clear of the hint, ${ at.width } wide: ${ JSON.stringify( both ) }` );

			}
			await page.setViewportSize( was );

		}
		// (With a goal up: a beginner's hint has its place on a phone till it's closed, coach.js.)
		await page.evaluate( () => window.cityDrive.coach.lessons.dismiss() );
		await page.waitForSelector( '#goal:visible', { timeout: 60000 } );
		const others = name === 'phone' ? [ '#map', '#you', '#goal', '#hud .dhud-cluster', '#side [data-do="more"]', '#steer-stick', '#hud .dhud-touch .gas' ] : [ '#chips', '#map', '#goal', '#hud .dhud-cluster' ];
		const clear = async ( how, { width, height } ) => {

			await page.waitForTimeout( 300 );
			const said = await box( page, '#flood-card' );
			assert.ok( said.left >= 0 && said.top >= 0 && said.right <= width && said.bottom <= height, `${ how }: on the screen, ${ JSON.stringify( said ) }` );
			for ( const other of others ) {

				const its = await box( page, other );
				assert.ok( its.right > its.left, `${ how }: ${ other } is showing` );
				assert.ok( apart( said, its ), `${ how }: clear of ${ other }: ${ JSON.stringify( [ said, its ] ) }` );

			}
			if ( name !== 'phone' ) return;
			// (And of what's said for a moment: the note.)
			const note = await page.evaluate( () => {

				const it = document.getElementById( 'note' ), was = [ it.hidden, it.textContent ];
				Object.assign( it, { hidden: false, textContent: 'A message as long as they get, over two lines on a phone held upright' } );
				const { left, top, right, bottom } = it.getBoundingClientRect();
				[ it.hidden, it.textContent ] = was;
				return { left, top, right, bottom };

			} );
			assert.ok( apart( said, note ), `${ how }: clear of the note: ${ JSON.stringify( [ said, note ] ) }` );

		};

		const size = page.viewportSize();
		await clear( name, size );
		await shot( page, `flood-${ name }-goal` );
		if ( name === 'phone' ) {

			for ( const [ how, at ] of [ [ 'upright', { width: 390, height: 664 } ], [ 'a small one upright', { width: 360, height: 640 } ], [ 'a small one', { width: 667, height: 331 } ], [ 'a tablet', { width: 1024, height: 700 } ] ] ) {

				await page.setViewportSize( at );
				await clear( how, at );
				await shot( page, `flood-${ how.replaceAll( ' ', '-' ) }-goal` );

			}
			await page.setViewportSize( size );

		}

	} );

	test( `${ name }: wades, then floats, and the streets empty`, async () => {

		const page = of();
		await deepen( page, 0.4 );
		const wading = await page.evaluate( async () => {

			const { driver, flooding, city } = window.cityDrive;
			driver.speed = 15;
			await new Promise( done => setTimeout( done, 700 ) );
			return { depth: flooding.depth, speed: driver.speed, up: driver.y - city.heightAt( driver.east, driver.north ) };

		} );
		assert.ok( wading.depth > 0.1 && wading.depth < 0.8, `wading: ${ JSON.stringify( wading ) }` );
		assert.ok( wading.speed < 14 && wading.up < 0.6, `slowed, on its wheels: ${ JSON.stringify( wading ) }` );
		await shot( page, `flood-${ name }-wading` );
		await deepen( page, 2.5 );
		const deep = await page.evaluate( () => { const { driver, flooding, city, flood } = window.cityDrive; return { depth: flooding.depth, up: driver.y - city.heightAt( driver.east, driver.north ), wet: flood.sim.wet, empty: city.traffic.drowned && city.walkers.drowned }; } );
		assert.ok( deep.depth > 1.2 && deep.wet > 100, `deep: ${ JSON.stringify( deep ) }` );
		assert.ok( Math.abs( deep.up - deep.depth ) < 0.5, `floats on it: ${ JSON.stringify( deep ) }` );
		assert.ok( deep.empty );
		// A hop off the flood, and down on it again: a boat all the way (the ride's own model stays put away).
		if ( name === 'computer' ) {

			await page.waitForFunction( () => window.cityDrive.driver.grounded && ! window.cityDrive.driver.entry.pivot.children[ 0 ].visible, null, { timeout: 60000 } );
			const hop = page.evaluate( async () => {

				const { driver } = window.cityDrive, ride = driver.entry.pivot.children[ 0 ];
				let flew = 0, car = 0, after = 0;
				for ( let i = 0; i < 1200 && after < 40; i ++ ) { await new Promise( requestAnimationFrame ); if ( ! driver.grounded ) flew ++; else if ( flew ) after ++; if ( ride.visible ) car ++; }
				return { flew, car, after };

			} );
			await page.keyboard.press( 'Space', { delay: 60 } );
			const got = await hop;
			assert.ok( got.flew > 0 && got.car === 0 && got.after > 0, `a boat through a hop: ${ JSON.stringify( got ) }` );

		}
		assert.match( await card( page ), /m deep here/ );
		await shot( page, `flood-${ name }-deep` );

	} );

	test( `${ name }: drained, all's as it was`, async () => {

		const page = of();
		const got = await page.evaluate( async () => {

			const { flood, driver, city } = window.cityDrive;
			flood.raise( 0 );
			// (Down at once: the page's own frames are few and far between here.)
			flood.sim.level = 0.3;
			for ( let i = 0; i < 600 && flood.on; i ++ ) { flood.sim.soak( 0.3 ); await new Promise( done => setTimeout( done, 100 ) ); }
			await new Promise( done => setTimeout( done, 1500 ) );
			return { on: flood.on, level: flood.sim.level, deepest: flood.sim.deepest, up: driver.y - city.heightAt( driver.east, driver.north ), drowned: city.traffic.drowned, failed: [ ...window.cityDrive.guard.failed ] };

		} );
		assert.equal( got.on, false, JSON.stringify( got ) );
		assert.ok( got.up < 0.6, `back on the street: ${ JSON.stringify( got ) }` );
		assert.equal( got.drowned, false );
		assert.deepEqual( got.failed, [] );
		assert.equal( await card( page ), null );

	} );

}

test( 'nothing went wrong on the way', () => assert.deepEqual( errors, [] ) );
