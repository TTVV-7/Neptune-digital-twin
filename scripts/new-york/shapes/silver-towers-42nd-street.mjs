import { box } from '../shape.mjs';

// Silver Towers on West 42nd Street (silver-towers.mjs is the three in the Village): two slim grey-green glass
// towers set corner to corner, stepping in near the top to a pale crown.
const glass = { style: 'glass_dark', wall: '#b2b8b7', glass: 'silver', floor: 3.4, bay: 3.6 };
const tower = ( X, Z ) => [
	[ - 15, - 15.8, 15.4, 15.6, 0, 150 ], [ - 13.4, - 14.4, 13.8, 14.2, 150, 170 ], [ - 11.6, - 12.6, 12, 12.4, 170, 187 ],
].map( ( [ a, b, c, e, y0, y1 ] ) => ( { ring: box( X + a, Z + b, X + c, Z + e ), y: [ y0, y1 ], ...glass } ) ).concat( [
	{ ring: box( X - 9.6, Z - 8.2, X + 9.6, Z + 8.2 ), y: [ 187, 203 ], ...glass, style: 'glass_fins', wall: '#c9cec4', floor: 8, bay: 4.8 },
	// The bays that run up its sides.
	{ ring: box( X - 5, Z - 17, X + 6, Z + 16.8 ), y: [ 0, 140 ], ...glass },
	{ ring: box( X - 16.2, Z - 6, X + 16.6, Z + 6 ), y: [ 0, 146 ], ...glass },
] );
export default {
	id: 'silver-towers-42nd-street', at: [ 40.760681, - 73.999095 ], heading: 28.8, pieces: [
		{ ring: [ [ - 29.7, 31.9 ], [ - 29.7, - 46 ], [ 3.1, - 46 ], [ 3.1, - 30.2 ], [ 30.6, - 30.2 ], [ 30.2, 31.9 ] ], y: [ 0, 25 ], style: 'eggcrate', wall: '#a5a39c', glass: 'grey', floor: 4.2, bay: 4 },
		...tower( - 12.4, - 29 ), ...tower( 12.8, 14 ),
	],
};
