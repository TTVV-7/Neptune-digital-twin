// Pictures of City Drive's crops by themselves (crops.html), in under a minute:
//   node scripts/preview/crops.mjs <out folder> [corn,grain,canola...]       PHONE=1: as a phone draws them; PLAIN=1: the old plain shapes
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import config from './vite.config.mjs';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const [ , , out, list = 'corn,grain,canola' ] = process.argv, phone = process.env.PHONE === '1';
mkdirSync( out, { recursive: true } );
const server = await createServer( { ...config, configFile: false } );
await server.listen();
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const page = await ( await browser.newContext( { viewport: { width: 1280, height: 720 }, hasTouch: phone } ) ).newPage();
page.on( 'console', m => /error|warn/.test( m.type() ) && ! /GPU stall/.test( m.text() ) && console.log( m.text().slice( 0, 1500 ) ) );
page.on( 'pageerror', e => console.log( String( e ) ) );
await page.goto( `http://localhost:${ config.server.port }/scripts/preview/crops.html` );
await page.waitForFunction( () => window.ready );
const lane = Array.from( { length: 60 }, ( _, i ) => [ - 6 + i * 0.5, 22, 90 ] );
const VIEWS = {
	road: { at: [ 0, 0, 1.7 ], look: [ 30, 9, 1.4 ] }, edge: { at: [ 0, 2, 1.6 ], look: [ 1, 12, 1.1 ] }, car: { at: [ - 9, 22, 3.4 ], look: [ 8, 22, 0.8 ], drive: lane.slice( 0, 24 ) },
	track: { at: [ - 10, 16, 9 ], look: [ 14, 24, 0 ], drive: lane }, above: { at: [ - 150, 30, 60 ], look: [ 60, 60, 0 ] },
};
for ( const crop of list.split( ',' ) ) for ( const [ view, one ] of Object.entries( VIEWS ) ) {

	if ( process.env.VIEWS && ! process.env.VIEWS.split( ',' ).includes( view ) ) continue;
	console.log( crop, view, JSON.stringify( await page.evaluate( a => window.show( a ), { crop, ...one, plain: process.env.PLAIN === '1' } ) ) );
	await page.screenshot( { path: join( out, `${ crop }-${ view }.png` ) } );

}

await browser.close();
await server.close();
process.exit( 0 );
