import { box, round, spire } from '../shape.mjs';

// The Tweed Courthouse: a white marble courthouse with a temple front of tall columns over a great flight of steps
// on Chambers Street, a lower wing toward City Hall and an eight-sided skylight on top.
const white = '#e3dccc', stone = { finish: 'stone', wall: '#e9e3d5' }, wall = { style: 'civic', wall: white, glass: 'smoke', floor: 6, bay: 4 }, roof = { finish: 'stone', wall: '#8b9093' };
const body = d => [ [ 23.2 + d, - 38.6 - d ], [ 23.3 + d, - 20.5 + d ], [ 18 + d, - 20.5 + d ], [ 18.6 + d, 19.7 - d ], [ 24.3 + d, 19.7 - d ], [ 24.5 + d, 38.4 + d ], [ - 22.9 - d, 39 + d ], [ - 23.3 - d, 20.7 - d ], [ - 18 - d, 20.6 - d ], [ - 18.4 - d, - 19.8 + d ], [ - 24.3 - d, - 19.8 + d ], [ - 24.6 - d, - 38 - d ] ];
export default {
	id: 'tweed-courthouse', at: [ 40.713399, - 74.005543 ], heading: 32.4, pieces: [
		{ ring: body( 0 ), y: [ 0, 18.6 ], ...wall },
		{ ring: body( 0.7 ), y: [ 18.6, 20.2 ], ...stone },
		...[ [ - 37, - 21 ], [ 21, 37.6 ] ].map( ( [ a, b ] ) => ( { ring: box( - 22.4, a, 22.4, b ), y: [ 20.2, 23 ], top: box( - 17, ( a + b ) / 2 - 0.5, 17, ( a + b ) / 2 + 0.5 ), ...roof } ) ),
		{ ring: box( - 32.8, - 8, - 16, 10 ), y: [ 0, 17.6 ], ...wall },
		{ ring: box( - 33.3, - 8.5, - 16, 10.5 ), y: [ 17.6, 19 ], ...stone },
		// The skylight.
		{ ring: round( 0, 0.2, 8.4, 8.4, 8 ), y: [ 20.2, 22.6 ], style: 'civic', wall: white, glass: 'smoke', floor: 2.4, bay: 3 },
		spire( round( 0, 0.2, 8.8, 8.8, 8 ), 22.6, 27, roof ),
		// The temple front and its steps.
		{ ring: box( 16, - 8.8, 23.3, 8 ), y: [ 0, 5.6 ], ...stone },
		...[ - 7.6, - 2.8, 2, 6.8 ].map( z => ( { ring: round( 22.3, z, 0.8, 0.8, 8 ), y: [ 5.6, 17.6 ], ...stone } ) ),
		{ ring: box( 14, - 9.2, 23.7, 8.4 ), y: [ 17.6, 20 ], ...stone },
		{ ring: box( 0, - 9.4, 24, 8.6 ), y: [ 20, 24.8 ], top: [ [ 0, - 0.5 ], [ 24, - 0.5 ], [ 24, - 0.3 ], [ 0, - 0.3 ] ], ...stone },
		{ ring: box( 22, - 8.4, 30.5, 7.6 ), y: [ 0, 5.5 ], top: box( 22, - 8.4, 23.2, 7.6 ), ...stone, wall: '#cdc6b7' },
	],
};
