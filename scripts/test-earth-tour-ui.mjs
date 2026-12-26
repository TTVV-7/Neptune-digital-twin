// npm run test:earth-tour-ui: the sights and goals on the real 3D Earth (src/drive-app/earth-tour.js)
// in a real browser on the Vite dev server, on the Earth's test pad laid at downtown Vancouver, with
// its real road tiles (scripts/fixtures/traffic-vancouver) and Wikipedia answered here. Checks: the
// offer, the look round (and that it leaves no menu), the line down the streets, a sight reached; the
// goals, one done and one skipped; none of it with the switch off, in a challenge's run, or off the Earth.
// TEST_SCREENSHOTS=<folder> saves pictures; TEST_VITE_PORT picks the port.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const PORT = Number( process.env.TEST_VITE_PORT ?? 5612 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const FIXTURES = new URL( './fixtures/traffic-vancouver/', import.meta.url );
const TILES = Object.fromEntries( readdirSync( FIXTURES ).map( f => [ f.replace( '.pbf', '' ), [ ...readFileSync( new URL( f, FIXTURES ) ) ] ] ) );
const SIGHTS = [
	[ 11, 'Canada Place', 49.28889, - 123.11111, 'building in Vancouver, British Columbia', 20 ],
	[ 12, 'Marine Building', 49.28722, - 123.11694, 'skyscraper in Vancouver, British Columbia', 15 ],
	[ 13, 'Christ Church Cathedral (Vancouver)', 49.28472, - 123.12028, 'church in Vancouver, British Columbia', 9 ],
	[ 14, 'Vancouver Art Gallery', 49.28289, - 123.12050, 'art museum in Vancouver, British Columbia', 25 ],
	[ 15, 'Harbour Centre', 49.28467, - 123.11194, 'skyscraper in Vancouver, British Columbia', 18 ],
];
const wiki = url => new URL( url ).searchParams.get( 'generator' ) === 'geosearch'
	? { query: { pages: SIGHTS.map( ( [ pageid, title, lat, lon, description, langlinkscount ] ) => ( { pageid, title, description, langlinkscount, coordinates: [ { lat, lon, globe: 'earth' } ] } ) ) } }
	: { query: { pages: SIGHTS.map( ( [ pageid, title ] ) => ( { pageid, extract: `${ title } is a landmark of downtown Vancouver, there since long ago.` } ) ) } };

let browser, vite;
before( async () => {

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	const { chromium } = createRequire( import.meta.url )( 'playwright' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

} );
after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function drivingPage( options = {} ) {

	const context = await browser.newContext( { viewport: { width: 1000, height: 600 }, ...options } );
	const page = await context.newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.addInitScript( tiles => {

		localStorage.setItem( 'world-drive.vehicle', 'pickup' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.walk-hint', '1' );
		window.worldDriveDaylightTest = { at: Date.UTC( 2026, 5, 18, 20, 0 ) };
		window.worldDriveSkyTest = { satellites: [], aurora: null };
		window.worldDriveTrafficTest = { tile: ( { x, y, z } ) => tiles[ `${ z }-${ x }-${ y }` ] ? new Uint8Array( tiles[ `${ z }-${ x }-${ y }` ] ) : null };

	}, TILES );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.request().url().startsWith( 'https://en.wikipedia.org/w/api.php' ) ? route.fulfill( { status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify( wiki( route.request().url() ) ) } ) : route.abort() );
	await page.route( /\/api\/(satellites|events|fires|launches|waves|planes|weather|ships|tides)/, route => route.fulfill( { status: 204 } ) );
	await page.goto( `${ BASE }/?at=49.2847,-123.1224&heading=128&name=Downtown%20Vancouver` );
	await page.waitForFunction( () => window.drive?.mode === 'globe' && window.drive.panel.pinned && ! window.drive.globe.flight, null, { timeout: 120000 } );
	await page.evaluate( () => document.querySelector( '.pin-card .go' ).click() );
	await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.earthTour?.sights.state === 'ready', null, { timeout: 120000 } );
	return page;

}

const shot = ( page, name ) => SHOTS ? page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) : null;
const visible = ( page, selector ) => page.locator( selector ).isVisible();
// The car put down at a spot, rolling.
const putAt = ( page, pick ) => page.evaluate( code => {

	const { driver, earthTour } = window.drive, spot = new Function( 'tour', `return ${ code }` )( earthTour );
	Object.assign( driver, { east: spot.east, north: spot.north, speed: 3 } );

}, pick );

