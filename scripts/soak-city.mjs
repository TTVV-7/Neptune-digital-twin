// A long rough play of City Drive by a bot, to find what breaks it: every script error, a frame loop
// that stops, a ride whose numbers go bad, one that ends up under the ground.
//   node scripts/soak-city.mjs <spot,spot...> [seconds a spot]
// Nothing is drawn (the pictures aren't what's looked at, and drawing in software is slow), so an hour
// of driving is minutes here. The map's tiles are kept in CITY_TILE_CACHE as shots-city-looks.mjs's.
// FROM=13000 with it: put down that many m along first (- for the other way).
// ROAD=1: along a famous road (wonders.js: `drive`) from its start instead, as a driver would, and how that went.
// PHONE=1 for a phone's page, PORT (default 5311), REPO=<folder> another checkout, SEED for the bot.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const REPO = resolve( process.env.REPO ?? join( dirname( fileURLToPath( import.meta.url ) ), '..' ) );
const PORT = Number( process.env.PORT ) || 5311;
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
const PHONE = process.env.PHONE === '1';
const SPOTS = {
	vancouver: 'city=vancouver',
	timessquare: 'place=40.75765,-73.98577&name=Times%20Square&go=1',
	newyork: 'place=40.71278,-74.00597&name=New%20York&go=1',
	goldengate: 'place=37.81990,-122.47830&name=Golden%20Gate&go=1',
	grandcanyon: 'place=36.07080,-112.15374&name=Grand%20Canyon&go=1',
	monaco: 'place=43.73658,7.42144&name=Monaco&go=1',
	arc: 'place=48.87380,2.29620&name=Arc%20de%20Triomphe&go=1',
	sydney: 'place=-33.85230,151.21080&name=Sydney&go=1',
	london: 'place=51.50074,-0.12462&name=London&go=1',
	stelvio: 'place=46.533509,10.481822&name=Stelvio&go=1',
	bigsur: 'place=36.369475,-121.90188&name=Big%20Sur&go=1',
	amalfi: 'place=40.61394,14.55366&name=Furore&go=1',
	nordschleife: 'place=50.339892,6.955393&name=Nordschleife&go=1',
	spa: 'place=50.4436,5.96558&name=Spa&go=1',
	venice: 'place=45.43710,12.33260&name=Venice&go=1',
	village: 'place=46.02070,7.74910&name=Zermatt&go=1',
	desert: 'place=24.50000,15.00000&name=Sahara&go=1',
	ocean: 'place=30.00000,-40.00000&name=Atlantic&go=1',
	tokyo: 'place=35.65950,139.70050&name=Shibuya&go=1',
	suburb: 'place=41.78550,-88.14700&name=Naperville&go=1',
};
// (A spot of your own: name@latitude:longitude.)
for ( const spot of ( process.argv[ 2 ] ?? '' ).split( ',' ) ) if ( spot.includes( '@' ) ) SPOTS[ spot ] = `place=${ spot.split( '@' )[ 1 ].replace( ':', ',' ) }&name=${ spot.split( '@' )[ 0 ] }&go=1`;
const names = ( process.argv[ 2 ] ?? Object.keys( SPOTS ).join() ).split( ',' ), seconds = Number( process.argv[ 3 ] ) || 120;
mkdirSync( CACHE, { recursive: true } );
const vite = spawn( process.execPath, [ join( REPO, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: REPO, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( REPO, 'node_modules', `.vite-soak-${ PORT }` ) } } );
await new Promise( ( done, fail ) => { vite.stdout.on( 'data', d => String( d ).includes( String( PORT ) ) && done() ); vite.on( 'exit', () => fail( new Error( 'no dev server' ) ) ); } );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc' ] } );
let bad = 0;

