import { box, shrink } from '../shape.mjs';

// The MetLife (once Pan Am) Building: a broad eight-sided slab of pale concrete ribs across Park Avenue, with two dark
// floors set back like belts round it and a taller dark screen under the roof.
const grid = { style: 'granite', wall: '#cbc1ad', glass: 'smoke', floor: 3.85, bay: 1.75 };
const slab = [ [ - 0.2, - 46.7 ], [ 7.5, - 19.9 ], [ 7.5, 22 ], [ 0.7, 44.3 ], [ - 28.7, 44.2 ], [ - 34.6, 20.6 ], [ - 34.6, - 20.3 ], [ - 28.1, - 46.6 ] ];
const mid = [ - 13.6, - 1.2 ], belt = { ring: shrink( slab, 0.93, mid ), style: 'mies', wall: '#2b2926', glass: 'black', floor: 4.2, bay: 3.8 };
export default {
	id: 'metlife', at: [ 40.75352, - 73.976631 ], heading: 29.1, pieces: [
		// (Half a metre wider than the terminal's mapped sheds, which stand in the same place.)
		{ ring: [ [ 55, - 47.2 ], [ 54.4, 44.6 ], [ - 42.8, 44.6 ], [ - 43.1, 38.6 ], [ - 59.4, 38.8 ], [ - 59.5, - 41.4 ], [ - 42.9, - 41.2 ], [ - 42.6, - 47.2 ] ], y: [ 0, 30.8 ], style: 'piers_glass', wall: '#b5ac9b', glass: 'smoke', floor: 5.1, bay: 3 },
		{ ...belt, ring: box( - 41, - 40.4, 41.5, 37.5 ), y: [ 30.8, 38.5 ], wall: '#8d8577' },
		{ ring: slab, y: [ 38.5, 96.2 ], ...grid },
		{ ...belt, y: [ 96.2, 100.6 ] },
		{ ring: slab, y: [ 100.6, 188.6 ], ...grid },
		{ ...belt, y: [ 188.6, 193 ] },
		{ ring: slab, y: [ 193, 234.8 ], ...grid },
		{ ring: slab, y: [ 234.8, 246 ], style: 'piers_glass', wall: '#7a7264', glass: 'black', floor: 11.2, bay: 1.6 },
	],
};
