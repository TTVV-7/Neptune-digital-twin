// The 3D Earth (Google's tiles) played by a bot for a good while, and what the page holds as it goes:
// its script errors, its own memory, and what it has on the graphics card.
//   google_api=... node scripts/soak-earth.mjs "<lat, lon>" [seconds]
// PHONE=1 a phone's page; FLY=1 a plane going straight on (new ground all the time) in place of a car;
// HOPS=n back to the globe and down at another place, n times over; REPO=<folder> another checkout.
// Each run is one of Google's map sessions (about 0.6 US cents).
// The canvas isn't drawn by three.js (slow in software) but for one frame in DRAW (default 20), so what's
// loaded is still uploaded. The numbers are Chromium's, not an iPhone's: to compare one version with another.
import { createRequire } from 'node:module';
import { startVite } from './worker-harness.mjs';
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const [ SPOT = '40.7580, -73.9855', SECONDS = '180' ] = process.argv.slice( 2 );
const PHONE = process.env.PHONE === '1', FLY = process.env.FLY === '1', HOPS = Number( process.env.HOPS ) || 0, DRAW = Number( process.env.DRAW ) || 20;
const PORT = 5000 + Math.floor( Math.random() * 900 ), key = process.env.google_api ?? process.env.GOOGLE_API ?? '';
const vite = await startVite( PORT, { google_api: key, GOOGLE_API: key }, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc' ] } );
const said = new Map(), hear = text => said.set( text, ( said.get( text ) ?? 0 ) + 1 );
let bad = 0, shown = null;

// In the page before its own code: what's on the graphics card (bytes), and the pictures unpacked in memory.
function count() {

	const held = window.__held = { buffers: 0, textures: 0, targets: 0, bitmaps: 0, nBitmaps: 0 };
	const G = WebGL2RenderingContext.prototype, sizes = new WeakMap(), bound = new Map(), unit = { now: 0 };
	const wrap = ( name, before ) => { const was = G[ name ]; G[ name ] = function ( ...a ) { before.call( this, a ); return was.apply( this, a ); }; };
	const put = ( what, kind, bytes ) => { if ( ! what ) return; held[ kind ] += bytes - ( sizes.get( what )?.bytes ?? 0 ); sizes.set( what, { bytes, kind } ); };
	const drop = what => { const s = what && sizes.get( what ); if ( s ) { held[ s.kind ] -= s.bytes; sizes.delete( what ); } };
	wrap( 'activeTexture', a => { unit.now = a[ 0 ]; } );
	wrap( 'bindBuffer', a => bound.set( `b${ a[ 0 ] }`, a[ 1 ] ) );
	wrap( 'bindTexture', a => bound.set( `t${ unit.now }/${ a[ 0 ] }`, a[ 1 ] ) );
	wrap( 'bindRenderbuffer', a => bound.set( 'r', a[ 1 ] ) );
	// (A vertex array has an index buffer of its own bound with it.)
	wrap( 'bufferData', function ( a ) { put( this.getParameter( a[ 0 ] === this.ELEMENT_ARRAY_BUFFER ? this.ELEMENT_ARRAY_BUFFER_BINDING : this.ARRAY_BUFFER_BINDING ), 'buffers', typeof a[ 1 ] === 'number' ? a[ 1 ] : a[ 1 ]?.byteLength ?? 0 ); } );
	const pixel = format => ( { 0x881A: 8, 0x8814: 16, 0x8C3A: 4, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4 } )[ format ] ?? 4;
	const face = t => t >= 0x8515 && t <= 0x851A ? 0x8513 : t;
	const texture = ( target, format, w, h, d, levels ) => put( bound.get( `t${ unit.now }/${ face( target ) }` ), 'textures', w * h * d * pixel( format ) * ( levels > 1 ? 4 / 3 : 1 ) * ( face( target ) === 0x8513 ? 6 : 1 ) );
	wrap( 'texStorage2D', a => texture( a[ 0 ], a[ 2 ], a[ 3 ], a[ 4 ], 1, a[ 1 ] ) );
	wrap( 'texStorage3D', a => texture( a[ 0 ], a[ 2 ], a[ 3 ], a[ 4 ], a[ 5 ], a[ 1 ] ) );
	wrap( 'texImage2D', a => { if ( a[ 1 ] === 0 ) a.length > 6 ? texture( a[ 0 ], a[ 2 ], a[ 3 ], a[ 4 ], 1, 1 ) : texture( a[ 0 ], a[ 2 ], a[ 5 ]?.width ?? 0, a[ 5 ]?.height ?? 0, 1, 1 ); } );
	wrap( 'renderbufferStorage', a => put( bound.get( 'r' ), 'targets', a[ 2 ] * a[ 3 ] * pixel( a[ 1 ] ) ) );
	wrap( 'renderbufferStorageMultisample', a => put( bound.get( 'r' ), 'targets', a[ 1 ] * a[ 3 ] * a[ 4 ] * pixel( a[ 2 ] ) ) );
	wrap( 'deleteTexture', a => drop( a[ 0 ] ) );
	wrap( 'deleteBuffer', a => drop( a[ 0 ] ) );
	wrap( 'deleteRenderbuffer', a => drop( a[ 0 ] ) );
	const make = window.createImageBitmap, open = new WeakMap(), gone = new FinalizationRegistry( token => { if ( ! token.shut ) { token.shut = true; held.bitmaps -= token.bytes; held.nBitmaps --; } } );
	window.createImageBitmap = async ( ...a ) => { const made = await make( ...a ), token = { bytes: made.width * made.height * 4, shut: false }; open.set( made, token ); gone.register( made, token ); held.bitmaps += token.bytes; held.nBitmaps ++; return made; };
	const shut = ImageBitmap.prototype.close;
	ImageBitmap.prototype.close = function () { const token = open.get( this ); if ( token && ! token.shut ) { token.shut = true; held.bitmaps -= token.bytes; held.nBitmaps --; } return shut.call( this ); };

}

try {

	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 800 }, deviceScaleFactor: Number( process.env.DPR ) || 2 } );
	await context.addInitScript( count );
	await context.addInitScript( () => { localStorage.setItem( 'world-drive.vehicle', 'hypercar' ); localStorage.setItem( 'world-drive.pads', 'off' ); window.worldDriveDaylightTest = { at: '2026-12-15T20:00:00Z' }; } );
	if ( process.env.GLOW !== '0' ) await context.addInitScript( () => { window.worldDriveGlowTest = { force: true }; } );
	const page = await context.newPage(), cdp = await context.newCDPSession( page );
	shown = page;
	page.on( 'pageerror', e => hear( `ERROR ${ e.stack ?? e }`.slice( 0, 900 ) ) );
	page.on( 'crash', () => hear( 'PAGE CRASHED' ) );
	page.on( 'console', m => { if ( /error|warning/.test( m.type() ) && ! /\/api\/|GL Driver Message|status of 404|ERR_FAILED/.test( m.text() + m.location().url ) ) hear( `${ m.type() } ${ m.text() }`.slice( 0, 400 ) ); } );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1|tile\.googleapis\.com|www\.gstatic\.com\/draco)/, r => r.abort() );
	await page.goto( `http://127.0.0.1:${ PORT }/?pro=1` );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 120000 } );
	const landed = () => page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 90000 } );
	const drop = async spot => {

		await landed();
		const search = page.locator( '#globe-ui .search input' );
		await search.fill( spot );
		await search.press( 'Enter' );
		await landed();
		await page.locator( '.pin-card .go' ).click();
		await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: Number( process.env.WAIT ) || 90000 } );

	};
	const mb = n => Math.round( n / 1048576 );
	const weigh = async what => {

		await cdp.send( 'HeapProfiler.collectGarbage' );
		const { usedSize, backingStorageSize = 0 } = await cdp.send( 'Runtime.getHeapUsage' );
		const s = await page.evaluate( () => { const { tiles, renderer, driver } = window.drive; const { textures: nTextures, geometries } = renderer.info.memory; return { ...window.__held, nTextures, geometries, cache: tiles?.lruCache.cachedBytes ?? 0, tiles: tiles?.lruCache.itemSet.size, seen: tiles?.visibleTiles.size, busy: ( tiles?.stats.downloading ?? 0 ) + ( tiles?.stats.parsing ?? 0 ), ratio: renderer.getPixelRatio(), kmh: Math.round( Math.abs( driver.speed ?? 0 ) * 3.6 ), mode: window.drive.mode }; } );
		console.log( `${ what.padEnd( 12 ) } page ${ mb( usedSize ) }+${ mb( backingStorageSize ) } | pictures ${ mb( s.bitmaps ) } (${ s.nBitmaps }) | card: shapes ${ mb( s.buffers ) }, textures ${ mb( s.textures ) }, targets ${ mb( s.targets ) } | all ${ mb( usedSize + backingStorageSize + s.bitmaps + s.buffers + s.textures + s.targets ) } MB || tiles say ${ mb( s.cache ) } in ${ s.tiles } (${ s.seen } seen, ${ s.busy } coming), ${ s.geometries } shapes, ${ s.nTextures } textures, ${ s.mode } ${ s.kmh } km/h` );

	};
	await weigh( 'globe' );
	await page.evaluate( DRAW => {

		const { screenFx, driver } = window.drive, was = screenFx.render;
		let n = 0;
		screenFx.render = function ( ...a ) { if ( n ++ % DRAW === 0 ) return was.apply( this, a ); };
		window.__driver = driver;

	}, DRAW );
	const spots = [ SPOT, '48.8584, 2.2945', '35.6595, 139.7005', '51.5007, -0.1246', '-33.8523, 151.2108', '37.7956, -122.3937', '41.8902, 12.4922', '43.7384, 7.4246' ];
	for ( let hop = 0; hop <= HOPS; hop ++ ) {

		await drop( spots[ hop % spots.length ] );
		await weigh( `drop ${ hop }` );
		if ( FLY ) await page.keyboard.press( 't' );
		const began = Date.now(), long = Number( SECONDS ) * 1000 / ( HOPS + 1 );
		let turn = 0;
		await page.keyboard.down( 'w' );
		for ( let last = began; Date.now() - began < long; ) {

			await page.waitForTimeout( 1500 );
			if ( FLY ) await page.evaluate( () => { const d = window.drive.driver; d.y = Math.max( d.y, 250 ); } );
			else {

				const way = [ 'a', 'd' ][ turn ++ % 2 ];
				await page.keyboard.down( way ); await page.waitForTimeout( 300 ); await page.keyboard.up( way );
				if ( turn % 12 === 0 ) await page.keyboard.press( 'r' );

			}
			if ( Date.now() - last > 20000 ) { last = Date.now(); await weigh( `${ Math.round( ( last - began ) / 1000 ) } s` ); }

		}
		await page.keyboard.up( 'w' );
		if ( hop < HOPS ) { await page.keyboard.press( 'Escape' ); await page.locator( '#pause .to-globe' ).click(); await page.waitForFunction( () => window.drive.mode === 'globe', null, { timeout: 60000 } ); }

	}
	await weigh( 'end' );
	if ( process.env.SHOT ) await page.screenshot( { path: process.env.SHOT, timeout: 60000 } );
	if ( process.env.SNAP ) {

		const { createWriteStream } = await import( 'node:fs' ), out = createWriteStream( process.env.SNAP );
		cdp.on( 'HeapProfiler.addHeapSnapshotChunk', ( { chunk } ) => out.write( chunk ) );
		await cdp.send( 'HeapProfiler.takeHeapSnapshot' );
		await new Promise( done => out.end( done ) );

	}

} catch ( err ) { hear( `BOT ${ String( err ).slice( 0, 700 ) }` ); if ( process.env.SHOT ) await shown?.screenshot( { path: process.env.SHOT, timeout: 60000 } ).catch( () => {} ); }
for ( const [ text, times ] of said ) { if ( /^ERROR|CRASH|^BOT/.test( text ) ) bad ++; console.log( `   ${ times }x ${ text }` ); }
await browser.close();
await vite.stop?.();
vite.kill?.();
process.exit( bad ? 1 : 0 );
