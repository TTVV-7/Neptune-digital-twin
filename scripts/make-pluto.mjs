// node scripts/make-pluto.mjs [pluto|charon] [dem.tif mosaic.tif]: makes drive/public/<world>/height.bin
// and drive/public/<world>/colour.webp, World Drive's Pluto and Charon (src/drive-app/body.js,
// worlds.js), from the USGS's global maps of them made from NASA's New Horizons (Schenk et al. 2018),
// fetched unless copies are given (both, when no world is named). All are public domain.
//
// Heights come out as every far world's do: 2880 × 1440 little-endian signed 16-bit metres, 8 to the
// degree, rows from 90° N and columns from 180° W, each its cell's middle; the picture 4096 × 2048,
// from 180° W, as WebP. Latitudes are planetocentric and longitudes east, as the maps have them.
//
// The maps: "Pluto New Horizons LORRI MVIC Global DEM 300m" and its mosaic, and Charon's two, each a
// GeoTIFF of one plane, uncompressed, a strip a row, 300 m a pixel, SimpleCylindrical (Pluto's
// centred on 180°, so its columns start at 0° E; Charon's on 0°, from 180° W). The DEMs are metres over
// a sphere (1,188.3 km, 606 km), -32768 where there's none; the mosaics bytes, 0 where there's none.
// New Horizons flew past in July 2015 and saw only one side of each well (the side Pluto's heart is
// on, and the side of Charon facing it); the rest only from far off, and the south below about 35° S
// not at all (it was winter's night there). So a good share of each map is blank, and much of what's
// left of the heights, out from the side it flew past, is flat 0 m where the stereo saw nothing.
// Those (0 m, and none) are left out, the rest averaged into each of our cells, and the gaps filled
// smoothly from round them (a pyramid filled from its coarser levels: fill()), so the ground runs on
// with no cliff into the side it never saw, where only the made-up ground (worlds.js) has any shape.
// A few hundred spikes at the maps' edges, where the stereo goes wrong, are clipped to the heights
// 0.05 % and 99.95 % of the way through the rest.
//
// The picture: each mosaic averaged into 4096 × 2048 (a 6 × 6 of Pluto's pixels, 3 × 3 of Charon's),
// its gaps filled the same way, and given each world's own colours by brightness, as New Horizons's
// colour pictures show them: Pluto's bright nitrogen ice cream-white, its dark ground (Cthulhu) a
// reddish brown; Charon grey, with its dark red north pole (Mordor Macula).

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const COLUMNS = 2880;
const ROWS = 1440;
const PICTURE = [ 4096, 2048 ];
const MOSAICS = 'https://planetarymaps.usgs.gov/mosaic/';

const MAPS = {
	pluto: {
		radius: 1188300,
		dem: { file: 'Pluto_NewHorizons_Global_DEM_300m_Jul2017_16bit.tif', width: 24888, height: 12444, offset: 100199 },
		mosaic: { file: 'Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif', width: 24888, height: 12444, offset: 100191 },
		// Its first column's west edge, ° E (the maps start at 0° E).
		west: 0,
		// Dark to bright: Cthulhu's red-brown, Sputnik Planitia's cream.
		colours: [ [ 0.36, 0.2, 0.12 ], [ 0.98, 0.9, 0.8 ] ],
		spread: 44,
		known: [
			[ 'Sputnik Planitia', 19.51, 178.69 ],
			[ 'Wright Mons', - 21.36, 173.24 ],
			[ 'Tenzing Montes', - 15.61, 177.38 ],
			[ 'Burney', 45.68, 133.79 ],
			[ 'Tartarus Dorsa', 8.5, - 126.91 ],
		],
	},
	charon: {
		radius: 606000,
		dem: { file: 'Charon_NewHorizons_Global_DEM_300m_Jul2017_16bit.tif', width: 12693, height: 6347, offset: 51427 },
		mosaic: { file: 'Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif', width: 12693, height: 6347, offset: 51419 },
		west: - 180,
		// Grey, a little warm (its spectrum is flat, its water ice grey); Mordor Macula's red-brown over it.
		colours: [ [ 0.42, 0.4, 0.38 ], [ 0.92, 0.91, 0.9 ] ],
		spread: 34,
		known: [
			[ 'Dorothy', 58.53, 40.58 ],
			[ 'Kubrick Mons', 3.6, 30.8 ],
			[ 'Argo Chasma', 27.8, 80.4 ],
			[ 'Mandjet Chasma', 4.8, - 65.6 ],
		],
	},
};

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

