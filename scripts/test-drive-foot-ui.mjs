// npm run test:drive-foot-ui: on foot (src/drive-app/on-foot.js, docs/world-drive.md "On foot"), in a
// real browser on the Vite dev server, the Earth's test pad: G steps out of the go-kart beside it,
// in its suit, the kart parked with its driver out of the seat; walking, running, a jump and the
// jetpack (its fuel used and refilled, 6 s free and 15 s with the pass); R back by the kart and G
// back in, driving on. Parkour on a course put down on the pad: a low wall vaulted, a 2 m block's
// ledge climbed, a wall run along a long wall and a slide. Esc pauses ("Keep walking") and resumes
// on foot; and on a phone, GET OUT, the stick (to its edge, running), RIDE and GET IN.
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ?? 5587 );
const BASE = `http://127.0.0.1:${ PORT }`;
const SHOTS = process.env.TEST_SCREENSHOTS;
const THREE = new URL( '../node_modules/three/build/three.module.js', import.meta.url ).pathname;

let browser;
let vite;

before( async () => {

	const { chromium } = require( 'playwright' );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

const shot = async ( page, name ) => SHOTS && page.screenshot( { path: join( SHOTS, `foot-${ name }.png` ) } );

// Driving the go-kart at the Golden Gate on the test pad, on a desktop or a phone, with the pass or not.
async function drive( { phone = false, pro = false, hint = false, coins = 0 } = {} ) {

	const context = await browser.newContext( phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( () => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );

	} );
	const page = await context.newPage();
	await page.addInitScript( hint => { window.WD_TOOL = 'all'; if ( hint ) window.worldDriveWalkHintTest = true; }, hint );
	page.errors = [];
	page.on( 'pageerror', err => page.errors.push( err.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	const query = [ pro && 'pro=1', coins && `coins=${ coins }` ].filter( Boolean ).join( '&' );
	await page.goto( query ? `${ BASE }/?${ query }` : BASE );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	if ( phone ) await page.evaluate( () => document.body.classList.add( 'touch' ) );
	await page.locator( '.spots button', { hasText: 'Golden Gate Bridge' } ).click();
	await page.waitForFunction( () => window.drive.panel.pinned?.name === 'Golden Gate Bridge' );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 120000 } );
	await page.waitForTimeout( 1000 );
	return page;

}

const foot = page => page.evaluate( () => {

	const f = window.drive.onFoot;
	return { mode: window.drive.mode, active: f.active, pos: f.position.toArray(), heading: f.heading, grounded: f.grounded, near: f.near, move: f.move, fuel: f.fuel, speed: Math.hypot( f.velocity.x, f.velocity.z ), up: f.velocity.y };

} );

// How far along its course (from where it got out, the way it faced) the walker is.
const along = page => page.evaluate( () => window.drive.onFoot.position.clone().sub( window.course.p ).dot( window.course.f ) );

describe( 'World Drive: on foot', () => {

	test( 'desktop: G out beside the kart, walk, run, jump, the jetpack, R back and G back in', async () => {

		const page = await drive( { hint: true } );
		await shot( page, '0-driving' );
		assert.ok( await page.locator( '#drive-ui .get-out' ).isVisible() );
		// Not under the keys card, which is open on a first visit (it covered the button there once).
		assert.ok( await page.evaluate( () => {

			const r = document.querySelector( '#drive-ui .get-out' ).getBoundingClientRect();
			return !! document.elementFromPoint( r.x + r.width / 2, r.y + r.height / 2 )?.closest( '.get-out' );

		} ), 'Get out is uncovered' );
		// The one-time hint, on the first drive.
		await page.waitForFunction( () => /press G/.test( document.getElementById( 'toast' ).textContent ), null, { timeout: 8000 } );
		assert.equal( await page.evaluate( () => localStorage.getItem( 'world-drive.walk-hint' ) ), '1' );
		const kart = await page.evaluate( () => window.drive.driver.entry.pivot.position.toArray() );
		await page.keyboard.press( 'KeyG' );
		await page.waitForFunction( () => window.drive.mode === 'walking' );
		let s = await foot( page );
		assert.ok( s.active && s.grounded && s.near, JSON.stringify( s ) );
		const off = Math.hypot( s.pos[ 0 ] - kart[ 0 ], s.pos[ 2 ] - kart[ 2 ] );
		assert.ok( off > 0.8 && off < 4, `beside the kart: ${ off } m` );
		assert.equal( s.fuel, 6, 'a free tank' );
		assert.equal( await page.locator( '#drive-ui .get-out' ).isVisible(), false );
		assert.ok( await page.locator( '.walk-get-in' ).isVisible() );
		// The kart parked, its driver out of the seat; the walker in the kart's blue suit.
		assert.equal( await page.evaluate( () => {

			let shown = 0;
			window.drive.driver.entry.pivot.traverse( o => ( o.userData.dress || o.userData.figure ) && o.visible && shown ++ );
			return shown;

		} ), 0 );
		await page.waitForTimeout( 1000 );
		await shot( page, '1-out' );
		// Walking, then running.
		await page.keyboard.down( 'KeyW' );
		await page.waitForTimeout( 1200 );
		assert.ok( Math.abs( ( await foot( page ) ).speed - 1.5 ) < 0.1 );
		await page.keyboard.down( 'ShiftLeft' );
		await page.waitForTimeout( 1200 );
		s = await foot( page );
		assert.ok( Math.abs( s.speed - 4.2 ) < 0.1, JSON.stringify( s ) );
		assert.equal( s.near, false );
		await shot( page, '2-running' );
		await page.keyboard.up( 'ShiftLeft' );
		await page.keyboard.up( 'KeyW' );
		// A jump, then the jetpack held: up past where a jump goes, burning fuel.
		await page.keyboard.down( 'Space' );
		await page.waitForTimeout( 2500 );
		s = await foot( page );
		assert.ok( ! s.grounded && s.pos[ 1 ] > 5 && s.fuel < 5.5, JSON.stringify( s ) );
		await shot( page, '3-jetpack' );
		await page.keyboard.up( 'Space' );
		await page.waitForFunction( () => window.drive.onFoot.grounded, null, { timeout: 20000 } );
		// Refilled on the ground.
		await page.waitForFunction( () => window.drive.onFoot.fuel === 6, null, { timeout: 10000 } );
		// R: back by the kart; G: in it, driving where it was parked.
		await page.keyboard.press( 'KeyR' );
		assert.ok( ( await foot( page ) ).near );
		await page.keyboard.press( 'KeyG' );
		await page.waitForFunction( () => window.drive.mode === 'driving' && window.drive.driver.active );
		assert.equal( ( await foot( page ) ).active, false );
		const back = await page.evaluate( () => window.drive.driver.entry.pivot.position.toArray() );
		assert.ok( Math.hypot( back[ 0 ] - kart[ 0 ], back[ 2 ] - kart[ 2 ] ) < 0.5, 'driving on from where it was parked' );
		assert.ok( await page.evaluate( () => {

			let hidden = 0;
			window.drive.driver.entry.pivot.traverse( o => ( o.userData.dress || o.userData.figure ) && ! o.visible && hidden ++ );
			return hidden === 0;

		} ), 'its driver back in the seat' );
		// Not getting out at speed.
		await page.keyboard.down( 'KeyW' );
		await page.waitForFunction( () => window.drive.driver.speed > 6, null, { timeout: 10000 } );
		await page.keyboard.press( 'KeyG' );
		await page.waitForTimeout( 200 );
		assert.equal( await page.evaluate( () => window.drive.mode ), 'driving' );
		await page.keyboard.up( 'KeyW' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'parkour: a low wall vaulted, a ledge climbed, a wall run and a slide; Esc pauses on foot', async () => {

		const page = await drive();
		await page.keyboard.press( 'KeyG' );
		await page.waitForFunction( () => window.drive.mode === 'walking' );
		await page.waitForTimeout( 500 );
		// The course, ahead the way it faces: a 1 m wall at 6 m, a 2 m block from 14 to 18 m, and a
		// 4 m wall 1.25 m to its side from 23 to 41 m.
		await page.evaluate( async three => {

			const { BoxGeometry, Mesh, MeshStandardMaterial, Vector3 } = await import( `/@fs${ three }` );
			const { onFoot, grounds } = window.drive;
			const pad = grounds()[ 0 ];
			const p = onFoot.position.clone();
			const h = onFoot.heading * Math.PI / 180;
			const f = new Vector3( - Math.sin( h ), 0, Math.cos( h ) );
			const r = new Vector3( f.z, 0, - f.x );
			const box = ( width, height, depth, ahead, side, color ) => {

				const m = new Mesh( new BoxGeometry( width, height, depth ), new MeshStandardMaterial( { color } ) );
				m.position.copy( p ).addScaledVector( f, ahead ).addScaledVector( r, side );
				m.position.y = p.y + height / 2;
				m.rotation.y = Math.atan2( f.x, f.z );
				pad.add( m );
				m.updateMatrixWorld( true );

			};

			box( 3, 1, 0.4, 6, 0, 0xaa5533 );
			box( 4, 2, 4, 16, 0, 0x5577aa );
			box( 0.5, 4, 18, 32, 1.25, 0x77aa55 );
			window.course = { p, f };

		}, THREE );
		await page.keyboard.down( 'KeyW' );
		await page.keyboard.down( 'ShiftLeft' );
		const seen = new Set();
		let jumped = 0;
		let slid = false;
		let top = 0;
		for ( const end = Date.now() + 60000; Date.now() < end; ) {

			const s = await foot( page );
			const a = await along( page );
			if ( s.move && ! seen.has( s.move ) ) {

				seen.add( s.move );
				await shot( page, `4-${ s.move }` );

			}

			if ( a > 14 && a < 18 ) top = Math.max( top, s.pos[ 1 ] - ( await page.evaluate( () => window.course.p.y ) ) );
			if ( jumped === 0 && a > 12.3 ) {

				jumped = 1;
				await page.keyboard.press( 'Space' );

			}

			if ( jumped === 1 && a > 24 && s.grounded ) {

				jumped = 2;
				await page.keyboard.press( 'Space' );

			}

			if ( ! slid && a > 45 && s.grounded ) {

				slid = true;
				await page.keyboard.press( 'ControlLeft' );

			}

			if ( a > 52 ) break;

		}

		await page.keyboard.up( 'ShiftLeft' );
		await page.keyboard.up( 'KeyW' );
		assert.deepEqual( [ ...seen ].sort(), [ 'ledge', 'slide', 'vault', 'wall' ] );
		assert.ok( Math.abs( top - 2 ) < 0.1, `stood on the block: ${ top }` );
		// Esc: paused on foot, and on again.
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => window.drive.mode === 'paused' );
		assert.equal( ( await page.locator( '#pause .resume' ).textContent() ).trim(), 'Keep walking' );
		await shot( page, '5-paused' );
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => window.drive.mode === 'walking' && window.drive.onFoot.active );
		// M: the globe, off your feet.
		await page.keyboard.press( 'KeyM' );
		await page.waitForFunction( () => window.drive.mode === 'globe' );
		assert.equal( ( await foot( page ) ).active, false );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'jetpack tricks: W held flies forward, F flips, S+F a backflip, E rolls', async () => {

		const page = await drive( { pro: true } );
		await page.keyboard.press( 'KeyG' );
		await page.waitForFunction( () => window.drive.mode === 'walking' );
		await page.waitForTimeout( 500 );
		// F on the ground: no flip.
		await page.keyboard.press( 'KeyF' );
		assert.equal( await page.evaluate( () => window.drive.onFoot.spin ), null );
		// Up on the jetpack, then W: tipped flat and flying forward, well past a run.
		await page.keyboard.down( 'Space' );
		await page.waitForTimeout( 900 );
		await page.keyboard.down( 'KeyW' );
		await page.waitForTimeout( 1800 );
		let s = await foot( page );
		const fly = await page.evaluate( () => window.drive.onFoot.flying );
		assert.ok( fly > 0.8 && s.speed > 10 && ! s.grounded, JSON.stringify( { fly, s } ) );
		await shot( page, '8-flying' );
		await page.keyboard.up( 'KeyW' );
		await page.waitForTimeout( 400 );
		// F: a front flip, said when it's round.
		await page.keyboard.press( 'KeyF' );
		assert.equal( await page.evaluate( () => window.drive.onFoot.spin ), 'flip' );
		await shot( page, '9-flip' );
		await page.waitForFunction( () => window.drive.onFoot.spin === null, null, { timeout: 5000 } );
		assert.equal( await page.locator( '.walk-trick' ).textContent(), 'Front flip!' );
		// S+F: a backflip; E: a barrel roll.
		await page.keyboard.down( 'KeyS' );
		await page.keyboard.press( 'KeyF' );
		await page.keyboard.up( 'KeyS' );
		assert.equal( await page.evaluate( () => window.drive.onFoot.spin ), 'back' );
		await page.waitForFunction( () => window.drive.onFoot.spin === null, null, { timeout: 5000 } );
		assert.equal( await page.locator( '.walk-trick' ).textContent(), 'Backflip!' );
		await page.keyboard.press( 'KeyE' );
		assert.equal( await page.evaluate( () => window.drive.onFoot.spin ), 'roll' );
		await page.waitForFunction( () => window.drive.onFoot.spin === null, null, { timeout: 5000 } );
		assert.equal( await page.locator( '.walk-trick' ).textContent(), 'Barrel roll!' );
		await page.keyboard.up( 'Space' );
		await page.waitForFunction( () => window.drive.onFoot.grounded, null, { timeout: 30000 } );
		s = await foot( page );
		assert.ok( s.active && s.mode === 'walking', JSON.stringify( s ) );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	// The Garage's You tab: colours free, the extras for coins (?coins= on a test host), and what you
	// wear is what you walk out in.
	test( 'Garage, You: try on and buy a top hat and a cape, then walk out in them', async () => {

		const page = await drive( { coins: 500 } );
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => window.drive.mode === 'paused' );
		await page.locator( '#pause .garage-open' ).click();
		await page.locator( '#garage .you-tab' ).click();
		await page.waitForFunction( () => document.getElementById( 'garage' ).dataset.mode === 'you' );
		const pick = ( part, id ) => page.locator( `#garage section[data-part="character-${ part }"] .choice[data-id="${ id }"]` ).click();
		// A colour: free, saved at once.
		await pick( 'suit', 'navy' );
		assert.equal( await page.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.character' ) ).suit ), 'navy' );
		// The top hat: tried on, bought for 100.
		await pick( 'head', 'tophat' );
		assert.match( await page.locator( '#garage .character-buy' ).innerText(), /100/ );
		await page.locator( '#garage .character-buy .coin-buy' ).click();
		await pick( 'extras', 'cape' );
		assert.match( await page.locator( '#garage .character-buy' ).innerText(), /200/ );
		await page.locator( '#garage .character-buy .coin-buy' ).click();
		await page.waitForTimeout( 1500 );
		await shot( page, '10-garage-you' );
		const saved = await page.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.character' ) ) );
		assert.ok( saved.head === 'tophat' && saved.cape === true, JSON.stringify( saved ) );
		await page.locator( '#garage .done' ).click();
		await page.locator( '#pause .resume' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		await page.keyboard.press( 'KeyG' );
		await page.waitForFunction( () => window.drive.mode === 'walking' );
		await page.waitForTimeout( 1000 );
		await shot( page, '11-walking-dressed' );
		const worn = await page.evaluate( () => {

			const names = [];
			window.drive.onFoot.figure.traverse( o => o.name.startsWith( 'outfit-' ) && names.push( o.name ) );
			return names.sort();

		} );
		assert.deepEqual( worn, [ 'outfit-cape', 'outfit-tophat' ] );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	// The Garage's You tab: a height (free), shown on the turntable and walked out at.
	test( 'Garage, You: pick a height, then walk out that tall', async () => {

		const page = await drive();
		await page.keyboard.press( 'Escape' );
		await page.waitForFunction( () => window.drive.mode === 'paused' );
		await page.locator( '#pause .garage-open' ).click();
		await page.locator( '#garage .you-tab' ).click();
		await page.waitForFunction( () => document.getElementById( 'garage' ).dataset.mode === 'you' );
		await page.locator( '#garage section[data-part="character-height"] .choice[data-id="2.00"]' ).click();
		assert.equal( await page.evaluate( () => JSON.parse( localStorage.getItem( 'world-drive.character' ) ).height ), '2.00' );
		await page.waitForTimeout( 1500 );
		assert.ok( Math.abs( await page.evaluate( () => window.drive.garage.preview.model.scale.y ) - 2 / 1.75 ) < 1e-3 );
		await shot( page, '12-garage-height' );
		await page.locator( '#garage .done' ).click();
		await page.locator( '#pause .resume' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		await page.keyboard.press( 'KeyG' );
		await page.waitForFunction( () => window.drive.mode === 'walking' );
		await page.waitForTimeout( 1000 );
		// The top of the figure (its helmet) about 2 m over its feet.
		const top = await page.evaluate( () => {

			const f = window.drive.onFoot;
			f.figure.updateMatrixWorld( true );
			let y = - Infinity;
			f.figure.traverse( o => { if ( o.isMesh && o.name.includes( 'helmet' ) && o.visible ) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4( o.matrixWorld ); y = Math.max( y, b.max.y ); } } );
			return y - f.position.y;

		} );
		assert.ok( top > 1.9 && top < 2.15, String( top ) );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	// Google's tiles sharpen as they load, and the sharper ground can be well above the coarse: the
	// walker under it (here, put 1.5 m under the pad) is back on it rather than falling for ever.
	test( 'under the ground (a tile sharpened higher): back up on it', async () => {

		const page = await drive();
		await page.keyboard.press( 'KeyG' );
		await page.waitForFunction( () => window.drive.mode === 'walking' );
		const y0 = ( await foot( page ) ).pos[ 1 ];
		await page.evaluate( () => { window.drive.onFoot.position.y -= 1.5; } );
		await page.keyboard.down( 'KeyW' );
		await page.waitForTimeout( 1500 );
		await page.keyboard.up( 'KeyW' );
		const s = await foot( page );
		assert.ok( s.grounded && Math.abs( s.pos[ 1 ] - y0 ) < 0.3, JSON.stringify( { y0, s } ) );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'with the Supporter Pass: a 15 s tank', async () => {

		const page = await drive( { pro: true } );
		await page.keyboard.press( 'KeyG' );
		await page.waitForFunction( () => window.drive.mode === 'walking' );
		assert.equal( ( await foot( page ) ).fuel, 15 );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

	test( 'phone: GET OUT, the stick runs at its edge, RIDE back, GET IN', async () => {

		const page = await drive( { phone: true } );
		await shot( page, '6-phone-driving' );
		assert.match( await page.locator( '#drive-ui .get-out' ).innerText(), /Get out/, 'labelled on a phone' );
		// No button over another, the rocket's included (shown on a world it can fly from; DRIFT once
		// covered it on a phone on its side), on its side and held upright.
		for ( const size of [ { width: 844, height: 390 }, { width: 390, height: 844 } ] ) {

			await page.setViewportSize( size );
			await page.waitForTimeout( 300 );
			const overlaps = await page.evaluate( () => {

				const rocket = document.querySelector( '#drive-ui .rocket-launch' );
				rocket.hidden = false;
				const boxes = [ ...document.querySelectorAll( '#drive-ui button, .dhud-touch button' ) ]
					.filter( b => b.checkVisibility() && ( getComputedStyle( b ).position === 'fixed' || b.closest( '.dhud-touch' ) ) )
					.map( b => ( { name: b.className || b.textContent, r: b.getBoundingClientRect() } ) )
					.filter( b => b.r.width && b.r.height );
				const hit = [];
				for ( let i = 0; i < boxes.length; i ++ ) for ( let j = i + 1; j < boxes.length; j ++ ) {

					const a = boxes[ i ].r, b = boxes[ j ].r;
					if ( a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom ) hit.push( `${ boxes[ i ].name } / ${ boxes[ j ].name }` );

				}
				return { hit, names: boxes.map( b => b.name ) };

			} );
			assert.ok( overlaps.names.some( n => /rocket-launch/.test( n ) ) && overlaps.names.some( n => /drift/.test( n ) ), JSON.stringify( overlaps.names ) );
			assert.deepEqual( overlaps.hit, [], `${ size.width }x${ size.height }` );

		}
		await page.setViewportSize( { width: 844, height: 390 } );
		await page.locator( '#drive-ui .get-out' ).tap();
		await page.waitForFunction( () => window.drive.mode === 'walking' );
		assert.ok( await page.locator( '.walk-stick' ).isVisible() );
		assert.equal( await page.locator( '.walk-keys' ).isVisible(), false );
		const box = await page.locator( '.walk-stick' ).boundingBox();
		await page.mouse.move( box.x + box.width / 2, box.y + box.height / 2 );
		await page.mouse.down();
		await page.mouse.move( box.x + box.width / 2, box.y - 10, { steps: 5 } );
		await page.waitForTimeout( 1500 );
		assert.ok( Math.abs( ( await foot( page ) ).speed - 4.2 ) < 0.1 );
		await shot( page, '7-phone-running' );
		await page.mouse.up();
		await page.locator( '.walk-back' ).tap();
		await page.locator( '.walk-get-in' ).tap();
		await page.waitForFunction( () => window.drive.mode === 'driving' );
		assert.deepEqual( page.errors, [] );
		await page.context().close();

	} );

} );
