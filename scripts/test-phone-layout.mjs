// npm run test:phone-layout: the game's main screens on a phone and a tablet, held upright and on their
// side, with an iPhone's notch and home bar (the browser's own safe-area insets): the start's globe and
// its worlds (orrery.js), a search's answers, a pinned place, account and settings, the leaderboard,
// the pass, the Garage, driving, paused and on foot. On each: the controls it's for are on the screen,
// clear of the notch, none under or over another, the buttons 44 px or more, every box to type in 16 px
// or more (a phone zooms in on a smaller one and stays there), and the page never wider than the screen.
// In a scrolling panel or dialog a control may be further down, as long as scrolling brings it up.
//
// Every request that isn't to the local server is blocked. Needs Playwright with Chromium, as
// test-drive-ui.mjs does. TEST_VITE_PORT picks the port; TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5331;
const SHOTS = process.env.TEST_SCREENSHOTS;
const BASE = `http://127.0.0.1:${ PORT }`;
const TURNSTILE_STUB = 'window.turnstile = { render( el, o ) { setTimeout( () => o.callback( "x" ), 50 ); return "w1"; }, remove() {}, reset() {} };';

// The screens, and what the phone's own notch and bars take off each side (Safari's bars showing).
const SIZES = [
	{ name: 'iPhone SE', width: 375, height: 667 },
	{ name: 'iPhone 14', width: 390, height: 664, top: 47, bottom: 34 },
	{ name: 'iPhone 15 Pro Max', width: 430, height: 932, top: 59, bottom: 34 },
	{ name: 'iPhone SE on its side', width: 667, height: 375 },
	{ name: 'iPhone 14 on its side in Safari', width: 750, height: 342, left: 47, right: 47, bottom: 21 },
	{ name: 'iPhone 14 on its side', width: 844, height: 390, left: 47, right: 47, bottom: 21 },
	{ name: 'iPad', width: 820, height: 1180, top: 24, bottom: 20 },
];

let browser;
let vite;
let page;

const json = ( route, body, status = 200 ) => route.fulfill( { status, contentType: 'application/json', body: JSON.stringify( body ) } );

async function newPage( { path = '/', galaxy = false } = {} ) {

	await page?.context().close();
	const context = await browser.newContext( { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true } );
	page = await context.newPage();
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	page.cdp = await context.newCDPSession( page );
	await page.addInitScript( galaxy => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.moon-strikes', 'off' );
		window.WD_TOOL = 'all';
		window.worldDriveVisitTest = { visit: 'v1.t' };
		if ( galaxy ) window.worldDriveOrreryTest = { first: true };

	}, galaxy );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.request().url().includes( 'turnstile' ) ? route.fulfill( { contentType: 'text/javascript', body: TURNSTILE_STUB } ) : route.abort() );
	const pass = { enabled: true, link: 'https://buy.stripe.com/test_a', price: 'CA$19.99', day: { link: 'https://buy.stripe.com/test_c', price: 'CA$0.99' }, monthly: { link: 'https://buy.stripe.com/test_b', price: 'CA$1.99/month' } };
	const rows = Array.from( { length: 12 }, ( _, i ) => ( { rank: i + 1, name: 'Speed Demon', score: 128450 - i * 3111, place: 'Times Square', world: 'earth', vehicle: 'go-kart', level: 12, date: '2026-12-20' } ) );
	const found = [ 'Golden Gate Bridge, San Francisco, California', 'Golden Gate Park, San Francisco, California', 'Golden Gate, Florida, United States' ].map( ( name, i ) => ( { name, lat: 37.8199 - i / 20, lon: -122.4783, type: 'bridge' } ) );
	const answers = {
		config: { turnstileSiteKey: '1x00000000000000000000AA', mapsOn: true, passwords: true },
		me: { signedIn: false, supporter: false, purchase: pass },
		search: { provider: 'google', results: found },
		leaderboard: { period: 'today', place: null, world: null, total: 12, rows },
	};
	await page.route( `${ BASE }/api/**`, route => {

		const what = new URL( route.request().url() ).pathname.split( '/' )[ 2 ];
		if ( what === 'visit' ) return json( route, { free: true, globe: true, world: route.request().postDataJSON().world ?? 'earth', visit: 'v1.x' } );
		if ( what === 'stats' ) return route.fulfill( { status: 204 } );
		return answers[ what ] ? json( route, answers[ what ] ) : json( route, { error: 'none' }, 404 );

	} );
	await page.goto( BASE + path );

}

const globeUp = () => page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
const flown = () => page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
const press = selector => page.evaluate( selector => document.querySelector( selector ).click(), selector );
const closeDialogs = () => page.evaluate( () => document.querySelectorAll( 'dialog[open]' ).forEach( dialog => dialog.close() ) );

