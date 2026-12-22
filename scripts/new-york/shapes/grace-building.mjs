import { box, loft } from '../shape.mjs';

// W. R. Grace Building: a slab of white travertine and wide black windows whose two long faces, to 42nd
// and 43rd Streets, sweep outward in a curve as they come down to the pavement.
const F = 3.9, wall = { style: 'eggcrate', wall: '#efeadf', glass: 'black', floor: F, bay: 8.1 }, white = { finish: 'stone', wall: '#ece6da' };
const half = 32.3, deep = f => 18.4 + 10.2 * Math.max( 0, 1 - f / 19 ) ** 2.1;	// (half its depth at a floor)
const floors = [ 0, 2, 4, 6, 9, 13, 19, 48 ];
export default {
	id: 'grace-building', at: [ 40.75469, - 73.982676 ], heading: 28.9, pieces: [
		...loft( floors.map( f => [ box( - deep( f ), - half, deep( f ), half ), f * F ] ), wall ),
		// The white edge down each side of the curve.
		...[ - 1, 1 ].flatMap( a => [ - 1, 1 ].flatMap( b => loft( floors.map( f => [ box( a * ( deep( f ) - 1.2 ), b * ( half - 1 ), a * ( deep( f ) + 0.35 ), b * ( half + 0.35 ) ), f * F ] ), white ) ) ),
		{ ring: box( - 18.8, - half - 0.4, 18.8, half + 0.4 ), y: [ 48 * F, 195.6 ], ...white },
		{ ring: box( - 9, - 20, 8, 14 ), y: [ 195.6, 199 ], finish: 'metal', wall: '#9a9c9a' },
	],
};
