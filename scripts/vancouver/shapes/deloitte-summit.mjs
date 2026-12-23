import { box, move } from '../../new-york/shape.mjs';

// The Deloitte Summit (2022): twenty-four floors like stacked glass boxes, every fourth floor pushed out another way.
const glass = { style: 'glass_banded', wall: '#b9c9d2', glass: 'steel', floor: 4, bay: 3 };
const push = [ [ 0, 0 ], [ 3.4, - 1.5 ], [ - 1.5, 3 ], [ 3, 2.4 ], [ - 2, - 2.6 ], [ 2, 1 ] ];
export default {
	id: 'deloitte-summit', at: [ 49.280476, - 123.115956 ], heading: 43.6, pieces: [
		{ ring: box( - 14, - 13, 24, 13 ), y: [ 0, 9 ], ...glass, glass: 'ice', floor: 9 },
		...push.flatMap( ( [ x, z ], i ) => [
			{ ring: move( box( - 17, - 16, 6, 0.5 ), x, z ), y: [ 9 + i * 15, 24 + i * 15 ], ...glass, glass: i % 2 ? 'blue' : 'steel' },
			{ ring: move( box( 6, - 15, 29, 1 ), - z, x ), y: [ 9 + i * 15, 24 + i * 15 ], ...glass, glass: i % 2 ? 'steel' : 'sky' },
			{ ring: move( box( - 16.5, 0, 6, 16 ), z, - x ), y: [ 9 + i * 15, 24 + i * 15 ], ...glass, glass: i % 2 ? 'sky' : 'blue' },
			{ ring: move( box( 5.5, 0.5, 28, 16.5 ), - x, - z ), y: [ 9 + i * 15, 24 + i * 15 ], ...glass, glass: i % 2 ? 'steel' : 'blue' } ] ),
	],
};
