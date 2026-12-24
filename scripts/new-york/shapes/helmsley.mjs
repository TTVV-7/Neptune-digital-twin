import { box } from '../shape.mjs';

// The Helmsley (New York Central) Building, across the end of Park Avenue: limestone wings round a tower. Its front, the tower's
// columned top and the green copper roof with its gilded lantern are a model of its own (new_york_towers.py) that stands on this.
const wall = '#cabfa6';
const brick = { style: 'granite', wall, glass: 'smoke', floor: 3.65, bay: 3.1 };
export default {
	id: 'helmsley', at: [ 40.754453, - 73.97628 ], heading: 29.6, pieces: [
		{ ring: [ [ - 28.4, 68.4 ], [ - 28.5, - 35.7 ], [ 31.6, - 36.1 ], [ 31.8, 1.7 ], [ 28, 3.4 ], [ 27.3, 5.4 ], [ 27.7, 43 ], [ 29.3, 45.8 ], [ 31.8, 47.5 ], [ 31.7, 68.4 ] ], y: [ 0, 14.6 ], ...brick, style: 'rockefeller', floor: 7.3, bay: 5 },
		{ ring: [ [ - 28.4, 68.2 ], [ - 28.4, - 35.7 ], [ 31.5, - 36 ], [ 31.5, 1.8 ], [ 27.2, 5.4 ], [ 27.2, 43 ], [ 31.5, 47.3 ], [ 31.5, 68.2 ] ], y: [ 14.6, 21.9 ], ...brick },
		// The wings, round two light courts.
		{ ring: box( - 28.3, - 35.6, - 7.3, 6 ), y: [ 21.9, 65.7 ], ...brick },
		{ ring: [ [ 10.4, - 35.9 ], [ 31.4, - 35.9 ], [ 31.4, 1.8 ], [ 27.1, 5.4 ], [ 10.4, 5.4 ] ], y: [ 21.9, 65.7 ], ...brick },
		{ ring: box( - 28.2, 6, - 16.8, 43 ), y: [ 21.9, 65.7 ], ...brick },
		{ ring: box( - 28.3, 43, - 8.8, 68.1 ), y: [ 21.9, 65.7 ], ...brick },
		{ ring: [ [ 11.8, 43.1 ], [ 27.1, 43.1 ], [ 31.4, 47.3 ], [ 31.4, 68.1 ], [ 11.8, 68.1 ] ], y: [ 21.9, 65.7 ], ...brick },
		{ ring: box( - 8.8, 43, 11.8, 54 ), y: [ 21.9, 65.7 ], ...brick },
		// The tower: its columned top, a deep cornice.
		// The tower, as far as its columns.
		{ ring: box( - 16.9, 6, 27.3, 43.2 ), y: [ 21.9, 109.3 ], ...brick },
	],
};
