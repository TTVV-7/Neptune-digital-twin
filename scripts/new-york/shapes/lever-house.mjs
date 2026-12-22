import { box } from '../shape.mjs';

// Lever House (390 Park Avenue): a thin slab of green glass end-on to the avenue, floating over a flat one-floor block
// that itself floats on columns over an open ground floor, with an open court in the middle.
const green = { style: 'glass_fins', wall: '#b7c8be', glass: 'green', floor: 3.55, bay: 3.4 }, steel = { finish: 'metal', wall: '#c3c9c6' };
const S = - 32.8, N = 27.8, back = - 33.8, park = 24.5, low = 5.2, deck = 10.4;
const column = ( x, z ) => ( { ring: box( x - 0.45, z - 0.45, x + 0.45, z + 0.45 ), y: [ 0, low ], ...steel } );
const bar = ( x0, z0, x1, z1 ) => ( { ring: box( x0, z0, x1, z1 ), y: [ low, deck ], ...green, floor: 5.2, wall: '#c3cfc8' } );
export default {
	id: 'lever-house', at: [ 40.759592, - 73.972849 ], heading: 28.9, pieces: [
		// The glass hall and the back of the ground floor; the columns.
		{ ring: box( - 1, - 21.6, 14.6, 6 ), y: [ 0, low ], style: 'glass_fins', wall: '#cfd5d2', glass: 'clear', floor: low, bay: 3.4 },
		{ ring: box( - 4.4, - 33.4, 27.4, - 21.6 ), y: [ 0, low ], ...green, floor: low },
		{ ring: box( S + 0.6, - 21.4, - 24, - 12 ), y: [ 0, low ], ...green, floor: low },
		...[ - 32, - 23.7, - 15.4, - 7.1, 1.2, 9.5, 17.8, 27 ].map( x => column( x, park - 0.8 ) ),
		...[ - 4.8, 7.2, 14.9 ].flatMap( z => [ column( - 32, z ), column( 27, z ) ] ),
		column( - 28.4, 2.2 ), column( - 17.2, 19.5 ), column( - 17.2, - 15.9 ), column( - 3, 2.2 ), column( - 4, 14.9 ),
		// The flat block, round its court.
		bar( S, 14.5, - 1.6, park ),
		bar( S, - 21.8, - 1.6, - 10 ),
		bar( S, - 10, - 24, 14.5 ),
		bar( - 4.4, - 10, - 1.6, 14.5 ),
		bar( - 1.6, - 21.8, N, park ),
		bar( - 4.4, back, N, - 21.8 ),
		// The slab, a floor up from the block's roof, and its closed top.
		{ ring: box( - 0.4, - 20.6, 14.2, 23 ), y: [ deck, 14 ], style: 'glass_dark', wall: '#59655f', glass: 'black', floor: 3.6, bay: 3.4 },
		{ ring: box( - 1.5, - 22, 15.2, 24.2 ), y: [ 14, 81 ], ...green },
		{ ring: box( - 1.5, - 22, 15.2, 24.2 ), y: [ 81, 93.6 ], finish: 'ribs', wall: '#7f968a' },
		{ ring: box( 1.8, - 26.6, 11.3, - 22 ), y: [ 0, 93.6 ], finish: 'stone', wall: '#a3aca3' },
	],
};
