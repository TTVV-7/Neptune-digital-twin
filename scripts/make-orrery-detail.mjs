// node scripts/make-orrery-detail.mjs --from=<folder> [--only=<name>,...]: the rest of the orrery's
// pictures (drive/public/orrery/, src/drive-app/orrery-look.js), beside make-orrery.mjs's:
//
// - {jupiter,saturn-map,uranus,neptune}.webp and saturn-rings.webp: the giants, and Saturn's rings (one
//   row, their colour and how much light they stop), from Solar System Scope's textures (CC BY 4.0,
//   solarsystemscope.com/textures, made from NASA's pictures), as Wikimedia Commons has them.
// - {io,europa,ganymede,callisto,titan,triton}.webp: the giants' big moons, 1024 × 512 from 180° W, from the
//   USGS's global mosaics of Voyager's, Galileo's and Cassini's pictures (public domain:
//   asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/). Europa's, Callisto's and Titan's are grey
//   there, and are given their colours here (TINTS).
// - earth-clouds.webp: 2048 × 1024, how cloudy, from three-globe's example (Tom Patterson's Natural Earth III
//   clouds, public domain).
// - earth-lights.webp: 1024 × 512, the cities at night, from the game's own /earth/lights.webp (NASA).
// - <world>-relief.webp: 2048 × 1024, how the ground slopes (east in red, north in green, 128 level), steeper
//   than it is so it reads from space, from the game's heights (drive/public/<world>/height.bin).
//   Fetched only once that world's picked.
// - milky-way.webp: 2048 × 1024, the Milky Way with its stars taken out, and stars.bin: the 6,000
//   brightest stars left out of it, 8 bytes each (its place across and down the map as two uint16s, its
//   brightness, then its red, green and blue), both from the game's /sky/stars.webp (NASA's Deep Star
//   Maps 2020), so the constellations are the real ones, and sharp at any size.
// - thumbs.webp: the thirteen worlds as little balls, 96 px each, side by side in worlds.js's order.
//
// <folder> holds the sources by the names in SOURCES.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { WORLDS, WORLD_IDS } from '../src/drive-app/worlds.js';

const given = Object.fromEntries( process.argv.slice( 2 ).map( arg => arg.replace( /^--/, '' ).split( '=' ) ) );
const root = new URL( '../drive/public/', import.meta.url );
const out = name => new URL( `orrery/${ name }`, root ).pathname;
const only = given.only ? new Set( given.only.split( ',' ) ) : null;
const wanted = name => ! only || only.has( name );
const open = file => sharp( file, { limitInputPixels: false, unlimited: true } );
const said = ( name, bytes ) => console.log( `${ name }: ${ ( bytes / 1024 ).toFixed( 0 ) } KB` );

const SOURCES = {
	jupiter: [ 'Solarsystemscope_texture_8k_jupiter.jpg', 2048 ],
	'saturn-map': [ 'Solarsystemscope_texture_8k_saturn.jpg', 1024 ],
	uranus: [ 'Solarsystemscope_texture_2k_uranus.jpg', 512 ],
	neptune: [ 'Solarsystemscope_texture_2k_neptune.jpg', 1024 ],
	io: [ 'Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif', 1024 ],
	europa: [ 'Europa_Voyager_GalileoSSI_global_mosaic_500m.tif', 1024 ],
	ganymede: [ 'Ganymede_Voyager_GalileoSSI_Global_ClrMosaic_1435m.tif', 1024 ],
	callisto: [ 'Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif', 1024 ],
	titan: [ 'Titan_ISS_P19658_Mosaic_Global_4km.tif', 1024 ],
	triton: [ 'Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif', 1024 ],
};
// A grey mosaic's darkest and brightest, as they look.
const TINTS = {
	europa: [ [ 96, 62, 40 ], [ 246, 240, 228 ] ],
	callisto: [ [ 34, 28, 23 ], [ 206, 194, 172 ] ],
	titan: [ [ 196, 132, 52 ], [ 232, 172, 84 ] ],
};

