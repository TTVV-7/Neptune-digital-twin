// How World Drive loads on a phone: the built site (npm run build:drive first), served as Cloudflare
// serves it (HTTP/2, brotli for text, nothing for GLBs, .bin and pictures), opened as an iPhone 14 on a
// throttled connection and a slowed main thread.
//
//   node scripts/phone-load.mjs [--arm globe|galaxy] [--net 4g|slow|off] [--cpu 4] [--gpu]
//     [--drive moon|mars...] [--tour] [--profile out.cpuprofile] [--ios 18] [--runs 1] [--dist dist-drive] [--shots folder] [--json out.json]
//
// It prints when things showed (loaded: what the play stats' load_time counts, stats.js's loaded();
// picture: the globe's own picture on it; orrery: the galaxy view open), each file fetched till then
// with its bytes, the main thread's long tasks and the JS heap. --gpu also counts the bytes of
// textures, renderbuffers and buffers held (by the calls that make them, so it slows the page: read
// the times from a run without). Google and Cloudflare are stood in for on this machine.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createSecureServer } from 'node:http2';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { brotliCompressSync, constants } from 'node:zlib';

const { values: opts } = parseArgs( { options: {
	arm: { type: 'string', default: 'globe' }, net: { type: 'string', default: '4g' }, cpu: { type: 'string', default: '4' },
	gpu: { type: 'boolean', default: false }, drive: { type: 'string' }, runs: { type: 'string', default: '1' },
	dist: { type: 'string', default: 'dist-drive' }, shots: { type: 'string' }, json: { type: 'string' }, port: { type: 'string', default: '5331' },
	tour: { type: 'boolean', default: false }, settle: { type: 'string', default: '6' }, path: { type: 'string', default: '/' }, quiet: { type: 'boolean', default: false }, serve: { type: 'boolean', default: false }, profile: { type: 'string' }, ios: { type: 'string', default: '18' },
} } );
const NETS = { '4g': { mbps: 9, latency: 85 }, slow: { mbps: 1.6, latency: 150 }, off: null };
const ROOT = join( fileURLToPath( new URL( '..', import.meta.url ) ) );
const DIST = resolve( ROOT, opts.dist );
const PORT = Number( opts.port );
const BASE = `https://127.0.0.1:${ PORT }`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.webmanifest': 'application/manifest+json', '.m4a': 'audio/mp4', '.ico': 'image/x-icon' };
const PACKED = /^(text\/|application\/(json|wasm|manifest)|image\/svg)/;
const TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';
// The robot check, standing in for Turnstile (its script and its check, ms).
const ROBOT_CHECK = 900;
const open = Object.fromEntries( [ 'earth', 'moon', 'mars', 'vesta', 'ceres', 'mercury', 'venus', 'phobos', 'pluto', 'charon', 'enceladus', 'deimos', 'bennu' ].map( id => [ id, { open: false, reason: 'off' } ] ) );
const API = {
	'/api/config': { turnstileSiteKey: '1x00000000000000000000AA', mapsOn: true, googleClientId: 'test-client.apps.googleusercontent.com', passwords: true, live: false, liveMoon: false, adsense: null, liveWorlds: open },
	'/api/visit': { free: true, globe: true, world: 'moon', moon: true, visit: 'visit-token' },
};

