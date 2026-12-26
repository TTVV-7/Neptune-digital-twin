// npm run test:earth-gold-ui: the gold streets on the real 3D Earth (earth-gold.js) in a real browser on the
// Vite dev server, on the Earth's test pad laid at downtown Vancouver with a real tile
// (scripts/fixtures/open-vancouver): gold under the wheels, the chip's percent, kept, on its way to the
// boards, its switch, and none in a challenge's run. PHONE=1, TEST_SCREENSHOTS=<folder>, TEST_VITE_PORT.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const PORT = Number( process.env.TEST_VITE_PORT ?? 5638 );
const SHOTS = process.env.TEST_SCREENSHOTS;
const TILE = [ ...readFileSync( new URL( './fixtures/open-vancouver/14-2588-5606.pbf', import.meta.url ) ) ];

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

		// An area of 4 km of streets, all round (area-rules.js has its own tests).
		const area = { id: 'a1', name: 'Downtown', label: 'Downtown, Vancouver', town: { id: 'vancouver', name: 'Vancouver' } }, whole = { lit: 0, total: 4000 };
		window.worldDriveAreasTest = {
			near: async () => {}, at: () => area, knows: () => true, get held() { return this.asked ? [ { area, whole } ] : []; },
			whole( of, lat = null ) { if ( lat !== null ) this.asked = true; return this.asked ? { area, whole } : null; },
			light( cells ) { whole.lit = Math.min( whole.total, whole.lit + cells.length * 14 ); },
		};

	}, TILE );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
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

