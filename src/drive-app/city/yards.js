// The fronts of businesses that keep their goods outdoors, and the goods themselves (trade-plan.js says which business, where, and where each
// piece has room): garden centres, home and lumber stores, tool and truck rental, boat, camper and motorbike dealers; and two that share
// a building, the brewery with its tanks and tables and the day care with its fenced play yard.
const WHITE = 0xf1f1ec, W = WHITE, CREAM = 0xf3ecd9, DARK = 0x1b1d20, STEEL = 0xb9bec0, PALE = 0x8699a1, WARM = 0x9d927a, TIMBER = 0xa5743f, DEEP = 0x7c5329, TYRE = 0x1a1b1d, GLASS = 0x3a4d58, BULB = 0xffdf9a, YELLOW = 0xe7b92a, CLAY = 0xb5623c, PINE = 0xd9b77e;
const BRIGHT = [ 0xd8492f, 0xe8a12c, 0x2f7fb8, 0x3f9a63, 0x8a4f9e, 0x1f9aa0 ], BLOOM = [ 0xd94f70, 0xf0c23a, 0xe9e6ee, 0x9a5fc0, 0xe8743a, 0xd8324a ], LEAF = [ 0x3f6b35, 0x4a7a3d, 0x568a48, 0x5d8f3a ], HULL = [ 0xf3f4f2, 0x24476e, 0xf3f4f2, 0x8f1f24, 0xe9e4d4, 0x1f5f66 ];
export const YARDS = {
	depot: [ 0xb4551a, 0x1d4f8c, 0x9c2320, 0x1f6b45 ], nursery: [ 0x2d6a3e, 0x4a5f2c ], rental: [ 0xb4551a, 0x1d4f8c, 0x2b2d30, 0x9c2320 ], craft: [ 0x1d4f6e, 0x2b2d30, 0x7a2318 ], brew: [ 0x2b2d30, 0x6e3a1a, 0x27425e ], child: [ 0x1d6a8a, 0x2d6a3e, 0x8a4f9e, 0xa8481f ],
	foodtruck: [ 0xb8322a, 0x1f7a80, 0xc4631a, 0x2d6a3e, 0x27425e, 0x8a3b6e ], stalls: [ 0x2d6a3e, 0x27425e ],
};

// Round things, [ [ radius, height ] ... ] up from y, about x, z.
const turned = ( into, x, z, y, shape, hexOf, N = 8 ) => { for ( let i = 0; i + 1 < shape.length; i ++ ) for ( let k = 0; k < N; k ++ ) { const a = k / N * Math.PI * 2, b = ( k + 1 ) / N * Math.PI * 2, m = ( a + b ) / 2, p = ( t, [ r, h ] ) => [ x + Math.cos( t ) * r, y + h, z + Math.sin( t ) * r ]; into.quad( p( a, shape[ i ] ), p( b, shape[ i ] ), p( b, shape[ i + 1 ] ), p( a, shape[ i + 1 ] ), [ Math.cos( m ), ( shape[ i ][ 0 ] - shape[ i + 1 ][ 0 ] ) / ( Math.abs( shape[ i + 1 ][ 1 ] - shape[ i ][ 1 ] ) + 0.01 ) * 0.5, Math.sin( m ) ], hexOf( i ) ); } };
const wheel = ( h, x, y, z, r, wide = 0.22 ) => { const N = 10, p = ( k, s ) => [ x + s * wide / 2, y + Math.cos( k / N * Math.PI * 2 ) * r, z + Math.sin( k / N * Math.PI * 2 ) * r ]; for ( let k = 0; k < N; k ++ ) { const m = ( k + 0.5 ) / N * Math.PI * 2; h.quad( p( k, - 1 ), p( k, 1 ), p( k + 1, 1 ), p( k + 1, - 1 ), [ 0, Math.cos( m ), Math.sin( m ) ], TYRE ); } for ( const s of [ - 1, 1 ] ) { const hub = k => { const q = p( k, s ); return [ q[ 0 ] + s * 0.012, y + ( q[ 1 ] - y ) * 0.56, z + ( q[ 2 ] - z ) * 0.56 ]; }; for ( let k = 0; k < N; k += 2 ) { h.quad( [ x + s * wide / 2, y, z ], p( k, s ), p( k + 1, s ), p( k + 2, s ), [ s, 0, 0 ], TYRE ); h.quad( [ x + s * ( wide / 2 + 0.012 ), y, z ], hub( k ), hub( k + 1 ), hub( k + 2 ), [ s, 0, 0 ], STEEL ); } } };
const bush = ( h, x, y, z, r, hex ) => turned( h, x, z, y, [ [ r * 0.5, 0 ], [ r, r * 0.7 ], [ r * 0.75, r * 1.4 ], [ 0.02, r * 1.8 ] ], i => i ? hex : LEAF[ 0 ], 6 );
// A loop of cross-sections along z: each [ z, [ [ x, y ] ... ] ], joined.
const skin = ( h, rings, hexOf ) => { for ( let i = 0; i + 1 < rings.length; i ++ ) { const [ z0, a ] = rings[ i ], [ z1, b ] = rings[ i + 1 ]; for ( let k = 0; k + 1 < a.length; k ++ ) { const dx = a[ k + 1 ][ 0 ] - a[ k ][ 0 ], dy = a[ k + 1 ][ 1 ] - a[ k ][ 1 ]; h.quad( [ ...a[ k ], z0 ], [ ...a[ k + 1 ], z0 ], [ ...b[ k + 1 ], z1 ], [ ...b[ k ], z1 ], [ dy, - dx, 0.001 ], hexOf( k, i ) ); } } };