// The mosaics with ground no spacecraft has seen (black there): made up from the same latitude the other
// side of the equator, in the colour of what's round it; `calm`: how much of the picture's own colour
// is kept (Triton's, in false colour, mostly isn't: it's pale pink), and to what instead.
const HOLES = { europa: {}, ganymede: {}, callisto: {}, triton: { calm: 0.25, tint: [ 1.06, 0.98, 0.94 ] } };
// How bright the Milky Way's picture goes (a share of white, in linear light).
const MILKY = 0.11;

async function filled( path, width, image, { calm = 1, tint = [ 1, 1, 1 ] } ) {

	const height = width / 2;
	const rgb = await image.toColourspace( 'srgb' ).raw().toBuffer();
	const seen = await open( path ).removeAlpha().greyscale().resize( width, height, { fit: 'fill', kernel: 'nearest' } ).raw().toBuffer();
	const there = Float32Array.from( seen, v => v > 3 ? 1 : 0 );
	// (The hole's ragged edge too.)
	const mask = await sharp( Buffer.from( there.map( v => v * 255 ) ), { raw: { width, height, channels: 1 } } ).blur( 5 ).raw().toBuffer( { resolveWithObject: true } );
	const sure = i => Math.min( 1, Math.max( 0, ( mask.data[ i * mask.info.channels ] / 255 - 0.7 ) / 0.3 ) );
	const mean = [ 0, 0, 0 ];
	let n = 0;
	for ( let i = 0; i < there.length; i ++ ) if ( there[ i ] ) {

		n ++;
		for ( let c = 0; c < 3; c ++ ) mean[ c ] += rgb[ i * 3 + c ];

	}
	const out = Buffer.alloc( rgb.length );
	for ( let y = 0; y < height; y ++ ) for ( let x = 0; x < width; x ++ ) {

		const i = y * width + x, w = sure( i );
		const j = ( height - 1 - y ) * width + ( x + ( width >> 1 ) ) % width, k = sure( j );
		const colour = [ 0, 1, 2 ].map( c => rgb[ i * 3 + c ] * w + ( 1 - w ) * ( rgb[ j * 3 + c ] * k + ( 1 - k ) * mean[ c ] / n ) );
		const grey = ( colour[ 0 ] + colour[ 1 ] + colour[ 2 ] ) / 3;
		for ( let c = 0; c < 3; c ++ ) out[ i * 3 + c ] = Math.max( 0, Math.min( 255, ( grey + ( colour[ c ] - grey ) * calm ) * tint[ c ] ) );

	}

	return sharp( out, { raw: { width, height, channels: 3 } } );

}

async function written( name, image, quality = 82 ) {

	const { size } = await image.webp( { quality, effort: 6 } ).toFile( out( `${ name }.webp` ) );
	said( `${ name }.webp`, size );

}

for ( const [ name, [ file, width ] ] of Object.entries( SOURCES ) ) {

	if ( ! wanted( name ) ) continue;
	const path = join( given.from ?? '.', file );
	if ( ! existsSync( path ) ) {

		console.warn( `${ name }: no ${ path }, left as it is` );
		continue;

	}

	let image = open( path ).resize( width, width / 2, { fit: 'fill', kernel: 'lanczos3' } );
	if ( TINTS[ name ] ) {

		const { data, info } = await image.removeAlpha().greyscale().normalise( { lower: 1, upper: 99.5 } ).raw().toBuffer( { resolveWithObject: true } );
		const rgb = Buffer.alloc( info.width * info.height * 3 );
		const [ dark, light ] = TINTS[ name ];
		for ( let i = 0; i < info.width * info.height; i ++ ) {

			const v = data[ i * info.channels ] / 255;
			for ( let c = 0; c < 3; c ++ ) rgb[ i * 3 + c ] = dark[ c ] + ( light[ c ] - dark[ c ] ) * v;

		}

		image = sharp( rgb, { raw: { width: info.width, height: info.height, channels: 3 } } );

	} else image = image.removeAlpha();
	if ( HOLES[ name ] ) image = await filled( path, width, image, HOLES[ name ] );
	await written( name, image );

}

