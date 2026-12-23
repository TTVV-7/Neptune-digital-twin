import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands along the streets of Hong Kong, Singapore, Seoul and Dubai, made here in code and painted with
// new-york-paint.js's one material, so that it goes in the same one draw as New York's things do (new-york-kerb.js;
// asia-plan.js says where): market stalls under striped canvas, kerbside railings, orange litter bins; coffee-shop tables with bright
// stools, troughs of ferns and bougainvillea; an orange street-food tent, a snack cart; a glass bus shelter with its own cold
// air. Each stands on y = 0, its middle over the origin, its front to +z. Names no brand.

const STEEL = 0x9da2a4, DARK = 0x26282b, WHITE = 0xf1efe8, WOOD = 0x8a6440;
const made = fn => { const m = new Making(); fn( m ); return m; };
const TAU = Math.PI * 2;
const sheet = ( m, a, b, c, d, hex, under = hex ) => { m.quad( a, b, c, d, hex ); m.quad( b, a, d, c, under ); };
const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };

// A market stall: a steel frame with a canopy of striped canvas sloping to the street, goods in rows on a cloth to the ground, more hung up behind.
const STALLS = [
	{ cloth: [ 0x2f7a4f, 0x2f7a4f ], skirt: 0x2b5f8c, goods: [ 0xe0b13a, 0xc93a34, 0xf1efe8, 0x3f8f57, 0xd9702e ] },
	{ cloth: [ 0xc8362f, 0xf1efe8 ], skirt: 0xb23a34, goods: [ 0x2f63a8, 0x26282b, 0xe39ab4, 0xf1efe8, 0x6b4a86 ] },
	{ cloth: [ 0x2c68ae, 0xf1efe8 ], skirt: 0x8a2d3a, goods: [ 0xe8892b, 0x7fae3c, 0xc23a2e, 0xf0c94a, 0x9a5fa0 ] },
];
const stall = ( { cloth, skirt, goods }, far ) => made( m => {

	for ( const x of [ - 1.15, 1.15 ] ) for ( const z of [ - 0.6, 0.55 ] ) m.pipe( [ x, 0, z ], [ x, z > 0 ? 2.15 : 2.55, z ], 0.022, STEEL, far ? 3 : 4 );
	const bands = far ? 2 : 8;
	for ( let i = 0; i < bands; i ++ ) {

		const x0 = - 1.32 + i / bands * 2.64, x1 = x0 + 2.64 / bands, hex = cloth[ i % 2 ];
		sheet( m, [ x0, 2.08, 0.98 ], [ x1, 2.08, 0.98 ], [ x1, 2.58, - 0.7 ], [ x0, 2.58, - 0.7 ], hex );
		sheet( m, [ x0, 1.88, 1.0 ], [ x1, 1.88, 1.0 ], [ x1, 2.08, 0.98 ], [ x0, 2.08, 0.98 ], hex );

	}

	m.box( 0, 0.4, 0, 2.2, 0.8, 1.0, skirt, 'xXzZ' );
	m.box( 0, 0.83, 0, 2.26, 0.06, 1.06, WHITE, 'xXYzZ' );
	sheet( m, [ - 1.12, 0.86, - 0.56 ], [ 1.12, 0.86, - 0.56 ], [ 1.12, 2.4, - 0.58 ], [ - 1.12, 2.4, - 0.58 ], 0x4a4d50 );
	const n = far ? 3 : 7;
	for ( let i = 0; i < n; i ++ ) {

		const w = 2.1 / n, x = - 1.05 + w * ( i + 0.5 );
		m.box( x, 0.92, 0.12, w * 0.86, 0.14, 0.66, goods[ i % 5 ], 'xXYzZ' );
		m.box( x, 1.72 - ( i % 3 ) * 0.09, - 0.5, w * 0.72, 0.78, 0.08, goods[ ( i * 2 + 1 ) % 5 ], 'xXYyZ' );
		if ( ! far ) m.box( x, 1.16, - 0.36, w * 0.8, 0.22, 0.2, goods[ ( i + 3 ) % 5 ], 'xXYZ' );

	}

	if ( far ) return;
	// (Two bare bulbs over the goods.)
	for ( const x of [ - 0.55, 0.55 ] ) { m.pipe( [ x, 2.3, 0.2 ], [ x, 1.95, 0.2 ], 0.006, DARK, 3 ); m.lump( [ x, 1.9, 0.2 ], [ 0.05, 0.065, 0.05 ], 0xfff1c4, { sides: 6, rows: 4 } ); }

} );

