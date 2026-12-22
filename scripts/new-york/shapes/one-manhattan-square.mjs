import { box, shrink } from '../shape.mjs';

// One Manhattan Square: a very tall slab of blue-grey glass by the Manhattan Bridge, two halves slid past each other, over a
// low glass base with a garden, a dark open storey under a pale rim at the top, and a brick block beside it.
const glass = { style: 'glass_blue', wall: '#93a1ab', glass: 'sky', floor: 3.5, bay: 3.2 };
const tower = [ [ - 25.5, - 29.8 ], [ - 3.7, 2.6 ], [ - 17, 11.6 ], [ - 2.1, 33.3 ], [ - 16.9, 43 ], [ - 38.4, 11.5 ], [ - 25.2, 2.9 ], [ - 40.4, - 19.7 ] ];
export default {
	id: 'one-manhattan-square', at: [ 40.710502, - 73.991238 ], heading: 83.6, pieces: [
		{ ring: [ [ - 44.1, - 42.9 ], [ 14, - 47.2 ], [ 14, 50.4 ], [ - 14.4, 52.6 ], [ - 27.8, 47 ], [ - 40, 29.9 ], [ - 37, 23.9 ], [ - 43.8, 15.4 ] ], y: [ 0, 9 ], ...glass, floor: 4.5 },
		{ ring: tower, y: [ 9, 244 ], ...glass },
		{ ring: shrink( tower, 0.96 ), y: [ 244, 252 ], style: 'glass_dark', wall: '#3a4046', glass: 'black', floor: 8, bay: 3.2 },
		{ ring: tower, y: [ 252, 258 ], finish: 'metal', wall: '#a9b4bd' },
		{ ring: box( 15.6, - 42.8, 33.6, 48 ), y: [ 0, 44.8 ], style: 'granite', wall: '#a98f7c', floor: 3.2, bay: 3 },
	],
};
