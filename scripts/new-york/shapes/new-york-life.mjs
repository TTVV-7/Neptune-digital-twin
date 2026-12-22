import { box, cut, round, shrink } from '../shape.mjs';

// The New York Life Building: a whole block of pale limestone stepping up, by the map's own setbacks, to a square tower
// with a steep gilded roof cut off at its corners, a lantern on that and a stone pinnacle at each corner.
// x ahead: uptown; z right: Park Avenue South (Madison Avenue is on the left).
const F = 3.7;
const walls = { style: 'civic', wall: '#fdf1dc', glass: 'smoke', floor: F, bay: 3.3 }, stone = { finish: 'stone', wall: '#d9cfbb' }, gold = { finish: 'ribs', wall: '#d3a544' }, gilt = { finish: 'stone', wall: '#d9ab48' };
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
const roof = cut( - 12.6, - 12.3, 11.4, 11, 3.6 ), X = - 0.6, Z = - 0.7;
// Something at each end of both roof slopes' middles: [ out along x, along z ].
const ways = [ [ 1, 0 ], [ 0, 1 ], [ - 1, 0 ], [ 0, - 1 ] ];
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'new-york-life', at: [ 40.742745, - 73.985584 ], heading: 29.1, pieces: [
		at( box( - 29.7, - 62.7, 29.9, 62.8 ), 0, 6 * F, { ...walls, style: 'gothic', bay: 4.4 } ),
		at( [ [ - 24.2, - 57.9 ], [ 22.7, - 57.9 ], [ 22.7, - 35.6 ], [ 17, - 35.6 ], [ 17, - 24.6 ], [ 22.7, - 24.6 ], [ 22.7, 23.4 ], [ 17, 23.4 ], [ 17, 34.8 ], [ 22.7, 34.8 ], [ 22.7, 55.5 ], [ - 24.2, 55.5 ], [ - 24.2, 34.8 ], [ - 18.4, 34.8 ], [ - 18.4, 23.4 ], [ - 24.2, 23.4 ], [ - 24.2, - 24.6 ], [ - 18.4, - 24.6 ], [ - 18.4, - 35.6 ], [ - 24.2, - 35.6 ] ], 6 * F, 16 * F, walls ),
		at( [ [ - 11.6, - 35.6 ], [ 9.8, - 35.6 ], [ 9.8, - 17 ], [ 17, - 17 ], [ 17, 15.7 ], [ 9.8, 15.7 ], [ 9.8, 34.8 ], [ - 11.6, 34.8 ], [ - 11.6, 15.7 ], [ - 18.2, 15.7 ], [ - 18.2, - 17 ], [ - 11.6, - 17 ] ], 16 * F, 31 * F, walls ),
		at( box( - 18.2, - 17, 17, 15.7 ), 31 * F, 38 * F, walls ),
		at( box( - 17.4, - 16.2, 16.2, 14.9 ), 38 * F, 40 * F, { ...walls, style: 'gothic', bay: 4 } ),
		at( box( - 17.9, - 16.7, 16.7, 15.4 ), 40 * F - 0.4, 40 * F + 1.2, stone ),
		// The corner pinnacles.
		...[ [ - 15.2, - 14 ], [ - 15.2, 12.7 ], [ 14, 12.7 ], [ 14, - 14 ] ].flatMap( ( [ x, z ] ) => [ at( round( x, z, 1.9, 1.9, 8 ), 40 * F + 1.2, 153.5, stone ), at( round( x, z, 1.9, 1.9, 8 ), 153.5, 158.5, gilt, round( x, z, 0.1, 0.1, 8 ) ) ] ),
		// The roof, with its dormers in two rows.
		at( roof, 40 * F + 1.2, 177, gold, shrink( roof, 0.24, [ X, Z ] ) ),
		...ways.flatMap( ( [ i, k ] ) => [ - 4.2, 0, 4.2 ].map( s => at( box( X + i * 9.3 - Math.abs( k ) * 1 + k * s - Math.abs( i ) * 1.6, Z + k * 9.3 - Math.abs( i ) * 1 + i * s - Math.abs( k ) * 1.6, X + i * 9.3 + Math.abs( k ) * 1 + k * s + Math.abs( i ) * 1.6, Z + k * 9.3 + Math.abs( i ) * 1 + i * s + Math.abs( k ) * 1.6 ), 150, 154.4, gilt ) ) ),
		...ways.map( ( [ i, k ] ) => at( box( X + i * 6.6 - Math.abs( k ) * 0.9 - Math.abs( i ) * 1.5, Z + k * 6.6 - Math.abs( i ) * 0.9 - Math.abs( k ) * 1.5, X + i * 6.6 + Math.abs( k ) * 0.9 + Math.abs( i ) * 1.5, Z + k * 6.6 + Math.abs( i ) * 0.9 + Math.abs( k ) * 1.5 ), 158, 164, gilt ) ),
		at( round( X, Z, 3.3, 3.3, 8 ), 177, 178.2, gilt ),
		at( round( X, Z, 2, 2, 8 ), 178.2, 182, { finish: 'glow', wall: '#f3dfa8' } ),
		at( round( X, Z, 2.7, 2.7, 8 ), 182, 182.8, gilt ),
		at( round( X, Z, 2.3, 2.3, 8 ), 182.8, 188, gilt, round( X, Z, 0.1, 0.1, 8 ) ),
	].map( outward ),
};
