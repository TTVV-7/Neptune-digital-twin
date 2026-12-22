// Pictures and numbers from past the edge of a built place's first square, in the squares loaded as you
// drive (outskirts.js), for before and after a change to them:
//   node scripts/shots-outer-city.mjs <out folder> [spot,spot...]
// It drives `PAST` m (default 350) past the edge (SIDE=east, north, west or south), waits for the
// square there to be built and dressed, and looks along its nearest good street and down on it.
// PHONE=1, PORT (default 5321), REPO=<another checkout>, HALF=480 (the first square, m each way; HALF=0
// for the size it'd really be), TIME=22 for the night, QUERY=extra=1, NUMBERS=1 for no pictures
// (how long each part took, what it holds, and that it's put away and set out again). Map tiles are kept as the other shots tool's.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const REPO = resolve( process.env.REPO ?? join( dirname( fileURLToPath( import.meta.url ) ), '..' ) );
const PORT = Number( process.env.PORT ) || 5321, PHONE = process.env.PHONE === '1', HALF = Number( process.env.HALF ?? 480 ), PAST = Number( process.env.PAST ) || 350;
const [ ux, uy ] = { east: [ 1, 0 ], north: [ 0, 1 ], west: [ - 1, 0 ], south: [ 0, - 1 ] }[ process.env.SIDE ?? 'east' ];
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
const SPOTS = {
	houses: 'place=41.78550,-88.14700&name=Naperville', suburb: 'place=39.96120,-82.99880&name=Columbus', paris: 'place=48.87380,2.29500&name=Paris',
	london: 'place=51.51300,-0.20100&name=Notting%20Hill', vancouver: 'place=49.28270,-123.12070&name=Vancouver', newyork: 'place=40.71278,-74.00597&name=New%20York', palms: 'place=34.07300,-118.40500&name=Beverly%20Hills',
};
const [ , , out, list = 'houses' ] = process.argv;
if ( ! out ) throw new Error( 'Where to? node scripts/shots-outer-city.mjs <out folder> [spots]' );
mkdirSync( out, { recursive: true } );
mkdirSync( CACHE, { recursive: true } );
const vite = spawn( process.execPath, [ join( REPO, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: REPO, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( REPO, 'node_modules', `.vite-outer-${ PORT }` ) } } );
await new Promise( ( done, fail ) => { vite.stdout.on( 'data', d => String( d ).includes( String( PORT ) ) && done() ); vite.on( 'exit', () => fail( new Error( 'no dev server' ) ) ); } );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc' ] } );

