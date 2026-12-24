import { box, cut, fins, shrink } from '../shape.mjs';

// The Majestic: golden brick with bands of windows right round its corners, and two plain towers whose upright
// piers run on past the roof like organ pipes.
const brick = { style: 'prewar', wall: '#cbb48f', glass: 'smoke', floor: 3.3, bay: 3.4 }, pier = { finish: 'stone', wall: '#d2bb93' }, corner = { style: 'ribbon', wall: '#c4a87c', glass: 'smoke', floor: 3.3, bay: 3 }, stone = { finish: 'stone', wall: '#dccfb6' };
const block = [ [ - 50, - 43.8 ], [ - 32, - 44.2 ], [ - 32.4, - 38.3 ], [ - 25.1, - 38.2 ], [ - 24.8, - 23.8 ], [ - 33.9, - 23.4 ], [ - 33.7, - 8.5 ], [ - 5.3, - 8.5 ], [ - 4.9, - 18 ], [ - 13.2, - 18 ], [ - 13.4, - 30.3 ], [ - 5.5, - 30.1 ], [ - 5.9, - 39.2 ], [ - 15.2, - 39.1 ], [ - 15.2, - 52.1 ], [ - 6.3, - 51.9 ], [ - 6.4, - 52.9 ], [ - 0.1, - 52.8 ], [ - 0.3, - 55.8 ], [ 12.2, - 55.6 ], [ 12.3, 9.6 ], [ - 50.4, 9.8 ] ];
const walls = ( x0, z0, x1, z1, from, to ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...brick } );
const ledge = ( x0, z0, x1, z1, y ) => ( { ring: box( x0 - 0.7, z0 - 0.7, x1 + 0.7, z1 + 0.7 ), y: [ y, y + 0.8 ], ...stone } );
const tower = x => {

	const b = [ x - 9, - 13.6, x + 9, 6.6 ];
	return [
		walls( ...b, 0, 103 ), ...fins( ...b, 7, 57, 104.4, pier, { out: 0.35, wide: 0.75, tip: 0.7 } ),
		// (Deeper ones at the middle of each side, higher again.)
		{ ring: box( x - 6, - 10.6, x + 6, 3.6 ), y: [ 103, 106.4 ], ...pier },
		...[ - 1, 1 ].map( s => ( { ring: box( x + s * 9 - ( s > 0 ? 3.4 : 0.2 ), 3.4, x + s * 9 + ( s > 0 ? 0.2 : 3.4 ), 6.8 ), y: [ 57, 100 ], ...corner } ) ),
	];

};
export default {
	id: 'majestic', at: [ 40.776105, - 73.97636 ], heading: 29.4, pieces: [
		{ ring: block, y: [ 0, 52 ], ...brick },
		{ ring: box( - 50.6, - 8.3, 12.5, 10 ), y: [ 0, 10 ], style: 'civic', wall: '#ddd2bd', glass: 'smoke', floor: 4.6, bay: 3.4 },
		// The windows round its two corners on the park.
		{ ring: box( - 50.6, 3.6, - 44, 10 ), y: [ 10, 52 ], ...corner }, { ring: box( 5.9, 3.6, 12.5, 9.9 ), y: [ 10, 52 ], ...corner },
		ledge( - 50.4, 0, - 41.8, 9.8, 52 ), ledge( 3.6, 0, 12.3, 9.7, 52 ), ledge( - 32, 3, - 6, 9.7, 55.4 ),
		walls( - 48.6, - 42, - 34, - 8.4, 52, 58 ), walls( - 48.6, - 8.4, 10.4, 8, 52, 58.6 ), walls( - 4, - 50, 10.4, - 8.4, 52, 58 ), walls( - 31.6, - 8, - 6.4, 9.6, 52, 55.4 ),
		// The piers up the front.
		...[ - 40, - 36.6, - 33.2, - 4.8, - 1.4, 2 ].map( x => ( { ring: box( x - 0.45, 9, x + 0.45, 10.15 ), y: [ 10, 60 ], ...pier } ) ),
		...tower( - 32.6 ), ...tower( - 5.4 ),
	],
};
