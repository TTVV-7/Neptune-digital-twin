// What a well-known building's shape is made of (scripts/new-york/shapes/*.mjs), in metres round its own
// spot: x ahead along its heading (degrees from north), z to the right of that.
//   export default { id, at: [ lat, lon ], heading, pieces: [ ... ] }
// A piece is walls from one ring of corners up to another, flat on top:
//   { ring, y: [ from, to ], top, style, wall, glass, floor, bay }   with windows: `style` a picture of
//        make-walls.py's, `wall` its colour, `glass` one of walls-names.js's GLASSES, `floor` and `bay` metres to a floor and a bay
//   { ring, y, top, finish, wall }   with none: finish stone, metal, ribs (sheet metal in seams, copper) or glow (lit up at night)
// `top` is where the ring's corners are at the top (left out: straight up). As many corners as `ring`: two can be in one place.
// `hang: true`: off the ground with nothing under it (an awning, a crane's arm): its heights count from the ground at the shape's spot.
// `road: true`: a street runs over the top of it (Grand Central's terrace), and it's left whole under that.
// `own: true` keeps the mapped building and adds these to it. `over: [ [ x, z ], ... ]`: spots in other mapped buildings this one takes the place of.

export const box = ( x0, z0, x1, z1 ) => [ [ x0, z0 ], [ x1, z0 ], [ x1, z1 ], [ x0, z1 ] ];
// Round (or an ellipse, rx by rz), as n flat sides.
export const round = ( x, z, rx, rz = rx, n = 20 ) => Array.from( { length: n }, ( _, i ) => { const a = ( i + 0.5 ) / n * 2 * Math.PI; return [ x + Math.cos( a ) * rx, z + Math.sin( a ) * rz ]; } );
// A rectangle with its corners cut off, c m along each side.
export const cut = ( x0, z0, x1, z1, c ) => [ [ x0 + c, z0 ], [ x1 - c, z0 ], [ x1, z0 + c ], [ x1, z1 - c ], [ x1 - c, z1 ], [ x0 + c, z1 ], [ x0, z1 - c ], [ x0, z0 + c ] ];
export const middle = ring => ring.reduce( ( s, q ) => [ s[ 0 ] + q[ 0 ] / ring.length, s[ 1 ] + q[ 1 ] / ring.length ], [ 0, 0 ] );
// A ring drawn in toward its middle (k 0: a point), or moved.
export const shrink = ( ring, k, [ cx, cz ] = middle( ring ) ) => ring.map( ( [ x, z ] ) => [ cx + ( x - cx ) * k, cz + ( z - cz ) * k ] );
export const move = ( ring, dx, dz ) => ring.map( ( [ x, z ] ) => [ x + dx, z + dz ] );
// A stack: [ [ ring, to height ], ... ] from the ground (or `from`) up, all alike.
export const stack = ( steps, look, from = 0 ) => steps.map( ( [ ring, to, more ], i ) => ( { ring, y: [ i ? steps[ i - 1 ][ 1 ] : from, to ], ...look, ...more } ) );
// Walls that lean through a list of rings: [ [ ring, height ], ... ], each as many corners as the last.
export const loft = ( rings, look ) => rings.slice( 1 ).map( ( [ top, to ], i ) => ( { ring: rings[ i ][ 0 ], y: [ rings[ i ][ 1 ], to ], top, ...look } ) );
// A pointed roof on a ring; a dome (rise m high, or a half ball) on a ring.
export const spire = ( ring, from, to, look ) => ( { ring, y: [ from, to ], top: shrink( ring, 0.02 ), ...look } );
export const dome = ( ring, from, rise, look, n = 5 ) => loft( Array.from( { length: n + 1 }, ( _, i ) => { const a = i / n * Math.PI / 2; return [ shrink( ring, Math.max( 0.02, Math.cos( a ) ) ), from + Math.sin( a ) * rise ]; } ), look );
// Piers standing proud of a tower's four walls (x0, z0 to x1, z1), n to a side, each running up past the top to a point.
export const fins = ( x0, z0, x1, z1, n, from, to, look, { out = 0.45, wide = 0.9, tip = 1.4 } = {} ) => {

	const at = ( a, b ) => Array.from( { length: n }, ( _, i ) => a + ( b - a ) * ( n > 1 ? i / ( n - 1 ) : 0.5 ) ), w = wide / 2, inn = out + 0.2, rings = [];
	for ( const x of at( x0 + w, x1 - w ) ) rings.push( box( x - w, z0 - out, x + w, z0 + inn ), box( x - w, z1 - inn, x + w, z1 + out ) );
	for ( const z of at( z0 + w, z1 - w ) ) rings.push( box( x0 - out, z - w, x0 + inn, z + w ), box( x1 - inn, z - w, x1 + out, z + w ) );
	return rings.flatMap( ring => [ { ring, y: [ from, to ], ...look }, { ring, y: [ to, to + tip ], top: shrink( ring, 0.25 ), ...look } ] );

};
// A roof with a gable at each end, along x (or `z`): its two slopes, and the end walls a little proud of them.
export const gabled = ( x0, z0, x1, z1, from, to, roof, wall, along = 'x' ) => {

	const cx = ( x0 + x1 ) / 2, cz = ( z0 + z1 ) / 2, t = 0.8;
	const ends = along === 'x' ? [ [ x0 - 0.1, z0, x0 + t, z1 ], [ x1 - t, z0, x1 + 0.1, z1 ] ] : [ [ x0, z0 - 0.1, x1, z0 + t ], [ x0, z1 - t, x1, z1 + 0.1 ] ];
	const ridge = ( [ a, b, c, d ] ) => along === 'x' ? [ [ a, cz ], [ c, cz ], [ c, cz ], [ a, cz ] ] : [ [ cx, b ], [ cx, b ], [ cx, d ], [ cx, d ] ];
	return [ { ring: box( x0, z0, x1, z1 ), y: [ from, to ], top: ridge( [ x0, z0, x1, z1 ] ), ...roof }, ...ends.map( e => ( { ring: box( ...e ), y: [ from, to + 0.6 ], top: ridge( e ), ...wall } ) ) ];

};