// The bot, in the page: a turn of `seconds`, its answer { frames, notes }.
function bot( { seconds, seed, travel } ) {

	const random = () => { seed = ( seed * 1664525 + 1013904223 ) >>> 0; return seed / 4294967296; };
	const { cityDrive: c } = window, { driver, renderer, camera } = c;
	const notes = {}, note = ( what, more = '' ) => { ( notes[ what ] ??= { times: 0, first: more, at: Math.round( performance.now() - began ) } ).times ++; };
	const began = performance.now();
	let frames = 0, last = performance.now(), doing = 'start';
	const count = () => { frames ++; last = performance.now(); };
	renderer.render = count;
	if ( c.look ) c.look.render = count;
	const held = new Set();
	const key = ( code, down ) => { if ( down === held.has( code ) ) return; down ? held.add( code ) : held.delete( code ); window.dispatchEvent( new KeyboardEvent( down ? 'keydown' : 'keyup', { code, key: code, bubbles: true } ) ); };
	const tap = code => { window.dispatchEvent( new KeyboardEvent( 'keydown', { code, key: code, bubbles: true } ) ); window.dispatchEvent( new KeyboardEvent( 'keyup', { code, key: code, bubbles: true } ) ); };
	const size = c.city.data.size, click = s => document.querySelector( s )?.click();
	// TRAVEL=1: a long way in a straight line, as a plane at 80 m/s, to see that what's left behind is let go.
	const acts = travel ? [ [ 'on', () => { if ( ! driver.aircraft?.on ) tap( 'KeyF' ); } ] ] : [
		[ 'far spot', () => c.driveAt( ( random() - 0.5 ) * size[ 0 ] * 0.95, ( random() - 0.5 ) * size[ 1 ] * 0.95, random() * 360 ) ],
		[ 'edge', () => c.driveAt( ( random() < 0.5 ? - 1 : 1 ) * size[ 0 ] * 0.49, ( random() - 0.5 ) * size[ 1 ] * 0.9, random() * 360 ) ],
		[ 'plane', () => tap( 'KeyF' ) ], [ 'plane', () => tap( 'KeyF' ) ], [ 'plane', () => tap( 'KeyT' ) ],
		[ 'walk', () => tap( 'KeyG' ) ], [ 'walk', () => tap( 'KeyG' ) ], [ 'reset', () => tap( 'KeyR' ) ], [ 'weather', () => tap( 'KeyN' ) ], [ 'time', () => tap( 'KeyL' ) ],
		[ 'map', () => { tap( 'KeyM' ); setTimeout( () => tap( 'KeyM' ), 300 ); } ], [ 'horn', () => tap( 'KeyH' ) ],
		[ 'police', () => c.chase.heat( 3000 ) ], [ 'camera', () => tap( 'KeyC' ) ], [ 'music', () => tap( 'KeyV' ) ],
		[ 'menu', () => { tap( 'Escape' ); setTimeout( () => { if ( ! document.getElementById( 'menu' ).hidden ) click( '#resume' ); }, 250 ); } ],
		[ 'swap ride', () => { const s = document.getElementById( 'ride' ); s.selectedIndex = Math.floor( random() * s.options.length ); s.dispatchEvent( new Event( 'change' ) ); return c.driveAt( driver.east || 0, driver.north || 0, 0 ); } ],
		[ 'resize', () => window.dispatchEvent( new Event( 'resize' ) ) ],
	];
	return new Promise( done => {

		let steer = 0, act = performance.now() + 4000, under = 0, menuFor = 0;
		const beat = setInterval( () => {

			const now = performance.now();
			if ( now - began > seconds * 1000 ) { clearInterval( beat ); for ( const code of [ ...held ] ) key( code, false ); return done( { frames, notes, at: [ driver.east, driver.north, driver.y ].map( v => Math.round( v ) ), heap: Math.round( ( performance.memory?.usedJSHeapSize ?? 0 ) / 1048576 ) } ); }
			if ( now - last > 6000 ) { note( `no frame for 6 s after "${ doing }"` ); last = now; }
			for ( const name of [ 'east', 'north', 'y', 'speed', 'vy', 'heading' ] ) if ( driver.active && ! Number.isFinite( driver[ name ] ) ) note( `driver.${ name } is ${ driver[ name ] } after "${ doing }"` );
			if ( ! [ ...camera.position ].every( Number.isFinite ) ) note( `the camera's gone after "${ doing }"` );
			if ( driver.active && driver.grounded ) {

				const land = c.city.heightAt( driver.east, driver.north );
				under = land - driver.y > 6 ? under + 1 : 0;
				if ( under === 10 ) note( `under the ground after "${ doing }"`, `${ [ driver.east, driver.north, driver.y, land ].map( v => v?.toFixed( 1 ) ) }` );

			}
			if ( driver.active && driver.y < - 60 ) note( `fallen away after "${ doing }"`, `${ [ driver.east, driver.north, driver.y ].map( v => v?.toFixed( 1 ) ) }` );
			if ( travel && driver.active ) { driver.east += 8; driver.y = Math.max( driver.y, ( c.city.heightAt( driver.east, driver.north ) ?? 0 ) + 120 ); }
			menuFor = document.getElementById( 'menu' ).hidden ? 0 : menuFor + 1;
			if ( menuFor > 12 ) { if ( ! document.getElementById( 'resume' ).hidden ) click( '#resume' ); else click( '#go' ); menuFor = 0; }
			key( 'KeyW', random() < 0.93 ); key( 'KeyS', ! held.has( 'KeyW' ) );
			if ( random() < 0.2 ) steer = Math.floor( random() * 3 ) - 1;
			key( 'KeyA', steer < 0 ); key( 'KeyD', steer > 0 ); key( 'Space', random() < 0.2 ); key( 'ShiftLeft', random() < 0.4 );
			if ( now > act ) {

				const [ name, run ] = acts[ Math.floor( random() * acts.length ) ];
				doing = name; act = now + 1200 + random() * 3500;
				try { Promise.resolve( run() ).catch( err => note( `"${ name }" failed: ${ err?.message }`, String( err?.stack ).slice( 0, 500 ) ) ); } catch ( err ) { note( `"${ name }" threw: ${ err?.message }`, String( err?.stack ).slice( 0, 500 ) ); }

			}

		}, 100 );

	} );

}

