import { round, shrink, spire } from '../shape.mjs';

// The Federal Reserve Bank: a Florentine fortress filling its wedge of a block, tall barred arches at the foot, rough
// stone all the way up, a heavy cornice, a loggia set back over it, and a round turret where the wedge narrows.
const out = [ [ - 26.9, - 14.8 ], [ 15.5, - 26.9 ], [ 19.2, - 24.3 ], [ 19.2, 97.2 ], [ 18.2, 99.7 ], [ - 1.4, 108 ], [ - 3.3, 107 ] ];
// Drawn in d metres from every side.
const pull = ( ring, d ) => ring.map( ( q, i ) => {

	const n = ring.length, side = ( [ ax, az ], [ bx, bz ] ) => { const l = Math.hypot( bx - ax, bz - az ); return [ - ( bz - az ) / l, ( bx - ax ) / l ]; };
	const a = side( ring[ ( i + n - 1 ) % n ], q ), b = side( q, ring[ ( i + 1 ) % n ] ), k = d / ( 1 + a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] );
	return [ q[ 0 ] + ( a[ 0 ] + b[ 0 ] ) * k, q[ 1 ] + ( a[ 1 ] + b[ 1 ] ) * k ];

} );
const sand = '#c4b89f', stone = { finish: 'stone', wall: '#c8bda6' };
export default {
	id: 'ny-fed', at: [ 40.708646, - 74.008907 ], heading: 58.6, pieces: [
		{ ring: out, y: [ 0, 13 ], style: 'gothic', wall: '#bcb097', floor: 13, bay: 6.4 },
		{ ring: pull( out, 0.7 ), y: [ 13, 49 ], style: 'granite', wall: sand, floor: 4.2, bay: 3.9 },
		{ ring: pull( out, - 0.5 ), y: [ 49, 51 ], ...stone },
		{ ring: pull( out, 4 ), y: [ 51, 66 ], style: 'granite', wall: sand, floor: 4.2, bay: 3.9 },
		{ ring: pull( out, 3.2 ), y: [ 66, 68 ], ...stone },
		{ ring: pull( out, 3.6 ), y: [ 68, 77 ], top: pull( shrink( out, 0.98 ), 12.5 ), finish: 'ribs', wall: '#a89f8e' },
		{ ring: round( 1, 99.8, 6.2, 6.2, 12 ), y: [ 0, 57 ], style: 'granite', wall: sand, floor: 4.2, bay: 3.9 },
		spire( round( 1, 99.8, 6.8, 6.8, 12 ), 57, 63, { finish: 'ribs', wall: '#a89f8e' } ),
	],
};
