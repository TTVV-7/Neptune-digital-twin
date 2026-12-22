import { stack } from '../shape.mjs';

// The Ritz-Carlton at Battery Park: a tan brick block low by the harbour, a brick tower behind it, and
// from that a taller slab of glass standing out toward the water, its top sloping up.
const brick = { style: 'granite', wall: '#c8a88c', floor: 3.3, bay: 3.2 }, glass = { style: 'glass_fins', wall: '#aebcc2', glass: 'blue', floor: 3.3, bay: 3 };
const slab = [ [ 5.4, - 3.4 ], [ 4, 17.7 ], [ - 10.9, 21.6 ], [ - 16.6, 12.6 ], [ - 23.4, 2.4 ], [ - 23.4, - 1 ], [ - 20.2, - 2.8 ] ];
export default {
	id: 'ritz-battery', at: [ 40.705664, - 74.017514 ], heading: 29, pieces: [
		{ ring: [ [ - 12.6, 30.2 ], [ - 17.3, 31.1 ], [ - 26.8, - 7.5 ], [ - 17.5, - 16.8 ], [ - 3.2, - 27.4 ], [ 9, - 34.2 ], [ 23.1, - 38.8 ], [ 23.1, 24.7 ] ], y: [ 0, 10 ], ...brick, wall: '#bfae98', floor: 5, bay: 4.6 },
		{ ring: [ [ 19.3, - 15.4 ], [ 5, 2 ], [ - 22, 5 ], [ - 26.2, - 7.4 ], [ - 17.2, - 16.4 ], [ - 3, - 26.9 ], [ 9, - 33.7 ], [ 19.3, - 37.2 ] ], y: [ 10, 36 ], ...brick },
		...stack( [ [ [ [ 12.6, 12 ], [ 15.3, 23.3 ], [ - 17.1, 30.8 ], [ - 23.4, 5.4 ] ], 118 ] ], brick, 10 ),
		{ ring: slab, y: [ 36, 129 ], ...glass },
		{ ring: slab, y: [ 129, 137 ], top: [ [ 5.4, - 3.4 ], [ 4, 17.7 ], [ - 4, 19.6 ], [ - 6, 15 ], [ - 7, 5 ], [ - 7, - 1 ], [ - 7, - 3 ] ], ...glass },
	],
};