// A driver on a famous road: keeps to its line, and says how far it went, how far off it came, how it sat on it, and what stopped it.
async function along( { seconds, from } ) {

	const { layRoad, driveRoad } = await import( '/src/drive-app/city/drive-roads.js' ), { wonderOf } = await import( '/src/drive-app/city/wonders.js' );
	const { cityDrive: c } = window, { driver, renderer } = c, { data } = c.city, wonder = wonderOf( data.wonder );
	const road = await driveRoad( wonder, path => fetch( path ).then( res => res.arrayBuffer() ) ), laid = layRoad( road, wonder, data.origin, data.cos ), n = road.count;
	let frames = 0;
	renderer.render = () => { frames ++; };
	if ( c.look ) c.look.render = renderer.render;
	// (The whole of it, from above: is what's driven on where its surface is?)
	const notes = {}, note = ( what, more ) => { ( notes[ what ] ??= { times: 0, first: more } ).times ++; };
	let began = performance.now();
	for ( let i = 0; i < n; i ++ ) { const y = c.groundAt( laid.x[ i ], laid.y[ i ], road.high[ i ] + 2.5 )?.y; if ( y === undefined || Math.abs( y - road.high[ i ] ) > 0.12 ) note( 'its surface is not where it should be', `${ road.along[ i ] } m along: ${ y } for ${ road.high[ i ] }` ); }
	if ( from ) {

		// (Put there from the first square, as one who has driven: the squares round it are the ones that load past its edge.)
		const put = k => { const j = Math.min( n - 1, Math.max( 0, k + Math.sign( from ) ) ); Object.assign( driver, { east: laid.x[ k ], north: laid.y[ k ], y: road.high[ k ] + 0.3, speed: 0, vy: 0, heading: Math.atan2( laid.x[ j ] - laid.x[ k ], laid.y[ j ] - laid.y[ k ] ) * 180 / Math.PI } ); };
		const to = Math.max( 0, road.along.findIndex( v => v >= Math.abs( from ) ) ), pause = ms => new Promise( next => setTimeout( next, ms ) );
		for ( let k = laid.near( driver.east, driver.north, 400 ).i; k !== to; k += Math.sign( to - k ) ) { put( k ); await pause( 12 ); }
		for ( let t = 0; t < 200; t ++ ) { put( to ); await pause( 100 ); }

	}
	const { Vector3 } = await import( '/@id/three' );
	// What stands in front of it, by name (the scene's x is west, its z north).
	const inFront = () => {

		const a = driver.heading * Math.PI / 180, found = new Set();
		for ( const up of [ 0.3, 0.8, 1.6 ] ) for ( const side of [ - 1, 0, 1 ] ) {

			const hit = driver.cast( new Vector3( - driver.east - side * Math.cos( a ), driver.y + up, driver.north - side * Math.sin( a ) ), new Vector3( - Math.sin( a ), 0, Math.cos( a ) ), 9 ), names = [];
			for ( let o = hit?.object; o && o !== c.scene; o = o.parent ) names.push( o.name || o.type );
			if ( hit ) found.add( `${ names.join( ' < ' ) } ${ hit.distance.toFixed( 1 ) } m at ${ [ - hit.point.x, hit.point.z, hit.point.y ].map( v => v.toFixed( 1 ) ) }` );

		}
		return [ ...found ].join( '; ' );

	};
	const held = new Set(), key = ( code, down ) => { if ( down === held.has( code ) ) return; down ? held.add( code ) : held.delete( code ); window.dispatchEvent( new KeyboardEvent( down ? 'keydown' : 'keyup', { code, key: code, bubbles: true } ) ); };
	began = performance.now();
	return new Promise( done => {

		let went = 0, last = null, off = 0, stuck = 0, fast = 0, way = 0, high = 0, low = 0, out = false, hits = 0, was = 0, back = 0;
		const beat = setInterval( () => {

			if ( performance.now() - began > seconds * 1000 ) { clearInterval( beat ); for ( const code of [ ...held ] ) key( code, false ); return done( { frames, notes, went: Math.round( went ), furthestOff: + off.toFixed( 1 ), topSpeed: Math.round( fast * 3.6 ), above: + high.toFixed( 2 ), below: + low.toFixed( 2 ), at: Math.round( road.along[ last?.i ?? 0 ] ) } ); }
			if ( was - Math.abs( driver.speed ) > 4 ) hits ++;
			was = Math.abs( driver.speed );
			const s = laid.near( driver.east, driver.north, 60 );
			if ( ! s ) { note( 'lost the road', `${ driver.east }, ${ driver.north }` ); return; }
			const heading = driver.heading * Math.PI / 180;
			if ( ! way ) { const j = ( s.i + 1 ) % n; way = ( laid.x[ j ] - laid.x[ s.i ] ) * Math.sin( heading ) + ( laid.y[ j ] - laid.y[ s.i ] ) * Math.cos( heading ) >= 0 ? 1 : - 1; }
			if ( last && Math.abs( road.along[ s.i ] - road.along[ last.i ] ) < 200 ) went += Math.abs( road.along[ s.i ] - road.along[ last.i ] );
			// (Past its rail or wall.)
			const past = s.d > road.half[ s.i ] + ( s.left ? road.left : road.right )[ s.i ] + 2.2;
			if ( past && ! out ) note( 'went off it', `${ Math.round( road.along[ s.i ] ) } m along at ${ Math.round( Math.abs( driver.speed ) * 3.6 ) } km/h, ${ s.left ? 'left' : 'right' }, ${ ( driver.y - road.high[ s.i ] ).toFixed( 1 ) } m over it, ${ driver.grounded ? 'on the ground' : 'in the air' }, had hit ${ hits }` );
			out = past;
			last = s; off = Math.max( off, s.d - road.half[ s.i ] ); fast = Math.max( fast, Math.abs( driver.speed ) );
			const over = driver.y - laid.heightAt( driver.east, driver.north );
			if ( s.d < road.half[ s.i ] && driver.grounded ) { high = Math.max( high, over ); low = Math.min( low, over ); }
			// Where it's looking, and how slow the bends in sight make it.
			const speed = Math.abs( driver.speed ), ahead = 5 + speed * 0.55; let k = s.i, gone = 0, most = 60, aim = null;
			for ( let steps = 0; gone < 25 + speed * speed / 6 && steps < 120; steps ++ ) { const j = ( k + way + n ) % n; if ( ! road.loop && ( k + way < 0 || k + way >= n ) ) break; gone += Math.hypot( laid.x[ j ] - laid.x[ k ], laid.y[ j ] - laid.y[ k ] ); k = j; if ( ! aim && gone > ahead ) aim = k; most = Math.min( most, Math.sqrt( Math.min( 3600, 6 / Math.max( 0.0015, Math.abs( road.turn[ k ] ) ) ) + 2 * 3 * gone ) ); }
			if ( aim === null ) { note( 'came to its end', '' ); most = 0; aim = k; }
			const to = Math.atan2( laid.x[ aim ] - driver.east, laid.y[ aim ] - driver.north ), turn = Math.atan2( Math.sin( to - heading ), Math.cos( to - heading ) );
			key( 'KeyA', turn < - 0.035 ); key( 'KeyD', turn > 0.035 ); key( 'KeyW', ! back && speed < most ); key( 'KeyS', back > 0 || speed > most + 2 );
			// (Backs off from what stopped it, as anyone would, and tries again.)
			back = Math.max( 0, back - 1 );
			stuck = ! back && speed < 1 && most > 3 ? stuck + 1 : 0;
			if ( stuck === 60 ) back = 40;
			if ( stuck === 60 ) note( 'stopped by something', `${ road.along[ s.i ] } m along, ${ s.d.toFixed( 1 ) } m off its middle, at ${ [ driver.east, driver.north, driver.y ].map( v => v.toFixed( 1 ) ) }, road ${ road.high[ s.i ] }; in front: ${ inFront() }` );

		}, 50 );

	} );

}

