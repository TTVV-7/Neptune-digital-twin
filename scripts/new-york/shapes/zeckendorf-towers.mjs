import { box } from '../shape.mjs';

// Zeckendorf Towers on Union Square: a block of shops and offices in reddish brown brick and on its four corners four
// towers alike, stepping back, each with a pyramid that's lit at night. x ahead: uptown; z right: Irving Place.
const F = 3.1, Z = 3.4;	// (z: the middle between the towers.)
const brick = { style: 'prewar', wall: '#c08b69', glass: 'smoke', floor: F, bay: 4.6 }, stone = { finish: 'stone', wall: '#cdb798' };
const pyramid = ( [ x0, z0, x1, z1 ], y0, y1 ) => ( { ring: box( x0, z0, x1, z1 ), y: [ y0, y1 ], top: box( ( x0 + x1 ) / 2 - 0.15, ( z0 + z1 ) / 2 - 0.15, ( x0 + x1 ) / 2 + 0.15, ( z0 + z1 ) / 2 + 0.15 ), finish: 'glow', wall: '#f4e2b0' } );
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'zeckendorf-towers', at: [ 40.734598, - 73.989146 ], heading: 29, pieces: [
		{ ring: [ [ 31.7, 49.3 ], [ - 31.9, 49.3 ], [ - 31.9, - 42.4 ], [ 24.1, - 80.3 ], [ 31.7, - 80.3 ] ], y: [ 0, 9 * F ], ...brick, style: 'loft', wall: '#c99c7e', bay: 5.2, floor: 4 },
		{ ring: [ [ 31.9, 49.6 ], [ - 32.1, 49.6 ], [ - 32.1, - 42.6 ], [ 24, - 80.6 ], [ 31.9, - 80.6 ] ], y: [ 9 * F, 9 * F + 0.9 ], ...stone },
		// The court between the towers and the low building on the slant of Broadway.
		{ ring: [ [ - 1.4, - 49.6 ], [ 15.2, - 60.8 ], [ 21, - 52.2 ], [ 4.5, - 40.9 ] ], y: [ 28.8, 32 ], ...stone },
		pyramid( [ 3.2, - 56, 11.2, - 47.6 ], 32, 36 ),
		...[ - 1, 1 ].flatMap( i => [ - 1, 1 ].flatMap( j => {

			const at = ( x0, z0, x1, z1, y0, y1, look = brick ) => ( { ring: box( i * x0, Z + j * z0, i * x1, Z + j * z1 ), y: [ y0, y1 ], ...look } );
			return [
				at( 19.6, 8.2, 31.7, 45.9, 28.8, 14 * F ), at( 12.2, 15.5, 19.8, 45.9, 28.8, 14 * F ),
				at( 19.6, 11.9, 31.7, 45.9, 14 * F, 20 * F ), at( 12.2, 15.5, 19.8, 45.9, 14 * F, 20 * F ),
				{ ring: [ [ 12.2, 22.8 ], [ 31.7, 22.8 ], [ 31.7, 42.2 ], [ 28.1, 42.2 ], [ 28.1, 45.9 ], [ 12.2, 45.9 ] ].map( ( [ x, z ] ) => [ i * x, Z + j * z ] ), y: [ 20 * F, 28 * F ], ...brick },
				at( 12.2, 26.3, 28.1, 42.2, 28 * F, 31 * F ),
				at( 11.9, 26, 28.4, 42.5, 31 * F, 31 * F + 0.9, stone ),
				pyramid( [ i * 12.8, Z + j * 26.9, i * 27.5, Z + j * 41.6 ], 31 * F + 0.9, 106 ),
			];

		} ) ),
	].map( outward ),
};
