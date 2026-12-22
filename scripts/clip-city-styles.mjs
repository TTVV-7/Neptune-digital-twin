// A clip of a drive through a city whose look changes as it goes (src/drive-app/city/styles.js), frame by frame:
//   node scripts/clip-city-styles.mjs <out folder> [place=lat,lon query] [looks] [seconds each]
// Writes <out>/f0000.jpg ... at FPS (24), WIDTH x HEIGHT; ffmpeg puts them together.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const REPO = resolve( dirname( fileURLToPath( import.meta.url ) ), '..' );
const [ , , out, query = 'place=40.75800,-73.98550&name=Times%20Square', looks = 'real,comic,poster,toy,neon,sketch,retro', each = '1.4' ] = process.argv;
const PORT = Number( process.env.PORT ) || 5311, FPS = Number( process.env.FPS ) || 24;
const width = Number( process.env.WIDTH ) || 960, height = Number( process.env.HEIGHT ) || 540;
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
mkdirSync( out, { recursive: true } );
mkdirSync( CACHE, { recursive: true } );
const vite = spawn( process.execPath, [ join( REPO, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: REPO, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( REPO, 'node_modules', `.vite-looks-${ PORT }` ) } } );
await new Promise( done => vite.stdout.on( 'data', d => String( d ).includes( String( PORT ) ) && done() ) );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const page = await browser.newPage( { viewport: { width, height } } );
page.on( 'pageerror', e => console.log( 'PAGE ERROR', String( e ) ) );
await page.route( u => ! u.href.startsWith( `http://localhost:${ PORT }` ), async route => {

	const request = route.request(), url = request.url();
	if ( ! /overturemaps-extras|elevation-tiles-prod/.test( url ) ) return route.abort();
	const file = join( CACHE, createHash( 'sha1' ).update( `${ url } ${ request.headers().range ?? '' }` ).digest( 'hex' ) );
	if ( ! existsSync( file + '.json' ) ) {

		const res = await route.fetch( { timeout: 60000 } ).catch( () => null );
		if ( ! res || res.status() >= 500 ) return route.abort();
		writeFileSync( file, await res.body() );
		writeFileSync( file + '.json', JSON.stringify( { status: res.status(), headers: res.headers() } ) );

	}
	const { status, headers } = JSON.parse( readFileSync( file + '.json' ) );
	delete headers[ 'content-encoding' ];
	await route.fulfill( { status, headers: { ...headers, 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' }, body: readFileSync( file ) } );

} );
// Frames come when they're asked for (__step), each a 24th of a second after the last however long it took to draw.
await page.addInitScript( () => {

	const raf = window.requestAnimationFrame.bind( window );
	let held = [];
	window.requestAnimationFrame = run => window.__clock === undefined ? raf( t => window.__clock === undefined ? run( t ) : held.push( run ) ) : held.push( run );
	window.__step = ms => { window.__clock += ms; const now = held; held = []; for ( const run of now ) run( window.__clock ); };

} );
await page.goto( `http://localhost:${ PORT }/city/?${ query }&warmup=0&quality=high&outskirts=0&half=${ process.env.HALF ?? 700 }&time=14.9`, { timeout: 120000 } );
await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'go' ).disabled, null, { timeout: 600000 } );
await page.evaluate( () => window.cityDrive.drive() );
await page.waitForTimeout( 5000 );
await page.evaluate( () => { window.__clock = performance.now(); } );
await page.waitForTimeout( 1500 );
await page.evaluate( () => window.dispatchEvent( new KeyboardEvent( 'keydown', { code: 'KeyW', key: 'w', bubbles: true } ) ) );
let n = 0;
for ( const look of looks.split( ',' ) ) for ( let i = 0; i < Math.round( each * FPS ); i ++ ) {

	const shot = await page.evaluate( ( { look, ms } ) => {

		const d = window.cityDrive;
		if ( d.styles.id !== look ) d.styles.pick( look, false );
		window.__step( ms );
		return d.renderer.domElement.toDataURL( 'image/jpeg', 0.92 );

	}, { look, ms: 1000 / FPS } );
	writeFileSync( join( out, `f${ String( n ++ ).padStart( 4, '0' ) }.jpg` ), Buffer.from( shot.split( ',' )[ 1 ], 'base64' ) );
	if ( n % 24 === 0 ) console.log( n, look, await page.evaluate( () => [ window.cityDrive.driver.speed, window.cityDrive.driver.east, window.cityDrive.driver.north ].map( v => Math.round( v ) ).join() ) );

}

await browser.close();
vite.kill();
