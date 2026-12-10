// node scripts/make-bennu.mjs: makes drive/public/bennu/height.bin and
// drive/public/bennu/colour.webp, World Drive's Bennu (src/drive-app/body.js, worlds.js), from the
// USGS's public copies of NASA OSIRIS-REx's global maps of the asteroid: the body-fixed X, Y and Z
// of every pixel of the 5 cm global mosaic on shape model v28 (Bennu_global_FB34_FB56_ShapeV28_
// BodyFixedXYZ.zip, 4.6 GB, read straight from the zip as it streams, never saved), and the same
// mosaic itself (the USGS's cloud-optimised copy, 15,714 × 7,857 bytes, 360 × 180° from 180° W).
// All are public domain.
//
// Heights come out as every far world's do: 2880 × 1440 little-endian signed 16-bit values, 8 to the
// degree, rows from 90° N and columns from 180° W, each its cell's middle; but in centimetres
// (worlds.js's heights.step 0.01: Bennu is 490 m across, its whole relief ±40 m), over RADIUS, its
// mean radius. The picture is 4096 × 2048, from 180° W, as WebP. Latitudes are planetocentric and
// longitudes east, as the maps have them.
//
// The XYZ maps: each band a 31,417 × 15,709 grid of 32-bit floats (km), 87.27 to the degree from 0° E
// and 90° N, after a 126,339-byte header, deflated in the zip. Each of our cells is the mean of the
// points in it (about 120 of them), and its height the length of that mean point less RADIUS. They
// cover the whole asteroid; a cell with no point (none here, but in case) is filled from round it.
//
// The mosaic is the same grey Bennu is (it reflects 4.4% of the light: as dark as asphalt): evened out
// to a mean of 120 and given a faint warm grey; how dark it is, the look's (body.js).

import { mkdirSync, writeFileSync } from 'node:fs';
import { createInflateRaw } from 'node:zlib';
import sharp from 'sharp';

const COLUMNS = 2880;
const ROWS = 1440;
const PICTURE = [ 4096, 2048 ];
const STEP = 0.01;
const XYZ = 'https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Bennu/Bennu_global_FB34_FB56_ShapeV28_BodyFixedXYZ.zip';
const MOSAIC = 'https://asc-pds-services.s3.us-west-2.amazonaws.com/wms_basemaps3/asteroid_belt/Bennu/Bennu_FB34_FB56_ShapeV28_GroundControl_MinnaertPhase30_degrees_cog.tif';
// Each band's .tif in the zip: where its local header is and how many bytes it's deflated to.
const BANDS = [
	{ name: 'X', header: 4108, size: 1689660011 },
	{ name: 'Y', header: 1689668358, size: 1688560206 },
	{ name: 'Z', header: 3378232808, size: 1224555170 },
];
const GRID = { width: 31417, height: 15709, skip: 126339 };
const SPREAD = 38;
const COLOURS = [ [ 0.95, 0.94, 0.92 ], [ 1, 0.98, 0.95 ] ];
const KNOWN = [
	[ 'Roc Saxum', - 23.46, 25.36 ],
	[ 'Benben Saxum', - 45.86, 127.59 ],
	[ 'Hokioi (Nightingale)', 55.07, 41.78 ],
	[ 'Simurgh Saxum', - 25.32, 4.05 ],
];

async function get( url, range = null ) {

	const response = await fetch( url, range ? { headers: { Range: `bytes=${ range[ 0 ] }-${ range[ 1 ] }` } } : {} );
	if ( ! response.ok ) throw new Error( `${ url }: ${ response.status }` );
	return response;

}

