import { box } from '../shape.mjs';

// 330 West 42nd Street, the old McGraw-Hill Building: bands of blue-green terracotta and long rows of
// windows, a flat front to 42nd Street that steps back again and again, and a top of heavy ribs.
const bands = { style: 'ribbon', wall: '#6fa89b', glass: 'smoke', floor: 3.75, bay: 5 }, tile = { finish: 'stone', wall: '#5d998c' };
const step = ( x0, x1, to, i = 0 ) => ( { ring: box( x0, - 20.5 + i * 0.35, x1, 19.2 - i * 0.35 ), y: [ 0, to ], ...bands } );
export default {
	id: 'mcgraw-hill-building', at: [ 40.757508, - 73.991592 ], heading: 29.1, pieces: [
		{ ring: box( - 28.6, - 20.6, - 14, 26.4 ), y: [ 0, 20 ], ...bands },
		{ ring: box( - 22, 10, - 1.7, 26.2 ), y: [ 0, 40 ], ...bands },
		step( - 22, 31.5, 40 ), step( - 15.2, 25, 60, 1 ), step( - 8.5, 18.2, 120, 2 ), step( - 5.2, 15, 131, 5 ), step( - 1.9, 11.5, 138, 7 ),
		// Caps on the steps, a darker line of tile.
		...[ [ - 22, 31.5, 40, 0 ], [ - 15.2, 25, 60, 1 ], [ - 8.5, 18.2, 120, 2 ] ].map( ( [ a, b, y, i ] ) => ( { ring: box( a - 0.35, - 20.8 + i * 0.35, b + 0.35, 19.5 - i * 0.35 ), y: [ y - 0.2, y + 1.1 ], ...tile } ) ),
		// The ribbed top, with a fin up its middle on each side.
		{ ring: box( - 1.2, - 17.2, 10.8, 15.9 ), y: [ 138, 149 ], ...tile, wall: '#3f6d65' },
		...[ 138.4, 141, 143.6, 146.2, 148.6 ].map( y => ( { ring: box( - 2.2, - 18.2, 11.8, 16.9 ), y: [ y, y + 1.4 ], ...tile, wall: '#8db5a6' } ) ),
		{ ring: box( 2.8, - 20.7, 6.8, 19.2 ), y: [ 120, 151 ], ...tile },
		// The striped metal over the doors: blue, gold, green.
		...[ '#2f6d8c', '#c9a24a', '#3d8a77' ].map( ( wall, i ) => ( { ring: box( - 29.1 - i * 0.1, - 20.9, - 20, 26.7 ), y: [ 4.6 + i * 0.7, 5.3 + i * 0.7 ], finish: 'metal', wall } ) ),
	],
};
