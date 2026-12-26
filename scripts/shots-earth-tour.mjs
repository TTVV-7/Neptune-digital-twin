// node scripts/shots-earth-tour.mjs <folder>: pictures of the sights and goals on the 3D Earth
// (earth-tour.js), downtown in Vancouver with the road tiles from scripts/fixtures/traffic-vancouver
// and Wikipedia answered here. SETTLE: ms to let the tiles come before a picture. REAL=1 hands the dev server the environment's Maps key (google_api) so
// Google's real tiles load (one session a run), else the test pad. PICK=sunset,clear: only that time
// of day and weather picked (sky-pick.js), as a pass holder. PHONE=1: a phone held upright.

import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';

const folder = process.argv[ 2 ], PHONE = !! process.env.PHONE, PORT = PHONE ? 5614 : 5613;
const FIXTURES = new URL( './fixtures/traffic-vancouver/', import.meta.url );
const TILES = Object.fromEntries( readdirSync( FIXTURES ).map( f => [ f.replace( '.pbf', '' ), [ ...readFileSync( new URL( f, FIXTURES ) ) ] ] ) );
const SIGHTS = [
	[ 11, 'Canada Place', 49.28889, - 123.11111, 'building in Vancouver', 20, 'Canada Place is a building on the Burrard Inlet waterfront of Vancouver, British Columbia, with a roof of white fabric sails.' ],
	[ 12, 'Marine Building', 49.28722, - 123.11694, 'skyscraper in Vancouver', 15, 'The Marine Building is an Art Deco skyscraper in Downtown Vancouver, finished in 1930.' ],
	[ 13, 'Christ Church Cathedral (Vancouver)', 49.28472, - 123.12028, 'church in Vancouver', 9, 'Christ Church Cathedral is an Anglican cathedral in Downtown Vancouver.' ],
	[ 14, 'Vancouver Art Gallery', 49.28289, - 123.12050, 'art museum in Vancouver', 25, 'The Vancouver Art Gallery is an art museum in a former provincial courthouse in Downtown Vancouver.' ],
	[ 15, 'Harbour Centre', 49.28467, - 123.11194, 'skyscraper in Vancouver', 18, 'Harbour Centre is a skyscraper in Downtown Vancouver with a lookout at its top.' ],
];
const wiki = url => ( { query: { pages: SIGHTS.map( ( [ pageid, title, lat, lon, description, langlinkscount, extract ] ) => new URL( url ).searchParams.get( 'generator' ) === 'geosearch' ? { pageid, title, description, langlinkscount, coordinates: [ { lat, lon, globe: 'earth' } ] } : { pageid, extract } ) } } );
mkdirSync( folder, { recursive: true } );
const vite = await startVite( PORT, process.env.REAL ? { GOOGLE_API: process.env.google_api ?? process.env.GOOGLE_API ?? '' } : {}, 'vite.drive.config.js' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	await pictures();

} finally {

	await browser.close();
	vite.stop();

}

