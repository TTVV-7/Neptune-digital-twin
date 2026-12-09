// node scripts/make-deimos.mjs <shape.obj.zip | shape.obj> [picture.jpg]: makes
// drive/public/deimos/height.bin and drive/public/deimos/colour.webp, World Drive's Deimos
// (src/drive-app/body.js, worlds.js), from the shape model Ernst et al. (2023) made from NASA's Mars
// Reconnaissance Orbiter and Viking pictures, and Phil Stooke's Viking map of it.
//
// Heights come out as every far world's do: 2880 × 1440 little-endian signed 16-bit metres, 8 to the
// degree, rows from 90° N and columns from 180° W, each its cell's middle; the picture 4096 × 2048,
// from 180° W, as WebP. Latitudes are planetocentric and longitudes east (0° faces Mars).
//
// Heights: deimos_g_083m_spc_obj_0000n00000_v002.obj (Ernst et al. 2023; 83 m between its points),
// as the Johns Hopkins University Applied Physics Laboratory's Small Body Mapping Tool has it
// (https://sbmt.jhuapl.edu/shared-files/files/deimos_g_083m_spc_obj_0000n00000_v002.obj.zip, which
// has to be fetched by hand: the site can't be reached from every machine). Its points are in km in
// Deimos's body frame. Each of our cells is the shape where the line out from the middle through the
// cell's middle leaves it (its furthest crossing, were it ever crossed twice), so it's sampled, not
// averaged: our cells are 17 m at the equator, its facets 83 m. The heights are over RADIUS, its mean
// radius over the whole surface (each cell by its area), to the metre.
//
// Picture: deimoscyl4.jpg (P. Stooke, from the Viking orbiters' photographs), 3600 × 1800, 0.1° a
// pixel, columns from 0° E, as the USGS's map server has it. Turned to start at 180° W, stretched to
// 4096 × 2048 and evened out to a mean of 140 and a spread of 30 in 255 with a faint red, as Phobos's
// is: how dark it is, its look's (body.js).

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import sharp from 'sharp';

const COLUMNS = 2880;
const ROWS = 1440;
const PICTURE = [ 4096, 2048 ];
const MOSAIC = 'https://asc-pds-services.s3.us-west-2.amazonaws.com/wms_basemaps/Deimos/deimoscyl4.jpg';

// Known places, to see the heights read right (planetocentric, ° E).
const KNOWN = [
	[ 'Sub-Mars point', 0, 0 ],
	[ 'Voltaire', 22, - 3.5 ],
	[ 'Swift', 12.5, 1.8 ],
	[ 'Leading point', 0, 90 ],
	[ 'Anti-Mars point', 0, 180 ],
	[ 'Trailing point', 0, - 90 ],
	[ 'North pole', 90, 0 ],
	[ 'South pole', - 90, 0 ],
];

// The OBJ's text, from the zip SBMT gives (its one file, deflated) or the OBJ itself.
function objText( path ) {

	const bytes = readFileSync( path );
	if ( bytes.readUInt32LE( 0 ) !== 0x04034b50 ) return bytes.toString( 'latin1' );
	// The central directory has the sizes (a local header may leave them to a trailing descriptor).
	let end = bytes.length - 22;
	while ( end >= 0 && bytes.readUInt32LE( end ) !== 0x06054b50 ) end --;
	if ( end < 0 ) throw new Error( `${ path }: no zip directory` );
	let at = bytes.readUInt32LE( end + 16 );
	for ( let n = bytes.readUInt16LE( end + 10 ); n > 0; n -- ) {

		const method = bytes.readUInt16LE( at + 10 );
		const size = bytes.readUInt32LE( at + 20 );
		const nameLength = bytes.readUInt16LE( at + 28 );
		const name = bytes.toString( 'latin1', at + 46, at + 46 + nameLength );
		const local = bytes.readUInt32LE( at + 42 );
		at += 46 + nameLength + bytes.readUInt16LE( at + 30 ) + bytes.readUInt16LE( at + 32 );
		if ( ! /\.obj$/i.test( name ) ) continue;
		const start = local + 30 + bytes.readUInt16LE( local + 26 ) + bytes.readUInt16LE( local + 28 );
		const data = bytes.subarray( start, start + size );
		return ( method === 8 ? inflateRawSync( data ) : data ).toString( 'latin1' );

	}

	throw new Error( `${ path }: no .obj in it` );

}