// What's wrong with the screen as it is, in words. `controls`: what it's for (selectors, each at least
// once on it); `free`: ones with nothing over them nor under them, of any size (the readouts).
function wrongs( { controls, free = [], insets } ) {

	const W = innerWidth;
	const H = innerHeight;
	const wrong = [];
	const seen = el => el.checkVisibility( { visibilityProperty: true, opacityProperty: true } ) && el.getBoundingClientRect().width > 0;
	const scroller = el => {

		for ( let p = el.parentElement; p; p = p.parentElement ) {

			const style = getComputedStyle( p );
			if ( /auto|scroll/.test( style.overflowX + style.overflowY ) && ( p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1 ) ) return p;
			if ( style.position === 'fixed' ) return null;

		}

		return null;

	};
	const fixed = [];
	const check = ( selector, target ) => {

		const all = [ ...document.querySelectorAll( selector ) ].filter( seen );
		if ( ! all.length ) return wrong.push( `${ selector } isn't there` );
		for ( const el of all ) {

			const name = all.length > 1 ? `${ selector } "${ ( el.getAttribute( 'aria-label' ) || el.textContent ).trim().slice( 0, 20 ) }"` : selector;
			const within = scroller( el );
			if ( within ) el.scrollIntoView( { block: 'center', inline: 'center' } );
			let box = el.getBoundingClientRect();
			if ( ! target ) {

				// (A line of words is as wide as its words: its block may run the panel's width.)
				const words = document.createRange();
				words.selectNodeContents( el );
				box = new DOMRect( box.x, box.y, Math.min( box.width, words.getBoundingClientRect().width ), box.height );

			}

			const size = `${ Math.round( box.left ) },${ Math.round( box.top ) } ${ Math.round( box.width ) } × ${ Math.round( box.height ) }`;
			if ( box.left < insets.left - 1 || box.right > W - insets.right + 1 || box.top < insets.top - 1 || box.bottom > H - insets.bottom + 1 ) wrong.push( `${ name } is off the screen or under the notch or the bar: ${ size }` );
			if ( target && ( box.width < 43.5 || box.height < 43.5 ) ) wrong.push( `${ name } is small to tap: ${ size }` );
			if ( target ) {

				const hit = document.elementFromPoint( ( box.left + box.right ) / 2, ( box.top + box.bottom ) / 2 );
				if ( ! hit || ! el.contains( hit ) && ! hit.contains( el ) ) wrong.push( `${ name } is under ${ hit?.id || hit?.className || hit?.tagName }` );

			}

			if ( ! within ) fixed.push( [ name, box, el ] );

		}

	};
	for ( const selector of controls ) check( selector, true );
	for ( const selector of free ) check( selector, false );
	for ( const [ i, [ a, p, one ] ] of fixed.entries() ) for ( const [ b, q, other ] of fixed.slice( i + 1 ) ) {

		if ( one.contains( other ) || other.contains( one ) ) continue;
		if ( p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1 ) wrong.push( `${ a } and ${ b } overlap` );

	}

	for ( const el of [ ...document.querySelectorAll( 'input:not( [type=checkbox], [type=radio], [type=range] ), select, textarea' ) ].filter( seen ) )
		if ( parseFloat( getComputedStyle( el ).fontSize ) < 16 ) wrong.push( `a phone zooms in on ${ el.name || el.className || el.tagName } (${ getComputedStyle( el ).fontSize })` );
	if ( document.documentElement.scrollWidth > W ) wrong.push( `the page is ${ document.documentElement.scrollWidth } px wide` );
	return wrong;

}