const rules = headerRules();
const packed = new Map();
const pem = selfSigned();
const server = createSecureServer( { ...pem, allowHTTP1: true }, ( req, res ) => {

	const path = decodeURIComponent( new URL( req.url, 'https://x' ).pathname );
	if ( path.startsWith( '/api/' ) ) {

		const answer = API[ path ];
		return setTimeout( () => send( req, res, answer ? 200 : 404, 'application/json', Buffer.from( JSON.stringify( answer ?? { error: 'none' } ) ), { 'cache-control': 'no-store' } ), 60 );

	}

	let file = join( DIST, path );
	if ( existsSync( file ) && statSync( file ).isDirectory() ) file = join( file, 'index.html' );
	if ( ! existsSync( file ) ) return send( req, res, 404, 'text/plain', Buffer.from( 'no' ), {} );
	const info = statSync( file );
	const etag = `"${ info.size.toString( 36 ) }-${ Math.round( info.mtimeMs ).toString( 36 ) }"`;
	const headers = { etag, 'cache-control': 'public, max-age=0, must-revalidate', ...rules( path ) };
	if ( req.headers[ 'if-none-match' ] === etag ) {

		res.writeHead( 304, headers );
		return res.end();

	}

	send( req, res, 200, TYPES[ extname( file ) ] ?? 'application/octet-stream', readFileSync( file ), headers, file );

} );
server.on( 'sessionError', () => {} );
await new Promise( resolve => server.listen( PORT, '127.0.0.1', resolve ) );

if ( opts.serve ) await new Promise( () => {} );
const { chromium, devices } = createRequire( import.meta.url )( 'playwright' );
const all = [];
try {

	for ( let i = 0; i < Number( opts.runs ); i ++ ) all.push( await measure( i ) );

} finally {

	server.close();

}

if ( all.length > 1 ) {

	const middle = key => all.map( r => r[ key ] ?? NaN ).sort( ( a, b ) => a - b )[ Math.floor( all.length / 2 ) ];
	console.log( 'median of', all.length, Object.fromEntries( [ 'loaded', 'picture', 'orrery', 'requests', 'kb' ].map( key => [ key, middle( key ) ] ) ) );

}
if ( opts.json ) writeFileSync( opts.json, JSON.stringify( all, null, '\t' ) );
process.exit( 0 );

