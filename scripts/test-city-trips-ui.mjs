// npm run test:city-trips-ui: City Drive's directions (src/drive-app/city/trips.js), in a real browser
// against World Drive's dev server, on a computer and a phone: the two ends typed and tapped, the way
// between them, the drive down it with its turns, getting there, and a start that's somewhere else.
//
// The map's road tiles are OpenFreeMap's own of downtown Vancouver, kept in scripts/fixtures/trips
// (© OpenStreetMap contributors); the search's answers are made up here, and the big map itself is the
// plain chart (its library's own tiles aren't asked for). The scene isn't drawn but where it says. Needs
// Playwright with Chromium. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5207;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const PARK = { name: 'Stanley Park Drive, Vancouver, British Columbia', lat: 49.29625, lon: - 123.13495 };
const FAR = { name: 'Whistler, British Columbia', lat: 50.1163, lon: - 122.9574 };

let vite, browser, desk, phone;
const errors = [];
const net = { up: true, google: false };
// A stand-in for Google's Maps script and its place search element (trip-google.js).
const GOOGLE = `
const make = tag => { customElements.define( tag, class extends HTMLElement { constructor( options ) { super(); Object.assign( this, { options } ); } } ); return customElements.get( tag ); };
const config = make( 'gmp-place-content-config' ), address = make( 'gmp-place-address' ), request = make( 'gmp-place-text-search-request' );
customElements.define( 'gmp-place-search', class extends HTMLElement {
	connectedCallback() {
		const ask = this.querySelector( 'gmp-place-text-search-request' ).options;
		window.asked = ask;
		this.places = [ { location: { lat: () => 49.29625, lng: () => - 123.13495 } } ];
		const button = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: 'A Google place' } );
		button.onclick = () => this.dispatchEvent( Object.assign( new Event( 'gmp-select' ), { place: this.places[ 0 ] } ) );
		this.append( button );
		setTimeout( () => this.dispatchEvent( new Event( 'gmp-load' ) ), 50 );
	}
} );
window.google = { maps: { importLibrary: async () => ( { PlaceSearchElement: customElements.get( 'gmp-place-search' ), PlaceTextSearchRequestElement: request, PlaceContentConfigElement: config, PlaceAddressElement: address } ) } };
window.cityPlacesReady();
`;

async function answer( route ) {

	const url = route.request().url(), headers = { 'Access-Control-Allow-Origin': '*' };
	if ( /^(data|blob):/.test( url ) ) return route.continue();
	if ( url.startsWith( `${ BASE }/api/search` ) ) {

		const q = new URL( url ).searchParams.get( 'q' ).toLowerCase();
		return route.fulfill( { json: { results: [ PARK, FAR ].filter( place => place.name.toLowerCase().includes( q ) ), provider: 'osm' } } );

	}

	if ( url === `${ BASE }/api/places-key` ) return route.fulfill( { json: { key: net.google ? 'test' : null } } );
	if ( url.startsWith( 'https://maps.googleapis.com/maps/api/js' ) ) return route.fulfill( { contentType: 'text/javascript', body: GOOGLE } );
	if ( url.startsWith( BASE ) ) return route.continue();
	if ( ! net.up || ! url.startsWith( 'https://tiles.openfreemap.org/planet' ) ) return route.abort();
	if ( url.endsWith( '/planet' ) ) return route.fulfill( { json: { tiles: [ 'https://tiles.openfreemap.org/planet/test/{z}/{x}/{y}.pbf' ] }, headers } );
	const file = join( ROOT, 'scripts', 'fixtures', 'trips', `${ url.match( /test\/(.+)\.pbf/ )[ 1 ].replaceAll( '/', '-' ) }.pbf.gz` );
	return existsSync( file ) ? route.fulfill( { body: gunzipSync( readFileSync( file ) ), contentType: 'application/x-protobuf', headers } ) : route.fulfill( { status: 404, headers, body: '' } );

}

