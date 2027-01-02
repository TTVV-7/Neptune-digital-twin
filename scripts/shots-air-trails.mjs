// Pictures of the light trails in a jump in City Drive (src/drive-air-trails.js):
//   node scripts/shots-air-trails.mjs <out folder> [day,night,...]
// The car's thrown off the ground at speed down a street (or off the nearest stunt ramp: RAMP=1) and
// the game stepped by hand, a picture every few steps. PHONE=1 for a phone; RIDE=<id>; FLIP=1 to spin; SONIC=1 boosting supersonic on the road instead (the marks off the tyres); SIDE=1 seen from beside it, NEAR=1 close to its tail, WATER=1 as a boat. SHOTS=6.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const REPO = resolve( join( dirname( fileURLToPath( import.meta.url ) ), '..' ) );
const PORT = Number( process.env.PORT ) || 5317;
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
const PHONE = process.env.PHONE === '1';
const [ , , out, times = 'day,night' ] = process.argv;
if ( ! out ) throw new Error( 'Where to? node scripts/shots-air-trails.mjs <out folder>' );
mkdirSync( out, { recursive: true } );
mkdirSync( CACHE, { recursive: true } );
const vite = spawn( process.execPath, [ join( REPO, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: REPO, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( REPO, 'node_modules', `.vite-trails-${ PORT }` ) } } );
await new Promise( ( done, fail ) => { vite.stdout.on( 'data', d => String( d ).includes( String( PORT ) ) && done() ); vite.on( 'exit', () => fail( new Error( 'no dev server' ) ) ); } );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

