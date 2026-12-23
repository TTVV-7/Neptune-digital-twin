import { box, cut, spire } from '../../new-york/shape.mjs';

// Cathedral Place (1991): pale stone with a steep château roof, a nod to the hotel across the street.
const stone = { style: 'heritage_stone', wall: '#e6e8e6', glass: 'steel', floor: 3.8, bay: 3 }, roof = { finish: 'ribs', wall: '#a7b8ae' };
export default {
	id: 'cathedral-place', at: [ 49.284224, - 123.119909 ], heading: 45.6, pieces: [
		{ ring: cut( - 31, - 17, 15, 16.5, 4 ), y: [ 0, 66 ], ...stone }, { ring: cut( - 28, - 14, 12, 13.5, 4 ), y: [ 66, 88 ], ...stone },
		{ ring: box( 15, - 16.7, 20.5, 16.4 ), y: [ 0, 10 ], ...stone, floor: 5 },
		{ ring: box( - 25.5, - 12, 9.5, 11.5 ), y: [ 88, 112 ], top: box( - 15, - 2, - 1, 1.5 ), ...roof },
		{ ring: box( - 14, - 14.5, - 2, 14 ), y: [ 88, 95 ], ...stone }, { ring: box( - 14, - 14.5, - 2, 14 ), y: [ 95, 103 ], top: [ [ - 8.1, - 14.5 ], [ - 7.9, - 14.5 ], [ - 7.9, 14 ], [ - 8.1, 14 ] ], ...roof },
		spire( box( - 9.5, - 1.7, - 6.5, 1.3 ), 111, 121, roof ),
	],
};
