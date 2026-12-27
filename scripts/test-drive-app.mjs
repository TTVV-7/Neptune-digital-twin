// npm run test:drive-app: World Drive in its own Android app (docs/android-app.md): the page knowing the
// app by the address it's opened at (in-app.js), and keeping it out of links; the app's visits counted
// as its own beside all the visits (stats.js); the Digital Asset Links file naming the app; and in a
// browser (Playwright, on Vite's server: TEST_VITE_PORT) nothing sold and no ads in the app, the pass
// still sold on the website, and the admin page setting the app beside the website.
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';
import { findApp } from '../src/drive-app/in-app.js';
import { createStats } from '../src/drive-app/stats.js';
import { checkCounts } from '../src/drive-app/stats-protocol.js';
import { countedHere } from '../src/drive-app/visit-counted.js';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5531;
const SHOTS = process.env.TEST_SCREENSHOTS;
const BASE = `http://127.0.0.1:${ PORT }`;
const tabOf = () => { const map = new Map(); return { getItem: k => map.get( k ) ?? null, setItem: ( k, v ) => map.set( k, v ), removeItem: k => map.delete( k ) }; };

describe( 'knowing the app', () => {

	const open = ( href, tab ) => {

		const seen = {};
		const app = findApp( { location: { href }, history: { state: null, replaceState: ( state, title, to ) => seen.to = to }, tab } );
		return { app, to: seen.to };

	};

	test( 'by its address, kept for the tab and taken out of the address', () => {

		const tab = tabOf();
		assert.deepEqual( open( 'https://worlddrive.app/city/?place=1,2&app=android&ref=x#a', tab ), { app: 'android', to: '/city/?place=1%2C2&ref=x#a' } );
		assert.deepEqual( open( 'https://worlddrive.app/', tab ), { app: 'android', to: undefined } );
		assert.equal( open( 'https://worlddrive.app/', tabOf() ).app, null );
		assert.equal( open( 'https://worlddrive.app/?app=other', tabOf() ).app, null );

	} );

	test( 'with storage blocked, still for the page it opened', () => {

		const blocked = { getItem() { throw new Error( 'blocked' ); }, setItem() { throw new Error( 'blocked' ); } };
		assert.equal( open( 'https://worlddrive.app/?app=android', blocked ).app, 'android' );
		assert.equal( open( 'https://worlddrive.app/', blocked ).app, null );

	} );

	test( 'the site vouches for the app the project builds', () => {

		const [ link ] = JSON.parse( readFileSync( 'drive/public/.well-known/assetlinks.json', 'utf8' ) );
		const id = /applicationId "([^"]+)"/.exec( readFileSync( 'android/app/build.gradle', 'utf8' ) )[ 1 ];
		assert.equal( link.target.package_name, id );
		for ( const print of link.target.sha256_cert_fingerprints ) assert.match( print, /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/ );

	} );

} );

describe( 'the app\'s counts', () => {

	const statsOf = options => {

		const globals = [ 'setInterval', 'document', 'addEventListener' ];
		const saved = Object.fromEntries( globals.map( name => [ name, Object.getOwnPropertyDescriptor( globalThis, name ) ] ) );
		Object.assign( globalThis, { setInterval: () => 0, document: { addEventListener() {} }, addEventListener() {} } );
		try {

			return createStats( { visit: 'v1.a', ...options } );

		} finally {

			for ( const name of globals ) if ( saved[ name ] ) Object.defineProperty( globalThis, name, saved[ name ] ); else delete globalThis[ name ];

		}

	};

	test( 'a visit in the app that drove in the game and in City Drive is one that drove, with all its time', () => {

		const tab = tabOf();
		const game = statsOf( { tab, app: 'android' } );
		game.once( 'device', 'phone' );
		game.once( 'funnel', 'globe' );
		game.once( 'funnel', 'driving' );
		game.drove( 'go-kart', 'moon', 61, false );
		game.openedCity();
		assert.deepEqual( Object.fromEntries( Object.entries( game.counts ).filter( ( [ name ] ) => name.startsWith( 'app' ) ) ), { 'app:android visit': 1, 'app:android driving': 1, 'app:android drove_1m': 1, 'app_play:android': 61 } );
		const city = statsOf( { tab, app: 'android', inCity: countedHere( () => 'v1.a', tab ) } );
		city.once( 'city', 'driving' );
		city.add( 'city', 'play', 30 );
		city.once( 'city', 'drove_10m' );
		city.add( 'city_problem', 'graphics_lost' );
		city.add( 'city_problem', 'ride_failed' );
		assert.deepEqual( Object.fromEntries( Object.entries( city.counts ).filter( ( [ name ] ) => name.startsWith( 'app' ) ) ), { 'app_play:android': 30, 'app:android drove_10m': 1, 'app:android crash': 1 } );
		// The Worker takes them all.
		assert.equal( checkCounts( game.counts ).length, Object.keys( game.counts ).length );

	} );

	test( 'the website\'s visits count nothing for the app', () => {

		const stats = statsOf( { tab: tabOf() } );
		stats.once( 'device', 'phone' );
		stats.once( 'funnel', 'driving' );
		stats.drove( 'go-kart', 'moon', 61, false );
		assert.ok( ! Object.keys( stats.counts ).some( name => name.startsWith( 'app' ) ) );

	} );

} );