async function pictures() {

	// (Dropped in with a small window, then at full size for the pictures: without a graphics card
	// Google's tiles come too slowly at full size for the drop-in's wait.)
	const FULL = PHONE ? { width: 390, height: 844 } : { width: 1280, height: 720 }, SMALL = PHONE ? { width: 240, height: 420 } : { width: 480, height: 270 };
	const context = await browser.newContext( PHONE ? { viewport: SMALL, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: SMALL, deviceScaleFactor: 2 } );
	const page = await context.newPage();
	const shot = name => page.screenshot( { path: join( folder, `${ PHONE ? 'phone-' : '' }${ name }.png` ), timeout: 90000 } );
	page.on( 'requestfailed', r => process.env.DEBUG && console.log( 'failed', new URL( r.url() ).host, r.failure()?.errorText ) );
	page.on( 'response', r => process.env.DEBUG && r.status() >= 400 && console.log( r.status(), r.url().replace( /key=[^&]+/, 'key=…' ).slice( 0, 160 ) ) );
	page.on( 'pageerror', err => console.error( 'page error:', err.message ) );
	await page.addInitScript( tiles => {

		localStorage.setItem( 'world-drive.vehicle', 'pickup' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.walk-hint', '1' );
		window.worldDriveDaylightTest = { at: Date.UTC( 2026, 5, 18, 20, 0 ) };
		window.worldDriveSkyTest = { satellites: [], aurora: null };
		window.worldDriveTrafficTest = { tile: ( { x, y, z } ) => tiles[ `${ z }-${ x }-${ y }` ] ? new Uint8Array( tiles[ `${ z }-${ x }-${ y }` ] ) : null };

	}, TILES );
	if ( process.env.PICK ) await page.addInitScript( () => window.worldDriveWeatherTest = { supporter: true } );
	await page.route( 'https://en.wikipedia.org/w/api.php*', route => route.fulfill( { status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify( wiki( route.request().url() ) ) } ) );
	await page.route( /\/api\/(satellites|events|fires|launches|waves|planes|weather|ships|tides)/, route => route.fulfill( { status: 204 } ) );
	await page.goto( `http://127.0.0.1:${ PORT }/?at=49.2847,-123.1224&heading=128&name=Downtown%20Vancouver` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' && window.drive.panel.pinned && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => document.querySelector( '.pin-card .go' ).click() );
	await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.earthTour?.sights.state === 'ready', null, { timeout: Number( process.env.DROP ?? 180000 ) } ).catch( async err => {

		// (What it was waiting for.)
		console.log( await page.evaluate( () => ( { mode: window.drive.mode, sights: window.drive.earthTour?.sights.state ?? null, toast: document.querySelector( '#toast' )?.textContent, body: document.body.className } ) ) );
		await shot( 'stuck' );
		throw err;

	} );
	await page.setViewportSize( FULL );
	await page.evaluate( () => document.querySelector( '#drive-ui .keys' )?.setAttribute( 'hidden', '' ) );
	await page.waitForTimeout( 5000 );
	if ( process.env.PICK ) {

		await page.waitForTimeout( Number( process.env.SETTLE ?? 12000 ) );
		for ( const each of process.env.PICK.split( ' ' ) ) {

			const [ time, weather ] = each.split( ',' );
			await page.evaluate( ids => ids.forEach( ( id, i ) => document.querySelectorAll( '#pause .sky-row' )[ i ].querySelector( `[data-pick="${ id }"]` ).click() ), [ time, weather ] );
			await page.waitForTimeout( 8000 );
			await shot( `${ time }-${ weather }` );

		}

		return;

	}

	await page.evaluate( () => document.querySelector( '.sights-open' ).click() );
	await page.waitForTimeout( Number( process.env.SETTLE ?? 12000 ) );
	await shot( 'look' );
	await page.evaluate( () => document.querySelector( '#sights .take' ).click() );
	await page.waitForFunction( () => window.drive.earthTour.sights.guide?.way?.length > 10, null, { timeout: 30000 } );
	// Set on the line, facing along it.
	await page.evaluate( () => {

		const { driver, earthTour } = window.drive, { way, at } = earthTour.sights.guide, a = way[ at.k + 2 ], b = way[ at.k + 8 ];
		Object.assign( driver, { east: a.east, north: a.north, y: ( a.h ?? driver.y ) + 0.5, heading: Math.atan2( b.east - a.east, b.north - a.north ) * 180 / Math.PI, speed: 1 } );

	} );
	await page.waitForTimeout( Number( process.env.SETTLE ?? 12000 ) );
	await shot( 'line' );
	console.log( JSON.stringify( await page.evaluate( () => { const { way, at, sight } = window.drive.earthTour.sights.guide, { driver } = window.drive; return { sight: sight.name, car: [ driver.east, driver.north, driver.y, driver.heading ].map( v => + v.toFixed( 2 ) ), line: way.slice( at.k, at.k + 14 ).map( s => s.h === null ? null : + s.h.toFixed( 1 ) ) }; } ) ) );
	await page.evaluate( () => { const { driver, earthTour } = window.drive, end = earthTour.sights.guide.way.at( - 1 ), { sight } = earthTour.sights.guide; sight.east = end.east; sight.north = end.north; Object.assign( driver, { east: end.east, north: end.north, speed: 2 } ); } );
	await page.locator( '#sight-card' ).waitFor( { state: 'visible', timeout: 30000 } );
	await page.waitForTimeout( 4000 );
	await shot( 'reached' );

}
