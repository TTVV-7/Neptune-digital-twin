import { box } from '../shape.mjs';

// Bobst Library: a twelve-storey cube of red sandstone on Washington Square, its windows sunk in tall slots between deep
// piers under a heavy plain top. x ahead: uptown, the square; z right: east.
const red = '#b0614a', stone = { finish: 'stone', wall: '#a65a45' }, glass = { style: 'piers_glass', wall: '#8f4a38', glass: 'black', floor: 3.9, bay: 1.9 };
const X = 31.5, Z = 28.6;
const at = ( ring, y0, y1, look ) => ( { ring, y: [ y0, y1 ], ...look } );
// Piers along the four sides: nine along x, eight along z.
const rows = ( half, n ) => Array.from( { length: n }, ( _, i ) => - half + 1.6 + i / ( n - 1 ) * 2 * ( half - 1.6 ) );

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'bobst-library', at: [ 40.72943, - 73.997217 ], heading: 32.4, pieces: [
		at( box( - X + 1.7, - Z + 1.7, X - 1.7, Z - 1.7 ), 0, 39, glass ),
		...rows( X, 9 ).flatMap( x => [ - 1, 1 ].map( s => at( box( x - 1.5, s * ( Z - 2.2 ), x + 1.5, s * Z ), 0, 38.6, stone ) ) ),
		...rows( Z, 8 ).slice( 1, - 1 ).flatMap( z => [ - 1, 1 ].map( s => at( box( s * ( X - 2.2 ), z - 1.5, s * X, z + 1.5 ), 0, 38.6, stone ) ) ),
		at( box( - X - 0.2, - Z - 0.2, X + 0.2, Z + 0.2 ), 5, 7.4, stone ),
		at( box( - X - 0.2, - Z - 0.2, X + 0.2, Z + 0.2 ), 38.6, 45.7, { ...stone, wall: red } ),
		at( box( - 14, - 14, 25, 20 ), 45.7, 48, { ...stone, wall: '#8d8a84' } ),
	].map( outward ),
};
