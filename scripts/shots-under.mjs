// Looks at what's under a place in City Drive, and drives through it:
//   node scripts/shots-under.mjs <out folder> "<query>" [road,rail,stair,hall,mouth,park,train,drive...]
// The query is the page's own (place=49.2830,-123.0310, or city=vancouver). For each kind asked for:
// the ride put down in the longest of that kind, a picture; `drive` drives the longest road tunnel
// from its ramp to the far end and says how it went. PORT, PHONE=1, HALF, TIME, QUERY as shots-city-looks.mjs.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const REPO = resolve( process.env.REPO ?? '.' ), PORT = Number( process.env.PORT ) || 5311, PHONE = process.env.PHONE === '1';
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
const [ , , out, query, kinds = 'road' ] = process.argv;
mkdirSync( out, { recursive: true } );
mkdirSync( CACHE, { recursive: true } );
const vite = spawn( process.execPath, [ join( REPO, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: REPO, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( REPO, 'node_modules', `.vite-under-${ PORT }` ) } } );
process.on( 'exit', () => vite.kill() );
await new Promise( ( done, fail ) => { vite.stdout.on( 'data', d => String( d ).includes( String( PORT ) ) && done() ); vite.on( 'exit', () => fail( new Error( 'no dev server' ) ) ); } );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const context = await browser.newContext( PHONE ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } } );
const page = await context.newPage();
page.on( 'pageerror', e => console.log( 'PAGE ERROR', String( e?.stack ?? e ).slice( 0, 900 ) ) );
page.on( 'console', m => { if ( m.type() === 'error' || /City Drive: (no|a part)|shader|Shader/.test( m.text() ) ) console.log( m.type(), m.text().slice( 0, 900 ) ); } );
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
await page.goto( `http://localhost:${ PORT }/city/?${ query }&warmup=0&quality=${ PHONE ? 'low' : 'high' }&outskirts=0&ready=0&half=${ process.env.HALF ?? 480 }&time=${ process.env.TIME ?? 14.9 }&${ process.env.QUERY ?? '' }`, { timeout: 120000 } );
await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'go' ).disabled, null, { timeout: 600000 } );
await page.evaluate( async () => { await window.cityDrive.drive(); document.head.append( Object.assign( document.createElement( 'style' ), { textContent: '#menu, #credit, #side, #coach { visibility: hidden !important }' } ) ); } );
said( await page.evaluate( () => JSON.stringify( { tubes: window.cityDrive.city.under.count, openings: window.cityDrive.city.under.openings.length, kinds: window.cityDrive.city.under.tubes.reduce( ( s, t ) => ( s[ t.kind ] = ( s[ t.kind ] ?? 0 ) + 1, s ), {} ), points: [ ...window.cityDrive.city.under.group.children, ...window.cityDrive.city.under.cover.children ].reduce( ( s, m ) => s + ( m.geometry?.attributes.position.count ?? 0 ), 0 ) } ) ) );
// The ride put down in a tube, d m along it (its share, if under 1), looking its way (or back).
const put = ( kind, share, back = false, pick = 0 ) => page.evaluate( ( { kind, share, back, pick } ) => {

	const { driver, city } = window.cityDrive;
	const stand = ( e, n, y, heading ) => { Object.assign( driver, { east: e, north: n, y: y + 0.3, vy: 0, speed: 0, heading: heading * 180 / Math.PI, cameraCut: true } ); driver.setVelocity?.( 0, 0 ); };
	// ( at:<east>:<north>:<heading, degrees>: anywhere on the ground. )
	if ( kind === 'at' ) { stand( share, Number( back ), city.heightAt( share, Number( back ) ) + 0.5, pick * Math.PI / 180 ); return { at: [ driver.east, driver.north, driver.y ].map( Math.round ) }; }
	// ( mouth: on the street before the way into the which-th longest tunnel, looking down its ramp. )
	if ( kind === 'mouth' ) {

		const t = city.under.tubes.filter( t => t.kind === 'road' && ! t.open ).sort( ( a, b ) => b.along.at( - 1 ) - a.along.at( - 1 ) )[ pick ], p = back ? t.points.at( - 1 ) : t.points[ 0 ], q = back ? t.points.at( - 6 ) : t.points[ 5 ], l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), ux = ( q[ 0 ] - p[ 0 ] ) / l, uy = ( q[ 1 ] - p[ 1 ] ) / l;
		const r = city.under.tubes.filter( o => o.open && o.kind === 'road' ).map( o => { const a = o.points[ 0 ], b = o.points.at( - 1 ), da = Math.hypot( a[ 0 ] - p[ 0 ], a[ 1 ] - p[ 1 ] ), db = Math.hypot( b[ 0 ] - p[ 0 ], b[ 1 ] - p[ 1 ] ); return [ Math.min( da, db ), da < db ? o.points : [ ...o.points ].reverse() ]; } ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] )[ 0 ];
		if ( r && r[ 0 ] < 4 ) { const k = Math.min( r[ 1 ].length - 1, Math.max( 1, Math.round( share * ( r[ 1 ].length - 1 ) ) ) ), a = r[ 1 ][ k ], b = r[ 1 ][ k - 1 ]; stand( a[ 0 ], a[ 1 ], a[ 2 ], Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) ); } else stand( p[ 0 ] - ux * 18, p[ 1 ] - uy * 18, city.heightAt( p[ 0 ] - ux * 18, p[ 1 ] - uy * 18 ), Math.atan2( ux, uy ) );
		return { ramp: r?.[ 1 ].length, at: [ driver.east, driver.north, driver.y ].map( Math.round ) };

	}

	// ( park: the which-th car park, at its way in; with a share of 1 in its hall, with 2 by the way down to P2. )
	if ( kind === 'park' ) {

		const spots = city.parking.parkades.spots, p = spots.filter( p => share < 2 || p.well )[ pick ];
		if ( ! p ) return null;
		if ( share < 1 ) stand( p.out[ 0 ], p.out[ 1 ], p.ground, p.heading );
		else if ( share < 2 ) stand( p.hall[ 0 ], p.hall[ 1 ], p.floor, p.heading + ( back ? Math.PI : 0 ) );
		else { const [ a, b ] = p.well, down = share > 2; stand( ...( down ? b : a ), down ? p.levels[ 1 ] : p.floor, Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) + ( down ? Math.PI : 0 ) ); }
		return { of: spots.length, two: spots.filter( p => p.well ).length, levels: p.levels, at: [ driver.east, driver.north, driver.y ].map( Math.round ) };

	}

	// ( train: in a station, a train at its platform. )
	if ( kind === 'train' ) {

		const { run, lines } = city.metro, line = lines.filter( l => l.stops.length )[ pick ], d = line.stops[ Math.min( line.stops.length - 1, Math.floor( share * line.stops.length ) ) ], train = run.trains.find( t => t.line === line );
		let i = 0;
		while ( i < line.along.length - 2 && line.along[ i + 1 ] < d - 26 ) i ++;
		const a = line.points[ i ], b = line.points[ i + 1 ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), ux = ( b[ 0 ] - a[ 0 ] ) / l, uy = ( b[ 1 ] - a[ 1 ] ) / l;
		Object.assign( train, { front: Math.min( line.long, d + run.whole / 2 ), wait: 60, speed: 0, done: line.stops.indexOf( d ) } );
		const side = [ 3.6, - 3.6 ].find( o => { const z = city.under.zone( a[ 0 ] - uy * o, a[ 1 ] + ux * o, a[ 2 ] + 1 ); return z?.kind === 'hall' && Math.abs( o ) < 9; } ) ?? 3.6;
		stand( a[ 0 ] - uy * side, a[ 1 ] + ux * side, a[ 2 ] + 1, Math.atan2( ux, uy ) );
		return { trains: run.trains.length, stops: line.stops.length, at: [ driver.east, driver.north, driver.y ].map( Math.round ) };

	}

	const tubes = city.under.tubes.filter( t => t.kind === kind && ( ! t.open ) ).sort( ( a, b ) => b.along.at( - 1 ) - a.along.at( - 1 ) ), t = tubes[ pick ];
	if ( ! t ) return null;
	const whole = t.along.at( - 1 ), d = Math.abs( share ) <= 1 ? share * whole : share;
	let i = 0;
	while ( i < t.along.length - 2 && t.along[ i + 1 ] < d ) i ++;
	const a = t.points[ i ], b = t.points[ i + 1 ], f = ( d - t.along[ i ] ) / ( t.along[ i + 1 ] - t.along[ i ] ), s = back ? - 1 : 1;
	const over = kind === 'road' && t.width > 5 ? t.width / 4 * s : 0, n = t.sides[ i ];
	Object.assign( driver, { east: a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * f - n[ 0 ] * over, north: a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * f - n[ 1 ] * over, y: a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * f + 0.3, vy: 0, speed: 0, heading: Math.atan2( ( b[ 0 ] - a[ 0 ] ) * s, ( b[ 1 ] - a[ 1 ] ) * s ) * 180 / Math.PI, cameraCut: true } );
	driver.setVelocity?.( 0, 0 );
	return { name: t.name, whole: Math.round( whole ), at: [ driver.east, driver.north, driver.y ].map( Math.round ), out: Math.round( t.out[ i ] ), roofed: t.roofed[ i ] };

}, { kind, share, back, pick } );
const settle = ( frames = 12 ) => page.evaluate( frames => new Promise( done => { const r = window.cityDrive.renderer, start = r.info.render.frame; const tick = () => r.info.render.frame >= start + frames ? done() : requestAnimationFrame( tick ); tick(); } ), frames );
const where = () => page.evaluate( () => { const { driver: d, below, renderer: r, camera } = window.cityDrive, z = below.state.zone; return { y: + d.y.toFixed( 2 ), grounded: d.grounded, zone: z && { ...z, out: Math.round( z.out ) }, dark: + below.state.dark.toFixed( 2 ), camera: + camera.position.y.toFixed( 1 ), calls: r.info.render.calls, triangles: r.info.render.triangles }; } );
const shot = async name => { await page.screenshot( { path: join( out, `${ name }.png` ), timeout: 120000 } ); said( `${ name } ${ JSON.stringify( await where() ) }` ); };

