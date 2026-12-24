import { loft, round } from '../shape.mjs';

// The New York County Courthouse at 60 Centre Street: a six-sided granite building with a round hall rising in its middle.
// (Its front, a wide temple of ten tall columns at the top of a broad flight of steps, is a model: court_house in scripts/blender/new_york_squares.py.)
const pale = '#d1cbbf', stone = { finish: 'stone', wall: '#dad4c8' }, wall = { style: 'civic', wall: pale, glass: 'smoke', floor: 5.4, bay: 4.2 };
const six = k => [ [ 0.4, - 50.2 ], [ 42, - 24.8 ], [ 42, 23.6 ], [ 0, 48.4 ], [ - 42, 23.6 ], [ - 43.2, - 25 ] ].map( ( [ x, z ] ) => [ x * k, z * k ] );
export default {
	id: '60-centre', at: [ 40.714275, - 74.001491 ], heading: 45.7, pieces: [
		{ ring: six( 1 ), y: [ 0, 25 ], ...wall },
		{ ring: six( 1.012 ), y: [ 25, 27.6 ], ...stone },
		{ ring: six( 0.93 ), y: [ 27.6, 33 ], ...wall },
		{ ring: six( 0.94 ), y: [ 33, 34 ], ...stone },
		// The round hall.
		{ ring: round( - 0.5, - 0.3, 17.6, 17.6, 20 ), y: [ 34, 41 ], ...wall, floor: 7 },
		...loft( [ [ round( - 0.5, - 0.3, 18.2, 18.2, 20 ), 41 ], [ round( - 0.5, - 0.3, 11, 11, 20 ), 44.4 ], [ round( - 0.5, - 0.3, 1, 1, 20 ), 46 ] ], { finish: 'ribs', wall: '#7f9f92' } ),
	],
};
