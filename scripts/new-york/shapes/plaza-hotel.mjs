import { round } from '../shape.mjs';

// The Plaza Hotel's ten plain floors of white brick. (Its marble foot, and all from the belt of garlands up, a model:
// scripts/blender/new_york_uptown.py.)
const brick = { style: 'granite', wall: '#ebe6d9', glass: 'smoke', floor: 3.8, bay: 3.3 };
const ring = [ [ - 31.5, - 45.4 ], [ - 1.3, - 45.4 ], [ - 1.1, - 35.8 ], [ 18.9, - 35.8 ], [ 19.1, - 38.2 ], [ 30, - 38.2 ], [ 30, - 18.1 ], [ 28.2, - 18.1 ], [ 28.2, 13.7 ], [ 30, 13.7 ], [ 30, 33.4 ], [ 24, 37.4 ], [ 8.2, 37.4 ], [ 8.2, 35.2 ], [ - 11.9, 35.2 ], [ - 11.9, 37.4 ], [ - 29, 37.4 ], [ - 32.7, 33 ], [ - 32.7, 13.3 ], [ - 31.5, 13.3 ] ];
const turret = ( x, z ) => [ { ring: round( x, z, 2.8, 2.8, 10 ), y: [ 0, 16.9 ], ...brick }, { ring: round( x, z, 3.7, 3.7, 10 ), y: [ 16.9, 53.2 ], ...brick, bay: 1.95 } ];

// (What the marble hides, a little in from it: a piece must have something under it.)
const core = ring.map( ( [ x, z ] ) => [ x * 0.95, z * 0.965 ] );
export default {
	id: 'plaza-hotel', at: [ 40.76446, - 73.974415 ], heading: 28.5, pieces: [
		{ ring: core, y: [ 0, 16.9 ], ...brick }, { ring, y: [ 16.9, 53.2 ], ...brick }, ...turret( 26.6, 34.2 ), ...turret( - 29.6, 34.2 ),
	],
};