for ( const ask of kinds.split( ',' ) ) {

	// kind[:share[:back[:which]]]
	const [ kind, share = '0.5', back, pick = '0' ] = ask.split( ':' );
	if ( kind === 'drive' ) {

		const tube = await put( share === '0.5' ? 'road' : share, 0.02, false, Number( pick ) );
		said( `drive ${ JSON.stringify( tube ) }` );
		// Held to the middle of its lane by moving it on, a step at a time, and let fall on what's there.
		const log = await page.evaluate( async ( { kind, pick } ) => {

			const d = window.cityDrive, { driver, city } = d, t = city.under.tubes.filter( t => t.kind === kind && ! t.open ).sort( ( a, b ) => b.along.at( - 1 ) - a.along.at( - 1 ) )[ pick ], log = [];
			for ( let i = 1; i < t.points.length; i += 3 ) {

				const p = t.points[ i ];
				Object.assign( driver, { east: p[ 0 ], north: p[ 1 ], y: p[ 2 ] + 0.6, vy: 0, speed: 0 } );
				for ( let k = 0; k < 20; k ++ ) driver.update( 1 / 60 );
				log.push( [ Math.round( t.along[ i ] ), + ( driver.y - p[ 2 ] ).toFixed( 2 ), t.roofed[ i ] ? 1 : 0 ] );

			}

			return log;

		}, { kind: share === '0.5' ? 'road' : share, pick: Number( pick ) } );
		console.log( 'height over the floor along it:', JSON.stringify( log ) );
		continue;

	}

	const got = await put( kind, Number( share ), kind === 'at' ? back : back === 'back', Number( pick ) );
	if ( ! got ) { said( `no ${ ask }` ); continue; }
	console.log( JSON.stringify( got ) );
	await settle();
	await shot( ask.replaceAll( ':', '-' ) );

}

await browser.close();
process.exit( 0 );
