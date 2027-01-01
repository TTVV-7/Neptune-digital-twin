// npm run test:drive-city-cards: the rebuilt cities' picture cards in the galaxy view (city-cards.js,
// orrery.js; docs/world-drive.md, "Rebuilt cities in the galaxy view"): a card only for a city whose
// looks and picture are both in the repository; in a real browser on the Vite dev server, the cards
// over the whole Solar System and on the Earth's sheet, a tap going straight to City Drive there,
// counted, with Back coming back to the galaxy view; and none on screens' other buttons, nor off the
// screen, on phones. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { CITY_CARDS, cityCards } from '../src/drive-app/city-cards.js';
import { cityUrl } from '../src/drive-app/places.js';
import { METRICS } from '../src/drive-app/stats-protocol.js';
import { startVite } from './worker-harness.mjs';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5671;
const SHOTS = process.env.TEST_SCREENSHOTS;
const BASE = `http://127.0.0.1:${ PORT }`;

test( 'the cards: only the cities said to be ready, each opening City Drive straight into driving, each its own count', () => {

	assert.deepEqual( cityCards(), [] );
	assert.deepEqual( cityCards( [ 'vancouver' ] ).map( card => card.id ), [ 'vancouver' ] );
	for ( const card of CITY_CARDS ) {

		assert.match( cityUrl( card.place ), /^\/city\/\?place=.+&name=.+&go=1$/ );
		assert.equal( METRICS.city_card.key( card.id ), card.id );

	}

	assert.equal( METRICS.city_card.key( 'atlantis' ), null );

} );

