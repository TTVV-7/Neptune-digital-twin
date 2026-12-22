// npm run test:city-packed: City Drive's bigger models fetched gzipped, a phone's lighter ones, and the plain
// file where there's no packed one (packed.js).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';

globalThis.document = { baseURI: 'https://worlddrive.app/' };
const { PACKED, askAhead, packed } = await import( '../src/drive-app/city/packed.js' );

// A site that has some files, and a loader that hands back what it read.
function site( files ) {

	const asked = [], bytes = new TextEncoder();
	const fetcher = async path => { asked.push( path ); return path in files ? new Response( files[ path ] ) : new Response( '', { status: 404 } ); };
	const make = options => packed( { load( url, done ) { done( `plain ${ url }` ); }, parseAsync: async data => new TextDecoder().decode( data ) }, { fetcher, ...options } );
	return { asked, fetcher, gz: text => gzipSync( bytes.encode( text ) ), read: ( loader, url ) => new Promise( ( done, fail ) => loader.load( url, done, null, fail ) ), make };

}

test( 'every packed file is one the site has', () => {

	for ( const file of PACKED ) assert.ok( [ '../drive/public/', '../public/' ].some( from => existsSync( new URL( from + file, import.meta.url ) ) ), file );

} );

test( 'packed, a phone\'s lighter one, plain without a packed one, and others left alone', async () => {

	const files = {}, { asked, gz, read, make } = site( files );
	Object.assign( files, { '/cities/kit/street.glb.gz': gz( 'street' ), '/cities/kit/street-small.glb.gz': gz( 'small street' ), '/rides/boats.glb': 'boats' } );
	assert.equal( await read( make(), '/cities/kit/street.glb' ), 'street' );
	assert.equal( await read( make( { small: true } ), '/cities/kit/street.glb' ), 'small street' );
	assert.equal( await read( make(), '/rides/boats.glb' ), 'boats' );
	assert.deepEqual( asked.slice( - 2 ), [ '/rides/boats.glb.gz', '/rides/boats.glb' ] );
	assert.equal( await read( make(), '/rides/other.glb' ), 'plain /rides/other.glb' );
	assert.equal( await read( make(), '/rides/planes.glb' ), 'plain /rides/planes.glb' );

} );

test( 'one asked for ahead isn\'t asked for again', async () => {

	const files = {}, { asked, fetcher, gz, read, make } = site( files );
	files[ '/cities/kit/props.glb.gz' ] = gz( 'props' );
	askAhead( '/cities/kit/props.glb', { fetcher } );
	assert.equal( await read( make(), '/cities/kit/props.glb' ), 'props' );
	assert.equal( asked.length, 1 );

} );