async function measure( run ) {

	const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info' ] } );
	try {

		const phone = devices[ 'iPhone 14' ];
		// (Playwright's says it has iOS 16, which gets an older way of loading pictures: pictures.js.)
		const userAgent = phone.userAgent.replace( /OS \d+_\d+/, `OS ${ opts.ios }_0` ).replace( /Version\/[\d.]+/, `Version/${ opts.ios }.0` );
		const context = await browser.newContext( { ...phone, userAgent, ignoreHTTPSErrors: true } );
		await context.addInitScript( ( { arm, gpu, token, check } ) => {

			window.turnstile = { render( el, options ) { setTimeout( () => options.callback( token ), check ); return 'w1'; }, remove() {}, reset() {} };
			try {

				if ( ! localStorage.getItem( 'world-drive.start-arm' ) ) localStorage.setItem( 'world-drive.start-arm', arm );

			} catch {}
			const marks = window.__marks = {};
			window.__long = [];
			new PerformanceObserver( list => list.getEntries().forEach( e => window.__long.push( [ Math.round( e.startTime ), Math.round( e.duration ) ] ) ) ).observe( { type: 'longtask', buffered: true } );
			const look = () => {

				const now = Math.round( performance.now() );
				if ( ! marks.splash && document.getElementById( 'splash' ) && ! document.getElementById( 'splash' ).hidden && getComputedStyle( document.getElementById( 'splash' ) ).position !== 'static' ) marks.splash = now;
				if ( ! marks.loaded && document.getElementById( 'globe-ui' ) && ! document.getElementById( 'globe-ui' ).hidden ) marks.loaded = now;
				if ( ! marks.orrery && document.getElementById( 'orrery' )?.open ) marks.orrery = now;
				if ( ! marks.picture && window.drive?.scene.getObjectByName( 'test-earth' )?.userData.picture ) marks.picture = now;

			};
			setInterval( look, 20 );
			if ( gpu ) countGpu();

			function countGpu() {

				const proto = WebGL2RenderingContext.prototype;
				const held = window.__gpu = { textures: new Map(), buffers: new Map(), render: new Map() };
				const G = proto;
				const per = internal => {

					const at = [ [ 1, [ G.R8, G.LUMINANCE, G.ALPHA, G.STENCIL_INDEX8, G.R8I, G.R8UI ] ], [ 2, [ G.RG8, G.R16F, G.RGB565, G.RGBA4, G.RGB5_A1, G.DEPTH_COMPONENT16, G.LUMINANCE_ALPHA, G.R16I, G.R16UI ] ], [ 8, [ G.RGBA16F, G.RG32F, G.DEPTH32F_STENCIL8, G.RGB16F ] ], [ 16, [ G.RGBA32F, G.RGBA32UI, G.RGB32F ] ] ].find( ( [ , list ] ) => list.includes( internal ) );
					return at?.[ 0 ] ?? 4;

				};
				const bindings = { [ G.TEXTURE_2D ]: G.TEXTURE_BINDING_2D, [ G.TEXTURE_CUBE_MAP ]: G.TEXTURE_BINDING_CUBE_MAP, [ G.TEXTURE_3D ]: G.TEXTURE_BINDING_3D, [ G.TEXTURE_2D_ARRAY ]: G.TEXTURE_BINDING_2D_ARRAY };
				const of = ( gl, target ) => gl.getParameter( bindings[ target ] ?? G.TEXTURE_BINDING_CUBE_MAP );
				const put = ( gl, target, level, internal, w, h, d ) => {

					const texture = of( gl, target );
					if ( ! texture ) return;
					const t = held.textures.get( texture ) ?? { levels: new Map() };
					t.levels.set( `${ target >= 0x8515 && target <= 0x851A ? target : '' }/${ level }`, w * h * d * per( internal ) );
					if ( level === 0 ) t.what = `${ w }x${ h }${ d > 1 ? 'x' + d : '' } ${ internal.toString( 16 ) }`;
					held.textures.set( texture, t );

				};
				const wrap = ( name, fn ) => {

					const was = proto[ name ];
					proto[ name ] = function ( ...args ) {

						fn( this, args );
						return was.apply( this, args );

					};

				};
				wrap( 'texStorage2D', ( gl, [ target, levels, internal, w, h ] ) => {

					for ( let l = 0; l < levels; l ++ ) for ( let f = 0; f < ( target === G.TEXTURE_CUBE_MAP ? 6 : 1 ); f ++ ) {

						const texture = of( gl, target );
						const t = held.textures.get( texture ) ?? { levels: new Map() };
						t.levels.set( `${ f }/${ l }`, Math.max( 1, w >> l ) * Math.max( 1, h >> l ) * per( internal ) );
						t.what = `${ w }x${ h }${ target === G.TEXTURE_CUBE_MAP ? ' cube' : '' } ${ internal.toString( 16 ) }${ levels > 1 ? ' mips' : '' }`;
						held.textures.set( texture, t );

					}

				} );
				wrap( 'texStorage3D', ( gl, [ target, levels, internal, w, h, d ] ) => {

					for ( let l = 0; l < levels; l ++ ) put( gl, target, l, internal, Math.max( 1, w >> l ), Math.max( 1, h >> l ), d );

				} );
				wrap( 'texImage2D', ( gl, args ) => {

					const [ target, level, internal ] = args;
					const from = args.length > 6 ? null : args[ 5 ];
					put( gl, target, level, internal, from ? from.videoWidth || from.naturalWidth || from.width : args[ 3 ], from ? from.naturalHeight || from.height : args[ 4 ], 1 );

				} );
				wrap( 'texImage3D', ( gl, [ target, level, internal, w, h, d ] ) => put( gl, target, level, internal, w, h, d ) );
				wrap( 'compressedTexImage2D', ( gl, [ target, level, internal, w, h, , data ] ) => put( gl, target, level, internal, w, h, ( data?.byteLength ?? 0 ) / ( w * h * per( internal ) ) ) );
				wrap( 'generateMipmap', ( gl, [ target ] ) => {

					const t = held.textures.get( of( gl, target ) );
					if ( ! t || t.levels.size > 6 ) return;
					const base = [ ...t.levels.values() ].reduce( ( a, b ) => a + b, 0 );
					t.levels.set( 'mips', base / 3 );
					t.what += ' mips';

				} );
				// (What a texture was filled from: a picture's address, or what kind of thing.)
				wrap( 'texSubImage2D', ( gl, args ) => {

					const from = args.at( - 1 );
					const t = from && args.length < 9 ? held.textures.get( of( gl, args[ 0 ] ) ) : null;
					if ( t ) t.from = String( from.src || from.__src || from.id || from.constructor.name ).replace( location.origin, '' );

				} );
				wrap( 'deleteTexture', ( gl, [ texture ] ) => held.textures.delete( texture ) );
				const buffer = ( gl, target ) => gl.getParameter( { [ G.ARRAY_BUFFER ]: G.ARRAY_BUFFER_BINDING, [ G.ELEMENT_ARRAY_BUFFER ]: G.ELEMENT_ARRAY_BUFFER_BINDING, [ G.UNIFORM_BUFFER ]: G.UNIFORM_BUFFER_BINDING }[ target ] ?? G.ARRAY_BUFFER_BINDING );
				wrap( 'bufferData', ( gl, [ target, data ] ) => held.buffers.set( buffer( gl, target ), typeof data === 'number' ? data : data?.byteLength ?? 0 ) );
				wrap( 'deleteBuffer', ( gl, [ b ] ) => held.buffers.delete( b ) );
				const drawn = samples => ( gl, args ) => {

					const [ , a, b, c, d ] = args;
					const [ internal, w, h, n ] = samples ? [ b, c, d, Math.max( 1, a ) ] : [ a, b, c, 1 ];
					held.render.set( gl.getParameter( G.RENDERBUFFER_BINDING ), { bytes: w * h * n * per( internal ), what: `${ w }x${ h } ${ internal.toString( 16 ) } x${ n }` } );

				};
				wrap( 'renderbufferStorage', drawn( false ) );
				wrap( 'renderbufferStorageMultisample', drawn( true ) );
				wrap( 'deleteRenderbuffer', ( gl, [ r ] ) => held.render.delete( r ) );
				window.__gpuSum = () => {

					const mb = n => Math.round( n / 1e5 ) / 10;
					const textures = [ ...held.textures.values() ].map( t => ( { mb: mb( [ ...t.levels.values() ].reduce( ( a, b ) => a + b, 0 ) ), what: `${ t.what } ${ t.from ?? '' }` } ) ).sort( ( a, b ) => b.mb - a.mb );
					const sum = list => Math.round( list.reduce( ( a, b ) => a + b, 0 ) * 10 ) / 10;
					return { textures: sum( textures.map( t => t.mb ) ), buffers: mb( [ ...held.buffers.values() ].reduce( ( a, b ) => a + b, 0 ) ), render: mb( [ ...held.render.values() ].reduce( ( a, b ) => a + b.bytes, 0 ) ), top: [ ...textures.filter( ( t, i ) => t.mb >= 0.7 || i < 6 ), ...[ ...held.render.values() ].map( r => ( { mb: mb( r.bytes ), what: 'renderbuffer ' + r.what } ) ) ] };

				};

			}

		}, { arm: opts.arm, gpu: opts.gpu, token: TOKEN, check: ROBOT_CHECK } );
		const page = await context.newPage();
		page.on( 'pageerror', err => console.log( 'pageerror', err.message ) );
		if ( ! opts.quiet ) page.on( 'console', m => m.type() === 'error' && ! /404|WebSocket/.test( m.text() ) && console.log( 'console', m.text().slice( 0, 300 ) ) );
		const cdp = await context.newCDPSession( page );
		await cdp.send( 'Network.enable' );
		const net = NETS[ opts.net ];
		if ( net ) await cdp.send( 'Network.emulateNetworkConditions', { offline: false, latency: net.latency, downloadThroughput: net.mbps * 1e6 / 8, uploadThroughput: net.mbps * 1e6 / 8 / 3 } );
		if ( Number( opts.cpu ) > 1 ) await cdp.send( 'Emulation.setCPUThrottlingRate', { rate: Number( opts.cpu ) } );
		const files = new Map();
		let origin = 0;
		cdp.on( 'Network.requestWillBeSent', e => {

			origin ||= e.timestamp;
			files.set( e.requestId, { url: e.request.url.replace( BASE, '' ), start: Math.round( ( e.timestamp - origin ) * 1000 ), bytes: 0 } );

		} );
		cdp.on( 'Network.loadingFinished', e => {

			const file = files.get( e.requestId );
			if ( file ) Object.assign( file, { end: Math.round( ( e.timestamp - origin ) * 1000 ), bytes: e.encodedDataLength } );

		} );
		if ( opts.profile ) {

			await cdp.send( 'Profiler.enable' );
			await cdp.send( 'Profiler.setSamplingInterval', { interval: 500 } );
			await cdp.send( 'Profiler.start' );

		}
		await page.goto( BASE + opts.path, { waitUntil: 'commit' } );
		await page.waitForFunction( arm => window.__marks?.loaded && ( arm === 'galaxy' ? window.__marks.orrery : window.__marks.picture ), opts.arm, { timeout: 240000, polling: 200 } );
		if ( opts.profile ) writeFileSync( opts.profile, JSON.stringify( ( await cdp.send( 'Profiler.stop' ) ).profile ) );
		await page.waitForTimeout( Number( opts.settle ) * 1000 );
		const result = await snapshot( 'start' );
		// --tour: every world of the galaxy view picked, one after another (Mars last), as someone looking round does.
		if ( opts.tour ) {

			const before = files.size;
			const ids = await page.locator( '#orrery .orrery-worlds [data-world]' ).evaluateAll( all => all.map( el => el.dataset.world ) );
			for ( const id of [ ...ids.filter( id => id !== 'mars' ), 'mars' ] ) {

				await page.evaluate( id => document.querySelector( `#orrery .orrery-worlds [data-world="${ id }"]` ).click(), id );
				await page.waitForTimeout( 5000 );

			}

			result.tour = await snapshot( 'tour', before );

		}

		if ( opts.drive ) {

			// Unthrottled from here: the drive's weight is what's asked, not its time.
			const spot = opts.drive;
			const before = files.size;
			const at = await page.evaluate( () => performance.now() );
			await page.evaluate( () => window.drive.orrery.close() );
			await page.evaluate( world => window.drive.setWorld( world ), spot );
			await page.waitForFunction( world => window.drive.world === world, spot, { timeout: 240000 } );
			const turned = await page.evaluate( () => performance.now() );
			await page.evaluate( ( { world } ) => window.drive.dropIn( { world, lat: world === 'moon' ? 20.19 : - 4.59, lon: world === 'moon' ? 30.77 : 137.44, name: 'Test' } ), { world: spot } );
			await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
			const driving = await page.evaluate( () => performance.now() );
			await page.waitForTimeout( 12000 );
			result.drive = { world: spot, turned: Math.round( turned - at ), driving: Math.round( driving - at ), ...await snapshot( 'drive', before ) };

		}

		if ( ! opts.quiet ) print( result );
		else console.log( JSON.stringify( { ...result.marks, requests: result.requests, kb: result.kb } ) );
		return result;

		async function snapshot( name, from = 0 ) {

			const got = await page.evaluate( () => ( { marks: window.__marks, long: window.__long, heap: Math.round( performance.memory.usedJSHeapSize / 1e6 ), gpu: window.__gpuSum?.() ?? null } ) );
			if ( opts.shots ) {

				mkdirSync( opts.shots, { recursive: true } );
				await page.screenshot( { path: join( opts.shots, `${ name }-${ opts.arm }-${ opts.net }-${ run }.png` ) } );

			}

			const list = [ ...files.values() ].slice( from );
			const usable = Math.max( got.marks.loaded, opts.arm === 'galaxy' ? got.marks.orrery ?? 0 : got.marks.picture ?? 0 );
			const until = name === 'start' ? list.filter( f => f.start < usable ) : list;
			return { ...got.marks, ...got, usable, requests: until.length, kb: Math.round( until.reduce( ( a, f ) => a + f.bytes, 0 ) / 1024 ), list };

		}

	} finally {

		await browser.close();

	}

}

