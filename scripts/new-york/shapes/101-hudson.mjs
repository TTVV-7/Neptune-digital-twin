import { box, stack } from '../shape.mjs';

// 101 Hudson Street, Jersey City: a tower of pale concrete panels after the towers of the thirties, on the Hudson Street end
// of its lot, stone piers from the street to the top and shoulders that step in to a flat roof; lower wings behind.
const look = { style: 'rockefeller', wall: '#d2c8b8', floor: 3.9, bay: 4.4 }, metal = { finish: 'metal', wall: '#9aa5a8' };
export default {
	id: '101-hudson', at: [ 40.716103, - 74.034963 ], heading: 8.7, pieces: [
		{ ring: [ [ 30.6, 35.8 ], [ - 4.6, 35.7 ], [ - 4.7, 53.5 ], [ - 29.8, 53.7 ], [ - 29.8, - 48.3 ], [ 30.5, - 48.4 ] ], y: [ 0, 9 ], style: 'gothic', wall: '#c3b7a6', floor: 9, bay: 6 },
		{ ring: [ [ - 4.8, 35.5 ], [ - 5, 53.2 ], [ - 29.5, 53.4 ], [ - 29.5, - 48 ], [ 30.2, - 48 ], [ 30.2, - 18 ], [ 0, - 18 ], [ 0, 35.5 ] ], y: [ 9, 52 ], ...look },
		...stack( [ [ box( - 12.8, - 20.6, 30.4, 35.6 ), 140.3 ], [ box( - 10, - 17.8, 27.6, 32.8 ), 148.1 ], [ box( - 7, - 14.8, 24.6, 29.8 ), 155.9 ], [ box( - 3.8, - 11.6, 21.4, 26.6 ), 163.7 ] ], look, 9 ),
		{ ring: box( - 2.4, - 10.2, 20, 25.2 ), y: [ 163.7, 167 ], ...metal },
	],
};
