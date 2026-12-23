// Pictures of the pipes under the street in City Drive (src/drive-app/city/pipes.js):
//   node scripts/shots-pipes.mjs <out folder> "<query>" [name]
// The query is the page's own (place=49.28270,-123.12070). Three pictures: the street as it is, with the
// pipes, and looking down on it. PHONE=1 for a phone's; PORT, HALF, TIME, AT=<east>,<north>,<heading> to stand elsewhere.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const REPO = resolve( process.env.REPO ?? '.' ), PORT = Number( process.env.PORT ) || 5331, PHONE = process.env.PHONE === '1';
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
const [ , , out, query, name = 'pipes' ] = process.argv;
mkdirSync( out, { recursive: true } );
mkdirSync( CACHE, { recursive: true } );
const vite = spawn( process.execPath, [ join( REPO, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: REPO, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( REPO, 'node_modules', `.vite-pipes-${ PORT }` ) } } );
process.on( 'exit', () => vite.kill() );
await new Promise( ( done, fail ) => { vite.stdout.on( 'data', d => String( d ).includes( String( PORT ) ) && done() ); vite.on( 'exit', () => fail( new Error( 'no dev server' ) ) ); } );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const context = await browser.newContext( PHONE ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } } );
const page = await context.newPage();
page.on( 'pageerror', e => console.log( 'PAGE ERROR', String( e?.stack ?? e ).slice( 0, 900 ) ) );
page.on( 'console', m => { if ( /City Drive: (no|a part)|shader|Shader|pipes/.test( m.text() ) ) console.log( m.type(), m.text().slice( 0, 900 ) ); } );
await page.route( u => ! u.href.startsWith( `http://localhost:${ PORT }` ), async route => {

	const request = route.request(), url = request.url();
	if ( ! /overturemaps-extras|elevation-tiles-prod/.test( url ) ) return route.abort();
	const file = join( CACHE, createHash( 'sha1' ).update( `${ url } ${ request.headers().range ?? '' }` ).digest( 'hex' ) );
	if ( ! existsSync( file + '.json' ) ) try {

		const res = await route.fetch( { timeout: 60000 } );
		writeFileSync( file, await res.body() );
		writeFileSync( file + '.json', JSON.stringify( { status: res.status(), headers: res.headers() } ) );

	} catch { return route.abort(); }
	const { status, headers } = JSON.parse( readFileSync( file + '.json' ) );
	delete headers[ 'content-encoding' ];
	await route.fulfill( { status, headers: { ...headers, 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' }, body: readFileSync( file ) } );

} );
const began = Date.now(), said = what => console.log( `${ Math.round( ( Date.now() - began ) / 1000 ) }s`, what );
await page.goto( `http://localhost:${ PORT }/city/?${ query }&warmup=0&quality=${ PHONE ? 'low' : 'high' }&outskirts=0&ready=0&half=${ process.env.HALF ?? 420 }&time=${ process.env.TIME ?? 14.9 }&coach=0`, { timeout: 120000 } );
await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'go' ).disabled, null, { timeout: 600000 } );
await page.evaluate( () => window.cityDrive.drive() );
said( 'driving' );
const stand = process.env.AT?.split( ',' ).map( Number );
if ( stand ) await page.evaluate( ( [ e, n, h ] ) => window.cityDrive.driveAt( e, n, h ), stand );
const frames = n => page.evaluate( n => new Promise( done => { const r = window.cityDrive.renderer.info.render, tick = () => n -- > 0 ? requestAnimationFrame( tick ) : done( r.frame ); tick(); } ), n );
// (Driving begins some frames after it's asked for.)
const resume = async () => {

	for ( let k = 0; k < 12; k ++ ) {

		if ( await page.evaluate( press => { const menu = document.getElementById( 'menu' ); if ( ! menu.hidden && press ) document.getElementById( 'resume' ).click(); return menu.hidden && !! window.cityDrive.game.here(); }, k > 3 ) ) return;
		await frames( 2 );

	}

	console.log( 'still in the menu' );

};
await resume();
await frames( 4 );
await page.screenshot( { path: join( out, `${ name }-street.png` ), timeout: 120000 } );
await resume();
await resume();
await page.keyboard.press( 'j' );
if ( ! await page.evaluate( () => window.cityDrive.pipes.on ) ) { console.log( 'J did nothing', await page.evaluate( () => [ !! window.cityDrive.game.here(), document.activeElement?.id, document.getElementById( 'below' ).hidden, !! document.querySelector( 'dialog[open]' ), document.getElementById( 'menu' ).hidden ].join() ) ); await page.evaluate( () => window.cityDrive.pipes.set( true ) ); }
await page.waitForFunction( () => { const { pipes } = window.cityDrive; return pipes.on && pipes.drawing && pipes.squares.size && [ ...pipes.squares.values() ].every( s => s.mesh ); }, null, { timeout: 60000 } ).catch( e => console.log( String( e ).slice( 0, 200 ) ) );
await resume();
await frames( 10 );
said( await page.evaluate( () => { const { pipes, guard, renderer } = window.cityDrive; return JSON.stringify( { failed: [ ...guard.failed ], squares: [ ...pipes.squares.values() ].map( s => [ s.square.name, s.data?.pipes.length, s.mesh?.geometry.attributes.position.count ] ), card: document.getElementById( 'pipes-card' ).innerText, chip: document.getElementById( 'below' ).innerText } ); } ) );
await page.screenshot( { path: join( out, `${ name }-pipes.png` ), timeout: 120000 } );
// What the page's own work costs: the ground's heights asked for, and a square's pipes made anew.
said( await page.evaluate( () => {

	const { pipes, city, driver } = window.cityDrive;
	let t = performance.now();
	for ( let k = 0; k < 57600; k ++ ) city.heightAt( driver.east + k % 240, driver.north + k / 240 );
	const ground = performance.now() - t;
	const longest = [];
	pipes.opened();
	pipes.set( true );
	return new Promise( done => {

		const until = performance.now() + 12000, tick = () => {

			t = performance.now();
			pipes.update( 0.016 );
			longest.push( performance.now() - t );
			performance.now() < until ? setTimeout( tick, 16 ) : done( JSON.stringify( { ground: Math.round( ground ), squares: [ ...pipes.squares.values() ].filter( s => s.mesh ).length, longest: longest.sort( ( a, b ) => b - a ).slice( 0, 8 ).map( Math.round ) } ) );

		};
		tick();

	} );

} ) );
// Looking down on it: the driving's own camera overruled just before each frame's drawn.
await page.evaluate( () => {

	const { pipes, camera, city, driver } = window.cityDrive, update = pipes.update.bind( pipes );
	pipes.update = dt => {

		const r = driver.heading * Math.PI / 180, e = driver.east - Math.sin( r ) * 32, n = driver.north - Math.cos( r ) * 32;
		camera.position.set( - e, city.heightAt( driver.east, driver.north ) + 24, n );
		camera.lookAt( - driver.east - Math.sin( r ) * 14, city.heightAt( driver.east, driver.north ) - 2, driver.north + Math.cos( r ) * 14 );
		camera.updateMatrixWorld();
		update( dt );

	};

} );
await frames( 10 );
await page.screenshot( { path: join( out, `${ name }-above.png` ), timeout: 120000 } );
said( 'done' );
await browser.close();
vite.kill();
process.exit( 0 );
