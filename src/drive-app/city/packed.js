// City Drive's bigger models sent gzipped: Cloudflare packs a page's scripts on their way, but no .glb, and
// these came to 10 MB of a phone's wait. The site's build writes each one's <file>.gz beside it
// (vite.drive.config.js); where that isn't there (the dev server), or the browser can't open it, the plain
// file's fetched as before.
import { fetchAgain } from '../fetch-again.js';

// The files packed, from the site's root.
export const PACKED = [
	...[ 'street', 'street-small', 'traffic', 'traffic-small', 'foliage', 'foliage-small', 'people', 'people-small', 'props', 'pickup-small' ].map( name => `cities/kit/${ name }.glb` ),
	...[ 'boats', 'planes' ].map( name => `rides/${ name }.glb` ),
	'library/pickup-truck.glb',
];
// A phone's stand-ins: lighter, or without what a phone never draws (scripts/make-phone-kit.mjs).
const SMALLER = {
	'library/pickup-truck.glb': 'cities/kit/pickup-small.glb',
	...Object.fromEntries( [ 'street', 'traffic', 'foliage', 'people' ].map( name => [ `cities/kit/${ name }.glb`, `cities/kit/${ name }-small.glb` ] ) ),
};

const coming = new Map();

const pathOf = url => new URL( url, document.baseURI ).pathname.slice( 1 );

async function unpacked( path, fetcher ) {

	const packed = await fetcher( `/${ path }.gz` );
	if ( ! packed.ok || /html/.test( packed.headers.get( 'Content-Type' ) ?? '' ) ) throw new Error( `no ${ path }.gz` );
	return new Response( packed.body.pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer();

}

// A file's bytes, unpacked, whichever way it can be had.
async function bytesOf( path, fetcher = fetchAgain ) {

	if ( PACKED.includes( path ) && typeof DecompressionStream !== 'undefined' ) try { return await unpacked( path, fetcher ); } catch { /* the plain one, then */ }
	const plain = await fetcher( `/${ path }` );
	if ( ! plain.ok ) throw new Error( `${ path }: ${ plain.status }` );
	return plain.arrayBuffer();

}

/**
 * A glTF loader that takes these files packed, and whatever askAhead() has already asked for.
 * @param small whether to take a phone's stand-in where there is one
 */
export function packed( loader, { small = false, fetcher } = {} ) {

	const plain = loader.load;
	loader.load = function ( url, onLoad, onProgress, onError ) {

		const asked = pathOf( url ), path = small ? SMALLER[ asked ] ?? asked : asked, early = coming.get( path );
		if ( ! early && ! PACKED.includes( path ) ) return plain.call( this, url, onLoad, onProgress, onError );
		coming.delete( path );
		// (Anything amiss: the file as it always was.)
		( early ?? bytesOf( path, fetcher ) ).then( bytes => this.parseAsync( bytes, new URL( '.', new URL( url, document.baseURI ) ).href ) ).then( onLoad, () => plain.call( this, url, onLoad, onProgress, onError ) );

	};

	return loader;

}

// Asks for a model before it's wanted, so it comes while there's something else to wait for.
export function askAhead( url, { small = false, fetcher } = {} ) {

	const asked = pathOf( url ), path = small ? SMALLER[ asked ] ?? asked : asked;
	if ( coming.has( path ) ) return;
	const bytes = bytesOf( path, fetcher );
	bytes.catch( () => {} );
	coming.set( path, bytes );

}