describe( 'in the browser', () => {

	let vite, plain, browser;
	before( async () => {

		if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
		[ vite, plain, browser ] = await Promise.all( [
			startVite( PORT, { TEST_CITY_CARDS: 'new-york,vancouver' }, 'vite.drive.config.js' ),
			startVite( PORT + 1, { TEST_VITE_CACHE: 'node_modules/.vite-city-cards' }, 'vite.drive.config.js' ),
			chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } ),
		] );

	} );
	after( async () => {

		await browser?.close();
		vite?.stop();
		plain?.stop();

	} );

	async function galaxy( viewport, { base = BASE, phone = false } = {} ) {

		const context = await browser.newContext( { viewport, hasTouch: phone, isMobile: phone } );
		await context.addInitScript( () => {

			Object.assign( window, { worldDriveOrreryTest: { onLoad: true }, worldDriveStatsTest: { visit: 'v1.city-cards' } } );
			// The counts, posted as the page goes (Playwright doesn't see those), kept for the next page.
			const { fetch } = window;
			window.fetch = ( url, options ) => {

				if ( url === '/api/stats' ) sessionStorage.setItem( 'posted', ( sessionStorage.getItem( 'posted' ) ?? '' ) + options.body );
				return fetch( url, options );

			};

		} );
		const page = await context.newPage();
		page.errors = [];
		page.on( 'pageerror', err => page.errors.push( err.message ) );
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
		await page.route( `${ base }/api/stats`, route => route.fulfill( { status: 204 } ) );
		// (City Drive itself is another page, tested by its own suites: only where the card goes matters.)
		await page.route( /\/city\/\?/, route => route.fulfill( { contentType: 'text/html', body: '<h1>City Drive</h1>' } ) );
		await page.goto( base );
		await page.locator( '#orrery[open] .orrery-worlds [role=radio]' ).first().waitFor( { timeout: 60000 } );
		return page;

	}

	const shot = ( page, name ) => SHOTS && page.waitForTimeout( 1500 ).then( () => page.screenshot( { path: join( SHOTS, `${ name }.png` ) } ) );
	const earthSheet = page => page.locator( '#orrery .orrery-worlds [data-world=earth]' ).evaluate( radio => radio.click() );

	test( 'a card taps straight through to City Drive and is counted; Back comes back to the galaxy view', async () => {

		const page = await galaxy( { width: 1280, height: 720 } );
		await shot( page, 'cards-desktop' );
		assert.deepEqual( await page.locator( '.orrery-side [data-city]' ).allTextContents(), [ 'New York', 'Vancouver' ] );
		await page.locator( '.orrery-side [data-city=new-york]' ).click();
		await page.waitForURL( /\/city\/\?place=40\.75765,-73\.98577&name=Times%20Square&go=1$/ );
		assert.match( await page.evaluate( () => sessionStorage.getItem( 'posted' ) ?? '' ), /city_card:new-york/ );
		await page.goBack();
		await page.locator( '#orrery[open] .orrery-side [data-city=vancouver]' ).waitFor( { timeout: 60000 } );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'the Earth\'s sheet has them too, by the keyboard; no other world\'s sheet does', async () => {

		const page = await galaxy( { width: 1280, height: 720 } );
		await earthSheet( page );
		await shot( page, 'cards-desktop-earth' );
		assert.equal( await page.locator( '.orrery-sheet [data-city]:visible' ).count(), 2 );
		await page.locator( '#orrery .orrery-worlds [data-world=mars]' ).evaluate( radio => radio.click() );
		assert.equal( await page.locator( '[data-city]:visible' ).count(), 0 );
		await earthSheet( page );
		await page.locator( '.orrery-sheet [data-city=vancouver]' ).press( 'Enter' );
		await page.waitForURL( /\/city\/\?place=49\./ );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	for ( const [ width, height ] of [ [ 360, 640 ], [ 390, 844 ], [ 667, 375 ], [ 640, 360 ] ] ) test( `${ width } × ${ height }: every card a full tap target, on the screen, over no world or game`, async () => {

		const page = await galaxy( { width, height }, { phone: true } );
		await shot( page, `cards-${ width }x${ height }` );
		const boxes = where => page.locator( where ).evaluateAll( all => all.map( one => {

			const { left, right, top, bottom } = one.getBoundingClientRect();
			return { id: one.dataset.city ?? one.dataset.game ?? one.dataset.world, left, right, top, bottom };

		} ) );
		// (The column scrolls where it can't show all at once, and the games' row sideways when upright: each card
		// is brought into view, then has to be all there, to the last one.)
		const cards = page.locator( '.orrery-side button' ), side = [];
		for ( let i = 0; i < await cards.count(); i ++ ) {

			await cards.nth( i ).scrollIntoViewIfNeeded();
			side.push( ( await boxes( '.orrery-side button' ) )[ i ] );

		}
		// (Upright, the worlds are one row scrolling sideways: only what's on the screen counts.)
		const worlds = ( await boxes( '.orrery-worlds [role=radio]' ) ).filter( box => box.left < width );
		assert.equal( side.length, 7 );
		// (Against each other, all at one scroll.)
		const still = await boxes( '.orrery-side button' );
		still.forEach( ( box, i ) => { for ( const other of still.slice( i + 1 ) ) assert.ok( box.right <= other.left || other.right <= box.left || box.bottom <= other.top || other.bottom <= box.top, `${ box.id } over ${ other.id }` ); } );
		side.forEach( ( box, i ) => {

			assert.ok( box.right - box.left >= 44 && box.bottom - box.top >= 44, `small: ${ JSON.stringify( box ) }` );
			assert.ok( box.left >= 0 && box.top >= 0 && box.right <= width && box.bottom <= height, `off the screen: ${ JSON.stringify( box ) }` );
			for ( const other of worlds ) assert.ok( box.right <= other.left || other.right <= box.left || box.bottom <= other.top || other.bottom <= box.top, `${ box.id } over ${ other.id }` );

		} );
		await earthSheet( page );
		await shot( page, `cards-${ width }x${ height }-earth` );
		assert.ok( ( await boxes( '.orrery-sheet [data-city]' ) ).every( box => box.bottom - box.top >= 44 ) );
		assert.equal( await page.evaluate( () => document.documentElement.scrollWidth <= innerWidth ), true );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'left to itself, the build shows exactly the cities whose looks and picture are both in', async () => {

		const page = await galaxy( { width: 1280, height: 720 }, { base: `http://127.0.0.1:${ PORT + 1 }` } );
		const ready = CITY_CARDS.filter( card => existsSync( new URL( `../src/drive-app/city/looks/${ card.id }.js`, import.meta.url ) ) && existsSync( new URL( `../drive/public${ card.picture }`, import.meta.url ) ) );
		assert.deepEqual( await page.locator( '.orrery-side [data-city]' ).evaluateAll( all => all.map( one => one.dataset.city ) ), ready.map( card => card.id ) );
		for ( const card of ready ) assert.ok( readFileSync( new URL( `../drive/public${ card.picture }`, import.meta.url ) ).length < 120000, `${ card.picture } is heavy` );
		await page.context().close();

	} );

} );
