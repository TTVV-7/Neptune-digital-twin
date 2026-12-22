// node scripts/shots-harbour.mjs <folder> [place ...]: pictures of City Drive's harbour in Vancouver, its
// marinas, ships and the boat a ride turns into on the water (SPOTS; all of them by default), in
// SwiftShader. PHONE=1: as a phone has it. BASE=<url>: a site already served, in place of a dev server.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const ROOT = join( import.meta.dirname, '..' );
const [ folder = '.', ...some ] = process.argv.slice( 2 );
const phone = !! process.env.PHONE;
const PORT = Number( process.env.PORT ?? 5196 );
const BASE = process.env.BASE ?? `http://localhost:${ PORT }`;
// Each: where the camera is and looks, from what the page knows of the harbour.
const SPOTS = {
	marina: `( { harbour } ) => { const [ e, n, h ] = harbour.berths[ 1 ]; return { from: [ e + Math.sin( h ) * 24, 6, n + Math.cos( h ) * 24 ], to: [ e, 1.5, n ] }; }`,
	deck: `( { harbour } ) => { const [ e, n, h ] = harbour.berths[ 3 ]; return { from: [ e + Math.sin( h + 0.8 ) * 13, 3, n + Math.cos( h + 0.8 ) * 13 ], to: [ e, 1.5, n ] }; }`,
	above: `( { harbour } ) => { const [ e, n, h ] = harbour.berths[ 1 ]; return { from: [ e + Math.sin( h ) * 150, 60, n + Math.cos( h ) * 150 ], to: [ e, 0, n ] }; }`,
	ship: `( { harbour } ) => { const b = harbour.moorings.boats.find( b => b.look.length > 100 ); return b && { from: [ - b.x + 190, 45, b.z + 150 ], to: [ - b.x, 12, b.z ] }; }`,
	mover: `( { harbour } ) => { const m = harbour.movers.find( m => m.heel ) ?? harbour.movers[ 0 ], p = m.mesh.position; return { from: [ - p.x + 14, 5, p.z + 16 ], to: [ - p.x, 4, p.z ] }; }`,
	boat: 'drive',
};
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

	const page = await browser.newPage( phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } } );
	page.on( 'pageerror', e => console.error( 'page error:', String( e ) ) );
	page.on( 'console', m => [ 'error', 'warning' ].includes( m.type() ) && ! /ERR_FAILED|GPU stall/.test( m.text() ) && console.error( m.text().slice( 0, 300 ) ) );
	await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) ? route.continue() : route.abort() );
	await page.goto( `${ BASE }/city/?trees=0` );
	await page.waitForFunction( () => window.cityDrive?.city?.harbour?.count.boats > 0 && ! document.getElementById( 'menu' ).hidden, null, { timeout: 180000 } );
	await page.evaluate( () => document.getElementById( 'go' ).click() );
	await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 90000 } );
	// (SwiftShader places the sea, two triangles kilometres long, up to a metre out near the camera: cut
	// small enough, it's where it should be.)
	await page.evaluate( () => {

		const { sea } = window.cityDrive.city, { width, height } = sea.geometry.parameters;
		sea.geometry = new sea.geometry.constructor( width, height, 300, 300 ).rotateX( - Math.PI / 2 );

	} );
	// (The picture alone, without what's written over it.)
	await page.evaluate( () => window.cityDrive.renderer.domElement.classList.add( 'shown' ) );
	await page.addStyleTag( { content: 'body * { visibility: hidden !important; } canvas.shown { visibility: visible !important; }' } );
	console.log( JSON.stringify( await page.evaluate( () => ( { ...window.cityDrive.city.harbour.count, under: window.cityDrive.city.harbour.movers.map( m => m.long ).join() } ) ) ) );
	for ( const name of some.length ? some : Object.keys( SPOTS ) ) {

		const ok = await page.evaluate( async ( { spot } ) => {

			const { cityDrive } = window, { chase, camera, driver, city, renderer } = cityDrive;
			window.chaseWas ??= chase.update;
			if ( spot === 'drive' ) {

				chase.update = window.chaseWas;
				const m = city.harbour.movers[ 0 ].loop[ 0 ], n = city.harbour.movers[ 0 ].loop[ 1 ];
				cityDrive.driveAt( m[ 0 ], m[ 1 ], Math.atan2( n[ 0 ] - m[ 0 ], n[ 1 ] - m[ 1 ] ) * 180 / Math.PI );
				await new Promise( done => setTimeout( done, 6000 ) );
				window.dispatchEvent( new KeyboardEvent( 'keydown', { code: 'KeyW', key: 'w' } ) );
				await new Promise( done => setTimeout( done, 25000 ) );

			} else {

				const view = ( 0, eval )( spot )( city );
				if ( ! view ) return false;
				chase.update = () => {

					camera.position.set( - view.from[ 0 ], view.from[ 1 ], view.from[ 2 ] );
					camera.lookAt( - view.to[ 0 ], view.to[ 1 ], view.to[ 2 ] );
					camera.updateMatrixWorld();

				};

			}

			// (A few frames, for what's drawn by distance to be let in.)
			let n = 3;
			await new Promise( done => { const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } );
			return { y: driver.y, ground: city.heightAt( driver.east, driver.north ), sea: city.sea?.position.y, whole: city.harbour.moorings.whole, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls };

		}, { spot: SPOTS[ name ] } );
		if ( ! ok ) { console.log( name, 'nothing there' ); continue; }
		await page.screenshot( { path: join( folder, `${ phone ? 'phone-' : '' }${ name }.png` ), timeout: 120000 } );
		console.log( name, JSON.stringify( ok ) );

	}

} finally {

	await browser.close();
	vite?.kill();

}
