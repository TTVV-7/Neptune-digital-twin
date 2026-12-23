// Reads the tile files scripts/vancouver/tiles.py writes (docs/vancouver.md has the format).

export const STEP = 2;
export const NODES = 251;
// The lists the files' numbers stand for (index.json has them too).
export const KINDS = [ 'house', 'walkup', 'tower', 'office', 'retail', 'industrial', 'civic', 'shed', 'parkade', 'glass', 'other' ];
export const GROUND = [ 'homes', 'works', 'rail', 'grass', 'scrub', 'forest', 'rock', 'mud', 'sand', 'build', 'parking', 'plaza', 'play', 'pitch', 'pool', 'water', 'pier' ];
export const ROADS = [ 'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'service', 'alley', 'driveway', 'aisle', 'pedestrian', 'track' ];
export const PATHS = [ 'footway', 'sidewalk', 'crossing', 'cycleway', 'path', 'steps' ];

const ARRAYS = { i16: Int16Array, u8: Uint8Array, i32: Int32Array };

// An ArrayBuffer (as unzipped) into its JSON, with each binary part beside it by name.
export function unpack( buffer ) {

	const length = new DataView( buffer ).getUint32( 0, true );
	const data = JSON.parse( new TextDecoder().decode( new Uint8Array( buffer, 4, length ) ) );
	const start = Math.ceil( ( 4 + length ) / 4 ) * 4;
	for ( const [ name, [ at, count, kind ] ] of Object.entries( data.bin ?? {} ) ) data[ name ] = new ARRAYS[ kind ]( buffer, start + at, count );
	delete data.bin;
	return data;

}

// Fetch one, unzipped here: the server sends the .gz as it is. (One that unzips it on the way, as
// some do for a .gz, is read too.)
export async function fetchPack( url, signal ) {

	const res = await fetch( url, { signal } );
	if ( ! res.ok ) throw new Error( `${ url } answered ${ res.status }` );
	const buffer = await res.arrayBuffer();
	const head = new Uint8Array( buffer, 0, 2 );
	if ( head[ 0 ] !== 0x1f || head[ 1 ] !== 0x8b ) return unpack( buffer );
	return unpack( await new Response( new Blob( [ buffer ] ).stream().pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer() );

}

// A line or ring, from its differences (dm) to [ x, y, x, y, ... ] in metres from the tile's corner.
export function points( flat ) {

	const out = new Array( flat.length );
	let x = 0, y = 0;
	for ( let k = 0; k < flat.length; k += 2 ) {

		out[ k ] = ( x += flat[ k ] ) / 10;
		out[ k + 1 ] = ( y += flat[ k + 1 ] ) / 10;

	}

	return out;

}

// The ground's heights (m above sea level): `rows` rows from the north, each from the west, from the
// differences they're kept as, `unit` to the metre.
export function heightsOf( packed, rows, columns, unit ) {

	const out = new Float32Array( rows * columns );
	const above = new Int32Array( columns );
	for ( let r = 0, k = 0; r < rows; r ++ ) {

		let left = 0;
		for ( let c = 0; c < columns; c ++, k ++ ) {

			above[ c ] += packed[ k ];
			left += above[ c ];
			out[ k ] = left / unit;

		}

	}

	return out;

}

// at( x, y ): a tile's ground (m above sea level) at metres from its corner, clamped to the tile.
export function groundOf( data ) {

	const h = data.heights ??= heightsOf( data.ground, NODES, NODES, 20 );
	return ( x, y ) => {

		const c = Math.min( Math.max( x / STEP, 0 ), NODES - 1.001 );
		const r = Math.min( Math.max( NODES - 1 - y / STEP, 0 ), NODES - 1.001 );
		const i = Math.floor( c ), j = Math.floor( r );
		const u = c - i, v = r - j, k = j * NODES + i;
		return ( h[ k ] * ( 1 - u ) + h[ k + 1 ] * u ) * ( 1 - v ) + ( h[ k + NODES ] * ( 1 - u ) + h[ k + NODES + 1 ] * u ) * v;

	};

}
