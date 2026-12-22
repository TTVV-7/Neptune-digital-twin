import { box, dome, loft, round, spire } from '../shape.mjs';

// The Manhattan Municipal Building: a great pale stone block folded round a court, with a row of giant columns and
// an arch across the court's foot, another row of columns under its roof, and a tower going up in round tiers
// between four turrets to a gilded figure.
const pale = '#ddd4c1', stone = { finish: 'stone', wall: '#e4dccb' }, wall = { style: 'civic', wall: pale, glass: 'smoke', floor: 4, bay: 3.6 };
const rows = { style: 'piers_glass', wall: '#e4dccb', glass: 'smoke' }, gold = { finish: 'metal', wall: '#d0a544' };
const main = d => [ [ 23.3 - d, - 26.4 - d ], [ 50.5 + d, - 26.5 - d ], [ 50.4 + d, 0.4 + d ], [ 20.9 + d, 25.5 + d ], [ 8, 27.3 + d ], [ - 21, 27.9 + d ], [ - 33.3 - d, 25 + d ], [ - 68.9 - d, 1.1 + d ], [ - 69 - d, - 19 - d ], [ - 58.6 - d, - 26.4 - d ], [ - 41.4 + d, - 26.5 - d ], [ - 41.5 + d, - 15.8 - d ], [ - 32.8, - 9.9 - d ], [ 15.1, - 9.9 - d ], [ 23.3 - d, - 16.3 - d ] ];
const c = [ - 8.2, 3 ], ring = ( r, n = 16 ) => round( ...c, r, r, n );
const turrets = [ [ - 10.6, - 10 ], [ 10.6, - 10 ], [ 10.6, 10 ], [ - 10.6, 10 ] ].map( ( [ x, z ] ) => r => round( c[ 0 ] + x, c[ 1 ] + z, r, r, 8 ) );
export default {
	id: 'municipal-building', at: [ 40.713033, - 74.003589 ], heading: 35.8, pieces: [
		{ ring: main( 0 ), y: [ 0, 86 ], ...wall },
		{ ring: main( 0.6 ), y: [ 86, 88 ], ...stone },
		{ ring: main( 0.05 ), y: [ 88, 102 ], ...rows, floor: 14, bay: 3.6 },
		{ ring: main( 1 ), y: [ 102, 105 ], ...stone },
		{ ring: main( - 1.5 ), y: [ 105, 107.5 ], ...stone },
		// The columns across the court, the arch in their middle and the wall behind it.
		{ ring: box( - 41.4, - 26.5, 23.2, - 14 ), y: [ 0, 0.6 ], ...stone },
		...[ - 38, - 32, - 26, - 20, 2, 8, 14, 20 ].map( x => ( { ring: round( x, - 24.6, 1.1, 1.1, 8 ), y: [ 0, 18 ], ...stone } ) ),
		...[ - 15.6, - 1.6 ].map( x => ( { ring: box( x - 1.9, - 27, x + 1.9, - 22.6 ), y: [ 0, 18 ], ...stone } ) ),
		{ ring: [ [ - 41.4, - 26.6 ], [ - 26, - 26.6 ], [ - 9, - 26.6 ], [ 8, - 26.6 ], [ 23.2, - 26.6 ], [ 23.2, - 22.8 ], [ - 41.4, - 22.8 ] ], y: [ 18, 23.5 ], ...stone },
		{ ring: box( - 13.6, - 12, - 3.6, - 9 ), y: [ 0, 15 ], finish: 'metal', wall: '#33302c' },
		// The tower.
		{ ring: box( c[ 0 ] - 13.6, c[ 1 ] - 12.8, c[ 0 ] + 13.6, c[ 1 ] + 12.8 ), y: [ 107, 121 ], ...wall },
		{ ring: box( c[ 0 ] - 14.2, c[ 1 ] - 13.4, c[ 0 ] + 14.2, c[ 1 ] + 13.4 ), y: [ 121, 123 ], ...stone },
		...turrets.flatMap( r => [ { ring: r( 2.7 ), y: [ 123, 134 ], ...rows, floor: 11, bay: 2 }, spire( r( 3.1 ), 134, 142, stone ) ] ),
		{ ring: ring( 9.4 ), y: [ 123, 146 ], ...rows, floor: 11.5, bay: 3.4 },
		{ ring: ring( 10 ), y: [ 146, 148 ], ...stone },
		{ ring: ring( 6.7, 12 ), y: [ 148, 159 ], ...rows, floor: 11, bay: 3 },
		{ ring: ring( 7.2, 12 ), y: [ 159, 160.5 ], ...stone },
		{ ring: ring( 4.2, 10 ), y: [ 160.5, 166 ], ...stone },
		...dome( ring( 3.6, 10 ), 166, 3, stone, 2 ),
		// The gilded figure, one arm up.
		...loft( [ [ ring( 1.1, 6 ), 168.6 ], [ ring( 0.6, 6 ), 174 ], [ ring( 0.3, 6 ), 176.9 ] ], gold ),
		{ ring: box( c[ 0 ] - 0.2, c[ 1 ] - 0.2, c[ 0 ] + 0.3, c[ 1 ] + 0.3 ), y: [ 173.6, 177.4 ], top: box( c[ 0 ] + 1.3, c[ 1 ] - 0.2, c[ 0 ] + 1.7, c[ 1 ] + 0.3 ), ...gold },
	],
};
