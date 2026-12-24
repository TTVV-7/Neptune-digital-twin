import { box, gabled } from '../shape.mjs';

// Riverside Church's chapel and the rooms behind its nave. (The tower and the nave are a model of their own: scripts/blender/new_york_riverside.py.)
const wall = { finish: 'stone', wall: '#b9ae9b' }, lead = { finish: 'ribs', wall: '#8b9a98' }, rooms = { style: 'gothic', wall: '#b9ae9b', glass: 'smoke', floor: 4.6, bay: 4 };
export default {
	id: 'riverside-church', at: [ 40.811829, - 73.963177 ], heading: 29.5, pieces: [
		{ ring: box( - 23.2, 13.4, 13, 25.4 ), y: [ 0, 20 ], ...rooms }, ...gabled( - 23.2, 13.4, 13, 25.4, 20, 25.6, lead, wall ), { ring: box( - 1.6, 25, 4, 43 ), y: [ 0, 14 ], ...rooms },
	],
};
