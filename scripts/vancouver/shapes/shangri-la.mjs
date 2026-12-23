import { box } from '../../new-york/shape.mjs';

// Living Shangri-La (2008), the city's tallest: a wedge of pale aqua glass, its sharp corner to the north, white fins up it.
const glass = { style: 'tower_rails', wall: '#d3e2e4', glass: 'aqua', floor: 3.15, bay: 2.8 };
const tower = [ [ 14.5, - 31 ], [ 16.7, - 29.2 ], [ 16.7, 13.5 ], [ - 15.5, 13.5 ], [ - 16.8, 2.3 ], [ - 18.8, 0.4 ], [ - 4.6, - 16.5 ], [ - 2.5, - 16.7 ], [ 5.6, - 24.6 ] ];
export default {
	id: 'shangri-la', at: [ 49.285697, - 123.123729 ], heading: 44.3, pieces: [
		{ ring: [ [ - 20.3, - 24 ], [ - 16.5, - 25 ], [ - 2.5, - 16.7 ], [ - 18.8, 0.4 ] ], y: [ 0, 13 ], style: 'glass_banded', wall: '#cdd7d8', glass: 'sky', floor: 4.5, bay: 3 },
		{ ring: box( - 20.6, 11.3, 16.9, 17.6 ), y: [ 0, 12 ], style: 'glass_banded', wall: '#cdd7d8', glass: 'sky', floor: 4, bay: 3 },
		{ ring: tower, y: [ 0, 190 ], ...glass },
		{ ring: tower.map( ( [ x, z ] ) => [ x * 0.97 + 0.3, z * 0.97 - 0.2 ] ), y: [ 190, 196.5 ], style: 'glass_fins', wall: '#dfe9ea', glass: 'silver', floor: 6.5, bay: 2 },
		{ ring: box( - 8, - 6, 8, 6 ), y: [ 196.5, 200.5 ], finish: 'metal', wall: '#cfd6d7' },
	],
};
