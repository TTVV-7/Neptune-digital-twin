import { box } from '../shape.mjs';

// Port Authority Bus Terminal: a long low block of brown brick and dark glass, two blocks deep, with a
// row of giant steel Xs hung over its front on Eighth Avenue and round the corners into 40th and 42nd Streets.
const steel = { finish: 'metal', wall: '#9c8e7d' }, LOW = 9.5, HIGH = 33.5;
// Xs along a wall: n of them from u0 to u1; at( u0, u1, v0, v1 ) is a box that far along it and out from it.
const truss = ( at, u0, u1, n ) => {

	const w = ( u1 - u0 ) / n, bar = ( a, b, out ) => ( { ring: at( a - 0.9, a + 0.9, - 3, out ), top: at( b - 0.9, b + 0.9, - 3, out ), y: [ LOW + 0.8, HIGH - 0.8 ], ...steel } );
	return [
		{ ring: at( u0 - 0.9, u1 + 0.9, - 3, 1.5 ), y: [ LOW - 0.6, LOW + 1 ], ...steel }, { ring: at( u0 - 0.9, u1 + 0.9, - 3, 1.5 ), y: [ HIGH - 1, HIGH + 0.6 ], ...steel },
		...Array.from( { length: n + 1 }, ( _, i ) => ( { ring: at( u0 + w * i - 0.6, u0 + w * i + 0.6, - 3, 1.7 ), y: [ 0, HIGH + 1 ], ...steel } ) ),
		...Array.from( { length: n }, ( _, i ) => [ bar( u0 + w * i + 0.9, u0 + w * ( i + 1 ) - 0.9, 1.3 ), bar( u0 + w * ( i + 1 ) - 0.9, u0 + w * i + 0.9, 1.1 ) ] ).flat(),
	];

};
const front = ( a, b, c, d ) => box( a, 55.8 + c, b, 55.8 + d ), north = ( a, b, c, d ) => box( 81.4 + c, a, 81.4 + d, b ), south = ( a, b, c, d ) => box( - 57.2 - d, a, - 57.2 - c, b );
export default {
	id: 'port-authority-bus-terminal', at: [ 40.756781, - 73.99108 ], heading: 28.9, pieces: [
		{ ring: [ [ - 57.2, - 60 ], [ 3.8, - 60 ], [ 19.7, - 50.6 ], [ 51.8, - 50.3 ], [ 52, - 57.6 ], [ 81.4, - 57.8 ], [ 81.4, 55.8 ], [ - 57.2, 55.8 ] ], y: [ 0, 36 ], style: 'mies', wall: '#7a5646', glass: 'smoke', floor: 5, bay: 4.2 },
		{ ring: box( - 57.2, - 190, 4, - 60 ), y: [ 0, 31 ], style: 'ribbon', wall: '#a39a8c', glass: 'smoke', floor: 5, bay: 6 },
		...truss( front, - 55.6, 9.5, 4 ), ...truss( front, 22, 79.8, 4 ),
		...truss( north, - 2, 54, 4 ), ...truss( south, - 2, 54, 4 ),
		{ ring: box( 24, 20, 60, 44 ), y: [ 36, 40.5 ], finish: 'stone', wall: '#6f5548' }, { ring: box( - 46, - 20, - 20, 6 ), y: [ 36, 39.5 ], finish: 'stone', wall: '#6f5548' },
	],
};