// One band, streamed from the zip and inflated as it comes: the sum of its points in each of our
// cells, and how many there were.
async function band( { name, header, size } ) {

	const head = Buffer.from( await ( await get( XYZ, [ header, header + 29 ] ) ).arrayBuffer() );
	if ( head.readUInt32LE( 0 ) !== 0x04034b50 ) throw new Error( `${ name }: no zip entry at ${ header }` );
	const start = header + 30 + head.readUInt16LE( 26 ) + head.readUInt16LE( 28 );
	const body = ( await get( XYZ, [ start, start + size - 1 ] ) ).body;
	const sums = new Float64Array( COLUMNS * ROWS );
	const counts = new Uint32Array( COLUMNS * ROWS );
	const { width: W, height: H, skip } = GRID;
	const columnOf = new Int32Array( W );
	// Its columns from 0° E; ours from 180° W.
	for ( let x = 0; x < W; x ++ ) columnOf[ x ] = ( Math.floor( ( x + 0.5 ) / W * COLUMNS ) + COLUMNS / 2 ) % COLUMNS;
	const rowBytes = W * 4;
	let skipped = 0;
	let row = 0;
	let pending = Buffer.alloc( 0 );
	const inflate = createInflateRaw();
	const done = new Promise( ( resolve, reject ) => {

		inflate.on( 'data', chunk => {

			if ( skipped < skip ) {

				const take = Math.min( skip - skipped, chunk.length );
				skipped += take;
				chunk = chunk.subarray( take );

			}

			pending = pending.length ? Buffer.concat( [ pending, chunk ] ) : chunk;
			let at = 0;
			while ( pending.length - at >= rowBytes && row < H ) {

				const r = Math.min( ROWS - 1, Math.floor( ( row + 0.5 ) / H * ROWS ) ) * COLUMNS;
				for ( let x = 0; x < W; x ++ ) {

					const v = pending.readFloatLE( at + x * 4 );
					if ( ! Number.isFinite( v ) || Math.abs( v ) > 1 ) continue;
					sums[ r + columnOf[ x ] ] += v;
					counts[ r + columnOf[ x ] ] ++;

				}

				at += rowBytes;
				row ++;

			}

			pending = Buffer.from( pending.subarray( at ) );

		} );
		inflate.on( 'end', resolve );
		inflate.on( 'error', reject );

	} );
	for await ( const chunk of body ) if ( ! inflate.write( chunk ) ) await new Promise( resolve => inflate.once( 'drain', resolve ) );
	inflate.end();
	await done;
	if ( row < H ) throw new Error( `${ name }: only ${ row } of ${ H } rows` );
	console.log( `bennu: band ${ name } read` );
	return { sums, counts };

}

// Fills `values` where `weights` is 0 from the mean of the cells round it, ring by ring.
function fill( values, weights ) {

	let empty = weights.reduce( ( n, w ) => n + ( w ? 0 : 1 ), 0 );
	while ( empty ) {

		const next = Float64Array.from( weights );
		for ( let r = 0; r < ROWS; r ++ ) for ( let c = 0; c < COLUMNS; c ++ ) {

			const k = r * COLUMNS + c;
			if ( weights[ k ] ) continue;
			let [ sum, n ] = [ 0, 0 ];
			for ( const [ dr, dc ] of [ [ - 1, 0 ], [ 1, 0 ], [ 0, - 1 ], [ 0, 1 ] ] ) {

				const rr = r + dr;
				if ( rr < 0 || rr >= ROWS ) continue;
				const kk = rr * COLUMNS + ( c + dc + COLUMNS ) % COLUMNS;
				if ( weights[ kk ] ) [ sum, n ] = [ sum + values[ kk ], n + 1 ];

			}

			if ( n ) {

				values[ k ] = sum / n;
				next[ k ] = 1;
				empty --;

			}

		}

		weights.set( next );

	}

}

const out = new URL( '../drive/public/bennu/', import.meta.url );
mkdirSync( out, { recursive: true } );

// --- the heights ---

const [ x, y, z ] = await Promise.all( BANDS.map( band ) );
const radii = new Float64Array( COLUMNS * ROWS );
const known = new Float64Array( COLUMNS * ROWS );
for ( let k = 0; k < radii.length; k ++ ) {

	const n = x.counts[ k ];
	if ( ! n || y.counts[ k ] !== n || z.counts[ k ] !== n ) continue;
	radii[ k ] = 1000 * Math.hypot( x.sums[ k ] / n, y.sums[ k ] / n, z.sums[ k ] / n );
	known[ k ] = 1;

}

console.log( `bennu: ${ known.reduce( ( a, b ) => a + b, 0 ) } of ${ known.length } cells measured` );
fill( radii, known );
// Its mean radius over the whole surface (each cell by its area), to the centimetre: what the heights
// are over (worlds.js's radius).
let [ area, weighted ] = [ 0, 0 ];
for ( let r = 0; r < ROWS; r ++ ) {

	const a = Math.cos( ( 90 - ( r + 0.5 ) / 8 ) * Math.PI / 180 );
	for ( let c = 0; c < COLUMNS; c ++ ) [ area, weighted ] = [ area + a, weighted + a * radii[ r * COLUMNS + c ] ];

}