const [ shapePath, picturePath ] = process.argv.slice( 2 );
if ( ! shapePath ) throw new Error( 'usage: node scripts/make-deimos.mjs <shape.obj.zip | shape.obj> [picture.jpg]' );
const out = new URL( '../drive/public/deimos/', import.meta.url );
mkdirSync( out, { recursive: true } );

// --- the shape ---

const points = [];
const faces = [];
for ( const line of objText( shapePath ).split( '\n' ) ) {

	if ( line.startsWith( 'v ' ) ) points.push( line.trim().split( /\s+/ ).slice( 1, 4 ).map( Number ) );
	else if ( line.startsWith( 'f ' ) ) faces.push( line.trim().split( /\s+/ ).slice( 1, 4 ).map( v => parseInt( v, 10 ) - 1 ) );

}

console.log( `deimos: ${ points.length } points, ${ faces.length } facets` );
// In metres.
const P = new Float64Array( points.length * 3 );
points.forEach( ( p, i ) => p.forEach( ( v, k ) => ( P[ i * 3 + k ] = v * 1000 ) ) );

// Each cell's middle's direction.
const latOf = row => 90 - ( row + 0.5 ) / 8;
const lonOf = column => - 180 + ( column + 0.5 ) / 8;
const radii = new Float64Array( COLUMNS * ROWS );
const DEG = Math.PI / 180;

// Where the line from the middle along d (a unit vector) crosses triangle a, b, c: its distance, or 0.
function cross( d, a, b, c ) {

	const e1 = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ];
	const e2 = [ c[ 0 ] - a[ 0 ], c[ 1 ] - a[ 1 ], c[ 2 ] - a[ 2 ] ];
	const p = [ d[ 1 ] * e2[ 2 ] - d[ 2 ] * e2[ 1 ], d[ 2 ] * e2[ 0 ] - d[ 0 ] * e2[ 2 ], d[ 0 ] * e2[ 1 ] - d[ 1 ] * e2[ 0 ] ];
	const det = e1[ 0 ] * p[ 0 ] + e1[ 1 ] * p[ 1 ] + e1[ 2 ] * p[ 2 ];
	if ( Math.abs( det ) < 1e-12 ) return 0;
	const t0 = [ - a[ 0 ], - a[ 1 ], - a[ 2 ] ];
	const u = ( t0[ 0 ] * p[ 0 ] + t0[ 1 ] * p[ 1 ] + t0[ 2 ] * p[ 2 ] ) / det;
	if ( u < - 1e-9 || u > 1 + 1e-9 ) return 0;
	const q = [ t0[ 1 ] * e1[ 2 ] - t0[ 2 ] * e1[ 1 ], t0[ 2 ] * e1[ 0 ] - t0[ 0 ] * e1[ 2 ], t0[ 0 ] * e1[ 1 ] - t0[ 1 ] * e1[ 0 ] ];
	const v = ( d[ 0 ] * q[ 0 ] + d[ 1 ] * q[ 1 ] + d[ 2 ] * q[ 2 ] ) / det;
	if ( v < - 1e-9 || u + v > 1 + 1e-9 ) return 0;
	const t = ( e2[ 0 ] * q[ 0 ] + e2[ 1 ] * q[ 1 ] + e2[ 2 ] * q[ 2 ] ) / det;
	return t > 0 ? t : 0;

}

const vertex = i => [ P[ i * 3 ], P[ i * 3 + 1 ], P[ i * 3 + 2 ] ];
const latLon = ( [ x, y, z ] ) => [ Math.atan2( z, Math.hypot( x, y ) ) / DEG, Math.atan2( y, x ) / DEG ];
// Whether the line out along unit vector d passes inside the cone of triangle a, b, c (round a pole).
const inside = ( d, a, b, c ) => cross( d, a, b, c ) > 0;

