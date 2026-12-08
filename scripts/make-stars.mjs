// Makes drive/public/sky/stars.webp, the stars on the other worlds (sky.js's STAR_MAP), from NASA's
// Deep Star Maps 2020 (NASA/Goddard Space Flight Center Scientific Visualization Studio,
// https://svs.gsfc.nasa.gov/4851/): the 8k star map, all round in the sky's own frame (J2000 right
// ascension and declination, equirectangular, right ascension 0 in the middle growing to the left).
//
//   curl -o /tmp/starmap_2020_8k.exr https://svs.gsfc.nasa.gov/vis/a000000/a004800/a004851/starmap_2020_8k.exr
//   node --max-old-space-size=8000 scripts/make-stars.mjs /tmp/starmap_2020_8k.exr
//
// It's read with three.js's EXRLoader, whose rows come bottom up, so turned north up; halved to
// 4096 × 2048 (as fine as the cube it's baked into at the equator), each pixel the mean of four in
// linear light so a star's light is kept; then sRGB, 1.25 times as bright, as WebP at 85 (1.4 MB).
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { FloatType } from 'three';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';

const OUT = 'drive/public/sky/stars.webp';
const GAIN = 1.25;

const file = readFileSync( process.argv[ 2 ] );
const loader = new EXRLoader();
loader.setDataType( FloatType );
const { width, height, data } = loader.parse( file.buffer.slice( file.byteOffset, file.byteOffset + file.byteLength ) );
const channels = data.length / ( width * height );
const w = width / 2;
const h = height / 2;
const out = Buffer.alloc( w * h * 3 );
const srgb = v => {

	const c = Math.min( 1, Math.max( 0, v ) );
	return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow( c, 1 / 2.4 ) - 0.055;

};

for ( let y = 0; y < h; y ++ ) {

	// Row y from the top is the loader's rows from the bottom.
	const rows = [ height - 1 - 2 * y, height - 2 - 2 * y ];
	for ( let x = 0; x < w; x ++ ) {

		for ( let c = 0; c < 3; c ++ ) {

			let sum = 0;
			for ( const row of rows ) for ( const col of [ 2 * x, 2 * x + 1 ] ) {

				const v = data[ ( row * width + col ) * channels + c ];
				sum += Number.isFinite( v ) ? v : 0;

			}

			out[ ( y * w + x ) * 3 + c ] = Math.round( Math.min( 1, srgb( sum / 4 ) * GAIN ) * 255 );

		}

	}

}

await sharp( out, { raw: { width: w, height: h, channels: 3 } } ).webp( { quality: 85, effort: 6 } ).toFile( OUT );
console.log( OUT, w, h );
