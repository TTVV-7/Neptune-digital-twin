// How long City Drive takes to open on a phone's connection, and what it downloads meanwhile.
//   npm run build:drive && node scripts/time-city-on-phone.mjs 'place=40.758,-73.9855&go=1' ['place=…' …]
// The built site at a phone's size, everything (map tiles too) sharing one made-up line. Nothing is drawn.
// The map's tiles are kept in CITY_TILE_CACHE (profile-city.mjs's too): a place's first run fetches them, so go by its second.
// MBPS=9 and LAT=85 (ms): the line; D=<folder> another build; DESK=1 a computer's size; LIST=20 the biggest
// files, each with when it was asked for and had; STAGES=1 when each part of the opening began; PORT.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createSecureServer } from 'node:http2';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants } from 'node:zlib';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const PORT = Number( process.env.PORT ) || 5402, MBPS = Number( process.env.MBPS ) || 9, LAT = Number( process.env.LAT ) || 85;
const D = resolve( process.env.D ?? fileURLToPath( new URL( '../dist-drive', import.meta.url ) ) );
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.wasm': 'application/wasm' };

// The line: what's on its way shares it evenly.
const live = new Set();
let prev = performance.now();
setInterval( () => {

	const now = performance.now();
	let left = MBPS * 125 * ( now - prev );
	prev = now;
	while ( left > 1 && live.size ) {

		const share = left / live.size;
		for ( const one of [ ...live ] ) {

			const taken = Math.min( share, one.n );
			one.n -= taken;
			left -= taken;
			if ( one.n <= 0 ) { live.delete( one ); one.done(); }

		}

	}

}, 10 );
const line = n => new Promise( done => setTimeout( () => live.add( { n, done } ), LAT ) );

let got = [], began = 0, fetched = 0;
const had = new Set();
mkdirSync( CACHE, { recursive: true } );
const note = ( name, bytes, from ) => got.push( { name, bytes, from: Math.round( from - began ), to: Math.round( performance.now() - began ) } );