// Each piece stands about its own middle, longest front to back (z), its front toward +z. n: which of its kind.
const PIECE = {
	// A bench of plants in flower; a row of young trees in tubs; pots, a pallet of sacks, a stack of timber, a garden shed.
	table( h, n ) { h.box( - 1.35, 1.35, 0.68, 0.76, - 0.62, 0.62, TIMBER ); for ( const x of [ - 1.2, 1.2 ] ) for ( const z of [ - 0.5, 0.5 ] ) h.box( x - 0.05, x + 0.05, - 0.2, 0.68, z - 0.05, z + 0.05, DEEP ); for ( let i = 0; i < 5; i ++ ) for ( let j = 0; j < 2; j ++ ) { const x = - 1.06 + i * 0.53, z = - 0.3 + j * 0.6, y = 0.95 + ( ( n + i * 3 + j ) % 3 ) * 0.07; h.box( x - 0.22, x + 0.22, 0.76, y, z - 0.24, z + 0.24, LEAF[ ( i + j ) % 4 ] ); if ( ( n + i + j ) % 6 ) h.box( x - 0.17, x + 0.17, y, y + 0.08, z - 0.19, z + 0.19, BLOOM[ ( n + ( i >> 1 ) ) % 6 ] ); } },
	trees( h, n ) { for ( const x of [ - 1.05, 0, 1.05 ] ) { const t = 1.9 + ( ( n + x * 7 | 0 ) & 3 ) * 0.18; turned( h, x, 0, 0, [ [ 0.24, - 0.15 ], [ 0.31, 0.42 ], [ 0.02, 0.42 ] ], i => i ? 0x4a3626 : n % 3 ? DARK : CLAY ); h.box( x - 0.035, x + 0.035, 0.4, t, - 0.035, 0.035, DEEP ); if ( n % 2 ) turned( h, x, 0, 0.5, [ [ 0.42, 0.1 ], [ 0.34, 0.9 ], [ 0.03, 2 ] ], i => LEAF[ i ], 7 ); else { bush( h, x, t - 0.75, 0, 0.5, LEAF[ 1 + n % 3 ] ); } } },
	pots( h, n ) { for ( let i = 0; i < 5; i ++ ) { const x = - 1.1 + i * 0.55, z = ( i % 2 ) * 0.5 - 0.25, s = 0.8 + ( ( n + i ) % 3 ) * 0.25; turned( h, x, z, 0, [ [ 0.15 * s, - 0.1 ], [ 0.27 * s, 0.38 * s ], [ 0.3 * s, 0.46 * s ], [ 0.2 * s, 0.44 * s ] ], k => k === 2 ? 0x4a3626 : [ CLAY, 0x35557a, 0x8f8b82 ][ ( n + i ) % 3 ] ); } },
	sacks( h, n ) { const hex = [ 0x3f6b35, 0xc4622d, 0x6b4a2e, 0x35557a ][ n % 4 ]; h.box( - 0.62, 0.62, - 0.1, 0.13, - 0.52, 0.52, PINE ); for ( let r = 0; r < 5; r ++ ) for ( const s of [ - 1, 1 ] ) { const q = r % 2 ? 0.02 : 0; h.box( s * 0.3 - 0.28 + q, s * 0.3 + 0.28 + q, 0.14 + r * 0.16, 0.28 + r * 0.16, - 0.48, 0.48, hex ); h.box( s * 0.3 - 0.2 + q, s * 0.3 + 0.2 + q, 0.16 + r * 0.16, 0.26 + r * 0.16, 0.48, 0.49, CREAM ); } },
	timber( h, n ) { for ( const x of [ - 1.2, 1.2 ] ) { h.box( x - 0.06, x + 0.06, - 0.2, 2.3, - 0.66, - 0.54, 0xb4551a ); h.box( x - 0.06, x + 0.06, - 0.1, 0.06, - 0.6, 0.6, 0xb4551a ); for ( const y of [ 0.75, 1.45 ] ) h.box( x - 0.05, x + 0.05, y - 0.08, y, - 0.6, 0.5, 0xb4551a ); } for ( let r = 0; r < 3; r ++ ) for ( let k = 0; k < 4; k ++ ) { const y = [ 0.06, 0.75, 1.45 ][ r ], z = - 0.5 + k * 0.25, t = 0.26 + ( ( n + k * 3 + r ) % 3 ) * 0.08; h.box( - 1.6, 1.6, y, y + t, z, z + 0.22, [ PINE, 0xc9a36a, 0xe0c590, 0x9a7a4a ][ ( k + r + n ) % 4 ] ); } },
	shed( h, n ) { const c = [ 0x8a4b38, 0x6f8a9a, 0xb59a6a, 0x5f7a5a ][ n % 4 ]; h.box( - 1.2, 1.2, - 0.15, 1.9, - 1, 1, c ); for ( const s of [ - 1, 1 ] ) { h.quad( [ s * 1.38, 1.8, - 1.2 ], [ s * 1.38, 1.8, 1.2 ], [ 0, 2.55, 1.2 ], [ 0, 2.55, - 1.2 ], [ s * 0.7, 1, 0 ], 0x4a4d50 ); h.quad( [ - 1.2, 1.9, s ], [ 1.2, 1.9, s ], [ 0, 2.55, s ], [ 0, 2.55, s ], [ 0, 0, s ], c ); } h.box( - 0.55, 0.55, 0.02, 1.7, 1, 1.05, WHITE ); h.box( - 0.02, 0.02, 0.02, 1.7, 1.05, 1.07, c ); for ( const x of [ - 0.86, 0.86 ] ) h.box( x - 0.17, x + 0.17, 1, 1.5, 1, 1.03, GLASS ); },
	// A scissor lift, a small digger, a box truck, a lamp tower on its trailer.
	lift( h, n ) { const c = [ 0xd8641c, 0x2b62b0, YELLOW ][ n % 3 ], up = 1 + ( n % 4 ) * 0.5; h.box( - 0.55, 0.55, 0.25, 0.75, - 1.15, 1.15, c ); for ( const x of [ - 0.5, 0.5 ] ) for ( const z of [ - 0.8, 0.8 ] ) wheel( h, x, 0.25, z, 0.25, 0.16 ); for ( let k = 0; k < 3; k ++ ) for ( const x of [ - 0.4, 0.4 ] ) { const y = 0.75 + k * up / 3, t = y + up / 3; h.beam( [ x, y, - 0.95 ], [ x, t, 0.95 ], 0.05, 0.1, STEEL ); h.beam( [ x, y, 0.95 ], [ x, t, - 0.95 ], 0.05, 0.1, STEEL ); } const y = 0.75 + up; h.box( - 0.55, 0.55, y, y + 0.12, - 1.2, 1.2, DARK ); for ( const r of [ 0.55, 1.05 ] ) { for ( const x of [ - 0.53, 0.53 ] ) h.box( x - 0.02, x + 0.02, y + r, y + r + 0.05, - 1.2, 1.2, c ); for ( const z of [ - 1.18, 1.18 ] ) h.box( - 0.55, 0.55, y + r, y + r + 0.05, z - 0.02, z + 0.02, c ); } for ( const x of [ - 0.53, 0.53 ] ) for ( const z of [ - 1.18, 0, 1.18 ] ) h.box( x - 0.02, x + 0.02, y, y + 1.1, z - 0.02, z + 0.02, c ); },
	digger( h, n ) { const c = n % 2 ? YELLOW : 0xd8641c; for ( const x of [ - 0.62, 0.62 ] ) { h.box( x - 0.16, x + 0.16, 0.06, 0.5, - 0.95, 0.95, TYRE ); h.box( x - 0.17, x + 0.17, 0.17, 0.39, - 0.75, 0.75, 0x55585a ); } h.box( - 0.3, 0.3, 0.3, 0.6, - 0.5, 0.5, DARK ); h.box( - 0.72, 0.72, 0.6, 1.2, - 1.05, 0.45, c ); h.box( - 0.7, 0.1, 1.2, 2.25, - 0.5, 0.45, GLASS ); h.box( - 0.74, 0.14, 2.25, 2.35, - 0.56, 0.52, c ); for ( const x of [ - 0.7, 0.1 ] ) for ( const z of [ - 0.5, 0.45 ] ) h.box( x - 0.04, x + 0.04, 1.2, 2.25, z - 0.04, z + 0.04, c ); h.beam( [ 0.38, 0.95, 0.4 ], [ 0.38, 2.5, 1.35 ], 0.2, 0.26, c ); h.beam( [ 0.38, 2.5, 1.3 ], [ 0.38, 0.95, 2.35 ], 0.17, 0.22, c ); h.beam( [ 0.38, 1.3, 0.65 ], [ 0.38, 2, 1.35 ], 0.08, 0.08, STEEL ); h.box( 0.1, 0.66, 0.15, 0.85, 2.05, 2.45, 0x55585a ); h.box( - 0.7, 0.7, 0.1, 0.42, 1.1, 1.18, c ); },
	truck( h, n ) { const c = [ 0xb4551a, 0x1d4f8c, 0x9c2320, 0x2d6a3e ][ n % 4 ]; h.box( - 1, 1, 0.75, 0.95, - 3.1, 2.4, DARK ); h.box( - 1.1, 1.1, 0.95, 3.05, - 3.1, 0.95, WHITE ); h.box( - 1.115, 1.115, 1.25, 1.75, - 3, 0.85, c ); h.box( - 0.95, 0.95, 1.05, 2.95, - 3.12, - 3.1, STEEL ); h.box( - 0.95, 0.95, 0.5, 1.45, 1.05, 2.75, WHITE ); skin( h, [ [ 1.05, [ [ - 0.92, 1.45 ], [ - 0.8, 2.15 ], [ 0.8, 2.15 ], [ 0.92, 1.45 ] ] ], [ 1.75, [ [ - 0.92, 1.45 ], [ - 0.8, 2.15 ], [ 0.8, 2.15 ], [ 0.92, 1.45 ] ] ] ].map( ( [ z, r ] ) => [ z, r.toReversed() ] ), k => k === 1 ? WHITE : GLASS ); h.quad( [ - 0.92, 1.45, 2.15 ], [ 0.92, 1.45, 2.15 ], [ 0.8, 2.15, 1.75 ], [ - 0.8, 2.15, 1.75 ], [ 0, 0.4, 1 ], GLASS ); for ( const s of [ - 1, 1 ] ) { h.quad( [ s * 0.92, 1.45, 1.75 ], [ s * 0.92, 1.45, 2.15 ], [ s * 0.8, 2.15, 1.75 ], [ s * 0.8, 2.15, 1.75 ], [ s, 0, 0 ], WHITE ); h.box( s * 0.68 - 0.17, s * 0.68 + 0.17, 0.85, 1.08, 2.75, 2.78, CREAM ); for ( const z of [ - 2, 2 ] ) wheel( h, s * 0.86, 0.42, z, 0.42, 0.26 ); } h.box( - 0.45, 0.45, 0.8, 1.1, 2.75, 2.77, DARK ); h.box( - 1, 1, 0.42, 0.62, 2.7, 2.86, 0x55585a ); },
	tower( h, n ) { h.box( - 0.55, 0.55, 0.5, 1.35, - 0.9, 0.7, n % 2 ? YELLOW : 0x2b62b0 ); for ( const s of [ - 1, 1 ] ) wheel( h, s * 0.66, 0.32, - 0.1, 0.32, 0.18 ); h.beam( [ 0, 0.5, 0.6 ], [ 0, 0.45, 1.9 ], 0.1, 0.1, DARK ); h.box( - 0.07, 0.07, 1.3, 4.1, - 0.57, - 0.43, STEEL ); h.box( - 0.7, 0.7, 4, 4.08, - 0.55, - 0.45, STEEL ); for ( const x of [ - 0.55, - 0.18, 0.18, 0.55 ] ) h.box( x - 0.15, x + 0.15, 4.05, 4.32, - 0.5, - 0.34, CREAM ); },
	// A speedboat on its trailer; a camper to tow; a row of three motorbikes.
	boat( h, n ) {

		const c = HULL[ n % 6 ], big = 0.9 + ( n % 3 ) * 0.1, K = [ [ - 2.7, 1, 0.35, 1 ], [ - 1, 1.05, 0.2, 1.02 ], [ 0.9, 0.98, 0.2, 1.08 ], [ 2.1, 0.62, 0.45, 1.18 ], [ 3, 0.04, 0.95, 1.3 ] ].map( ( [ z, w, lo, hi ] ) => [ z * big, [ [ w, hi ], [ w * 0.82, lo + 0.28 ], [ 0, lo ], [ - w * 0.82, lo + 0.28 ], [ - w, hi ] ].map( ( [ x, y ] ) => [ x * big, y * big + 0.28 ] ) ] );
		skin( h, K.map( ( [ z, r ] ) => [ z, r.toReversed() ] ), k => k === 0 || k === 3 ? c : WHITE );
		for ( let i = 0; i + 1 < K.length; i ++ ) { const [ z0, a ] = K[ i ], [ z1, b ] = K[ i + 1 ], drop = i < 2 ? 0.28 : 0.02; h.quad( [ a[ 0 ][ 0 ], a[ 0 ][ 1 ] - drop, z0 ], [ a[ 4 ][ 0 ], a[ 4 ][ 1 ] - drop, z0 ], [ b[ 4 ][ 0 ], b[ 4 ][ 1 ] - drop, z1 ], [ b[ 0 ][ 0 ], b[ 0 ][ 1 ] - drop, z1 ], [ 0, 1, 0 ], i < 2 ? 0xcfc6b2 : WHITE ); }
		const t = K[ 0 ][ 1 ], z = K[ 0 ][ 0 ], y = t[ 0 ][ 1 ]; h.quad( [ t[ 0 ][ 0 ], y, z ], [ t[ 1 ][ 0 ], t[ 1 ][ 1 ], z ], [ t[ 3 ][ 0 ], t[ 3 ][ 1 ], z ], [ t[ 4 ][ 0 ], y, z ], [ 0, 0, - 1 ], c );
		h.box( - 0.2, 0.2, y - 0.1, y + 0.5, z - 0.4, z + 0.12, DARK ); h.box( - 0.07, 0.07, y - 0.85, y - 0.1, z - 0.3, z - 0.02, DARK );
		for ( const s of [ - 1, 1 ] ) { h.box( s * 0.42 - 0.24, s * 0.42 + 0.24, y - 0.25, y + 0.32, - 1.1, - 0.5, 0xded6c4 ); h.quad( [ s * 0.85, y, 0.1 ], [ 0, y, 0.75 ], [ 0, y + 0.42, 0.35 ], [ s * 0.75, y + 0.42, - 0.15 ], [ s, 0.3, 1 ], GLASS ); h.box( s * 0.5 - 0.06, s * 0.5 + 0.06, 0.4, 0.68, - 2.2, 0.7, DARK ); wheel( h, s * 1.02, 0.32, - 0.7, 0.32, 0.2 ); h.beam( [ s * 0.6, 0.38, - 2.3 ], [ s * 0.5, 0.38, 1 ], 0.08, 0.1, STEEL ); h.beam( [ s * 0.5, 0.38, 1 ], [ 0, 0.4, 3 ], 0.08, 0.1, STEEL ); }
		h.box( - 1, 1, 0.3, 0.38, - 0.76, - 0.64, STEEL ); h.box( - 0.04, 0.04, - 0.05, 0.42, 2.85, 2.93, STEEL );

	},
	camper( h, n ) { const c = BRIGHT[ n % 6 ], out = [ [ - 2.5, 0.55 ], [ - 2.7, 1.2 ], [ - 2.45, 2.55 ], [ 2, 2.6 ], [ 2.55, 1.9 ], [ 2.6, 1 ], [ 2.3, 0.55 ] ]; for ( let k = 0; k < out.length; k ++ ) { const [ z0, y0 ] = out[ k ], [ z1, y1 ] = out[ ( k + 1 ) % out.length ]; h.quad( [ - 1.1, y0, z0 ], [ 1.1, y0, z0 ], [ 1.1, y1, z1 ], [ - 1.1, y1, z1 ], [ 0, z1 - z0, y0 - y1 ], WHITE ); } for ( const s of [ - 1, 1 ] ) { for ( let k = 1; k + 1 < out.length; k ++ ) h.quad( [ s * 1.1, out[ 0 ][ 1 ], out[ 0 ][ 0 ] ], [ s * 1.1, out[ k ][ 1 ], out[ k ][ 0 ] ], [ s * 1.1, out[ k + 1 ][ 1 ], out[ k + 1 ][ 0 ] ], [ s * 1.1, out[ k + 1 ][ 1 ], out[ k + 1 ][ 0 ] ], [ s, 0, 0 ], WHITE ); h.box( s * 1.105 - 0.012, s * 1.105 + 0.012, 1.05, 1.28, - 2.55, 2.4, c ); for ( const z of [ - 1.6, 1.2 ] ) h.box( s * 1.11 - 0.015, s * 1.11 + 0.015, 1.55, 2.1, z - 0.45, z + 0.45, GLASS ); wheel( h, s * 1, 0.34, - 0.35, 0.34, 0.24 ); } h.box( 1.1, 1.13, 0.6, 2.3, - 0.55, 0.15, 0xdfe1de ); h.quad( [ - 0.7, 1.4, 2.62 ], [ 0.7, 1.4, 2.62 ], [ 0.7, 1.95, 2.55 ], [ - 0.7, 1.95, 2.55 ], [ 0, 0.1, 1 ], GLASS ); for ( const s of [ - 1, 1 ] ) h.beam( [ s * 0.6, 0.5, 2.3 ], [ 0, 0.5, 3.5 ], 0.08, 0.1, DARK ); h.box( - 0.04, 0.04, 0, 0.5, 3.3, 3.38, DARK ); },
	bikes( h, n ) { for ( const [ i, x ] of [ - 1.1, 0, 1.1 ].entries() ) { const c = [ 0x9c2320, 0x1d4f8c, DARK, 0xd8641c, 0x2d6a3e ][ ( n + i ) % 5 ]; for ( const z of [ - 0.72, 0.72 ] ) wheel( h, x, 0.32, z, 0.32, 0.13 ); h.box( x - 0.13, x + 0.13, 0.35, 0.68, - 0.3, 0.32, 0x55585a ); h.box( x - 0.13, x + 0.13, 0.68, 0.98, - 0.05, 0.42, c ); h.box( x - 0.13, x + 0.13, 0.72, 0.84, - 0.8, - 0.05, DARK ); h.box( x - 0.08, x + 0.08, 0.62, 0.7, - 1, - 0.5, c ); h.beam( [ x, 0.32, 0.72 ], [ x, 1.05, 0.42 ], 0.12, 0.06, STEEL ); h.box( x - 0.36, x + 0.36, 1.03, 1.08, 0.36, 0.42, DARK ); h.box( x - 0.09, x + 0.09, 0.82, 1, 0.48, 0.6, CREAM ); } },
	// A market tent: a peaked top with a skirt, a table of produce in crates at its front.
	tent( h, n ) {

		const c = [ W, 0x2d6a3e, W, 0xb8322a, 0x27588f, W, 0xe0a63a ][ n % 7 ], y = 2.2;
		for ( const x of [ - 1.45, 1.45 ] ) for ( const z of [ - 1.45, 1.45 ] ) h.box( x - 0.03, x + 0.03, - 0.3, y, z - 0.03, z + 0.03, STEEL );
		for ( const [ a, b, out ] of [ [ [ - 1.55, 1.55 ], [ 1.55, 1.55 ], [ 0, 0.6, 1 ] ], [ [ 1.55, - 1.55 ], [ - 1.55, - 1.55 ], [ 0, 0.6, - 1 ] ], [ [ 1.55, 1.55 ], [ 1.55, - 1.55 ], [ 1, 0.6, 0 ] ], [ [ - 1.55, - 1.55 ], [ - 1.55, 1.55 ], [ - 1, 0.6, 0 ] ] ] ) { h.quad( [ a[ 0 ], y, a[ 1 ] ], [ b[ 0 ], y, b[ 1 ] ], [ 0, y + 0.95, 0 ], [ 0, y + 0.95, 0 ], out, c ); h.quad( [ a[ 0 ], y - 0.24, a[ 1 ] ], [ b[ 0 ], y - 0.24, b[ 1 ] ], [ b[ 0 ], y, b[ 1 ] ], [ a[ 0 ], y, a[ 1 ] ], [ out[ 0 ], 0, out[ 2 ] ], n % 3 ? c : BRIGHT[ n % 6 ] ); h.quad( [ a[ 0 ], y - 0.01, a[ 1 ] ], [ b[ 0 ], y - 0.01, b[ 1 ] ], [ 0, y + 0.93, 0 ], [ 0, y + 0.93, 0 ], [ - out[ 0 ], - 0.8, - out[ 2 ] ], 0xc9c7bf ); }
		h.box( - 1.3, 1.3, 0.1, 0.72, 0.75, 1.3, n % 2 ? CREAM : 0x3f6b35 ); const P = [ 0xd8322a, 0xf0a030, 0x6fa23c, 0xe6c832, 0x7a2f6a, 0xd9702a, 0x9c4a24, 0xcfe08a ];
		for ( let k = 0; k < 5; k ++ ) { const x = - 1.04 + k * 0.52; h.box( x - 0.23, x + 0.23, 0.72, 0.86, 0.72, 1.34, PINE ); h.box( x - 0.19, x + 0.19, 0.8, 0.93, 0.77, 1.29, P[ ( n * 3 + k ) % 8 ] ); h.box( x - 0.12, x + 0.12, 0.93, 0.99, 0.86, 1.2, P[ ( n * 3 + k ) % 8 ] ); }
		h.box( - 1.2, 0.4, - 0.1, 0.5, - 1.3, - 0.85, PINE ); h.box( 0.65, 1.15, 1.25, 1.75, - 0.4, - 0.36, DARK );

	},
	// A barrel for a table with stools; a long table and its benches.
	barrel( h ) { turned( h, 0, 0, 0, [ [ 0.27, - 0.1 ], [ 0.35, 0.45 ], [ 0.28, 0.95 ], [ 0.5, 0.97 ], [ 0.5, 1.02 ], [ 0.01, 1.03 ] ], i => i > 1 ? TIMBER : i ? 0x8a5a2e : DEEP ); for ( let k = 0; k < 3; k ++ ) { const a = k * 2.09 + 0.5, x = Math.cos( a ) * 0.95, z = Math.sin( a ) * 0.95; h.box( x - 0.16, x + 0.16, 0.66, 0.72, z - 0.16, z + 0.16, TIMBER ); h.box( x - 0.03, x + 0.03, - 0.1, 0.66, z - 0.03, z + 0.03, DARK ); } },
	bench( h ) { h.box( - 1.1, 1.1, 0.72, 0.78, - 0.38, 0.38, TIMBER ); for ( const s of [ - 1, 1 ] ) { h.box( - 1.1, 1.1, 0.42, 0.47, s * 0.72 - 0.14, s * 0.72 + 0.14, TIMBER ); h.box( s * 0.8 - 0.05, s * 0.8 + 0.05, - 0.1, 0.72, - 0.3, 0.3, DEEP ); h.box( s * 0.8 - 0.04, s * 0.8 + 0.04, 0.34, 0.42, - 0.8, 0.8, DEEP ); } },
};

