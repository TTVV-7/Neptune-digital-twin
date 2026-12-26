// node scripts/shots-earth-stunts.mjs <folder>: the stunt ramps and the police on the 3D Earth
// (earth-stunts.js, city/chase.js) at the end of Stanley Park in Vancouver, with the open map's tile from
// scripts/fixtures/open-vancouver. REAL=1 hands the dev server the environment's Maps key (google_api) so
// Google's real tiles load (one session a run), else the test pad. AT=lat,lon: elsewhere in that tile.
// Says which neighbourhoods got a ramp, takes a picture before one, in the air off it, and of a chase.
// PHONE=1: a phone held upright. SURVEY=1: no pictures; goes round the neighbourhoods and says what each
// ends up with on the finer ground (TILE=<file>, TILE_AT=x,y: another z14 tile of the open map).

import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';

const folder = process.argv[ 2 ], PHONE = !! process.env.PHONE, PORT = Number( process.env.PORT ?? ( PHONE ? 5616 : 5615 ) ), AT = process.env.AT ?? '49.29400,-123.13500';
const TILE = [ ...readFileSync( process.env.TILE ?? new URL( './fixtures/open-vancouver/14-2588-5606.pbf', import.meta.url ) ) ], [ TX, TY ] = ( process.env.TILE_AT ?? '2588,5606' ).split( ',' ).map( Number );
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

	const FULL = PHONE ? { width: 390, height: 844 } : { width: 1280, height: 720 }, SMALL = PHONE ? { width: 240, height: 420 } : { width: 480, height: 270 };
	const page = await ( await browser.newContext( { viewport: SMALL, deviceScaleFactor: 2, ...PHONE ? { hasTouch: true, isMobile: true } : {} } ) ).newPage();
	const shot = name => page.screenshot( { path: join( folder, `${ PHONE ? 'phone-' : '' }${ name }.png` ), timeout: 90000 } );
	page.on( 'pageerror', err => console.error( 'page error:', err.message ) );
	await page.addInitScript( ( { tile, tx, ty } ) => {

		localStorage.setItem( 'world-drive.vehicle', 'pickup' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.walk-hint', '1' );
		localStorage.setItem( 'city-police', 'on' );
		window.worldDriveDaylightTest = { at: Date.UTC( 2026, 5, 18, 20, 0 ) };
		window.worldDriveSkyTest = { satellites: [], aurora: null };
		window.worldDriveTrafficTest = { tile: ( { x, y } ) => x === tx && y === ty ? new Uint8Array( tile ) : null };

	}, { tile: TILE, tx: TX, ty: TY } );
	await page.route( 'https://en.wikipedia.org/**', route => route.abort() );
	await page.route( /\/api\/(satellites|events|fires|launches|waves|planes|weather|ships|tides)/, route => route.fulfill( { status: 204 } ) );
	await page.goto( `http://127.0.0.1:${ PORT }/?at=${ AT }&heading=300&name=${ encodeURIComponent( process.env.NAME ?? 'Vancouver' ) }` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' && window.drive.panel.pinned && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => document.querySelector( '.pin-card .go' ).click() );
	await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.earthTour, null, { timeout: Number( process.env.DROP ?? 120000 ) } );
	await page.waitForTimeout( Number( process.env.SETTLE ?? 40000 ) );
	const report = () => page.evaluate( () => { const { driver, earthTour: { stunts } } = window.drive; return [ ...stunts.cells.values() ].map( c => `${ c.key } ${ c.state } ${ c.tries.length } tries ${ c.at ? Math.round( Math.hypot( c.at[ 0 ] - driver.east, c.at[ 1 ] - driver.north ) ) : '?' } m${ c.spot ? ` at ${ Math.round( c.spot.e ) },${ Math.round( c.spot.n ) } (${ c.spot.where }), tilt ${ ( c.spot.high - c.spot.low ).toFixed( 2 ) }` : '' }` ); } );
	console.log( ( await report() ).join( '\n' ) );
	if ( process.env.SURVEY ) {

		await page.setViewportSize( { width: 960, height: 540 } );
		const keys = await page.evaluate( () => [ ...window.drive.earthTour.stunts.cells.values() ].filter( c => c.at ).sort( ( a, b ) => Math.hypot( ...a.at ) - Math.hypot( ...b.at ) ).map( c => c.key ) );
		for ( const key of keys.slice( 0, Number( process.env.SURVEY ) ) ) {

			// 90 m off, looking at it, till it's settled on the ground that comes in.
			await page.evaluate( key => {

				const { driver, earthTour: { stunts }, ground } = window.drive, cell = stunts.cells.get( key ), [ e, n ] = cell.spot ? [ cell.spot.e, cell.spot.n ] : cell.at;
				Object.assign( driver, { east: e, north: n - 90, heading: 0, course: 0, view: 0, speed: 0 } );
				driver.y = ( ground.heightAt( - e, n - 90, 4000, 9000 ) ?? driver.y ) + 0.5;

			}, key );
			await page.waitForTimeout( Number( process.env.EACH ?? 14000 ) );
			console.log( ( await report() ).find( line => line.startsWith( key ) ) );

		}

		return;

	}

	// Up to the nearest ramp as a player comes to it: 110 m off till the finer ground's in (which may rule it
	// out, and put up another), then before it.
	const go = back => page.evaluate( back => {

		const { driver, earthTour: { stunts }, ground } = window.drive, away = s => Math.hypot( s.e - driver.east, s.n - driver.north );
		const spot = stunts.spots.toSorted( ( a, b ) => away( a ) - away( b ) )[ 0 ];
		if ( ! spot ) return null;
		window.before = ( back = 27 ) => { const h = spot.heading * 180 / Math.PI; Object.assign( driver, { east: spot.e - Math.sin( spot.heading ) * back, north: spot.n - Math.cos( spot.heading ) * back, heading: h, course: h, view: h, speed: 0 } ); driver.y = ground.heightAt( - driver.east, driver.north, 4000, 9000 ) + 0.2; };
		window.before( back );
		return `${ Math.round( spot.e ) },${ Math.round( spot.n ) }`;

	}, back );
	for ( let tries = 0, last = null; tries < 6; tries ++ ) {

		const at = await go( 110 );
		console.log( 'before', at );
		if ( at && at === last ) break;
		last = at;
		await page.waitForTimeout( 15000 );

	}

	await page.setViewportSize( FULL );
	await go( 27 );
	await page.waitForTimeout( 12000 );
	console.log( 'near:', ( await report() ).filter( line => line.includes( ' up ' ) ).join( ' | ' ) );
	await shot( 'ramp' );
	// (Driven on a small page, for the frames, and held still in the air for the picture.)
	await page.setViewportSize( SMALL );
	await page.evaluate( () => {

		window.before();
		const { driver } = window.drive, y = driver.y, update = driver.update;
		window.high = 0;
		driver.update = function ( ...args ) {

			if ( window.held ) return;
			const out = update.apply( this, args );
			window.high = Math.max( window.high, driver.y - y );
			if ( window.held === undefined && ! driver.grounded && driver.y - y > 3 ) window.held = true;
			return out;

		};
		driver.speed = 19;

	} );
	await page.keyboard.down( 'KeyW' );
	const up = await page.waitForFunction( () => window.held, null, { timeout: 40000, polling: 100 } ).catch( () => null );
	if ( up ) {

		await page.setViewportSize( FULL );
		await page.waitForTimeout( 4000 );
		await shot( 'air' );
		await page.setViewportSize( SMALL );

	}
	await page.evaluate( () => { window.held = false; } );
	await page.waitForFunction( () => window.drive.earthTour.stunts.found > 0, null, { timeout: 20000 } ).catch( () => {} );
	await page.keyboard.up( 'KeyW' );
	console.log( 'jumped', await page.evaluate( () => `${ window.high.toFixed( 1 ) } m up, ${ window.drive.earthTour.stunts.found } found` ) );
	// And the police: the way driven to here made up along the ground, then a few smashes.
	await page.evaluate( () => { window.drive.earthTour.smashed(); window.drive.earthTour.smashed(); } );
	await page.waitForFunction( () => ( window.drive.earthTour.smashed(), window.drive.earthTour.chase?.ready ), null, { timeout: 60000, polling: 500 } );
	await page.evaluate( () => {

		window.before();
		const { driver, earthTour, ground } = window.drive, a = driver.heading * Math.PI / 180, { trail } = earthTour.chase;
		trail.length = 0;
		for ( let d = 120; d > 0; d -= 3 ) { const e = driver.east - Math.sin( a ) * d, n = driver.north - Math.cos( a ) * d; trail.push( [ e, n, ground.heightAt( - e, n, 4000, 9000 ) ?? driver.y ] ); }
		for ( let i = 0; i < 6; i ++ ) earthTour.smashed( 'bus' );
		driver.speed = 6;

	} );
	await page.waitForFunction( () => window.drive.earthTour.chase.cars.some( c => Math.hypot( c.e - window.drive.driver.east, c.n - window.drive.driver.north ) < 14 ), null, { timeout: 60000 } ).catch( () => {} );
	// (Held there, and seen from the front, looking back at them.)
	await page.evaluate( () => { window.held = true; window.drive.driver.view += 160; } );
	await page.setViewportSize( FULL );
	await page.waitForTimeout( 3000 );
	await shot( 'police' );
	console.log( JSON.stringify( await page.evaluate( () => ( { state: window.drive.earthTour.chase.state, cars: window.drive.earthTour.chase.cars.map( c => ( { away: Math.round( Math.hypot( c.e - window.drive.driver.east, c.n - window.drive.driver.north ) ), over: + ( c.y - window.drive.ground.heightAt( - c.e, c.n, c.y + 2, 40 ) ).toFixed( 2 ) } ) ) } ) ) ) );

}