if ( wanted( 'saturn-rings' ) ) {

	const path = join( given.from ?? '.', 'Solarsystemscope_texture_8k_saturn_ring_alpha.png' );
	if ( existsSync( path ) ) {

		const { size } = await open( path ).resize( 1024, 2, { fit: 'fill' } ).webp( { lossless: true } ).toFile( out( 'saturn-rings.webp' ) );
		said( 'saturn-rings.webp', size );

	}

}

if ( wanted( 'earth-clouds' ) ) {

	const path = join( given.from ?? '.', 'clouds.png' );
	// (How cloudy is its alpha, or, with none, its brightness.)
	if ( existsSync( path ) ) {

		const { hasAlpha } = await open( path ).metadata();
		const image = open( path );
		await written( 'earth-clouds', ( hasAlpha ? image.ensureAlpha().extractChannel( 3 ) : image.greyscale() ).resize( 2048, 1024, { fit: 'fill' } ), 72 );

	}

}

if ( wanted( 'earth-lights' ) ) await written( 'earth-lights', open( new URL( 'earth/lights.webp', root ).pathname ).resize( 1024, 512 ), 80 );

// --- how the ground slopes ---

for ( const id of WORLD_IDS ) {

	const { heights, radius } = WORLDS[ id ];
	if ( ! heights || ! wanted( `${ id }-relief` ) ) continue;
	const bytes = readFileSync( new URL( `.${ heights.url }`, root ) );
	const { columns, rows } = heights;
	const from = new Int16Array( bytes.buffer, bytes.byteOffset, columns * rows );
	const step = heights.step ?? 1;
	const [ W, H ] = [ 2048, 1024 ];
	const grid = new Float32Array( W * H );
	const at = ( c, r ) => from[ Math.min( rows - 1, Math.max( 0, r ) ) * columns + ( c % columns + columns ) % columns ];
	for ( let y = 0; y < H; y ++ ) for ( let x = 0; x < W; x ++ ) {

		const fx = ( x + 0.5 ) / W * columns - 0.5, fy = ( y + 0.5 ) / H * rows - 0.5;
		const c = Math.floor( fx ), r = Math.floor( fy ), a = fx - c, b = fy - r;
		grid[ y * W + x ] = step * ( ( at( c, r ) * ( 1 - a ) + at( c + 1, r ) * a ) * ( 1 - b ) + ( at( c, r + 1 ) * ( 1 - a ) + at( c + 1, r + 1 ) * a ) * b );

	}

	const cell = Math.PI * radius / H;
	const slopes = new Float32Array( W * H * 2 );
	const sizes = [];
	for ( let y = 0; y < H; y ++ ) {

		// (Near the poles a column's hardly any ground: no narrower than at 80°, so they don't bristle.)
		const wide = cell * Math.max( 0.17, Math.sin( ( y + 0.5 ) / H * Math.PI ) );
		for ( let x = 0; x < W; x ++ ) {

			const east = ( grid[ y * W + ( x + 1 ) % W ] - grid[ y * W + ( x + W - 1 ) % W ] ) / ( 2 * wide );
			const north = ( grid[ Math.max( 0, y - 1 ) * W + x ] - grid[ Math.min( H - 1, y + 1 ) * W + x ] ) / ( 2 * cell );
			slopes[ ( y * W + x ) * 2 ] = east;
			slopes[ ( y * W + x ) * 2 + 1 ] = north;
			if ( ( x + y ) % 7 === 0 ) sizes.push( Math.hypot( east, north ) );

		}

	}

	// Its steepest hundredth just at the end of the scale.
	sizes.sort( ( a, b ) => a - b );
	const most = sizes[ Math.floor( sizes.length * 0.99 ) ] || 1;
	const rgb = Buffer.alloc( W * H * 3, 128 );
	for ( let i = 0; i < W * H; i ++ ) for ( let c = 0; c < 2; c ++ ) rgb[ i * 3 + c ] = Math.round( 128 + 127 * Math.max( - 1, Math.min( 1, slopes[ i * 2 + c ] / most ) ) );
	await written( `${ id }-relief`, sharp( rgb, { raw: { width: W, height: H, channels: 3 } } ), 78 );

}

