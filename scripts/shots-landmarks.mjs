// node scripts/shots-landmarks.mjs <folder> [landmark ...]: pictures of City Drive's landmarks where they
// stand, the world's from icon-places.js (its place built from the open map, whose tiles are kept in
// node_modules/.landmark-tiles) and Vancouver's own, in SwiftShader. PHONE=1: as a phone has it. OLD=1:
// as icons.js draws them in code.
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { ICON_PLACES } from '../src/drive-app/city/icon-places.js';

const ROOT = join( import.meta.dirname, '..' );
const TILES = join( ROOT, 'node_modules/.landmark-tiles' );
const [ folder = '.', ...some ] = process.argv.slice( 2 );
const phone = !! process.env.PHONE;
const PORT = Number( process.env.PORT ?? 5195 );
const BASE = `http://localhost:${ PORT }`;
// How far off the camera is, how high, which way round from the front (degrees), and how high it looks.
const VIEWS = {
	'arc-de-triomphe': [ 95, 9, 28, 22 ], colosseum: [ 190, 60, - 75, 14 ], 'leaning-tower': [ 75, 5, 60, 26 ], 'christ-the-redeemer': [ 60, 22, 25, 22 ],
	'statue-of-liberty': [ 150, 30, 30, 48 ], 'space-needle': [ 210, 14, 20, 92 ], 'cn-tower': [ 560, 170, 20, 250 ],
	'canada-place': [ 330, 90, 40, 25 ], 'science-world': [ 125, 22, 60, 22 ], 'bc-place': [ 260, 95, 40, 25 ], 'harbour-centre': [ 230, 60, 35, 80 ], 'lions-gate': [ 230, 45, 35, 70 ],
};
mkdirSync( folder, { recursive: true } );
mkdirSync( TILES, { recursive: true } );
const vite = spawn( process.execPath, [ join( ROOT, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: ROOT, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( ROOT, 'node_modules', `.vite-city-${ PORT }` ) } } );
await new Promise( done => vite.stdout.on( 'data', d => String( d ).includes( `${ PORT }` ) && done() ) );
let chromium;
try { ( { chromium } = createRequire( import.meta.url )( 'playwright' ) ); } catch { ( { chromium } = createRequire( '/opt/node-tools/' )( 'playwright' ) ); }
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

// (The map's tiles by curl, which goes through the machine's proxy, each fetched once.)
async function fetched( route ) {

	const request = route.request(), range = request.headers().range ?? '';
	const file = join( TILES, createHash( 'sha1' ).update( request.url() + range ).digest( 'hex' ) );
	if ( ! existsSync( file ) ) {

		try {

			await promisify( execFile )( 'curl', [ '-sf', '-m', '40', ...( range ? [ '-H', `Range: ${ range }` ] : [] ), '-D', `${ file }.head`, '-o', `${ file }.part`, '--compressed', request.url() ] );
			const head = readFileSync( `${ file }.head`, 'latin1' ).split( /\r?\n\r?\n/ ).filter( Boolean ).pop();
			const headers = Object.fromEntries( [ ...head.matchAll( /^(content-type|content-range|etag): (.*?)\r?$/gim ) ].map( m => [ m[ 1 ].toLowerCase(), m[ 2 ] ] ) );
			writeFileSync( `${ file }.json`, JSON.stringify( { status: range ? 206 : 200, headers: { ...headers, 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' } } ) );
			writeFileSync( file, readFileSync( `${ file }.part` ) );

		} catch { return route.abort(); }

	}

	return route.fulfill( { ...JSON.parse( readFileSync( `${ file }.json`, 'utf8' ) ), body: readFileSync( file ) } );

}

try {

	let at = null, page = null;
	for ( const name of some.length ? some : Object.keys( VIEWS ) ) {

		const place = ICON_PLACES.find( p => p.id === name ), where = place ? `?place=${ place.lat },${ place.lon }&trees=0` : '?trees=0';
		if ( where !== at ) {

			await page?.close();
			page = await browser.newPage( phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } } );
			page.on( 'pageerror', e => console.error( 'page error:', String( e ) ) );
			page.on( 'console', m => [ 'error', 'warning' ].includes( m.type() ) && ! /ERR_FAILED|GPU stall/.test( m.text() ) && console.error( m.text().slice( 0, 300 ) ) );
			await page.route( '**/*', route => {

				const url = route.request().url();
				if ( process.env.OLD && url.includes( '/kit/icons/' ) ) return route.abort();
				if ( /^(data|blob):/.test( url ) || url.startsWith( BASE ) ) return route.continue();
				return /openfreemap|amazonaws/.test( url ) ? fetched( route ) : route.abort();

			} );
			await page.goto( `${ BASE }/city/${ where }` );
			await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'menu' ).hidden, null, { timeout: 240000 } );
			await page.evaluate( () => document.getElementById( 'go' ).click() );
			await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 120000 } );
			await page.evaluate( () => window.cityDrive.renderer.domElement.classList.add( 'shown' ) );
			await page.addStyleTag( { content: 'body * { visibility: hidden !important; } canvas.shown { visibility: visible !important; }' } );
			at = where;

		}

		const ok = await page.evaluate( async ( { name, view: [ far, high, turn, look ] } ) => {

			const { chase, camera, city, renderer } = window.cityDrive;
			// (A bridge is drawn from the middle of the map: its first tower, then.)
			const found = city.colliders.getObjectByName( name ), it = found?.position.lengthSq() === 0 ? found.children.find( c => c.position.lengthSq() ) : found;
			if ( ! it ) return false;
			it.updateMatrixWorld( true );
			// (The model's front, +x, and what stands round its middle.)
			const a = turn * Math.PI / 180, e = it.matrixWorld.elements;
			const eye = [ Math.cos( a ) * far, high, Math.sin( a ) * far ];
			chase.update = () => {

				camera.position.set( e[ 12 ] + eye[ 0 ] * e[ 0 ] + eye[ 2 ] * e[ 8 ], e[ 13 ] + high, e[ 14 ] + eye[ 0 ] * e[ 2 ] + eye[ 2 ] * e[ 10 ] );
				camera.lookAt( e[ 12 ], e[ 13 ] + look, e[ 14 ] );
				camera.updateMatrixWorld();

			};
			let n = 4;
			await new Promise( done => { const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } );
			return { triangles: renderer.info.render.triangles, calls: renderer.info.render.calls };

		}, { name, view: VIEWS[ name ] ?? [ 150, 30, 30, 20 ] } );
		if ( ! ok ) { console.log( name, 'not there' ); continue; }
		await page.screenshot( { path: join( folder, `${ phone ? 'phone-' : '' }${ name }.png` ), timeout: 120000 } );
		console.log( name, JSON.stringify( ok ) );

	}

} finally {

	await browser.close();
	vite.kill();

}
