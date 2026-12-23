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