// --- the sky ---

if ( wanted( 'milky-way' ) || wanted( 'stars' ) ) {

	const path = new URL( 'sky/stars.webp', root ).pathname;
	const { data, info: { width, height } } = await open( path ).removeAlpha().raw().toBuffer( { resolveWithObject: true } );
	const light = new Float32Array( width * height );
	for ( let i = 0; i < light.length; i ++ ) light[ i ] = 0.3 * data[ i * 3 ] + 0.55 * data[ i * 3 + 1 ] + 0.15 * data[ i * 3 + 2 ];
	const around = await open( path ).removeAlpha().greyscale().median( 15 ).raw().toBuffer();
	const found = [];
	for ( let y = 2; y < height - 2; y ++ ) for ( let x = 0; x < width; x ++ ) {

		const i = y * width + x;
		const over = light[ i ] - around[ i ];
		if ( over < 26 ) continue;
		let sum = 0, top = true;
		const colour = [ 0, 0, 0 ];
		for ( let dy = - 2; dy <= 2 && top; dy ++ ) for ( let dx = - 2; dx <= 2; dx ++ ) {

			const j = ( y + dy ) * width + ( x + dx + width ) % width;
			if ( light[ j ] > light[ i ] || ( light[ j ] === light[ i ] && j < i ) ) {

				top = false;
				break;

			}

			sum += Math.max( 0, light[ j ] - around[ j ] );
			for ( let c = 0; c < 3; c ++ ) colour[ c ] += data[ j * 3 + c ];

		}

		// (Rows near the poles are stretched: a star there is many pixels wide.)
		if ( top ) found.push( { x, y, sum: sum * Math.max( 0.05, Math.sin( ( y + 0.5 ) / height * Math.PI ) ), colour } );

	}

	found.sort( ( a, b ) => b.sum - a.sum );
	const stars = found.slice( 0, 6000 );
	const bin = Buffer.alloc( stars.length * 8 );
	stars.forEach( ( star, i ) => {

		const most = Math.max( ...star.colour );
		bin.writeUInt16LE( Math.round( ( star.x + 0.5 ) / width * 65535 ), i * 8 );
		bin.writeUInt16LE( Math.round( ( star.y + 0.5 ) / height * 65535 ), i * 8 + 2 );
		bin[ i * 8 + 4 ] = Math.round( 255 * Math.min( 1, Math.sqrt( star.sum / stars[ 20 ].sum ) ) );
		for ( let c = 0; c < 3; c ++ ) bin[ i * 8 + 5 + c ] = Math.round( 255 * star.colour[ c ] / most );

	} );
	writeFileSync( out( 'stars.bin' ), bin );
	said( `stars.bin (${ found.length } found)`, bin.length );
	// The stars out: two medians, wide then narrow. Then its faint light spread over the whole scale
	// (0 to 0.11 of white, square-rooted: orrery-look.js's makeSky squares it back), or the picture's own
	// squeezing would leave it in blocks.
	const soft = await sharp( await open( path ).removeAlpha().median( 11 ).toBuffer() ).resize( 2048, 1024 ).median( 5 ).blur( 0.8 ).removeAlpha().raw().toBuffer();
	const linear = v => v <= 0.04045 ? v / 12.92 : Math.pow( ( v + 0.055 ) / 1.055, 2.4 );
	// And, made up, more colour than an eye would see: bluer, with faint red and blue clouds of gas along it.
	const wave = ( x, y, z ) => Math.sin( x * 5.1 + Math.sin( y * 7.3 ) * 1.3 ) * Math.cos( y * 4.7 + Math.sin( z * 6.1 ) * 1.7 ) * Math.sin( z * 5.9 + Math.cos( x * 8.3 ) );
	for ( let y = 0; y < 1024; y ++ ) for ( let x = 0; x < 2048; x ++ ) {

		const i = ( y * 2048 + x ) * 3;
		const c = [ 0, 1, 2 ].map( k => linear( soft[ i + k ] / 255 ) / MILKY );
		const glow = ( c[ 0 ] + c[ 1 ] + c[ 2 ] ) / 3;
		const dec = ( 0.5 - ( y + 0.5 ) / 1024 ) * Math.PI, ra = ( x + 0.5 ) / 2048 * Math.PI * 2;
		const way = [ Math.cos( dec ) * Math.cos( ra ), Math.cos( dec ) * Math.sin( ra ), Math.sin( dec ) ];
		const gas = wave( ...way ) + 0.5 * wave( ...way.map( v => v * 2.3 + 1 ) ) + 0.25 * wave( ...way.map( v => v * 5.1 + 2 ) );
		const along = Math.min( 1, glow / 0.3 ) ** 1.5;
		const tint = [ 0.7 + 0.3 * Math.max( 0, gas ), 0.86, 1.22 + 0.6 * Math.max( 0, - gas ) ];
		for ( let k = 0; k < 3; k ++ ) {

			const v = Math.max( 0, glow + ( c[ k ] - glow ) * 1.35 ) * ( 1 + ( tint[ k ] - 1 ) * ( 0.4 + 0.6 * along ) );
			soft[ i + k ] = Math.round( 255 * Math.min( 1, Math.sqrt( v ) ) );

		}

	}

	await written( 'milky-way', sharp( soft, { raw: { width: 2048, height: 1024, channels: 3 } } ), 88 );

}

