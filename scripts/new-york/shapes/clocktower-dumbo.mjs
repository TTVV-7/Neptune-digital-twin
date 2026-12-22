import { box } from '../shape.mjs';

// The Clock Tower Building, 1 Main Street in Dumbo: a white concrete loft block with big windows and, out of its roof, a square
// tower with a round glass clock on each side.
const loft_ = { style: 'loft', wall: '#dcd8cd', floor: 3.9, bay: 5.6 }, stone = { finish: 'stone', wall: '#dcd8cd' };
const X = 4, Z = - 4, H = 6.6, Y = 70;
const clock = ( dx, dz ) => {

	const slab = ( w, thick ) => { const a = [ H - 0.3, H + thick ]; return dx ? ( dx > 0 ? box( X + a[ 0 ], Z - w, X + a[ 1 ], Z + w ) : box( X - a[ 1 ], Z - w, X - a[ 0 ], Z + w ) ) : ( dz > 0 ? box( X - w, Z + a[ 0 ], X + w, Z + a[ 1 ] ) : box( X - w, Z - a[ 1 ], X + w, Z - a[ 0 ] ) ); };
	const face = { finish: 'glow', wall: '#c9d0d0' }, hand = { finish: 'metal', wall: '#2e3032' };
	return [
		{ ring: slab( 1.25, 0.35 ), y: [ Y - 3, Y - 1.25 ], top: slab( 3, 0.35 ), ...face },
		{ ring: slab( 3, 0.35 ), y: [ Y - 1.25, Y + 1.25 ], ...face },
		{ ring: slab( 3, 0.35 ), y: [ Y + 1.25, Y + 3 ], top: slab( 1.25, 0.35 ), ...face },
		{ ring: slab( 0.2, 0.65 ), y: [ Y - 0.3, Y + 2.4 ], ...hand },
		{ ring: slab( 1.4, 0.65 ), y: [ Y - 0.2, Y + 0.18 ], ...hand },
	];

};
export default {
	id: 'clocktower-dumbo', at: [ 40.70352, - 73.990211 ], heading: 2.1, pieces: [
		{ ring: [ [ 24.9, 9.8 ], [ 20.4, 9.7 ], [ 20.4, 22.8 ], [ - 13.9, 23.1 ], [ - 14, 19.5 ], [ - 27.2, 19.5 ], [ - 27.4, - 22.5 ], [ 35.1, - 22.5 ], [ 35.1, 12.7 ], [ 24.9, 13 ] ], y: [ 0, 47 ], ...loft_ },
		{ ring: box( X - H, Z - H, X + H, Z + H ), y: [ 47, 64 ], ...loft_, bay: 4.4 },
		{ ring: box( X - H, Z - H, X + H, Z + H ), y: [ 64, 76 ], ...stone },
		...[ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ].flatMap( d => clock( ...d ) ),
		{ ring: box( X - 7.2, Z - 7.2, X + 7.2, Z + 7.2 ), y: [ 76, 77.4 ], ...stone },
		{ ring: box( X - 5.4, Z - 5.4, X + 5.4, Z + 5.4 ), y: [ 77.4, 81 ], style: 'glass_fins', wall: '#b9c2c4', glass: 'grey', floor: 3.6, bay: 2.7 },
	],
};
