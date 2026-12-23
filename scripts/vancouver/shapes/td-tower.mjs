import { box } from '../../new-york/shape.mjs';

// The TD Tower (1972): thirty floors of black glass on Georgia Street.
const black = { style: 'mies', wall: '#2a2d30', glass: 'black', floor: 3.95, bay: 2.8 };
export default {
	id: 'td-tower', at: [ 49.282678, - 123.119178 ], heading: 43.3, pieces: [
		{ ring: box( - 10.8, - 23, 24.2, 24 ), y: [ 0, 124 ], ...black }, { ring: box( - 2, - 10, 14, 10 ), y: [ 124, 129 ], finish: 'metal', wall: '#3a3d40' },
		{ ring: [ [ - 10.8, 23.4 ], [ - 21.9, 11.7 ], [ - 24.4, 11.4 ], [ - 23.9, - 14.2 ], [ - 19.3, - 13.8 ], [ - 10.8, - 23 ] ], y: [ 0, 9 ], ...black, floor: 4.5 },
	],
};
