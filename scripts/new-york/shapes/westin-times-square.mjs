import { box, loft } from '../shape.mjs';

// The Westin New York at Times Square: a tower split in two by a curved line of light that runs the whole
// way up, copper brown on the east and blue on the west, the blue half higher with a slanted top; a coloured base.
const blue = { style: 'glass_blue', wall: '#5f7690', glass: 'deep', floor: 3.3, bay: 3.6 }, brown = { style: 'piers_glass', wall: '#6d4739', glass: 'bronze', floor: 3.3, bay: 2.9 };
const S = - 6.3, N = 23.7, line = [ [ 0, - 6.5 ], [ 60, - 6 ], [ 90, - 4.2 ], [ 115, - 1.6 ], [ 135, 1.4 ], [ 146, 3.6 ] ];	// (how high, and where the split is there)
const beam = x => loft( [ ...line, [ 152, 4.6 ] ].slice( 1 ).map( ( [ y, z ] ) => [ box( x - 1.4, z - 0.45, x + 1.4, z + 0.45 ), y ] ), { finish: 'glow', wall: '#f3efe2' } );
export default {
	id: 'westin-times-square', at: [ 40.757476, - 73.98909 ], heading: 29, pieces: [
		{ ring: box( - 36.8, - 23, 0, 19.9 ), y: [ 0, 20 ], style: 'glass_fins', wall: '#b7a45e', glass: 'teal', floor: 5, bay: 3 },
		{ ring: box( - 31.2, - 22.6, 5.2, 19.6 ), y: [ 0, 55 ], style: 'granite', wall: '#c2ac6c', glass: 'teal', floor: 3.4, bay: 3.2 },
		{ ring: box( - 7.1, - 22.9, 24.6, 29.8 ), y: [ 0, 24 ], style: 'glass_fins', wall: '#8b7f9c', glass: 'blue', floor: 5, bay: 3 },
		...loft( line.map( ( [ y, z ] ) => [ box( S, - 20.4, N, z ), y ] ), blue ), ...loft( line.map( ( [ y, z ] ) => [ box( S, z, N, 16.9 ), y ] ), brown ),
		{ ring: box( S, - 20.4, N, 3.6 ), y: [ 146, 162 ], top: [ [ S, 3.6 ], [ N, 3.6 ], [ N, 3.6 ], [ S, 3.6 ] ], ...blue },
		...beam( S ), ...beam( N ),
		{ ring: box( 0, 7, 18, 14 ), y: [ 146, 149 ], finish: 'metal', wall: '#6d5c55' },
	],
};
