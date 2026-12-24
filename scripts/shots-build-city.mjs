// Pictures of World Drive Build on our own city model (src/city-map/, docs/city-map.md):
//   node scripts/shots-build-city.mjs <out folder> <lat,lon> [name] [scene file]
// The view from the start, from the street and from above. A scene file (an ES module) default-exports
// async ( page, shoot, settle ) => { ... } to take others. EXTRA=map=own for the address, SCALE=2, PORT.
// BUILT=1 for the finished site in dist-drive instead of the source.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const REPO = resolve( process.env.REPO ?? '.' ), PORT = Number( process.env.PORT ) || 5341;
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
const [ , , out, at, name = 'build', scene ] = process.argv;
mkdirSync( out, { recursive: true } );
mkdirSync( CACHE, { recursive: true } );
const BUILT = !! process.env.BUILT;
if ( BUILT ) {

	const site = join( REPO, 'dist-drive' ), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wasm: 'application/wasm', glb: 'model/gltf-binary' };
	await new Promise( up => createServer( ( req, res ) => {

		let file = join( site, decodeURIComponent( new URL( req.url, 'http://localhost' ).pathname ) );
		if ( file.startsWith( site ) && existsSync( file ) && statSync( file ).isDirectory() ) file = join( file, 'index.html' );
		if ( ! file.startsWith( site ) || ! existsSync( file ) ) return res.writeHead( 404 ).end();
		res.writeHead( 200, { 'Content-Type': TYPES[ extname( file ).slice( 1 ) ] ?? 'application/octet-stream' } ).end( readFileSync( file ) );

	} ).listen( PORT, up ) );

} else {

	const vite = spawn( process.execPath, [ join( REPO, 'node_modules/vite/bin/vite.js' ), '--mode', 'worlddrive', '--port', String( PORT ), '--strictPort' ], { cwd: REPO, stdio: [ 'ignore', 'pipe', 'inherit' ] } );
	process.on( 'exit', () => vite.kill() );
	await new Promise( ( done, fail ) => { vite.stdout.on( 'data', d => String( d ).includes( String( PORT ) ) && done() ); vite.on( 'exit', () => fail( new Error( 'no dev server' ) ) ); } );

}

const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const page = await ( await browser.newContext( { viewport: { width: Number( process.env.W ) || 1280, height: Number( process.env.H ) || 720 }, deviceScaleFactor: Number( process.env.SCALE ) || 1 } ) ).newPage();
page.setDefaultTimeout( 600000 );
page.on( 'pageerror', e => console.log( 'PAGE ERROR', String( e?.stack ?? e ).slice( 0, 900 ) ) );
page.on( 'console', m => { if ( m.type() === 'error' || m.type() === 'warning' ) console.log( m.type(), m.text().slice( 0, 900 ) ); } );
page.on( 'response', r => { if ( r.status() >= 400 && ! /\/api\//.test( r.url() ) ) console.log( r.status(), r.url().slice( 0, 160 ) ); } );
await page.context().route( u => ! u.href.startsWith( `http://localhost:${ PORT }` ), async route => {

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
// While it's built, a frame every two seconds, without the city in it: software drawing would take the time the building needs.
await page.addInitScript( () => {

	const real = window.requestAnimationFrame.bind( window );
	window.slowFrames = true;
	window.requestAnimationFrame = fn => window.slowFrames ? setTimeout( () => real( fn ), 2000 ) : real( fn );

} );
const began = Date.now(), said = what => console.log( `${ Math.round( ( Date.now() - began ) / 1000 ) }s`, what );
const frames = async n => { const from = await page.evaluate( () => window.twin.renderer.info.render.frame ); await page.waitForFunction( to => window.twin.renderer.info.render.frame >= to, from + n, { polling: 200 } ); };
const settle = async ( n = 2 ) => { await page.waitForFunction( () => window.twin.tiles.loadProgress >= 1, null, { polling: 500 } ); await page.evaluate( () => { window.slowFrames = false; window.twin.tiles.group.visible = true; } ); await frames( n ); };
const shoot = async shot => { await page.evaluate( () => window.slowFrames = true ); await page.screenshot( { path: join( out, `${ name }-${ shot }.png` ), timeout: 300000 } ); said( shot ); };
// Stand at east, north, up ( m ), looking heading, pitch ( degrees ).
const look = ( ...pose ) => page.evaluate( ( [ east, north, up, heading, pitch ] ) => {

	const { controls, camera } = window.twin;
	controls.setMode( 'fly' );
	controls.setPose( camera.position.clone().set( - east, up, north ), heading, pitch );

}, pose );
await page.goto( `http://localhost:${ PORT }${ BUILT ? '/build/app' : '' }/?at=${ at }&place=${ name }${ process.env.EXTRA ? `&${ process.env.EXTRA }` : '' }`, { timeout: 120000 } );
await page.waitForFunction( () => window.twin?.tiles?.root, null, { polling: 500 } );
said( 'ground' );
await page.evaluate( () => { if ( window.twin.tiles.loadProgress < 1 ) window.twin.tiles.group.visible = false; } );
// PROGRESS=1: how it's coming along.
if ( process.env.PROGRESS ) setInterval( () => page.evaluate( () => { const t = window.twin; return JSON.stringify( { stage: t.tiles.stage, frame: t.renderer.info.render.frame, calls: t.renderer.info.render.calls, triangles: t.renderer.info.render.triangles, pieces: t.tiles.pieces?.size, near: t.tiles.outskirts?.ready.size ?? t.tiles.outskirts?.ready.length, pipes: t.utilities?.loaded } ); } ).then( said, () => {} ), 5000 );
await settle();
said( await page.evaluate( () => JSON.stringify( { pieces: window.twin.tiles.visibleTiles.size, info: window.twin.renderer?.info?.render, credits: document.getElementById( 'attribution-credits' ).innerText } ) ) );
if ( scene ) await ( await import( pathToFileURL( resolve( scene ) ) ) ).default( page, shoot, settle, look, said );
else {

	await shoot( 'start' );
	await look( 0, - 60, 4, 0, 2 );
	await settle();
	await shoot( 'street' );
	await look( 0, - 250, 220, 0, - 38 );
	await settle();
	await shoot( 'above' );

}

await browser.close();
process.exit( 0 );
