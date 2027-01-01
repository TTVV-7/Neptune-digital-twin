// node scripts/shots-snow.mjs <folder> <name@query> ...: pictures of City Drive's snow and open ground: from behind the car, from
// 150 m up, and a chart of what the ground's made of (chart-<name>.png), in SwiftShader. query: what follows /city/? (place=46.57,8.41).
// PHONE=1: as a phone has it. BASE=<url>: a site already served. DRIVE=<east,north,heading>: put the car there. WEATHER=snow: with that.
// TRAIL=<secs>: drive that long over the ground first, for the tracks and what's thrown up; ON=<green,meadow>: on the nearest open run
// of one of those kinds; TURN=1: steering hard at the end.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const ROOT = join( import.meta.dirname, '..' );
const [ folder = '.', ...places ] = process.argv.slice( 2 );
const phone = !! process.env.PHONE, PORT = Number( process.env.PORT ?? 5201 ), BASE = process.env.BASE ?? `http://localhost:${ PORT }`;
mkdirSync( folder, { recursive: true } );
let vite = null;
if ( ! process.env.BASE ) {

	vite = spawn( process.execPath, [ join( ROOT, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: ROOT, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) } } );
	await new Promise( done => vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && done() ) );

}

let chromium;
try { ( { chromium } = createRequire( import.meta.url )( 'playwright' ) ); } catch { ( { chromium } = createRequire( '/opt/node-tools/' )( 'playwright' ) ); }
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	for ( const place of places ) {

		const [ name, query ] = place.split( '@' ), start = Date.now();
		const page = await browser.newPage( phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } } );
		page.on( 'pageerror', e => console.error( 'page error:', String( e ) ) );
		await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) || /amazonaws\.com/.test( route.request().url() ) ? route.continue() : route.abort() );
		await page.goto( `${ BASE }/city/?${ query }&quality=high` );
		await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'menu' ).hidden, null, { timeout: 600000 } );
		await page.evaluate( () => document.getElementById( 'go' ).click() );
		await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 200000 } );
		const told = await page.evaluate( ( { spot, weather } ) => {

			const { cityDrive } = window, g = cityDrive.city.data.ground, names = g.kinds_names, tally = {};
			if ( weather ) { cityDrive.weather.pick( weather ); cityDrive.weather.settle(); }
			for ( const k of g.kinds ) tally[ names[ k ] ] = ( tally[ names[ k ] ] ?? 0 ) + 1;
			for ( const k in tally ) tally[ k ] = Math.round( tally[ k ] / g.kinds.length * 1000 ) / 10;
			if ( spot ) { const [ e, n, h ] = spot.split( ',' ).map( Number ); cityDrive.driveAt( e, n, h ); }
			const c = document.createElement( 'canvas' ); c.width = g.columns; c.height = g.rows;
			const ctx = c.getContext( '2d' ), im = ctx.createImageData( g.columns, g.rows ), on = { snow: [ 255, 255, 255 ], frost: [ 170, 200, 230 ], land: [ 120, 120, 120 ], forest: [ 20, 80, 30 ], meadow: [ 110, 180, 60 ], green: [ 60, 200, 60 ], scrub: [ 150, 140, 60 ], rock: [ 90, 70, 60 ], bare: [ 200, 150, 90 ], lake: [ 30, 80, 200 ], sea: [ 20, 40, 120 ], crop: [ 230, 210, 80 ], tundra: [ 160, 90, 160 ], sand: [ 250, 230, 150 ], marsh: [ 0, 130, 130 ] };
			for ( let i = 0; i < g.kinds.length; i ++ ) im.data.set( [ ...on[ names[ g.kinds[ i ] ] ], 255 ], i * 4 );
			ctx.putImageData( im, 0, 0 );
			return { tally, snowLine: cityDrive.city.data.counts?.snowLine, raised: cityDrive.city.data.raised, car: [ cityDrive.driver.east, cityDrive.driver.north, cityDrive.driver.y ].map( Math.round ), grid: [ g.columns, g.rows, g.spacing ], chart: c.toDataURL() };

		}, { spot: process.env.DRIVE, weather: process.env.WEATHER } );
		const { chart, ...rest } = told;
		( await import( 'node:fs' ) ).writeFileSync( join( folder, `chart-${ name }.png` ), Buffer.from( chart.split( ',' )[ 1 ], 'base64' ) );
		console.log( name, Math.round( ( Date.now() - start ) / 1000 ) + ' s', JSON.stringify( rest ) );
		await page.evaluate( () => window.cityDrive.renderer.domElement.classList.add( 'shown' ) );
		await page.addStyleTag( { content: 'body * { visibility: hidden !important; } canvas.shown { visibility: visible !important; }' } );
		const frames = n => page.evaluate( n => new Promise( done => { const next = () => n -- > 0 ? requestAnimationFrame( next ) : done(); next(); } ), n );
		if ( process.env.ON ) console.log( 'on', await page.evaluate( on => {

			const { cityDrive } = window, { driver } = cityDrive, g = cityDrive.city.data.ground, ok = new Set( on.split( ',' ).map( k => g.kinds_names.indexOf( k ) ) );
			const at = ( e, n ) => { const c = Math.round( ( e - g.west ) / g.spacing ), r = Math.round( ( g.north - n ) / g.spacing ); return c >= 0 && r >= 0 && c < g.columns && r < g.rows ? r * g.columns + c : - 1; };
			let best = null;
			const spots = [];
			for ( let r = 4; r < g.rows - 4; r += 2 ) for ( let c = 4; c < g.columns - 4; c += 2 ) {

				const e = g.west + c * g.spacing, n = g.north - r * g.spacing, away = Math.hypot( e - driver.east, n - driver.north );
				if ( away > 1800 ) continue;
				for ( const h of [ 0, 45, 90, 135, 180, 225, 270, 315 ] ) {

					const s = Math.sin( h * Math.PI / 180 ), k = Math.cos( h * Math.PI / 180 ), y0 = cityDrive.city.heightAt( e, n );
					let fine = true;
					for ( let d = - 10; d <= 110 && fine; d += 5 ) for ( const o of [ - 6, 0, 6 ] ) { const i = at( e + s * d + k * o, n + k * d - s * o ); if ( i < 0 || ! ok.has( g.kinds[ i ] ) || Math.abs( cityDrive.city.heightAt( e + s * d, n + k * d ) - y0 ) > 12 ) fine = false; }
					if ( fine ) { spots.push( { e, n, h, away } ); break; }

				}

			}
			// (The nearest with no street, lot or building on it.)
			const roads = cityDrive.city.data.roads, lots = ( cityDrive.city.data.lots ?? [] ).map( l => l.ring ?? l.points ?? l[ 0 ] ?? l ), near = ( p, a, b ) => { const x = b[ 0 ] - a[ 0 ], y = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( p[ 0 ] - a[ 0 ] ) * x + ( p[ 1 ] - a[ 1 ] ) * y ) / ( x * x + y * y || 1 ) ) ); return Math.hypot( p[ 0 ] - a[ 0 ] - x * t, p[ 1 ] - a[ 1 ] - y * t ); };
			const lines = roads.map( road => road.find( v => Array.isArray( v ) && Array.isArray( v[ 0 ] ) ) ?? [] );
			spots.sort( ( a, b ) => a.away - b.away );
			best = spots.find( s => { for ( let d = 0; d <= 100; d += 20 ) { const p = [ s.e + Math.sin( s.h * Math.PI / 180 ) * d, s.n + Math.cos( s.h * Math.PI / 180 ) * d ]; for ( const line of lines ) for ( let i = 1; i < line.length; i ++ ) if ( near( p, line[ i - 1 ], line[ i ] ) < 14 ) return false; for ( const ring of lots ) if ( Array.isArray( ring?.[ 0 ] ) && ring.some( q => Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) < 30 ) ) return false; } return true; } ) ?? spots[ 0 ];
			if ( best ) cityDrive.driveAt( best.e, best.n, best.h );
			return best;

		}, process.env.ON ) );
		if ( process.env.TRAIL ) {

			// Stepped a thirtieth of a second at a time, drawing nothing till the last few: a slow computer's pictures are of full speed too.
			await page.evaluate( () => { const { renderer } = window.cityDrive; let t = performance.now(); const real = window.requestAnimationFrame.bind( window ), queue = []; performance.now = () => t; window.requestAnimationFrame = f => queue.push( f ); window.step = n => new Promise( done => { const next = () => { t += 1000 / 30; const d = window.cityDrive.driver; if ( d.speed < 20 && d.grounded ) d.speed += 1; const now = queue.splice( 0 ); for ( const f of now ) f( t ); -- n > 0 ? setTimeout( next, 0 ) : done(); }; setTimeout( next, 50 ); } ); window.letGo = () => { window.requestAnimationFrame = real; for ( const f of queue.splice( 0 ) ) real( f ); }; const render = renderer.render.bind( renderer ); window.draw = on => { renderer.render = on ? render : () => {}; }; } );
			await page.waitForTimeout( 1500 );
			await page.keyboard.down( 'KeyW' );
			await page.evaluate( async n => { window.draw( false ); await window.step( n ); }, Math.round( Number( process.env.TRAIL ) * 30 ) );
			if ( process.env.TURN ) { await page.keyboard.down( 'KeyA' ); await page.evaluate( () => window.step( 14 ) ); }
			console.log( JSON.stringify( await page.evaluate( async () => { window.draw( true ); await window.step( 2 ); const { driver: d } = window.cityDrive; return { speed: d.speed, tread: d.tread ?? null, rocky: d.rocky, pitch: d.pitch, ground: d.tyreGround?.(), at: [ d.east, d.north ].map( Math.round ) }; } ) ) );
			await page.screenshot( { path: join( folder, `${ phone ? 'phone-' : '' }${ name }-trail.png` ), timeout: 300000 } );
			await page.evaluate( () => { const { chase, camera, driver } = window.cityDrive; window.was = chase.update; chase.update = () => { const h = ( driver.heading + 145 ) * Math.PI / 180; camera.position.set( - driver.east - Math.sin( h ) * 7, driver.y + 2.2, driver.north + Math.cos( h ) * 7 ); camera.lookAt( - driver.east, driver.y + 0.5, driver.north ); camera.updateMatrixWorld(); }; return window.step( 2 ); } );
			await page.screenshot( { path: join( folder, `${ phone ? 'phone-' : '' }${ name }-close.png` ), timeout: 300000 } );
			await page.keyboard.up( 'KeyW' );
			if ( process.env.TURN ) await page.keyboard.up( 'KeyA' );
			await page.close();
			continue;

		}
		await frames( 6 );
		await page.screenshot( { path: join( folder, `${ phone ? 'phone-' : '' }${ name }-car.png` ), timeout: 300000 } );
		await page.evaluate( () => { const { chase, camera, driver } = window.cityDrive, h = driver.heading * Math.PI / 180, e = driver.east - Math.sin( h ) * 220, n = driver.north - Math.cos( h ) * 220, y = driver.y; chase.update = () => { camera.position.set( - e, y + 150, n ); camera.lookAt( - driver.east - Math.sin( h ) * 100, y, driver.north + Math.cos( h ) * 100 ); camera.updateMatrixWorld(); }; } );
		await frames( 6 );
		await page.screenshot( { path: join( folder, `${ phone ? 'phone-' : '' }${ name }-high.png` ), timeout: 300000 } );
		await page.close();

	}

} finally {

	await browser.close();
	vite?.kill();

}
