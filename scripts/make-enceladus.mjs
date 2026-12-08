// node scripts/make-enceladus.mjs [radius.tif mosaic.tif]: makes drive/public/enceladus/height.bin and
// drive/public/enceladus/colour.webp, World Drive's Enceladus (src/drive-app/body.js, worlds.js), from the
// USGS's global maps of it made from NASA's Cassini: Bland et al.'s 2019 shape model (its radius grid)
// and the Cassini ISS global mosaic (100 m, high-pass filtered), fetched from the USGS's public copy
// unless copies are given. All are public domain.
//
// Heights come out as every far world's do: 2880 × 1440 little-endian signed 16-bit metres, 8 to the
// degree, rows from 90° N and columns from 180° W, each its cell's middle; the picture 4096 × 2048,
// from 180° W, as WebP. Latitudes are planetocentric and longitudes east, as the maps have them.
//
// The shape model: a GeoTIFF of 720 × 360 32-bit floats (2 to the degree, from 0° E), uncompressed, in
// strips of two rows; each the distance from Enceladus's centre less its mean radius (251.5 km), and
// -3.4e38 where the photogrammetry has nothing (the poles' last rows, a few patches). Its gaps are
// filled smoothly from round them (fill()), and it's laid onto our grid bilinearly: at 2.2 km a cell
// it's the moon's shape (256.6 × 251.4 × 248.3 km, its long axis toward Saturn) and its big relief,
// the made-up ground (worlds.js) the rest.
//
// The mosaic: 15840 × 7920 bytes (44 to the degree, from 0° E), uncompressed, one plane, 0 where
// there's none; averaged into 4096 × 2048, its gaps filled the same way, and given Enceladus's
// colours by brightness: the brightest thing in the solar system, fresh snow-white, its tiger stripes
// and old cratered ground a faint blue-grey.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const COLUMNS = 2880;
const ROWS = 1440;
const PICTURE = [ 4096, 2048 ];
const MOSAICS = 'https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Enceladus/';
const RADIUS = 251500;
const SHAPE = { file: 'enceladus_cassini_iss_shapemodel_bland_2019/enceladus_2019pm_radius.tif', width: 720, height: 360 };
const MOSAIC = { file: 'Cassini/Enceladus_Cassini_ISS_Global_Mosaic_100m_HPF.tif', width: 15840, height: 7920, offset: 64017 };
const COLOURS = [ [ 0.62, 0.7, 0.78 ], [ 0.98, 0.99, 1 ] ];
const SPREAD = 50;
const KNOWN = [
	[ 'Baghdad Sulcus', - 80, 25 ],
	[ 'Samarkand Sulci', 10, - 30 ],
	[ 'Sarandib Planitia', 5, - 60 ],
	[ 'Ali Baba', 55, 15 ],
];

async function read( given, file ) {

	if ( given ) return readFileSync( given );
	const response = await fetch( MOSAICS + file );
	if ( ! response.ok ) throw new Error( `${ file }: ${ response.status }` );
	return Buffer.from( await response.arrayBuffer() );

}

// Fills `values` where `weights` is 0 (a `width` × `height` grid, wrapping east to west): each level
// of a pyramid of halves is the weighted mean of the one finer, and each cell with no weight takes
// the coarser level's value there, bilinearly, so a gap is filled smoothly from all round it.
function fill( values, weights, width, height ) {

	if ( width <= 4 || height <= 2 ) {

		let sum = 0;
		let n = 0;
		for ( let i = 0; i < values.length; i ++ ) {

			sum += values[ i ] * weights[ i ];
			n += weights[ i ];

		}

		values.fill( n ? sum / n : 0 );
		return;

	}

	const w2 = width >> 1;
	const h2 = height >> 1;
	const values2 = new Float64Array( w2 * h2 );
	const weights2 = new Float64Array( w2 * h2 );
	for ( let r = 0; r < h2; r ++ ) for ( let c = 0; c < w2; c ++ ) {

		let sum = 0;
		let n = 0;
		for ( let i = 0; i < 2; i ++ ) for ( let j = 0; j < 2; j ++ ) {

			const k = ( r * 2 + i ) * width + c * 2 + j;
			sum += values[ k ] * weights[ k ];
			n += weights[ k ];

		}

		values2[ r * w2 + c ] = n ? sum / n : 0;
		weights2[ r * w2 + c ] = Math.min( 1, n );

	}

	fill( values2, weights2, w2, h2 );
	for ( let r = 0; r < height; r ++ ) {

		const y = Math.max( 0, Math.min( h2 - 1, ( r + 0.5 ) / 2 - 0.5 ) );
		const r0 = Math.min( h2 - 2, Math.floor( y ) );
		const fy = y - r0;
		for ( let c = 0; c < width; c ++ ) {

			const k = r * width + c;
			if ( weights[ k ] >= 1 ) continue;
			const x = ( c + 0.5 ) / 2 - 0.5;
			const c0 = Math.floor( x );
			const fx = x - c0;
			const at = ( rr, cc ) => values2[ rr * w2 + ( ( cc % w2 ) + w2 ) % w2 ];
			const coarse = ( at( r0, c0 ) * ( 1 - fx ) + at( r0, c0 + 1 ) * fx ) * ( 1 - fy ) + ( at( r0 + 1, c0 ) * ( 1 - fx ) + at( r0 + 1, c0 + 1 ) * fx ) * fy;
			values[ k ] = values[ k ] * weights[ k ] + coarse * ( 1 - weights[ k ] );

		}

	}

}

