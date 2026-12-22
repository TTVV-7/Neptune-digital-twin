import { box, loft, round } from '../shape.mjs';

// The New York County Courthouse at 60 Centre Street: a six-sided granite building whose front is a wide temple,
// ten tall columns and a carved gable at the top of a broad flight of steps, with a round hall rising in its middle.
const pale = '#d1cbbf', stone = { finish: 'stone', wall: '#dad4c8' }, wall = { style: 'civic', wall: pale, glass: 'smoke', floor: 5.4, bay: 4.2 };
// The front's own measures: u along it (to the right as you leave), v out from the wall.
const front = ( u, v ) => [ - 21.6 + u * 0.865 - v * 0.502, - 37.7 - u * 0.502 - v * 0.865 ];
const at = ( u0, v0, u1, v1 ) => box( u0, v0, u1, v1 ).map( q => front( ...q ) );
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
		// The temple front.
		{ ring: at( - 20.6, - 1, 20.6, 12.6 ), y: [ 0, 6.6 ], ...stone },
		{ ring: at( - 17, 11, 17, 24 ), y: [ 0, 6.5 ], top: at( - 17, 11, 17, 12.4 ), ...stone, wall: '#cbc3b3' },
		...Array.from( { length: 10 }, ( _, i ) => ( { ring: round( 0, 0, 0.95, 0.95, 8 ).map( ( [ a, b ] ) => front( - 18.6 + i * 4.133 + a, 10.8 + b ) ), y: [ 6.6, 21.4 ], ...stone } ) ),
		{ ring: at( - 20.8, - 1, 20.8, 12.4 ), y: [ 21.4, 25.2 ], ...stone },
		{ ring: at( - 21.4, - 6, 21.4, 13 ), y: [ 25.2, 32.4 ], top: [ front( - 0.2, - 6 ), front( 0.2, - 6 ), front( 0.2, 13 ), front( - 0.2, 13 ) ], ...stone },
	],
};