/** One front and what it has out. `here` its frame (trade.js's layTrade): x along the wall, up from the ground, z out. */
export function layYard( one, { here, lamp, lie, sign, letters, lobby, pane, colour, tallSign, door } ) {

	const { kind, seed, long, high, room, goods = [] } = one, side = seed % 2 ? 1 : - 1, reach = Math.max( 0.5, room - 1 );
	for ( const [ what, u, d, turn, n ] of goods ) { const c = Math.cos( turn ), s = Math.sin( turn ), g = lie( u, d ); PIECE[ what ]( here.within( ( [ x, y, z ] ) => [ u + x * c + z * s, g + y, d - x * s + z * c ] ), n ); }
	const glass = ( x0, x1, y0, y1, hex = PALE, z = 0.1, step = 1.5 ) => { if ( x1 - x0 < 0.5 ) return; pane( lamp, x0, x1, y0, y1, z, hex ); for ( let k = 0, n = Math.max( 1, Math.round( ( x1 - x0 ) / step ) ); k <= n; k ++ ) { const x = x0 + ( x1 - x0 ) * k / n; here.box( x - 0.035, x + 0.035, y0, y1, z - 0.02, z + 0.07, DARK ); } here.box( x0, x1, y1, y1 + 0.09, z - 0.02, z + 0.08, DARK ); };
	const road = ( h = 6.4, wide = 3.4, tall = 1.5 ) => { if ( room > 10 ) tallSign( side * Math.min( long / 2, 15 ), Math.min( room - 1.2, 16 ), h, wide, tall ); };

	// A great gabled doorway in a plain wall with a band of colour along it; the trolleys by the door.
	function depot() {

		const w = Math.min( 15, long - 1 ), t = Math.min( 3.1, high - 1.2 ), top = Math.min( high + 1.4, t + 4.4 ), peak = Math.min( 2.2, w * 0.15 ), out = Math.min( 3, reach ), z = Math.max( 0.8, out );
		// (A big store is clad in blank panels, whatever the map's building would have for windows.)
		const e = long / 2 - 0.15, n = Math.max( 2, Math.round( long / 6 ) ); here.box( - e, e, - 0.5, high - 1.5, 0, 0.36, 0xc9c6bb ); here.box( - e, e, - 0.5, 0.9, 0.36, 0.4, 0x8d8b84 ); here.box( - e, e, high - 1.5, high + 0.25, 0, 0.42, colour ); for ( let k = 1; k < n; k ++ ) { const x = - e + 2 * e * k / n; here.box( x - 0.03, x + 0.03, 0.9, high - 1.5, 0.36, 0.375, 0xaaa79d ); }
		for ( const s of [ - 1, 1 ] ) here.box( s * ( w / 2 - 0.5 ) - 0.5, s * ( w / 2 - 0.5 ) + 0.5, - 0.6, t, 0, z, CREAM );
		here.box( - w / 2, w / 2, t, top, 0, z, colour ); here.quad( [ - w / 2, top, z ], [ w / 2, top, z ], [ 0, top + peak, z ], [ 0, top + peak, z ], [ 0, 0, 1 ], colour ); here.quad( [ - w / 2, top, 0 ], [ w / 2, top, 0 ], [ 0, top + peak, 0 ], [ 0, top + peak, 0 ], [ 0, 0, - 1 ], colour );
		for ( const s of [ - 1, 1 ] ) { here.quad( [ s * ( w / 2 + 0.1 ), top, 0 ], [ s * ( w / 2 + 0.1 ), top, z + 0.1 ], [ 0, top + peak + 0.08, z + 0.1 ], [ 0, top + peak + 0.08, 0 ], [ s * peak, w / 2, 0 ], WHITE ); here.beam( [ s * w / 2, top, z + 0.05 ], [ 0, top + peak, z + 0.05 ], 0.14, 0.3, WHITE ); }
		glass( - w / 2 + 1, w / 2 - 1, 0.05, t, WARM, 0.42, 1.3 );
		for ( const s of [ - 1, 1 ] ) { const x = s * 2.4; pane( here, x - 1.1, x + 1.1, 0.03, 2.4, 0.5, PALE ); here.box( x - 0.03, x + 0.03, 0, 2.4, 0.48, 0.56, DARK ); here.box( x - 1.2, x + 1.2, 2.4, 2.56, 0.38, 0.6, DARK ); }
		const size = Math.min( 2.8, ( top - t ) * 0.72 ); sign( 0, ( t + top ) / 2 + 0.15, z + 0.015, letters( w - 1.2, size * 0.95 ), size );
		for ( let k = 0; k < 6; k ++ ) { const x = side * ( w / 2 + 0.9 + k * 0.42 ), g = lie( x, 1 ); if ( Math.abs( x ) > long / 2 - 0.5 || room < 3 ) break; here.box( x - 0.32, x + 0.32, g + 0.22, g + 0.3, 0.4, 1.7, 0xb4551a ); here.box( x - 0.3, x + 0.3, g + 0.3, g + 1.05, 0.38, 0.43, STEEL ); }
		road( 8.2, 4, 1.8 );

	}

	// A glasshouse gable over the door, trellis either side.
	function nursery() {

		const w = Math.min( 7, long - 0.6 ), t = Math.min( 2.7, high - 0.3 ), out = Math.min( 4.4, reach - 0.4 ), z = Math.max( 0.4, out ), peak = w * 0.24;
		for ( const s of [ - 1, 1 ] ) { here.quad( [ s * w / 2, 0.5, 0 ], [ s * w / 2, 0.5, z ], [ s * w / 2, t, z ], [ s * w / 2, t, 0 ], [ s, 0, 0 ], PALE ); here.box( s * w / 2 - 0.08, s * w / 2 + 0.08, - 0.6, 0.5, 0, z, 0x8a4b38 ); here.quad( [ s * ( w / 2 + 0.1 ), t, 0 ], [ s * ( w / 2 + 0.1 ), t, z + 0.1 ], [ 0, t + peak, z + 0.1 ], [ 0, t + peak, 0 ], [ s * peak, w / 2, 0 ], 0xa9bcc2 ); for ( let k = 0; k <= 4; k ++ ) { const d = z * k / 4; here.beam( [ s * w / 2, t + 0.02, d ], [ 0, t + peak + 0.02, d ], 0.06, 0.08, WHITE ); here.box( s * w / 2 - 0.05, s * w / 2 + 0.05, 0.5, t, Math.max( 0, d - 0.05 ), d + 0.05, WHITE ); } here.box( Math.min( s * 1.1, s * w / 2 ), Math.max( s * 1.1, s * w / 2 ), - 0.6, 0.5, z - 0.1, z + 0.02, 0x8a4b38 ); pane( lamp, Math.min( s * 1.1, s * w / 2 ), Math.max( s * 1.1, s * w / 2 ), 0.5, t, z - 0.04, 0x9fb08f ); }
		pane( lamp, - 1.1, 1.1, 0.04, t, z - 0.05, 0x8fa07a ); here.quad( [ - w / 2, t, z ], [ w / 2, t, z ], [ 0, t + peak, z ], [ 0, t + peak, z ], [ 0, 0, 1 ], PALE );
		for ( let k = 0; k <= 6; k ++ ) { const x = - w / 2 + w * k / 6; here.box( x - 0.04, x + 0.04, 0.5, t + peak * ( 1 - Math.abs( x ) / ( w / 2 ) ), z - 0.03, z + 0.05, WHITE ); } here.box( - w / 2, w / 2, t - 0.06, t + 0.06, z - 0.03, z + 0.08, WHITE );
		for ( const d of [ - 0.55, 0.55 ] ) here.box( d - 0.03, d + 0.03, 0.04, 2.1, z - 0.03, z + 0.06, WHITE );
		// (The name on a board over the glass.)
		here.box( - w * 0.42, w * 0.42, t + 0.15, t + 0.95, z + 0.06, z + 0.16, colour ); sign( 0, t + 0.55, z + 0.175, letters( w * 0.8, 0.68 ), 0.68 );
		for ( const s of [ - 1, 1 ] ) for ( let k = 0; k < 3; k ++ ) { const x = s * ( w / 2 + 1 + k * 1.7 ); if ( Math.abs( x ) + 0.8 > long / 2 ) break; for ( let q = - 2; q <= 2; q ++ ) { here.beam( [ x + q * 0.3 - 0.25, 0.4, 0.1 ], [ x + q * 0.3 + 0.25, Math.min( 2.2, high - 0.3 ), 0.1 ], 0.04, 0.05, WHITE ); } for ( let q = 0; q < 5; q ++ ) bush( here, x - 0.5 + ( q * 7 % 5 ) * 0.25, 0.3 + q * 0.34, 0.16, 0.26, LEAF[ ( q + k ) % 4 ] ); if ( room > 2 ) here.box( x - 0.75, x + 0.75, - 0.3, 0.42, 0.05, 0.5, DEEP ); }
		road( 4.6, 3, 1.3 );

	}

	// An office, a big door standing open beside it, hazard stripes at its foot, the name across the top.
	function rental() {

		const w = Math.min( 14, long - 0.6 ), t = Math.min( 3.4, high - 1 ), top = Math.min( high + 0.5, t + 1.5 ), a = side * ( w / 2 - 2.6 );
		here.box( - w / 2, w / 2, t, top, 0, 0.3, colour ); sign( 0, ( t + top ) / 2, 0.315, letters( w - 0.8, ( top - t ) * 0.72 ), ( top - t ) * 0.72 );
		glass( a - 2.2, a + 2.2, 0.35, t - 0.3, PALE, 0.1, 1.1 ); pane( here, a - 0.5, a + 0.5, 0.03, 2.2, 0.16, WARM ); here.box( a + 0.34, a + 0.38, 0.9, 1.3, 0.16, 0.22, STEEL );
		for ( let k = 0, n = Math.max( 1, Math.min( 2, Math.floor( ( w - 5.4 ) / 4.2 ) ) ); k < n && w > 8.5; k ++ ) { const x = - side * ( w / 2 - 2.3 - k * 4.3 ); door( here, x - 1.9, x + 1.9, k ? 0 : t - 0.9, t - 0.1, 0xdfe1de, k ? 5 : 1, k ? 3 : - 1 ); if ( ! k ) pane( lamp, x - 1.9, x + 1.9, 0.02, t - 0.9, 0.04, 0x6d6f6a ); for ( const s of [ - 1, 1 ] ) for ( let q = 0; q < 6; q ++ ) here.box( x + s * 2 - 0.1, x + s * 2 + 0.1, q * 0.25, q * 0.25 + 0.25, 0, 0.16, q % 2 ? DARK : YELLOW ); }
		road();

	}

	// A wide glass showroom under a deep white brim.
	function craft() {

		const w = Math.min( 20, long - 0.6 ), t = Math.min( 3.5, high - 1.1 ), top = Math.min( high + 0.5, t + 1.5 ), out = Math.min( 1.6, reach );
		glass( - w / 2, w / 2, 0.15, t, PALE, 0.1, 2.2 ); here.box( - w / 2 - 0.3, w / 2 + 0.3, t, t + 0.22, 0, out, WHITE ); here.box( - w / 2, w / 2, t + 0.22, top, 0, 0.5, colour ); for ( let k = 0; k < 3; k ++ ) here.box( - w / 2, w / 2, top + k * 0.14, top + k * 0.14 + 0.08, 0, 0.5 - k * 0.1, k % 2 ? colour : WHITE );
		sign( 0, ( t + 0.22 + top ) / 2, 0.515, letters( w - 1, ( top - t - 0.2 ) * 0.8 ), ( top - t - 0.2 ) * 0.8 );
		pane( here, - 1, 1, 0.03, 2.3, 0.18, WARM ); here.box( - 0.03, 0.03, 0.03, 2.3, 0.16, 0.24, DARK ); here.box( - 1.1, 1.1, 2.3, 2.42, 0.1, 0.26, DARK );
		// (A string of pennants out to the road, either side.)
		if ( room > 8 ) for ( const s of [ - 1, 1 ] ) { const x = s * ( w / 2 - 0.4 ), d = Math.min( room - 2, 11 ), g = lie( x, d ), p = q => [ x, t + ( g + 4.6 - t ) * q - Math.sin( q * Math.PI ) * 0.7, 0.4 + ( d - 0.4 ) * q ]; here.box( x - 0.06, x + 0.06, g - 0.3, g + 4.7, d - 0.06, d + 0.06, WHITE ); for ( let k = 0; k < 12; k ++ ) { const a = p( k / 12 ), b = p( ( k + 0.62 ) / 12 ), m = [ x, ( a[ 1 ] + b[ 1 ] ) / 2 - 0.42, ( a[ 2 ] + b[ 2 ] ) / 2 ]; for ( const f of [ - 1, 1 ] ) here.quad( a, b, m, m, [ f, 0, 0 ], BRIGHT[ k % 3 ] ); } }
		road();

	}

	// Steel tanks by the wall, a glazed roller door, lamps strung over the tables.
	function brew() {

		const w = Math.min( 12, long - 0.6 ), t = Math.min( 3.2, high - 1 ), top = Math.min( high + 0.4, t + 1.4 ), x = - side * w * 0.2;
		here.box( - w / 2, w / 2, t, top, 0, 0.24, colour ); sign( 0, ( t + top ) / 2, 0.255, letters( w - 0.8, ( top - t ) * 0.74 ), ( top - t ) * 0.74 );
		for ( const s of [ - 1, 1 ] ) here.box( s * ( w / 2 - 0.2 ) - 0.2, s * ( w / 2 - 0.2 ) + 0.2, - 0.6, t, 0, 0.24, 0x7a3a28 );
		glass( x - 1.9, x + 1.9, 0.05, t - 0.3, WARM, 0.1, 0.95 ); for ( let k = 1; k < 4; k ++ ) here.box( x - 1.9, x + 1.9, 0.05 + ( t - 0.35 ) * k / 4 - 0.03, 0.05 + ( t - 0.35 ) * k / 4 + 0.03, 0.08, 0.17, DARK );
		const a = x + side * 2.9; pane( here, a - 0.5, a + 0.5, 0.03, 2.2, 0.12, TIMBER ); here.box( a - 0.25, a + 0.25, 1.3, 1.9, 0.12, 0.15, GLASS );
		// (Tanks, each a cone on legs under a tall drum.)
		if ( room > 3.4 ) for ( let k = 0; k < 2; k ++ ) { const c = side * ( w / 2 - 0.9 - k * 1.75 ), g = lie( c, 1.15 ), tall = Math.min( 4.6, high + 0.8 ) - k * 0.5; if ( Math.abs( c - a ) < 1.35 ) break; for ( const u of [ - 0.5, 0.5 ] ) for ( const v of [ - 0.5, 0.5 ] ) here.box( c + u - 0.05, c + u + 0.05, g - 0.3, g + 1.4, 1.15 + v - 0.05, 1.15 + v + 0.05, STEEL ); turned( here, c, 1.15, g, [ [ 0.1, 0.45 ], [ 0.75, 1.35 ], [ 0.75, tall - 0.3 ], [ 0.5, tall ], [ 0.02, tall + 0.08 ] ], i => i === 1 ? 0xcdd3d5 : STEEL, 14 ); here.box( c - 0.13, c + 0.13, g + 2, g + 2.3, 1.88, 1.95, 0xb08d4a ); for ( const y of [ 1.7, tall - 0.6 ] ) turned( here, c, 1.15, g + y, [ [ 0.765, 0 ], [ 0.765, 0.07 ] ], () => 0x8f979a, 14 ); }
		if ( room > 6 && goods.length ) { const d = Math.min( room - 1.4, 7 ), ends = [ - w / 2 + 0.3, w / 2 - 0.3 ]; for ( const e of ends ) { const g = lie( e, d ); here.box( e - 0.06, e + 0.06, g - 0.3, g + 3.3, d - 0.06, d + 0.06, DEEP ); } for ( const [ i, e ] of ends.entries() ) for ( const f of [ e, ends[ 1 - i ] ] ) for ( let k = 1; k < 9; k ++ ) { const q = k / 9, u = f + ( e - f ) * q, y = 3.1 + ( lie( e, d ) + 3.2 - 3.1 ) * q - Math.sin( q * Math.PI ) * 0.55; lamp.box( u - 0.06, u + 0.06, y - 0.14, y, 0.3 + ( d - 0.3 ) * q - 0.06, 0.3 + ( d - 0.3 ) * q + 0.06, BULB ); } }

	}

	// A rainbow round the door, and where there's room a yard with a fence of pencils: a playhouse, a slide, a sand pit.
	function child() {

		const w = Math.min( 12, long - 0.6 ), t = Math.min( 2.9, high - 0.7 ), N = 12, door = - side * Math.max( 0, w / 2 - 2.5 );
		for ( let r = 0; r < 4; r ++ ) for ( let k = 0; k < N; k ++ ) { const p = ( q, R ) => [ door + Math.cos( q / N * Math.PI ) * R, 1.15 + Math.sin( q / N * Math.PI ) * R * Math.min( 1, ( t - 1.15 ) / 1.95 ), 0.1 + r * 0.01 ], R = 1.15 + r * 0.2; here.quad( p( k, R ), p( k + 1, R ), p( k + 1, R + 0.2 ), p( k, R + 0.2 ), [ 0, 0, 1 ], [ 0x2f7fb8, 0x3f9a63, 0xe8a12c, 0xd8492f ][ r ] ); }
		for ( let r = 0; r < 4; r ++ ) for ( const s of [ - 1, 1 ] ) here.box( door + s * ( 1.25 + r * 0.2 ) - 0.1, door + s * ( 1.25 + r * 0.2 ) + 0.1, - 0.3, 1.15, 0, 0.1 + r * 0.01, [ 0x2f7fb8, 0x3f9a63, 0xe8a12c, 0xd8492f ][ r ] );
		pane( lamp, door - 1, door + 1, 0.04, Math.min( 2.1, t - 0.4 ), 0.1, WARM ); for ( const x of [ - 1, 0, 1 ] ) here.box( door + x - 0.04, door + x + 0.04, 0.04, Math.min( 2.1, t - 0.4 ), 0.08, 0.16, WHITE );
		here.box( - w / 2, w / 2, t + 0.05, t + 0.75, 0, 0.14, colour ); sign( 0, t + 0.4, 0.155, letters( w - 0.5, 0.56 ), 0.56 );
		const x0 = Math.min( door + side * 2.1, side * w / 2 ), x1 = Math.max( door + side * 2.1, side * w / 2 ), d = Math.min( room - 1.6, 6.5 );
		for ( let x = x0 + 0.9, k = 0; x < x1 - 0.7; x += 1.7, k ++ ) { glass( x - 0.65, x + 0.65, 0.9, Math.min( 2.1, t - 0.3 ), WARM, 0.06, 1.3 ); here.box( x - 0.3, x + 0.3, 0.3, 0.7, 0, 0.05, BRIGHT[ ( k + seed ) % 6 ] ); }
		if ( d < 3 || x1 - x0 < 4 ) return;
		const pencil = ( x, z, k ) => { const g = lie( x, z ); here.box( x - 0.075, x + 0.075, g - 0.2, g + 0.95, z - 0.075, z + 0.075, BRIGHT[ k % 6 ] ); turned( here, x, z, g + 0.95, [ [ 0.1, 0 ], [ 0.015, 0.2 ] ], () => PINE, 4 ); };
		let k = seed % 6; for ( let x = x0; x <= x1 + 0.01; x += 0.3 ) pencil( x, d, k ++ ); for ( const x of [ x0, x1 ] ) for ( let z = 0.3; z < d - 0.1; z += 0.3 ) pencil( x, z, k ++ );
		const [ ax, az ] = [ x0 + 1.3, Math.min( 1.6, d / 2 ) ], g = lie( ax, az ), c = BRIGHT[ seed % 6 ]; here.box( ax - 0.7, ax + 0.7, g - 0.1, g + 1.2, az - 0.6, az + 0.6, c ); for ( const s of [ - 1, 1 ] ) { here.quad( [ ax + s * 0.9, g + 1.1, az - 0.75 ], [ ax + s * 0.9, g + 1.1, az + 0.75 ], [ ax, g + 1.75, az + 0.75 ], [ ax, g + 1.75, az - 0.75 ], [ s * 0.6, 0.8, 0 ], 0xd8492f ); here.quad( [ ax - 0.7, g + 1.2, az + s * 0.6 ], [ ax + 0.7, g + 1.2, az + s * 0.6 ], [ ax, g + 1.72, az + s * 0.6 ], [ ax, g + 1.72, az + s * 0.6 ], [ 0, 0, s ], c ); } pane( here, ax - 0.25, ax + 0.25, g, g + 0.95, az + 0.61, DARK );
		if ( x1 - x0 > 5 ) { const sx = x1 - 1.3, sz = d / 2, q = lie( sx, sz ); here.box( sx + 0.2, sx + 0.8, q + 1.05, q + 1.13, sz - 1.4, sz - 0.7, TIMBER ); for ( const u of [ 0.24, 0.76 ] ) for ( const v of [ - 1.36, - 0.74 ] ) here.box( sx + u - 0.04, sx + u + 0.04, q - 0.1, q + ( v < - 1 ? 1.7 : 1.13 ), sz + v - 0.04, sz + v + 0.04, 0x2f7fb8 ); here.quad( [ sx + 0.25, q + 1.1, sz - 0.7 ], [ sx + 0.75, q + 1.1, sz - 0.7 ], [ sx + 0.75, q + 0.15, sz + 1.1 ], [ sx + 0.25, q + 0.15, sz + 1.1 ], [ 0, 1, 0.5 ], YELLOW ); for ( const u of [ 0.25, 0.75 ] ) here.beam( [ sx + u, q + 1.16, sz - 0.7 ], [ sx + u, q + 0.22, sz + 1.1 ], 0.05, 0.14, 0xe8a12c ); }
		if ( x1 - x0 > 6.4 && d > 4 ) { const mx = ( x0 + x1 ) / 2, q = lie( mx, d - 1.5 ); here.box( mx - 0.9, mx + 0.9, q - 0.1, q + 0.2, d - 2.3, d - 0.7, TIMBER ); here.box( mx - 0.78, mx + 0.78, q + 0.15, q + 0.215, d - 2.18, d - 0.82, 0xe3cf9c ); turned( here, mx + 0.3, d - 1.4, q + 0.21, [ [ 0.13, 0 ], [ 0.17, 0.25 ] ], () => 0xd8492f ); }

	}

	// A kitchen on wheels with its hatch up, striped awning and menu; or a cart under an umbrella.
	function foodtruck() {

		const stripe = ( x0, x1, y0, z0, y1, z1, n = 8 ) => { for ( let k = 0; k < n; k ++ ) { const a = x0 + ( x1 - x0 ) * k / n, b = x0 + ( x1 - x0 ) * ( k + 1 ) / n; for ( const f of [ 1, - 1 ] ) here.quad( [ a, y0, z0 ], [ b, y0, z0 ], [ b, y1, z1 ], [ a, y1, z1 ], [ 0, f, 0.2 * f ], k % 2 ? WHITE : colour ); } };
		if ( one.cart ) {

			here.box( - 0.75, 0.75, 0.35, 0.95, - 0.36, 0.36, colour ); here.box( - 0.8, 0.8, 0.95, 1, - 0.42, 0.42, STEEL ); for ( const x of [ - 0.5, 0.1 ] ) here.box( x - 0.18, x + 0.18, 1, 1.12, - 0.2, 0.2, STEEL ); for ( const s of [ - 1, 1 ] ) { const wh = here.within( ( [ a, b, c ] ) => [ c * 1, b, s * 0.4 + a ] ); wheel( wh, 0, 0.3, 0, 0.3, 0.08 ); }
			here.box( - 0.02, 0.02, 1, 2.2, - 0.02, 0.02, STEEL ); for ( let k = 0; k < 8; k ++ ) { const a = k / 4 * Math.PI, b = ( k + 1 ) / 4 * Math.PI, m = ( a + b ) / 2; for ( const f of [ 1, - 1 ] ) here.quad( [ Math.cos( a ) * 1.15, 2, Math.sin( a ) * 1.15 ], [ Math.cos( b ) * 1.15, 2, Math.sin( b ) * 1.15 ], [ 0, 2.4, 0 ], [ 0, 2.4, 0 ], [ Math.cos( m ) * f * 0.3, f, Math.sin( m ) * f * 0.3 ], k % 2 ? WHITE : colour ); }
			sign( 0, 0.66, 0.375, 1.4, 0.36 ); return;

		}
		const g = Math.max( - 0.2, Math.min( lie( - 2.5, 0 ), lie( 2.5, 0 ) ) ), y = h => g + h, trim = seed % 3 ? CREAM : DARK;
		here.box( - 2.7, 3.1, y( 0.5 ), y( 2.85 ), - 1.05, 1.05, colour ); here.box( - 2.72, 3.12, y( 0.5 ), y( 0.8 ), - 1.07, 1.07, trim ); here.box( - 2.75, 3.15, y( 2.85 ), y( 2.93 ), - 1.1, 1.1, trim ); here.box( - 0.4, 0.5, y( 2.93 ), y( 3.2 ), - 0.4, 0.4, STEEL ); here.box( 1.6, 1.9, y( 2.93 ), y( 3.35 ), - 0.15, 0.15, 0x8f979a );
		here.box( - 3.5, - 2.7, y( 0.5 ), y( 1.35 ), - 1, 1, colour ); here.quad( [ - 3.5, y( 1.35 ), - 0.98 ], [ - 3.5, y( 1.35 ), 0.98 ], [ - 2.7, y( 2.3 ), 0.98 ], [ - 2.7, y( 2.3 ), - 0.98 ], [ - 1, 0.7, 0 ], GLASS ); for ( const s of [ - 1, 1 ] ) { here.quad( [ - 3.5, y( 1.35 ), s * 0.98 ], [ - 2.7, y( 1.35 ), s * 0.98 ], [ - 2.7, y( 2.3 ), s * 0.98 ], [ - 2.7, y( 2.3 ), s * 0.98 ], [ 0, 0, s ], GLASS ); here.box( - 3.53, - 3.5, y( 0.85 ), y( 1.05 ), s * 0.7 - 0.16, s * 0.7 + 0.16, CREAM ); } here.box( - 3.62, - 3.5, y( 0.42 ), y( 0.6 ), - 1, 1, STEEL );
		for ( const x of [ - 2.5, 1.9 ] ) for ( const s of [ - 1, 1 ] ) wheel( here.within( ( [ a, b, c ] ) => [ x + c, b, s * 0.96 + a ] ), 0, y( 0.4 ), 0, 0.4, 0.24 );
		// (The hatch, a cook's shelf behind it, the counter under, the awning over.)
		pane( lamp, - 1.9, 1.3, y( 1.3 ), y( 2.2 ), 1.06, 0xcdb680 ); for ( const [ x, h, c ] of [ [ - 1.5, 0.3, STEEL ], [ - 0.9, 0.22, 0xd8492f ], [ - 0.5, 0.34, STEEL ], [ 0.2, 0.26, 0xe8a12c ], [ 0.8, 0.32, 0x3f9a63 ] ] ) here.box( x - 0.14, x + 0.14, y( 1.3 ), y( 1.3 + h ), 1.06, 1.09, c );
		here.box( - 2, 1.4, y( 1.22 ), y( 1.28 ), 1.05, 1.42, STEEL ); for ( const x of [ - 1.95, 1.35 ] ) here.box( x - 0.05, x + 0.05, y( 1.22 ), y( 2.26 ), 1.05, 1.1, trim ); stripe( - 2, 1.4, y( 2.26 ), 1.07, y( 2.42 ), 2.1 ); for ( const x of [ - 1.95, 1.35 ] ) here.beam( [ x, y( 1.9 ), 1.08 ], [ x, y( 2.38 ), 1.95 ], 0.03, 0.03, STEEL );
		sign( 0.2, y( 2.58 ), 1.065, letters( 5, 0.46 ), 0.46 );
		here.box( 1.7, 2.7, y( 1.15 ), y( 2.15 ), 1.05, 1.1, DARK ); for ( let k = 0; k < 5; k ++ ) here.box( 1.8, 2.35 + ( k * 7 % 3 ) * 0.1, y( 1.98 - k * 0.17 ), y( 2.03 - k * 0.17 ), 1.1, 1.105, k ? CREAM : YELLOW );
		for ( let k = 0; k < 7; k ++ ) { const x = - 2 + k * 3.4 / 6; lamp.box( x - 0.05, x + 0.05, y( 2.24 ), y( 2.35 ), 2.06, 2.16, BULB ); }
		const z = 1.75, b = lie( 2.9, z ); here.box( 2.75, 3.2, b - 0.1, b + 0.95, z - 0.25, z + 0.2, 0x2d4a3a );

	}
	// (Its tents are its goods; the name's on a board by the first.)
	function stalls() {

		const [ , u, d ] = goods[ 0 ], x = u + 2.1, g = lie( x, d ), z = d + 1.2;
		for ( const s of [ - 1, 1 ] ) here.box( x + s * 0.62 - 0.04, x + s * 0.62 + 0.04, g - 0.3, g + 1.5, z - 0.04, z + 0.04, DEEP ); here.box( x - 0.7, x + 0.7, g + 0.7, g + 1.5, z - 0.03, z + 0.03, colour ); sign( x, g + 1.1, z + 0.04, 1.3, 0.5 );

	}

	( { foodtruck, stalls, depot, nursery, rental, craft, brew, child } )[ kind ]();

}
