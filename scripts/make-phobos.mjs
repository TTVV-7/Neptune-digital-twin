// node scripts/make-phobos.mjs [dem.tif mosaic.tif]: makes drive/public/phobos/height.bin and
// drive/public/phobos/colour.webp, World Drive's Phobos (src/drive-app/body.js, worlds.js), from the
// USGS's copies of DLR's Mars Express HRSC shape model and Phil Stooke's Viking mosaic (on DLR's
// control), fetched unless copies are given.
//
// Heights come out as every far world's do: 2880 × 1440 little-endian signed 16-bit metres, 8 to the
// degree, rows from 90° N and columns from 180° W, each its cell's middle; the picture 4096 × 2048,
// from 180° W, as WebP. Latitudes are planetocentric and longitudes east, as the maps have them.
//
// Heights: Phobos_ME_HRSC_DEM_Global_2ppd.tif (Willner et al. 2010): 699 × 349 int16 metres over an
// 11,100 m sphere ("Planetary Radius = DN + 11100.0 m"), 100 m a pixel, SimpleCylindrical centred on
// 0° E. It isn't quite 360° wide: its tie-point is X -34,900 m, Y +17,435.84 m, so its columns run from
// -180.15° to +180.66° and its rows from 90° N to -90.15°, with its first two rows and columns, and
// columns 696 and 697, repeated. So it's sampled by its geotransform, never as 699 columns to 360°, and
// as our grid is finer (24 m a cell at the equator against its 100 m) bilinearly, not averaged.
// They're kept over the same 11.1 km sphere: -2,940 to +2,917 m.
//
// Picture: Phobos_Viking_Mosaic_40ppd_DLRcontrol.tif: 14400 × 7200 bytes, exactly 360 × 180° from
// 180° W and 90° N, 4.84 m a pixel. Averaged down to 4096 × 2048 and evened out to the Moon's spread
// (a mean of 140 and a deviation of 30 in 255), as Vesta's and Ceres's are: how dark Phobos is (it
// reflects 7 % of the light) is its look's (body.js), not the picture's.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const COLUMNS = 2880;
const ROWS = 1440;
const PICTURE = [ 4096, 2048 ];
const MOSAICS = 'https://planetarymaps.usgs.gov/mosaic/';
const RADIUS = 11100;

const DEM = { file: 'Phobos_ME_HRSC_DEM_Global_2ppd.tif', width: 699, height: 349, offset: 1211, pixel: 100, x0: - 34900, y0: 17435.84 };
const MOSAIC = { file: 'Phobos_Viking_Mosaic_40ppd_DLRcontrol.tif', width: 14400, height: 7200, offset: 58243 };

// Known places, to see the heights read right (planetocentric, ° E; the Gazetteer's, its 0–360 less 360).
const KNOWN = [
	[ 'Stickney (floor)', 1.0, - 49.0 ],
	[ 'Limtoc', - 11.0, - 54.0 ],
	[ 'Hall', - 80.0, 150.0 ],
	[ 'Roche', 53.0, 177.0 ],
	[ 'Sub-Mars point', 0, 0 ],
];

async function read( given, file ) {

	if ( given ) return readFileSync( given );
	const response = await fetch( MOSAICS + file );
	if ( ! response.ok ) throw new Error( `${ file }: ${ response.status }` );
	return Buffer.from( await response.arrayBuffer() );

}

const [ demPath, mosaicPath ] = process.argv.slice( 2 );
const out = new URL( '../drive/public/phobos/', import.meta.url );
mkdirSync( out, { recursive: true } );

// --- the heights ---

const demFile = await read( demPath, DEM.file );
if ( demFile.length < DEM.offset + DEM.width * DEM.height * 2 ) throw new Error( `${ DEM.file } is too short` );
const dem = new Int16Array( DEM.width * DEM.height );
for ( let i = 0; i < dem.length; i ++ ) dem[ i ] = demFile.readInt16LE( DEM.offset + i * 2 );
const metresPerDegree = RADIUS * Math.PI / 180;
// The DEM's value at ( lat, lon ), bilinear between its pixels' middles (clamped at its edges: its
// padding runs past ±180° and the south pole, so every place has pixels round it).
function demAt( lat, lon ) {

	const col = ( lon * metresPerDegree - DEM.x0 ) / DEM.pixel - 0.5;
	const row = ( DEM.y0 - lat * metresPerDegree ) / DEM.pixel - 0.5;
	const c0 = Math.max( 0, Math.min( DEM.width - 2, Math.floor( col ) ) );
	const r0 = Math.max( 0, Math.min( DEM.height - 2, Math.floor( row ) ) );
	const fc = Math.max( 0, Math.min( 1, col - c0 ) );
	const fr = Math.max( 0, Math.min( 1, row - r0 ) );
	const v = ( r, c ) => dem[ r * DEM.width + c ];
	return ( v( r0, c0 ) * ( 1 - fc ) + v( r0, c0 + 1 ) * fc ) * ( 1 - fr ) + ( v( r0 + 1, c0 ) * ( 1 - fc ) + v( r0 + 1, c0 + 1 ) * fc ) * fr;

}

