import { box, cut, shrink } from '../shape.mjs';

// Park Avenue Tower (65 East 55th Street): a brown granite and glass shaft with its corners cut, leaning in very
// slightly, under a stepped pyramid of glass that ends in an open steel frame.
const bands = { style: 'ribbon', wall: '#8c7d75', glass: 'smoke', floor: 4.05, bay: 4.4 }, steel = { finish: 'stone', wall: '#b5aca5' };
const shaft = cut( - 13.6, - 17, 22.1, 16.8, 5 ), at = [ 4.3, - 0.1 ], in_ = k => shrink( shaft, k, at );
// (The frame: four legs that meet.)
const legs = box( - 1.4, - 5.8, 10, 5.6 ).map( ( [ x, z ] ) => ( { ring: box( x - 0.5, z - 0.5, x + 0.5, z + 0.5 ), y: [ 163, 175 ], top: box( at[ 0 ] - 0.3 + ( x - at[ 0 ] ) * 0.05, at[ 1 ] - 0.3 + ( z - at[ 1 ] ) * 0.05, at[ 0 ] + 0.3 + ( x - at[ 0 ] ) * 0.05, at[ 1 ] + 0.3 + ( z - at[ 1 ] ) * 0.05 ), ...steel } ) );
export default {
	id: 'park-avenue-tower', at: [ 40.760944, - 73.972087 ], heading: 28.6, pieces: [
		{ ring: [ [ 24.3, - 16.6 ], [ 24.3, 21.4 ], [ 6, 21.5 ], [ 6, 16.4 ], [ - 8.4, 16.6 ], [ - 8.4, 20.7 ], [ - 22.1, 20.6 ], [ - 22.1, - 22.5 ], [ - 6.4, - 22.5 ], [ - 6.4, - 16.8 ] ], y: [ 0, 12.2 ], ...bands },
		{ ring: [ [ 24.2, - 16.5 ], [ 24.2, 21.2 ], [ 6, 21.3 ], [ 6, 16.3 ], [ - 13.4, 16.4 ], [ - 13.4, - 17 ] ], y: [ 12.2, 40.5 ], ...bands },
		{ ring: in_( 1.03 ), y: [ 40.5, 150 ], top: in_( 0.97 ), ...bands },
		{ ring: in_( 0.92 ), y: [ 150, 154 ], top: in_( 0.82 ), ...bands },
		{ ring: in_( 0.78 ), y: [ 154, 158 ], top: in_( 0.66 ), ...bands },
		{ ring: in_( 0.62 ), y: [ 158, 163 ], top: in_( 0.46 ), ...bands },
		...legs,
	],
};
