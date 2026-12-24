import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// New York's holiday markets (season-plan.js says where and when), made here in code and painted with new-york-paint.js's one
// material, so that they go in the same one draw as the rest of the street's things (new-york-kerb.js): Bryant Park's huts of
// green iron and glass, Union Square's and Columbus Circle's booths under red and white stripes, and little lit fir trees.
// Each stands on y = 0, its middle over the origin, its counter to +z. The words say what's sold; no shop's name.

const GREEN = 0x1f3f31, FROST = 0xc9d6d2, WARM = 0xf7dba0, WOOD = 0x8a6242, WHITE = 0xf4f1ea, RED = 0xb8262c, DARK = 0x2a2c2b, FIR = 0x2f5a38;
const TAU = Math.PI * 2;
const made = fn => { const m = new Making(); fn( m ); return m; };
const sheet = ( m, a, b, c, d, hex ) => { m.quad( a, b, c, d, hex ); m.quad( b, a, d, c, hex ); };

// What each sells: its word, its board's colour, and the goods' colours; how they lie ( balls on strings, folded cloth, jars, boxes ).
export const WARES = [
	[ 'ORNAMENTS', RED, [ 0xc9252c, 0xe8c04a, 0x3f7fc0, 0xd9dce0, 0x2f8a52 ], 'balls' ],
	[ 'HOT COCOA', 0x5a3524, [ 0x6b3f2a, 0xf0e6d6, 0xb8262c ], 'jars' ],
	[ 'SCARVES', 0x24466b, [ 0x9c2f3a, 0x2f5f8a, 0xd8c7a0, 0x4d7a56, 0x7a4d7c ], 'cloth' ],
	[ 'CANDLES', 0x8a5a1e, [ 0xf3e6c8, 0xd9a55a, 0xc26b4a, 0x9fb59a ], 'jars' ],
	[ 'TOYS', 0x2f6fb0, [ 0xe8b72e, 0xd8443c, 0x3f8fd0, 0x5fb06a ], 'boxes' ],
	[ 'WAFFLES', 0xc77a1e, [ 0xd9a04a, 0xb87a34, 0xf4ead4 ], 'boxes' ],
	[ 'GIFTS', 0x1f5a3c, [ 0xc9252c, 0xf0ece2, 0x2f7a4a, 0xe0b84a ], 'boxes' ],
	[ 'HOT CIDER', 0x7a2f22, [ 0xb5561f, 0xe0a83a, 0x6b3f2a ], 'jars' ],
];

// What lies behind the counter and on it, lit: three shelves at the back and a row before it. W wide, back at z0, the counter's front at z1.
function goods( m, [ , , hues, how ], W, z0, z1, far ) {

	const hue = k => hues[ ( k * 7 + 3 ) % hues.length ];
	m.lit( 0.75, () => m.quad( [ - W / 2, 0.95, z0 ], [ W / 2, 0.95, z0 ], [ W / 2, 2.3, z0 ], [ - W / 2, 2.3, z0 ], WARM ) );
	// (Its ends inside, as warm as its back.)
	m.lit( 0.6, () => { for ( const s of [ - 1, 1 ] ) { const x = s * ( W / 2 + 0.02 ), p = s > 0 ? z0 : z1 - 0.35, q = s > 0 ? z1 - 0.35 : z0; m.quad( [ x, 0.95, p ], [ x, 0.95, q ], [ x, 2.3, q ], [ x, 2.3, p ], WARM ); } } );
	const count = far ? 5 : 9;
	m.lit( 0.35, () => {

		for ( let row = 0; row < 3; row ++ ) {

			const y = 1.12 + row * 0.42;
			if ( ! far ) m.box( 0, y - 0.04, z0 + 0.14, W - 0.1, 0.03, 0.26, WOOD, 'YZ' );
			for ( let i = 0; i < count; i ++ ) {

				const x = ( ( i + 0.5 ) / count - 0.5 ) * ( W - 0.25 ), k = row * 5 + i, wide = ( W - 0.25 ) / count * 0.78;
				if ( how === 'balls' && ! far ) m.lump( [ x, y + 0.13, z0 + 0.2 ], [ 0.1, 0.11, 0.1 ], hue( k ), { sides: 5, rows: 3 } );
				else if ( how === 'cloth' ) m.box( x, y + 0.14, z0 + 0.12, wide, 0.34, 0.05, hue( k ), 'Z' );
				else m.box( x, y + ( how === 'jars' ? 0.1 : 0.13 ), z0 + 0.16, wide * ( how === 'jars' ? 0.6 : 0.9 ), how === 'jars' ? 0.2 : 0.18 + ( k % 3 ) * 0.05, 0.18, hue( k ), far ? 'Z' : 'xXYZ' );

			}

		}

		// (And hung on the walls at its ends, which is what's seen of it driving by.)
		if ( ! far ) for ( const s of [ - 1, 1 ] ) for ( let i = 0; i < 9; i ++ ) m.box( s * ( W / 2 - 0.05 ), 1.24 + Math.floor( i / 3 ) * 0.38, z0 + 0.62 + ( i % 3 ) * 0.42, 0.08, how === 'cloth' ? 0.32 : 0.24, how === 'jars' ? 0.2 : 0.3, hue( i + ( s > 0 ? 4 : 0 ) ), s > 0 ? 'xYZ' : 'XYZ' );
		if ( ! far ) for ( let i = 0; i < 8; i ++ ) m.box( ( ( i + 0.5 ) / 8 - 0.5 ) * ( W - 0.4 ), 1.07, z1 - 0.18, 0.2, 0.12 + ( i % 3 ) * 0.05, 0.2, hue( i * 3 + 1 ), 'xXYZ' );

	} );

}

