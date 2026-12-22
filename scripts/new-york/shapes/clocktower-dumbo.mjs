import { box } from '../shape.mjs';

// The Clock Tower Building, 1 Main Street in Dumbo: a white concrete loft block with big windows and, rising straight out of its
// river-side front, a square tower with a round glass clock on each side, a hipped roof and a glass lantern on that.
const wall = '#ece9df', loft_ = { style: 'loft', wall, floor: 3.9, bay: 5.7 }, stone = { finish: 'stone', wall };
const X = 3.8, Z = - 13.9, H = 8.9, Y = 66.3;
const foot = [ [ 24.9, 9.8 ], [ 20.4, 9.7 ], [ 20.4, 22.8 ], [ - 13.9, 23.1 ], [ - 14, 19.5 ], [ - 27.2, 19.5 ], [ - 27.4, - 22.5 ], [ - 5.4, - 22.5 ], [ - 5.4, - 23.2 ], [ 13, - 23.2 ], [ 13, - 22.5 ], [ 35.1, - 22.5 ], [ 35.1, 12.7 ], [ 24.9, 13 ] ];
const tower = r => box( X - r, Z - r, X + r, Z + r );
const clock = ( dx, dz ) => {

	const slab = ( w, thick ) => { const a = [ H - 0.3, H + thick ]; return dx ? ( dx > 0 ? box( X + a[ 0 ], Z - w, X + a[ 1 ], Z + w ) : box( X - a[ 1 ], Z - w, X - a[ 0 ], Z + w ) ) : ( dz > 0 ? box( X - w, Z + a[ 0 ], X + w, Z + a[ 1 ] ) : box( X - w, Z - a[ 1 ], X + w, Z - a[ 0 ] ) ); };
	const face = { finish: 'glow', wall: '#c9d0d0' }, hand = { finish: 'metal', wall: '#2e3032' };
	return [
		{ ring: slab( 1.1, 0.35 ), y: [ Y - 2.7, Y - 1.1 ], top: slab( 2.7, 0.35 ), ...face },
		{ ring: slab( 2.7, 0.35 ), y: [ Y - 1.1, Y + 1.1 ], ...face },
		{ ring: slab( 2.7, 0.35 ), y: [ Y + 1.1, Y + 2.7 ], top: slab( 1.1, 0.35 ), ...face },
		{ ring: slab( 0.2, 0.65 ), y: [ Y - 0.3, Y + 2.1 ], ...hand },
		{ ring: slab( 1.3, 0.65 ), y: [ Y - 0.2, Y + 0.18 ], ...hand },
	];

};
export default {
	id: 'clocktower-dumbo', at: [ 40.70352, - 73.990211 ], heading: 2.1, pieces: [
		{ ring: foot, y: [ 0, 7.5 ], style: 'gothic', wall, floor: 7.5, bay: 5.7 },
		{ ring: foot, y: [ 7.5, 50.4 ], ...loft_ },
		{ ring: foot.map( ( [ x, z ] ) => [ x + ( x > 4 ? 0.4 : - 0.4 ), z + ( z > 0 ? 0.4 : - 0.2 ) ] ), y: [ 50.4, 52.3 ], ...stone },
		{ ring: tower( H ), y: [ 50.4, 58.2 ], ...loft_, bay: 5.93 },
		{ ring: tower( H ), y: [ 58.2, 62.6 ], style: 'gothic', wall, floor: 4.4, bay: 5.93 },
		{ ring: tower( H ), y: [ 62.6, 69.6 ], ...stone },
		...[ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ].flatMap( d => clock( ...d ) ),
		{ ring: tower( H + 0.6 ), y: [ 69.6, 70.3 ], ...stone },
		{ ring: tower( H + 0.3 ), y: [ 70.3, 77 ], top: tower( 2.6 ), finish: 'stone', wall: '#7a736b' },
		{ ring: tower( 2.2 ), y: [ 77, 80.9 ], style: 'glass_fins', wall: '#7f8f8c', glass: 'grey', floor: 3.9, bay: 2.2 },
	],
};
