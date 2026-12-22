import { loft, round, shrink } from '../shape.mjs';

// 111 Murray Street: a slim glass tower with soft corners, drawn in a little at its waist and flaring out like a
// vase at the top.
const n = 20, foot = round( 0, 0, 1, 1, n ).map( ( [ x, z ] ) => { const p = 0.42, f = v => Math.sign( v ) * Math.abs( v ) ** p; return [ 0.2 + f( x ) * 15.9, 1.6 + f( z ) * 16 ]; } );
const at = ( k, y ) => [ shrink( foot, k, [ 0.2, 1.6 ] ), y ];
export default {
	id: '111-murray', at: [ 40.715446, - 74.012756 ], heading: 24.5, pieces: loft( [ at( 1.04, 0 ), at( 0.98, 12 ), at( 0.95, 110 ), at( 0.97, 165 ), at( 1.04, 210 ), at( 1.16, 241.4 ) ], { style: 'glass_fins', wall: '#d5dde1', glass: 'sky', floor: 3.9, bay: 2.6 } ),
};
