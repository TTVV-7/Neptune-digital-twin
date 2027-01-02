// node scripts/shots-crowd.mjs <folder>: City Drive's people by themselves (crowd.js): all of them walking, close up
// and far off, one at every point of each move, and dyed. PHONE=1: a phone's.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';

const [ folder = '.' ] = process.argv.slice( 2 ), phone = !! process.env.PHONE, PORT = Number( process.env.PORT ?? 5611 ), W = 1800, H = 900;
mkdirSync( folder, { recursive: true } );
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	const page = await browser.newPage( { viewport: { width: W, height: H }, hasTouch: phone } );
	page.on( 'pageerror', e => console.error( 'page error:', String( e ) ) );
	page.on( 'console', m => /error|warn/.test( m.type() ) && console.log( m.text().slice( 0, 1500 ) ) );
	await page.route( '**/blank', route => route.fulfill( { contentType: 'text/html', body: '<body></body>' } ) );
	await page.goto( `http://127.0.0.1:${ PORT }/blank` );
	const kinds = await page.evaluate( async ( [ path, w, h ] ) => {

		const began = performance.now();
		window.lab = await ( await import( path ) ).start( w, h );
		console.log( 'ready in', performance.now() - began );
		return { kinds: lab.crowd.kinds.length, people: lab.crowd.people };

	}, [ `/@fs${ join( import.meta.dirname, 'preview/crowd.js' ) }`, W, H ] );
	console.log( JSON.stringify( kinds.people.slice( 0, 4 ) ) );
	const shot = async ( name, list, eye, to, fov ) => { await page.evaluate( ( [ a, b, c, d ] ) => lab.stand( a, b, c, d ), [ list, eye, to, fov ] ); await page.screenshot( { path: join( folder, `${ name }.png` ) } ); };
	const half = kinds.kinds / 2, all = far => Array.from( { length: kinds.kinds }, ( _, kind ) => ( { kind, far, phase: kind * 0.37 % 1, x: ( kind % half - ( half - 1 ) / 2 ) * 0.92, z: kind < half ? 0 : - 1.6, turn: 0.35 } ) );
	await shot( 'all', all( false ), [ 0, 2, 16 ], [ 0, 0.75, 0 ], 24 );
	await shot( 'all-far', all( true ), [ 0, 2, 16 ], [ 0, 0.75, 0 ], 24 );
	await shot( 'close', [ 0, 1, 2, 3, 4 ].map( kind => ( { kind, does: [ 'idle', 'talk', 'phone', 'look', 'idle' ][ kind ], stir: 0, x: ( kind - 2 ) * 0.8, turn: ( 2 - kind ) * 0.15 } ) ), [ 0, 1.5, 5 ], [ 0, 0.95, 0 ], 24 );
	for ( const kind of [ 0, 1 ] ) for ( const move of [ 'walk', 'run', 'reading' ] ) await shot( `${ move }-${ kind }`, Array.from( { length: 12 }, ( _, i ) => ( { kind, move, phase: i / 12, x: ( i - 5.5 ) * 0.95, turn: Math.PI / 2 } ) ), [ 0, 1.3, 15 ], [ 0, 0.9, 0 ], 24 );
	for ( const does of [ 'idle', 'look', 'phone', 'talk' ] ) await shot( does, Array.from( { length: 12 }, ( _, i ) => ( { kind: i % 2, does, stir: 0, rest: Math.floor( i / 2 ) / 6, x: ( i - 5.5 ) * 0.95, turn: 0.4 } ) ), [ 0, 1.5, 15 ], [ 0, 0.9, 0 ], 24 );
	await shot( 'dyed', Array.from( { length: 24 }, ( _, i ) => ( { kind: [ 0, 3, 6, 7, 8, 9 ][ i % 6 ] , dyed: true, pick: i * 0.618 % 1, phase: i * 0.37 % 1, x: ( i % 12 - 5.5 ) * 0.92, z: i < 12 ? 0 : - 1.6, turn: 0.35 } ) ), [ 0, 2, 16 ], [ 0, 0.75, 0 ], 24 );

} finally { await browser.close(); await vite.stop?.(); }
process.exit();
