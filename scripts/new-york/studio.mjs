// The preview studio look.mjs asks for pictures: one browser page (studio.html) that draws a few buildings as the
// game does, one picture at a time for whoever asks.  node scripts/new-york/studio.mjs   (STUDIO_PORT, default 5330)
import { createServer as http } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { createServer } from 'vite';

const PORT = Number( process.env.STUDIO_PORT ?? 5330 ), ROOT = join( import.meta.dirname, '..', '..' );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
// (No watching: a page that starts again half way through a picture helps no one. POST /again starts it afresh.)
const vite = await createServer( { root: ROOT, publicDir: join( ROOT, 'drive', 'public' ), cacheDir: join( ROOT, 'node_modules', '.vite-studio' ), server: { port: PORT + 1, strictPort: true, hmr: false, watch: null }, logLevel: 'warn', optimizeDeps: { entries: [ 'scripts/new-york/studio.html' ] } } );
await vite.listen();
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
let page = null, said = [];
async function open() {

	await page?.close();
	page = await browser.newPage( { viewport: { width: 1600, height: 1200 } } );
	page.on( 'pageerror', err => said.push( err.message ) );
	page.on( 'console', m => { if ( [ 'error', 'warning' ].includes( m.type() ) && ! /swiftshader|GPU stall|deprecated/i.test( m.text() ) ) said.push( m.text().slice( 0, 600 ) ); } );
	await page.goto( `http://localhost:${ PORT + 1 }/scripts/new-york/studio.html` );
	await page.waitForFunction( () => window.ready, null, { timeout: 60000 } );

}

await open();
let turn = Promise.resolve();
const server = http( ( req, res ) => {

	const chunks = [];
	req.on( 'data', c => chunks.push( c ) );
	req.on( 'end', () => {

		turn = turn.then( async () => {

			try {

				if ( req.url === '/again' ) { vite.moduleGraph.invalidateAll(); await open(); return res.end( 'ok' ); }
				said = [];
				const { shots, ...rest } = JSON.parse( Buffer.concat( chunks ) ), pictures = [];
				for ( const { view, size, sun } of shots ) {

					const info = await page.evaluate( o => window.show( o ), { ...rest, view, size, sun } );
					pictures.push( { ...info, png: ( await page.locator( 'canvas' ).screenshot( { type: 'jpeg', quality: 92 } ) ).toString( 'base64' ) } );

				}

				res.end( JSON.stringify( { pictures, said } ) );

			} catch ( err ) {

				res.statusCode = 500;
				res.end( JSON.stringify( { error: err.message, said } ) );
				await open().catch( () => {} );

			}

		} );

	} );

} );
server.keepAliveTimeout = 0; // (a caller busy for a while between two pictures would find its line cut)
server.listen( PORT, '127.0.0.1', () => console.log( 'studio ready', PORT ) );
process.on( 'SIGTERM', async () => { await browser.close(); await vite.close(); process.exit(); } );
