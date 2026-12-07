// node scripts/make-venus.mjs [Venus_Magellan_Topography_Global_4641m_v02.tif [Venus_Magellan_C3-MDIR_Global_Mosaic_2025m.tif]]:
// makes drive/public/venus/height.bin and drive/public/venus/colour.webp, World Drive's Venus
// (src/drive-app/body.js, worlds.js), from the USGS's maps of Venus made from NASA's Magellan radar,
// fetched unless copies are given. Both are public domain.
//
// The heights are Magellan's altimetry, the GTDR (version 2, reprojected by the USGS): 8192 x 4096
// little-endian signed 16-bit metres of radius over a sphere of 6,051.0 km, from 90 N and 180 W (its
// projection centred on 0, so no turning, unlike Mercury's), -32768 where there is none. Their mean is
// about 880 m, the planet's mean radius being 6,051.8 km (the IAU's, and the one its places are given
// on), so 800 m is taken off: they're heights over 6,051.8 km here. Each cell of 8 to the degree
// (13.2 km at the equator) is the mean of the pixels whose middles are in it.
// About 8 % of it has no height: both poles past about 86 degrees, and gaps between Magellan's swaths.
// Pixels within two of a gap, and those more than a kilometre off their neighbours' median, are dropped
// first (the swaths' edges are noisy), and flat patches of the same value by a gap (filled in by the
// GTDR), and pits deeper than Diana Chasma (PIT, below), which would otherwise be lower than the lowest
// place on Venus by a kilometre. The holes are
// then filled from round them, coarser and coarser (a pyramid: each hole takes the mean of the ground
// round it at the scale it's surrounded at), so they're smooth and meet their edges.
//
// The picture is Magellan's radar mosaic (C3-MDIR, 2,025 m, 18775 x 9388, one plane of 8 bits, from
// 180 W): how strongly the ground sent the radar back, so rough lava and steep slopes are bright and
// smooth plains dark: roughness, not colour. Nobody can see Venus's ground from orbit (the clouds), so
// this is the nearest there is to a picture of all of it (its gaps, black, and lines of near-black across
// its swaths, taken out and filled as the heights' are); it's taken towards a middle grey (the radar's
// brightest, the highlands' metal "frost", rolled off), and tinted the warm brown of the rock in the
// Venera landers' photos (their orange is the light, which body.js's LOOKS adds). Its gaps (8 %, most
// of the far south) are filled as the heights' are. Made 4096 x 2048 and saved as WebP.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const OUT = new URL( '../drive/public/venus/', import.meta.url );
const DEM = 'https://planetarymaps.usgs.gov/mosaic/Venus_Magellan_Topography_Global_4641m_v02.tif';
const SAR = 'https://planetarymaps.usgs.gov/mosaic/Venus_Magellan_C3-MDIR_Global_Mosaic_2025m.tif';
const COLUMNS = 2880;
const ROWS = 1440;
const PICTURE = [ 4096, 2048 ];
const DEM_W = 8192;
const DEM_H = 4096;
const SAR_W = 18775;
const SAR_H = 9388;
// The DEM's sphere under the IAU's.
const SPHERE = 800;
const NONE = - 32768;
// Lower than this (m, the DEM's: 3.3 km under the mean radius) is a pit, its floor and walls dropped:
// Diana Chasma's floor, the lowest place on Venus, is about 2.9 km under (its deepest pixel 3.3 km); every lower pixel is by a gap,
// a few pixels deep (spikes 3 km down, and a flat floor of 31 pixels of exactly -2,886 m in a pit with
// walls 2 km high in Atla Regio's rifts).
const PIT = - 2500;

mkdirSync( OUT, { recursive: true } );

const load = async ( file, url ) => file ? readFileSync( file ) : Buffer.from( await ( await fetch( url ) ).arrayBuffer() );

// --- the heights ---

const dem = await load( process.argv[ 2 ], DEM );
// One strip after another straight after the tags: the data is the file's end.
const START = dem.length - DEM_W * DEM_H * 2;
if ( START < 0 || START > 1 << 20 ) throw new Error( `The DEM should be ${ DEM_W * DEM_H * 2 } bytes of heights, not ${ dem.length } in all` );
const raw = new Int16Array( DEM_W * DEM_H );
for ( let i = 0; i < raw.length; i ++ ) raw[ i ] = dem.readInt16LE( START + i * 2 );