describe( 'in a browser', () => {

	let browser, vite;
	before( async () => {

		vite = await startVite( PORT, {}, 'vite.drive.config.js' );
		browser = await require( 'playwright' ).chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

	} );
	after( async () => {

		await browser?.close();
		vite?.stop();

	} );

	const PURCHASE = { enabled: true, link: 'https://buy.stripe.com/test_madeUp', price: 'CA$19.99', monthly: { link: 'https://buy.stripe.com/test_madeUpMonth', price: 'CA$1.99/month' }, manage: 'https://billing.stripe.com/p/login/test' };
	const phone = async () => {

		const context = await browser.newContext( { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } );
		const page = await context.newPage();
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
		return page;

	};
	const passSheet = async ( path, me = { signedIn: false, supporter: false, purchase: PURCHASE } ) => {

		const page = await phone();
		const json = body => route => route.fulfill( { contentType: 'application/json', body: JSON.stringify( body ) } );
		await page.route( `${ BASE }/api/config`, json( { turnstileSiteKey: '1x00000000000000000000AA', mapsOn: false, googleClientId: 'test-client.apps.googleusercontent.com', passwords: true, adsense: { client: 'ca-pub-1234567890123456', slot: '' } } ) );
		await page.route( `${ BASE }/api/me`, json( me ) );
		await page.goto( BASE + path );
		await page.locator( '#notice button', { hasText: 'Drive the test pad' } ).click();
		await page.waitForFunction( () => window.drive?.supporter?.me, null, { timeout: 60000 } );
		await page.locator( '#globe-ui .pass-open' ).first().evaluate( b => b.click() );
		await page.locator( '#pass .buy-area' ).waitFor();
		return page;

	};
	// (boot.js notes on the page that it's asked for the splash's ad.)
	const adsAsked = page => page.evaluate( () => 'splashAd' in document.body.dataset );

	test( 'the app: no price, no Buy, no checkout and no ads, signing in still there', async () => {

		const page = await passSheet( '/?app=android' );
		const words = await page.locator( '#pass' ).textContent();
		assert.doesNotMatch( words, /CA\$|Stripe|By buying/ );
		assert.match( words, /isn't sold in the app/ );
		assert.match( words, /Sign in to use it here/ );
		assert.equal( await page.locator( '#pass .buy' ).count(), 0 );
		assert.equal( await page.evaluate( () => location.search ), '' );
		assert.ok( ! await adsAsked( page ) );
		if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'pass-in-app.png' ) } );
		// Still the app after its next page.
		await page.goto( BASE );
		assert.equal( await page.evaluate( () => sessionStorage.getItem( 'world-drive.app' ) ), 'android' );
		await page.context().close();

	} );

	test( 'the app, with a monthly pass: it can still be cancelled', async () => {

		const page = await passSheet( '/?app=android', { signedIn: true, name: 'Test', email: 'test@example.com', google: true, username: null, supporter: true, subscribed: true, purchase: PURCHASE } );
		assert.equal( await page.locator( '#pass .buy-area a', { hasText: 'Manage your subscription' } ).getAttribute( 'href' ), PURCHASE.manage );
		await page.context().close();

	} );

	test( 'the website: sold, with its prices, and its ads asked for', async () => {

		const page = await passSheet( '/' );
		assert.match( await page.locator( '#pass' ).textContent(), /CA\$19\.99/ );
		assert.ok( await page.locator( '#pass .buy-area .buy' ).count() >= 2 );
		assert.ok( await adsAsked( page ) );
		await page.context().close();

	} );

	test( 'the admin page sets the app beside the website', async () => {

		const day = new Date().toISOString().slice( 0, 10 );
		const rows = Object.entries( { 'visit:all': 100, 'device:phone': 100, 'seen:new': 60, 'funnel:driving': 40, 'city:driving': 30, 'city:both_driving': 10, 'play_world:moon': 3600, 'play:go-kart': 3600, 'city:play': 7200, 'crash:earth phone page_killed': 3,
			'app:android visit': 20, 'app:android new': 15, 'app:android driving': 16, 'app:android crash': 1, 'app_play:android': 3600 } ).map( ( [ name, n ] ) => [ day, ...name.split( /:(.*)/ ).slice( 0, 2 ), n ] );
		const page = await phone();
		await page.setViewportSize( { width: 1100, height: 900 } );
		await page.route( `${ BASE }/api/admin/**`, route => route.request().url().includes( '/stats' )
			? route.fulfill( { contentType: 'application/json', body: JSON.stringify( { from: day, to: day, rows, previous: { from: day, to: day, rows: [] }, totals: { players: 1, accounts: 1, kinds: { google: 1, password: 0, both: 0 }, supporters: 0, unclaimed: 0 }, sales: [], coins: { items: [], kinds: [], buys: 0, buyers: 0, coins: 0, taken: 0, before: { buys: 0, buyers: 0, coins: 0 }, ever: { buyers: 0, coins: 0, drives: 0, driveBuyers: 0 } }, boards: { players: 0, before: 0, ever: 0 }, kept: { stats: 800, scores: 90 } } ) } )
			: route.fulfill( { status: 404, contentType: 'application/json', body: '{}' } ) );
		await page.goto( `${ BASE }/admin.html` );
		const card = page.locator( '#app' );
		await card.waitFor();
		const said = await card.locator( 'tr' ).evaluateAll( all => Object.fromEntries( all.slice( 1 ).map( tr => [ tr.cells[ 0 ].textContent, [ tr.cells[ 1 ].textContent, tr.cells[ 2 ].textContent ] ] ) ) );
		assert.deepEqual( said.Visits, [ '20', '80' ] );
		assert.deepEqual( said[ 'Started driving' ], [ '16 (80%)', '44 (55%)' ] );
		assert.deepEqual( said[ 'Play per visit' ], [ '3.0 min', '1.5 min' ] );
		assert.deepEqual( said.Crashes, [ '1', '2' ] );
		if ( SHOTS ) await card.screenshot( { path: join( SHOTS, 'admin-app-card.png' ) } );
		await page.context().close();

	} );

} );
