// The frame our own Vancouver's tiles are cut in (scripts/vancouver/frame.py is the same): metres
// east and north of a fixed point by the length of a degree there on the WGS84 ellipsoid, in squares
// of TILE m. Every site uses the same tiles: the map is only slid to its own site point.

export const LAT0 = 49.26;
export const LON0 = - 123.1;
export const TILE = 500;
const p = LAT0 * Math.PI / 180;
export const MY = 111132.954 - 559.822 * Math.cos( 2 * p ) + 1.175 * Math.cos( 4 * p );
export const MX = 111412.84 * Math.cos( p ) - 93.5 * Math.cos( 3 * p ) + 0.118 * Math.cos( 5 * p );
// What the tiles cover ( south, west, north, east ), and how far inside it (degrees) a site has to be
// to open on our map rather than Google's.
export const BOUNDS = [ 49.195, - 123.28, 49.345, - 122.89 ];
const INSIDE = 0.003;

export const frameOf = ( lat, lon ) => ( { x: ( lon - LON0 ) * MX, y: ( lat - LAT0 ) * MY } );
export const latLonOf = ( x, y ) => ( { lat: LAT0 + y / MY, lon: LON0 + x / MX } );
export const tileOf = ( x, y ) => [ Math.floor( x / TILE ), Math.floor( y / TILE ) ];

// Whether our own map has this site ({ lat, lon }).
export function covers( site ) {

	if ( ! site || site.blank ) return false;
	const [ s, w, n, e ] = BOUNDS;
	return site.lat > s + INSIDE && site.lat < n - INSIDE && site.lon > w + INSIDE && site.lon < e - INSIDE;

}
