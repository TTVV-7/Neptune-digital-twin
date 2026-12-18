// node scripts/shots-traffic.mjs <folder> [lat lon heading]: pictures of the made-up traffic
// (traffic.js) downtown in Vancouver (by default), with the road tiles from
// scripts/fixtures/traffic-vancouver (make-traffic-fixture.mjs: the page can't reach OpenFreeMap
// from here). REAL=1 hands the dev server the environment's Maps key (google_api) so Google's real
// tiles load; else the test pad. FRAMES=n: also n frames driving on, 1/30 s apart on a stopped clock, for a clip (KEYS: which held when).

import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';

const [ folder, ...at ] = process.argv.slice( 2 );
const [ LAT, LON, HEADING ] = at.length === 3 ? at.map( Number ) : [ 49.2847, - 123.1224, 128 ];
const FIXTURES = new URL( './fixtures/traffic-vancouver/', import.meta.url );
const TILES = Object.fromEntries( readdirSync( FIXTURES ).map( f => [ f.replace( '.pbf', '' ), [ ...readFileSync( new URL( f, FIXTURES ) ) ] ] ) );
const PORT = 5597;
mkdirSync( folder, { recursive: true } );
const vite = await startVite( PORT, process.env.REAL ? { GOOGLE_API: process.env.google_api ?? process.env.GOOGLE_API ?? '' } : {}, 'vite.drive.config.js' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	const page = await browser.newPage( { viewport: { width: 1280, height: 720 } } );
	await page.addInitScript( ( { tiles, ahead } ) => {

		localStorage.setItem( 'world-drive.vehicle', 'pickup' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at: Date.UTC( 2026, 11, 18, 20, 0 ) };
		window.worldDriveSkyTest = { satellites: [], aurora: null };
		window.worldDriveTrafficTest = { first: [ 15, 90 ], ahead: ahead.length ? ahead : null, tile: ( { x, y, z } ) => tiles[ `${ z }-${ x }-${ y }` ] ? new Uint8Array( tiles[ `${ z }-${ x }-${ y }` ] ) : null };

	}, { tiles: TILES, ahead: ( process.env.AHEAD ?? '' ).split( ',' ).filter( Boolean ) } );
	// (Its clock faked from the start, running on as usual till the clip stops it.)
	await page.clock.install();
	page.on( 'pageerror', err => console.error( 'page error:', err.message ) );
	await page.route( /\/api\/(satellites|events|fires|launches|waves|planes|weather|ships)/, route => route.fulfill( { status: 204 } ) );
	await page.goto( `http://127.0.0.1:${ PORT }/?at=${ LAT },${ LON }&heading=${ HEADING }&name=Downtown%20Vancouver` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' || window.drive?.mode === 'driving', null, { timeout: 90000 } );
	if ( await page.evaluate( () => window.drive.mode ) === 'globe' ) {

		await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 90000 } );
		await page.locator( '.pin-card .go' ).click();

	}

	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 180000 } );
	await page.evaluate( () => document.querySelector( '#drive-ui .keys' )?.setAttribute( 'hidden', '' ) );
	await page.waitForFunction( () => window.drive.traffic.shown.length >= 6, null, { timeout: 120000 } );
	await page.waitForTimeout( Number( process.env.SETTLE ?? 10000 ) );
	console.log( 'cars', JSON.stringify( await page.evaluate( () => ( { cam: window.drive.camera?.position?.toArray?.() ?? null, cars: window.drive.traffic.shown.map( c => ( { ...c, position: c.position?.map( v => Math.round( v ) ) } ) ) } ) ) ) );
	await page.screenshot( { path: join( folder, 'traffic.png' ) } );
	const frames = Number( process.env.FRAMES ?? 0 );
	if ( frames ) {

		// Frame by frame on a stopped clock (the game's own `dt`, 1/30 s a frame, however slowly
		// this machine draws them): KEYS ( "ArrowUp:0-60,ArrowLeft:20-30" ) held over those frames.
		await page.clock.pauseAt( Date.now() + 60000 );
		const keys = ( process.env.KEYS ?? `ArrowUp:0-${ frames }` ).split( ',' ).map( k => k.split( /[:-]/ ) ).map( ( [ key, from, to ] ) => ( { key, from: Number( from ), to: Number( to ) } ) );
		for ( let i = 0; i < frames; i ++ ) {

			for ( const k of keys ) {

				if ( i === k.from ) await page.keyboard.down( k.key );
				if ( i === k.to ) await page.keyboard.up( k.key );

			}

			await page.clock.runFor( 1000 / 30 );
			await page.screenshot( { path: join( folder, `frame-${ String( i ).padStart( 4, '0' ) }.png` ) } );

		}

		for ( const k of keys ) await page.keyboard.up( k.key );
		console.log( 'after', JSON.stringify( await page.evaluate( () => window.drive.traffic.shown ) ) );

	}

} finally {

	await browser.close();
	vite.stop();

}