for ( const time of times.split( ',' ) ) {

	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } } );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'PAGE ERROR', String( e ) ) );
	page.on( 'console', m => { if ( /shader|THREE/i.test( m.text() ) ) console.log( m.type(), m.text().slice( 0, 600 ) ); } );
	await page.route( u => ! u.href.startsWith( `http://localhost:${ PORT }` ), async route => {

		const request = route.request(), url = request.url();
		if ( ! /overturemaps-extras|elevation-tiles-prod/.test( url ) ) return route.abort();
		const file = join( CACHE, createHash( 'sha1' ).update( `${ url } ${ request.headers().range ?? '' }` ).digest( 'hex' ) );
		if ( ! existsSync( file + '.json' ) ) try {

			const res = await route.fetch( { timeout: 60000 } );
			writeFileSync( file, await res.body() );
			writeFileSync( file + '.json', JSON.stringify( { status: res.status(), headers: res.headers() } ) );

		} catch ( err ) { return route.abort(); }
		const { status, headers } = JSON.parse( readFileSync( file + '.json' ) );
		delete headers[ 'content-encoding' ];
		await route.fulfill( { status, headers: { ...headers, 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' }, body: readFileSync( file ) } );

	} );
	// (RIDE: any ride, locked or not, on this copy.)
	if ( process.env.RIDE ) await page.route( u => u.pathname === '/src/drive-app/city/main.js', async route => {

		const res = await route.fetch();
		await route.fulfill( { response: res, body: ( await res.text() ).replaceAll( '! rideLocked( v )', 'true' ) } );

	} );
	await page.goto( `http://localhost:${ PORT }/city/?${ process.env.QUERY ?? 'city=vancouver' }&warmup=0&quality=high&outskirts=0&half=${ process.env.HALF ?? 480 }&time=${ time === 'night' ? 22.5 : 14.9 }`, { timeout: 120000 } );
	await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'go' ).disabled, null, { timeout: 600000 } );
	await page.evaluate( async ( { ride, ramp, start, water, sonic } ) => {

		const d = window.cityDrive;
		const index = d.city.data.starts.findIndex( s => s.name.includes( start ) );
		if ( index >= 0 ) document.getElementById( 'start' ).value = String( index );
		const rides = [ ...document.getElementById( 'ride' ).options ].map( o => o.value );
		if ( ride && rides.includes( ride ) ) document.getElementById( 'ride' ).value = ride;
		await d.drive();
		// The driver stepped by hand from here: `window.step( seconds )`.
		const { driver } = d, update = driver.update.bind( driver );
		driver.update = () => {};
		window.step = seconds => { for ( let t = 0; t < seconds - 1e-9; t += 1 / 60 ) update( 1 / 60 ); };
		window.step( 0.5 );
		if ( water ) {

			// (Well out on the water, and long enough there to have turned into the boat.)
			const { kinds, columns, rows, spacing, west, north } = d.city.data.ground;
			const sea = ( c, r ) => kinds[ r * columns + c ] === 1;
			let best = null;
			for ( let r = 20; r < rows - 20; r += 5 ) for ( let c = 20; c < columns - 20; c += 5 ) {

				const open = [ [ 0, 0 ], [ 15, 0 ], [ - 15, 0 ], [ 0, 15 ], [ 0, - 15 ], [ 0, 8 ], [ 8, 0 ], [ - 8, 0 ], [ 0, - 8 ] ].every( ( [ x, y ] ) => sea( c + x, r + y ) );
				const at = { east: west + c * spacing, north: north - r * spacing }, far = Math.hypot( at.east, at.north );
				if ( open && ( ! best || far < best.far ) ) best = { ...at, far };

			}

			Object.assign( driver, { east: best.east, north: best.north, y: 0, speed: 0, lastBase: null, cameraCut: true } );
			const until = performance.now() + 60000;
			while ( performance.now() < until && driver.entry.pivot.children[ 0 ].visible ) { window.step( 0.1 ); await new Promise( requestAnimationFrame ); }

		}
		const spot = ramp && d.city.stunts?.spots?.[ 0 ];
		if ( spot ) Object.assign( driver, { east: spot.e - Math.sin( spot.heading ) * 14, north: spot.n - Math.cos( spot.heading ) * 14, y: spot.y, heading: spot.heading * 180 / Math.PI, course: spot.heading * 180 / Math.PI, view: spot.heading * 180 / Math.PI, lastBase: null, cameraCut: true } );
		if ( sonic ) {

			// (Held at the booster's top speed, boosting, till it goes supersonic.)
			window.step = seconds => { for ( let t = 0; t < seconds - 1e-9; t += 1 / 60 ) { driver.addBoost?.( 1 ); driver.speed = Math.max( driver.speed, driver.spec.topSpeed / 3.6 * 1.9 ); update( 1 / 60 ); } };
			driver.keys.add( 'KeyB' );
			window.step( 1.2 );
			return;

		}
		driver.speed = 26;
		window.step( spot ? 0.05 : 0.3 );
		if ( ! spot ) { driver.keys.add( 'Space' ); driver.hop(); driver.keys.delete( 'Space' ); driver.vy = 9; }

	}, { ride: process.env.RIDE, ramp: process.env.RAMP === '1', start: process.env.START ?? 'Gastown', water: process.env.WATER === '1', sonic: process.env.SONIC === '1' } );
	for ( let i = 0; i < ( Number( process.env.SHOTS ) || 6 ); i ++ ) {

		const state = await page.evaluate( async ( { flip, side, near, step } ) => {

			const { driver, scene, renderer } = window.cityDrive;
			if ( flip ) driver.press( 'KeyD' );
			window.step( Number( step ) );
			if ( side || near ) {

				const { camera } = window.cityDrive, r = driver.heading * Math.PI / 180;
				const at = ( ahead, right, up ) => [ - ( driver.east + Math.sin( r ) * ahead + Math.cos( r ) * right ), driver.y + up, driver.north + Math.cos( r ) * ahead - Math.sin( r ) * right ];
				camera.position.set( ...near ? at( - 6, 2.6, 2.6 ) : at( 3, 7, 1.6 ) );
				camera.lookAt( ...near ? at( - 2, 0.2, 0.6 ) : at( - 6, 0, 0.2 ) );
				camera.updateMatrixWorld();

			}
			const from = renderer.info.render.frame;
			await new Promise( done => { let n = 0; const tick = () => ++ n > 3 && renderer.info.render.frame > from + 3 ? done() : requestAnimationFrame( tick ); tick(); } );
			const mesh = scene.getObjectByName( 'air-trails' );
			return { air: + driver.airTime.toFixed( 2 ), grounded: driver.grounded, sonic: driver.supersonic, kmh: Math.round( driver.speed * 3.6 ), shown: mesh?.visible, drawn: mesh?.geometry.drawRange.count };

		}, { flip: process.env.FLIP === '1', side: process.env.SIDE === '1', near: process.env.NEAR === '1', step: process.env.SONIC === '1' ? 0.1 : 0.25 } );
		console.log( time, i, JSON.stringify( state ) );
		await page.screenshot( { path: join( out, `${ time }${ PHONE ? '-phone' : '' }${ process.env.TAG ?? '' }-${ i }.png` ), timeout: 120000 } );

	}

	await context.close();

}

await browser.close();
vite.kill();
