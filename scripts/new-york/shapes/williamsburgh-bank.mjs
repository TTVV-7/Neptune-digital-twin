import { box, cut, dome, round, stack } from '../shape.mjs';

// The Williamsburgh Savings Bank Tower, 1 Hanson Place: buff brick over a stone bank hall with tall round-headed windows, stepping
// back to a narrow tower with a clock on each of its four sides and a gilded dome on top.
const brick = { style: 'granite', wall: '#cfb491', floor: 3.5, bay: 2.9 }, stone = { finish: 'stone', wall: '#d2c4a8' };
const X = - 2, Z = - 2.2, H = 5.9, Y = 128;
// A clock on a wall of the tower: a lit disc of three slabs, eight-sided, and its two hands. dir: which side.
const clock = ( dx, dz ) => {

	const at = H + 0.1, slab = ( w, thick ) => { const a = [ at - 0.3, at + thick ]; return dx ? ( dx > 0 ? box( X + a[ 0 ], Z - w, X + a[ 1 ], Z + w ) : box( X - a[ 1 ], Z - w, X - a[ 0 ], Z + w ) ) : ( dz > 0 ? box( X - w, Z + a[ 0 ], X + w, Z + a[ 1 ] ) : box( X - w, Z - a[ 1 ], X + w, Z - a[ 0 ] ) ); };
	const face = { finish: 'glow', wall: '#ece3cc' }, hand = { finish: 'metal', wall: '#6b2f27' };
	return [
		{ ring: slab( 1.75, 0.3 ), y: [ Y - 4.2, Y - 1.75 ], top: slab( 4.2, 0.3 ), ...face },
		{ ring: slab( 4.2, 0.3 ), y: [ Y - 1.75, Y + 1.75 ], ...face },
		{ ring: slab( 4.2, 0.3 ), y: [ Y + 1.75, Y + 4.2 ], top: slab( 1.75, 0.3 ), ...face },
		{ ring: slab( 0.22, 0.6 ), y: [ Y - 0.4, Y + 3.3 ], ...hand },
		{ ring: slab( 1.9, 0.6 ), y: [ Y - 0.25, Y + 0.2 ], ...hand },
	];

};
export default {
	id: 'williamsburgh-bank', at: [ 40.685476, - 73.977715 ], heading: 83.2, pieces: [
		{ ring: box( - 14.2, - 34.3, 14.6, 26.1 ), y: [ 0, 6 ], ...brick, wall: '#b9a592', floor: 6, bay: 4.6 },
		{ ring: box( - 13.9, - 34, 14.3, 25.8 ), y: [ 6, 24 ], style: 'gothic', wall: '#d2c4a8', floor: 18, bay: 9.6 },
		{ ring: box( - 14.2, - 34.3, 14.6, 26.1 ), y: [ 24, 25.4 ], ...stone },
		...stack( [ [ box( - 13.6, - 33.6, 10, 25.4 ), 60 ], [ box( - 12.4, - 31.6, 9, 24 ), 70 ], [ box( - 10.4, - 28, 7.8, 20.6 ), 85 ], [ cut( - 10.2, - 15.4, 6.2, 10.8, 2.4 ), 110 ], [ cut( - 9.2, - 12, 5.2, 7.6, 2.4 ), 117 ] ], brick, 25.4 ),
		{ ring: box( X - H, Z - H, X + H, Z + H ), y: [ 117, 138 ], ...stone },
		...[ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ].flatMap( d => clock( ...d ) ),
		{ ring: box( X - 6.4, Z - 6.4, X + 6.4, Z + 6.4 ), y: [ 138, 139.4 ], ...stone },
		{ ring: cut( X - 5.4, Z - 5.4, X + 5.4, Z + 5.4, 3 ), y: [ 139.4, 145 ], style: 'gothic', wall: '#d2c4a8', floor: 5.6, bay: 3.6 },
		...dome( round( X, Z, 5, 5, 12 ), 145, 7.6, { finish: 'ribs', wall: '#c2a55a' }, 4 ),
		{ ring: round( X, Z, 0.8, 0.8, 6 ), y: [ 152.4, 156 ], top: round( X, Z, 0.2, 0.2, 6 ), finish: 'metal', wall: '#c2a55a' },
	],
};
