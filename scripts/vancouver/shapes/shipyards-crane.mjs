import { box } from '../../new-york/shape.mjs';

// The Burrard Dry Dock's yellow crane, kept at The Shipyards: a black trestle, a yellow house and tall frame on it,
// and its long arm reaching up over the square. (Beside the new building, which stays as it's mapped.)
const yellow = { finish: 'metal', wall: '#f0c419', hang: true }, black = { finish: 'metal', wall: '#2e3033', hang: true };
const cx = - 32, cz = - 19;
// A beam from one point to another ([ x, z, up ]), thick wide.
const beam = ( [ x0, z0, a ], [ x1, z1, b ], thick, look ) => ( { ring: box( x0 - thick / 2, z0 - thick / 2, x0 + thick / 2, z0 + thick / 2 ), y: [ a, b ], top: box( x1 - thick / 2, z1 - thick / 2, x1 + thick / 2, z1 + thick / 2 ), ...look } );
const legs = [ [ - 3.6, - 3.6 ], [ 3.6, - 3.6 ], [ 3.6, 3.6 ], [ - 3.6, 3.6 ] ];
const at = ( x, z, y ) => [ cx + x, cz + z, y ];
const arm = [ [ 3.5, 0, 14.2 ], [ 31, 0, 33.5 ] ], along = k => arm[ 0 ].map( ( v, i ) => v + ( arm[ 1 ][ i ] - v ) * k );
export default {
	id: 'shipyards-crane', at: [ 49.309982, - 123.078826 ], heading: 34, own: true, pieces: [
		...legs.map( ( [ x, z ] ) => beam( at( x * 1.15, z * 1.15, 0 ), at( x * 0.8, z * 0.8, 11 ), 0.45, black ) ),
		...legs.flatMap( ( [ x, z ], i ) => { const [ u, v ] = legs[ ( i + 1 ) % 4 ]; return [ beam( at( x * 1.15, z * 1.15, 0.2 ), at( u * 0.98, v * 0.98, 5.5 ), 0.25, black ), beam( at( u * 1.15, v * 1.15, 0.2 ), at( x * 0.98, z * 0.98, 5.5 ), 0.25, black ), beam( at( x * 0.98, z * 0.98, 5.5 ), at( u * 0.8, v * 0.8, 10.9 ), 0.25, black ), beam( at( u * 0.98, v * 0.98, 5.5 ), at( x * 0.8, z * 0.8, 10.9 ), 0.25, black ) ]; } ),
		{ ring: box( cx - 3.6, cz - 3.6, cx + 3.6, cz + 3.6 ), y: [ 11, 12 ], ...black },
		{ ring: box( cx - 6.5, cz - 2.2, cx + 3.2, cz + 2.2 ), y: [ 12, 15.4 ], ...yellow }, { ring: box( cx + 3.2, cz + 0.4, cx + 5, cz + 2.2 ), y: [ 12.2, 14.6 ], ...yellow },
		beam( at( - 5.5, - 1.8, 15.4 ), at( - 2.6, 0, 23.4 ), 0.4, yellow ), beam( at( - 5.5, 1.8, 15.4 ), at( - 2.6, 0, 23.4 ), 0.4, yellow ), beam( at( 1.6, - 1.8, 15.4 ), at( - 2.6, 0, 23.4 ), 0.4, yellow ), beam( at( 1.6, 1.8, 15.4 ), at( - 2.6, 0, 23.4 ), 0.4, yellow ),
		// The arm: two long rails below, one above, laced together, and the rope that holds it up.
		...[ - 0.9, 0.9 ].map( z => beam( at( arm[ 0 ][ 0 ], z, arm[ 0 ][ 2 ] ), at( arm[ 1 ][ 0 ], z * 0.3, arm[ 1 ][ 2 ] ), 0.32, yellow ) ), beam( at( arm[ 0 ][ 0 ] - 0.6, 0, arm[ 0 ][ 2 ] + 1.6 ), at( arm[ 1 ][ 0 ] - 0.3, 0, arm[ 1 ][ 2 ] + 0.7 ), 0.3, yellow ),
		...Array.from( { length: 11 }, ( _, i ) => { const a = along( i / 11 ), b = along( ( i + 0.5 ) / 11 ), c = along( ( i + 1 ) / 11 ), w = 0.9 - 0.6 * i / 11; return [ beam( at( a[ 0 ], - w, a[ 2 ] ), at( b[ 0 ] - 0.4, 0, b[ 2 ] + 1.5 - i * 0.08 ), 0.16, yellow ), beam( at( a[ 0 ], w, a[ 2 ] ), at( c[ 0 ], - w, c[ 2 ] ), 0.16, yellow ) ]; } ).flat(),
		beam( at( - 2.6, 0, 23.3 ), at( arm[ 1 ][ 0 ] - 3, 0, arm[ 1 ][ 2 ] - 1 ), 0.1, black ),
	],
};
