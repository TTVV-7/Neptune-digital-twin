import { box, cut, round, spire } from '../../new-york/shape.mjs';

// Holy Rosary Cathedral (1900): grey sandstone, a cross of steep roofs, two spires of different heights.
const stone = { style: 'heritage_stone', wall: '#b3b8b8', glass: 'smoke', floor: 7, bay: 4 }, plain = { finish: 'stone', wall: '#a9aeae' }, slate = { finish: 'stone', wall: '#6a6f73' };
const tower = ( x, z, high, tip, w ) => [ { ring: box( x - w, z - w, x + w, z + w ), y: [ 0, 5 ], ...plain }, { ring: box( x - w, z - w, x + w, z + w ), y: [ 5, high ], ...stone, bay: 3.4 }, spire( cut( x - w - 0.2, z - w - 0.2, x + w + 0.2, z + w + 0.2, 1.8 ), high, tip, slate ),
	...[ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ a, b ] ) => spire( box( x + a * ( w - 0.7 ) - 0.6, z + b * ( w - 0.7 ) - 0.6, x + a * ( w - 0.7 ) + 0.6, z + b * ( w - 0.7 ) + 0.6 ), high - 1, high + 5, { finish: 'stone', wall: '#b9b2a3' } ) ) ];
export default {
	id: 'holy-rosary', at: [ 49.281941, - 123.114553 ], heading: 43.7, pieces: [
		{ ring: box( - 21, - 9.8, 18, 10 ), y: [ 0, 2 ], ...plain }, { ring: box( - 21, - 9.8, 18, 10 ), y: [ 2, 8.5 ], ...stone, floor: 6.5 }, { ring: box( - 21, - 5.4, 18, 5.6 ), y: [ 8.5, 14.5 ], ...stone, floor: 6 },
		{ ring: box( - 21, - 5.6, 18, 5.8 ), y: [ 14.5, 22.5 ], top: [ [ - 21, 0 ], [ 18, 0 ], [ 18, 0.2 ], [ - 21, 0.2 ] ], ...slate },
		{ ring: box( - 14.4, - 16.4, - 3.4, 14.7 ), y: [ 0, 2 ], ...plain }, { ring: box( - 14.4, - 16.4, - 3.4, 14.7 ), y: [ 2, 14.5 ], ...stone, floor: 6.2 }, { ring: box( - 14.6, - 16.4, - 3.2, 14.7 ), y: [ 14.5, 22.5 ], top: [ [ - 9, - 16.4 ], [ - 8.8, - 16.4 ], [ - 8.8, 14.7 ], [ - 9, 14.7 ] ], ...slate },
		{ ring: round( - 21, - 0.2, 4.6, 4.6, 10 ), y: [ 0, 2 ], ...plain }, { ring: round( - 21, - 0.2, 4.6, 4.6, 10 ), y: [ 2, 13 ], ...stone, floor: 5.5 }, spire( round( - 21, - 0.2, 4.8, 4.8, 10 ), 13, 19, slate ),
		...tower( 17.4, 8.4, 33, 60, 3.6 ), ...tower( 17, - 6.6, 24, 40, 3 ),
	],
};