// Dropped: pixels by a gap, pixels far off their neighbours, and flat patches by a gap.
const bad = new Uint8Array( raw.length );
let dropped = 0;
const near = ( r, c, k ) => raw[ Math.min( DEM_H - 1, Math.max( 0, r ) ) * DEM_W + ( ( c + DEM_W ) % DEM_W ) ] === k;
for ( let r = 0; r < DEM_H; r ++ ) for ( let c = 0; c < DEM_W; c ++ ) {

	const i = r * DEM_W + c;
	if ( raw[ i ] === NONE ) continue;
	let gap = false;
	for ( let dr = - 2; dr <= 2 && ! gap; dr ++ ) for ( let dc = - 2; dc <= 2; dc ++ ) if ( near( r + dr, c + dc, NONE ) ) { gap = true; break; }
	if ( gap ) { bad[ i ] = 1; dropped ++; continue; }
	const round = [];
	for ( let dr = - 1; dr <= 1; dr ++ ) for ( let dc = - 1; dc <= 1; dc ++ ) if ( dr || dc ) round.push( raw[ Math.min( DEM_H - 1, Math.max( 0, r + dr ) ) * DEM_W + ( c + dc + DEM_W ) % DEM_W ] );
	round.sort( ( a, b ) => a - b );
	if ( Math.abs( raw[ i ] - ( round[ 3 ] + round[ 4 ] ) / 2 ) > 1000 ) { bad[ i ] = 1; dropped ++; }

}