// The screen at each size (all of them at once in what fails, not only the first).
async function everySize( name, what, { sizes = SIZES, wait = 400 } = {} ) {

	const wrong = [];
	for ( const { name: phone, width, height, top = 0, bottom = 0, left = 0, right = 0 } of sizes ) {

		await page.setViewportSize( { width, height } );
		await page.cdp.send( 'Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom, left, right, topMax: top, bottomMax: bottom, leftMax: left, rightMax: right } } );
		await page.waitForTimeout( wait );
		const screen = typeof what === 'function' ? what( { width, height } ) : what;
		for ( const line of await page.evaluate( wrongs, { free: [], ...screen, insets: { top, bottom, left, right } } ) ) wrong.push( `${ phone } (${ width } × ${ height }): ${ line }` );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }-${ width }x${ height }.png` ), timeout: 60000 } );

	}

	assert.deepEqual( wrong, [], name );
	assert.deepEqual( page.errors, [] );

}

before( async () => {

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	browser = await require( 'playwright' ).chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

describe( 'World Drive\'s screens on a phone', () => {

	test( 'the start: the panel, the search and the corner\'s buttons; a search\'s answers; a pinned place', async () => {

		await newPage();
		await globeUp();
		await page.waitForTimeout( 1000 );
		const corner = [ '#globe-ui .me-open', '#globe-ui .board-open' ];
		await everySize( 'start', { controls: [ ...corner, '#globe-ui .worlds-open', '#globe-ui .surprise', '#globe-ui .quick-spots button', '#globe-ui .search input', '#globe-ui .search button', '#globe-ui .garage-open' ], free: [ '#globe-ui .logo' ] } );
		await page.setViewportSize( { width: 390, height: 664 } );
		await page.locator( '#globe-ui .search input' ).fill( 'golden gate' );
		await page.locator( '#globe-ui .search input' ).press( 'Enter' );
		await page.locator( '#globe-ui .results button' ).first().waitFor();
		// The first answers in sight at once, with nothing scrolled by hand.
		const first = await page.locator( '#globe-ui .results button' ).nth( 1 ).boundingBox();
		assert.ok( first.y + first.height <= 664, `the second answer ends at ${ first.y + first.height }` );
		await everySize( 'search', { controls: [ '#globe-ui .results button' ] } );
		await page.locator( '#globe-ui .results button' ).first().tap();
		await flown();
		await everySize( 'pinned', { controls: [ ...corner, '.pin-card .go', '.pin-card .city-here', '.pin-card .clear' ], free: [ '.pin-card .name' ] } );
		// The panel and the pin's card side by side or one over the other, never one on the other.
		for ( const { width, height } of SIZES ) {

			await page.setViewportSize( { width, height } );
			const [ card, panel ] = [ await page.locator( '.pin-card' ).boundingBox(), await page.locator( '#globe-ui .panel' ).boundingBox() ];
			assert.ok( card.y + card.height <= panel.y + 1 || card.x >= panel.x + panel.width - 1, `${ width } × ${ height }: ${ JSON.stringify( { card, panel } ) }` );

		}

	} );

	test( 'the dialogs from the start: their way out and their main button in reach', async () => {

		await newPage();
		await globeUp();
		for ( const [ name, opener, what ] of [
			[ 'me', '#globe-ui .me-open', { controls: [ '#me .close', '#me .progress-buttons button' ] } ],
			[ 'leaderboard', '#globe-ui .board-open', { controls: [ '#leaderboard .close', '#leaderboard .tabs button' ] } ],
			[ 'pass', '#globe-ui .pass-open', { controls: [ '#pass .close', '#pass .buy' ] } ],
			[ 'garage', '#globe-ui .garage-open', { controls: [ '#garage .close', '#garage .done', '#garage .factory' ], free: [ '#garage .stage', '#garage .options' ] } ],
			[ 'about', '#globe-ui .about-open', { controls: [ '#about form .primary' ] } ],
		] ) {

			await press( opener );
			await page.locator( `dialog#${ name }[open]` ).waitFor( { timeout: 30000 } );
			await page.waitForTimeout( 1000 );
			await everySize( name, what );
			await closeDialogs();
			await page.waitForTimeout( 300 );
			await closeDialogs();

		}

	} );

	test( 'the worlds, with one\'s sheet up: all thirteen (in a row that scrolls, upright) and Drive in reach', async () => {

		await newPage( { galaxy: true } );
		await page.locator( '#orrery[open] .orrery-worlds [role=radio]' ).first().waitFor( { timeout: 90000 } );
		await page.locator( '#orrery .orrery-worlds [role=radio][data-world="moon"]' ).focus();
		await page.keyboard.press( 'ArrowRight' );
		await page.locator( '#orrery .orrery-drive' ).waitFor();
		await everySize( 'worlds', { controls: [ '#orrery .orrery-close', '#orrery .orrery-worlds [role=radio]', '#orrery .orrery-drive' ] }, { wait: 800 } );

	} );

	test( 'driving, paused and on foot: every button clear of the notch and of the others', async () => {

		await newPage( { path: '/?spot=moon-tycho' } );
		await globeUp();
		await page.waitForFunction( () => window.drive.world === 'moon', null, { timeout: 90000 } );
		await page.locator( '.pin-card .go' ).waitFor( { timeout: 60000 } );
		await flown();
		await press( '.pin-card .go' );
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
		await page.waitForTimeout( 4000 );
		// (The horn too, as with others driving here.)
		await page.evaluate( () => document.querySelector( '#drive-ui .horn' ).hidden = false );
		const bar = [ '#drive-ui .topbar .to-globe', '#drive-ui .topbar .pause-open', '#drive-ui .topbar .me-open' ];
		await everySize( 'driving', { controls: [ ...bar, '.dhud-touch button', '#drive-ui .get-out', '#drive-ui .rocket-launch', '#drive-ui .horn', '.lens .lens-button' ], free: [ '.dhud-cluster' ] }, { wait: 900 } );
		await page.evaluate( () => document.querySelector( '#drive-ui .horn' ).hidden = true );
		await press( '#drive-ui .pause-open' );
		await page.locator( '#pause .resume' ).waitFor();
		await everySize( 'paused', { controls: [ '#pause .resume', '#pause .more button:not( [hidden] )', '#pause .ride-actions button' ] } );
		await press( '#pause .resume' );
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		await page.waitForFunction( () => window.drive.driver.grounded && Math.abs( window.drive.driver.speed ) < 1, null, { timeout: 30000 } );
		await press( '#drive-ui .get-out' );
		await page.waitForFunction( () => window.drive.mode === 'walking', null, { timeout: 30000 } );
		await everySize( 'on-foot', { controls: [ ...bar, '#drive-ui .walk-stick', '#drive-ui .walk-buttons button', '#drive-ui .walk-get-in', '.lens .lens-button' ], free: [ '#drive-ui .walk-fuel' ] }, { wait: 900 } );

	} );

} );