try {

	for ( const name of list.split( ',' ) ) {

		const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true } : { viewport: { width: 960, height: 540 } } );
		const page = await context.newPage();
		page.on( 'pageerror', e => console.log( name, 'PAGE ERROR', String( e.stack ?? e ).slice( 0, 600 ) ) );
		page.on( 'console', m => { if ( /City Drive: (no|next|dressed)|shader|Shader/.test( m.text() ) ) console.log( name, m.text().slice( 0, 700 ) ); } );
		await page.route( u => ! u.href.startsWith( `http://localhost:${ PORT }` ), async route => {

			const url = route.request().url();
			if ( ! /overturemaps-extras|elevation-tiles-prod/.test( url ) ) return route.abort();
			const file = join( CACHE, createHash( 'sha1' ).update( `${ url } ${ route.request().headers().range ?? '' }` ).digest( 'hex' ) );
			if ( ! existsSync( file + '.json' ) ) for ( let tries = 0; ; tries ++ ) try {

				const res = await route.fetch( { timeout: 60000 } );
				if ( res.status() >= 500 ) throw new Error( `status ${ res.status() }` );
				writeFileSync( file, await res.body() );
				writeFileSync( file + '.json', JSON.stringify( { status: res.status(), headers: res.headers() } ) );
				break;

			} catch { if ( tries >= 3 ) return route.abort(); }
			const { status, headers } = JSON.parse( readFileSync( file + '.json' ) );
			delete headers[ 'content-encoding' ];
			await route.fulfill( { status, headers: { ...headers, 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' }, body: readFileSync( file ) } );

		} );
		const began = Date.now();
		await page.goto( `http://localhost:${ PORT }/city/?${ SPOTS[ name ] ?? name }&warmup=0&quality=high&ready=0${ HALF ? `&half=${ HALF }` : '' }&time=${ process.env.TIME ?? 14.9 }&${ process.env.QUERY ?? '' }`, { timeout: 120000 } );
		await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'go' ).disabled, null, { timeout: 600000 } );
		console.log( name, 'open in', Math.round( ( Date.now() - began ) / 1000 ), 's' );
		const spot = await page.evaluate( async ( { past, ux, uy } ) => {

			const d = window.cityDrive, half = d.city.data.size[ 0 ] / 2, e0 = ux * ( half + past ), n0 = uy * ( half + past );
			document.head.append( Object.assign( document.createElement( 'style' ), { textContent: 'body > *:not( #app ) { visibility: hidden !important } #app, #app * { visibility: visible !important }' } ) );
			// (Nothing's drawn while it's waited for: slow, in software.)
			for ( const what of [ d.renderer, d.look ] ) if ( what ) { const render = what.render.bind( what ); what.render = ( ...given ) => window.__blind ? d.renderer.info.render.frame ++ : render( ...given ); }
			window.__blind = true;
			// (How long the page stood still at a time while the squares were built, ms.)
			new PerformanceObserver( list => { for ( const task of list.getEntries() ) ( window.__stood ??= [] ).push( Math.round( task.duration ) ); } ).observe( { type: 'longtask' } );
			await d.drive();
			window.__stood = [];
			await d.driveAt( e0, n0, 0 );
			// (Held still there till it's built: there's no ground to stand on yet.)
			const hold = setInterval( () => { d.driver.speed = 0; d.driver.east = e0; d.driver.north = n0; }, 50 );
			const until = async ( test, most = 420000 ) => { const from = performance.now(); while ( ! test() ) { if ( performance.now() - from > most ) throw new Error( 'waited too long' ); await new Promise( r => setTimeout( r, 200 ) ); } return Math.round( performance.now() - from ); };
			const built = await until( () => d.outskirts?.under( e0, n0 ) );
			const { tile, east, north } = d.outskirts.under( e0, n0 );
			clearInterval( hold );
			// The nearest straight stretch of a proper street.
			let best = null, least = Infinity;
			for ( const [ line, width, kind, deck, , , tunnel ] of tile.roads ) if ( kind !== 'path' && ! deck?.length && ! tunnel && width >= 7 && width <= 16 ) for ( let i = 2; i + 1 < line.length; i += 2 ) {

				const ax = line[ i - 2 ] / 10, ay = line[ i - 1 ] / 10, bx = line[ i ] / 10, by = line[ i + 1 ] / 10, long = Math.hypot( bx - ax, by - ay );
				if ( long < 50 ) continue;
				const far = Math.hypot( ( ax + bx ) / 2 - east, ( ay + by ) / 2 - north );
				if ( far < least ) { least = far; best = { e: ax + ( bx - ax ) * 0.2 + tile.dx, n: ay + ( by - ay ) * 0.2 + tile.dy, heading: ( Math.atan2( bx - ax, by - ay ) * 180 / Math.PI + 360 ) % 360, width }; }

			}

			best ??= { e: e0, n: n0, heading: 0, width: 8 };
			await d.driveAt( best.e, best.n, best.heading );
			return { ...best, built, dressed: 'lawn' in d.outskirts };

		}, { past: PAST, ux, uy } );
		await page.waitForFunction( () => { const d = window.cityDrive, o = d.outskirts?.under( d.driver.east, d.driver.north ); return ! o || ! ( 'lawn' in d.outskirts ) || o.tile.dressing === 'done'; }, null, { timeout: 420000 } );
		await page.waitForTimeout( 1500 );
		await page.evaluate( () => { window.__blind = false; } );
		console.log( name, JSON.stringify( spot ) );
		console.log( name, 'stood still (ms)', await page.evaluate( () => JSON.stringify( window.__stood.sort( ( a, b ) => b - a ).slice( 0, 14 ) ) ) );
		const r = spot.heading * Math.PI / 180, on = ( ahead, side ) => [ spot.e + Math.sin( r ) * ahead + Math.cos( r ) * side, spot.n + Math.cos( r ) * ahead - Math.sin( r ) * side ];
		if ( process.env.NUMBERS === '1' && spot.dressed ) console.log( name, 'numbers', JSON.stringify( await page.evaluate( async ( { e, n } ) => {

			window.__blind = true;
			const d = window.cityDrive, o = d.outskirts, { tile } = o.under( e, n ), update = o.update;
			const until = async test => { const from = performance.now(); while ( ! test() ) { if ( performance.now() - from > 60000 ) return false; await new Promise( r => setTimeout( r, 100 ) ); } return true; };
			let spent = 0, frames = 0, worst = 0;
			o.update = function ( given ) { const from = performance.now(); update.call( this, given ); const took = performance.now() - from; spent += took; worst = Math.max( worst, took ); frames ++; };
			await new Promise( r => setTimeout( r, 4000 ) );
			const frame = { mean: + ( spent / frames ).toFixed( 2 ), worst: + worst.toFixed( 1 ), frames };
			const first = { ...tile.dressed }, hits = tile.planted.smash.count, cars = tile.near.models?.count.parked;
			await d.driveAt( 0, 0, 0 );
			const away = await until( () => ! tile.near );
			const left = tile.planted.smash.count;
			await d.driveAt( e, n, 0 );
			const again = await until( () => o.under( e, n )?.tile.dressing === 'done' );
			return { frame, planted: tile.counts.took, first, cars, away, again, sameSquare: o.under( e, n )?.tile === tile, second: tile.dressed?.took, hits: [ hits, left, tile.planted.smash.count ] };

		}, spot ) ) );
		else if ( process.env.NUMBERS !== '1' ) for ( const [ view, pose ] of Object.entries( { chase: null, street: [ ...on( - 6, 0 ), 1.9, spot.heading, 0, 60 ], above: [ ...on( - 90, 0 ), 60, spot.heading, 25, 55 ] } ) ) {

			const got = await page.evaluate( async pose => {

				const d = window.cityDrive, { camera, renderer, driver } = d;
				window.__pose = pose;
				if ( ! window.__hooked ) {

					window.__hooked = true;
					const update = driver.update.bind( driver );
					driver.update = dt => {

						if ( ! window.__pose ) return update( dt );
						const [ e, n, up, heading, down, fov ] = window.__pose, a = heading * Math.PI / 180, p = down * Math.PI / 180, base = d.city.heightAt( e, n );
						camera.position.set( - e, base + up, n );
						camera.lookAt( - e - Math.sin( a ) * Math.cos( p ), base + up - Math.sin( p ), n + Math.cos( a ) * Math.cos( p ) );
						camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();

					};

				}
				const from = renderer.info.render.frame;
				let frames = 0;
				while ( renderer.info.render.frame < from + 14 || frames < 8 ) { frames ++; await new Promise( done => requestAnimationFrame( done ) ); }
				const auto = renderer.info.autoReset;
				renderer.info.autoReset = false; renderer.info.reset();
				await new Promise( done => requestAnimationFrame( () => requestAnimationFrame( done ) ) );
				const { memory, render } = renderer.info, one = { calls: render.calls / 2, triangles: render.triangles / 2, textures: memory.textures, geometries: memory.geometries };
				renderer.info.autoReset = auto;
				return one;

			}, pose );
			await page.screenshot( { path: join( out, `${ name }-${ PHONE ? 'phone-' : '' }${ view }.png` ), timeout: 120000 } );
			console.log( name, view, JSON.stringify( got ) );

		}

		const cdp = await context.newCDPSession( page );
		await cdp.send( 'HeapProfiler.collectGarbage' );
		const { usedSize, backingStorageSize = 0 } = await cdp.send( 'Runtime.getHeapUsage' );
		console.log( name, `memory ${ Math.round( usedSize / 1048576 ) }+${ Math.round( backingStorageSize / 1048576 ) } MB`, await page.evaluate( () => JSON.stringify( ( window.cityDrive.outskirts?.ready ?? [] ).map( t => ( { at: [ t.i, t.j ], MB: Math.round( t.bytes / 1048576 ), dress: t.dressing, dressMB: + ( ( t.dressed?.bytes ?? 0 ) / 1048576 ).toFixed( 1 ), took: t.dressed?.took } ) ) ) ) );
		await context.close();

	}

} finally { await browser.close(); vite.kill(); }
