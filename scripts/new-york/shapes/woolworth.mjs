import { box, cut, round } from '../shape.mjs';

// The Woolworth Building: a cream terracotta gothic tower standing at the front of a U-shaped base, its piers
// running unbroken from the pavement to a green copper pyramid with four pointed turrets round it.
const cream = '#e4dac6', pale = '#ebe3d2', green = '#7fa595';
const look = { style: 'gothic', wall: cream, floor: 3.9, bay: 3.6 }, stone = { finish: 'stone', wall: pale }, copper = { finish: 'ribs', wall: green };
// (Three more corners along Broadway keep the ring's middle off the light court.)
const base = d => [ [ 28.3 + d, - 43.2 - d ], [ 28.3 + d, 14.6 + d ], ...[ 17, 6, - 5 ].map( x => [ x, 14.6 + d ] ), [ - 15.9 - d, 14.6 + d ], [ - 15.9 - d, - 43.2 - d ], [ 0.1 + d, - 43.2 - d ], [ 0.1 + d, - 14.7 - d ], [ 11.8 - d, - 14.7 - d ], [ 11.8 - d, - 43.2 - d ] ];
const mid = [ 6.1, 0.5 ], tower = ( half, c ) => cut( mid[ 0 ] - half, mid[ 1 ] - half, mid[ 0 ] + half, mid[ 1 ] + half, c );
const at = ( x0, z0, x1, z1 ) => box( mid[ 0 ] + x0, mid[ 1 ] + z0, mid[ 0 ] + x1, mid[ 1 ] + z1 );
const corners = ( d, r, n = 8 ) => [ [ - d, - d ], [ d, - d ], [ d, d ], [ - d, d ] ].map( ( [ x, z ] ) => round( mid[ 0 ] + x, mid[ 1 ] + z, r, r, n ) );
export default {
	id: 'woolworth', at: [ 40.712341, - 74.008227 ], heading: 31.4, pieces: [
		// The base, its cornice and the steep copper roof on its wings.
		{ ring: base( 0 ), y: [ 0, 112 ], ...look },
		{ ring: base( 0.5 ), y: [ 112, 114.5 ], ...stone },
		{ ring: base( 0.2 ), y: [ 114.5, 122 ], top: base( - 2.8 ), ...copper },
		// The tower, with a pier at each corner and two on each side. (Its crown from the 46th floor and its front on Broadway: a model,
		// scripts/blender/new_york_civic.py.)
		{ ring: tower( 14.9, 2 ), y: [ 0, 181 ], ...look },
		...corners( 13.5, 2.4 ).map( r => ( { ring: r, y: [ 0, 179 ], ...stone, wall: cream } ) ),
		...[ - 4.6, 4.6 ].flatMap( s => [ at( s - 0.7, 11, s + 0.7, 15.7 ), at( s - 0.7, - 15.7, s + 0.7, - 11 ), at( 11, s - 0.7, 15.7, s + 0.7 ), at( - 15.7, s - 0.7, - 11, s + 0.7 ) ] ).map( ( ring, k ) => ( { ring, y: [ k % 4 ? 0 : 20, 178.5 ], ...stone, wall: cream } ) ),
	],
};
