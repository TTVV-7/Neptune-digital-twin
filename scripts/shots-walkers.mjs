// node scripts/shots-walkers.mjs <folder> <name@query> ...: pictures of the people on City Drive's sidewalks, from a few
// metres off and from a car's height, in SwiftShader. query: what follows /city/? (place=40.758,-73.9855). PHONE=1: as a
// phone. FRAMES=n: also n frames a 30th of a second apart, for a clip.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';

const [ folder = '.', ...places ] = process.argv.slice( 2 ), phone = !! process.env.PHONE, PORT = Number( process.env.PORT ?? 5612 ), BASE = `http://127.0.0.1:${ PORT }`, frames = Number( process.env.FRAMES ?? 0 );
mkdirSync( folder, { recursive: true } );
await startVite( PORT, { TEST_VITE_CACHE: join( import.meta.dirname, '..', 'node_modules', `.vite-walkers-${ PORT }` ) }, 'vite.drive.config.js' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	for ( const place of places ) {

		const [ name, query ] = place.split( '@' );
		const page = await browser.newPage( phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } } );
		page.on( 'pageerror', e => console.error( 'page error:', String( e ) ) );
		page.on( 'console', m => m.type() === 'error' && ! /Failed to load|ERR_/.test( m.text() ) && console.log( m.text().slice( 0, 800 ) ) );
		// (The map's own host, and this site's: nothing else.)
		await page.route( '**/*', route => /^(data|blob):/.test( route.request().url() ) || route.request().url().startsWith( BASE ) || /amazonaws\.com/.test( route.request().url() ) ? route.continue() : route.abort() );
		await page.goto( `${ BASE }/city/?${ query }` );
		await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'menu' ).hidden, null, { timeout: 300000 } );
		await page.evaluate( () => document.getElementById( 'go' ).click() );
		await page.waitForFunction( () => window.cityDrive.driver.active, null, { timeout: 120000 } );
		await page.evaluate( () => window.cityDrive.renderer.domElement.classList.add( 'shown' ) );
		await page.addStyleTag( { content: 'body * { visibility: hidden !important; } canvas.shown { visibility: visible !important; }' } );
		// (A 30th of a second a frame for them, however slowly this machine draws.)
		if ( frames ) await page.evaluate( () => { const { walkers } = window.cityDrive.city, { update } = walkers; walkers.update = function ( camera, dt, ...rest ) { return update.call( this, camera, 1 / 30, ...rest ); }; } );
		await page.evaluate( () => window.cityDrive.daytime.set( 'day' ) );
		const wait = n => page.evaluate( n => new Promise( done => { const next = () => n -- ? requestAnimationFrame( next ) : done(); next(); } ), n );
		await wait( 12 );
		// Where most of them are, seen from in front of somebody walking this way.
		const look = ( back, high, side ) => page.evaluate( ( [ back, high, side ] ) => {

			const { cityDrive } = window, { chase, camera, city, driver } = cityDrive, folk = city.walkers.folk.filter( w => w.on && w.mode === 'walk' && w.gone <= 0 && Math.hypot( w.e - driver.east, w.n - driver.north ) > 8 );
			const score = w => folk.filter( o => { const e = o.e - w.e, n = o.n - w.n, on = - ( e * Math.sin( w.heading ) + n * Math.cos( w.heading ) ), off = Math.abs( e * Math.cos( w.heading ) - n * Math.sin( w.heading ) ); return on > - 1 && on < 22 && off < 4; } ).length;
			window.seen ??= folk.sort( ( a, b ) => score( b ) - score( a ) )[ 0 ];
			const { heading } = window.seen, s = Math.sin( heading ), c = Math.cos( heading );
			window.spot ??= [ window.seen.e, window.seen.n ];
			const [ e, n ] = window.spot, ground = city.heightAt( e, n );
			window.eyes ??= { s, c };
			const { eyes } = window, x = e + eyes.s * back + eyes.c * side, y = n + eyes.c * back - eyes.s * side;
			chase.update = () => { camera.position.set( - x, ground + high, y ); camera.lookAt( - ( e - eyes.s * 4 ), ground + 1.1, n - eyes.c * 4 ); camera.updateMatrixWorld(); };
			return { folk: folk.length };

		}, [ back, high, side ] );
		console.log( name, JSON.stringify( await look( 4.5, 1.6, 0.5 ) ) );
		await wait( 3 );
		await page.screenshot( { path: join( folder, `${ name }-close.png` ) } );
		for ( let i = 0; i < frames; i ++ ) { await wait( 1 ); await page.screenshot( { path: join( folder, `${ name }-f${ String( i ).padStart( 3, '0' ) }.jpg` ), type: 'jpeg', quality: 92 } ); }
		await look( 12, 2.6, 4 );
		await wait( 3 );
		await page.screenshot( { path: join( folder, `${ name }-car.png` ) } );
		// What they cost to draw: a frame with them, and one without.
		const cost = shown => page.evaluate( shown => new Promise( done => {

			const { renderer: { info }, city } = window.cityDrive;
			info.autoReset = false;
			city.walkers.group.visible = shown;
			requestAnimationFrame( () => { info.reset(); requestAnimationFrame( () => done( { draws: info.render.calls, triangles: info.render.triangles } ) ); } );

		} ), shown );
		console.log( name, 'with', JSON.stringify( await cost( true ) ), 'without', JSON.stringify( await cost( false ) ) );
		await page.close();

	}

} finally { await browser.close(); }
process.exit();