for ( const [ i, j, k ] of faces ) {

	const tri = [ vertex( i ), vertex( j ), vertex( k ) ];
	const ll = tri.map( latLon );
	let [ south, north ] = [ Math.min( ...ll.map( l => l[ 0 ] ) ), Math.max( ...ll.map( l => l[ 0 ] ) ) ];
	// Longitudes unwrapped round the first's, so one across 180° isn't taken for one round the world.
	const lons = ll.map( l => ll[ 0 ][ 1 ] + ( ( l[ 1 ] - ll[ 0 ][ 1 ] + 540 ) % 360 - 180 ) );
	let [ west, east ] = [ Math.min( ...lons ), Math.max( ...lons ) ];
	// A facet over a pole covers every longitude down to its lowest corner.
	if ( inside( [ 0, 0, 1 ], ...tri ) ) [ north, west, east ] = [ 90, - 180, 180 ];
	if ( inside( [ 0, 0, - 1 ], ...tri ) ) [ south, west, east ] = [ - 90, - 180, 180 ];
	// A little over, so no cell's middle on an edge is missed.
	const pad = 1 / 16;
	const rowFrom = Math.max( 0, Math.floor( ( 90 - north - pad ) * 8 - 0.5 ) );
	const rowTo = Math.min( ROWS - 1, Math.ceil( ( 90 - south + pad ) * 8 - 0.5 ) );
	const colFrom = Math.floor( ( west - pad + 180 ) * 8 - 0.5 );
	const colTo = Math.ceil( ( east + pad + 180 ) * 8 - 0.5 );
	for ( let row = rowFrom; row <= rowTo; row ++ ) {

		const lat = latOf( row ) * DEG;
		for ( let c = colFrom; c <= colTo; c ++ ) {

			const column = ( ( c % COLUMNS ) + COLUMNS ) % COLUMNS;
			const lon = lonOf( column ) * DEG;
			const d = [ Math.cos( lat ) * Math.cos( lon ), Math.cos( lat ) * Math.sin( lon ), Math.sin( lat ) ];
			const t = cross( d, ...tri );
			const cell = row * COLUMNS + column;
			if ( t > radii[ cell ] ) radii[ cell ] = t;

		}

	}

}

let missed = 0;
for ( const r of radii ) if ( ! r ) missed ++;
console.log( `deimos: ${ COLUMNS * ROWS - missed } of ${ COLUMNS * ROWS } cells crossed` );
// Any missed (a crack between facets) from its neighbours.
for ( let pass = 0; missed && pass < 8; pass ++ ) {

	missed = 0;
	for ( let row = 0; row < ROWS; row ++ ) for ( let column = 0; column < COLUMNS; column ++ ) {

		const cell = row * COLUMNS + column;
		if ( radii[ cell ] ) continue;
		let [ sum, n ] = [ 0, 0 ];
		for ( const [ dr, dc ] of [ [ - 1, 0 ], [ 1, 0 ], [ 0, - 1 ], [ 0, 1 ] ] ) {

			const r = row + dr;
			if ( r < 0 || r >= ROWS ) continue;
			const value = radii[ r * COLUMNS + ( column + dc + COLUMNS ) % COLUMNS ];
			if ( value ) [ sum, n ] = [ sum + value, n + 1 ];

		}

		if ( n ) radii[ cell ] = sum / n;
		else missed ++;

	}

}

if ( missed ) throw new Error( `deimos: ${ missed } cells never crossed` );

let [ weighted, area ] = [ 0, 0 ];
for ( let row = 0; row < ROWS; row ++ ) {

	const w = Math.cos( latOf( row ) * DEG );
	for ( let column = 0; column < COLUMNS; column ++ ) [ weighted, area ] = [ weighted + radii[ row * COLUMNS + column ] * w, area + w ];

}

const RADIUS = Math.round( weighted / area );
const heights = new Int16Array( COLUMNS * ROWS );
let [ low, high, lowAt, highAt ] = [ Infinity, - Infinity, null, null ];
for ( let row = 0; row < ROWS; row ++ ) for ( let column = 0; column < COLUMNS; column ++ ) {

	const cell = row * COLUMNS + column;
	const h = heights[ cell ] = Math.round( radii[ cell ] - RADIUS );
	if ( h < low ) [ low, lowAt ] = [ h, [ latOf( row ), lonOf( column ) ] ];
	if ( h > high ) [ high, highAt ] = [ h, [ latOf( row ), lonOf( column ) ] ];

}