describe( 'gold streets on the 3D Earth', () => {

	// Moved along the longest street near by, as if driven: from its start for `metres`.
	const along = ( metres, from = 0 ) => page.evaluate( async ( { metres, from } ) => {

		const { driver, earthTour: { gold } } = window.drive;
		let best = null, most = 0;
		for ( const { square: { dx, dy, roads } } of gold.made ) for ( const [ flat ] of roads ) for ( let k = 2; k < flat.length; k += 2 ) {

			const a = [ flat[ k - 2 ] / 10 + dx, flat[ k - 1 ] / 10 + dy ], b = [ flat[ k ] / 10 + dx, flat[ k + 1 ] / 10 + dy ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			// (On the pad's land: its sea's past 280 m south.)
			if ( long > most && Math.min( a[ 1 ], b[ 1 ] ) > - 200 && Math.hypot( ...a ) < 900 ) { most = long; best = [ a, b ]; }

		}

		const [ a, b ] = best, way = Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		for ( let d = from; d <= Math.min( from + metres, most ); d += 20 ) {

			Object.assign( driver, { east: a[ 0 ] + Math.sin( way ) * d, north: a[ 1 ] + Math.cos( way ) * d, heading: way * 180 / Math.PI, course: way * 180 / Math.PI, view: way * 180 / Math.PI, speed: 0, y: 0.1 } );
			await new Promise( requestAnimationFrame );
			await new Promise( requestAnimationFrame );

		}

		return Math.min( most, from + metres );

	}, { metres, from } );
	const state = () => page.evaluate( () => { const { gold } = window.drive.earthTour, chip = document.querySelector( '.gold-chip' ); return { lit: gold.lit.metres, shown: gold.mesh.visible, quads: ( gold.mesh.geometry.index?.count ?? 0 ) / 18, chip: chip.hidden ? '' : chip.textContent.trim(), fresh: chip.classList.contains( 'fresh' ) }; } );

	test( 'a street driven turns gold, under the wheels, and the chip counts it', async () => {

		await page.waitForFunction( () => window.drive.earthTour.gold.made.length, null, { timeout: 30000 } );
		assert.equal( ( await state() ).shown, false );
		const drove = await along( 300 );
		await page.waitForFunction( () => window.drive.earthTour.gold.mesh.geometry.index?.count >= 18 * 10, null, { timeout: 30000 } );
		const { lit, shown, chip, fresh } = await state();
		assert.ok( lit > drove * 0.6 && lit < drove * 2.5, `${ lit } m of ${ drove }` );
		assert.ok( shown && fresh && / new street$/.test( chip ), chip );
		// On the pad's ground.
		assert.ok( await page.evaluate( () => { const y = window.drive.earthTour.gold.mesh.geometry.attributes.position; return Array.from( { length: y.count }, ( _, i ) => y.getY( i ) ).every( v => Math.abs( v - 0.22 ) < 0.1 ); } ) );
		await shot( 'gold-street' );

	} );

	test( 'then how much of the area\'s driven', async () => {

		await page.waitForFunction( () => / of Downtown driven$/.test( document.querySelector( '.gold-chip' ).textContent ), null, { timeout: 40000 } );
		assert.match( ( await state() ).chip, /^[\d.]+% of Downtown driven$/ );
		await shot( 'gold-percent' );
		// Clear of the buttons down the left.
		assert.ok( await page.evaluate( () => { const chip = document.querySelector( '.gold-chip' ).getBoundingClientRect(); return [ ...document.querySelectorAll( '#drive-ui button' ) ].every( el => { const r = el.getBoundingClientRect(); return ! r.width || getComputedStyle( el ).visibility === 'hidden' || r.right <= chip.left || r.left >= chip.right || r.bottom <= chip.top || r.top >= chip.bottom; } ); } ), 'over a button' );

	} );

	test( 'a quarter of it: a word and points', async () => {

		// The word's shown for a moment only: every text put up from here on is kept.
		await page.evaluate( () => {

			window.drive.earthTour.gold.areas.held[ 0 ].whole.lit = 990;
			window.said = [];
			new MutationObserver( () => window.said.push( document.body.innerText ) ).observe( document.body, { childList: true, characterData: true, subtree: true } );

		} );
		await along( 200, 300 );
		await page.waitForFunction( () => window.said.some( text => /Downtown: 25% driven/i.test( text ) ), null, { timeout: 15000 } );
		await page.waitForFunction( () => window.said.some( text => /Gold streets/i.test( text ) ), null, { timeout: 15000 } );

	} );

	test( 'kept, in the same place City Drive keeps it, and on its way to the streets\' board', async () => {

		await page.waitForFunction( () => Object.keys( localStorage ).some( key => /^world-drive\.lit\.\d/.test( key ) ) && Object.keys( localStorage ).some( key => /^world-drive\.driven\.\d/.test( key ) ), null, { timeout: 20000 } );
		await page.evaluate( () => dispatchEvent( new Event( 'pagehide' ) ) );
		const post = await page.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.city-streets' ) ).posts[ 0 ] );
		assert.deepEqual( post.area, [ 'a1', 'Downtown, Vancouver' ] );
		assert.ok( post.metres > 100 );

	} );

	test( 'its switch puts it out, and on again; none marked in a challenge\'s run', async () => {

		const flip = () => page.evaluate( () => document.querySelector( '#pause .gold-toggle' ).click() );
		await flip();
		await page.waitForFunction( () => ! window.drive.earthTour.gold.mesh.visible && document.querySelector( '.gold-chip' ).hidden );
		assert.equal( await page.evaluate( () => localStorage.getItem( 'world-drive.gold-streets' ) ), 'off' );
		await flip();
		await along( 60 );
		await page.waitForFunction( () => window.drive.earthTour.gold.mesh.visible );
		await run( true );
		await page.waitForTimeout( 300 );
		const { lit } = await state();
		await along( 150, 520 );
		assert.equal( ( await state() ).lit, lit );
		await run( false );

	} );

	test( 'with the goals off, the chip is clear of the speed', async () => {

		// (Measured in one go: the page puts the class back at the next frame.)
		const [ chip, speed ] = await page.evaluate( () => { document.body.classList.remove( 'touring' ); return [ '.gold-chip', '#hud .dhud-cluster' ].map( name => { const r = document.querySelector( name ).getBoundingClientRect(); return [ r.left, r.top, r.right, r.bottom ].map( Math.round ); } ); } );
		assert.ok( chip[ 2 ] > chip[ 0 ] && ( chip[ 2 ] <= speed[ 0 ] || chip[ 0 ] >= speed[ 2 ] || chip[ 3 ] <= speed[ 1 ] || chip[ 1 ] >= speed[ 3 ] ), `chip ${ chip }, speed ${ speed }` );

	} );

	test( 'others near: the horn, Sights and the rest of the left side are clear of each other', { skip: ! process.env.PHONE }, async () => {

		const over = await page.evaluate( () => {

			const horn = document.querySelector( '#drive-ui .horn' ), was = horn.hidden, out = [];
			horn.hidden = false;
			for ( const touring of [ true, false ] ) {

				document.body.classList.toggle( 'touring', touring );
				const seen = [ '.horn', '.sights-open', '.rocket-launch', '.get-out', '.gold-chip', '#goal' ].map( name => [ name, document.querySelector( name ) ] ).filter( ( [ name, el ] ) => el && ( touring || name !== '#goal' ) ).map( ( [ name, el ] ) => [ name, el.getBoundingClientRect() ] ).filter( ( [ , r ] ) => r.width );
				if ( ! [ '.horn', '.sights-open' ].every( name => seen.some( one => one[ 0 ] === name ) ) ) out.push( 'not both shown' );
				seen.forEach( ( [ a, p ], i ) => seen.slice( i + 1 ).forEach( ( [ b, q ] ) => { if ( p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom ) out.push( `${ a } over ${ b }${ touring ? ', touring' : '' }` ); } ) );

			}

			horn.hidden = was;
			return out;

		} );
		assert.deepEqual( over, [] );

	} );

	test( 'no page errors', () => assert.deepEqual( page.errors, [] ) );

} );