// --- the little balls ---

if ( wanted( 'thumbs' ) ) {

	const SIZE = 96;
	const sheet = Buffer.alloc( SIZE * WORLD_IDS.length * SIZE * 4 );
	for ( const [ k, id ] of WORLD_IDS.entries() ) {

		const { data, info: { width, height } } = await open( out( `${ id }.webp` ) ).removeAlpha().raw().toBuffer( { resolveWithObject: true } );
		// As bright as the rest, whatever its picture's: its mean lifted to the same.
		let mean = 0;
		for ( let i = 0; i < data.length; i ++ ) mean += data[ i ];
		mean /= data.length;
		const gain = Math.min( 2.4, Math.max( 0.9, 118 / mean ) );
		for ( let y = 0; y < SIZE; y ++ ) for ( let x = 0; x < SIZE; x ++ ) {

			const total = [ 0, 0, 0, 0 ];
			for ( let s = 0; s < 9; s ++ ) {

				const px = ( ( x + ( s % 3 + 0.5 ) / 3 ) / SIZE * 2 - 1 ) * 1.04, py = - ( ( y + ( Math.floor( s / 3 ) + 0.5 ) / 3 ) / SIZE * 2 - 1 ) * 1.04;
				const d = px * px + py * py;
				if ( d > 1 ) continue;
				const pz = Math.sqrt( 1 - d );
				const lon = Math.atan2( px, pz ) + ( id === 'earth' ? - 1.4 : id === 'mars' ? - 1.2 : id === 'pluto' ? 3 : 0 );
				const u = ( ( lon / ( 2 * Math.PI ) + 0.5 ) % 1 + 1 ) % 1, v = 0.5 - Math.asin( py ) / Math.PI;
				const j = ( Math.min( height - 1, Math.floor( v * height ) ) * width + Math.min( width - 1, Math.floor( u * width ) ) ) * 3;
				const lit = Math.pow( Math.max( 0, - 0.55 * px + 0.5 * py + 0.67 * pz ), 0.75 ) * 1.15 + 0.06;
				for ( let c = 0; c < 3; c ++ ) total[ c ] += Math.min( 255, data[ j + c ] * gain * lit );
				total[ 3 ] ++;

			}

			const at = ( y * SIZE * WORLD_IDS.length + k * SIZE + x ) * 4;
			if ( total[ 3 ] ) for ( let c = 0; c < 3; c ++ ) sheet[ at + c ] = total[ c ] / total[ 3 ];
			sheet[ at + 3 ] = 255 * total[ 3 ] / 9;

		}

	}

	await written( 'thumbs', sharp( sheet, { raw: { width: SIZE * WORLD_IDS.length, height: SIZE, channels: 4 } } ), 86 );

}