async function make( id, demPath, mosaicPath ) {

	const world = MAPS[ id ];
	const out = new URL( `../drive/public/${ id }/`, import.meta.url );
	mkdirSync( out, { recursive: true } );

	// --- the heights ---

	const demFile = await read( demPath, world.dem.file );
	const [ values, weights ] = average( world.dem, demFile, 2, world.west, COLUMNS, ROWS, v => v === - 32768 || v === 0 );
	const kept = [];
	for ( let i = 0; i < values.length; i ++ ) if ( weights[ i ] > 0 ) kept.push( values[ i ] );
	kept.sort( ( a, b ) => a - b );
	const [ floor, ceiling ] = [ kept[ Math.floor( kept.length * 0.0005 ) ], kept[ Math.floor( kept.length * 0.9995 ) ] ];
	for ( let i = 0; i < values.length; i ++ ) values[ i ] = Math.max( floor, Math.min( ceiling, values[ i ] ) );
	console.log( `${ id }: heights in ${ ( kept.length / values.length * 100 ).toFixed( 1 ) } % of the cells, kept from ${ floor.toFixed( 0 ) } to ${ ceiling.toFixed( 0 ) } m` );
	fill( values, weights, COLUMNS, ROWS );

	// The poles' rows as one value each (their cells all meet at the pole), so the ground closes there.
	for ( const r of [ 0, ROWS - 1 ] ) {

		let sum = 0;
		for ( let c = 0; c < COLUMNS; c ++ ) sum += values[ r * COLUMNS + c ];
		values.fill( sum / COLUMNS, r * COLUMNS, ( r + 1 ) * COLUMNS );

	}

	const heights = Int16Array.from( values, Math.round );
	let [ low, high, lowAt, highAt ] = [ Infinity, - Infinity, 0, 0 ];
	heights.forEach( ( h, i ) => {

		if ( h < low ) [ low, lowAt ] = [ h, i ];
		if ( h > high ) [ high, highAt ] = [ h, i ];

	} );
	writeFileSync( new URL( 'height.bin', out ), Buffer.from( heights.buffer ) );
	const where = i => `${ ( 90 - ( Math.floor( i / COLUMNS ) + 0.5 ) / 8 ).toFixed( 2 ) }, ${ ( - 180 + ( i % COLUMNS + 0.5 ) / 8 ).toFixed( 2 ) }`;
	console.log( `${ id }: ${ heights.byteLength } bytes; ${ low } m (${ where( lowAt ) }) to ${ high } m (${ where( highAt ) }) over ${ world.radius / 1000 } km` );
	const cell = ( lat, lon ) => Math.min( ROWS - 1, Math.floor( ( 90 - lat ) * 8 ) ) * COLUMNS + Math.floor( ( ( lon + 540 ) % 360 ) * 8 ) % COLUMNS;
	for ( const [ name, lat, lon ] of world.known ) console.log( `  ${ name } (${ lat }, ${ lon }): ${ heights[ cell( lat, lon ) ] } m` );

	// --- the picture ---

	const mosaicFile = await read( mosaicPath, world.mosaic.file );
	const [ grey, seen ] = average( world.mosaic, mosaicFile, 1, world.west, ...PICTURE, v => v === 0 );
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

		// Evened out to a mean of 140 and the world's spread, then coloured dark to bright.
		const v = Math.max( 0, Math.min( 255, 140 + ( grey[ i ] - mean ) / spread * world.spread ) ) / 255;
		let [ dark, bright ] = world.colours;
		if ( id === 'charon' ) {

			// Mordor Macula: Charon's north pole stained red-brown, from 60° N or so.
			const lat = 90 - ( Math.floor( i / PICTURE[ 0 ] ) + 0.5 ) / PICTURE[ 1 ] * 180;
			const red = Math.max( 0, Math.min( 1, ( lat - 55 ) / 15 ) ) * 0.8;
			dark = dark.map( ( d, k ) => d + ( [ 0.38, 0.22, 0.14 ][ k ] - d ) * red );

		}

		// Darker ground the darker colour, brighter the brighter, as bright as the picture is there.
		const t = Math.max( 0, Math.min( 1, ( v - 0.25 ) / 0.6 ) );
		const tone = dark.map( ( d, k ) => d + ( bright[ k ] - d ) * t );
		const light = 0.3 * tone[ 0 ] + 0.59 * tone[ 1 ] + 0.11 * tone[ 2 ];
		for ( let k = 0; k < 3; k ++ ) rgb[ i * 3 + k ] = Math.max( 0, Math.min( 255, Math.round( 255 * v * tone[ k ] / light ) ) );

	}

	const picture = await sharp( rgb, { raw: { width: PICTURE[ 0 ], height: PICTURE[ 1 ], channels: 3 } } ).webp( { quality: 72 } ).toBuffer();
	writeFileSync( new URL( 'colour.webp', out ), picture );
	console.log( `${ id }: ${ picture.length } bytes of picture (from a mean of ${ mean.toFixed( 1 ) } and a spread of ${ spread.toFixed( 1 ) })` );

}

const [ only, demPath, mosaicPath ] = process.argv.slice( 2 );
for ( const id of only ? [ only ] : Object.keys( MAPS ) ) await make( id, demPath, mosaicPath );
