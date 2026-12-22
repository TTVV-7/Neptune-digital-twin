import { stack } from '../shape.mjs';

// 20 Exchange Place: a tall limestone tower with its corners cut off, turned a little on a foot that fills
// a crooked block, both stepping in as they go up.
const stone = { style: 'granite', wall: '#d2cbbb', floor: 3.7, bay: 2.7 };
// The tower's plan: eight corners round (-1.4, -1.4), drawn in by k.
const eight = k => [ [ - 14.4, - 1.4 ], [ - 10.8, - 10.2 ], [ - 1.2, - 14.8 ], [ 6, - 12.8 ], [ 11.5, - 1.3 ], [ 8.3, 7.4 ], [ - 1.6, 12 ], [ - 10.6, 8.6 ] ].map( ( [ x, z ] ) => [ - 1.4 + ( x + 1.4 ) * k, - 1.4 + ( z + 1.4 ) * k ] );
export default {
	id: '20-exchange', at: [ 40.705486, - 74.009623 ], heading: 80.8, pieces: [
		{ ring: [ [ - 14.2, - 23.3 ], [ - 7.7, - 26.4 ], [ 41.6, 5 ], [ 39.5, 21.1 ], [ - 25.6, 21.1 ], [ - 27.6, 11.2 ] ], y: [ 0, 10 ], ...stone, style: 'gothic', floor: 10, bay: 6 },
		{ ring: [ [ - 13.9, - 22.9 ], [ - 7.8, - 26 ], [ 41.2, 5.2 ], [ 39.2, 20.8 ], [ - 25.3, 20.8 ], [ - 27.2, 11.2 ] ], y: [ 10, 55 ], ...stone },
		{ ring: [ [ - 12.9, - 22.2 ], [ - 8.2, - 24.8 ], [ 40, 6 ], [ 38.6, 17.5 ], [ - 24.3, 17.6 ], [ - 25.9, 10.5 ] ], y: [ 55, 71 ], ...stone },
		{ ring: [ [ - 11.5, - 17.4 ], [ - 8, - 19.1 ], [ 15.7, - 10.3 ], [ 17.4, - 4.8 ], [ 37.6, 7 ], [ 37, 14.2 ], [ 10.3, 14.6 ], [ 5.3, 17.4 ], [ - 18.5, 8.5 ], [ - 20.2, 4.6 ] ], y: [ 71, 90 ], ...stone },
		{ ring: [ [ - 9.2, - 14.9 ], [ - 6.6, - 16.6 ], [ 13.6, - 8.7 ], [ 15.2, - 3.9 ], [ 34.4, 7.4 ], [ 33.8, 11 ], [ 9.5, 11.2 ], [ 4.8, 14.1 ], [ - 14.9, 6.3 ], [ - 16.1, 2.9 ] ], y: [ 90, 105 ], ...stone },
		...stack( [ [ eight( 1 ), 205 ], [ eight( 0.95 ), 214 ], [ eight( 0.86 ), 220 ], [ eight( 0.76 ), 224 ], [ eight( 0.5 ), 227 ] ], stone, 105 ),
	],
};
