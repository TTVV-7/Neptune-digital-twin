// What City Drive (/city/) costs a phone: the graphics memory it holds (textures, buffers, the
// screen's own), the page's memory, draw calls and triangles a frame, and the main thread's time a
// frame by part, in Chromium as an iPhone. The software renderer's frame rate says nothing about a
// real phone's, so frames are drawn only to count them.
//
//   node scripts/phone-city-audit.mjs <out.json> "<query>" [port] [desktop]  (DEVICE='iPad Pro 11' for a tablet)
//   node scripts/phone-city-audit.mjs /tmp/a.json "place=49.2827,-123.1207&go=1"
//
// (An iPhone's Safari shuts a page's graphics down somewhere past a few hundred MB, and then keeps
// 3D off for the site until the browser's restarted: the number to watch here is `gpuMB`.)

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const { chromium, devices } = require( 'playwright' );
const [ OUT = 'phone-city.json', QUERY = '', PORT = '5341', DESKTOP = '' ] = process.argv.slice( 2 );
const BASE = process.env.BASE ?? `http://localhost:${ PORT }`;
const SHOT = process.env.SHOT;

const vite = process.env.BASE ? null : spawn( process.execPath, [ join( ROOT, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', PORT, '--strictPort' ], { cwd: ROOT, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: `/tmp/vite-audit-${ PORT }` } } );
if ( vite ) await new Promise( resolve => vite.stdout.on( 'data', d => String( d ).includes( PORT ) && resolve() ) );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

// Every texture's, buffer's and renderbuffer's bytes, as WebGL is told of them.
function count() {

	const P = WebGL2RenderingContext.prototype;
	const mem = window.__mem = { live: new Map(), peak: 0, total: 0, uploads: 0 };
	const bound = new Map();
	const put = ( object, bytes, note ) => {

		if ( ! object ) return;
		const was = mem.live.get( object )?.bytes ?? 0;
		mem.live.set( object, { bytes, ...note } );
		mem.total += bytes - was;
		mem.peak = Math.max( mem.peak, mem.total );

	};
	const wrap = ( name, after ) => { const real = P[ name ]; P[ name ] = function ( ...a ) { const r = real.apply( this, a ); after( this, a, r ); return r; }; };
	const PIXEL = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822E: 4, 0x822F: 4, 0x8230: 8, 0x8C3A: 4, 0x81A6: 4, 0x88F0: 4, 0x8CAC: 4, 0x8CAD: 8, 0x8051: 4, 0x8D62: 2, 0x1908: 4, 0x1907: 4, 0x8236: 4, 0x8D7C: 4, 0x81A5: 2 };
	let unit = 0;
	const at = target => `${ target >= 0x8515 && target <= 0x851A ? 0x8513 : target }/${ unit }`;
	wrap( 'activeTexture', ( gl, [ u ] ) => { unit = u; } );
	wrap( 'bindTexture', ( gl, [ t, tex ] ) => bound.set( at( t ), tex ) );
	const mips = ( w, h, levels ) => { let sum = 0; for ( let i = 0; i < levels; i ++ ) sum += Math.max( 1, w >> i ) * Math.max( 1, h >> i ); return sum; };
	wrap( 'texStorage2D', ( gl, [ t, levels, f, w, h ] ) => put( bound.get( at( t ) ), mips( w, h, levels ) * ( PIXEL[ f ] ?? 4 ) * ( t === 0x8513 ? 6 : 1 ), { kind: 'texture', w, h, f: f.toString( 16 ), levels } ) );
	wrap( 'texStorage3D', ( gl, [ t, levels, f, w, h, d ] ) => put( bound.get( at( t ) ), mips( w, h, levels ) * d * ( PIXEL[ f ] ?? 4 ), { kind: 'texture', w, h, d, f: f.toString( 16 ), levels } ) );
	wrap( 'texImage2D', ( gl, a ) => { const [ t, level, f ] = a; if ( level ) return; const w = a.length > 6 ? a[ 3 ] : a[ 5 ]?.width, h = a.length > 6 ? a[ 4 ] : a[ 5 ]?.height; const tex = bound.get( at( t ) ); if ( t >= 0x8515 && t <= 0x851A && t !== 0x8515 ) return; put( tex, w * h * ( PIXEL[ f ] ?? 4 ) * ( t === 0x8515 ? 6 : 1 ), { kind: 'texture', w, h, f: f.toString( 16 ), levels: 1 } ); } );
	wrap( 'generateMipmap', ( gl, [ t ] ) => { const tex = bound.get( at( t ) ), n = mem.live.get( tex ); if ( n && n.levels === 1 ) put( tex, n.bytes * 4 / 3, { ...n, levels: 'all' } ); } );
	wrap( 'bindBuffer', ( gl, [ t, b ] ) => bound.set( `b${ t }`, b ) );
	wrap( 'bufferData', ( gl, [ t, data, , , length ] ) => put( bound.get( `b${ t }` ), typeof data === 'number' ? data : length ? length * data.BYTES_PER_ELEMENT : data?.byteLength ?? 0, { kind: 'buffer' } ) );
	wrap( 'bindRenderbuffer', ( gl, [ , r ] ) => bound.set( 'r', r ) );
	wrap( 'renderbufferStorage', ( gl, [ , f, w, h ] ) => put( bound.get( 'r' ), w * h * ( PIXEL[ f ] ?? 4 ), { kind: 'target', w, h } ) );
	wrap( 'renderbufferStorageMultisample', ( gl, [ , s, f, w, h ] ) => put( bound.get( 'r' ), w * h * ( PIXEL[ f ] ?? 4 ) * Math.max( 1, s ), { kind: 'target', w, h, s } ) );
	for ( const name of [ 'deleteTexture', 'deleteBuffer', 'deleteRenderbuffer' ] ) wrap( name, ( gl, [ o ] ) => { mem.total -= mem.live.get( o )?.bytes ?? 0; mem.live.delete( o ); } );

}

try {

	const context = await browser.newContext( DESKTOP ? { viewport: { width: 1440, height: 800 }, deviceScaleFactor: 2 } : { ...devices[ process.env.DEVICE ?? 'iPhone 14' ], defaultBrowserType: undefined } );
	await context.addInitScript( count );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	page.on( 'console', m => /City Drive|rror/.test( m.text() ) && console.log( ' ', m.text().slice( 0, 220 ) ) );
	const files = [];
	page.on( 'response', async r => { const b = Number( r.headers()[ 'content-length' ] ) || 0; if ( b > 100000 ) files.push( [ r.url().replace( BASE, '' ).slice( 0, 90 ), b ] ); } );
	const began = Date.now();
	await page.goto( `${ BASE }/city/?${ QUERY }`, { timeout: 120000 } );
	await page.waitForFunction( () => window.cityDrive?.city && ( window.cityDrive.driver.active || ! document.getElementById( 'menu' ).hidden ), null, { timeout: 600000 } );
	if ( ! await page.evaluate( () => window.cityDrive.driver.active ) ) await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 120000 } );
	const loaded = ( Date.now() - began ) / 1000;
	await page.waitForTimeout( 12000 );
	const result = await page.evaluate( async () => {

		const { renderer, scene, city } = window.cityDrive;
		const MB = b => Math.round( b / 1048576 * 10 ) / 10;
		const frame = () => new Promise( r => requestAnimationFrame( r ) );
		await frame();
		// The whole frame's calls, whatever passes it has.
		renderer.info.autoReset = false;
		renderer.info.reset();
		await frame(); await frame();
		const draws = { calls: renderer.info.render.calls / 2, triangles: renderer.info.render.triangles / 2 };
		renderer.info.autoReset = true;
		const gpu = { texture: 0, buffer: 0, target: 0 };
		const big = [];
		for ( const note of __mem.live.values() ) { gpu[ note.kind ] += note.bytes; if ( note.kind !== 'buffer' && note.bytes > 1e6 ) big.push( [ MB( note.bytes ), note.w, note.h, note.d ?? 1, note.f ?? 'rb', note.s ?? 0 ] ); }
		// What's in the scene, by the group it's in: geometry's bytes in the page, and drawn.
		const groups = {};
		const seen = new Set();
		scene.traverse( o => {

			if ( ! o.geometry ) return;
			const path = []; for ( let p = o; p && p !== scene; p = p.parent ) if ( p.name ) path.unshift( p.name.replace( /[-_ ]?\d+/g, '' ) );
			const key = path.slice( 0, 3 ).join( '/' ) || '?';
			const g = groups[ key ] ??= { meshes: 0, visible: 0, mb: 0, tris: 0 };
			g.meshes ++;
			let shown = o.visible; for ( let p = o.parent; p; p = p.parent ) shown &&= p.visible;
			if ( shown ) g.visible ++;
			const tris = ( o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0 ) / 3;
			if ( shown ) g.tris += tris * ( o.count ?? 1 );
			const add = a => { const array = a?.data?.array ?? a?.array; if ( array && ! seen.has( array.buffer ) ) { seen.add( array.buffer ); g.mb += array.byteLength / 1048576; } };
			Object.values( o.geometry.attributes ).forEach( add ); add( o.geometry.index ); add( o.instanceMatrix ); add( o.instanceColor );

		} );
		const table = Object.entries( groups ).sort( ( a, b ) => b[ 1 ].mb - a[ 1 ].mb ).map( ( [ k, v ] ) => [ k, v.meshes, v.visible, Math.round( v.mb * 10 ) / 10, Math.round( v.tris ) ] );
		return { gpuMB: MB( __mem.total ), gpuPeakMB: MB( __mem.peak ), byKind: Object.fromEntries( Object.entries( gpu ).map( ( [ k, v ] ) => [ k, MB( v ) ] ) ), draws, ratio: renderer.getPixelRatio(), canvas: [ renderer.domElement.width, renderer.domElement.height ], big: big.sort( ( a, b ) => b[ 0 ] - a[ 0 ] ).slice( 0, 30 ), table: table.slice( 0, 45 ), programs: renderer.info.programs.length, buildings: city.data.buildings.length };

	} );
	const heap = await context.newCDPSession( page );
	await heap.send( 'HeapProfiler.collectGarbage' );
	const { usedSize, backingStorageSize } = await heap.send( 'Runtime.getHeapUsage' );
	Object.assign( result, { objectsMB: Math.round( usedSize / 1048576 ), arraysMB: Math.round( ( backingStorageSize ?? 0 ) / 1048576 ) } );
	if ( SHOT ) await page.screenshot( { path: SHOT, timeout: 120000 } );
	// The main thread's time a frame with nothing drawn, moving: by part.
	const client = await context.newCDPSession( page );
	await page.evaluate( () => { const { renderer } = window.cityDrive; renderer.render = () => {}; } );
	await page.waitForTimeout( 500 );
	await client.send( 'Profiler.enable' );
	await client.send( 'Profiler.setSamplingInterval', { interval: 500 } );
	await client.send( 'Profiler.start' );
	await page.keyboard.down( 'KeyW' );
	const frames = await page.evaluate( () => new Promise( done => { let n = 0; const end = performance.now() + 8000; const tick = () => { n ++; performance.now() < end ? requestAnimationFrame( tick ) : done( n ); }; tick(); } ) );
	await page.keyboard.up( 'KeyW' );
	const { profile } = await client.send( 'Profiler.stop' );
	const self = new Map(), total = new Map(), nodes = new Map( profile.nodes.map( n => [ n.id, n ] ) ), parent = new Map();
	for ( const n of profile.nodes ) for ( const c of n.children ?? [] ) parent.set( c, n.id );
	profile.samples.forEach( ( id, i ) => {

		const ms = profile.timeDeltas[ i ] / 1000, names = new Set();
		const label = n => `${ n.callFrame.functionName || '(anon)' } ${ n.callFrame.url.split( '/' ).pop().split( '?' )[ 0 ] }:${ n.callFrame.lineNumber + 1 }`;
		self.set( label( nodes.get( id ) ), ( self.get( label( nodes.get( id ) ) ) ?? 0 ) + ms );
		for ( let at = id; at; at = parent.get( at ) ) names.add( label( nodes.get( at ) ) );
		for ( const name of names ) total.set( name, ( total.get( name ) ?? 0 ) + ms );

	} );
	const top = map => [ ...map ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, 40 ).map( ( [ k, v ] ) => [ k, Math.round( v / frames * 100 ) / 100 ] );
	Object.assign( result, { query: QUERY, loaded, frames8s: frames, selfMsPerFrame: top( self ), totalMsPerFrame: top( total ), files: files.sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, 30 ) } );
	writeFileSync( OUT, JSON.stringify( result, null, 1 ) );
	console.log( JSON.stringify( { loaded, gpuMB: result.gpuMB, peak: result.gpuPeakMB, byKind: result.byKind, objectsMB: result.objectsMB, arraysMB: result.arraysMB, draws: result.draws, frames8s: frames } ) );

} finally {

	await browser.close();
	vite?.kill();

}