// The means of a map's pixels in each cell of a `width` × `height` grid from 90° N and 180° W, leaving
// out those `skip` says are blank: [ values, weights ] (weights the share of the cell's pixels kept,
// counted whole from half of them).
function average( map, file, bytes, west, width, height, skip ) {

	const { width: W, height: H, offset } = map;
	if ( file.length < offset + W * H * bytes ) throw new Error( `${ map.file } is too short` );
	const values = new Float64Array( width * height );
	const weights = new Float64Array( width * height );
	const sums = new Float64Array( width );
	const counts = new Float64Array( width );
	const totals = new Float64Array( width );
	// Which of our columns each of the map's falls in (the map's columns start at `west` ° E).
	const columnOf = new Int32Array( W );
	for ( let x = 0; x < W; x ++ ) {

		const lon = west + ( x + 0.5 ) / W * 360;
		columnOf[ x ] = Math.floor( ( ( lon + 540 ) % 360 ) / 360 * width ) % width;

	}

	let row = 0;
	for ( let y = 0; y < H; y ++ ) {

		const r = Math.min( height - 1, Math.floor( ( y + 0.5 ) / H * height ) );
		if ( r !== row ) {

			flush( row );
			row = r;

		}

		const start = offset + y * W * bytes;
		for ( let x = 0; x < W; x ++ ) {

			const v = bytes === 2 ? file.readInt16LE( start + x * 2 ) : file[ start + x ];
			const c = columnOf[ x ];
			totals[ c ] ++;
			if ( skip( v ) ) continue;
			sums[ c ] += v;
			counts[ c ] ++;

		}

	}

	flush( row );
	return [ values, weights ];

	function flush( r ) {

		for ( let c = 0; c < width; c ++ ) {

			const k = r * width + c;
			values[ k ] = counts[ c ] ? sums[ c ] / counts[ c ] : 0;
			weights[ k ] = totals[ c ] ? Math.min( 1, counts[ c ] / totals[ c ] * 2 ) : 0;

		}

		sums.fill( 0 );
		counts.fill( 0 );
		totals.fill( 0 );

	}

}

// A TIFF's strips (uncompressed, one plane): their offsets, in order.
function stripsOf( file ) {

	const ifd = file.readUInt32LE( 4 );
	const count = file.readUInt16LE( ifd );
	for ( let i = 0; i < count; i ++ ) {

		const at = ifd + 2 + i * 12;
		if ( file.readUInt16LE( at ) !== 273 ) continue;
		const type = file.readUInt16LE( at + 2 );
		const n = file.readUInt32LE( at + 4 );
		const where = n === 1 ? at + 8 : file.readUInt32LE( at + 8 );
		return Array.from( { length: n }, ( _, k ) => type === 4 ? file.readUInt32LE( where + k * 4 ) : file.readUInt16LE( where + k * 2 ) );

	}

	throw new Error( 'no strips' );

}

const [ shapePath, mosaicPath ] = process.argv.slice( 2 );
const out = new URL( '../drive/public/enceladus/', import.meta.url );
mkdirSync( out, { recursive: true } );

// --- the heights ---

