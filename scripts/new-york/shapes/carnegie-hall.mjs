import { box } from '../shape.mjs';

// Carnegie Hall: the walls behind its two street fronts, and the two blocks of studios that were built up over it. (The fronts themselves,
// on 57th Street and Seventh Avenue, and the towers' heads are a model: scripts/blender/new_york_squares.py.)
const brown = '#a68d78', wall = { style: 'granite', wall: brown, glass: 'smoke' }, trim = { finish: 'stone', wall: '#8f7b69' };
const foot = [ [ - 35.3, - 19 ], [ 25.3, - 19 ], [ 25.3, 25.3 ], [ - 3.1, 25.3 ], [ - 3.1, 20 ], [ - 25.9, 20 ], [ - 25.9, 25.6 ], [ - 35, 25.6 ] ];

export default {
	id: 'carnegie-hall', at: [ 40.765041, - 73.979914 ], heading: 29.2, pieces: [
		{ ring: foot, y: [ 0, 25.2 ], top: foot, ...wall, floor: 6.3, bay: 4.4 },
		{ ring: box( - 34.6, - 18.8, 25.2, 11 ), y: [ 25.2, 33.2 ], ...trim },
		// The studios: on 56th Street, and beside the hall on 57th.
		{ ring: box( - 34.9, - 6, - 21, 25.3 ), y: [ 0, 46 ], ...wall, top: box( - 34.9, - 6, - 21, 25.3 ), floor: 3.9, bay: 3.4 },
		{ ring: box( - 1, 11, 26.45, 25.2 ), y: [ 25.2, 53 ], ...wall, top: box( - 1, 11, 26.45, 25.2 ), floor: 3.9, bay: 3.5 }, { ring: box( - 1, 11, 25.3, 25.2 ), y: [ 0, 25.2 ], ...trim },
	],
};
