import { box, dome, round, spire } from '../shape.mjs';

// New York City Hall: a low white palace with two wings, a porch of slim columns over wide steps, and a small round
// cupola with a figure on top.
const white = '#f4f1ea', stone = { finish: 'stone', wall: '#f0eadd' }, wall = { style: 'civic', wall: white, glass: 'smoke', floor: 6.3, bay: 3.4 };
const body = d => [ [ 13.3 + d, - 31.3 - d ], [ 13.4 + d, 35.3 + d ], [ - 20.2 - d, 35.3 + d ], [ - 20.2 - d, 22.5 - d ], [ - 13 - d, 22.5 - d ], [ - 13 - d, - 18.6 + d ], [ - 20 - d, - 18.6 + d ], [ - 20 - d, - 31.3 - d ] ];
const c = [ - 3.6, 2 ], ring = ( r, n = 12 ) => round( ...c, r, r, n );
export default {
	id: 'city-hall', at: [ 40.71277, - 74.006006 ], heading: 33.5, pieces: [
		{ ring: body( 0 ), y: [ 0, 13.2 ], ...wall },
		{ ring: body( 0.5 ), y: [ 13.2, 14 ], ...stone },
		{ ring: body( 0 ), y: [ 14, 15.1 ], ...stone },
		{ ring: box( - 12.2, - 7.5, 12.6, 11.5 ), y: [ 14, 18.4 ], ...wall, floor: 4.4 },
		{ ring: box( - 12.6, - 7.9, 13, 11.9 ), y: [ 18.4, 19.2 ], ...stone },
		// The steps and the porch.
		{ ring: box( - 23, - 9.5, - 12.5, 13.5 ), y: [ 0, 1.6 ], top: box( - 17.4, - 8, - 12.5, 12 ), ...stone, wall: '#cfc8ba' },
		...[ - 6.8, - 3.3, 0.2, 3.8, 7.3, 10.8 ].map( z => ( { ring: round( - 16.1, z, 0.45, 0.45, 6 ), y: [ 1.5, 6.6 ], ...stone } ) ),
		{ ring: box( - 16.9, - 7.8, - 12.5, 11.8 ), y: [ 6.6, 8.4 ], ...stone },
		// The cupola.
		{ ring: box( c[ 0 ] - 3.9, c[ 1 ] - 3.9, c[ 0 ] + 3.9, c[ 1 ] + 3.9 ), y: [ 19.2, 22.4 ], ...stone },
		{ ring: ring( 3.1 ), y: [ 22.4, 28 ], style: 'piers_glass', wall: white, glass: 'smoke', floor: 5.6, bay: 1.6 },
		{ ring: ring( 3.6 ), y: [ 28, 28.7 ], ...stone },
		...dome( ring( 3 ), 28.7, 2.7, { finish: 'ribs', wall: '#9db4a8' }, 3 ),
		{ ring: ring( 0.8, 6 ), y: [ 31, 32.6 ], ...stone },
		spire( ring( 0.65, 6 ), 32.6, 36.6, stone ),
	],
};