STALLS.forEach( ( look, k ) => both( `hkstall${ k }`, far => stall( look, far ) ) );

// Three metres of the railing that keeps people off the road at every busy corner.
both( 'hkrail', far => made( m => {

	for ( const y of [ 0.98, 0.18 ] ) m.pipe( [ - 1.5, y, 0 ], [ 1.5, y, 0 ], 0.026, 0xb3b7b6, far ? 3 : 5 );
	for ( const x of [ - 1.5, 0, 1.5 ] ) m.pipe( [ x, 0, 0 ], [ x, 1.0, 0 ], 0.03, 0xb3b7b6, far ? 3 : 5 );
	if ( ! far ) for ( let i = 1; i < 20; i ++ ) if ( i !== 10 ) m.pipe( [ - 1.5 + i * 0.15, 0.18, 0 ], [ - 1.5 + i * 0.15, 0.98, 0 ], 0.009, 0xb3b7b6, 3 );

} ) );

const bin = ( body, lid, far ) => made( m => {

	m.box( 0, 0.5, 0, 0.5, 0.92, 0.46, body, 'xXzZ' );
	m.box( 0, 1.02, 0, 0.56, 0.12, 0.52, lid, 'xXYyzZ' );
	if ( far ) return;
	m.box( 0, 0.02, 0, 0.42, 0.06, 0.4, DARK, 'xXzZ' );
	m.box( 0, 0.82, 0.233, 0.36, 0.14, 0.012, DARK, 'Z' );
	m.box( 0, 0.48, 0.233, 0.26, 0.26, 0.012, WHITE, 'Z' );
	m.turned( 0, 0, [ [ 1.08, 0.12 ], [ 1.1, 0.13 ], [ 1.11, 0.1 ] ], STEEL, 8 );

} );

both( 'hkbin', far => bin( 0xe0702a, 0xc85f22, far ) );
both( 'sgbin', far => bin( 0x2f7a4a, 0x26603b, far ) );

// A coffee shop's table on the walk: a round marble top, four stools of one bright plastic.
const kopi = ( hex, far ) => made( m => {

	m.turned( 0, 0, [ [ 0, 0.2 ], [ 0.04, 0.18 ], [ 0.06, 0.04 ], [ 0.7, 0.04 ], [ 0.71, 0.4 ], [ 0.745, 0.4 ] ], 0xd9d6cf, far ? 7 : 14 );
	for ( let i = 0; i < 4; i ++ ) { const a = i / 4 * TAU + 0.5; m.turned( Math.sin( a ) * 0.68, Math.cos( a ) * 0.68, [ [ 0, 0.18 ], [ 0.42, 0.14 ], [ 0.45, 0.15 ] ], hex, far ? 4 : 8 ); }
	if ( far ) return;
	for ( const [ x, z, h ] of [ [ 0.16, 0.08, 0xb9763a ], [ - 0.12, 0.16, 0xf1efe8 ], [ - 0.04, - 0.18, 0x3f6f9f ] ] ) m.turned( x, z, [ [ 0.745, 0.035 ], [ 0.82, 0.045 ] ], h, 6 );

} );

[ 0xc8362f, 0x2f7fb8, 0xe8a92f ].forEach( ( hex, k ) => both( `kopi${ k }`, far => kopi( hex, far ) ) );

