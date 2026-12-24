import { box, cut, fins, gabled, loft, round, shrink, spire } from '../shape.mjs';

// Riverside Church: a tall stone nave along Riverside Drive, and at its south end a bell tower as high as a skyscraper,
// buttressed at the corners and ringed with pinnacles.
const wall = { finish: 'stone', wall: '#b9ae9b' }, pale = { finish: 'stone', wall: '#c8bda9' }, lead = { finish: 'ribs', wall: '#8b9a98' }, glass = { finish: 'metal', wall: '#26303c' }, rooms = { style: 'gothic', wall: '#b9ae9b', glass: 'smoke', floor: 4.6, bay: 4 };
const X = - 6.4, Z = 0, S = 11.6;
const B = ( x0, z0, x1, z1, from, to, look = wall ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...look } );
// A pointed window: a tall pane and its point, `out` metres proud of a wall (facing along x if `n` is set to its sign, else along z).
const lancet = ( x, z, nx, nz, w, from, to ) => { const t = 0.35, ring = nx ? box( x - t, z - w, x + t, z + w ) : box( x - w, z - t, x + w, z + t ), tip = nx ? [ [ x - t, z ], [ x + t, z ], [ x + t, z ], [ x - t, z ] ] : [ [ x, z - t ], [ x, z - t ], [ x, z + t ], [ x, z + t ] ]; return [ { ring, y: [ from, to ], ...glass }, { ring, y: [ to, to + w * 1.7 ], top: tip, ...glass } ]; };
const sides = [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ];
// Windows on all four sides of the tower, `half` its half width there: at each of `along`.
const all = ( half, along, w, from, to ) => sides.flatMap( ( [ a, b ] ) => along.flatMap( v => lancet( X + a * ( half - 0.1 ) + ( a ? 0 : v ), Z + b * ( half - 0.1 ) + ( a ? v : 0 ), a, b, w, from, to ) ) );
const corners = d => [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ a, b ] ) => [ X + a * d, Z + b * d ] );
const pinnacle = ( x, z, w, from, to ) => [ B( x - w, z - w, x + w, z + w, from, from + ( to - from ) * 0.4, pale ), spire( box( x - w * 1.15, z - w * 1.15, x + w * 1.15, z + w * 1.15 ), from + ( to - from ) * 0.4, to, pale ) ];
const square = k => box( X - k, Z - k, X + k, Z + k );
export default {
	id: 'riverside-church', at: [ 40.811829, - 73.963177 ], heading: 29.5, pieces: [
		// The nave, its aisles, buttresses and tall windows, and its roof.
		B( 4, - 15.6, 69.6, 6.8, 0, 15 ), B( 6, - 12.6, 66, 4, 0, 31 ), ...gabled( 5, - 12.8, 66.4, 4.2, 31, 40.6, lead, wall ),
		loft( [ [ cut( 56, - 12.6, 70.4, 4, 5 ), 0 ], [ cut( 56, - 12.6, 70.4, 4, 5 ), 31 ] ], wall )[ 0 ], { ring: cut( 55, - 12.8, 70.6, 4.2, 5 ), y: [ 31, 40 ], top: cut( 56, - 5, 60, - 3.6, 0.4 ), ...lead },
		...Array.from( { length: 8 }, ( _, i ) => 9.6 + i * 6.7 ).flatMap( x => [ B( x - 0.8, - 15.7, x + 0.8, - 11.8, 0, 27 ), B( x - 0.8, 3.2, x + 0.8, 6.8, 0, 27 ), ...pinnacle( x, - 14.6, 0.6, 27, 34 ), ...pinnacle( x, 5.8, 0.6, 27, 34 ) ] ),
		...Array.from( { length: 7 }, ( _, i ) => 12.95 + i * 6.7 ).flatMap( x => [ ...lancet( x - 1.1, - 12.6, 0, - 1, 0.85, 17, 25.6 ), ...lancet( x + 1.1, - 12.6, 0, - 1, 0.85, 17, 25.6 ), ...lancet( x - 1.1, 4, 0, 1, 0.85, 17, 25.6 ), ...lancet( x + 1.1, 4, 0, 1, 0.85, 17, 25.6 ), ...lancet( x, - 15.5, 0, - 1, 1, 5, 9 ), ...lancet( x, 6.7, 0, 1, 1, 5, 9 ) ] ),
		// The chapel and the rooms behind.
		{ ring: box( - 23.2, 13, 13, 25.4 ), y: [ 0, 20 ], ...rooms }, ...gabled( - 23.2, 13, 13, 25.4, 20, 25.6, lead, wall ), { ring: box( - 1.6, 25, 4, 43 ), y: [ 0, 14 ], ...rooms },
		// The tower's foot, with the great door and the round window to the west.
		B( X - 13.4, - 13.4, X + 13.4, 13.4, 0, 46 ), ...corners( 12.2 ).flatMap( ( [ x, z ] ) => [ { ring: box( x - 2.6, z - 2.6, x + 2.6, z + 2.6 ), y: [ 0, 40 ], ...wall }, { ring: box( x - 2.6, z - 2.6, x + 2.6, z + 2.6 ), y: [ 40, 46 ], top: shrink( box( x - 2.6, z - 2.6, x + 2.6, z + 2.6 ), 0.7 ), ...wall } ] ),
		B( X - 6, - 15.4, X + 6, - 13, 0, 12, pale ), { ring: box( X - 6, - 15.4, X + 6, - 13 ), y: [ 12, 19 ], top: [ [ X, - 15.4 ], [ X, - 15.4 ], [ X, - 13 ], [ X, - 13 ] ], ...pale }, B( X - 2.6, - 15.8, X + 2.6, - 14, 0, 6, glass ), ...lancet( X, - 15.5, 0, - 1, 2.6, 5.9, 8 ),
		{ ring: box( X - 4.4, - 14, X + 4.4, - 13 ), y: [ 21, 32 ], ...pale }, ...loft( [ [ 1.5, 22.8 ], [ 3.5, 24.8 ], [ 3.5, 28.2 ], [ 1.5, 30.2 ] ].map( ( [ w, y ] ) => [ box( X - w, - 14.3, X + w, - 13.4 ), y ] ), glass ),
		...[ - 4.5, - 1.5, 1.5, 4.5 ].flatMap( v => lancet( X + v, - 13.4, 0, - 1, 0.9, 36, 39.6 ) ), { ring: square( 13.9 ), y: [ 46, 47.2 ], ...pale },
		// The shaft: two tall pairs of windows a side between buttresses that thin as they go up.
		{ ring: square( S ), y: [ 46, 86 ], ...wall }, ...corners( 10.6 ).flatMap( ( [ x, z ] ) => [ ...loft( [ [ box( x - 2.5, z - 2.5, x + 2.5, z + 2.5 ), 46 ], [ box( x - 2.1, z - 2.1, x + 2.1, z + 2.1 ), 84 ] ], wall ), ...pinnacle( x, z, 1.1, 84, 93 ) ] ),
		...sides.map( ( [ a, b ] ) => ( { ring: a ? box( ...[ X + a * 9, X + a * 12.4 ].sort( ( p, q ) => p - q ).flatMap( ( v, i ) => [ v, i ? 1 : - 1 ] ) ) : box( ...[ Z + b * 9, Z + b * 12.4 ].sort( ( p, q ) => p - q ).flatMap( ( v, i ) => [ X + ( i ? 1 : - 1 ), v ] ) ), y: [ 46, 86 ], ...wall } ) ),
		...all( S, [ - 4.2, 4.2 ], 1.5, 50, 56 ), ...all( S, [ - 5.4, - 3, 3, 5.4 ], 0.7, 61, 77 ), ...all( S, [ - 6, - 4, - 2, 2, 4, 6 ], 0.6, 80.4, 83 ), { ring: square( 12.1 ), y: [ 86, 87 ], ...pale },
		// The belfry, open to the bells' sound, and the crown.
		{ ring: square( 9.6 ), y: [ 87, 103 ], ...wall }, ...corners( 8.8 ).flatMap( ( [ x, z ] ) => [ B( x - 1.7, z - 1.7, x + 1.7, z + 1.7, 87, 104 ), ...pinnacle( x, z, 1, 104, 114.6 ) ] ), ...all( 9.6, [ - 4.6, - 1.5, 1.5, 4.6 ], 0.95, 89.4, 99 ),
		{ ring: cut( X - 9, Z - 9, X + 9, Z + 9, 3 ), y: [ 103, 108.6 ], ...wall }, ...all( 9, [ - 3.4, 0, 3.4 ], 0.8, 104, 106.4 ),
		...sides.flatMap( ( [ a, b ] ) => [ - 5, 0, 5 ].flatMap( v => pinnacle( X + a * 8.2 + ( a ? 0 : v ), Z + b * 8.2 + ( a ? v : 0 ), 0.75, 108.4, v ? 114.4 : 116.4 ) ) ),
		{ ring: round( X + 5, Z + 5, 1.4, 1.4, 8 ), y: [ 108, 114 ], ...pale }, spire( round( X + 5, Z + 5, 1.6, 1.6, 8 ), 114, 121, lead ),
	],
};