function print( r, name = `start, ${ opts.arm } half, ${ opts.net }` ) {

	console.log( `== ${ name }` );
	console.log( 'marks (ms)', r.marks, 'usable', r.usable, '| requests', r.requests, '| KB', r.kb, '| heap MB', r.heap );
	console.log( 'long tasks (start, ms)', r.long.filter( ( [ , ms ] ) => ms > 100 ).map( l => l.join( '+' ) ).join( '  ' ), '| total', r.long.reduce( ( a, [ , ms ] ) => a + ms, 0 ) );
	for ( const f of r.list ) console.log( String( f.start ).padStart( 7 ), String( f.end ?? '-' ).padStart( 7 ), String( Math.round( f.bytes / 1024 ) ).padStart( 6 ), 'KB ', f.url.slice( 0, 90 ) );
	if ( r.gpu ) {

		console.log( 'GPU MB: textures', r.gpu.textures, 'buffers', r.gpu.buffers, 'renderbuffers', r.gpu.render );
		for ( const t of r.gpu.top ) console.log( '  ', t.mb, t.what );

	}
	if ( r.tour ) print( r.tour, 'every world picked' );
	if ( r.drive ) {

		console.log( `turned to ${ r.drive.world } in ${ r.drive.turned } ms, driving by ${ r.drive.driving } ms` );
		print( { ...r.drive, drive: null }, `a ${ r.drive.world } drive` );

	}

}

