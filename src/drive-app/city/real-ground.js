// The ground as a country's own lidar has it, where the world's open elevation tiles are badly out: the Fraser's
// delta (Richmond and Sea Island), a city about a metre above the sea behind its dikes, which the tiles have 3 to 5 m
// too high. Files made ahead of time (scripts/vancouver/delta-ground.py), one to a map tile (zoom 14), asked for by
// place.js as it reads the elevation, in the page, its workers and node: plain sums only.
import { readSite } from './records.js';

const SIDE = 256;
const PLACES = {
	vancouver: {
		path: '/cities/ground-heights/vancouver/', south: 49.085, west: - 123.235, north: 49.215, east: - 122.925,
		// (The map tiles it covers; the river's mouth past the first of them is open water.)
		x: [ 2584, 2597 ], y: [ 5611, 5620 ],
		credit: ' · Richmond\'s ground: from Natural Resources Canada\'s HRDEM lidar, Open Government Licence – Canada',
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
	const last = 2 ** 14 * SIDE;
	const add = list => Promise.all( list.map( async ( [ , x, y ] ) => {

		if ( x < place.x[ 0 ] || x > place.x[ 1 ] || y < place.y[ 0 ] || y > place.y[ 1 ] || files.has( `${ x },${ y }` ) ) return;
		try {

			const bytes = await read( `${ place.path }${ x }-${ y }.bin` );
			if ( bytes ) files.set( `${ x },${ y }`, await unpackGround( bytes ) );

		} catch { /* the tiles' own there */ }

	} ) );
	const pixel = ( px, py ) => files.get( `${ Math.floor( px / SIDE ) },${ Math.floor( py / SIDE ) }` )?.[ ( py & 255 ) * SIDE + ( px & 255 ) ];
	function at( lat, lon, h ) {

		if ( ! files.size || ! covers( place, lat, lon ) ) return h;
		const fx = ( lon + 180 ) / 360 * last - 0.5, fy = ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * last - 0.5;
		const x = Math.floor( fx ), y = Math.floor( fy ), ax = fx - x, ay = fy - y;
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