// Little warm bulbs along a line.
const bulbs = ( m, a, b, count, size = 0.035 ) => m.lit( 1, () => { for ( let i = 0; i <= count; i ++ ) { const t = i / count; m.box( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t, a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t, size * 2, size * 2, size * 2, 0xffe6ae, 'xXZ' ); } } );

// Bryant Park's: a hut of green iron and glass, its long roof of frosted panes, a round arch in each glass gable.
const hut = ( wares, far ) => made( m => {

	const W = 3.0, D = 2.3, H = 2.45, R = 3.3, z1 = D / 2, z0 = - D / 2;
	// (Its foot, its corners and back, the counter.)
	m.box( 0, 0.45, 0.05, W, 0.9, D - 0.1, GREEN, 'xXz' );
	m.box( 0, 0.47, z1 - 0.15, W, 0.94, 0.3, GREEN, 'Z' );
	m.box( 0, 0.96, z1 - 0.12, W, 0.05, 0.5, 0xb08a5a, 'YZ' );
	m.quad( [ W / 2, 0.9, z0 ], [ - W / 2, 0.9, z0 ], [ - W / 2, H, z0 ], [ W / 2, H, z0 ], GREEN );
	for ( const s of [ - 1, 1 ] ) for ( const z of [ z0 + 0.05, z1 - 0.05 ] ) m.box( s * ( W / 2 - 0.05 ), H / 2, z, 0.1, H, 0.1, GREEN, 'xXzZ' );
	goods( m, wares, W - 0.2, z0 + 0.35, z1, far );
	// (Glass at the sides, lit from inside, and in the gables.)
	m.lit( 0.42, () => { for ( const s of [ - 1, 1 ] ) {

		const x = s * W / 2, a = [ x, 0.92, s > 0 ? z1 : z0 ], b = [ x, 0.92, s > 0 ? z0 : z1 ];
		m.quad( a, b, [ x, H, b[ 2 ] ], [ x, H, a[ 2 ] ], 0xbfcdbf );
		m.quad( [ x, H, a[ 2 ] ], [ x, H, b[ 2 ] ], [ x, R, 0 ], [ x, R, 0 ], FROST );

	} } );
	// (The roof: frosted panes between green bars, out over the counter.)
	const slope = ( z, y ) => { m.lit( 0.3, () => { const q = z > 0 ? 1 : - 1, L = [ - W / 2 - 0.06, y, z ], P = [ W / 2 + 0.06, y, z ]; if ( q > 0 ) m.quad( L, P, [ P[ 0 ], R, 0 ], [ L[ 0 ], R, 0 ], FROST ); else m.quad( P, L, [ L[ 0 ], R, 0 ], [ P[ 0 ], R, 0 ], FROST ); } ); };
	const over = z1 + 0.35, low = H - 0.12;
	slope( over, low ); slope( z0 - 0.08, H );
	m.quad( [ W / 2, low - 0.02, over ], [ - W / 2, low - 0.02, over ], [ - W / 2, R - 0.03, 0 ], [ W / 2, R - 0.03, 0 ], 0x4a5a52 );
	// (Its board.)
	m.lit( 0.55, () => m.words( wares[ 0 ], [ 0, 2.2, z1 + 0.02 ], [ 1, 0, 0 ], 0.28, wares[ 1 ], { wide: W - 0.25, squeeze: 0.9 } ) );
	if ( far ) return;
	for ( let i = 0; i <= 5; i ++ ) { const x = ( i / 5 - 0.5 ) * ( W + 0.1 ); m.pipe( [ x, low + 0.02, over ], [ x, R + 0.02, 0 ], 0.022, GREEN, 3 ); m.pipe( [ x, R + 0.02, 0 ], [ x, H + 0.02, z0 - 0.08 ], 0.022, GREEN, 3 ); }
	m.pipe( [ - W / 2 - 0.08, R + 0.02, 0 ], [ W / 2 + 0.08, R + 0.02, 0 ], 0.04, GREEN, 4 );
	m.box( 0, low, over, W + 0.14, 0.09, 0.05, GREEN, 'xXyzZ' );
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( W / 2 + 0.012 ), ring = k => [ x, H + 0.06 + Math.sin( k ) * 0.42, Math.cos( k ) * 0.42 ];
		for ( let i = 0; i < 7; i ++ ) m.pipe( ring( i / 7 * Math.PI ), ring( ( i + 1 ) / 7 * Math.PI ), 0.02, GREEN, 3 );
		m.pipe( [ x, H, z0 ], [ x, H, z1 ], 0.03, GREEN, 3 ); m.pipe( [ x, 0.92, 0 ], [ x, R, 0 ], 0.02, GREEN, 3 );

	}

	bulbs( m, [ - W / 2, low - 0.08, over ], [ W / 2, low - 0.08, over ], 9 );

} );