function send( req, res, status, type, body, headers, key = null ) {

	const out = { 'content-type': type, 'access-control-allow-origin': '*', ...headers };
	if ( PACKED.test( type ) && body.length > 50 && /br/.test( req.headers[ 'accept-encoding' ] ?? '' ) ) {

		const id = key ?? body.toString();
		if ( ! packed.has( id ) ) packed.set( id, brotliCompressSync( body, { params: { [ constants.BROTLI_PARAM_QUALITY ]: 5 } } ) );
		body = packed.get( id );
		out[ 'content-encoding' ] = 'br';

	}

	out[ 'content-length' ] = body.length;
	res.writeHead( status, out );
	res.end( body );

}

// drive/public/_headers, as Workers static assets read it (* for anything, :name for one folder or file).
function headerRules() {

	const list = [];
	const file = join( DIST, '_headers' );
	for ( const line of existsSync( file ) ? readFileSync( file, 'utf8' ).split( '\n' ) : [] ) {

		if ( /^\//.test( line ) ) list.push( { path: line.trim(), headers: {} } );
		else if ( /^\s+\S+:/.test( line ) ) {

			const [ , name, value ] = /^\s+([^:]+):\s*(.*)$/.exec( line );
			list.at( - 1 ).headers[ name.toLowerCase() ] = value;

		}

	}

	for ( const rule of list ) rule.match = new RegExp( `^${ rule.path.replace( /[.+?^$()[\]{}|\\]/g, '\\$&' ).replace( /\*/g, '.*' ).replace( /:[a-z]\w*/gi, '[^/]+' ) }$` );
	return path => Object.assign( {}, ...list.filter( rule => rule.match.test( path ) ).map( rule => rule.headers ) );

}

// A certificate for this run alone (HTTP/2 needs one in a browser).
function selfSigned() {

	const folder = mkdtempSync( join( tmpdir(), 'phone-load-' ) );
	try {

		const made = spawnSync( 'openssl', [ 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=127.0.0.1', '-keyout', join( folder, 'key.pem' ), '-out', join( folder, 'cert.pem' ) ] );
		if ( made.status !== 0 ) throw new Error( `openssl: ${ made.stderr }` );
		return { key: readFileSync( join( folder, 'key.pem' ) ), cert: readFileSync( join( folder, 'cert.pem' ) ) };

	} finally {

		rmSync( folder, { recursive: true } );

	}

}
