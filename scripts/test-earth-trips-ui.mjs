// npm run test:earth-trips-ui: directions (city/trips.js) and the traffic's cars (traffic-look.js) on the real 3D
// Earth in a real browser, on the Earth's test pad laid at downtown Vancouver with a real tile
// (scripts/fixtures/open-vancouver). PHONE=1, TEST_SCREENSHOTS=<folder>, TEST_VITE_PORT.

import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const PORT = Number( process.env.TEST_VITE_PORT ?? 5648 );
const SHOTS = process.env.TEST_SCREENSHOTS;
const TILE = [ ...readFileSync( new URL( './fixtures/open-vancouver/14-2588-5606.pbf', import.meta.url ) ) ];

// Up the hill from the car, on the pad's land.
const PLACE = { lat: 49.2882, lon: - 123.1262 };

let browser, vite, page;
before( async () => {

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	const { chromium } = createRequire( import.meta.url )( 'playwright' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const phone = process.env.PHONE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 800, height: 480 } };
	page = await ( await browser.newContext( phone ) ).newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.addInitScript( tile => {

		localStorage.setItem( 'world-drive.vehicle', 'pickup' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.walk-hint', '1' );
		window.worldDriveDaylightTest = { at: Date.UTC( 2026, 5, 18, 20, 0 ) };
		window.worldDriveSkyTest = { satellites: [], aurora: null };
		window.worldDriveTrafficTest = { tile: ( { x, y } ) => x === 2588 && y === 5606 ? new Uint8Array( tile ) : null };

	}, TILE );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1|tiles\.openfreemap)/, route => route.abort() );
	await page.context().route( 'https://tiles.openfreemap.org/**', route => {

		const headers = { 'Access-Control-Allow-Origin': '*' }, url = route.request().url();
		if ( url.endsWith( '/planet' ) ) return route.fulfill( { json: { tiles: [ 'https://tiles.openfreemap.org/t/{z}/{x}/{y}.pbf' ] }, headers } );
		// (The route finder's are zoom 12: a city's streets in a few tiles.)
		const [ , z, x, y ] = url.match( /(\d+)\/(\d+)\/(\d+)\.pbf/ ), file = new URL( `./fixtures/trips/${ z }-${ x }-${ y }.pbf.gz`, import.meta.url );
		return existsSync( file ) ? route.fulfill( { body: gunzipSync( readFileSync( file ) ), headers } ) : route.fulfill( { status: 404, headers } );

	} );
	await page.route( /\/api\/places-key/, route => route.fulfill( { status: 404 } ) );
	await page.route( /\/api\/search/, route => route.fulfill( { json: { results: [ { lat: PLACE.lat, lon: PLACE.lon, name: 'Test Place, Vancouver' } ] } } ) );
	await page.route( /\/api\/(satellites|events|fires|launches|waves|planes|weather|ships|tides)/, route => route.fulfill( { status: 204 } ) );
	await page.goto( `http://127.0.0.1:${ PORT }/?at=49.2847,-123.1224&heading=128&name=Downtown%20Vancouver` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' && window.drive.panel.pinned && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => document.querySelector( '.pin-card .go' ).click() );
	await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.earthTour, null, { timeout: 120000 } );

} );
after( async () => {

	await browser?.close();
	vite?.stop();

} );

