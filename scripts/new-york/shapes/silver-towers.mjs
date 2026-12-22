import { box } from '../shape.mjs';

// Silver Towers: two slim greenish glass towers set corner to corner, stepping in near the top to a pale crown.
const glass = { style: 'glass_dark', wall: '#aab5b0', glass: 'grey', floor: 3.4, bay: 3.6 };
// (Each stands on the same steps, one turned half round from the other.)
const tower = ( X, Z, d ) => [
	[ - 15, - 15.8, 15.4, 15.6, 0, 150 ], [ - 13.4, - 14.4, 13.8, 14.2, 150, 170 ], [ - 11.6, - 12.6, 12, 12.4, 170, 187 ],
].map( ( [ a, b, c, e, y0, y1 ] ) => ( { ring: box( X + a, Z + b, X + c, Z + e ), y: [ y0, y1 ], ...glass } ) ).concat( [
	{ ring: box( X - 9.6 * d, Z - 8.2 * d, X + 9.6 * d, Z + 8.2 * d ).map( ( [ x, z ] ) => [ x, z ] ), y: [ 187, 203 ], ...glass, wall: '#dfe5d6', glass: 'silver', floor: 8, bay: 4.8 },
	// The bays that run up its sides.
	{ ring: box( X - 5, Z - 17, X + 6, Z + 16.8 ), y: [ 0, 140 ], ...glass },
	{ ring: box( X - 16.2, Z - 6, X + 16.6, Z + 6 ), y: [ 0, 146 ], ...glass },
] );
export default {
	id: 'silver-towers', at: [ 40.760681, - 73.999095 ], heading: 28.8, pieces: [
		{ ring: [ [ - 29.7, 31.9 ], [ - 29.7, - 46 ], [ 3.1, - 46 ], [ 3.1, - 30.2 ], [ 30.6, - 30.2 ], [ 30.2, 31.9 ] ], y: [ 0, 25 ], style: 'eggcrate', wall: '#b9b7ae', glass: 'grey', floor: 4.2, bay: 4 },
		...tower( - 12.4, - 29, 1 ), ...tower( 12.8, 14, - 1 ),
	],
};