// A long trough of green: ferns, and pink bougainvillea falling over its edge.
const trough = ( stone, leaves, bloom, far ) => made( m => {

	m.box( 0, 0.27, 0, 2.6, 0.54, 0.8, stone, 'xXzZ' );
	m.box( 0, 0.55, 0, 2.7, 0.05, 0.9, stone, 'xXYyzZ' );
	const n = far ? 4 : 9;
	for ( let i = 0; i < n; i ++ ) {

		const x = - 1.12 + i / ( n - 1 ) * 2.24, high = 0.2 + ( i * 7 % 5 ) * 0.045;
		m.lump( [ x, 0.6 + high * 0.6, ( i % 2 - 0.5 ) * 0.22 ], [ far ? 0.42 : 0.23, high + 0.08, 0.3 ], leaves[ i % leaves.length ], { sides: far ? 5 : 7, rows: far ? 3 : 4 } );
		if ( ! far && i % 2 === 0 ) m.lump( [ x + 0.08, 0.62, 0.36 ], [ 0.2, 0.15, 0.14 ], bloom, { sides: 6, rows: 4 } );

	}

} );

both( 'sgtrough', far => trough( 0xb9b4a8, [ 0x3f7a35, 0x4f8f3c, 0x336b33 ], 0xd8468e, far ) );
both( 'dxbtrough', far => trough( 0xd9c9a8, [ 0x4d8a3e, 0x5f9a48 ], 0xe05a86, far ) );

// A street-food tent: orange canvas on a frame, its front rolled up, a counter with pots inside and stools before it.
both( 'pocha', far => made( m => {

	const O = 0xe2672b, U = 0xb84f20, W = 1.6, D = 1.15;
	for ( const s of [ - 1, 1 ] ) {

		sheet( m, [ s * W, 0, - D ], [ s * W, 0, D ], [ s * W, 1.95, D ], [ s * W, 2.1, - D ], O, U );
		sheet( m, [ s * W, 2.0, D ], [ s * W, 2.0, - D ], [ 0, 2.6, - D ], [ 0, 2.6, D ], O, U );

	}

	sheet( m, [ W, 0, - D ], [ - W, 0, - D ], [ - W, 2.0, - D ], [ W, 2.0, - D ], O, U );
	sheet( m, [ - W, 1.72, D ], [ W, 1.72, D ], [ W, 2.0, D ], [ - W, 2.0, D ], 0xf1efe8 );
	sheet( m, [ - W, 2.0, D ], [ W, 2.0, D ], [ 0, 2.6, D ], [ 0, 2.6, D ], O, U );
	m.box( 0, 0.45, 0.1, 2.5, 0.9, 0.7, 0xb7bbbc, 'xXYzZ' );
	for ( let i = 0; i < ( far ? 2 : 4 ); i ++ ) m.turned( - 0.9 + i * ( far ? 1.8 : 0.6 ), 0.05, [ [ 0.9, 0.2 ], [ 1.06, 0.22 ], [ 1.08, 0.18 ] ], [ 0xc23a2a, 0xd9a24a, 0x8a4a2c, 0xc23a2a ][ i ], far ? 5 : 9 );
	for ( let i = 0; i < 4; i ++ ) m.turned( - 1.05 + i * 0.7, 0.86, [ [ 0, 0.17 ], [ 0.42, 0.14 ], [ 0.45, 0.15 ] ], i % 2 ? 0x2f63a8 : 0xc93a34, far ? 4 : 7 );
	if ( far ) return;
	for ( const x of [ - 0.8, 0.8 ] ) { m.pipe( [ x, 2.25, 0.2 ], [ x, 1.9, 0.2 ], 0.006, DARK, 3 ); m.lump( [ x, 1.85, 0.2 ], [ 0.06, 0.07, 0.06 ], 0xfff1c4, { sides: 6, rows: 4 } ); }
	for ( let i = 0; i < 6; i ++ ) m.box( - 1.25 + i * 0.5, 1.86, D + 0.01, 0.3, 0.16, 0.006, [ 0xc93a34, 0x26282b ][ i % 2 ], 'Z' );

} ) );