const shot = name => SHOTS ? page.screenshot( { path: join( SHOTS, `${ process.env.PHONE ? 'phone-' : '' }${ name }.png` ) } ) : null;
// A challenge's run stood in for (its phase only), on or off.
async function run( on ) {

	if ( ! await page.evaluate( () => !! window.drive.challenges ) ) {

		await page.evaluate( () => window.drive.openChallenges() );
		await page.waitForFunction( () => !! window.drive.challenges );
		await page.evaluate( () => document.querySelector( '#challenges' ).close() );
		await page.waitForTimeout( 300 );
		if ( await page.evaluate( () => window.drive.mode ) === 'paused' ) await page.locator( '#pause .resume' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' );

	}

	await page.evaluate( yes => {

		window.realRun ??= Object.getOwnPropertyDescriptor( window.drive.challenges, 'run' );
		Object.defineProperty( window.drive.challenges, 'run', yes ? { configurable: true, get: () => ( { phase: 'racing', challenge: { kind: 'race' } } ) } : window.realRun );

	}, on );

}

const line = () => page.evaluate( () => { const el = document.querySelector( '#trip-way' ); return el.hidden ? null : { what: el.querySelector( '.what' ).textContent, all: el.querySelector( '.all' ).textContent }; } );
const clear = names => page.evaluate( names => {

	const seen = names.map( name => [ name, document.querySelector( name ) ] ).filter( ( [ , el ] ) => el ).map( ( [ name, el ] ) => [ name, el.getBoundingClientRect() ] ).filter( ( [ , r ] ) => r.width ), over = [];
	seen.forEach( ( [ a, p ], i ) => seen.slice( i + 1 ).forEach( ( [ b, q ] ) => { if ( p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom ) over.push( `${ a } over ${ b }` ); } ) );
	return over;

}, names );
const SIDE = [ '#drive-ui .get-out', '.rocket-launch', '#drive-ui .horn', '.sights-open', '.route-open', '#goal', '#trip-way', '#drive-ui .gold-chip', '#drive-ui .tide-chip', '#hud .dhud-cluster' ];

describe( 'directions and traffic on the 3D Earth', () => {

	test( 'the button is there, clear of the others, with others near or not', async () => {

		await page.waitForFunction( () => ! document.querySelector( '.route-open' ).hidden );
		assert.deepEqual( await clear( SIDE ), [] );
		assert.deepEqual( await page.evaluate( () => {

			const horn = document.querySelector( '#drive-ui .horn' ), was = horn.hidden;
			horn.hidden = false;
			const [ a, b, c ] = [ '#drive-ui .horn', '.sights-open', '.route-open' ].map( name => document.querySelector( name ).getBoundingClientRect() ), over = ( p, q ) => !! p.width && p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom;
			horn.hidden = was;
			return [ over( a, b ), over( a, c ), over( b, c ) ];

		} ), [ false, false, false ] );

	} );

	test( 'a place typed and picked: how far, how long, and by road', async () => {

		await page.evaluate( () => document.querySelector( '.route-open' ).click() );
		assert.equal( await page.evaluate( () => document.activeElement.id ), 'trip-to' );
		await page.fill( '#trip-to', 'test place' );
		await page.press( '#trip-to', 'Enter' );
		await page.waitForSelector( '#trip .found button', { timeout: 20000 } );
		await page.evaluate( () => document.querySelector( '#trip .found button' ).click() );
		await page.waitForFunction( () => ! document.querySelector( '#trip .begin' ).disabled, null, { timeout: 30000 } );
		assert.match( await page.evaluate( () => document.querySelector( '#trip .sum' ).textContent ), /at the speed limits/ );
		await shot( 'route-panel' );

	} );

	test( 'started: the panel away, a line on the ground ahead, and the next turn', async () => {

		await page.evaluate( () => document.querySelector( '#trip .begin' ).click() );
		assert.ok( await page.evaluate( () => document.querySelector( '#trip' ).hidden && window.drive.earthTour.trips.on ) );
		await page.waitForFunction( () => window.drive.earthTour.trips.trip?.near && window.drive.earthTour.trips.trip.near.way.filter( spot => spot.h !== null ).length > 12, null, { timeout: 40000 } );
		const { what, all } = await line();
		assert.ok( /Turn|Bear|Follow|Straight|Stay/.test( what ), what );
		assert.match( all, /Test Place/ );
		// On the pad's ground.
		assert.ok( await page.evaluate( () => window.drive.earthTour.trips.trip.near.way.filter( spot => spot.h !== null ).every( spot => Math.abs( spot.h ) < 0.3 ) ) );
		await page.waitForFunction( () => { let on = false; window.drive.earthTour.beam.parent.traverse( o => { on ||= o.name === 'trip-trail' && o.visible; } ); return on; } );
		assert.deepEqual( await clear( SIDE ), [] );
		await shot( 'route' );

	} );

	test( 'the goals wait meanwhile, and a sight set off for is instead of it', async () => {

		assert.equal( await page.evaluate( () => document.querySelector( '#goal' ).hidden ), true );

	} );

	test( 'driven to the end: there', async () => {

		await page.evaluate( () => {

			const { driver, earthTour: { trips } } = window.drive, end = trips.trip.far.at( - 1 );
			Object.assign( driver, { east: end.east, north: end.north, y: 0.1, speed: 0 } );

		} );
		await page.waitForFunction( () => ! window.drive.earthTour.trips.on, null, { timeout: 20000 } );
		assert.equal( await line(), null );

	} );

	test( 'stopped by its button; and none in a challenge\'s run', async () => {

		const go = () => page.evaluate( place => window.drive.earthTour.trips.start( { ...place, name: 'There' } ), { lat: 49.2847, lon: - 123.1224 } );
		await go();
		await page.waitForFunction( () => ! document.querySelector( '#trip-way' ).hidden );
		await page.evaluate( () => document.querySelector( '#trip-way button' ).click() );
		assert.equal( await line(), null );
		await go();
		await run( true );
		await page.waitForFunction( () => ! window.drive.earthTour.trips.on && document.querySelector( '.route-open' ).hidden );
		await run( false );

	} );

	test( 'the traffic is City Drive\'s cars, on the ground, wheels turning', async () => {

		await page.waitForFunction( () => window.drive.traffic?.look && Object.values( window.drive.traffic.look.meshes ).reduce( ( sum, mesh ) => sum + mesh.count, 0 ) > 3, null, { timeout: 60000 } );
		const cars = await page.evaluate( () => Object.entries( window.drive.traffic.look.meshes ).flatMap( ( [ name, mesh ] ) => Array.from( { length: mesh.count }, ( _, i ) => ( { name, y: mesh.instanceMatrix.array[ i * 16 + 13 ], roll: mesh.geometry.attributes.drive.getX( i ) } ) ) ) );
		assert.ok( cars.every( ( { y } ) => Math.abs( y ) < 0.3 ), JSON.stringify( cars ) );
		assert.ok( cars.some( ( { roll } ) => roll > 0 ) );
		// The boxes are gone.
		assert.ok( await page.evaluate( () => { const { group } = window.drive.traffic; return ! group.getObjectByName( 'traffic-car' ).visible; } ) );

	} );

	test( 'no page errors', () => assert.deepEqual( page.errors, [] ) );

} );
