// node scripts/make-mercury.mjs [Mercury_Messenger_USGS_DEM_Global_665m_v2.tif [Mercury_MESSENGER_MDIS_Basemap_EnhancedColor_Mosaic_Global_665m.tif]]:
// makes drive/public/mercury/height.bin and drive/public/mercury/colour.webp, World Drive's Mercury
// (src/drive-app/body.js, worlds.js), from the USGS's maps of Mercury made from NASA's MESSENGER,
// fetched unless copies are given. Both are public domain.
//
// The heights are the USGS's global digital elevation model from MESSENGER's stereo images (Mercury
// MESSENGER Global DEM 665m v2, Becker et al. 2016): 23040 x 11520 little-endian signed 16-bit, in
// half metres (its GDAL SCALE 0.5) over a sphere of 2,439.4 km, from 90 N, the first pixel's corner
// at the map's corner; -32768 where there is none. Its projection is centred on 180 (its GeoTIFF's
// ProjCenterLong), so its columns start at 0 E, not 180 W as the colour mosaic's do (Rachmaninoff's
// floor, the lowest place on Mercury at 27.6 N 57.0 E, comes out there only read this way): turned
// here to start at 180 W, as Mars's are. Each 8 x 8 is averaged to 8 to the
// degree (5.3 km apart at the equator), rounded to the metre: 2880 x 1440, 8,294,400 bytes, as Mars's.
//
// The picture is MESSENGER's MDIS enhanced colour mosaic of all of Mercury, as the USGS has it (665 m,
// 23040 x 11520, three planes of 8 bits, uncompressed, from 180 W). Its colours are stretched to show
// the rocks' differences (a vivid blue and orange no eye would see), so they're mostly taken back out
// here: each pixel keeps its brightness and a tenth of its colour, over Mercury's own warm grey, so
// the ground keeps the mosaic's bright rays and dark plains and a hint of its blue and brown rocks.
// Averaged 4 x 4 as it streams in, then made 4096 x 2048 and saved as WebP.

