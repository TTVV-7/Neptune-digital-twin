// node scripts/shots-ditches.mjs <folder> <name@query[#n]> ...: pictures of City Drive's ditches and creeks, from a car's
// height beside one and from above, in SwiftShader. query: what follows /city/? (place=49.17,-123.09). PHONE=1: as a phone. KIND=creeks: the creeks.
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

			const ok = await page.evaluate( async ( { which, view, wanted } ) => {

				const { cityDrive } = window, { chase, camera, city } = cityDrive;
				const kind = wanted || ( city.data.ditches?.length ? 'ditches' : 'creeks' );
				const all = ( city.data[ kind ] ?? [] ).map( ( [ flat ] ) => flat ).map( flat => {

					const p = Array.from( { length: flat.length / 2 }, ( _, k ) => [ flat[ k * 2 ] / 10, flat[ k * 2 + 1 ] / 10 ] ), i = p.length >> 1;
					const [ ax, ay ] = p[ i - 1 ], [ bx, by ] = p[ i ], d = Math.hypot( bx - ax, by - ay ) || 1;
					return { e: ( ax + bx ) / 2, n: ( ay + by ) / 2, de: ( bx - ax ) / d, dn: ( by - ay ) / d, long: p.length, far: Math.hypot( ax, ay ) };

				} ).filter( o => o.long > 5 ).sort( ( a, b ) => a.far - b.far ), one = all[ which ];
				if ( ! one ) return { all: all.length };
				const { e, n, de, dn } = one, high = view === 'high';
				const from = high ? [ e - de * 60, n - dn * 60 ] : [ e - de * 14 - dn * 3, n - dn * 14 + de * 3 ];
				const ground = city.heightAt( e, n ), eye = ground + ( high ? 45 : 3.2 );
				chase.update = () => { camera.position.set( - from[ 0 ], eye, from[ 1 ] ); camera.lookAt( - ( e + de * 8 ), ground, n + dn * 8 ); camera.updateMatrixWorld(); };
				let k = 8;
				await new Promise( done => { const next = () => k -- ? requestAnimationFrame( next ) : done(); next(); } );
				return { at: [ Math.round( e ), Math.round( n ) ], all: all.length, kind, ground, ditches: city.ditches?.count, creeks: city.streams?.count };

			}, { which: Number( which ), view, wanted: process.env.KIND } );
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
