import { box, round } from '../shape.mjs';

// The James A. Farley Building, now Moynihan Train Hall, on Eighth Avenue: twenty Corinthian columns two
// blocks long at the top of a flight of steps, between two solid corner blocks. (The rest is the map's own.)
const stone = { finish: 'stone', wall: '#d9d1bf' }, wall = { style: 'civic', wall: '#d9d1bf', floor: 6.5, bay: 5.6 };
const FLOOR = 4.4, SPRING = 20.4, STEPS = 8, pieces = [
	// The platform and its steps down to the pavement.
	{ ring: box( - 45.4, 58, 45.4, 67 ), y: [ 0, FLOOR ], ...stone },
	...Array.from( { length: STEPS }, ( _, i ) => ( { ring: box( - 45.4, 66.8, 45.4, 74.4 - i * 0.95 ), y: [ i * FLOOR / ( STEPS + 1 ), ( i + 1 ) * FLOOR / ( STEPS + 1 ) ], ...stone, wall: i % 2 ? '#cfc7b5' : '#c4bca9' } ) ),
	// The corner blocks, each under a stepped stone cap.
	...[ - 51.4, 51.9 ].flatMap( x => [
		{ ring: box( x - 6.2, 57, x + 6.2, 67.6 ), y: [ 0, 26 ], ...wall },
		{ ring: box( x - 6.7, 57, x + 6.7, 68.1 ), y: [ 20.8, 22 ], ...stone },
		{ ring: box( x - 6.7, 57, x + 6.7, 68.1 ), y: [ 26, 27 ], ...stone },
		{ ring: box( x - 5, 56, x + 5, 66.4 ), y: [ 27, 31 ], top: box( x - 1.6, 59.6, x + 1.6, 62.8 ), ...stone },
	] ),
	// What the columns carry: the long carved band and the attic over it.
	{ ring: box( - 45.4, 63, 45.4, 66.6 ), y: [ SPRING, 24.4 ], ...stone },
	{ ring: box( - 45.4, 57, 45.4, 67.4 ), y: [ 24.4, 25.4 ], ...stone },
	{ ring: box( - 45.4, 57, 45.4, 66.2 ), y: [ 25.4, 28.4 ], ...stone },
];
for ( let i = 0; i < 20; i ++ ) {

	const x = - 42.75 + i * 4.5, z = 64.8;
	pieces.push( { ring: round( x, z, 0.85, 0.85, 8 ), y: [ FLOOR, SPRING - 1.7 ], top: round( x, z, 0.72, 0.72, 8 ), ...stone, wall: '#e2dac8' } );
	pieces.push( { ring: box( x - 0.62, z - 0.62, x + 0.62, z + 0.62 ), y: [ SPRING - 1.7, SPRING ], top: box( x - 1.1, z - 1.1, x + 1.1, z + 1.1 ), ...stone, wall: '#e2dac8' } );

}

export default { id: 'moynihan-train-hall', at: [ 40.751292, - 73.99532 ], heading: 28.9, own: true, pieces };
