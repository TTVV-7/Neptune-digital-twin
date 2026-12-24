import { box, cut, fins, shrink } from '../shape.mjs';

// The Century: pale yellow brick with darker bands, strips of brown bay windows up its front, windows round its corners,
// ledges like shelves, and two towers with ribbed tops that curve in at the sides.
const brick = { style: 'prewar', wall: '#d2bf98', glass: 'smoke', floor: 3.3, bay: 3.5 }, pier = { finish: 'stone', wall: '#d8c7a2' }, corner = { style: 'ribbon', wall: '#c9b288', glass: 'smoke', floor: 3.3, bay: 3 }, brown = { style: 'ribbon', wall: '#8a5b41', glass: 'smoke', floor: 3.3, bay: 1.3 }, stone = { finish: 'stone', wall: '#d9caa8' };
const block = [ [ - 51.8, 34.2 ], [ - 51.8, - 39.3 ], [ - 39.4, - 39.5 ], [ - 39.4, - 38.4 ], [ - 32.7, - 38.5 ], [ - 32.6, - 36.4 ], [ - 28.4, - 36.2 ], [ - 28.6, - 19.6 ], [ - 36.3, - 19.5 ], [ - 36.4, - 12.3 ], [ - 28.7, - 12.3 ], [ - 28.9, 8.3 ], [ - 38.1, 8.2 ], [ - 37.8, 10.7 ], [ - 36.5, 10.4 ], [ - 36.5, 16.1 ], [ - 6.5, 16.3 ], [ - 6.4, 14.6 ], [ - 4.2, 15 ], [ - 4, 8.6 ], [ - 11.9, 8.4 ], [ - 11.6, - 12 ], [ - 4.3, - 11.7 ], [ - 4.3, - 19.4 ], [ - 11.6, - 19.6 ], [ - 11.4, - 36.2 ], [ - 7.8, - 36.1 ], [ - 7.5, - 38.3 ], [ 11.1, - 38.2 ], [ 10.8, 34.6 ] ];
const walls = ( x0, z0, x1, z1, from, to ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...brick } );
const ledge = ( x0, z0, x1, z1, y, out = 0.9 ) => ( { ring: box( x0 - out, z0 - out, x1 + out, z1 + out ), y: [ y, y + 0.7 ], ...stone } );
const bay = ( x, z, from, to ) => ( { ring: [ [ x - 1.7, z - 0.5 ], [ x + 1.7, z - 0.5 ], [ x + 1.1, z + 0.8 ], [ x - 1.1, z + 0.8 ] ], y: [ from, to ], ...brown } );
const tower = x => {

	const z0 = 12.6, z1 = 31.4, cz = 22, top = box( x - 6.8, cz - 7.2, x + 6.8, cz + 7.2 );
	return [
		walls( x - 8.6, z0, x + 8.6, z1, 0, 96.6 ), ledge( x - 8.6, z0, x + 8.6, z1, 96.6, 0.35 ),
		// (The middle of each side stands forward, right up to the ribs.)
		walls( x - 5.6, z0 - 0.7, x + 5.6, z1 + 0.7, 0, 97.4 ), walls( x - 9.3, cz - 5.8, x + 9.3, cz + 5.8, 0, 97.4 ),
		...[ - 2.6, 2.6 ].map( d => bay( x + d, z1 + 0.6, 60, 95 ) ),
		{ ring: top, y: [ 97.3, 102.6 ], ...stone }, { ring: top, y: [ 102.6, 104.6 ], top: box( x - 5.8, cz - 6, x + 5.8, cz + 6 ), ...stone },
		...fins( x - 6.8, cz - 7.2, x + 6.8, cz + 7.2, 6, 97.3, 103.2, pier, { out: 0.7, wide: 0.9, tip: 1.3 } ),
	];

};
export default {
	id: 'century', at: [ 40.770584, - 73.980719 ], heading: 28.6, pieces: [
		{ ring: block, y: [ 0, 53.6 ], ...brick },
		{ ring: box( - 52, 16.4, 11, 34.8 ), y: [ 0, 8 ], style: 'civic', wall: '#d8c39a', glass: 'smoke', floor: 4, bay: 3.5 },
		{ ring: box( - 52, 28.4, - 45.6, 34.7 ), y: [ 8, 53.6 ], ...corner }, { ring: box( 4.6, 28.4, 11.1, 34.8 ), y: [ 8, 53.6 ], ...corner },
		...[ - 43.4, - 34.8, - 28.8, - 12.2, - 6.2, 2.4 ].map( x => bay( x, 34.4, 8, 52.6 ) ),
		ledge( - 51.8, 17, - 40, 34.4, 53.6 ), ledge( - 0.9, 17, 10.9, 34.5, 53.6 ), ledge( - 39, 20, - 1.9, 34.4, 53.6, 0.6 ),
		walls( - 50, - 37, - 38, 33, 53.6, 57.4 ), walls( - 3, - 37, 9.2, 33, 53.6, 57.4 ), walls( - 38, 17, - 3, 33.4, 53.6, 57 ),
		ledge( - 31, 18, - 10, 33.2, 57, 0.8 ), walls( - 47.6, 17, 6.8, 31.6, 57, 60.4 ), ledge( - 47.6, 17, 6.8, 31.6, 60.4, 0.5 ),
		...tower( - 34.4 ), ...tower( - 6.4 ),
	],
};
