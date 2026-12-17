// Frame-time profile of World Drive: drives a spot for a while and reports the main thread's time per
// frame, which subsystem spends it, draw calls and triangles.
//
//   node scripts/perf-profile.mjs <out.json> <world> "<lat, lon>|<spot>" [seconds] [phone]
//
// Software GPU (SwiftShader) in the cloud: the frame interval there is mostly the software GPU's fill
// work and says little about a real one; the main-thread time per frame (JavaScript plus WebGL command
// encoding) and its split by subsystem are what's worth reading. Then, standing still, the interval
// with each costly part left out (VARIANTS=base,noAO,noGlow,noSunShadow,noSky,pr0.75...; VSEC each).
// The glow and the real sky are forced on here (worldDriveGlowTest). For real GPU numbers, time
// window.drive.screenFx.render with EXT_disjoint_timer_query_webgl2 in a real Chrome (docs/world-drive.md).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
const require = createRequire( import.meta.url );
const { chromium, devices } = require( 'playwright' );
const [ OUT = 'perf.json', WORLD = 'earth', SPOT = '37.7956, -122.3937', SECONDS = '20', PHONE = '' ] = process.argv.slice( 2 );
const PORT = 5000 + Math.floor( Math.random() * 900 ), BASE = `http://127.0.0.1:${ PORT }`;
const key = process.env.google_api ?? process.env.GOOGLE_API ?? '';
const vite = await startVite( PORT, WORLD === 'earth' ? { google_api: key, GOOGLE_API: key } : {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-vsync', '--disable-frame-rate-limit' ] } );
try {

	const context = await browser.newContext( PHONE ? { ...devices[ 'iPhone 13' ] } : { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( () => {

		localStorage.setItem( 'world-drive.vehicle', 'hypercar' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		window.worldDriveDaylightTest = { at: '2026-12-15T20:00:00Z' };
		if ( ! window.__noGlowForce ) window.worldDriveGlowTest = { force: true };
		// Every animation frame's callback timed (three's setAnimationLoop runs on it).
		const prof = window.__prof = { on: false, frames: [], parts: {}, starts: [], marks: [] };
		const raf = window.requestAnimationFrame.bind( window );
		window.requestAnimationFrame = cb => raf( t => {

			if ( ! prof.on ) return cb( t );
			const a = performance.now();
			prof.cur = {};
			const n = prof.marks.length;
			cb( t );
			// Only the world's frame (it ends with globe.capture), not the page's other callbacks.
			if ( prof.marks.length > n ) {

				prof.starts.push( a );
				prof.frames.push( { ms: performance.now() - a, parts: prof.cur } );

			}

		} );

	} );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1|tile\.googleapis\.com)/, r => r.abort() );
	await page.goto( BASE + '/?pro=1' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 90000 } );
	if ( WORLD !== 'earth' ) {

		await pickWorld( page, WORLD );
		await page.waitForFunction( world => window.drive.world === world, WORLD, { timeout: 120000 } );

	}
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	if ( /^-?[\d.]+, ?-?[\d.]+$/.test( SPOT ) ) {

		const search = page.locator( '#globe-ui .search input' );
		await search.fill( SPOT );
		await search.press( 'Enter' );

	} else await page.locator( '#globe-ui .spots button', { hasText: SPOT } ).first().click();
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 300000 } );
	// Let the ground load.
	await page.waitForTimeout( WORLD === 'earth' ? 25000 : 10000 );
	await page.evaluate( () => {

		const d = window.drive, prof = window.__prof;
		const wrap = ( obj, fn, name ) => {

			if ( ! obj || typeof obj[ fn ] !== 'function' || obj[ fn ].__wrapped ) return;
			const f = obj[ fn ];
			obj[ fn ] = function ( ...args ) {

				const a = performance.now();
				try {

					return f.apply( this, args );

				} finally {

					if ( prof.cur ) prof.cur[ name ] = ( prof.cur[ name ] ?? 0 ) + performance.now() - a;

				}

			};
			obj[ fn ].__wrapped = true;

		};
		for ( const k of Object.keys( d ) ) {

			let v;
			try {

				v = d[ k ];

			} catch {

				continue;

			}
			if ( v && typeof v === 'object' && typeof v.update === 'function' ) wrap( v, 'update', k + '.update' );

		}
		wrap( d.screenFx, 'render', 'screenFx.render' );
		wrap( d.sunShadow, 'draw', 'sunShadow.draw' );
		wrap( d.globe, 'capture', 'globe.capture' );
		const cap = d.globe.capture;
		d.globe.capture = function ( ...a ) {

			if ( prof.on ) prof.marks.push( performance.now() );
			return cap.apply( this, a );

		};
		wrap( d.tiles, 'update', 'tiles.update' );
		wrap( d.renderer, 'render', 'renderer.render(all)' );
		const info = d.renderer.info;
		info.autoReset = true;
		prof.info = () => ( { calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length } );

	} );
	// Drive forward through the measurement.
	await page.keyboard.down( 'ArrowUp' );
	await page.waitForTimeout( 1500 );
	await page.evaluate( () => {

		window.__prof.on = true;

	} );
	const infos = [];
	for ( let i = 0; i < Number( SECONDS ); i ++ ) {

		await page.waitForTimeout( 1000 );
		infos.push( await page.evaluate( () => window.__prof.info() ) );
		if ( i % 4 === 3 ) {

			await page.keyboard.up( 'ArrowUp' );
			await page.keyboard.down( 'ArrowUp' );

		}

	}
	const result = await page.evaluate( () => {

		const prof = window.__prof;
		prof.on = false;
		const f = prof.frames.slice( 5 );
		const ms = f.map( x => x.ms ).sort( ( a, b ) => a - b );
		const q = p => ms[ Math.floor( p * ( ms.length - 1 ) ) ];
		const parts = {};
		for ( const x of f ) for ( const [ k, v ] of Object.entries( x.parts ) ) parts[ k ] = ( parts[ k ] ?? 0 ) + v;
		for ( const k of Object.keys( parts ) ) parts[ k ] = + ( parts[ k ] / f.length ).toFixed( 3 );
		const s = prof.starts.slice( 5 );
		const gaps = s.slice( 1 ).map( ( t, i ) => t - s[ i ] ).sort( ( a, b ) => a - b );
		const d = window.drive;
		return {
			frames: f.length,
			mainMs: { mean: + ( ms.reduce( ( a, b ) => a + b, 0 ) / ms.length ).toFixed( 2 ), p50: + q( 0.5 ).toFixed( 2 ), p95: + q( 0.95 ).toFixed( 2 ), max: + q( 1 ).toFixed( 2 ) },
			intervalMs: { p50: + gaps[ Math.floor( gaps.length / 2 ) ].toFixed( 2 ), p95: + gaps[ Math.floor( gaps.length * 0.95 ) ].toFixed( 2 ) },
			fps: + ( ( s.length - 1 ) / ( ( s.at( -1 ) - s[ 0 ] ) / 1000 ) ).toFixed( 1 ),
			parts: Object.fromEntries( Object.entries( parts ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ) ),
			pixelRatio: d.renderer.getPixelRatio(),
			size: [ d.renderer.domElement.width, d.renderer.domElement.height ],
			glow: !! d.screenFx.glowing, ao: !! d.screenFx.glow?.ao?.enabled,
			mode: d.mode, speed: d.driver.speed,
		};

	} );
	result.info = infos.at( -1 );
	// Standing still: the frame interval with each costly part left out in turn (what the GPU spends on it).
	await page.keyboard.up( 'ArrowUp' );
	await page.waitForTimeout( 4000 );
	const VARIANTS = ( process.env.VARIANTS ?? 'base,noAO,noGlow,noSunShadow,noSky,base' ).split( ',' );
	result.variants = {};
	for ( const v of VARIANTS ) {

		await page.evaluate( v => {

			const d = window.drive, P = window.__prof;
			P.orig ??= { render: d.screenFx.render, draw: d.sunShadow.draw, sky: d.realSky.update, pr: d.renderer.getPixelRatio() };
			d.screenFx.render = P.orig.render;
			d.sunShadow.draw = P.orig.draw;
			d.realSky.update = P.orig.sky;
			if ( d.screenFx.glow?.ao ) d.screenFx.glow.ao.enabled = true;
			if ( d.renderer.getPixelRatio() !== P.orig.pr ) d.renderer.setPixelRatio( P.orig.pr );
			if ( v === 'noAO' && d.screenFx.glow?.ao ) d.screenFx.glow.ao.enabled = false;
			if ( v === 'noGlow' ) d.screenFx.render = ( s, c ) => d.renderer.render( s, c );
			if ( v === 'noSunShadow' ) d.sunShadow.draw = () => {};
			if ( v === 'noSky' ) d.realSky.update = function ( o ) { return P.orig.sky.call( this, { ...o, on: false } ); };
			if ( v.startsWith( 'pr' ) ) d.renderer.setPixelRatio( Number( v.slice( 2 ) ) );
			P.frames.length = 0; P.starts.length = 0; P.marks.length = 0;
			P.on = true;

		}, v );
		await page.waitForTimeout( Number( process.env.VSEC ?? 6 ) * 1000 );
		result.variants[ v ] = await page.evaluate( () => {

			const P = window.__prof;
			P.on = false;
			const s = P.starts.slice( 2 );
			const gaps = s.slice( 1 ).map( ( t, i ) => t - s[ i ] ).sort( ( a, b ) => a - b );
			const ms = P.frames.slice( 2 ).map( f => f.ms ).sort( ( a, b ) => a - b );
			return { n: gaps.length, intervalP50: + gaps[ Math.floor( gaps.length / 2 ) ]?.toFixed( 1 ), mainP50: + ms[ Math.floor( ms.length / 2 ) ]?.toFixed( 2 ) };

		} );
		console.log( v, JSON.stringify( result.variants[ v ] ) );

	}
	console.log( JSON.stringify( result, null, 1 ) );
	writeFileSync( OUT, JSON.stringify( result, null, 1 ) );

} finally {

	await browser.close();
	vite.stop();

}