// The poles' rows as one value each (their cells all meet at the pole), so the ground closes there.
for ( const r of [ 0, ROWS - 1 ] ) {

	let sum = 0;
	for ( let c = 0; c < COLUMNS; c ++ ) sum += heights[ r * COLUMNS + c ];
	heights.fill( Math.round( sum / COLUMNS ), r * COLUMNS, ( r + 1 ) * COLUMNS );

}

const le = Buffer.alloc( heights.length * 2 );
heights.forEach( ( value, i ) => le.writeInt16LE( value, i * 2 ) );
writeFileSync( new URL( 'height.bin', out ), le );
const where = at => `${ at[ 0 ].toFixed( 2 ) }, ${ at[ 1 ].toFixed( 2 ) }`;
console.log( `deimos: mean radius ${ RADIUS } m; ${ low } m (${ where( lowAt ) }) to ${ high } m (${ where( highAt ) }) over it` );
const cell = ( lat, lon ) => Math.min( ROWS - 1, Math.floor( ( 90 - lat ) * 8 ) ) * COLUMNS + Math.floor( ( ( lon + 540 ) % 360 ) * 8 ) % COLUMNS;
for ( const [ name, lat, lon ] of KNOWN ) console.log( `  ${ name } (${ lat }, ${ lon }): ${ heights[ cell( lat, lon ) ] } m` );

// Its mean radius by latitude band, for the level spheroid (worlds.js).
for ( const lat of [ 0, 30, 60, 85, - 30, - 60, - 85 ] ) {

	const row = Math.floor( ( 90 - lat ) * 8 );
	let sum = 0;
	for ( let c = 0; c < COLUMNS; c ++ ) sum += radii[ row * COLUMNS + c ];
	console.log( `  ${ lat }°: ${ Math.round( sum / COLUMNS ) } m out on average` );

}

// --- the picture ---

const source = picturePath ? readFileSync( picturePath ) : Buffer.from( await ( await fetch( MOSAIC ) ).arrayBuffer() );
const { data: grey, info } = await sharp( source ).greyscale().raw().toBuffer( { resolveWithObject: true } );
// From 0° E to from 180° W: the two halves swapped.
const half = info.width / 2;
const turned = Buffer.alloc( info.width * info.height );
for ( let row = 0; row < info.height; row ++ ) {

	const at = row * info.width;
	grey.copy( turned, at, at + half, at + info.width );
	grey.copy( turned, at + info.width - half, at, at + half );

}

const means = await sharp( turned, { raw: { width: info.width, height: info.height, channels: 1 } } )
	.resize( ...PICTURE, { kernel: 'cubic', fit: 'fill' } ).raw().toBuffer();
let [ sum, squares ] = [ 0, 0 ];
for ( const value of means ) [ sum, squares ] = [ sum + value, squares + value * value ];
const mean = sum / means.length;
const spread = Math.sqrt( squares / means.length - mean * mean );
// Grey with Deimos's faint red (a "D-type" body's, as Phobos is).
const TINT = [ 1.06, 0.98, 0.9 ];
const rgb = Buffer.alloc( means.length * 3 );
for ( let i = 0; i < means.length; i ++ ) {

	const value = 140 + ( means[ i ] - mean ) / spread * 30;
	for ( let k = 0; k < 3; k ++ ) rgb[ i * 3 + k ] = Math.max( 0, Math.min( 255, Math.round( value * TINT[ k ] ) ) );

}

const picture = await sharp( rgb, { raw: { width: PICTURE[ 0 ], height: PICTURE[ 1 ], channels: 3 } } ).webp( { quality: 72 } ).toBuffer();
writeFileSync( new URL( 'colour.webp', out ), picture );
console.log( `deimos: ${ picture.length } bytes of picture (from a mean of ${ mean.toFixed( 1 ) } and a spread of ${ spread.toFixed( 1 ) })` );
