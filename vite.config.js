import { createReadStream, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

// Variable names accepted for the Google Maps key, matched case-insensitively, so a key
// stored in a cloud environment or shell (e.g. GOOGLE_MAPS_API_KEY or google_api) works
// as well as VITE_GOOGLE_MAPS_API_KEY in .env.local. GOOGLE_API_KEY is deliberately left out:
// it often holds a different Google key (e.g. Gemini), and whatever is used here ends up
// readable in the built site. vite.drive.config.js (World Drive) reads the same names.
export const GOOGLE_KEY_NAMES = [
	'VITE_GOOGLE_MAPS_API_KEY',
	'GOOGLE_MAPS_API_KEY',
	'GOOGLE_MAPS_KEY',
	'GOOGLE_MAPS_API',
	'GOOGLE_API',
];

export default defineConfig( ( { command, mode } ) => {

	const env = loadEnv( mode, process.cwd(), '' );
	const byName = new Map( Object.entries( env ).map( ( [ name, value ] ) => [ name.toLowerCase(), value ] ) );
	// `npm run deploy` builds with --mode cloudflare, and Vercel (vercel.json) with --mode server:
	// there the API hands the key to signed-in users (src/cloud.js), so it's left out of the public
	// site. Any build on Vercel (which sets VERCEL) counts as one, so a changed build command can't
	// put the key from the project's settings into the site.
	// World Drive Build (--mode worlddrive, vite.drive.config.js) gets it from World Drive's server.
	const serverHasKey = mode === 'cloudflare' || mode === 'server' || mode === 'worlddrive' || !! process.env.VERCEL;
	const keyName = serverHasKey ? null : GOOGLE_KEY_NAMES.find( name => byName.get( name.toLowerCase() ) );
	const googleKey = keyName ? byName.get( keyName.toLowerCase() ) : '';
	if ( keyName && command === 'build' ) {

		console.log( `Google Maps key from ${ keyName } is embedded in dist/. Restrict it to your site in the Google Cloud console.` );

	}

	// TWIN_API=http://localhost:8787 (npm run dev:api) sends the app's /api requests to the local
	// Worker, for sign-in and cloud layouts. Without it the app runs on its own, as it always has.
	const api = env.TWIN_API;
	const server = api ? { proxy: { '/api': { target: api } }, watch: { ignored: [ '**/.wrangler/**' ] } } : {};

	return {
		// Relative base so the built site works from any sub-path (e.g. GitHub Pages).
		base: './',
		// three.js alone is ~600 kB, so the default 500 kB warning is just noise here.
		build: { chunkSizeWarningLimit: 1500 },
		server,
		plugins: mode === 'worlddrive' && command === 'serve' ? [ serveCities() ] : [],
		define: {
			'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify( googleKey ),
		},
	};

} );

// World Drive Build's own cities (docs/vancouver.md) are in drive/public/, which World Drive's
// build publishes at the site's root: the dev server for the editor alone serves them from there.
const TYPES = { json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

function serveCities() {

	return {
		name: 'own-cities',
		configureServer( server ) {

			for ( const city of [ 'vancouver', 'surrey', 'cities', 'ground' ] ) server.middlewares.use( `/${ city }/`, ( req, res, next ) => {

				const name = ( req.url ?? '' ).split( '?' )[ 0 ].replace( /^\//, '' );
				const file = join( fileURLToPath( new URL( `./drive/public/${ city }/`, import.meta.url ) ), name );
				if ( ! /^(?!.*\.\.)[\w./-]+$/.test( name ) || ! existsSync( file ) ) return next();
				res.setHeader( 'Content-Type', TYPES[ name.split( '.' ).pop() ] ?? 'application/octet-stream' );
				createReadStream( file ).pipe( res );

			} );
			if ( ! process.env.TWIN_API ) answerGround( server );

		},
	};

}

// What BC's ground is made of, asked of the province as the Worker does (worker/drive/ground.js).
export function answerGround( server ) {

	server.middlewares.use( '/api/ground', async ( req, res ) => {

		const { groundAsk, groundCell } = await import( './worker/drive/ground.js' );
		const address = groundAsk( new URL( req.url, 'http://localhost' ).searchParams );
		const text = address && await groundCell( address ).then( answer => answer.text() ).catch( () => null );
		res.statusCode = text ? 200 : address ? 502 : 400;
		res.setHeader( 'Content-Type', 'application/json' );
		res.end( text ?? undefined );

	} );

}
