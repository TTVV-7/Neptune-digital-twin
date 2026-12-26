// node scripts/shots-earth-gold.mjs <folder>: the gold streets on the 3D Earth (earth-gold.js), with the
// open map's own streets and names. REAL=1 hands the dev server the environment's Maps key (google_api) so
// Google's real tiles load (one session a run), else the test pad. AT=lat,lon and NAME: where. PHONE=1.
// Drives some streets nearby (the car moved along them), then takes pictures on one, and says how it came out.

import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';

const folder = process.argv[ 2 ], PHONE = !! process.env.PHONE, PORT = Number( process.env.PORT ?? ( PHONE ? 5636 : 5635 ) ), AT = process.env.AT ?? '49.28170,-123.11980';
mkdirSync( folder, { recursive: true } );
const vite = await startVite( PORT, process.env.REAL ? { GOOGLE_API: process.env.google_api ?? process.env.GOOGLE_API ?? '' } : {}, 'vite.drive.config.js' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try { await pictures(); } finally { await browser.close(); vite.stop(); }

async function pictures() {

	const FULL = PHONE ? { width: 390, height: 844 } : { width: 1280, height: 720 }, SMALL = PHONE ? { width: 240, height: 420 } : { width: 480, height: 270 };
	const page = await ( await browser.newContext( { viewport: SMALL, deviceScaleFactor: 2, ...PHONE ? { hasTouch: true, isMobile: true } : {} } ) ).newPage();
	const shot = name => page.screenshot( { path: join( folder, `${ PHONE ? 'phone-' : '' }${ name }.png` ), timeout: 90000 } );
	page.on( 'pageerror', err => console.error( 'page error:', err.message ) );
	page.on( 'console', msg => /area names|streets of/.test( msg.text() ) && console.log( msg.text() ) );
	await page.addInitScript( () => {

		localStorage.setItem( 'world-drive.vehicle', 'pickup' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.walk-hint', '1' );
		localStorage.setItem( 'world-drive.city-goals-on', 'off' );
		window.worldDriveDaylightTest = { at: Date.UTC( 2026, 5, 18, 20, 0 ) };
		window.worldDriveSkyTest = { satellites: [], aurora: null };

	} );
	await page.route( 'https://en.wikipedia.org/**', route => route.abort() );
	await page.route( /\/api\/(satellites|events|fires|launches|waves|planes|weather|ships|tides)/, route => route.fulfill( { status: 204 } ) );
	await page.goto( `http://127.0.0.1:${ PORT }/?at=${ AT }&heading=${ process.env.HEADING ?? 45 }&name=${ encodeURIComponent( process.env.NAME ?? 'Vancouver' ) }` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' && window.drive.panel.pinned && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => document.querySelector( '.pin-card .go' ).click() );
	await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.earthTour?.gold.made.length, null, { timeout: 120000 } );
	await page.waitForTimeout( Number( process.env.SETTLE ?? 8000 ) );
	console.log( 'squares', JSON.stringify( await page.evaluate( () => window.drive.earthTour.gold.made.map( m => m.streets.pieces.length ) ) ) );

	// Along the streets near by, 30 m a frame, the furthest first: the last is the one that's stood on.
	await page.evaluate( () => {

		const { driver, earthTour: { gold } , ground } = window.drive, home = [ driver.east, driver.north ];
		const lines = [];
		for ( const { square: { dx, dy, roads } } of gold.made ) for ( const [ flat ] of roads ) {

			const line = [];
			for ( let k = 0; k < flat.length; k += 2 ) line.push( [ flat[ k ] / 10 + dx, flat[ k + 1 ] / 10 + dy ] );
			const long = line.slice( 1 ).reduce( ( sum, p, i ) => sum + Math.hypot( p[ 0 ] - line[ i ][ 0 ], p[ 1 ] - line[ i ][ 1 ] ), 0 ), away = Math.min( ...line.map( p => Math.hypot( p[ 0 ] - home[ 0 ], p[ 1 ] - home[ 1 ] ) ) );
			if ( long > 120 && long < 900 && away < 260 ) lines.push( { line, away } );

		}

		lines.sort( ( a, b ) => b.away - a.away );
		const last = lines.slice( - 7 ), spots = [];
		for ( const { line } of last ) for ( let i = 1; i < line.length; i ++ ) {

			const [ a, b ] = [ line[ i - 1 ], line[ i ] ], n = Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 30 );
			for ( let k = 0; k < n; k ++ ) spots.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n, Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) * 180 / Math.PI ] );

		}

		const middle = spots[ spots.length - 3 ] ?? spots.at( - 1 );
		window.along = { left: spots, done: false };
		const step = () => {

			const spot = spots.shift();
			if ( ! spot ) {

				Object.assign( driver, { east: middle[ 0 ], north: middle[ 1 ], heading: middle[ 2 ], course: middle[ 2 ], view: middle[ 2 ], speed: 0 } );
				driver.y = ( ground.heightAt( - driver.east, driver.north, driver.y + 6, 40 ) ?? driver.y ) + 0.1;
				return void ( window.along.done = true );

			}

			const y = ground.heightAt( - spot[ 0 ], spot[ 1 ], driver.y + 5, 30 ) ?? ground.heightAt( - spot[ 0 ], spot[ 1 ], 4000, 9000 );
			Object.assign( driver, { east: spot[ 0 ], north: spot[ 1 ], heading: spot[ 2 ], course: spot[ 2 ], view: spot[ 2 ], speed: 0, y: y ?? driver.y } );
			requestAnimationFrame( step );

		};
		step();

	} );
	await page.waitForFunction( () => window.along.done, null, { timeout: 90000 } );
	await page.setViewportSize( FULL );
	await page.waitForTimeout( 5000 );
	await shot( 'street' );
	await page.waitForTimeout( 10000 );
	console.log( JSON.stringify( await page.evaluate( () => {

		const { gold } = window.drive.earthTour, whole = gold.area && gold.areas.whole( gold.area );
		return { area: gold.area?.label ?? null, lit: Math.round( gold.lit.metres ), whole: whole?.whole ? [ Math.round( whole.whole.lit ), Math.round( whole.whole.total ) ] : whole, chip: document.querySelector( '.gold-chip' ).textContent, quads: gold.mesh.geometry.index?.count / 18, heights: gold.heights.size, posts: localStorage.getItem( 'world-drive.city-streets' )?.length ?? 0 };

	} ) ) );
	await page.evaluate( () => { const { driver } = window.drive; driver.view = driver.heading; } );
	await shot( 'percent' );
	// From the air: more of them at once.
	await page.evaluate( () => { const { driver } = window.drive; driver.update = () => {}; driver.y += 45; } );
	await page.waitForTimeout( 6000 );
	await shot( 'above' );

}
