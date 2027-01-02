// node scripts/shots-figure-moves.mjs <folder>: your own character walking, running, turning, jumping and standing, as it
// was made to by sums (left) and as real people do (right): a strip of each pace, and frames for a clip (FRAMES=0: none).
// WEAR='{"cape":true,"hat":"tophat","head":"none"}' dresses it.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';

const [ folder = '.' ] = process.argv.slice( 2 ), PORT = Number( process.env.PORT ?? 5641 ), W = 960, H = 600;
mkdirSync( folder, { recursive: true } );
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	const page = await browser.newPage( { viewport: { width: W, height: H } } );
	page.on( 'pageerror', e => console.error( 'page error:', String( e ) ) );
	page.on( 'console', m => /error|warn/.test( m.type() ) && ! /ReadPixels/.test( m.text() ) && console.log( m.text().slice( 0, 800 ) ) );
	await page.route( '**/blank', route => route.fulfill( { contentType: 'text/html', body: '<body></body>' } ) );
	await page.goto( `http://127.0.0.1:${ PORT }/blank` );
	await page.evaluate( async ( [ path, w, h, extras ] ) => { window.lab = await ( await import( path ) ).start( w, h, extras ); }, [ `/@fs${ join( import.meta.dirname, 'preview/figure-moves.js' ) }`, W, H, JSON.parse( process.env.WEAR ?? '{}' ) ] );
	const SIDE = [ [ 4.9, 1.3, 3.5 ], [ 0, 0.85, 0 ] ], BACK = [ [ 1.1, 1.9, 6.4 ], [ 0, 0.9, 0 ] ];
	const shot = async ( name, [ eye, to ], type = 'jpeg' ) => { await page.evaluate( ( [ a, b ] ) => lab.look( a, b ), [ eye, to ] ); await page.screenshot( { path: join( folder, `${ name }.jpg` ), type, quality: 93 } ); };
	const go = ( seconds, state ) => page.evaluate( ( [ t, s ] ) => { for ( let i = 0; i < Math.round( t * 60 ); i ++ ) lab.go( 1 / 60, s ); }, [ seconds, state ] );
	for ( const [ name, speed ] of [ [ 'stroll', 0.9 ], [ 'walk', 1.7 ], [ 'jog', 3.2 ], [ 'run', 6.5 ] ] ) {

		await go( 1.5, { speed } );
		for ( let i = 0; i < 6; i ++ ) { await go( 0.1 + ( speed < 2 ? 0.067 : 0 ), { speed } ); await shot( `${ name }-${ i }`, SIDE ); }

	}

	await go( 2, {} );
	await shot( 'stand', SIDE );
	await shot( 'stand-back', BACK );
	// On the Garage's turntable, a while in: looking round or shaking a leg.
	await page.evaluate( () => { lab.both.forEach( one => one.built.group.visible = false ); lab.model.visible = true; for ( let i = 0; i < 60 * 9; i ++ ) lab.model.userData.onDrive( { dt: 1 / 60 } ); } );
	await shot( 'garage', [ [ 2.2, 1.4, - 3.6 ], [ 0, 0.9, 0 ] ] );
	await page.evaluate( () => { lab.both.forEach( one => one.built.group.visible = true ); lab.model.visible = false; } );
	if ( process.env.FRAMES !== '0' ) {

		let f = 0;
		// seconds, what it's doing ( of how far through, 0 to 1 ), from where.
		const G = 9.8, up = 3.4, air = 2 * up / G;
		const acts = [ [ 1, () => ( {} ), SIDE ], [ 2.2, () => ( { speed: 1.7 } ), SIDE ], [ 2.2, () => ( { speed: 3.2 } ), SIDE ], [ 1.6, () => ( { speed: 6.5 } ), SIDE ], [ 1.2, () => ( {} ), SIDE ],
			[ 1.6, () => ( { speed: 3.2 } ), BACK ], [ air, k => ( { speed: 0, air: Math.min( 1, k * air * 4 ), y: up * k * air - G / 2 * ( k * air ) ** 2 } ), BACK ], [ 1.2, () => ( { speed: 3.2, y: 0 } ), BACK ], [ 1.4, () => ( { speed: 6.5 } ), BACK ], [ 1.2, () => ( {} ), BACK ] ];
		for ( const [ seconds, state, from ] of acts ) for ( let i = 0, n = Math.round( seconds * 30 ); i < n; i ++ ) {

			await go( 1 / 30, state( i / n ) );
			await shot( `f${ String( f ++ ).padStart( 4, '0' ) }`, from );

		}

	}

} finally { await browser.close(); await vite?.stop?.(); }
process.exit();
