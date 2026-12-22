// Where City Drive's time goes: opening a place, and the freezes while driving, by function.
//   node scripts/profile-city.mjs <lat,lon> [seconds driving] [out.json]
// Nothing is drawn (software drawing says nothing about a real computer), so this is the main thread's
// own work: what freezes the page. The map's tiles are kept in CITY_TILE_CACHE, as
// shots-city-looks.mjs's, so the network isn't in it either. PHONE=1 for a phone's page, PORT, REPO=<folder>
// another checkout, QUERY=ready=0 more for the address, CITY=vancouver a listed city, SLOW=4 a slower processor,
// FLY=60 moved north at so many m/s whatever's in the way (with drawing's own work on the page, but for the
// draws): what new squares cost at speed.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const REPO = resolve( process.env.REPO ?? join( dirname( fileURLToPath( import.meta.url ) ), '..' ) );
const PORT = Number( process.env.PORT ) || 5321;
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
const FLY = Number( process.env.FLY ) || 0;
const PHONE = process.env.PHONE === '1', CITY = process.env.CITY;
const [ , , spot = '47.6097,-122.3331', seconds = '40', out ] = process.argv;
mkdirSync( CACHE, { recursive: true } );
const vite = spawn( process.execPath, [ join( REPO, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: REPO, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( REPO, 'node_modules', `.vite-profile-${ PORT }` ) } } );
await new Promise( ( done, fail ) => { vite.stdout.on( 'data', d => String( d ).includes( String( PORT ) ) && done() ); vite.on( 'exit', () => fail( new Error( 'no dev server' ) ) ); } );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

// The main thread's time by function (whole, and its own), and what was running in each freeze.
function read( profile, from = 80 ) {

	const nodes = new Map( profile.nodes.map( n => [ n.id, n ] ) ), parent = new Map();
	for ( const n of profile.nodes ) for ( const c of n.children ?? [] ) parent.set( c, n.id );
	const label = n => `${ n.callFrame.functionName || '(anon)' } ${ n.callFrame.url.split( '/' ).pop().split( '?' )[ 0 ] }:${ n.callFrame.lineNumber + 1 }`;
	const idle = n => /^\((idle|program|root)\)/.test( n.callFrame.functionName );
	const own = new Map(), whole = new Map(), freezes = [];
	const add = ( map, name, ms ) => map.set( name, ( map.get( name ) ?? 0 ) + ms );
	let run = null, at = 0;
	const top = ( map, n, least = 0 ) => [ ...map ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).filter( e => e[ 1 ] >= least ).slice( 0, n ).map( ( [ k, v ] ) => `${ Math.round( v ) } ${ k }` );
	const end = () => { if ( run && run.ms >= from ) freezes.push( { at: Math.round( run.at ), ms: Math.round( run.ms ), whole: top( run.whole, 14, run.ms * 0.08 ), own: top( run.own, 6, run.ms * 0.04 ) } ); run = null; };
	profile.samples.forEach( ( id, i ) => {

		const ms = profile.timeDeltas[ i + 1 ] / 1000 || 0, n = nodes.get( id );
		at += profile.timeDeltas[ i ] / 1000;
		if ( idle( n ) ) { if ( ms > 0.3 || ! run ) { run && ( run.gap = ( run.gap ?? 0 ) + ms ) > 3 && end(); } return; }
		run ??= { at, ms: 0, whole: new Map(), own: new Map() };
		run.gap = 0;
		run.ms += ms;
		add( own, label( n ), ms );
		add( run.own, label( n ), ms );
		const seen = new Set();
		for ( let p = id; p; p = parent.get( p ) ) seen.add( label( nodes.get( p ) ) );
		for ( const name of seen ) { add( whole, name, ms ); add( run.whole, name, ms ); }

	} );
	end();
	return { busy: Math.round( [ ...own.values() ].reduce( ( a, b ) => a + b, 0 ) ), whole: top( whole, 70 ), own: top( own, 45 ), freezes };

}

