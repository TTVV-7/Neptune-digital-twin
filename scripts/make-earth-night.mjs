// node scripts/make-earth-night.mjs [--night=<picture>] (npm run make-earth-night): makes
// drive/public/earth/lights.webp, the Earth's city lights at night, which the day and night on the
// Earth (src/drive-app/daylight.js) lays over its night side: on the globe (our own Earth's picture and
// Google's tiles alike) and, as the glow over a town, while driving there after dark.
//
// The source is NASA's "Earth at night" (NASA Visible Earth, Black Marble: public domain), 4096 × 2048
// from 180° W, as the three-globe package's example has it (example/img/earth-night.jpg: the same
// tarball scripts/make-earth.mjs takes the Blue Marble from), or a copy given with --night=. That
// picture has the land drawn faintly blue under its lights; only the lights are kept, as grey: the
// warm lights are red where the blue land isn't (R − 0.45 B, less a floor), lifted a little
// (power 0.7). The colour is the shader's.

import { mkdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';

const SIZE = [ 4096, 2048 ];
const QUALITY = 80;
// How the lights are told from the land: red less this much of the blue, less FLOOR, over SPAN is full.
const BLUE = 0.45;
const FLOOR = 6;
const SPAN = 55;
const LIFT = 0.7;
const NIGHT = {
	tarball: 'https://registry.npmjs.org/three-globe/-/three-globe-2.45.6.tgz',
	file: 'package/example/img/earth-night.jpg',
};

const given = Object.fromEntries( process.argv.slice( 2 ).map( arg => arg.replace( /^--/, '' ).split( '=' ) ) );
const out = new URL( '../drive/public/earth/', import.meta.url );
mkdirSync( out, { recursive: true } );
const file = new URL( 'lights.webp', out ).pathname;
const source = given.night ? readFileSync( given.night ) : await fromTarball();
const { data, info } = await sharp( source ).resize( SIZE[ 0 ], SIZE[ 1 ], { fit: 'fill', kernel: 'lanczos3' } ).removeAlpha().raw().toBuffer( { resolveWithObject: true } );
const grey = Buffer.alloc( info.width * info.height );
for ( let i = 0; i < grey.length; i ++ ) {

	const r = data[ i * 3 ], b = data[ i * 3 + 2 ];
	const lit = Math.min( 1, Math.max( 0, r - BLUE * b - FLOOR ) / SPAN );
	grey[ i ] = Math.round( 255 * lit ** LIFT );

}

await sharp( grey, { raw: { width: info.width, height: info.height, channels: 1 } } ).webp( { quality: QUALITY, effort: 6 } ).toFile( file );
console.log( `earth/lights.webp: ${ info.width } × ${ info.height }, ${ ( readFileSync( file ).length / 1024 ).toFixed( 0 ) } KB` );

// The picture, out of three-globe's tarball on npm (a gzipped tar: 512-byte headers, the name in the
// first 100 bytes, the size in octal at 124, each file padded to 512).
async function fromTarball() {

	const response = await fetch( NIGHT.tarball );
	if ( ! response.ok ) throw new Error( `${ NIGHT.tarball }: ${ response.status }. Give a copy with --night=` );
	const tar = gunzipSync( Buffer.from( await response.arrayBuffer() ) );
	for ( let at = 0; at + 512 <= tar.length; ) {

		const name = tar.toString( 'utf8', at, at + 100 ).replace( /\0.*$/s, '' );
		if ( ! name ) break;
		const size = parseInt( tar.toString( 'utf8', at + 124, at + 136 ).replace( /\0.*$/s, '' ).trim(), 8 ) || 0;
		if ( name === NIGHT.file ) return tar.subarray( at + 512, at + 512 + size );
		at += 512 + Math.ceil( size / 512 ) * 512;

	}

	throw new Error( `No ${ NIGHT.file } in ${ NIGHT.tarball }` );

}
