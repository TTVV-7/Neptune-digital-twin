import { shrink } from '../../new-york/shape.mjs';

// Bentall 5 (2007): a diamond of blue glass set cornerwise on its block, thirty-four floors.
const glass = { style: 'glass_banded', wall: '#bccbd3', glass: 'sky', floor: 3.9, bay: 3 };
const ring = [ [ - 31, - 22.9 ], [ - 12, - 43 ], [ - 4.4, - 46.8 ], [ 5.3, - 44.4 ], [ 26.5, - 23 ], [ 26.5, - 17.5 ], [ 4, 3 ], [ - 5.5, 3 ], [ - 25.2, - 13.3 ] ];
export default {
	id: 'bentall-5', at: [ 49.285677, - 123.11798 ], heading: 45, pieces: [
		{ ring: [ [ - 26.9, - 14 ], [ 5, - 44 ], [ 7.8, - 46.8 ], [ 26.5, - 46.8 ], [ 25.9, 29.1 ], [ - 28, 29.1 ] ], y: [ 0, 18 ], ...glass, wall: '#cfd6d8', floor: 4.5 },
		{ ring, y: [ 0, 134 ], ...glass }, { ring: shrink( ring, 0.9 ), y: [ 134, 141 ], ...glass, glass: 'blue', floor: 7 },
	],
};