const heights = new Int16Array( COLUMNS * ROWS );
let [ low, high, lowAt, highAt ] = [ Infinity, - Infinity, null, null ];
for ( let r = 0; r < ROWS; r ++ ) {

	const lat = 90 - ( r + 0.5 ) / 8;
	for ( let c = 0; c < COLUMNS; c ++ ) {

		const lon = - 180 + ( c + 0.5 ) / 8;
		const h = Math.round( demAt( lat, lon ) );
		heights[ r * COLUMNS + c ] = h;
		if ( h < low ) [ low, lowAt ] = [ h, [ lat, lon ] ];
		if ( h > high ) [ high, highAt ] = [ h, [ lat, lon ] ];

	}

}

// The shape model's two edges don't meet: at 180° its west edge is up to 500 m off its east edge
// (its seam, which the label's padding columns don't hide). Each row's step there is shared between
// the two sides, eased out over SEAM cells (8°, about 1.5 km at the equator) each way, so the far
// side's ground runs on with no cliff.
const SEAM = 64;
for ( let r = 0; r < ROWS; r ++ ) {

	const row = r * COLUMNS;
	const step = heights[ row ] - heights[ row + COLUMNS - 1 ];
	for ( let k = 0; k < SEAM; k ++ ) {

		const share = step / 2 * ( 1 - ( k + 0.5 ) / SEAM ) ** 2;
		heights[ row + COLUMNS - 1 - k ] = Math.round( heights[ row + COLUMNS - 1 - k ] + share );
		heights[ row + k ] = Math.round( heights[ row + k ] - share );

	}

}

// The poles' rows as one value each (their cells all meet at the pole), so the ground closes there.
for ( const r of [ 0, ROWS - 1 ] ) {

	let sum = 0;
	for ( let c = 0; c < COLUMNS; c ++ ) sum += heights[ r * COLUMNS + c ];
	heights.fill( Math.round( sum / COLUMNS ), r * COLUMNS, ( r + 1 ) * COLUMNS );

}

writeFileSync( new URL( 'height.bin', out ), Buffer.from( heights.buffer ) );
const where = at => `${ at[ 0 ].toFixed( 2 ) }, ${ at[ 1 ].toFixed( 2 ) }`;
console.log( `phobos: ${ heights.byteLength } bytes; ${ low } m (${ where( lowAt ) }) to ${ high } m (${ where( highAt ) }) over ${ RADIUS / 1000 } km` );
const cell = ( lat, lon ) => Math.min( ROWS - 1, Math.floor( ( 90 - lat ) * 8 ) ) * COLUMNS + Math.floor( ( ( lon + 540 ) % 360 ) * 8 ) % COLUMNS;
for ( const [ name, lat, lon ] of KNOWN ) console.log( `  ${ name } (${ lat }, ${ lon }): ${ heights[ cell( lat, lon ) ] } m` );

// --- the picture ---

const mosaicFile = await read( mosaicPath, MOSAIC.file );
if ( mosaicFile.length < MOSAIC.offset + MOSAIC.width * MOSAIC.height ) throw new Error( `${ MOSAIC.file } is too short` );
const raw = mosaicFile.subarray( MOSAIC.offset, MOSAIC.offset + MOSAIC.width * MOSAIC.height );
const means = await sharp( raw, { raw: { width: MOSAIC.width, height: MOSAIC.height, channels: 1 }, limitInputPixels: false } )
	.resize( ...PICTURE, { kernel: 'cubic', fit: 'fill' } ).raw().toBuffer();
let [ sum, squares ] = [ 0, 0 ];
for ( const value of means ) {

	sum += value;
	squares += value * value;

}

const mean = sum / means.length;
const spread = Math.sqrt( squares / means.length - mean * mean );
// Grey with Phobos's faint red (its spectrum rises to the red, a "D-type" body's), three channels.
const TINT = [ 1.06, 0.98, 0.9 ];
const rgb = Buffer.alloc( means.length * 3 );
for ( let i = 0; i < means.length; i ++ ) {

	const grey = 140 + ( means[ i ] - mean ) / spread * 30;
	for ( let k = 0; k < 3; k ++ ) rgb[ i * 3 + k ] = Math.max( 0, Math.min( 255, Math.round( grey * TINT[ k ] ) ) );

}

const picture = await sharp( rgb, { raw: { width: PICTURE[ 0 ], height: PICTURE[ 1 ], channels: 3 } } ).webp( { quality: 72 } ).toBuffer();
writeFileSync( new URL( 'colour.webp', out ), picture );
console.log( `phobos: ${ picture.length } bytes of picture (from a mean of ${ mean.toFixed( 1 ) } and a spread of ${ spread.toFixed( 1 ) })` );