// The site, over HTTP/2 as Cloudflare serves it, its scripts packed.
const keys = mkdtempSync( join( tmpdir(), 'city-phone-' ) ), key = join( keys, 'key.pem' ), cert = join( keys, 'cert.pem' ), packed = new Map();
execFileSync( 'openssl', [ 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-keyout', key, '-out', cert ], { stdio: 'ignore' } );
createSecureServer( { key: readFileSync( key ), cert: readFileSync( cert ), allowHTTP1: true }, async ( req, res ) => {

	const from = performance.now();
	let file = join( D, decodeURIComponent( new URL( req.url, 'http://x' ).pathname ) );
	if ( file.endsWith( '/' ) ) file += 'index.html';
	if ( ! existsSync( file ) ) { await line( 300 ); res.writeHead( 404 ); return res.end(); }
	const body = readFileSync( file ), kind = extname( file );
	let bytes = body.length;
	if ( /js|html|css|json|wasm/.test( kind ) ) {

		if ( ! packed.has( file ) ) packed.set( file, brotliCompressSync( body, { params: { [ constants.BROTLI_PARAM_QUALITY ]: 4 } } ).length );
		bytes = packed.get( file );

	}

	// (A script asked for again, as each worker on a phone does, comes from a real browser's own store. Playwright's is turned off.)
	if ( ! /\/assets\//.test( file ) || ! had.has( file ) ) { await line( bytes ); note( file.replace( D, '' ), bytes, from ); }
	had.add( file );
	res.writeHead( 200, { 'content-type': TYPES[ kind ] ?? 'application/octet-stream' } );
	res.end( body );

} ).listen( PORT );

const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
for ( const at of process.argv.slice( 2 ) ) {

	const context = await browser.newContext( { ignoreHTTPSErrors: true, ...process.env.DESK ? { viewport: { width: 1280, height: 720 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true } } );
	const page = await context.newPage();
	await context.addInitScript( () => { for ( const name of [ 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced' ] ) WebGL2RenderingContext.prototype[ name ] = () => {}; } );
	if ( process.env.STAGES ) await context.addInitScript( () => {

		// (The cover's own words, as they're said: cityLoad is made by the page after this.)
		let load;
		window.stagesHeard = [];
		Object.defineProperty( window, 'cityLoad', { configurable: true, get: () => load, set( value ) {

			load = value;
			const progress = load.progress;
			load.progress = ( ...now ) => { window.stagesHeard.push( [ Math.round( performance.now() ), ...now ] ); return progress.apply( load, now ); };

		} } );

	} );
	page.on( 'console', m => process.env.STAGES && / place \{/.test( m.text() ) && console.log( '  ', m.text().slice( 0, 70 ) ) );
	await context.route( url => ! url.href.startsWith( `https://localhost:${ PORT }` ), async route => {

		const from = performance.now(), url = route.request().url(), range = route.request().headers().range ?? '';
		const file = join( CACHE, createHash( 'sha1' ).update( `${ url } ${ range }` ).digest( 'hex' ) );
		if ( ! existsSync( file + '.json' ) ) {

			// (A place's first time: not one to go by, as its tiles are being fetched.)
			if ( ! /overturemaps-extras|elevation-tiles-prod/.test( url ) ) return route.abort();
			const res = await fetch( url, range ? { headers: { range } } : {} ).catch( () => null );
			if ( ! res || res.status >= 500 ) return route.abort();
			fetched ++;
			writeFileSync( file, Buffer.from( await res.arrayBuffer() ) );
			writeFileSync( file + '.json', JSON.stringify( { status: res.status, headers: { ...Object.fromEntries( res.headers ), 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' } } ) );

		}

		const { status, headers } = JSON.parse( readFileSync( file + '.json' ) ), body = readFileSync( file );
		delete headers[ 'content-encoding' ];
		await line( body.length );
		note( url.replace( /^https:\/\/[^/]*\//, '' ).replace( /\?.*/, '' ).slice( - 60 ), body.length, from );
		route.fulfill( { status, headers, body } ).catch( () => {} );

	} );
	got = [];
	fetched = 0;
	had.clear();
	began = performance.now();
	await page.goto( `https://localhost:${ PORT }/city/?${ at }`, { timeout: 90000 } );
	await page.waitForFunction( () => window.cityDrive?.driver?.active, null, { timeout: 110000 } );
	console.log( `${ at }: driving after ${ ( await page.evaluate( () => performance.now() ) / 1000 ).toFixed( 1 ) } s, ${ ( got.reduce( ( sum, g ) => sum + g.bytes, 0 ) / 1e6 ).toFixed( 1 ) } MB${ fetched ? ' (its map fetched for the first time: run it again)' : '' }` );
	if ( process.env.STAGES ) console.log( ( await page.evaluate( () => window.stagesHeard ) ).map( ( [ at, share, label ] ) => `  ${ at } ms  ${ Number( share ).toFixed( 2 ) }  ${ label }` ).join( '\n' ) );
	const files = new Map();
	for ( const { name, bytes, from, to } of got ) {

		const all = files.get( name ) ?? { bytes: 0, times: 0, from, to };
		files.set( name, { bytes: all.bytes + bytes, times: all.times + 1, from: all.from, to: Math.max( all.to, to ) } );

	}

	for ( const [ name, { bytes, times, from, to } ] of [ ...files ].sort( ( a, b ) => b[ 1 ].bytes - a[ 1 ].bytes ).slice( 0, Number( process.env.LIST ) || 0 ) ) console.log( `${ String( Math.round( bytes / 1000 ) ).padStart( 7 ) } KB  x${ times }  ${ from }-${ to } ms  ${ name }` );
	await context.close();

}

await browser.close();
process.exit( 0 );
