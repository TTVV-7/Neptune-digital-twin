import { box, round } from '../shape.mjs';

// Tudor City's main towers: brown-red brick with pale stone at the foot and along the top, and a skyline of gables,
// corner turrets and points. Two twins (Tudor and Prospect Towers) and the taller Windsor Tower.
const brick = { style: 'prewar', wall: '#8d6f5f', glass: 'smoke', floor: 2.95, bay: 5 }, stone = { finish: 'stone', wall: '#d0c0a2' }, red = { finish: 'stone', wall: '#876554' }, slate = { finish: 'ribs', wall: '#6d857a' };
const point = ( x, z, y, tall, r = 0.6 ) => ( { ring: box( x - r, z - r, x + r, z + r ), y: [ y - 2, y + tall ], top: box( x - 0.12, z - 0.12, x + 0.12, z + 0.12 ), ...stone } );
const turret = ( x, z, from, to ) => [ { ring: round( x, z, 1.25, 1.25, 6 ), y: [ from, to ], ...red }, { ring: round( x, z, 1.5, 1.5, 6 ), y: [ to, to + 3.4 ], top: round( x, z, 0.1, 0.1, 6 ), ...stone } ];
// Seen from its park the twins are one long wall (z 8.5) with the middle higher; at the back three wings and two courts.
const twin = ( id, at, heading ) => ( { id, at, heading, pieces: [
	{ ring: box( - 30.2, 0.4, 30.2, 8.5 ), y: [ 0, 65 ], ...brick },
	...[ [ - 30.2, - 15.6 ], [ - 7.8, 7.7 ], [ 15.6, 30.2 ] ].map( ( [ a, b ] ) => ( { ring: box( a, - 8.7, b, 0.4 ), y: [ 0, 65 ], ...brick } ) ),
	{ ring: box( - 30.6, 0, 30.6, 8.9 ), y: [ 0, 5.2 ], style: 'gothic', wall: '#cdbda0', glass: 'smoke', floor: 5.2, bay: 4.6 },
	...[ [ - 30.6, - 15.2 ], [ - 8.2, 8.1 ], [ 15.2, 30.6 ] ].map( ( [ a, b ] ) => ( { ring: box( a, - 9.1, b, 0 ), y: [ 0, 5.2 ], style: 'gothic', wall: '#cdbda0', glass: 'smoke', floor: 5.2, bay: 4.6 } ) ),
	{ ring: box( - 30.5, 0.2, 30.5, 8.8 ), y: [ 55.6, 56.7 ], ...stone },
	{ ring: box( - 17.8, 1.4, 17.8, 8.3 ), y: [ 65, 69 ], ...brick },
	{ ring: box( - 7.9, - 8.6, 7.8, 8.6 ), y: [ 65, 73.8 ], ...brick },
	{ ring: box( - 8.2, - 0.8, 8.1, 7.6 ), y: [ 73.8, 80.4 ], top: box( - 6.4, 3.3, 6.3, 3.5 ), ...slate },
	...[ - 1, 1 ].map( s => ( { ring: box( s * 4.1 - 2.7, 3, s * 4.1 + 2.7, 9 ), y: [ 73, 78 ], top: box( s * 4.1 - 0.2, 3, s * 4.1 + 0.2, 9 ), ...stone } ) ),
	...[ - 13.4, 13.4 ].map( x => ( { ring: box( x - 3, 2, x + 3, 8.8 ), y: [ 68.4, 72.6 ], top: box( x - 0.2, 2, x + 0.2, 8.8 ), ...stone } ) ),
	...[ - 8, 7.9 ].flatMap( x => [ ...turret( x, 8.4, 62, 76.4 ), ...turret( x, - 8.4, 62, 75 ) ] ),
	...[ - 29.9, - 24, - 18.6, 18.6, 24, 29.9 ].map( x => point( x, 8.5, 65, 3.4 ) ), ...[ - 29.9, - 15.9, 15.9, 29.9 ].map( x => point( x, - 8.6, 65, 3.4 ) ),
] } );
export default [
	twin( 'tudor-tower', [ 40.748635, - 73.970507 ], 29 ),
	twin( 'prospect-tower', [ 40.749354, - 73.969982 ], 29.2 ),
	{ id: 'windsor-tower', at: [ 40.747982, - 73.970836 ], heading: 29.1, pieces: [
		{ ring: box( - 31.3, - 8.5, 28.1, 11.9 ), y: [ 0, 68 ], ...brick },
		...[ [ - 31.3, - 15.2 ], [ - 8.6, 6.9 ], [ 13.7, 28.1 ] ].map( ( [ a, b ] ) => ( { ring: box( a, - 17.9, b, - 8.5 ), y: [ 0, 65 ], ...brick } ) ),
		{ ring: box( - 31.7, - 8.6, 28.5, 12.3 ), y: [ 0, 5.4 ], style: 'gothic', wall: '#cdbda0', glass: 'smoke', floor: 5.4, bay: 4.6 },
		{ ring: box( - 31.6, - 8.2, 28.4, 12.2 ), y: [ 57.6, 58.8 ], ...stone },
		{ ring: box( - 16.6, - 7.6, 13.4, 11.3 ), y: [ 68, 76.8 ], ...brick },
		{ ring: box( - 9.6, - 5.6, 6.4, 9.6 ), y: [ 76.8, 86.6 ], ...brick },
		{ ring: box( - 9.9, - 5.9, 6.7, 9.9 ), y: [ 86.6, 87.8 ], ...stone },
		{ ring: box( - 7.6, - 3.6, 4.4, 7.6 ), y: [ 87.8, 92 ], top: box( - 4.6, 1.9, 1.4, 2.1 ), ...slate },
		// Pale stone shafts up the last floors, each ending in a point over the wall.
		...[ - 30.6, - 24, - 17.6, 14.4, 20.8, 27.4 ].map( x => point( x, 11.9, 62, 10.4, 0.7 ) ), ...[ - 16, - 9.4, - 1.6, 6.2, 12.8 ].map( x => point( x, 11.5, 70, 11.6, 0.7 ) ),
		...[ - 9.4, - 1.6, 6.2 ].flatMap( x => [ point( x, 9.8, 79, 12.4, 0.65 ), point( x, - 5.8, 79, 12.4, 0.65 ) ] ),
		...[ - 30.9, - 15.6, - 8.2, 6.5, 14.1, 27.7 ].map( x => point( x, - 17.8, 60, 8.6, 0.65 ) ),
	] },
];