const shapeFile = await read( shapePath, SHAPE.file );
const { width: W, height: H } = SHAPE;
const coarse = new Float64Array( W * H );
const known = new Float64Array( W * H );
const strips = stripsOf( shapeFile );
const rowsPer = H / strips.length;
let have = 0;
for ( let y = 0; y < H; y ++ ) for ( let x = 0; x < W; x ++ ) {

	const v = shapeFile.readFloatLE( strips[ Math.floor( y / rowsPer ) ] + ( ( y % rowsPer ) * W + x ) * 4 );
	// Its columns from 0° E; ours from 180° W.
	const k = y * W + ( x + W / 2 ) % W;
	if ( ! Number.isFinite( v ) || Math.abs( v ) > 30000 ) continue;
	coarse[ k ] = v;
	known[ k ] = 1;
	have ++;

}

console.log( `enceladus: the shape model has ${ ( have / coarse.length * 100 ).toFixed( 1 ) } % of its cells` );
fill( coarse, known, W, H );
const heights = new Int16Array( COLUMNS * ROWS );
for ( let r = 0; r < ROWS; r ++ ) {

	const y = Math.max( 0, Math.min( H - 1, ( r + 0.5 ) / ROWS * H - 0.5 ) );
	const y0 = Math.min( H - 2, Math.floor( y ) );
	const fy = y - y0;
	for ( let c = 0; c < COLUMNS; c ++ ) {

		const x = ( c + 0.5 ) / COLUMNS * W - 0.5;
		const x0 = Math.floor( x );
		const fx = x - x0;
		const at = ( yy, xx ) => coarse[ yy * W + ( ( xx % W ) + W ) % W ];
		const v = ( at( y0, x0 ) * ( 1 - fx ) + at( y0, x0 + 1 ) * fx ) * ( 1 - fy ) + ( at( y0 + 1, x0 ) * ( 1 - fx ) + at( y0 + 1, x0 + 1 ) * fx ) * fy;
		heights[ r * COLUMNS + c ] = Math.round( v );

	}

}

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
console.log( `enceladus: ${ heights.byteLength } bytes; ${ low } m (${ where( lowAt ) }) to ${ high } m (${ where( highAt ) }) over ${ RADIUS / 1000 } km` );
const cell = ( lat, lon ) => Math.min( ROWS - 1, Math.floor( ( 90 - lat ) * 8 ) ) * COLUMNS + Math.floor( ( ( lon + 540 ) % 360 ) * 8 ) % COLUMNS;
for ( const [ name, lat, lon ] of KNOWN ) console.log( `  ${ name } (${ lat }, ${ lon }): ${ heights[ cell( lat, lon ) ] } m` );
for ( const lon of [ 0, 90, 180, - 90 ] ) console.log( `  equator ${ lon } E: ${ heights[ cell( 0, lon ) ] } m` );

// --- the picture ---

const mosaicFile = await read( mosaicPath, MOSAIC.file );
const [ grey, seen ] = average( MOSAIC, mosaicFile, 1, 0, ...PICTURE, v => v === 0 );
let [ sum, squares, n ] = [ 0, 0, 0 ];
for ( let i = 0; i < grey.length; i ++ ) if ( seen[ i ] >= 1 ) {

	sum += grey[ i ];
	squares += grey[ i ] * grey[ i ];
	n ++;

}

const mean = sum / n;
const spread = Math.sqrt( squares / n - mean * mean );
fill( grey, seen, ...PICTURE );
const rgb = Buffer.alloc( grey.length * 3 );
for ( let i = 0; i < grey.length; i ++ ) {

	// Evened out to a mean of 180 (it's bright) and its spread, then coloured dark to bright.
	const v = Math.max( 0, Math.min( 255, 180 + ( grey[ i ] - mean ) / spread * SPREAD ) ) / 255;
	const [ dark, bright ] = COLOURS;
	const t = Math.max( 0, Math.min( 1, ( v - 0.35 ) / 0.55 ) );
	const tone = dark.map( ( d, k ) => d + ( bright[ k ] - d ) * t );
	const light = 0.3 * tone[ 0 ] + 0.59 * tone[ 1 ] + 0.11 * tone[ 2 ];
	for ( let k = 0; k < 3; k ++ ) rgb[ i * 3 + k ] = Math.max( 0, Math.min( 255, Math.round( 255 * v * tone[ k ] / light ) ) );

}

const picture = await sharp( rgb, { raw: { width: PICTURE[ 0 ], height: PICTURE[ 1 ], channels: 3 } } ).webp( { quality: 72 } ).toBuffer();
writeFileSync( new URL( 'colour.webp', out ), picture );
console.log( `enceladus: ${ picture.length } bytes of picture (from a mean of ${ mean.toFixed( 1 ) } and a spread of ${ spread.toFixed( 1 ) })` );