import { mkdirSync, openSync, readFileSync, readSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const OUT = new URL( '../drive/public/mercury/', import.meta.url );
const DEM = 'https://planetarymaps.usgs.gov/mosaic/Mercury_Messenger_USGS_DEM_Global_665m_v2.tif';
const MDIS = 'https://planetarymaps.usgs.gov/mosaic/Mercury_MESSENGER_MDIS_Basemap_EnhancedColor_Mosaic_Global_665m.tif';
const COLUMNS = 2880;
const ROWS = 1440;
const PICTURE = [ 4096, 2048 ];
const DEM_W = 23040;
const DEM_H = 11520;

mkdirSync( OUT, { recursive: true } );

// --- the heights ---

const demFile = process.argv[ 2 ];
const dem = demFile ? readFileSync( demFile ) : Buffer.from( await ( await fetch( DEM ) ).arrayBuffer() );
// One plane of one strip per row, straight after the tags: the first strip's offset is the data's start.
const START = dem.length - DEM_W * DEM_H * 2;
if ( START < 0 || START > 1 << 20 ) throw new Error( `The DEM should be ${ DEM_W * DEM_H * 2 } bytes of heights, not ${ dem.length } in all` );
const heights = new Int16Array( COLUMNS * ROWS );
const F = DEM_W / COLUMNS;
let missing = 0;
for ( let r = 0; r < ROWS; r ++ ) {

	for ( let c = 0; c < COLUMNS; c ++ ) {

		let sum = 0;
		let n = 0;
		for ( let i = 0; i < F; i ++ ) for ( let j = 0; j < F; j ++ ) {

			// This column starts at c / 8 degrees east of 180 W, which in the DEM's columns (from 0 E)
			// is ( c + COLUMNS / 2 ) / 8 degrees east.
			const from = ( ( c + COLUMNS / 2 ) % COLUMNS ) * F;
			const v = dem.readInt16LE( START + ( ( r * F + i ) * DEM_W + from + j ) * 2 );
			if ( v === - 32768 ) continue;
			sum += v;
			n ++;

		}

		if ( ! n ) missing ++;
		heights[ r * COLUMNS + c ] = n ? Math.round( sum / n * 0.5 ) : 0;

	}

}

if ( missing ) console.log( `${ missing } cells with no height (set to 0)` );
writeFileSync( new URL( 'height.bin', OUT ), Buffer.from( heights.buffer ) );
let lo = Infinity, hi = - Infinity;
for ( const h of heights ) { lo = Math.min( lo, h ); hi = Math.max( hi, h ); }
console.log( `heights ${ lo } to ${ hi } m` );
const at = ( lat, lon ) => heights[ Math.floor( ( 90 - lat ) * 8 ) * COLUMNS + Math.floor( ( ( lon + 540 ) % 360 ) * 8 ) % COLUMNS ];
for ( const [ name, lat, lon ] of [ [ 'Rachmaninoff floor (the lowest, -5,382 m in the DEM)', 27.602, 57.039 ], [ 'The highest (+4,497 m in the DEM)', - 2.445, - 9.461 ] ] ) console.log( `${ name }: ${ at( lat, lon ) } m` );
console.log( `${ heights.byteLength } bytes to ${ new URL( 'height.bin', OUT ).pathname }` );

// --- the picture ---

const FACTOR = 4;
const mdis = await planes( process.argv[ 3 ] ?? MDIS );
const W = mdis.width / FACTOR;
const H = mdis.height / FACTOR;
const means = new Uint8Array( W * H * 3 );
for ( let band = 0; band < 3; band ++ ) {

	const sums = new Uint32Array( W );
	const line = new Uint8Array( mdis.width );
	let row = 0;
	let filled = 0;
	const started = Date.now();
	for await ( const chunk of mdis.plane( band ) ) {

		let at = 0;
		while ( at < chunk.length ) {

			const take = Math.min( chunk.length - at, mdis.width - filled );
			line.set( chunk.subarray( at, at + take ), filled );
			at += take;
			filled += take;
			if ( filled < mdis.width ) continue;
			for ( let c = 0, i = 0; c < W; c ++, i += FACTOR ) sums[ c ] += line[ i ] + line[ i + 1 ] + line[ i + 2 ] + line[ i + 3 ];
			filled = 0;
			row ++;
			if ( row % FACTOR !== 0 ) continue;
			const out = row / FACTOR - 1;
			for ( let c = 0; c < W; c ++ ) means[ ( out * W + c ) * 3 + band ] = Math.round( sums[ c ] / ( FACTOR * FACTOR ) );
			sums.fill( 0 );
			if ( out % 1000 === 0 ) console.log( `colour plane ${ band + 1 } of 3: row ${ row } of ${ mdis.height }, ${ Math.round( ( Date.now() - started ) / 1000 ) } s` );

		}

	}

	if ( row !== mdis.height ) throw new Error( `Read ${ row } rows of plane ${ band + 1 }, not ${ mdis.height }` );

}

// Back towards what an eye would see: brightness kept, a sixth of the stretched colour, over a warm grey.
const GREY = [ 1.05, 1.0, 0.92 ];
const KEEP = 0.1;
// Its brightness, fitted to the Moon picture's (the two worlds are about as bright: Mercury reflects
// about 14 % of the sunlight, the Moon about 12 %): the mosaic's own middle brightness made MIDDLE,
// and its brightest tenth's start BRIGHT, so its spread is the Moon's (a fixed gain of 1.5 made the
// young rayed craters, Hokusai's, pure white); and over SHOULDER rolled off softly, never clipped.
const DARK = 108;
const MIDDLE = 152;
const BRIGHT = 182;
const SHOULDER = 200;
// How much of the kept colour: the mosaic's, a little stronger, as the brightness is about 1.5 times.
const CHROMA = 1.5;
// Where the mosaic has no picture (black, by the poles), the nearest picture in the same column
// towards the equator.
for ( let c = 0; c < W; c ++ ) {

	for ( const [ from, to, step ] of [ [ H / 2, - 1, - 1 ], [ H / 2, H, 1 ] ] ) {

		let last = - 1;
		for ( let r = from; r !== to; r += step ) {

			const p = ( r * W + c ) * 3;
			if ( means[ p ] + means[ p + 1 ] + means[ p + 2 ] > 6 ) last = p;
			else if ( last >= 0 ) means.copyWithin( p, last, last + 3 );

		}

	}

}

const luma = p => 0.299 * means[ p * 3 ] + 0.587 * means[ p * 3 + 1 ] + 0.114 * means[ p * 3 + 2 ];
const sample = Float32Array.from( { length: 200000 }, ( _, i ) => luma( Math.floor( i / 200000 * W * H ) ) ).sort();
const [ low, mid, high ] = [ sample[ 20000 ], sample[ 100000 ], sample[ 180000 ] ];
const darker = ( MIDDLE - DARK ) / ( mid - low );
const scale = ( BRIGHT - MIDDLE ) / ( high - mid );
const tone = y => {

	const t = MIDDLE + ( y - mid ) * ( y < mid ? darker : scale );
	return t <= SHOULDER ? t : SHOULDER + ( 255 - SHOULDER ) * ( 1 - Math.exp( - ( t - SHOULDER ) / ( 255 - SHOULDER ) ) );

};
console.log( `colour: darkest tenth ${ low.toFixed( 1 ) }, middle ${ mid.toFixed( 1 ) } and brightest tenth ${ high.toFixed( 1 ) } made ${ DARK }, ${ MIDDLE } and ${ BRIGHT }` );
for ( let p = 0; p < W * H; p ++ ) {

	const r = means[ p * 3 ], g = means[ p * 3 + 1 ], b = means[ p * 3 + 2 ];
	const y = luma( p );
	// The brightness toned, the tenth of the colour kept at the mosaic's own strength (scaled with
	// the brightness, a dark plain's would be stretched to a vivid blue again).
	const toned = tone( y );
	for ( let k = 0; k < 3; k ++ ) {

		const v = [ r, g, b ][ k ];
		means[ p * 3 + k ] = Math.max( 0, Math.min( 255, Math.round( toned * GREY[ k ] + ( v - y ) * KEEP * CHROMA ) ) );

	}

}

const colour = await sharp( Buffer.from( means.buffer ), { raw: { width: W, height: H, channels: 3, premultiplied: false } } )
	.resize( ...PICTURE, { kernel: 'lanczos3' } )
	.webp( { quality: 60 } )
	.toBuffer();
writeFileSync( new URL( 'colour.webp', OUT ), colour );
console.log( `${ colour.length } bytes to ${ new URL( 'colour.webp', OUT ).pathname }` );

// The mosaic's planes, each a stream of its rows: an uncompressed BigTIFF (or TIFF) of three
// separate planes ("band interleaved") of 8 bits, in strips, each plane's strips one after another.
async function planes( source ) {

	const remote = /^https?:/.test( source );
	const read = remote
		? async ( from, length ) => Buffer.from( await ( await fetch( source, { headers: { range: `bytes=${ from }-${ from + length - 1 }` } } ) ).arrayBuffer() )
		: ( fd => async ( from, length ) => {

			const buffer = Buffer.alloc( length );
			readSync( fd, buffer, 0, length, from );
			return buffer;

		} )( openSync( source, 'r' ) );

	const head = await read( 0, 16 );
	if ( head.toString( 'latin1', 0, 2 ) !== 'II' ) throw new Error( 'Not a little-endian TIFF' );
	const big = head.readUInt16LE( 2 ) === 43;
	const first = big ? Number( head.readBigUInt64LE( 8 ) ) : head.readUInt32LE( 4 );
	const ifd = await read( first, 8192 );
	const count = big ? Number( ifd.readBigUInt64LE( 0 ) ) : ifd.readUInt16LE( 0 );
	const entry = big ? 20 : 12;
	const tags = new Map();
	for ( let i = 0; i < count; i ++ ) {

		const at = ( big ? 8 : 2 ) + i * entry;
		const tag = ifd.readUInt16LE( at );
		const type = ifd.readUInt16LE( at + 2 );
		const n = big ? Number( ifd.readBigUInt64LE( at + 4 ) ) : ifd.readUInt32LE( at + 4 );
		const size = { 3: 2, 4: 4, 16: 8 }[ type ];
		if ( ! size ) continue;
		const inline = n * size <= ( big ? 8 : 4 );
		const value = at + ( big ? 12 : 8 );
		const where = inline ? null : big ? Number( ifd.readBigUInt64LE( value ) ) : ifd.readUInt32LE( value );
		// The first value of each (the strips' offsets: only the first of each plane is wanted).
		const one = async k => {

			const buffer = inline ? ifd.subarray( value + k * size, value + ( k + 1 ) * size ) : await read( where + k * size, size );
			return size === 2 ? buffer.readUInt16LE( 0 ) : size === 4 ? buffer.readUInt32LE( 0 ) : Number( buffer.readBigUInt64LE( 0 ) );

		};

		tags.set( tag, { n, one } );

	}

	const width = await tags.get( 256 ).one( 0 );
	const height = await tags.get( 257 ).one( 0 );
	if ( await tags.get( 259 ).one( 0 ) !== 1 || await tags.get( 277 ).one( 0 ) !== 3 || await tags.get( 284 ).one( 0 ) !== 2 || await tags.get( 258 ).one( 0 ) !== 8 ) throw new Error( 'Not the mosaic this expects: three uncompressed planes of 8 bits' );
	if ( width % FACTOR || height % FACTOR ) throw new Error( `${ width } × ${ height } doesn't divide by ${ FACTOR }` );
	const offsets = tags.get( 273 );
	const perPlane = offsets.n / 3;
	const starts = [ await offsets.one( 0 ), await offsets.one( perPlane ), await offsets.one( 2 * perPlane ) ];
	// Each plane one block of width × height bytes, straight after the last.
	if ( starts[ 1 ] - starts[ 0 ] !== width * height || starts[ 2 ] - starts[ 1 ] !== width * height ) throw new Error( 'The planes aren\'t one after another' );
	const CHUNK = 1 << 24;
	return {
		width,
		height,
		async * plane( band ) {

			const from = starts[ band ];
			const length = width * height;
			if ( remote ) {

				// A quarter of a gigabyte at a time, each tried again from where it broke off (a 4 GB
				// plane in one go is seldom let through whole).
				for ( let at = 0; at < length; ) {

					const end = Math.min( length, at + ( 1 << 28 ) );
					for ( let tries = 0; at < end; tries ++ ) {

						try {

							const response = await fetch( source, { headers: { range: `bytes=${ from + at }-${ from + end - 1 }` } } );
							if ( response.status !== 206 ) throw new Error( `The mosaic's plane ${ band + 1 } didn't come (${ response.status })` );
							for await ( const chunk of response.body ) {

								at += chunk.length;
								yield chunk;

							}

						} catch ( err ) {

							if ( tries >= 5 ) throw err;
							console.log( `(plane ${ band + 1 } broke off at ${ at } bytes: ${ err.message }; again)` );

						}

					}

				}

			} else {

				for ( let at = 0; at < length; at += CHUNK ) yield await read( from + at, Math.min( CHUNK, length - at ) );

			}

		},
	};

}