// A snack cart on two wheels: red skewers and rice cakes on a hot plate under a small striped umbrella.
both( 'bunsik', far => made( m => {

	m.box( 0, 0.62, 0, 1.7, 0.74, 0.8, 0xc93a34, 'xXyzZ' );
	m.box( 0, 1.01, 0, 1.84, 0.05, 0.92, 0xc3c7c8, 'xXYyzZ' );
	for ( const s of [ - 1, 1 ] ) m.pipe( [ s * 0.78, 0.26, 0 ], [ s * 0.86, 0.26, 0 ], 0.26, 0x1c1d1f, far ? 6 : 10 );
	const sides = far ? 6 : 10;
	m.pipe( [ 0, 1.0, - 0.3 ], [ 0, 2.55, - 0.3 ], 0.025, WHITE, 4 );
	for ( let i = 0; i < sides; i ++ ) { const on = k => [ Math.sin( k / sides * TAU ) * 1.25, 2.12, - 0.3 + Math.cos( k / sides * TAU ) * 1.25 ]; sheet( m, on( i ), on( i + 1 ), [ 0, 2.55, - 0.3 ], [ 0, 2.55, - 0.3 ], i % 2 ? WHITE : 0xc93a34 ); }
	[ 0xd8452e, 0xe0a040, 0xd8452e ].forEach( ( hex, i ) => m.box( ( i - 1 ) * 0.54, 1.06, 0.08, 0.46, 0.07, 0.5, hex, 'xXYzZ' ) );
	if ( far ) return;
	m.box( 0, 0.64, 0.406, 1.5, 0.42, 0.01, 0xf4e6b0, 'Z' );
	for ( let i = 0; i < 5; i ++ ) m.box( - 0.56 + i * 0.28, 0.64, 0.414, 0.17, 0.22, 0.006, 0x8a1f1c, 'Z' );
	for ( let i = 0; i < 8; i ++ ) m.pipe( [ - 0.7 + i * 0.07, 1.1, 0.22 ], [ - 0.7 + i * 0.07, 1.26, 0.34 ], 0.008, WOOD, 3 );

} ) );

// A bus shelter that's a room: glass all round, a flat roof with a wide edge, its air conditioner on top, a bench inside.
both( 'dxbstop', far => made( m => {

	const G = 0x9fb6ba, F = 0xc9cdce;
	m.box( 0, 0.06, 0, 4.4, 0.12, 1.7, 0xbab4a6, 'xXYzZ' );
	for ( const x of [ - 2.1, - 0.7, 0.7, 2.1 ] ) for ( const z of [ - 0.75, 0.75 ] ) m.box( x, 1.35, z, 0.07, 2.5, 0.07, F, 'xXzZ' );
	for ( const x of [ - 1.4, 1.4 ] ) m.box( x, 1.3, 0.75, 1.3, 2.3, 0.02, G, 'zZ' );
	m.box( 0, 1.3, - 0.75, 4.1, 2.3, 0.02, G, 'zZ' );
	for ( const x of [ - 2.1, 2.1 ] ) m.box( x, 1.3, 0, 0.02, 2.3, 1.42, G, 'xX' );
	m.box( 0, 2.68, 0, 4.9, 0.2, 2.2, 0xe9e7e0, 'xXYyzZ' );
	m.box( 0, 2.68, 1.105, 4.9, 0.12, 0.01, 0xa3342c, 'Z' );
	m.box( 1.2, 2.94, - 0.2, 1.0, 0.36, 0.8, 0xb7babb, 'xXYzZ' );
	if ( far ) return;
	m.box( - 0.6, 0.52, - 0.45, 2.4, 0.07, 0.42, WOOD, 'xXYyzZ' );
	for ( const x of [ - 1.6, 0.4 ] ) m.box( x, 0.3, - 0.45, 0.07, 0.4, 0.36, STEEL, 'xXzZ' );
	m.box( 1.62, 1.35, - 0.72, 0.8, 1.3, 0.02, 0x2f5f86, 'Z' );

} ) );