try {

	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } } );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'PAGE ERROR', String( e ) ) );
	page.on( 'console', m => /City Drive/.test( m.text() ) && console.log( ' ', m.text().slice( 0, 300 ) ) );
	await page.route( u => ! u.href.startsWith( `http://localhost:${ PORT }` ), async route => {

		const request = route.request(), url = request.url();
		if ( ! /overturemaps-extras|elevation-tiles-prod/.test( url ) ) return route.abort();
		const file = join( CACHE, createHash( 'sha1' ).update( `${ url } ${ request.headers().range ?? '' }` ).digest( 'hex' ) );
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
	const query = `${ CITY ? `city=${ CITY }` : `place=${ spot }&name=Here&go=1` }${ process.env.QUERY ? `&${ process.env.QUERY }` : '' }`;
	// (Once unmeasured, so the dev server has made its modules and the tiles are here.)
	const client = await context.newCDPSession( page );
	if ( process.env.SLOW ) await client.send( 'Emulation.setCPUThrottlingRate', { rate: Number( process.env.SLOW ) } );
	// Nothing drawn, from before the page's own script makes its renderer: WebGL's draws do nothing.
	await context.addInitScript( () => { for ( const name of [ 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced' ] ) WebGL2RenderingContext.prototype[ name ] = () => {}; } );
	await client.send( 'Profiler.enable' );
	await client.send( 'Profiler.setSamplingInterval', { interval: 1000 } );
	await client.send( 'Profiler.start' );
	const began = Date.now();
	await page.goto( `http://localhost:${ PORT }/city/?${ query }`, { timeout: 120000 } );
	await page.waitForFunction( () => window.cityDrive?.city && ( window.cityDrive.driver.active || ! document.getElementById( 'menu' ).hidden ), null, { timeout: 600000 } );
	if ( CITY ) { await page.evaluate( () => document.getElementById( 'go' ).click() ); await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 120000 } ); }
	const loaded = ( Date.now() - began ) / 1000;
	const load = read( ( await client.send( 'Profiler.stop' ) ).profile );
	if ( ! FLY ) await page.evaluate( () => { const { renderer, look } = window.cityDrive; renderer.render = () => {}; if ( look ) look.render = () => {}; } );
	await client.send( 'Profiler.start' );
	if ( FLY ) await page.evaluate( speed => {

		const { driver } = window.cityDrive, { east, north } = driver, from = performance.now();
		setInterval( () => Object.assign( driver, { east, north: north + speed * ( performance.now() - from ) / 1000, heading: 0, speed } ), 30 );

	}, FLY );
	else await page.keyboard.down( 'KeyW' );
	const frames = await page.evaluate( ms => new Promise( done => { const all = []; let last = performance.now(); const end = last + ms; const tick = () => { const now = performance.now(); all.push( now - last ); last = now; now < end ? requestAnimationFrame( tick ) : done( all ); }; tick(); } ), Number( seconds ) * 1000 );
	const drive = read( ( await client.send( 'Profiler.stop' ) ).profile );
	const sorted = [ ...frames ].sort( ( a, b ) => a - b ), at = q => Math.round( sorted[ Math.floor( ( sorted.length - 1 ) * q ) ] * 10 ) / 10;
	const heap = await client.send( 'HeapProfiler.collectGarbage' ).then( () => client.send( 'Runtime.getHeapUsage' ) );
	const summary = { query, loaded, loadBusy: load.busy, longest: Math.max( ...load.freezes.map( f => f.ms ) ), frames: frames.length, middle: at( 0.5 ), p95: at( 0.95 ), worst: at( 1 ), over100: frames.filter( ms => ms > 100 ).length, frozen: Math.round( frames.filter( ms => ms > 100 ).reduce( ( a, b ) => a + b, 0 ) ), objectsMB: Math.round( heap.usedSize / 1048576 ), arraysMB: Math.round( ( heap.backingStorageSize ?? 0 ) / 1048576 ) };
	if ( out ) writeFileSync( out, JSON.stringify( { summary, load, drive }, null, 1 ) );
	console.log( JSON.stringify( summary ) );

} finally {

	await browser.close();
	vite.kill();

}