describe( 'sights and goals on the 3D Earth', () => {

	let page;
	before( async () => { page = await drivingPage(); } );
	after( async () => { await page?.context().close(); } );

	test( 'the sights are offered, by name, where they stand', async () => {

		await page.locator( '#sight-way[data-kind="offer"]' ).waitFor( { state: 'visible', timeout: 30000 } );
		assert.equal( await page.locator( '#sight-way .what' ).textContent(), '5 sights to drive to' );
		const list = await page.evaluate( () => window.drive.earthTour.sights.list.map( s => [ s.name, Math.round( s.east ), Math.round( s.north ) ] ) );
		assert.equal( list.length, 5 );
		const [ , east, north ] = list.find( s => s[ 0 ] === 'Canada Place' );
		assert.ok( Math.abs( east - 820 ) < 12 && Math.abs( north - 466 ) < 12, `${ east }, ${ north }` );
		assert.ok( list.some( s => s[ 0 ] === 'Christ Church Cathedral' ) );
		assert.ok( await visible( page, '.sights-open' ) );
		await shot( page, 'offer' );

	} );

	test( 'the look round: no menu, a card with its fact, and back to the drive', async () => {

		await page.keyboard.press( 'KeyI' );
		await page.locator( '#sights .card' ).waitFor( { state: 'visible' } );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'paused' );
		assert.ok( ! await visible( page, '#pause' ) );
		assert.ok( ! await visible( page, '#drive-ui .topbar' ) );
		await page.waitForFunction( () => window.drive.camera.position.y > window.drive.driver.y + 35 && document.querySelectorAll( '#sights .tags button:not( [hidden] )' ).length );
		assert.match( await page.locator( '#sights .fact' ).textContent(), /landmark of downtown Vancouver/ );
		await shot( page, 'look' );
		const first = await page.locator( '#sights h2' ).textContent();
		await page.keyboard.press( 'ArrowRight' );
		assert.notEqual( await page.locator( '#sights h2' ).textContent(), first );
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		assert.ok( ! await visible( page, '#pause' ) && ! await visible( page, '#sights' ) );

	} );

	test( 'taken there: a line down the streets, and reached, its stamp', async () => {

		await page.keyboard.press( 'KeyI' );
		await page.locator( '#sights .take' ).click();
		await page.waitForFunction( () => window.drive.earthTour.sights.guide?.way?.length > 10, null, { timeout: 20000 } );
		await page.waitForFunction( () => { const { guide } = window.drive.earthTour.sights; return guide.way[ guide.at.k + 12 ]?.h !== null; } );
		const guide = await page.evaluate( () => { const { guide: g } = window.drive.earthTour.sights, end = g.way.at( - 1 ); return { name: g.sight.name, gap: Math.hypot( end.east - g.sight.east, end.north - g.sight.north ), h: g.way[ g.at.k + 5 ].h, y: window.drive.driver.y, trail: window.drive.scene.getObjectByName( 'sight-trail' ).visible, beam: window.drive.scene.getObjectByName( 'sight-beam' ).visible }; } );
		assert.ok( guide.gap < 150, JSON.stringify( guide ) );
		assert.ok( Math.abs( guide.h - guide.y ) < 3, JSON.stringify( guide ) );
		assert.ok( guide.trail && guide.beam );
		assert.equal( await page.locator( '#sight-way .what' ).textContent(), guide.name );
		await page.waitForTimeout( 1500 );
		await shot( page, 'guide' );
		await putAt( page, 'tour.sights.guide.sight' );
		await page.locator( '#sight-card' ).waitFor( { state: 'visible', timeout: 20000 } );
		assert.equal( await page.locator( '#sight-card b' ).textContent(), guide.name );
		assert.equal( await page.locator( '#sight-card .tally' ).textContent(), '1 of 5 here · 1 on Earth' );
		// (On a tour: straight on to the next.)
		assert.notEqual( await page.evaluate( () => window.drive.earthTour.sights.guide?.sight.name ), guide.name );
		await shot( page, 'reached' );
		assert.equal( await page.evaluate( () => Object.keys( JSON.parse( localStorage.getItem( 'world-drive.city-deeds' ) ).landmarks ).length ), 1 );

	} );

	test( 'the goals: somewhere to go, done when there, then another; skipped', async () => {

		await page.locator( '#sight-way button' ).click();
		await page.locator( '#goal' ).waitFor( { state: 'visible', timeout: 30000 } );
		const goal = await page.evaluate( () => { const { id, place, text } = window.drive.earthTour.goals.goal; return { id, place, text }; } );
		assert.equal( goal.id, 'reach' );
		assert.ok( goal.place.away >= 340, JSON.stringify( goal ) );
		assert.equal( await page.evaluate( () => window.drive.scene.getObjectByName( 'goal-beam' ).visible ), true );
		await shot( page, 'goal' );
		// Put down right there it's cleared, as no way to get there: 80 m off, then on.
		await page.evaluate( () => { const { goals } = window.drive.earthTour, { driver } = window.drive, { place } = goals.goal; place.east = driver.east + 40; place.north = driver.north; driver.east += 30; } );
		await page.waitForFunction( () => window.drive.earthTour.goals.total === 1 );
		await page.waitForFunction( () => window.drive.earthTour.goals.goal?.id === 'traffic', null, { timeout: 20000 } );
		assert.equal( await page.locator( '#goal .what' ).textContent(), 'Smash 3 cars in traffic' );
		await page.locator( '#goal .skip' ).click();
		assert.equal( await page.evaluate( () => window.drive.earthTour.goals.goal.id ), 'fast' );
		assert.deepEqual( await page.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.city-goals' ) ).done.reach ), 1 );

	} );

	test( 'nothing of it in a challenge\'s run', async () => {

		// (A run stood in for: the challenges' chunk loaded, back to the drive, then its run's phase as
		// a race's. Seen before and after it, so it's the run that hides them.)
		await page.evaluate( () => window.drive.openChallenges() );
		await page.waitForFunction( () => !! window.drive.challenges );
		await page.evaluate( () => document.querySelector( '#challenges' ).close() );
		if ( await page.evaluate( () => window.drive.mode ) === 'paused' ) await page.locator( '#pause .resume' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' && ! document.querySelector( '.sights-open' ).hidden && ! document.querySelector( '#goal' ).hidden );
		await page.evaluate( () => {

			window.realRun = Object.getOwnPropertyDescriptor( window.drive.challenges, 'run' );
			Object.defineProperty( window.drive.challenges, 'run', { configurable: true, get: () => ( { phase: 'racing', challenge: { kind: 'race' } } ) } );

		} );
		await page.waitForFunction( () => document.querySelector( '.sights-open' ).hidden && document.querySelector( '#goal' ).hidden );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'driving' );
		await page.evaluate( () => Object.defineProperty( window.drive.challenges, 'run', window.realRun ) );
		await page.waitForFunction( () => ! document.querySelector( '.sights-open' ).hidden && ! document.querySelector( '#goal' ).hidden );

	} );

	test( 'switched off, no goals; on another world, none of it', async () => {

		await page.keyboard.press( 'Escape' );
		await page.locator( '#pause .goals-toggle' ).click();
		await page.locator( '#pause .resume' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		await page.waitForTimeout( 500 );
		assert.ok( ! await visible( page, '#goal' ) );
		assert.ok( await visible( page, '.sights-open' ) );
		await page.evaluate( () => window.drive.toGlobe() );
		await page.waitForFunction( () => ! document.body.classList.contains( 'touring' ) );
		assert.ok( ! await visible( page, '.sights-open' ) );
		assert.deepEqual( page.errors, [] );

	} );

} );

for ( const [ name, viewport ] of Object.entries( { upright: { width: 390, height: 844 }, sideways: { width: 844, height: 390 } } ) ) test( `on a phone ${ name } nothing's over anything else`, async () => {

	const page = await drivingPage( { viewport, hasTouch: true, isMobile: true } );
	const clear = async ( what, others ) => {

		const box = await page.locator( what ).boundingBox();
		assert.ok( box && box.x >= 0 && box.x + box.width <= viewport.width, `${ what } on the screen: ${ JSON.stringify( box ) }` );
		for ( const other of others ) for ( const over of await page.locator( other ).all() ) {

			const b = await over.isVisible() ? await over.boundingBox() : null;
			if ( b ) assert.ok( b.x + b.width <= box.x + 1 || box.x + box.width <= b.x + 1 || b.y + b.height <= box.y + 1 || box.y + box.height <= b.y + 1, `${ what } ${ JSON.stringify( box ) } over ${ other } ${ JSON.stringify( b ) }` );

		}

	};
	const REST = [ '#drive-ui .get-out', '.rocket-launch', '#drive-ui .topbar button', '#hud button', '#hud .dhud-readout', '#drive-ui .feed-chips > span' ];
	await page.locator( '#sight-way[data-kind="offer"]' ).waitFor( { state: 'visible' } );
	await shot( page, `phone-${ name }-offer` );
	await clear( '#sight-way', [ ...REST, '.sights-open' ] );
	await clear( '.sights-open', REST );
	await page.locator( '.sights-open' ).tap();
	await page.locator( '#sights .card' ).waitFor( { state: 'visible' } );
	await page.waitForTimeout( 2500 );
	await shot( page, `phone-${ name }-look` );
	await clear( '#sights .card', [ '#sights .close', '#sights header' ] );
	await page.locator( '#sights .take' ).tap();
	await page.waitForFunction( () => window.drive.earthTour.sights.guide?.way );
	await putAt( page, 'tour.sights.guide.sight' );
	await page.locator( '#sight-card' ).waitFor( { state: 'visible', timeout: 20000 } );
	await shot( page, `phone-${ name }-reached` );
	await clear( '#sight-card', [ ...REST, '#hud .dhud-flash', '#hud .dhud-tricks', '#drive-ui .xp-pops' ] );
	// Its stamp's clear of the name.
	assert.ok( await page.evaluate( () => {

		const range = document.createRange(), stamp = document.querySelector( '#sight-card .stamp' ).getBoundingClientRect();
		range.selectNodeContents( document.querySelector( '#sight-card b' ) );
		return [ ...range.getClientRects() ].every( r => r.right <= stamp.left || r.top >= stamp.bottom );

	} ), 'the stamp over the name' );
	await page.locator( '#sight-way button' ).tap();
	await page.locator( '#goal' ).waitFor( { state: 'visible', timeout: 40000 } );
	await shot( page, `phone-${ name }-goal` );
	await clear( '#goal', REST );
	assert.deepEqual( page.errors, [] );
	await page.context().close();

} );
