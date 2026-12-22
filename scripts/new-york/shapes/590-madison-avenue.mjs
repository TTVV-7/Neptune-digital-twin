import { box } from '../shape.mjs';

// 590 Madison Avenue (the IBM Building): a five-sided prism of polished grey-green granite and flush bands of glass, its
// corner cut away over the door so the tower hangs out above it, and a greenhouse full of bamboo in the angle behind.
const bands = { style: 'ribbon', wall: '#5d6a63', glass: 'smoke', floor: 4, bay: 4.9 };
const ring = [ [ 15.5, - 17.6 ], [ 30.2, - 17.8 ], [ 30.2, 31 ], [ - 19.7, 31 ], [ - 19.6, 17 ] ];
const green = { finish: 'metal', wall: '#9db4b4' };
export default {
	id: '590-madison-avenue', at: [ 40.762126, - 73.973089 ], heading: 28.6, pieces: [
		{ ring: [ [ 15.5, - 17.6 ], [ 30.2, - 17.8 ], [ 30.2, 8 ], [ 13, 18 ], [ 6, 31 ], [ - 19.7, 31 ], [ - 19.6, 17 ] ], y: [ 0, 12 ], style: 'glass_dark', wall: '#5d6a63', glass: 'black', floor: 6, bay: 3.6 },
		{ ring, y: [ 12, 184 ], ...bands },
		{ ring: [ [ 15, - 17.6 ], [ - 19.6, 16.6 ], [ - 30.7, 16.8 ], [ - 30.6, - 19 ], [ - 19.4, - 19 ], [ - 19.4, - 26 ], [ 22.8, - 25.8 ], [ 23, - 17.7 ] ], y: [ 0, 18.5 ], style: 'glass_fins', wall: '#aeb9b4', glass: 'clear', floor: 6.2, bay: 3 },
		// (Its roof of glass in ridges.)
		...[ [ - 29, 11 ], [ - 21, 4 ], [ - 13, - 3.5 ], [ - 5, - 11.5 ] ].map( ( [ x, z ] ) => ( { ring: box( x, - 18.6, x + 7.6, z ), y: [ 18.6, 21.8 ], top: box( x + 6.8, - 18.6, x + 7.6, z ), ...green } ) ),
	],
};
