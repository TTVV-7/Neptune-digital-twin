// The ground as a country's own lidar has it, where the world's open elevation tiles are badly out: Metro Vancouver, from
// the Fraser's delta (Richmond and Sea Island, a city about a metre above the sea behind its dikes) to its harbour's
// wharves and the North Shore's mountains; the tiles have its low ground 3 to 6 m too high, and its towers and sheds as
// hills. Files made ahead of time (scripts/vancouver/delta-ground.py and metro-ground.py), one to a map tile (zoom 14),
// asked for by place.js as it reads the elevation, in the page, its workers and node: plain sums only.
import { readSite } from './records.js';

// Heights along a file's side: the delta's have twice the others'. NONE is where the lidar has nothing.
const SIDES = { 65536: 256, 16384: 128 }, NONE = - 32000;
const PLACES = {
	vancouver: {
		path: '/cities/ground-heights/vancouver/', south: 49.085, west: - 123.3, north: 49.4, east: - 122.7,
		// (The map tiles it covers, each row's first and last: past them is open water, or a mountain nobody's flown over.)
		y: 5598, rows: [ [ 2580, 2596 ], [ 2582, 2605 ], [ 2580, 2606 ], [ 2580, 2607 ], [ 2581, 2607 ], [ 2581, 2607 ], [ 2586, 2607 ], [ 2586, 2607 ], [ 2583, 2607 ], [ 2581, 2607 ], [ 2581, 2607 ], [ 2581, 2607 ], [ 2582, 2607 ], [ 2583, 2607 ], [ 2583, 2607 ], [ 2584, 2607 ], [ 2584, 2607 ], [ 2584, 2607 ], [ 2584, 2607 ], [ 2584, 2607 ], [ 2585, 2607 ], [ 2585, 2607 ], [ 2585, 2607 ] ],
		credit: ' · Metro Vancouver\'s ground: from Natural Resources Canada\'s HRDEM lidar, Open Government Licence – Canada',
	},
};
// How far (m) inside the box's edge it eases into the tiles' heights.
const EASE = 400;

const covers = ( place, lat, lon ) => lat > place.south && lat < place.north && lon > place.west && lon < place.east;
export const groundCredit = ( region, lat, lon ) => PLACES[ region ] && covers( PLACES[ region ], lat, lon ) ? PLACES[ region ].credit : '';

export async function unpackGround( bytes ) {

	const raw = await new Response( new Blob( [ bytes ] ).stream().pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer();
	const heights = new Int16Array( raw );
	for ( let i = 1; i < heights.length; i ++ ) heights[ i ] += heights[ i - 1 ];
	return heights;

}

// Two sums: `add( tiles )` fetches the files for some map tiles ( [ [ zoom, x, y ], ... ] ), and `at( lat, lon, h )` is the
// real height there in place of the tiles' `h` (or `h`, where it isn't known).
export function realGround( region, read = readSite ) {

	const place = PLACES[ region ], files = new Map();
	if ( ! place ) return { add: async () => {}, at: ( lat, lon, h ) => h };
	const last = 2 ** 14;
	const add = list => Promise.all( list.map( async ( [ , x, y ] ) => {

		const row = place.rows[ y - place.y ];
		if ( ! row || x < row[ 0 ] || x > row[ 1 ] || files.has( `${ x },${ y }` ) ) return;
		try {

			const bytes = await read( `${ place.path }${ x }-${ y }.bin` );
			if ( bytes ) files.set( `${ x },${ y }`, await unpackGround( bytes ) );

		} catch { /* the tiles' own there */ }

	} ) );
	function at( lat, lon, h ) {

		if ( ! files.size || ! covers( place, lat, lon ) ) return h;
		const fx = ( lon + 180 ) / 360 * last, fy = ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * last;
		const side = SIDES[ files.get( `${ Math.floor( fx ) },${ Math.floor( fy ) }` )?.length ];
		if ( ! side ) return h;
		// (Beside a file of the other sort, the nearest of its heights.)
		const pixel = ( px, py ) => {

			const tx = Math.floor( px / side ), ty = Math.floor( py / side ), file = files.get( `${ tx },${ ty }` ), own = SIDES[ file?.length ];
			if ( ! own ) return undefined;
			const v = file[ Math.floor( ( py - ty * side + 0.5 ) * own / side ) * own + Math.floor( ( px - tx * side + 0.5 ) * own / side ) ];
			return v === NONE ? undefined : v;

		};
		const gx = fx * side - 0.5, gy = fy * side - 0.5, x = Math.floor( gx ), y = Math.floor( gy ), ax = gx - x, ay = gy - y;
		const a = pixel( x, y ), b = pixel( x + 1, y ), c = pixel( x, y + 1 ), d = pixel( x + 1, y + 1 ), any = a ?? b ?? c ?? d;
		if ( any === undefined ) return h;
		const real = ( ( ( a ?? any ) * ( 1 - ax ) + ( b ?? any ) * ax ) * ( 1 - ay ) + ( ( c ?? any ) * ( 1 - ax ) + ( d ?? any ) * ax ) * ay ) / 10;
		const wide = 111195 * Math.cos( lat * Math.PI / 180 ), edge = Math.min( ( lat - place.south ) * 111195, ( place.north - lat ) * 111195, ( lon - place.west ) * wide, ( place.east - lon ) * wide );
		const t = Math.min( 1, edge / EASE );
		return h + ( real - h ) * t * t * ( 3 - 2 * t );

	}

	return { add, at };

}

// Hills that aren't there: single spots where the tiles stand tens of metres over streets that are level (checked
// against the city's own surveyed heights). `line` [ lat, lon, lat, lon ] along the middle of one, `reach` (m) each
// side of it, `high` the ground's true height (m); past `reach` the ground may stand a little higher with each metre.
const LUMPS = [
	// The tunnel's mouth by the Battery, New York: a ridge 38 m high along Trinity Place's west side.
	{ line: [ 40.70505, - 74.01525, 40.70715, - 74.01485 ], reach: 32, high: 3.4 },
];
export function lumpsNear( lat, lon ) {

	const near = LUMPS.filter( l => Math.abs( l.line[ 0 ] - lat ) < 0.1 && Math.abs( l.line[ 1 ] - lon ) < 0.13 );
	if ( ! near.length ) return null;
	return ( la, lo, h ) => {

		for ( const { line: [ a, b, c, d ], reach, high } of near ) {

			const wide = 111195 * Math.cos( a * Math.PI / 180 ), x = ( lo - b ) * wide, y = ( la - a ) * 111195, dx = ( d - b ) * wide, dy = ( c - a ) * 111195;
			const t = Math.max( 0, Math.min( 1, ( x * dx + y * dy ) / ( dx * dx + dy * dy ) ) );
			h = Math.min( h, high + Math.max( 0, Math.hypot( x - t * dx, y - t * dy ) - reach ) * 0.15 );

		}
		return h;

	};

}
