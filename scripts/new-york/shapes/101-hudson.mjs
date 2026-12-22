import { box, stack } from '../shape.mjs';

// 101 Hudson Street, Jersey City: a broad tower of pale concrete panels after the towers of the thirties, stone
// piers from the street to the top and a crown that steps in from its ends.
const look = { style: 'rockefeller', wall: '#d2c8b8', floor: 3.9, bay: 4.4 }, metal = { finish: 'metal', wall: '#9aa5a8' };
export default {
	id: '101-hudson', at: [ 40.716103, - 74.034963 ], heading: 8.7, pieces: [
		{ ring: [ [ 30.6, 35.8 ], [ - 4.6, 35.7 ], [ - 4.7, 53.5 ], [ - 29.8, 53.7 ], [ - 29.8, - 48.3 ], [ 30.5, - 48.4 ] ], y: [ 0, 9 ], style: 'gothic', wall: '#c3b7a6', floor: 9, bay: 6 },
		{ ring: [ [ - 4.8, 35.5 ], [ - 5, 53.2 ], [ - 29.5, 53.4 ], [ - 29.5, - 48 ], [ 0, - 48 ], [ 0, 35.5 ] ], y: [ 9, 52 ], ...look },
		...stack( [ [ box( - 12.8, - 48.1, 30.3, 35.6 ), 126 ], [ box( - 11, - 43.5, 28.5, 31 ), 140 ], [ box( - 9.2, - 36, 26.7, 23.5 ), 150 ], [ box( - 6.4, - 26, 23.9, 13.5 ), 159 ] ], look, 9 ),
		{ ring: box( - 2.4, - 17, 19.9, 4.5 ), y: [ 159, 164 ], ...metal },
		{ ring: box( 3.6, - 11, 13.9, - 1.5 ), y: [ 164, 168 ], ...metal },
	],
};
