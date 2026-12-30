// node scripts/shots-weirs.mjs <folder> <name@query[#n]> ...: pictures of City Drive's weirs, from low by the river and from above,
// in SwiftShader. query: what follows /city/? (place=50.0815,14.41); #n: which of the square's weirs, longest first.
// PHONE=1: as a phone has it. BASE=<url>: a site already served, in place of a dev server.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const ROOT = join( import.meta.dirname, '..' );
const [ folder = '.', ...places ] = process.argv.slice( 2 );
const phone = !! process.env.PHONE, PORT = Number( process.env.PORT ?? 5198 ), BASE = process.env.BASE ?? `http://localhost:${ PORT }`;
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

		const [ name, rest = '' ] = place.split( '@' ), [ query, which = '0' ] = rest.split( '#' );
		const page = await browser.newPage( phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1 } );
		page.on( 'pageerror', e => console.error( 'page error:', String( e ) ) );
		// (The map's own host, and this site's: nothing else.)
		await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) || /amazonaws\.com/.test( route.request().url() ) ? route.continue() : route.abort() );
		await page.goto( `${ BASE }/city/?${ query }` );
		await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'menu' ).hidden, null, { timeout: 420000 } );
		await page.evaluate( () => document.getElementById( 'go' ).click() );
		await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 120000 } );
		await page.evaluate( () => window.cityDrive.renderer.domElement.classList.add( 'shown' ) );
		await page.addStyleTag( { content: 'body * { visibility: hidden !important; } canvas.shown { visibility: visible !important; }' } );
		for ( const view of [ 'low', 'high' ] ) {

			const ok = await page.evaluate( async ( { which, view } ) => {

				const { cityDrive } = window, { chase, camera, city, renderer } = cityDrive, weirs = city.data.weirs;
				const all = [ ...( weirs?.lines ?? [] ).map( l => l.line ), ...( weirs?.areas ?? [] ).map( a => a.ring ) ].map( ( flat, i ) => {

					const points = Array.from( { length: flat.length / 2 }, ( _, k ) => [ flat[ k * 2 ] / 10, flat[ k * 2 + 1 ] / 10 ] );
					const xs = points.map( p => p[ 0 ] ), ns = points.map( p => p[ 1 ] );
					return { e: ( Math.min( ...xs ) + Math.max( ...xs ) ) / 2, n: ( Math.min( ...ns ) + Math.max( ...ns ) ) / 2, long: Math.hypot( Math.max( ...xs ) - Math.min( ...xs ), Math.max( ...ns ) - Math.min( ...ns ) ), way: [ ...( weirs.lines ?? [] ), ...( weirs.areas ?? [] ) ][ i ].way };

				} ).sort( ( a, b ) => b.long - a.long ), one = all[ which ];
				if ( ! one ) return { weirs: all.length };
				const { e, n, long, way: [ de, dn ] } = one, back = view === 'low' ? Math.max( 30, long * 0.45 ) : Math.max( 70, long );
				const up = view === 'low' ? 9 : Math.max( 60, long * 0.7 );
				const from = [ e + de * back - dn * back * 0.35, up, n + dn * back + de * back * 0.35 ];
				chase.update = () => { camera.position.set( - from[ 0 ], from[ 1 ], from[ 2 ] ); camera.lookAt( - e, 0, n ); camera.updateMatrixWorld(); };
				let k = 6;
				await new Promise( done => { const next = () => k -- ? requestAnimationFrame( next ) : done(); next(); } );
				const drawn = []; let top = cityDrive.renderer; cityDrive.city.group?.traverse( o => { if ( o.isMesh && o.name.startsWith( 'weir' ) ) drawn.push( [ o.name, o.visible, o.geometry.attributes.position.count ] ); } );
				return { weirs: all.length, at: [ Math.round( e ), Math.round( n ) ], long: Math.round( long ), built: !! cityDrive.city.weirs, drawn: drawn.slice( 0, 6 ), n: drawn.length, way: [ de, dn ] };

			}, { which: Number( which ), view } );
			console.log( name, view, JSON.stringify( ok ) );
			if ( ! ok.at ) break;
			await page.screenshot( { path: join( folder, `${ phone ? 'phone-' : '' }${ name }-${ view }.png` ), timeout: 180000 } );

		}

		await page.close();

	}

} finally {

	await browser.close();
	vite?.kill();

}