const RADIUS = Math.round( weighted / area * 100 ) / 100;
const heights = new Int16Array( COLUMNS * ROWS );
for ( let k = 0; k < heights.length; k ++ ) heights[ k ] = Math.round( ( radii[ k ] - RADIUS ) / STEP );
// The poles' rows as one value each (their cells all meet at the pole), so the ground closes there.
for ( const r of [ 0, ROWS - 1 ] ) {

	let sum = 0;
	for ( let c = 0; c < COLUMNS; c ++ ) sum += heights[ r * COLUMNS + c ];
	heights.fill( Math.round( sum / COLUMNS ), r * COLUMNS, ( r + 1 ) * COLUMNS );

}

let [ low, high, lowAt, highAt ] = [ Infinity, - Infinity, 0, 0 ];
heights.forEach( ( h, i ) => {

	if ( h < low ) [ low, lowAt ] = [ h, i ];
	if ( h > high ) [ high, highAt ] = [ h, i ];

} );
writeFileSync( new URL( 'height.bin', out ), Buffer.from( heights.buffer ) );
const where = i => `${ ( 90 - ( Math.floor( i / COLUMNS ) + 0.5 ) / 8 ).toFixed( 2 ) }, ${ ( - 180 + ( i % COLUMNS + 0.5 ) / 8 ).toFixed( 2 ) }`;
const m = v => ( v * STEP ).toFixed( 2 );
console.log( `bennu: mean radius ${ RADIUS } m; ${ m( low ) } m (${ where( lowAt ) }) to ${ m( high ) } m (${ where( highAt ) }) over it` );
const cell = ( lat, lon ) => Math.min( ROWS - 1, Math.floor( ( 90 - lat ) * 8 ) ) * COLUMNS + Math.floor( ( ( lon + 540 ) % 360 ) * 8 ) % COLUMNS;
for ( const [ name, lat, lon ] of KNOWN ) console.log( `  ${ name } (${ lat }, ${ lon }): ${ m( heights[ cell( lat, lon ) ] ) } m` );
for ( const lon of [ 0, 90, 180, - 90 ] ) console.log( `  equator ${ lon } E: ${ m( heights[ cell( 0, lon ) ] ) } m` );
for ( const lat of [ 90, - 90 ] ) console.log( `  pole ${ lat }: ${ m( heights[ cell( lat, 0 ) ] ) } m` );

// --- the picture ---

const mosaic = Buffer.from( await ( await get( MOSAIC ) ).arrayBuffer() );
const grey = await sharp( mosaic, { limitInputPixels: false } ).resize( ...PICTURE, { fit: 'fill', kernel: 'lanczos3' } ).greyscale().raw().toBuffer();
let [ sum, squares, n ] = [ 0, 0, 0 ];
for ( const v of grey ) if ( v > 0 ) [ sum, squares, n ] = [ sum + v, squares + v * v, n + 1 ];
const mean = sum / n;
const spread = Math.sqrt( squares / n - mean * mean );
const rgb = Buffer.alloc( grey.length * 3 );
for ( let i = 0; i < grey.length; i ++ ) {

	const v = Math.max( 0, Math.min( 255, 120 + ( grey[ i ] - mean ) / spread * SPREAD ) ) / 255;
	const t = Math.max( 0, Math.min( 1, v ) );
	const tone = COLOURS[ 0 ].map( ( d, k ) => d + ( COLOURS[ 1 ][ k ] - d ) * t );
	for ( let k = 0; k < 3; k ++ ) rgb[ i * 3 + k ] = Math.max( 0, Math.min( 255, Math.round( 255 * v * tone[ k ] ) ) );

}

const picture = await sharp( rgb, { raw: { width: PICTURE[ 0 ], height: PICTURE[ 1 ], channels: 3 } } ).webp( { quality: 72 } ).toBuffer();
writeFileSync( new URL( 'colour.webp', out ), picture );
console.log( `bennu: ${ picture.length } bytes of picture (from a mean of ${ mean.toFixed( 1 ) } and a spread of ${ spread.toFixed( 1 ) })` );
