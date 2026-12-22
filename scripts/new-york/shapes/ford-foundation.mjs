import { box } from '../shape.mjs';

// The Ford Foundation: offices in rust-brown steel and glass on two sides of a garden twelve floors high behind clear
// glass, square piers of brown granite standing out at the corners, and the top two floors closing the square over it.
const steel = { style: 'mies', wall: '#6b4431', glass: 'smoke', floor: 3.8, bay: 3.4 }, granite = { finish: 'stone', wall: '#89716a' };
const high = 47.4, over = 38;
export default {
	id: 'ford-foundation', at: [ 40.749848, - 73.971184 ], heading: 28.9, pieces: [
		{ ring: box( - 24.6, - 26.2, 25.6, - 8 ), y: [ 0, over ], ...steel },
		{ ring: box( 7, - 8, 25.6, 26 ), y: [ 0, over ], ...steel },
		{ ring: box( - 23.4, - 8, 7, 24.8 ), y: [ 0, over ], style: 'glass_fins', wall: '#6b4431', glass: 'clear', floor: 7.6, bay: 3.1 },
		{ ring: box( - 25.2, - 26.4, 25.8, 26.6 ), y: [ over, high - 0.8 ], ...steel, floor: 4.3 },
		{ ring: box( - 26, - 26.9, 26.2, 27.2 ), y: [ high - 0.8, high ], ...granite },
		// The piers.
		...[ - 26.9, - 9, 8.6, 24.6 ].map( z => ( { ring: box( - 26, z, - 22.4, z + 2.4 ), y: [ 0, over ], ...granite } ) ),
		...[ - 9.4, 5.6, 23.4 ].map( x => ( { ring: box( x, 23.6, x + 2.4, 27.2 ), y: [ 0, over ], ...granite } ) ),
		...[ - 25.6, - 9.4, 6.4, 23.4 ].map( x => ( { ring: box( x, - 26.9, x + 2.4, - 25 ), y: [ 0, over ], ...granite } ) ),
		...[ - 26.9, - 9, 8.6 ].map( z => ( { ring: box( 24.6, z, 26.2, z + 2.4 ), y: [ 0, over ], ...granite } ) ),
	],
};