async function open( options ) {

	const context = await browser.newContext( options ), page = await context.newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	page.on( 'console', m => ( m.type() === 'error' || /THREE\.|WebGL/.test( m.text() ) && m.type() === 'warning' ) && ! /ERR_FAILED|Failed to load resource|skinIndex|GPU stall due to ReadPixels/.test( m.text() ) && errors.push( m.text() ) );
	// (The context's, as a worker asks for the tiles.)
	await context.route( '**/*', answer );
	await page.goto( `${ BASE }/city/?trees=0&grass=0&wild=0&warmup=0&loan=0&worldmap=0` );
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
	// (One at a time: two cities building at once starve each other of the processor.)
	desk = await open( { viewport: { width: 1100, height: 700 } } );
	phone = await open( { ...devices[ 'iPhone 14' ], defaultBrowserType: undefined } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

const text = ( page, name ) => page.evaluate( at => { const box = document.querySelector( at ); return ! box || box.hidden || ! box.offsetWidth ? null : box.textContent.replace( /\s+/g, ' ' ).trim(); }, name );
const press = ( page, name ) => page.evaluate( at => document.querySelector( at ).click(), name );
const found = page => page.waitForFunction( () => window.cityDrive.trips.plan, null, { timeout: 30000 } );

test( 'typed: a place looked up, the way there and how long it is', async () => {

	await press( desk, '#side [data-do="route"]' );
	assert.equal( await desk.evaluate( () => document.getElementById( 'trip-from' ).placeholder ), 'Your location' );
	const before = await desk.evaluate( () => window.cityDrive.driver.speed );
	await desk.fill( '#trip-to', '' );
	await desk.type( '#trip-to', 'stanley park' );
	assert.ok( Math.abs( await desk.evaluate( () => window.cityDrive.driver.speed ) - before ) < 1, 'typing isn\'t driving' );
	await desk.press( '#trip-to', 'Enter' );
	await desk.waitForFunction( () => document.querySelector( '#trip .found button' ) );
	assert.match( await text( desk, '#trip .found' ), /Stanley Park Drive.*OpenStreetMap contributors/ );
	await press( desk, '#trip .found button' );
	await found( desk );
	assert.match( await text( desk, '#trip .sum' ), /^[23]\.\d km · about \d+ min at the speed limits$/ );
	assert.equal( await desk.evaluate( () => document.getElementById( 'trip-to' ).value ), 'Stanley Park Drive' );
	await shot( desk, 'desk-picked' );

} );

test( 'driven: a blue line on the road, the next turn by its street, and the sights and goals waiting', async () => {

	await press( desk, '#trip .begin' );
	await desk.waitForFunction( () => window.cityDrive.trips.trip?.way && document.getElementById( 'bigmap' ).hidden && window.cityDrive.scene.getObjectByName( 'trip-trail' ).visible, null, { timeout: 30000 } );
	const way = await desk.evaluate( () => { const { trip } = window.cityDrive.trips, { way, whole, left, turns } = trip; return { whole, left, many: turns.length, streets: turns.map( t => t.onto ), end: way.at( - 1 ) }; } );
	assert.ok( way.left > 1800 && way.left < 4200, JSON.stringify( way ) );
	assert.match( await text( desk, '#trip-way .all' ), /^[\d.]+ k?m · \d+ min · Stanley Park Drive$/ );
	assert.equal( await text( desk, '#goal' ), null );
	assert.equal( await text( desk, '#sight-way' ), null );
	await shot( desk, 'desk-driving' );
	// Followed to its end, put down a bit further along it each time: a turn said on the way, and there.
	const said = new Set();
	for ( let i = 0; i < 60; i ++ ) {

		const on = await desk.evaluate( async () => {

			const { trips, driveAt, driver } = window.cityDrive, { trip } = trips;
			if ( ! trip ) return null;
			const said = document.getElementById( 'trip-way' ).textContent;
			let { k, s } = trip.at, go = 120;
			const { way } = trip, long = i => Math.hypot( way[ i + 1 ].east - way[ i ].east, way[ i + 1 ].north - way[ i ].north );
			while ( k < way.length - 2 && go > long( k ) - s ) { go -= long( k ) - s; s = 0; k ++; }
			const a = way[ k ], b = way[ k + 1 ], t = Math.min( 1, ( s + go ) / ( long( k ) || 1 ) );
			await driveAt( a.east + ( b.east - a.east ) * t, a.north + ( b.north - a.north ) * t, Math.atan2( b.east - a.east, b.north - a.north ) * 180 / Math.PI );
			driver.setVelocity( 3, 0 );
			await new Promise( done => setTimeout( done, 500 ) );
			return said;

		} );
		if ( on === null ) break;
		said.add( on );

	}

	assert.equal( await desk.evaluate( () => window.cityDrive.trips.on ), false, [ ...said ].slice( - 4 ).join( ' / ' ) );
	assert.ok( [ ...said ].some( words => /(Turn|Bear) (left|right) onto [A-Z]/.test( words ) ), [ ...said ].join( ' / ' ) );
	assert.equal( await text( desk, '#trip-way' ), null );

} );

test( 'off the way: found again from where the car is; and stopped', async () => {

	const put = name => desk.evaluate( async name => { const { city, driveAt } = window.cityDrive, start = city.data.starts.find( s => s.name === name ); await driveAt( ...start.at, start.heading ); }, name );
	await put( 'Gastown' );
	await desk.evaluate( place => window.cityDrive.trips.start( place ), PARK );
	await desk.waitForFunction( () => window.cityDrive.trips.trip?.way && window.cityDrive.trips.trip.far, null, { timeout: 30000 } );
	await put( 'False Creek' );
	await desk.waitForFunction( () => { const { trip } = window.cityDrive.trips; return trip.way && trip.at.off < 20 && trip.on.off < 260 && trip.left > 1800; }, null, { timeout: 30000 } );
	await press( desk, '#trip-way button' );
	assert.equal( await desk.evaluate( () => window.cityDrive.trips.on || window.cityDrive.scene.getObjectByName( 'trip-trail' ).visible ), false );

} );

test( 'on a phone: both ends tapped on the map, all of it on the screen, and off to the start of it', async () => {

	await phone.evaluate( () => window.cityDrive.trips.stop() );
	await press( phone, '#map' );
	await press( phone, '#maproute' );
	const tap = ( x, y ) => phone.evaluate( ( [ x, y ] ) => { const box = document.getElementById( 'bigchart' ).getBoundingClientRect(); document.getElementById( 'bigchart' ).dispatchEvent( new MouseEvent( 'click', { bubbles: true, clientX: box.left + box.width * x, clientY: box.top + box.height * y } ) ); }, [ x, y ] );
	await tap( 0.62, 0.45 );
	await found( phone );
	await phone.evaluate( () => document.getElementById( 'trip-from' ).focus() );
	await tap( 0.5, 0.6 );
	await phone.waitForFunction( () => window.cityDrive.trips.ends.from && window.cityDrive.trips.plan );
	assert.equal( await text( phone, '#trip .begin' ), 'Go there and start' );
	const over = await phone.evaluate( () => [ ...document.querySelectorAll( '#trip, #trip input, #trip button:not( [hidden] ), #bigchart' ) ].filter( box => { const { left, right, top, bottom } = box.getBoundingClientRect(); return left < 0 || right > innerWidth + 1 || top < 0 || bottom > innerHeight + 1; } ).map( box => box.id || box.className ) );
	assert.deepEqual( over, [] );
	assert.ok( await phone.evaluate( () => { const { right } = document.querySelector( '#trip .swap' ).getBoundingClientRect(); return right <= document.getElementById( 'trip' ).getBoundingClientRect().right - 8; } ), 'the swap button is whole' );
	await shot( phone, 'phone-picked' );
	const start = await phone.evaluate( () => window.cityDrive.trips.ends.from );
	await press( phone, '#trip .begin' );
	await phone.waitForFunction( () => window.cityDrive.trips.trip?.way && window.cityDrive.driver.active, null, { timeout: 30000 } );
	const off = await phone.evaluate( ( { lat, lon } ) => { const { trips, driver } = window.cityDrive, { trip } = trips; return { far: trip.on.off, at: [ driver.east, driver.north ] }; }, start );
	assert.ok( off.far < 260, JSON.stringify( off ) );
	await phone.waitForFunction( () => ! document.getElementById( 'trip-way' ).hidden );
	await shot( phone, 'phone-driving' );
	const [ line, others ] = await phone.evaluate( () => { const box = at => { const { left, right, top, bottom } = document.querySelector( at ).getBoundingClientRect(); return { at, left, right, top, bottom }; }; return [ box( '#trip-way' ), [ '#map', '#hud .dhud-cluster', '#hud .dhud-touch .reset', '#hud .dhud-touch .camera', '#side [data-do="more"]' ].map( box ) ]; } );
	for ( const box of others ) assert.ok( line.right <= box.left + 1 || box.right <= line.left + 1 || line.bottom <= box.top + 1 || box.bottom <= line.top + 1, `${ JSON.stringify( line ) } over ${ JSON.stringify( box ) }` );
	assert.ok( line.left >= 0 && line.right <= 391 );

} );

test( 'from your location, said and one press away; too far to drive, a point to fly to or go straight to', async () => {

	await press( desk, '#side [data-do="route"]' );
	await desk.evaluate( far => { const { trips } = window.cityDrive; trips.show( true, far ); trips.pick( far ); }, FAR );
	await desk.fill( '#trip-from', '49.28, -123.12' );
	await desk.press( '#trip-from', 'Enter' );
	await desk.waitForFunction( () => window.cityDrive.trips.ends.from );
	await press( desk, '#trip .mine' );
	assert.deepEqual( await desk.evaluate( () => [ window.cityDrive.trips.ends.from, document.getElementById( 'trip-from' ).value ] ), [ null, '' ] );
	await found( desk );
	assert.match( await text( desk, '#trip .sum' ), /^\d+ km in a straight line\. Too far to drive: fly or sail to the blue beam\.$/ );
	assert.equal( await text( desk, '#trip .jump' ), 'Skip the trip and go there now' );
	assert.equal( await desk.evaluate( () => document.querySelector( '#trip .begin' ).disabled ), false );
	await shot( desk, 'desk-far' );
	await desk.evaluate( () => window.cityDrive.trips.show( false ) );

} );

test( 'on the water: a point, its beam and which way it is, no road; there once it\'s flown over', async () => {

	// (The middle of Burrard Inlet, north of Gastown, and a spot on the far side of it.)
	for ( const page of [ desk, phone ] ) {

		await page.evaluate( async () => { const { trips, driveAt, city } = window.cityDrive, start = city.data.starts.find( s => s.name === 'Gastown' ); trips.stop(); await driveAt( start.at[ 0 ], start.at[ 1 ] + 900, 0 ); } );
		await page.waitForFunction( () => window.cityDrive.trips.afloat, null, { timeout: 60000 } );
		await page.evaluate( () => { document.querySelector( '[data-do="route"]' ).click(); window.cityDrive.trips.pick( { lat: 49.3035, lon: - 123.095, name: null } ); } );
		await found( page );
		assert.match( await text( page, '#trip .sum' ), /in a straight line\. A blue beam marks it: sail or fly there\.$/ );
		assert.equal( await text( page, '#trip .jump' ), null );
		await shot( page, page === desk ? 'desk-point' : 'phone-point' );
		await press( page, '#trip .begin' );
		await page.waitForFunction( () => /Go to the blue beam/.test( document.getElementById( 'trip-way' ).textContent ) );
		await page.waitForFunction( () => window.cityDrive.scene.getObjectByName( 'trip-beam' ).visible );
		assert.deepEqual( await page.evaluate( () => { const { trips, scene } = window.cityDrive; return [ trips.trip.point, trips.trip.far, scene.getObjectByName( 'trip-trail' ).visible ]; } ), [ true, null, false ] );
		await shot( page, page === desk ? 'desk-sailing' : 'phone-sailing' );
		// Over it, as a plane.
		await page.evaluate( () => { const { driver, trips } = window.cityDrive, { spot } = trips.trip; driver.aircraft?.toggle?.(); Object.defineProperty( driver, 'flying', { configurable: true, value: true } ); Object.assign( driver, { east: spot.east + 80, north: spot.north, y: 120 } ); } );
		await page.waitForFunction( () => ! window.cityDrive.trips.on, null, { timeout: 10000 } );
		await page.evaluate( () => { delete window.cityDrive.driver.flying; } );

	}

} );

test( 'typed, with Google\'s search set up: Google\'s own list, and only where it is taken from it', async () => {

	await desk.reload();
	net.google = true;
	await desk.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
	await desk.evaluate( async () => { const { renderer, city, driveAt } = window.cityDrive, start = city.data.starts.find( s => s.name === 'Gastown' ); renderer.render = () => {}; await driveAt( ...start.at, start.heading ); } );
	await press( desk, '#side [data-do="route"]' );
	await desk.fill( '#trip-to', 'the park' );
	await desk.press( '#trip-to', 'Enter' );
	await desk.waitForFunction( () => document.querySelector( '#trip .found gmp-place-search button' ) );
	assert.equal( await desk.evaluate( () => window.asked.textQuery ), 'the park' );
	await press( desk, '#trip .found button' );
	await found( desk );
	assert.deepEqual( await desk.evaluate( () => { const { to } = window.cityDrive.trips.ends; return [ to.name, to.lat, to.lon ]; } ), [ 'the park', 49.29625, - 123.13495 ] );
	net.google = false;

} );

test( 'from somewhere far off: a new place, with where to in its address', async () => {

	await press( desk, '#side [data-do="route"]' );
	let to = null;
	await desk.context().route( `${ BASE }/city/?place=**`, route => { to = route.request().url(); return route.fulfill( { contentType: 'text/html', body: 'there' } ); } );
	await desk.evaluate( ( [ far, park ] ) => { const { trips } = window.cityDrive; trips.show( true, park ); trips.ends.from = far; }, [ { ...FAR, lat: 49.33, lon: - 123.2 }, PARK ] );
	// (No bridge in the tiles kept here: the way's made up, and it's what starting it does that's looked at.)
	net.up = false;
	await desk.fill( '#trip-from', '49.2300, -123.1100' );
	await desk.press( '#trip-from', 'Enter' );
	await desk.waitForFunction( () => /isn't answering|km/.test( document.querySelector( '#trip .sum' ).textContent ) );
	net.up = true;
	if ( await desk.evaluate( () => window.cityDrive.trips.plan.point ) ) { await desk.press( '#trip-from', 'Enter' ); await desk.evaluate( () => window.cityDrive.trips.pick( { lat: 49.26, lon: - 123.114, name: null } ) ); await desk.waitForFunction( () => window.cityDrive.trips.plan && ! window.cityDrive.trips.plan.point, null, { timeout: 30000 } ); }
	await press( desk, '#trip .begin' );
	for ( let i = 0; i < 50 && ! to; i ++ ) await new Promise( done => setTimeout( done, 100 ) );
	const query = new URL( to ).searchParams;
	assert.deepEqual( [ query.get( 'to' ), query.get( 'toname' ), query.get( 'go' ) ], [ '49.29625,-123.13495', PARK.name, '1' ] );

} );

test( 'past the edge of a city that ends there: the same streets built as a place, which carry on', async () => {

	await phone.evaluate( async () => { const { trips, city, driveAt } = window.cityDrive, start = city.data.starts.find( s => s.name === 'Gastown' ); trips.stop(); await driveAt( ...start.at, start.heading ); } );
	let to = null;
	await phone.context().route( `${ BASE }/city/?place=**`, route => { to = route.request().url(); return route.fulfill( { contentType: 'text/html', body: 'there' } ); } );
	await press( phone, '#map' );
	await press( phone, '#maproute' );
	await phone.evaluate( () => window.cityDrive.trips.pick( { lat: 49.23, lon: - 123.11, name: null } ) );
	await found( phone );
	assert.equal( await text( phone, '#trip .begin' ), 'Start' );
	await press( phone, '#trip .begin' );
	for ( let i = 0; i < 50 && ! to; i ++ ) await new Promise( done => setTimeout( done, 100 ) );
	const query = new URL( to ).searchParams, [ lat, lon ] = query.get( 'place' ).split( ',' ).map( Number );
	assert.ok( Math.abs( lat - 49.284 ) < 0.003 && Math.abs( lon + 123.109 ) < 0.004, query.get( 'place' ) );
	assert.equal( query.get( 'to' ), '49.23000,-123.11000' );

} );

test( 'nothing went wrong on the way', () => assert.deepEqual( errors, [] ) );
