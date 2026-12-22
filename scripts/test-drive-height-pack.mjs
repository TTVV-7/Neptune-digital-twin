// node --test scripts/test-drive-height-pack.mjs: the other worlds' heights as the page fetches them
// (src/drive-app/height-pack.js): packed, much smaller, and exactly the same once unpacked; and the
// raw file when there's no pack, or it's broken.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fetchHeights, foldHeights, unfoldHeights } from '../src/drive-app/height-pack.js';
import { OFF_EARTH, WORLDS } from '../src/drive-app/worlds.js';

const heightsOf = id => {

	const file = readFileSync( new URL( `../drive/public/${ id }/height.bin`, import.meta.url ) );
	return new Int16Array( file.buffer.slice( file.byteOffset, file.byteOffset + file.length ) );

};

test( 'every world\'s heights come back exactly as they were', async () => {

	for ( const id of OFF_EARTH ) {

		const { columns, rows } = WORLDS[ id ].heights;
		const raw = heightsOf( id );
		const back = await unfoldHeights( foldHeights( raw, columns ), columns, rows );
		assert.ok( Buffer.from( raw.buffer ).equals( Buffer.from( back.buffer ) ), id );

	}

} );

test( 'steps too big for 16 bits wrap round and back', async () => {

	const raw = new Int16Array( [ - 32768, 32767, - 32768, 32767, 32767, - 32768, 0, - 1, 1, - 32768, - 32768, 32767 ] );
	assert.deepEqual( await unfoldHeights( foldHeights( raw, 4 ), 4, 3 ), raw );

} );

test( 'the page asks for the pack, and for the raw file where it\'s missing, broken or not to be had', async () => {

	const world = { url: '/moon/height.bin', columns: WORLDS.moon.heights.columns, rows: WORLDS.moon.heights.rows };
	const raw = heightsOf( 'moon' );
	const pack = deflateSync( foldHeights( raw, world.columns ) );
	assert.ok( pack.length < raw.byteLength * 0.7, `${ pack.length } of ${ raw.byteLength }` );
	const warn = console.warn;
	console.warn = () => {};
	try {

		for ( const [ how, packed, answer, asked ] of [
			[ 'packed', true, () => new Response( pack ), [ '/moon/height.pack' ] ],
			[ 'no pack there', true, () => new Response( 'Not found', { status: 404 } ), [ '/moon/height.pack', '/moon/height.bin' ] ],
			[ 'a page in its place', true, () => new Response( '<!doctype html>' ), [ '/moon/height.pack', '/moon/height.bin' ] ],
			[ 'cut short', true, () => new Response( pack.subarray( 0, 1000 ) ), [ '/moon/height.pack', '/moon/height.bin' ] ],
			[ 'the dev server', false, null, [ '/moon/height.bin' ] ],
		] ) {

			const urls = [];
			const got = await fetchHeights( world, { packed, get: async url => {

				urls.push( url );
				return url.endsWith( '.pack' ) ? answer() : new Response( raw );

			} } );
			assert.deepEqual( urls, asked, how );
			assert.ok( Buffer.from( got.buffer ).equals( Buffer.from( raw.buffer ) ), how );

		}

		await assert.rejects( fetchHeights( world, { packed: true, get: async () => new Response( '', { status: 503 } ) } ), /503/ );

	} finally {

		console.warn = warn;

	}

} );
