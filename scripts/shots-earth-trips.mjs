// node scripts/shots-earth-trips.mjs <folder>: directions (city/trips.js) and the traffic's cars on the 3D Earth.
// REAL=1 hands the dev server the environment's Maps key (google_api) so Google's real tiles load (one session a
// run), else the test pad. AT=lat,lon and NAME: where; TO=lat,lon and TONAME: where to; TRAFFIC=1: the cars
// round about instead; PHONE=1; HEADING; SETTLE (ms).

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

	await page.setViewportSize( FULL );
	if ( process.env.TRAFFIC ) {

		// Behind one of the cars going the same way, near by.
		await page.waitForFunction( () => window.drive.traffic.look && window.drive.traffic.shown.length > 5, null, { timeout: 60000 } );
		await page.evaluate( async () => {

			// Behind the nearest one that's moving.
			const { driver, traffic, ground } = window.drive, before = traffic.shown;
			await new Promise( done => setTimeout( done, 1500 ) );
			const moved = traffic.shown.map( ( car, i ) => ( { position: car.position, dx: car.position[ 0 ] - before[ i ]?.position[ 0 ], dz: car.position[ 2 ] - before[ i ]?.position[ 2 ] } ) ).filter( m => Math.hypot( m.dx, m.dz ) > 0.5 && Math.hypot( m.dx, m.dz ) < 60 );
			const far = m => Math.hypot( m.position[ 0 ] + driver.east, m.position[ 2 ] - driver.north ), near = moved.sort( ( a, b ) => far( a ) - far( b ) )[ 0 ];
			const r = Math.atan2( - near.dx, near.dz ), h = r * 180 / Math.PI;
			Object.assign( driver, { east: - near.position[ 0 ] - Math.sin( r ) * 16, north: near.position[ 2 ] - Math.cos( r ) * 16, heading: h, course: h, view: h, speed: 0 } );
			driver.y = ( ground.heightAt( - driver.east, driver.north, near.position[ 1 ] + 6, 40 ) ?? near.position[ 1 ] ) + 0.1;

		} );
		await page.waitForTimeout( 3000 );
		await shot( 'traffic' );
		console.log( JSON.stringify( await page.evaluate( () => window.drive.traffic.shown.map( c => c.position.map( Math.round ) ) ) ) );
		return;

	}

	// To a place, and faced down the way there.
	const [ lat, lon ] = ( process.env.TO ?? '49.2888,-123.1111' ).split( ',' ).map( Number );
	await page.evaluate( place => window.drive.earthTour.trips.start( place ), { lat, lon, name: process.env.TONAME ?? 'Canada Place' } );
	await page.waitForFunction( () => window.drive.earthTour.trips.trip?.near, null, { timeout: 90000 } );
	await page.evaluate( () => {

		const { driver, ground, earthTour: { trips } } = window.drive, way = trips.trip.near.way, a = way[ 0 ], b = way[ 3 ], h = Math.atan2( b.east - a.east, b.north - a.north ) * 180 / Math.PI;
		Object.assign( driver, { east: a.east, north: a.north, heading: h, course: h, view: h, speed: 0 } );
		driver.y = ( ground.heightAt( - driver.east, driver.north, driver.y + 6, 40 ) ?? driver.y ) + 0.1;

	} );
	await page.waitForTimeout( 14000 );
	await shot( 'directions' );
	console.log( JSON.stringify( await page.evaluate( () => { const { trip } = window.drive.earthTour.trips, line = document.querySelector( '#trip-way' ); return { line: line.innerText, laid: trip.near?.way.filter( s => s.h !== null ).length, of: trip.near?.way.length, metres: trip.metres }; } ) ) );

}
