// node scripts/preview/shoot.mjs <folder> <what:view[:ground]> ...: pictures of models.html's
// builds, served by vite (scripts/preview/vite.config.mjs), in Chromium.
import { join } from 'node:path';
import { createServer } from 'vite';
import { createRequire } from 'node:module';

let chromium;
try {

	( { chromium } = createRequire( import.meta.url )( 'playwright' ) );

} catch {

	( { chromium } = createRequire( '/opt/node-tools/' )( 'playwright' ) );

}

const [ out = '.', ...shots ] = process.argv.slice( 2 );
const server = await createServer( { configFile: join( import.meta.dirname, 'vite.config.mjs' ) } );
await server.listen();
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader' ] } );
const page = await browser.newPage( { viewport: { width: 900, height: 700 } } );
page.on( 'pageerror', err => console.error( err.message ) );
page.on( 'console', m => { if ( m.type() === 'error' || m.type() === 'warning' ) console.error( m.text() ); } );
for ( const shot of shots ) {

	const [ what, view = '6,2,35', ground = 'grey', named, reach = 30 ] = shot.split( ':' );
	const name = named || what;
	await page.goto( `http://localhost:${ process.env.PORT ?? 5199 }/scripts/preview/models.html?what=${ what }&view=${ view }&ground=${ ground }&reach=${ reach }${ process.env.ENV ? '&env=1' : '' }` );
	await page.waitForFunction( () => window.rendered, null, { timeout: 120000 } );
	await page.screenshot( { path: join( out, `${ name }.png` ) } );
	console.log( 'shot', name );

}

await browser.close();
await server.close();