// Union Square's and Columbus Circle's: a wooden booth under a ridged roof of red and white stripes, a garland along it, a wreath.
const booth = ( wares, far ) => made( m => {

	const W = 3.0, D = 2.4, H = 2.35, R = 3.25, z1 = D / 2, z0 = - D / 2, STRIPES = far ? 5 : 11;
	m.box( 0, 0.48, 0.05, W, 0.96, D - 0.1, WOOD, 'xXz' );
	m.box( 0, 0.48, z1 - 0.15, W, 0.96, 0.3, WOOD, 'Z' );
	m.box( 0, 0.98, z1 - 0.1, W, 0.05, 0.56, 0xb68c60, 'YZ' );
	for ( const s of [ - 1, 1 ] ) for ( const z of [ z0 + 0.05, z1 - 0.05 ] ) m.box( s * ( W / 2 - 0.05 ), H / 2, z, 0.1, H, 0.1, WHITE, 'xXzZ' );
	m.quad( [ W / 2, 0.9, z0 ], [ - W / 2, 0.9, z0 ], [ - W / 2, H, z0 ], [ W / 2, H, z0 ], WHITE );
	goods( m, wares, W - 0.2, z0 + 0.35, z1, far );
	for ( const s of [ - 1, 1 ] ) {

		const x = s * W / 2, a = s > 0 ? z1 : z0, b = - a;
		m.quad( [ x, 0.96, a ], [ x, 0.96, b ], [ x, H, b ], [ x, H, a ], WHITE );
		m.quad( [ x, H, a ], [ x, H, b ], [ x, R, 0 ], [ x, R, 0 ], s > 0 ? RED : WHITE );

	}

	const over = z1 + 0.3, low = H - 0.1;
	for ( let i = 0; i < STRIPES; i ++ ) {

		const x0 = ( i / STRIPES - 0.5 ) * ( W + 0.2 ), x1 = ( ( i + 1 ) / STRIPES - 0.5 ) * ( W + 0.2 ), hex = i % 2 ? WHITE : RED;
		sheet( m, [ x0, low, over ], [ x1, low, over ], [ x1, R, 0 ], [ x0, R, 0 ], hex );
		sheet( m, [ x1, H, z0 - 0.1 ], [ x0, H, z0 - 0.1 ], [ x0, R, 0 ], [ x1, R, 0 ], hex );
		m.quad( [ x0, low - 0.24, over + 0.01 ], [ x1, low - 0.24, over + 0.01 ], [ x1, low, over ], [ x0, low, over ], hex );

	}

	m.lit( 0.5, () => m.words( wares[ 0 ], [ 0, 2.02, z1 + 0.04 ], [ 1, 0, 0 ], 0.25, wares[ 1 ], { wide: W - 0.5, squeeze: 0.9 } ) );
	if ( far ) return;
	for ( let i = 0; i < 6; i ++ ) m.pipe( [ ( i / 6 - 0.5 ) * W, low + 0.02 - ( i % 2 ) * 0.1, over + 0.05 ], [ ( ( i + 1 ) / 6 - 0.5 ) * W, low - 0.08 + ( i % 2 ) * 0.1, over + 0.05 ], 0.06, FIR, 5 );
	bulbs( m, [ - W / 2, low - 0.03, over + 0.12 ], [ W / 2, low - 0.03, over + 0.12 ], 11 );
	for ( const s of [ - 1, 1 ] ) { const x = s * ( W / 2 + 0.04 ), at = k => [ x, H + 0.28 + Math.sin( k ) * 0.24, Math.cos( k ) * 0.24 ]; for ( let i = 0; i < 8; i ++ ) m.pipe( at( i / 8 * TAU ), at( ( i + 1 ) / 8 * TAU ), 0.06, FIR, 4 ); m.box( x + s * 0.05, H + 0.05, 0, 0.05, 0.16, 0.2, RED, 'xXyYzZ' ); }

} );