for ( const name of names ) {

	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true } : { viewport: { width: 1000, height: 600 } } );
	const page = await context.newPage(), said = new Map();
	const hear = text => { const was = said.get( text ); said.set( text, ( was ?? 0 ) + 1 ); };
	page.on( 'pageerror', e => hear( `ERROR ${ e.stack ?? e }`.slice( 0, 900 ) ) );
	page.on( 'crash', () => hear( 'PAGE CRASHED' ) );
	page.on( 'console', m => { if ( /error|warning/.test( m.type() ) && ! /\/api\/|GL Driver Message|status of 404|ERR_FAILED/.test( m.text() + m.location().url ) ) hear( `${ m.type() } ${ m.text() }`.slice( 0, 500 ) ); } );
	await page.route( u => ! u.href.startsWith( `http://localhost:${ PORT }` ) || /cities\/ready/.test( u.href ), async route => {

		const request = route.request(), ready = /cities\/ready\/.*$/.exec( request.url() )?.[ 0 ], url = ready ? `https://worlddrive.app/${ ready }` : request.url();
		if ( ! ready && ! /overturemaps-extras|elevation-tiles-prod/.test( url ) ) return route.abort();
		const file = join( CACHE, createHash( 'sha1' ).update( `${ url } ${ request.headers().range ?? '' }` ).digest( 'hex' ) );
		if ( ! existsSync( file + '.json' ) ) for ( let tries = 0; ; tries ++ ) try {

			const res = await route.fetch( { url, timeout: 60000 } );
			if ( res.status() >= 500 ) throw new Error( `status ${ res.status() }` );
			writeFileSync( file, await res.body() );
			writeFileSync( file + '.json', JSON.stringify( { status: res.status(), headers: res.headers() } ) );
			break;

		} catch ( err ) { if ( tries >= 3 ) return route.abort(); }
		const { status, headers } = JSON.parse( readFileSync( file + '.json' ) );
		delete headers[ 'content-encoding' ];
		await route.fulfill( { status, headers: { ...headers, 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' }, body: readFileSync( file ) } );

	} );
	const began = Date.now();
	let answer = null;
	try {

		// (Not drawn while it opens either: the page's own renderer, from the start.)
		await page.goto( `http://localhost:${ PORT }/city/?${ SPOTS[ name ] ?? name }&quality=high` );
		await page.waitForFunction( () => window.cityDrive && ( window.cityDrive.driver.active || ! document.getElementById( 'menu' ).hidden ), null, { timeout: 400000 } );
		const opened = Math.round( ( Date.now() - began ) / 1000 );
		const drives = await page.evaluate( () => ( { driving: window.cityDrive.driver.active, city: !! window.cityDrive.city, blurb: document.getElementById( 'blurb' ).textContent, path: location.pathname } ) );
		console.log( `\n== ${ name }: open in ${ opened } s, ${ JSON.stringify( drives ) }` );
		if ( drives.city ) {

			if ( ! drives.driving ) await page.evaluate( () => window.cityDrive.drive() );
			const cdp = await context.newCDPSession( page ), sizes = [];
			// Memory as it goes, MB: the page's own data (objects and arrays), then shapes and pictures on the graphics card.
			const weigh = async () => {

				await cdp.send( 'HeapProfiler.collectGarbage' );
				const { usedSize, backingStorageSize = 0 } = await cdp.send( 'Runtime.getHeapUsage' );
				const { geometries, textures } = await page.evaluate( () => ( { ...window.cityDrive.renderer.info.memory } ) );
				sizes.push( `${ Math.round( usedSize / 1048576 ) }+${ Math.round( backingStorageSize / 1048576 ) } MB, ${ geometries } shapes, ${ textures } pictures, ${ await page.evaluate( () => `${ window.cityDrive.outskirts?.ready.length ?? 0 } squares` ) }` );

			};
			const playing = page.evaluate( process.env.ROAD === '1' ? along : bot, { seconds, seed: Number( process.env.SEED ) || 7, travel: process.env.TRAVEL === '1', from: Number( process.env.FROM ) || 0 } );
			let over = false;
			playing.finally( () => { over = true; } ).catch( () => {} );
			while ( ! over ) { await weigh().catch( () => {} ); for ( let i = 0; i < 20 && ! over; i ++ ) await new Promise( done => setTimeout( done, 1000 ) ); }
			answer = await playing;
			if ( process.env.PARTS === '1' ) console.log( '   parts, MB:', await page.evaluate( () => {

				// Every array the scene's shapes hold, counted once, by the mesh's name and where it is.
				const seen = new Set(), sums = {}, add = ( where, name, array ) => { if ( ! array?.buffer || seen.has( array.buffer ) ) return; seen.add( array.buffer ); const key = `${ where }/${ name }`; sums[ key ] = ( sums[ key ] ?? 0 ) + array.buffer.byteLength; };
				const walk = ( root, where ) => root?.traverse( o => {

					const g = o.geometry;
					if ( g ) { for ( const [ name, a ] of Object.entries( g.attributes ) ) add( where, `${ o.name || o.parent?.name }.${ name }`, a.array ?? a.data?.array ); add( where, `${ o.name || o.parent?.name }.index`, g.index?.array ); for ( const r of g.boundsTree?._roots ?? [] ) add( where, 'bvh', { buffer: r } ); }
					if ( o.instanceMatrix ) { add( where, `${ o.name || o.parent?.name }.copies`, o.instanceMatrix.array ); add( where, `${ o.name || o.parent?.name }.copies`, o.instanceColor?.array ); }

				} );
				for ( const t of window.cityDrive.outskirts?.ready ?? [] ) walk( t.group, `${ t.i },${ t.j }` );
				walk( window.cityDrive.city.group, 'first' ); walk( window.cityDrive.scene, 'rest' );
				const by = {};
				for ( const [ key, bytes ] of Object.entries( sums ) ) { const where = key.split( '/' )[ 0 ]; by[ where ] = ( by[ where ] ?? 0 ) + bytes; }
				return JSON.stringify( { by: Object.fromEntries( Object.entries( by ).map( ( [ k, v ] ) => [ k, Math.round( v / 1048576 ) ] ) ), top: Object.entries( sums ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, 45 ).map( ( [ k, v ] ) => `${ k } ${ ( v / 1048576 ).toFixed( 1 ) }` ) }, null, 1 );

			} ) );
			console.log( `   memory: ${ sizes.join( ' | ' ) }` );

		} else bad ++;

	} catch ( err ) { hear( `BOT ${ String( err ).slice( 0, 600 ) }` ); }
	if ( answer ) console.log( answer.went === undefined ? `   ${ answer.frames } frames, ended at ${ answer.at }, heap ${ answer.heap } MB` : `   ${ JSON.stringify( { ...answer, notes: undefined } ) }` );
	for ( const [ what, { times, first, at } ] of Object.entries( answer?.notes ?? {} ) ) { bad ++; console.log( `   ! ${ what } (${ times }x, first${ at === undefined ? '' : ` at ${ at } ms` }) ${ first }` ); }
	for ( const [ text, times ] of said ) { if ( /^ERROR|CRASH|^BOT/.test( text ) ) bad ++; console.log( `   ${ times }x ${ text }` ); }
	await context.close().catch( () => {} );

}

await browser.close();
vite.kill();
process.exit( bad ? 1 : 0 );
