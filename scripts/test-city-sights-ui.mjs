// npm run test:city-sights-ui: City Drive's sights (src/drive-app/city/sights.js), in a real browser
// against World Drive's dev server, on a computer and a phone, with Wikipedia's answers made up here:
// the sights offered, the look round, the line to one, the stamp on reaching it and the next one after,
// and a drive that's none the worse for no answer.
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
const PORT = Number( process.env.TEST_VITE_PORT ) || 5198;
const BASE = `http://localhost:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
// (On its own street, a straight one with room to drive.)
const START = 'Gastown';

// Real places in Vancouver, and two articles that aren't somewhere to go.
const PAGES = [
	[ 1, 'Canada Place', 'Building in Vancouver, British Columbia', 20, 49.2888, - 123.1111, 'Canada Place is a building on the Burrard Inlet waterfront of Vancouver. It is home to a convention centre, a hotel and the city\'s cruise ship terminal, under a roof of five white sails.' ],
	[ 2, 'Harbour Centre', 'Skyscraper in Vancouver, British Columbia', 12, 49.2847, - 123.1119, 'Harbour Centre is a skyscraper in downtown Vancouver, with a lookout at its top that opened in 1977.' ],
	[ 3, 'Science World (Vancouver)', 'Science museum in Vancouver, British Columbia', 14, 49.2734, - 123.1038, 'Science World is a science centre at the end of False Creek, in the dome built for Expo 86.' ],
	[ 4, 'BC Place', 'Stadium in Vancouver, British Columbia', 25, 49.2767, - 123.1119, 'BC Place is a stadium on the north side of False Creek. Its roof is held up by cables, and opens.' ],
	[ 5, 'Stanley Park', 'Urban park in Vancouver, Canada', 40, 49.3000, - 123.1400, 'Stanley Park is a 405-hectare public park on the tip of downtown Vancouver, with half a million trees.' ],
	[ 6, 'Vancouver Art Gallery', 'Art museum in Vancouver, British Columbia', 18, 49.2829, - 123.1205, '' ],
	[ 7, 'Vancouver Canucks', 'National Hockey League team', 60, 49.2778, - 123.1088, 'A team.' ],
	[ 8, '2011 Vancouver Stanley Cup riot', 'Riot in Canada', 15, 49.2800, - 123.1150, 'A riot.' ],
];
const wiki = { up: true, asked: 0 };
function answer( url ) {

	wiki.asked ++;
	const facts = new URL( url ).searchParams.get( 'pageids' )?.split( '|' ).map( Number );
	return { query: { pages: PAGES.filter( ( [ id ] ) => ! facts || facts.includes( id ) ).map( ( [ pageid, title, description, langlinkscount, lat, lon, extract ] ) => facts ? { pageid, title, extract } : { pageid, title, description, langlinkscount, coordinates: [ { lat, lon, primary: true, globe: 'earth' } ] } ) } };

}

let vite, browser, desk, phone;
const errors = [];

async function load( page ) {

	await page.goto( `${ BASE }/city/?trees=0&grass=0&wild=0&warmup=0&loan=0` );
	await page.waitForFunction( () => window.cityDrive && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
	await page.evaluate( () => {

		const { renderer } = window.cityDrive, render = renderer.render.bind( renderer );
		window.drawing = false;
		renderer.render = ( ...args ) => window.drawing && render( ...args );

	} );

}

async function open( options ) {

	const page = await ( await browser.newContext( options ) ).newPage();
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	// (The stall is the test's own screenshots being read back.)
	page.on( 'console', m => ( m.type() === 'error' || /THREE\.|WebGL/.test( m.text() ) && m.type() === 'warning' ) && ! /ERR_FAILED|Failed to load resource|skinIndex|GPU stall due to ReadPixels/.test( m.text() ) && errors.push( m.text() ) );
	await page.route( '**/*', route => route.request().url().startsWith( 'https://en.wikipedia.org/' ) ? ( wiki.up ? route.fulfill( { json: answer( route.request().url() ), headers: { 'Access-Control-Allow-Origin': '*' } } ) : route.abort() ) : /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await load( page );
	return page;

}

const go = page => page.evaluate( async name => {

	const { city, driveAt } = window.cityDrive, start = city.data.starts.find( s => s.name === name );
	await driveAt( ...start.at, start.heading );

}, START );
const tap = ( page, id ) => page.evaluate( name => document.querySelector( name ).click(), id );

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
	desk = await open( { viewport: { width: 960, height: 600 } } );
	phone = await open( { ...devices[ 'iPhone 14' ], defaultBrowserType: undefined } );

} );

after( async () => {

	await browser?.close();
	vite?.kill();

} );

const text = ( page, name ) => page.evaluate( at => { const box = document.querySelector( at ); return box.hidden || ! box.offsetWidth ? null : box.textContent.replace( /\s+/g, ' ' ).trim(); }, name );
const box = ( page, name ) => page.evaluate( at => { const { left, top, right, bottom } = document.querySelector( at ).getBoundingClientRect(); return { left, top, right, bottom }; }, name );
const apart = ( a, b ) => a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
const ready = page => page.waitForFunction( () => window.cityDrive.sights.state === 'ready' && window.cityDrive.sights.busy, null, { timeout: 60000 } );
// Put down on the street a little short of a sight, and driven the last of the way.
async function driveTo( page, name ) {

	await page.evaluate( async at => {

		const { sights, driveAt, driver } = window.cityDrive, sight = sights.list.find( s => s.name === at );
		if ( sights.guide?.sight !== sight ) sights.start( sight );
		// (Not right at its end, which may be up against a wall: a car held there isn't moving.)
		const { way } = sights.guide, end = way.at( - 1 );
		let k = way.length - 1;
		while ( k > 0 && Math.hypot( way[ k ].east - end.east, way[ k ].north - end.north ) < 15 ) k --;
		const from = way[ k ], to = way[ k + 1 ], length = Math.hypot( to.east - from.east, to.north - from.north ), back = Math.min( length, 12 ) / length;
		await driveAt( to.east + ( from.east - to.east ) * back, to.north + ( from.north - to.north ) * back, Math.atan2( to.east - from.east, to.north - from.north ) * 180 / Math.PI );
		driver.setVelocity( 3, 0 );

	}, name );
	await page.waitForFunction( at => { const { sights, driver } = window.cityDrive; if ( driver.active && Math.abs( driver.speed ) < 2 ) driver.speed = 3; return sights.stamps.has( sights.list.find( s => s.name === at ).id ); }, name, { timeout: 60000 } ).catch( async error => {

		// (Say where the car had got to.)
		const at = await page.evaluate( () => { const { sights, driver } = window.cityDrive; return { active: driver.active, speed: driver.speed, east: driver.east, north: driver.north, end: sights.guide?.way.at( - 1 ), left: sights.guide?.left, state: sights.state, on: sights.on, shown: document.visibilityState }; } );
		throw new Error( `${ error.message } ${ JSON.stringify( at ) }` );

	} );

}

test( 'the sights round you, offered as you set off: places to go only, best known first', async () => {

	await go( desk );
	await ready( desk );
	const names = await desk.evaluate( () => window.cityDrive.sights.list.map( s => s.name ) );
	assert.equal( names.length, 6 );
	assert.ok( names.includes( 'Science World' ) && ! names.includes( 'Vancouver Canucks' ) );
	await desk.waitForFunction( () => ! document.getElementById( 'sight-way' ).hidden );
	assert.match( await text( desk, '#sight-way' ), /^\d sights? to drive to ?Show me$/ );
	assert.equal( await text( desk, '#goal' ), null, 'the other goals wait' );
	await shot( desk, 'desk-offer' );

} );

test( 'the look round: each by name, a card with its fact, one to the next, and back to the drive', async () => {

	await desk.keyboard.press( 'KeyI' );
	await desk.waitForFunction( () => window.cityDrive.sights.on && ! window.cityDrive.driver.active );
	assert.equal( await text( desk, '#menu' ), null );
	const first = await text( desk, '#sights h2' );
	await desk.keyboard.press( 'ArrowRight' );
	assert.notEqual( await text( desk, '#sights h2' ), first );
	await desk.keyboard.press( 'ArrowLeft' );
	assert.equal( await text( desk, '#sights h2' ), first );
	await desk.waitForFunction( () => [ ...document.querySelectorAll( '#sights .tags button' ) ].some( b => ! b.hidden && b.classList.contains( 'on' ) ), null, { timeout: 30000 } );
	assert.ok( ( await text( desk, '#sights .fact' ) ).length > 10 );
	assert.match( await desk.evaluate( () => document.querySelector( '#sights .from a' ).href ), /^https:\/\/en\.wikipedia\.org\/\?curid=\d$/ );
	await shot( desk, 'desk-look' );
	await desk.keyboard.press( 'KeyI' );
	await desk.waitForFunction( () => ! window.cityDrive.sights.on && window.cityDrive.driver.active );

} );

test( 'taken there: a line down the streets, how far, and the other goals waiting', async () => {

	await desk.evaluate( () => { const { sights } = window.cityDrive; sights.open(); [ ...document.querySelectorAll( '#sights .tags button' ) ].find( b => b.textContent.startsWith( 'Science World' ) ).click(); } );
	assert.equal( await text( desk, '#sights h2' ), 'Science World' );
	await desk.keyboard.press( 'Enter' );
	await desk.waitForFunction( () => window.cityDrive.driver.active && window.cityDrive.sights.guide?.way );
	await desk.waitForFunction( () => window.cityDrive.scene.getObjectByName( 'sight-trail' ).visible && window.cityDrive.scene.getObjectByName( 'sight-beam' ).visible );
	const way = await desk.evaluate( () => { const { guide } = window.cityDrive.sights, { sight, at, gap } = guide; const { driver } = window.cityDrive; return { left: at.left + gap, gap, straight: Math.hypot( sight.east - driver.east, sight.north - driver.north ) }; } );
	assert.ok( way.gap < 160 && way.left >= way.straight * 0.95 && way.left < way.straight * 2, JSON.stringify( way ) );
	assert.match( await text( desk, '#sight-way' ), /^Science World ?[\d.]+ k?m ?Stop$/ );
	assert.equal( await text( desk, '#goal' ), null );
	// The line's on the road, not under it or over it.
	const off = await desk.evaluate( () => {

		const { scene, city } = window.cityDrive, { position } = scene.getObjectByName( 'sight-trail' ).geometry.attributes;
		let most = 0;
		for ( let i = 0; i < 40; i ++ ) most = Math.max( most, Math.abs( position.getY( i ) - city.heightAt( - position.getX( i ), position.getZ( i ) ) ) );
		return most;

	} );
	assert.ok( off < 0.5, `${ off } m off the ground` );
	await shot( desk, 'desk-way' );

} );

test( 'reached: a stamp, its fact, points, kept, and straight on to the next', async () => {

	const before = await desk.evaluate( () => window.cityDrive.driver.score );
	await driveTo( desk, 'Science World' );
	await desk.waitForFunction( () => ! document.getElementById( 'sight-card' ).hidden );
	assert.match( await text( desk, '#sight-card' ), /^Science World ?Seen.*Expo 86\. ?1 of 6 here/ );
	assert.ok( await desk.evaluate( () => window.cityDrive.driver.score ) >= before + 500 );
	assert.match( await desk.evaluate( () => localStorage.getItem( 'world-drive.sights' ) ), /^\[\[3,"Science World\|\d{4}-\d\d-\d\d"\]\]$/ );
	// On its way to the landmarks' board (deeds.js), as its place is there.
	assert.deepEqual( await desk.evaluate( () => Object.entries( JSON.parse( localStorage.getItem( 'world-drive.city-deeds' ) ).landmarks ).map( ( [ id, [ name, place ] ] ) => [ id, name, / \(City Drive\)$/.test( place ) ] ) ), [ [ '3', 'Science World', true ] ] );
	const next = await desk.evaluate( () => window.cityDrive.sights.guide?.sight.name );
	assert.ok( next && next !== 'Science World', next );
	assert.ok( apart( await box( desk, '#sight-card' ), await box( desk, '#sight-way' ) ) );
	await shot( desk, 'desk-stamp' );
	await tap( desk, '#sight-way button' );
	await desk.waitForFunction( () => ! window.cityDrive.sights.guide && ! window.cityDrive.scene.getObjectByName( 'sight-trail' ).visible );

} );

test( 'jumped to: put down on a street by it, with the stamp but no points for it', async () => {

	await desk.evaluate( () => { const { sights } = window.cityDrive; sights.open(); [ ...document.querySelectorAll( '#sights .tags button' ) ].find( b => b.textContent.startsWith( 'Canada Place' ) ).click(); document.querySelector( '#sights .jump' ).click(); } );
	await desk.waitForFunction( () => { const { driver, sights } = window.cityDrive, sight = sights.list.find( s => s.name === 'Canada Place' ); return driver.active && Math.hypot( driver.east - sight.east, driver.north - sight.north ) < 300; }, null, { timeout: 60000 } );
	assert.ok( ( await desk.evaluate( () => sessionStorage.getItem( 'world-drive.sights-jumped' ) ) ).includes( '1' ) );

} );

test( 'on a phone: no answer is a word and no more, then the button in the tray, all of it on the screen', async () => {

	wiki.up = false;
	await go( phone );
	await phone.waitForFunction( () => window.cityDrive.sights.state === 'failed', null, { timeout: 60000 } );
	assert.equal( await text( phone, '#sight-way' ), null );
	wiki.up = true;
	await tap( phone, '#side [data-do="more"]' );
	assert.ok( await text( phone, '#tray [data-do="sights"]' ) );
	await shot( phone, 'phone-tray' );
	await tap( phone, '#tray [data-do="sights"]' );
	await ready( phone );
	await tap( phone, '#side [data-do="more"]' );
	await shot( phone, 'phone-offer' );
	await tap( phone, '#tray [data-do="sights"]' );
	await phone.waitForFunction( () => window.cityDrive.sights.on );
	await phone.waitForFunction( () => document.querySelector( '#sights .tags button.on:not( [hidden] )' ), null, { timeout: 30000 } );
	await shot( phone, 'phone-look' );
	const { width, height } = phone.viewportSize();
	for ( const part of [ '.card', '.close', '.take', '.next', '.prev' ] ) {

		const at = await box( phone, `#sights ${ part }` );
		assert.ok( at.left >= 0 && at.right <= width && at.top >= 0 && at.bottom <= height, `${ part } ${ JSON.stringify( at ) }` );

	}

	await tap( phone, '#sights .take' );
	await phone.waitForFunction( () => window.cityDrive.sights.guide && ! document.getElementById( 'sight-way' ).hidden );
	await shot( phone, 'phone-way' );
	const name = await phone.evaluate( () => window.cityDrive.sights.guide.sight.name );
	await driveTo( phone, name );
	await phone.waitForFunction( () => ! document.getElementById( 'sight-card' ).hidden );
	await shot( phone, 'phone-stamp' );
	const card = await box( phone, '#sight-card' );
	for ( const other of [ '#sight-way', '#map', '#steer-stick' ] ) assert.ok( apart( card, await box( phone, other ) ), other );

} );

test( 'nothing went wrong on the way', () => assert.deepEqual( errors, [] ) );
