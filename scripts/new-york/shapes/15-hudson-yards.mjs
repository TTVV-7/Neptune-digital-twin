import { box, loft } from '../shape.mjs';

// 15 Hudson Yards: a glass box at the foot that turns, floor by floor, into four round lobes at the top.
const X0 = - 28, X1 = 16, Z0 = - 14.2, Z1 = 14, X = ( X0 + X1 ) / 2, Z = ( Z0 + Z1 ) / 2, RX = 10.8, RZ = 7.7;
// (Each lobe a quarter of the plan: round it from one waist to the next, the odd corner of the box in its middle.)
const lobes = [ [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ], [ - 1, - 1 ] ].flatMap( ( [ sx, sz ] ) => {

	const cx = X + sx * ( X1 - X0 - 2 * RX ) / 2, cz = Z + sz * ( Z1 - Z0 - 2 * RZ ) / 2, mid = Math.atan2( sz, sx );
	return [ - 1.75, - 1.05, - 0.5, 0, 0.5, 1.05, 1.75 ].map( d => {

		const a = mid + d, q = [ cx + Math.cos( a ) * RX, cz + Math.sin( a ) * RZ ];
		// Where it starts from on the box.
		const b = Math.abs( d ) < 0.1 ? [ sx > 0 ? X1 : X0, sz > 0 ? Z1 : Z0 ]
			: Math.abs( Math.cos( a ) ) > Math.abs( Math.sin( a ) ) === ( Math.abs( d ) < 1.5 ) ? [ sx > 0 ? X1 : X0, q[ 1 ] ] : [ q[ 0 ], sz > 0 ? Z1 : Z0 ];
		return [ q, b ];

	} );

} );
const box_ = lobes.map( v => v[ 1 ] ), round_ = lobes.map( v => v[ 0 ] ), at = k => box_.map( ( q, i ) => [ q[ 0 ] + ( round_[ i ][ 0 ] - q[ 0 ] ) * k, q[ 1 ] + ( round_[ i ][ 1 ] - q[ 1 ] ) * k ] );
const glass = { style: 'glass_fins', wall: '#b9c4cb', glass: 'silver', floor: 3.7, bay: 2.8 };
export default {
	id: '15-hudson-yards', at: [ 40.753563, - 74.003203 ], heading: 29.6, pieces: [
		{ ring: box( - 44.9, - 13.6, - 27, 14 ), y: [ 0, 5.5 ], ...glass },
		{ ring: box( X0, Z0, X1, Z1 ), y: [ 0, 74 ], ...glass },
		...loft( [ [ at( 0 ), 74 ], [ at( 0.35 ), 148 ], [ at( 1 ), 259 ], [ at( 1 ), 278.6 ] ], glass ),
	],
};
