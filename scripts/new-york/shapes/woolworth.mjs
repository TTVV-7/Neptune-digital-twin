import { box, cut, loft, round, shrink, spire } from '../shape.mjs';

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
		// The tower, with a pier at each corner and two on each side.
		{ ring: tower( 14.9, 2 ), y: [ 0, 168 ], ...look },
		...corners( 13.5, 2.4 ).flatMap( r => [ { ring: r, y: [ 0, 173 ], ...stone, wall: cream }, spire( shrink( r, 1.1 ), 173, 183, copper ) ] ),
		...[ - 4.6, 4.6 ].flatMap( s => [ at( s - 0.7, 11, s + 0.7, 15.7 ), at( s - 0.7, - 15.7, s + 0.7, - 11 ), at( 11, s - 0.7, 15.7, s + 0.7 ), at( - 15.7, s - 0.7, - 11, s + 0.7 ) ] ).map( ring => ( { ring, y: [ 0, 170.5 ], ...stone, wall: cream } ) ),
		{ ring: tower( 15.4, 2 ), y: [ 168, 170 ], ...stone },
		{ ring: tower( 12.1, 2.5 ), y: [ 170, 192 ], ...look },
		{ ring: tower( 12.7, 2.6 ), y: [ 192, 194 ], ...stone },
		// The crown: turrets, the pyramid, its lantern and point.
		...corners( 10.6, 1.9 ).flatMap( r => [ { ring: r, y: [ 194, 206 ], ...stone }, spire( shrink( r, 1.2 ), 206, 218, copper ) ] ),
		...loft( [ [ tower( 11.2, 4.5 ), 194 ], [ tower( 9.8, 3.9 ), 202 ], [ tower( 2.8, 1.1 ), 227 ] ], copper ),
		{ ring: round( ...mid, 2.4, 2.4, 8 ), y: [ 227, 232 ], ...stone },
		spire( round( ...mid, 2.8, 2.8, 8 ), 232, 241.4, copper ),
		// The deep gabled door on Broadway.
		{ ring: box( 2, 12, 10.2, 15.8 ), y: [ 0, 10 ], finish: 'metal', wall: '#3a3026' },
		...[ 1.5, 9.4 ].map( x => ( { ring: box( x - 0.4, 12, x + 1.7, 16.8 ), y: [ 0, 13 ], ...stone } ) ),
		{ ring: box( 2, 12, 10.3, 16.5 ), y: [ 9, 15.5 ], top: [ [ 5.6, 12 ], [ 6.7, 12 ], [ 6.7, 16.5 ], [ 5.6, 16.5 ] ], ...stone },
	],
};