// A fir in a red tub, lit.
const fir = far => made( m => {

	const sides = far ? 6 : 9;
	m.turned( 0, 0, [ [ 0, 0.26 ], [ 0.42, 0.34 ] ], RED, sides );
	m.pipe( [ 0, 0.4, 0 ], [ 0, 0.8, 0 ], 0.06, 0x4a3a2c, 4 );
	const tiers = far ? 3 : 5;
	for ( let i = 0; i < tiers; i ++ ) { const u = i / tiers, r = 0.85 * ( 1 - u * 0.85 ), y = 0.6 + u * 2.1; m.turned( 0, 0, [ [ y, r ], [ y + 2.9 / tiers * 0.95, 0.03 ] ], [ i % 2 ? 0x2a5234 : FIR ], sides, { cap: false } ); m.turned( 0, 0, [ [ y + 0.12, 0.05 ], [ y, r ] ], 0x1c3a26, sides, { cap: false } ); }
	m.lit( 1, () => {

		for ( let i = 0; i < ( far ? 8 : 34 ); i ++ ) { const u = ( i + 0.5 ) / ( far ? 8 : 34 ), k = i * 2.4, r = 0.86 * ( 1 - u * 0.95 ) + 0.02; m.box( Math.sin( k ) * r, 0.68 + u * 2.3, Math.cos( k ) * r, 0.06, 0.06, 0.06, 0xffe2a0, 'xXYzZ' ); }
		m.lump( [ 0, 3.12, 0 ], [ 0.11, 0.15, 0.11 ], 0xfff0c0, { sides: 5, rows: 2 } );

	} );

} );

for ( const [ i, wares ] of WARES.entries() ) for ( const [ name, make ] of [ [ 'winterhut', hut ], [ 'winterbooth', booth ] ] ) {

	KIT[ `${ name }${ i }` ] = () => make( wares, false );
	KIT[ `${ name }${ i }-far` ] = () => make( wares, true );

}

KIT.winterfir = () => fir( false );
KIT[ 'winterfir-far' ] = () => fir( true );
