import { box, cut, fins, loft, round, shrink, spire } from '../shape.mjs';

// The Eldorado: yellow brick along a whole block of the park, stepping back to two towers whose tops are bunches of
// pointed piers round a small round lantern.
const brick = { style: 'prewar', wall: '#cdbd9b', glass: 'smoke', floor: 3.3, bay: 3.5 }, piers = { finish: 'stone', wall: '#d6c39c' }, gold = { finish: 'stone', wall: '#b98a4a' }, tip = { finish: 'metal', wall: '#c9c4b4' };
const block = [ [ 48.1, - 0.6 ], [ 47.8, 47.8 ], [ - 13.5, 47.9 ], [ - 13.1, - 9.9 ], [ 5.1, - 9.6 ], [ 5.4, - 7.2 ], [ 12.1, - 7.2 ], [ 12.1, 9.7 ], [ 3.8, 9.7 ], [ 3.5, 30.9 ], [ 10.8, 31 ], [ 10.5, 24 ], [ 23.9, 23.9 ], [ 23.8, 31.1 ], [ 31.4, 31.1 ], [ 31.6, 9.9 ], [ 18.1, 9.5 ], [ 18.4, - 5 ], [ 30.4, - 4.8 ], [ 30.1, - 7.3 ], [ 46.8, - 7.6 ], [ 47, - 0.6 ] ];
const walls = ( x0, z0, x1, z1, from, to ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...brick } );
const tower = x => {

	const z = 35, a = 8.8, b = 8.6, at = k => [ x - a * k, z - b * k, x + a * k, z + b * k ];
	return [
		walls( ...at( 1 ), 0, 92.4 ), ...fins( ...at( 1 ), 6, 85, 93.4, piers, { out: 0.4 } ),
		// (The bronze-coloured balconies near the top.)
		...[ - 1, 1 ].flatMap( s => [ { ring: box( x + s * 5.4 - 1.4, z - b - 0.9, x + s * 5.4 + 1.4, z + b + 0.9 ), y: [ 82.6, 84 ], ...gold, hang: false }, { ring: box( x - a - 0.9, z + s * 5.2 - 1.4, x + a + 0.9, z + s * 5.2 + 1.4 ), y: [ 82.6, 84 ], ...gold } ] ),
		{ ring: cut( ...at( 0.84 ), 2 ), y: [ 92.4, 97.6 ], ...brick }, ...fins( ...at( 0.8 ), 5, 92.4, 99, piers, { out: 0.6 } ),
		{ ring: cut( ...at( 0.6 ), 1.6 ), y: [ 97.6, 101.6 ], ...piers }, ...fins( ...at( 0.56 ), 4, 97.6, 102.4, piers, { out: 0.5, wide: 0.8 } ),
		{ ring: round( x, z, 3, 3, 8 ), y: [ 101.6, 105.4 ], ...piers }, { ring: round( x, z, 3.4, 3.4, 8 ), y: [ 105.4, 106 ], ...gold },
		{ ring: round( x, z, 2, 2, 8 ), y: [ 106, 108.6 ], ...piers },
		...loft( [ [ round( x, z, 2.2, 2.2, 8 ), 108.6 ], [ round( x, z, 1.3, 1.3, 8 ), 110.2 ], [ round( x, z, 0.8, 0.8, 8 ), 111 ], [ round( x, z, 0.08, 0.08, 8 ), 114 ] ], tip ),
	];

};
export default {
	id: 'eldorado', at: [ 40.788299, - 73.96799 ], heading: 28.6, pieces: [
		{ ring: block, y: [ 0, 47.6 ], ...brick },
		{ ring: box( - 13.7, 31, 48, 48.1 ), y: [ 0, 10 ], style: 'prewar', wall: '#c4ab80', glass: 'smoke', floor: 3.4, bay: 3.5 },
		// The corners go up higher than the middle, under rows of little arches.
		...[ [ - 13.4, 31, 1.4, 47.7 ], [ 33.2, 31, 47.8, 47.7 ] ].flatMap( b => [ walls( ...b, 47.6, 56.4 ), ...fins( ...b, 5, 51, 57, piers, { out: 0.35, tip: 1 } ) ] ),
		{ ring: box( 1.4, 47.2, 33.2, 48.1 ), y: [ 46.6, 47.9 ], ...gold },
		walls( - 11.5, 31.2, 46, 45, 47.6, 54 ), walls( - 11.5, 0, 3, 31.2, 47.6, 54 ), walls( 32, 0, 46, 31.2, 47.6, 54 ), walls( 11.6, 31.4, 23, 46.4, 47.6, 58.6 ), walls( - 9, 31.4, 43.6, 45, 54, 58 ),
		...tower( 1.7 ), ...tower( 32.9 ),
	],
};
