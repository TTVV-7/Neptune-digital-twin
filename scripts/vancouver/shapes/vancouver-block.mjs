import { box, cut, dome } from '../../new-york/shape.mjs';

// The Vancouver Block (1912): cream terracotta on the brow of Granville Street, and its clock.
const cream = { style: 'heritage_stone', wall: '#ece8da', glass: 'smoke', floor: 3.6, bay: 2.9 }, trim = { finish: 'stone', wall: '#efe6d2' };
const ring = [ [ 11.6, 4.2 ], [ 7.8, 4.1 ], [ 7.2, 20.9 ], [ 11.1, 20.9 ], [ 11.2, 30.5 ], [ - 12.2, 30.5 ], [ - 12.3, 20.9 ], [ - 7.8, 20.9 ], [ - 7.7, 3.8 ], [ - 11.5, 3.8 ], [ - 11.3, - 7.8 ], [ 11.6, - 7.7 ] ];
const [ x0, z0, x1, z1 ] = [ - 4.6, - 4.4, 6, 6.2 ], cx = ( x0 + x1 ) / 2, cz = ( z0 + z1 ) / 2, face = { finish: 'glow', wall: '#f4ecd2' };
const eight = ( x, z, r, along ) => ( along ? [ [ x - r, z - 0.2 ], [ x + r, z - 0.2 ], [ x + r, z + 0.2 ], [ x - r, z + 0.2 ] ] : [ [ x - 0.2, z - r ], [ x + 0.2, z - r ], [ x + 0.2, z + r ], [ x - 0.2, z + r ] ] );
const clock = ( x, z, along ) => [ [ 62.6, 63.8, 1.7, 2.7 ], [ 63.8, 67, 2.7, 2.7 ], [ 67, 68.2, 2.7, 1.7 ] ].map( ( [ a, b, r, s ] ) => ( { ring: eight( x, z, r, along ), y: [ a, b ], top: eight( x, z, s, along ), ...face } ) );
export default {
	id: 'vancouver-block', at: [ 49.281916, - 123.118659 ], heading: 44.1, pieces: [
		{ ring, y: [ 0, 48 ], ...cream }, { ring, y: [ 48, 51 ], ...trim },
		{ ring: box( x0 - 1.4, z0 - 1.4, x1 + 1.4, z1 + 1.4 ), y: [ 51, 60 ], ...cream, floor: 4.5 }, { ring: cut( x0, z0, x1, z1, 1.4 ), y: [ 60, 70 ], ...trim },
		...clock( cx, z0 - 0.1, true ), ...clock( cx, z1 + 0.1, true ), ...clock( x0 - 0.1, cz, false ), ...clock( x1 + 0.1, cz, false ),
		{ ring: cut( x0 - 0.7, z0 - 0.7, x1 + 0.7, z1 + 0.7, 1.6 ), y: [ 70, 71.2 ], ...trim }, ...dome( cut( x0 + 1, z0 + 1, x1 - 1, z1 - 1, 2.4 ), 71.2, 4, trim, 4 ),
	],
};
