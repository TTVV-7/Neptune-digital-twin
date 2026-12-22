import { box, loft } from '../shape.mjs';

// One57: a slab of dark blue glass in strips, that comes down to 57th Street in cascades: each lower part ends
// in a curve of silver glass, like water going over an edge.
const glass = { style: 'glass_blue', wall: '#8b9eab', glass: 'smoke', floor: 3.9, bay: 3.6 }, silver = { style: 'glass_fins', wall: '#e3ebef', glass: 'silver', floor: 3.9, bay: 2.4 };
const upright = ( ring, y, look = glass ) => ( { ring, y, top: ring, ...look } );
// A block whose south side (- x) bends over backwards at the top, r m deep and high.
const cascade = ( x0, x1, z0, z1, top, r, high = r ) => [
	upright( box( x0, z0, x1, z1 ), [ 0, top - high ] ),
	...loft( Array.from( { length: 5 }, ( _, i ) => { const a = i / 4 * Math.PI / 2; return [ box( x0 + r * ( 1 - Math.cos( a ) ), z0, x1, z1 ), top - high + high * Math.sin( a ) ]; } ), silver ),
];

export default {
	id: 'one57', at: [ 40.765494, - 73.979139 ], heading: 28.8, pieces: [
		upright( box( 11, - 17.2, 43, 8.4 ), [ 0, 27.3 ] ), upright( box( 3.3, 8.4, 9.8, 38.9 ), [ 0, 27.3 ] ),
		...cascade( - 19, - 11.6, 0.1, 38.9, 36, 7 ), ...cascade( - 18.8, - 11.4, - 12.4, 0.1, 46, 7 ),
		...cascade( - 15.2, - 2, - 12.3, 14.2, 97, 9, 14 ), ...cascade( - 15.3, 3.5, 14.2, 38.9, 125, 12, 16 ), ...cascade( - 12, 3.5, 3, 30, 230, 12, 16 ),
		...cascade( - 8.3, 24, - 12.4, 17, 298, 12, 16 ),
		// The top of the tall part, toward the park: dark and square.
		upright( box( 3.6, - 12.3, 26.8, 8.5 ), [ 0, 285 ] ), upright( box( 3.8, - 12.1, 26.6, 8.3 ), [ 285, 306.5 ], { style: 'glass_dark', wall: '#4a545c', glass: 'smoke', floor: 3.9, bay: 1.8 } ),
	],
};