// A flat patch: a pixel the same as all eight round it, within 8 of a gap; and every pixel of the same
// value joined to it.
let flats = 0;
const seen = new Uint8Array( raw.length );
for ( let r = 1; r < DEM_H - 1; r ++ ) for ( let c = 0; c < DEM_W; c ++ ) {

	const i = r * DEM_W + c;
	const v = raw[ i ];
	if ( v === NONE || seen[ i ] ) continue;
	let same = true;
	for ( let dr = - 1; dr <= 1 && same; dr ++ ) for ( let dc = - 1; dc <= 1; dc ++ ) if ( ! near( r + dr, c + dc, v ) ) { same = false; break; }
	if ( ! same ) continue;
	let gap = false;
	for ( let dr = - 8; dr <= 8 && ! gap; dr ++ ) for ( let dc = - 8; dc <= 8; dc ++ ) if ( near( r + dr, c + dc, NONE ) ) { gap = true; break; }
	if ( ! gap ) continue;
	const patch = [ i ];
	seen[ i ] = 1;
	for ( let k = 0; k < patch.length; k ++ ) {

		const pr = Math.floor( patch[ k ] / DEM_W ), pc = patch[ k ] % DEM_W;
		for ( const [ dr, dc ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

			const nr = pr + dr;
			if ( nr < 0 || nr >= DEM_H ) continue;
			const j = nr * DEM_W + ( pc + dc + DEM_W ) % DEM_W;
			if ( ! seen[ j ] && raw[ j ] === v ) { seen[ j ] = 1; patch.push( j ); }

		}

	}

	if ( patch.length < 9 ) continue;
	for ( const j of patch ) bad[ j ] = 1;
	flats += patch.length;

}

// The pits: every pixel lower than PIT, with the pixels joined to it up to a kilometre higher (its walls).
let pits = 0;
for ( let i = 0; i < raw.length; i ++ ) {

	if ( raw[ i ] === NONE || raw[ i ] >= PIT || bad[ i ] === 2 ) continue;
	const pit = [ i ];
	let v = raw[ i ];
	bad[ i ] = 2;
	for ( let k = 0; k < pit.length; k ++ ) {

		const pr = Math.floor( pit[ k ] / DEM_W ), pc = pit[ k ] % DEM_W;
		v = Math.min( v, raw[ pit[ k ] ] );
		for ( const [ dr, dc ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

			const nr = pr + dr;
			if ( nr < 0 || nr >= DEM_H ) continue;
			const j = nr * DEM_W + ( pc + dc + DEM_W ) % DEM_W;
			if ( bad[ j ] !== 2 && raw[ j ] !== NONE && raw[ j ] < v + 1000 ) { bad[ j ] = 2; pit.push( j ); }

		}

	}

	pits ++;
	console.log( `a pit of ${ pit.length } pixels down to ${ v } m at ${ ( 90 - ( Math.floor( i / DEM_W ) + 0.5 ) * 180 / DEM_H ).toFixed( 2 ) } N ${ ( ( i % DEM_W + 0.5 ) * 360 / DEM_W - 180 ).toFixed( 2 ) } E: dropped` );

}

console.log( `${ dropped } pixels dropped by gaps or off their neighbours, ${ flats } in flat patches, and ${ pits } pits` );

const sums = new Float64Array( COLUMNS * ROWS );
const counts = new Uint16Array( COLUMNS * ROWS );
for ( let r = 0; r < DEM_H; r ++ ) {

	const row = Math.floor( ( r + 0.5 ) * ROWS / DEM_H );
	for ( let c = 0; c < DEM_W; c ++ ) {

		const i = r * DEM_W + c;
		if ( raw[ i ] === NONE || bad[ i ] ) continue;
		const cell = row * COLUMNS + Math.floor( ( c + 0.5 ) * COLUMNS / DEM_W );
		sums[ cell ] += raw[ i ] - SPHERE;
		counts[ cell ] ++;

	}

}

const grid = new Float32Array( COLUMNS * ROWS );
const has = new Uint8Array( COLUMNS * ROWS );
let holes = 0;
for ( let i = 0; i < grid.length; i ++ ) {

	if ( counts[ i ] ) { grid[ i ] = sums[ i ] / counts[ i ]; has[ i ] = 1; } else holes ++;

}

console.log( `${ holes } of ${ grid.length } cells (${ ( holes / grid.length * 100 ).toFixed( 1 ) } %) with no height: filled` );
fill( grid, has, COLUMNS, ROWS, 1 );
const heights = Int16Array.from( grid, Math.round );
writeFileSync( new URL( 'height.bin', OUT ), Buffer.from( heights.buffer ) );
let lo = 0, hi = 0;
for ( let i = 1; i < heights.length; i ++ ) { if ( heights[ i ] < heights[ lo ] ) lo = i; if ( heights[ i ] > heights[ hi ] ) hi = i; }
const where = i => `${ ( 90 - ( Math.floor( i / COLUMNS ) + 0.5 ) / 8 ).toFixed( 2 ) } N ${ ( ( i % COLUMNS + 0.5 ) / 8 - 180 ).toFixed( 2 ) } E`;
console.log( `heights ${ heights[ lo ] } m (${ where( lo ) }) to ${ heights[ hi ] } m (${ where( hi ) }), over 6,051.8 km` );
const at = ( lat, lon ) => heights[ Math.min( ROWS - 1, Math.floor( ( 90 - lat ) * 8 ) ) * COLUMNS + Math.floor( ( ( lon + 540 ) % 360 ) * 8 ) % COLUMNS ];
for ( const [ name, lat, lon ] of [ [ 'Maxwell Montes, the highest', 64.81, 0.81 ], [ 'Diana Chasma\'s floor, the lowest', - 16.31, 152.56 ], [ 'Maat Mons', 0.5, - 165.4 ], [ 'The north pole', 89.9, 0 ], [ 'The south pole', - 89.9, 0 ] ] ) console.log( `${ name }: ${ at( lat, lon ) } m` );
console.log( `${ heights.byteLength } bytes to ${ new URL( 'height.bin', OUT ).pathname }` );

// --- the picture ---

const sar = await load( process.argv[ 3 ], SAR );
const SAR_START = sar.length - SAR_W * SAR_H;
if ( SAR_START < 0 || SAR_START > 1 << 20 ) throw new Error( `The mosaic should be ${ SAR_W * SAR_H } bytes, not ${ sar.length } in all` );
const [ W, H ] = PICTURE;
// No radar: none (0), and the darkest (under LOW: lines of a few pixels across the swaths, never ground,
// whose darkest tenth starts at 106), with GROW pixels round them (their edges are darker too).
const LOW = 50;
const GROW = 3;
const gap = new Uint8Array( SAR_W * SAR_H );
for ( let i = 0; i < gap.length; i ++ ) gap[ i ] = sar[ SAR_START + i ] < LOW ? 1 : 0;
for ( let r = 0; r < SAR_H; r ++ ) {

	// Along the row, then down the columns: each pass marks GROW either side of a gap with 2.
	const at = r * SAR_W;
	for ( let c = 0; c < SAR_W; c ++ ) if ( gap[ at + c ] === 1 ) for ( let d = - GROW; d <= GROW; d ++ ) { const k = at + Math.min( SAR_W - 1, Math.max( 0, c + d ) ); if ( ! gap[ k ] ) gap[ k ] = 2; }

}

for ( let c = 0; c < SAR_W; c ++ ) for ( let r = 0; r < SAR_H; r ++ ) if ( gap[ r * SAR_W + c ] === 1 || gap[ r * SAR_W + c ] === 2 ) for ( let d = - GROW; d <= GROW; d ++ ) { const k = Math.min( SAR_H - 1, Math.max( 0, r + d ) ) * SAR_W + c; if ( ! gap[ k ] ) gap[ k ] = 3; }

const picSums = new Float64Array( W * H );
const picCounts = new Uint32Array( W * H );
for ( let r = 0; r < SAR_H; r ++ ) {

	const row = Math.min( H - 1, Math.floor( ( r + 0.5 ) * H / SAR_H ) );
	const from = SAR_START + r * SAR_W;
	for ( let c = 0; c < SAR_W; c ++ ) {

		if ( gap[ r * SAR_W + c ] ) continue;
		const v = sar[ from + c ];
		const p = row * W + Math.min( W - 1, Math.floor( ( c + 0.5 ) * W / SAR_W ) );
		picSums[ p ] += v;
		picCounts[ p ] ++;

	}

}

const radar = new Float32Array( W * H );
const radarHas = new Uint8Array( W * H );
let picHoles = 0;
for ( let p = 0; p < W * H; p ++ ) {

	if ( picCounts[ p ] ) { radar[ p ] = picSums[ p ] / picCounts[ p ]; radarHas[ p ] = 1; } else picHoles ++;

}

console.log( `${ ( picHoles / ( W * H ) * 100 ).toFixed( 1 ) } % of the picture with no radar: filled` );
fill( radar, radarHas, W, H, 0 );

// Its brightness: its middle made MIDDLE, its spread to the darkest and brightest tenths made the
// Moon picture's, and over SHOULDER rolled off softly (the brightest twentieth, the highlands' radar-
// bright tops, would otherwise be white).
const MIDDLE = 140;
const DARK = 108;
const BRIGHT = 170;
const SHOULDER = 184;
// The rock's colour (times the brightness): a warm dark brown-grey, the Venera photos' rocks less their
// orange light.
const ROCK = [ 1.08, 0.97, 0.84 ];
const sample = Float32Array.from( { length: 200000 }, ( _, i ) => radar[ Math.floor( i / 200000 * W * H ) ] ).sort();
const [ low, mid, high ] = [ sample[ 20000 ], sample[ 100000 ], sample[ 180000 ] ];
const tone = y => {

	const t = MIDDLE + ( y - mid ) * ( y < mid ? ( MIDDLE - DARK ) / ( mid - low ) : ( BRIGHT - MIDDLE ) / ( high - mid ) );
	return Math.max( 0, t <= SHOULDER ? t : SHOULDER + ( 240 - SHOULDER ) * ( 1 - Math.exp( - ( t - SHOULDER ) / ( 240 - SHOULDER ) ) ) );

};
console.log( `radar: darkest tenth ${ low.toFixed( 1 ) }, middle ${ mid.toFixed( 1 ) } and brightest tenth ${ high.toFixed( 1 ) } made ${ DARK }, ${ MIDDLE } and ${ BRIGHT }` );
const pixels = new Uint8Array( W * H * 3 );
for ( let p = 0; p < W * H; p ++ ) {

	const t = tone( radar[ p ] );
	for ( let k = 0; k < 3; k ++ ) pixels[ p * 3 + k ] = Math.min( 255, Math.round( t * ROCK[ k ] ) );

}

const colour = await sharp( Buffer.from( pixels.buffer ), { raw: { width: W, height: H, channels: 3 } } ).webp( { quality: 60 } ).toBuffer();
writeFileSync( new URL( 'colour.webp', OUT ), colour );
console.log( `${ colour.length } bytes to ${ new URL( 'colour.webp', OUT ).pathname }` );

// Fills the cells of `values` (columns x rows, from the north pole, wrapping east to west) with no
// `has`: halves the grid again and again, each coarse cell the mean of the fine ones that have a value,
// till every cell has one; then back up, each hole taking its coarse cell's value, smoothed with its
// neighbours' (bilinearly) so the fill has no blocks.
function fill( values, has, columns, rows ) {

	const levels = [ { values, has, columns, rows } ];
	while ( true ) {

		const fine = levels[ levels.length - 1 ];
		let full = true;
		for ( const h of fine.has ) if ( ! h ) { full = false; break; }
		if ( full || fine.columns < 2 || fine.rows < 2 ) break;
		const c2 = fine.columns >> 1, r2 = fine.rows >> 1;
		const v2 = new Float32Array( c2 * r2 );
		const h2 = new Uint8Array( c2 * r2 );
		for ( let r = 0; r < r2; r ++ ) for ( let c = 0; c < c2; c ++ ) {

			let sum = 0, n = 0;
			for ( let i = 0; i < 2; i ++ ) for ( let j = 0; j < 2; j ++ ) {

				const k = ( r * 2 + i ) * fine.columns + c * 2 + j;
				if ( fine.has[ k ] ) { sum += fine.values[ k ]; n ++; }

			}

			if ( n ) { v2[ r * c2 + c ] = sum / n; h2[ r * c2 + c ] = 1; }

		}

		levels.push( { values: v2, has: h2, columns: c2, rows: r2 } );

	}

	// The coarsest still with holes (a whole polar row, say): each row's holes its row's mean, else the
	// nearest row's.
	const top = levels[ levels.length - 1 ];
	for ( let r = 0; r < top.rows; r ++ ) {

		let sum = 0, n = 0;
		for ( let c = 0; c < top.columns; c ++ ) if ( top.has[ r * top.columns + c ] ) { sum += top.values[ r * top.columns + c ]; n ++; }
		if ( ! n ) continue;
		for ( let c = 0; c < top.columns; c ++ ) if ( ! top.has[ r * top.columns + c ] ) { top.values[ r * top.columns + c ] = sum / n; top.has[ r * top.columns + c ] = 1; }

	}

	for ( let r = 0; r < top.rows; r ++ ) {

		if ( top.has[ r * top.columns ] ) continue;
		for ( let d = 1; d < top.rows; d ++ ) {

			const from = [ r - d, r + d ].find( k => k >= 0 && k < top.rows && top.has[ k * top.columns ] );
			if ( from === undefined ) continue;
			top.values.copyWithin( r * top.columns, from * top.columns, ( from + 1 ) * top.columns );
			break;

		}

		top.has.fill( 1, r * top.columns, ( r + 1 ) * top.columns );

	}

	for ( let l = levels.length - 2; l >= 0; l -- ) {

		const fine = levels[ l ], coarse = levels[ l + 1 ];
		const sampleCoarse = ( fr, fc ) => {

			// The fine cell's middle in the coarse grid's cells, bilinearly, wrapping east-west.
			const y = Math.min( coarse.rows - 1, Math.max( 0, ( fr + 0.5 ) / 2 - 0.5 ) );
			const x = ( fc + 0.5 ) / 2 - 0.5;
			const r0 = Math.floor( y ), r1 = Math.min( coarse.rows - 1, r0 + 1 ), fy = y - r0;
			const c0 = Math.floor( x ), fx = x - c0;
			const a = ( ( c0 % coarse.columns ) + coarse.columns ) % coarse.columns, b = ( a + 1 ) % coarse.columns;
			const v = coarse.values;
			return ( v[ r0 * coarse.columns + a ] * ( 1 - fx ) + v[ r0 * coarse.columns + b ] * fx ) * ( 1 - fy ) + ( v[ r1 * coarse.columns + a ] * ( 1 - fx ) + v[ r1 * coarse.columns + b ] * fx ) * fy;

		};

		for ( let r = 0; r < fine.rows; r ++ ) for ( let c = 0; c < fine.columns; c ++ ) {

			const k = r * fine.columns + c;
			if ( fine.has[ k ] ) continue;
			fine.values[ k ] = sampleCoarse( r, c );

		}

		fine.has.fill( 1 );

	}

}
