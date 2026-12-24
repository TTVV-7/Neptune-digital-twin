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
	// (What holds them: mooring-lines.js. From up on the float, along the boats' near ends.)
	lines: `( { harbour } ) => { const [ e, n, h ] = harbour.berths[ 3 ], s = Math.sin( h ), c = Math.cos( h ); return { from: [ e - s * 9 - c * 7, 3.2, n - c * 9 + s * 7 ], to: [ e - s * 4, 0.9, n - c * 4 ] }; }`,
	knots: `( { harbour } ) => { const [ e, n, h ] = harbour.berths[ 1 ], s = Math.sin( h ), c = Math.cos( h ); return { from: [ e - s * 9 + c * 3, 2.4, n - c * 9 - s * 3 ], to: [ e - s * 5, 0.9, n - c * 5 ] }; }`,
	gangway: `( { harbour } ) => { const { foot: f, top: t } = harbour.lines.gangways[ 0 ] ?? {}; if ( ! f ) return null; const x = t[ 0 ] - f[ 0 ], y = t[ 2 ] - f[ 2 ], l = Math.hypot( x, y ), s = 26 / l; return { from: [ f[ 0 ] - x * s * 0.8 - y * s * 0.35, f[ 1 ] + 5, f[ 2 ] - y * s * 0.8 + x * s * 0.35 ], to: [ ( f[ 0 ] + t[ 0 ] ) / 2, ( f[ 1 ] + t[ 1 ] ) / 2, ( f[ 2 ] + t[ 2 ] ) / 2 ] }; }`,
	quay: `( { harbour } ) => { const w = harbour.lines.gangways[ 0 ]; if ( ! w ) return null; const x = - w.foot[ 0 ], z = w.foot[ 2 ], b = harbour.moorings.boats.filter( b => b.look.length > 100 ).sort( ( a, b ) => Math.hypot( a.x - x, a.z - z ) - Math.hypot( b.x - x, b.z - z ) )[ 0 ], o = b.matrix.elements, u = [ o[ 8 ], o[ 10 ] ], s = Math.sign( ( x - b.x ) * o[ 0 ] + ( z - b.z ) * o[ 2 ] ), at = ( l, w ) => [ - ( b.x + u[ 0 ] * l + o[ 0 ] * s * w ), b.z + u[ 1 ] * l + o[ 2 ] * s * w ], f = at( b.look.length * 0.62, 34 ), t = at( b.look.length * 0.42, 14 ); return { from: [ f[ 0 ], 14, f[ 1 ] ], to: [ t[ 0 ], 7, t[ 1 ] ] }; }`,
	anchor: `( { harbour } ) => { const b = harbour.moorings.boats.filter( b => b.look.length > 100 ).at( - 1 ), o = b.matrix.elements, at = ( l, w ) => [ - ( b.x + o[ 8 ] * l + o[ 0 ] * w ), b.z + o[ 10 ] * l + o[ 2 ] * w ], f = at( b.look.length * 0.75, 45 ), t = at( b.look.length * 0.5, 0 ); return { from: [ f[ 0 ], 8, f[ 1 ] ], to: [ t[ 0 ], 7, t[ 1 ] ] }; }`,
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
	// (The picture alone, without what's written over it.)
	await page.evaluate( () => window.cityDrive.renderer.domElement.classList.add( 'shown' ) );
	await page.addStyleTag( { content: 'body * { visibility: hidden !important; } canvas.shown { visibility: visible !important; }' } );
	console.log( JSON.stringify( await page.evaluate( () => ( { ...window.cityDrive.city.harbour.count, lines: window.cityDrive.city.harbour.lines?.count, under: window.cityDrive.city.harbour.movers.map( m => m.long ).join() } ) ) ) );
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
