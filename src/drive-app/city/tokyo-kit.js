import { Making, spotOf } from './new-york-paint.js';
import { KIT, WELL } from './new-york-kit.js';

// What stands on Tokyo's streets, made here in code and painted with new-york-paint.js's one material, so that it goes in
// the same one draw as New York's things do (new-york-kerb.js): concrete poles with their crossarms and transformers
// (tokyo-plan.js strings the wires), tall cloth banners outside the shops, round orange mirrors at blind corners, the
// three-sided stop sign, bicycles with baskets, the subway's roofed stairs, traffic lights that lie on their side, and the
// red gates that stand in rows up Kyoto's Fushimi Inari (kyoto-plan.js).
// Each stands on y = 0, its middle over the origin, its front to +z. Names no brand; the words are only what such things say.

const CONCRETE = 0xa9a69e, STEEL = 0x8d9396, PALE = 0xd9dcda, DARK = 0x24272a, ORANGE = 0xe2621b, WHITE = 0xf2f2ee, RED = 0xc3221f, BLUE = 0x1f4f9c;

const made = fn => { const m = new Making(); fn( m ); return m; };
// A picture off the sheet that lies there on its side, its top to the left: hung upright, seen from +z and from -z.
function hung( m, x, z, wide, top, bottom, picture, hex = 0xffffff, gap = 0.012 ) {

	const a = x - wide / 2, b = x + wide / 2;
	m.quad( [ a, top, z + gap ], [ a, bottom, z + gap ], [ b, bottom, z + gap ], [ b, top, z + gap ], hex, picture );
	m.quad( [ b, top, z - gap ], [ b, bottom, z - gap ], [ a, bottom, z - gap ], [ a, top, z - gap ], hex, picture );

}

/** Where the wires hang from a pole: [ m along its arm, m up ] (tokyo-plan.js). */
export const HANGS = [ [ - 0.85, 9.72 ], [ 0, 9.72 ], [ 0.85, 9.72 ], [ - 0.6, 8.42 ], [ 0.6, 8.42 ] ];
/** And the thick bundles of the telephones and the rest, lower: [ along, up, how thick ]. */
export const BUNDLES = [ [ 0.2, 6.35, 0.085 ], [ - 0.2, 5.95, 0.06 ] ];

// A pole: concrete, its foot in yellow and black, two crossarms, and (drums) the transformers up under them; an advert for somebody's clinic at the height of a hand.
const pole = ( far, drums, advert ) => made( m => {

	if ( far ) {

		m.pipe( [ 0, 0, 0 ], [ 0, 10.6, 0 ], 0.17, CONCRETE, 4, 0.1 );
		for ( const y of [ 9.6, 8.3 ] ) m.box( 0, y, 0, 2, 0.09, 0.09, STEEL, 'xXYyzZ' );
		if ( drums ) for ( const s of [ - 1, 1 ] ) m.pipe( [ s * 0.44, 6.95, 0 ], [ s * 0.44, 7.85, 0 ], 0.26, STEEL, 5 );
		return;

	}

	m.turned( 0, 0, [ [ - 0.3, 0.175 ], [ 0.5, 0.172 ], [ 0.78, 0.17 ], [ 1.06, 0.168 ], [ 1.34, 0.166 ], [ 1.62, 0.164 ], [ 10.6, 0.1 ] ], [ CONCRETE, 0xe5b514, 0x1d1d1d, 0xe5b514, 0x1d1d1d, CONCRETE ], 9 );
	for ( const [ y, long ] of [ [ 9.55, 2.1 ], [ 8.25, 1.6 ] ] ) {

		m.box( 0, y, 0.12, long, 0.085, 0.085, STEEL, 'xXYyzZ' );
		for ( const s of [ - 1, 1 ] ) m.pipe( [ s * long * 0.36, y - 0.04, 0.12 ], [ 0, y - 0.62, 0.08 ], 0.022, STEEL, 3 );
		for ( const x of long > 2 ? [ - 0.85, 0, 0.85 ] : [ - 0.6, 0.6 ] ) m.turned( x, 0.12, [ [ y + 0.04, 0.035 ], [ y + 0.08, 0.062 ], [ y + 0.13, 0.04 ], [ y + 0.17, 0.05 ] ], WHITE, 6 );

	}

	if ( drums ) {

		m.box( 0, 6.9, 0, 1.5, 0.08, 0.2, STEEL, 'xXYyzZ' );
		for ( const s of [ - 1, 1 ] ) {

			m.turned( s * 0.46, 0, [ [ 6.95, 0.25 ], [ 7.0, 0.27 ], [ 7.78, 0.27 ], [ 7.88, 0.18 ] ], 0xa7adae, 10 );
			m.pipe( [ s * 0.46, 7.88, 0 ], [ s * 0.46, 8.1, 0 ], 0.04, 0x6b4a35, 5 );
			m.pipe( [ s * 0.46, 8.08, 0 ], [ s * 0.6, 8.3, 0.1 ], 0.012, DARK, 3 );

		}

	}

	// The boxes and loops of the lines lower down, bolts to climb by.
	m.box( 0.02, 5.7, 0.2, 0.26, 0.5, 0.16, 0x33373a, 'xXyYZ' );
	m.box( - 0.32, 6.15, 0.02, 0.62, 0.05, 0.05, STEEL, 'xYyzZ' );
	m.pipe( [ 0.17, 0.2, 0.02 ], [ 0.14, 5.5, 0.02 ], 0.028, 0x8b8a83, 4 );
	for ( let i = 0; i < 9; i ++ ) { const s = i % 2 ? 1 : - 1, y = 2.4 + i * 0.52; m.box( s * 0.22, y, 0, 0.16, 0.025, 0.025, STEEL, 'xXYzZ' ); }
	if ( advert !== null ) hung( m, 0, 0, 0.42, 3.55, 2.0, `denchu${ advert }`, 0xffffff, 0.185 );

} );

// A banner on a pole in a weight: tall cloth, a word down it.
const nobori = ( which, far = false ) => made( m => {

	m.pipe( [ - 0.3, 0, 0 ], [ - 0.3, 2.55, 0 ], 0.016, WHITE, far ? 3 : 5 );
	hung( m, 0.02, 0, 0.6, 2.46, 0.66, `nobori${ which }` );
	if ( far ) return;
	m.pipe( [ - 0.3, 2.49, 0 ], [ 0.33, 2.49, 0 ], 0.012, WHITE, 4 );
	m.turned( - 0.3, 0, [ [ 0, 0.21 ], [ 0.13, 0.19 ], [ 0.16, 0.05 ] ], BLUE, 10 );

} );

// The mirror at a blind corner: orange post, a round one (or two) looking each way, under a little hood.
const mirror = ( far = false ) => made( m => {

	m.pipe( [ 0, - 0.1, 0 ], [ 0, 3.3, 0 ], 0.045, ORANGE, far ? 3 : 7 );
	for ( const s of [ - 1, 1 ] ) {

		const sides = far ? 6 : 14, turn = s * 0.75, c = Math.cos( turn ), k = Math.sin( turn ), at = ( a, r, out ) => { const x = Math.sin( a ) * r, y = Math.cos( a ) * r; return [ s * 0.36 + x * c + out * k, 2.85 + y, - x * k + out * c ]; };
		for ( let i = 0; i < sides; i ++ ) {

			const a = - i / sides * Math.PI * 2, b = - ( i + 1 ) / sides * Math.PI * 2, high = Math.cos( ( a + b ) / 2 );
			// (The glass: sky above, street below. Orange round it and behind.)
			const mid = at( 0, 0, 0.12 );
			m.quad( mid, mid, at( a, 0.33, 0.08 ), at( b, 0.33, 0.08 ), high > 0 ? 0xb9d0df : 0x767c7e );
			m.quad( at( a, 0.33, 0.08 ), at( a, 0.4, 0.05 ), at( b, 0.4, 0.05 ), at( b, 0.33, 0.08 ), ORANGE );
			m.quad( at( 0, 0, 0 ), at( 0, 0, 0 ), at( b, 0.4, 0.05 ), at( a, 0.4, 0.05 ), 0xc4551a );

		}

	}

} );

// 'Stop': a red triangle on its point, on a grey post.
const tomare = ( far = false ) => made( m => {

	m.pipe( [ 0, - 0.1, 0 ], [ 0, 2.75, 0 ], 0.034, PALE, far ? 3 : 6 );
	const p = ( x, y, z ) => [ x, 2.42 + y, z ];
	const [ u0, v0, u1, v1 ] = spotOf( 'tomare' );
	for ( const [ x, y ] of [ [ 0, - 0.38 ], [ 0.42, 0.36 ], [ - 0.42, 0.36 ] ] ) m.point( p( x, y, 0.05 ), [ 0, 0, 1 ], 0xffffff, u0 + ( u1 - u0 ) * ( 0.5 + x ), v0 + ( v1 - v0 ) * ( y + 0.5 ) );
	m.quad( p( 0, - 0.36, 0.035 ), p( 0, - 0.36, 0.035 ), p( - 0.4, 0.33, 0.035 ), p( 0.4, 0.33, 0.035 ), 0x9ea3a4 );

} );

// Bicycles on their stands, with a basket in front, a chair for a child on one.
function cycle( m, x, hex, far, lean = 0 ) {

	const at = ( z, y, side = 0 ) => [ x + side + lean * y, y, z ];
	for ( const z of [ - 0.5, 0.5 ] ) {

		const n = far ? 6 : 12;
		for ( let i = 0; i < n; i ++ ) { const a = i / n * Math.PI * 2, b = ( i + 1 ) / n * Math.PI * 2; m.pipe( at( z + Math.sin( a ) * 0.31, 0.33 + Math.cos( a ) * 0.31 ), at( z + Math.sin( b ) * 0.31, 0.33 + Math.cos( b ) * 0.31 ), 0.018, 0x1c1c1c, 3 ); }

	}

	for ( const [ a, b ] of [ [ [ - 0.5, 0.33 ], [ - 0.12, 0.3 ] ], [ [ - 0.12, 0.3 ], [ - 0.22, 0.84 ] ], [ [ - 0.12, 0.3 ], [ 0.36, 0.72 ] ], [ [ 0.5, 0.33 ], [ 0.33, 1.0 ] ], [ [ - 0.5, 0.33 ], [ - 0.19, 0.66 ] ] ] ) m.pipe( at( ...a ), at( ...b ), 0.02, hex, 3 );
	m.box( x + lean * 0.86, 0.87, - 0.24, 0.17, 0.07, 0.26, 0x2a2320, 'xXYzZ' );
	m.box( x + lean * 0.8, 0.8, 0.6, 0.36, 0.24, 0.27, far ? 0x6d7173 : 0x9b9fa0, 'xXyzZ', { Z: 'mesh', z: 'mesh', x: 'mesh', X: 'mesh' } );
	if ( far ) return;
	m.pipe( at( 0.3, 1.02, - 0.26 ), at( 0.3, 1.02, 0.26 ), 0.014, 0x9b9fa0, 4 );
	m.box( x + lean * 0.7, 0.68, - 0.52, 0.14, 0.02, 0.34, 0x5a5e60, 'xXYzZ' );

}

const chari = ( far = false ) => made( m => { cycle( m, - 0.62, 0x9fb3b8, far, 0.05 ); cycle( m, - 0.05, 0x3a4f3f, far, 0.05 ); cycle( m, 0.55, 0xa53a35, far, 0.05 ); } );
const chari2 = ( far = false ) => made( m => { cycle( m, - 0.3, 0x2c3f66, far, 0.05 ); cycle( m, 0.32, 0xd8d2c2, far, 0.05 ); if ( ! far ) { m.box( - 0.28, 1.0, - 0.55, 0.32, 0.36, 0.3, 0x2b2d30, 'xXyYzZ' ); } } );

// The way down to the subway: pale walls to the hip, glass over them, a flat roof on steel, the lit blue board over the way in.
const chika = ( far = false, board = 'chika' ) => made( m => {

	const { long, wide } = WELL, z = wide / 2 + 0.16, x0 = - long / 2 - 0.1, x1 = long / 2 + 0.16, GLASS = 0x9db8bd;
	for ( const s of [ 1, - 1 ] ) {

		m.box( 0.03, 0.5, s * z, long + 0.3, 1.02, 0.2, 0xcfccc3, 'xXYzZ' );
		m.box( 0.03, 1.72, s * z, long + 0.2, 1.36, 0.03, GLASS, 'zZ' );
		for ( let i = 0; i <= ( far ? 1 : 4 ); i ++ ) m.box( x0 + 0.1 + ( x1 - x0 - 0.2 ) * i / ( far ? 1 : 4 ), 1.75, s * z, 0.08, 1.5, 0.1, PALE, 'xXzZ' );

	}

	m.box( x1, 1.25, 0, 0.2, 2.5, wide + 0.52, 0xcfccc3, 'xX' );
	m.box( 0, 2.62, 0, long + 0.9, 0.26, wide + 0.9, 0xe4e4df, 'xXyYzZ' );
	m.lit( 0.75, () => {

		// (The board across the front, and one along each side.)
		const y0 = 2.3, y1 = 2.86, x = x0 - 0.42, w = wide / 2 + 0.44;
		m.quad( [ x, y0, - w ], [ x, y0, w ], [ x, y1, w ], [ x, y1, - w ], 0xffffff, board );
		for ( const s of [ 1, - 1 ] ) m.quad( [ s * - 0.9 - 0.2, 2.5, s * ( wide / 2 + 0.47 ) ], [ s * 0.9 - 0.2, 2.5, s * ( wide / 2 + 0.47 ) ], [ s * 0.9 - 0.2, 2.76, s * ( wide / 2 + 0.47 ) ], [ s * - 0.9 - 0.2, 2.76, s * ( wide / 2 + 0.47 ) ], 0xffffff, board );

	} );
	if ( far ) return;
	// The post beside it with the mark on top, a rail down the middle, yellow tiles for whoever can't see at the top step.
	m.pipe( [ x0 - 0.1, 0, z + 0.42 ], [ x0 - 0.1, 3.5, z + 0.42 ], 0.05, STEEL, 6 );
	m.lit( 0.8, () => m.box( x0 - 0.1, 3.72, z + 0.42, 0.62, 0.62, 0.16, 0x2377c4, 'xXyYzZ' ) );
	for ( const s of [ 1, - 1 ] ) { m.pipe( [ x0 - 0.1 - s * 0.16, 3.55, z + 0.42 + s * 0.1 ], [ x0 - 0.1 - s * 0.16, 3.9, z + 0.42 + s * 0.1 ], 0.035, WHITE, 4 ); m.pipe( [ x0 - 0.1 + s * 0.16, 3.55, z + 0.42 + s * 0.1 ], [ x0 - 0.1 + s * 0.16, 3.9, z + 0.42 + s * 0.1 ], 0.035, WHITE, 4 ); m.pipe( [ x0 - 0.26, 3.9, z + 0.42 + s * 0.1 ], [ x0 - 0.1, 3.66, z + 0.42 + s * 0.1 ], 0.03, WHITE, 4 ); m.pipe( [ x0 + 0.06, 3.9, z + 0.42 + s * 0.1 ], [ x0 - 0.1, 3.66, z + 0.42 + s * 0.1 ], 0.03, WHITE, 4 ); }
	m.box( x0 - 0.35, 0.02, 0, 0.32, 0.03, wide, 0xe3b81f, 'xXYzZ' );

} );

/* The traffic lights: a pale post, an arm over the lanes, and the three lamps side by side in one long head: green, amber and red, the red
   nearest the middle of the road. As props.js has its own: +x over the road, facing -z. */
const HIGH = 5.35, HEADS = [ 3.55 ], APART = 0.44, FRONT = - 0.2;
const spread = x => ( { red: x - APART, amber: x, green: x + APART } );
/** Where its lamps are, for signals.js: [ along (by colour), out, up (by colour), how big ]. */
export const LAMPS = HEADS.map( x => [ spread( x ), FRONT, { red: HIGH, amber: HIGH, green: HIGH }, 1.12 ] );

const shingo = () => made( m => {

	m.turned( 0, 0, [ [ - 0.3, 0.12 ], [ 0.4, 0.115 ], [ 6.1, 0.08 ], [ 6.16, 0.03 ] ], PALE, 8 );
	const arm = HEADS.at( - 1 ) + 0.75;
	m.pipe( [ 0, HIGH + 0.34, 0 ], [ arm, HIGH + 0.4, 0 ], 0.045, PALE, 6, 0.035 );
	m.pipe( [ 0, HIGH - 0.25, 0 ], [ 1.6, HIGH + 0.34, 0 ], 0.025, PALE, 4 );
	for ( const x of HEADS ) {

		m.box( x, HIGH, - 0.08, 1.42, 0.46, 0.2, PALE, 'xXyYzZ' );
		for ( const s of [ - 0.5, 0.5 ] ) m.pipe( [ x + s, HIGH + 0.2, - 0.04 ], [ x + s, HIGH + 0.38, 0 ], 0.025, PALE, 4 );
		for ( const [ at, hex ] of [ [ x - APART, 0x5a120c ], [ x, 0x583a07 ], [ x + APART, 0x0a4530 ] ] ) {

			const ring = k => [ at - Math.sin( k ) * 0.165, HIGH + Math.cos( k ) * 0.165 ];
			for ( let j = 0; j < 10; j ++ ) {

				const [ a, b ] = [ ring( j / 10 * 6.2832 ), ring( ( j + 1 ) / 10 * 6.2832 ) ];
				m.quad( [ at, HIGH, - 0.186 ], [ at, HIGH, - 0.186 ], [ a[ 0 ], a[ 1 ], - 0.186 ], [ b[ 0 ], b[ 1 ], - 0.186 ], hex );
				if ( j > 2 && j < 7 ) continue;
				m.quad( [ b[ 0 ], b[ 1 ], - 0.18 ], [ a[ 0 ], a[ 1 ], - 0.18 ], [ a[ 0 ], a[ 1 ], - 0.38 ], [ b[ 0 ], b[ 1 ], - 0.38 ], PALE );
				m.quad( [ a[ 0 ], a[ 1 ], - 0.18 ], [ b[ 0 ], b[ 1 ], - 0.18 ], [ b[ 0 ], b[ 1 ], - 0.38 ], [ a[ 0 ], a[ 1 ], - 0.38 ], 0x5c6062 );

			}

		}

	}

	// The crossing's own pair, red over green, and the yellow box with the button.
	m.box( 0.24, 2.75, 0.02, 0.24, 0.72, 0.34, PALE, 'xXyYzZ' );
	m.lit( 0.45, () => { m.quad( [ 0.365, 2.42, 0.16 ], [ 0.365, 2.42, - 0.12 ], [ 0.365, 2.74, - 0.12 ], [ 0.365, 2.74, 0.16 ], 0x0d3f33 ); m.quad( [ 0.365, 2.77, 0.16 ], [ 0.365, 2.77, - 0.12 ], [ 0.365, 3.08, - 0.12 ], [ 0.365, 3.08, 0.16 ], RED ); } );
	m.box( 0.02, 1.15, 0.13, 0.16, 0.3, 0.1, 0xe0b52a, 'xXyYZ' );

} );

// The garden walls along the lanes, a length of 3 m (tokyo-plan.js's WALL): grey blocks with a row of pierced ones, plaster under a cap of tiles, a clipped hedge on a low kerb.
const hei = ( sort, far = false ) => made( m => {

	const L = 3.02;
	if ( sort === 0 ) {

		m.box( 0, 0.55, 0, L, 1.3, 0.13, 0xa3a29c, 'xXYzZ' );
		if ( far ) return;
		// (The joints: a dark line to a course and the pillars between, on both faces.)
		for ( const s of [ - 1, 1 ] ) { for ( const y of [ 0.2, 0.42, 0.64, 0.86, 1.08 ] ) m.box( 0, y, s * 0.066, L, 0.014, 0.004, 0x7f7e79, 'zZ' ); for ( const x of [ - 0.9, 0, 0.9 ] ) m.box( x, 0.97, s * 0.067, 0.3, 0.13, 0.004, 0x5d5c58, 'zZ' ); }
		m.box( 0, 1.22, 0, L, 0.06, 0.17, 0xb4b3ac, 'xXYyzZ' );

	} else if ( sort === 1 ) {

		m.box( 0, 0.55, 0, L, 1.35, 0.16, 0xe0d6c2, 'xXzZ' );
		m.box( 0, 0.06, 0, L, 0.36, 0.2, 0x8c867b, 'xXzZ' );
		for ( const s of [ - 1, 1 ] ) s > 0 ? m.quad( [ - L / 2, 1.2, 0.26 ], [ L / 2, 1.2, 0.26 ], [ L / 2, 1.42, 0 ], [ - L / 2, 1.42, 0 ], 0x4a4f55 ) : m.quad( [ L / 2, 1.2, - 0.26 ], [ - L / 2, 1.2, - 0.26 ], [ - L / 2, 1.42, 0 ], [ L / 2, 1.42, 0 ], 0x4a4f55 );
		if ( ! far ) { m.pipe( [ - L / 2, 1.43, 0 ], [ L / 2, 1.43, 0 ], 0.05, 0x3d4247, 5 ); for ( let i = 0; i < 9; i ++ ) { const x = - L / 2 + ( i + 0.5 ) * L / 9; for ( const s of [ - 1, 1 ] ) m.pipe( [ x, 1.215, s * 0.255 ], [ x, 1.43, 0.0 ], 0.022, 0x41464c, 3 ); } }

	} else {

		m.box( 0, 0.12, 0, L, 0.34, 0.24, 0x9b9a94, 'xXYzZ' );
		m.box( 0, 0.82, 0, L, 1.1, 0.42, 0x3f5f33, 'xXYzZ' );
		if ( ! far ) for ( let i = 0; i < 6; i ++ ) m.lump( [ - 1.25 + i * 0.5, 0.95 + ( i % 2 ) * 0.1, 0 ], [ 0.36, 0.46, 0.27 ], y => y > 0.2 ? 0x55793f : 0x3a5a2f, { sides: 7, rows: 4, rough: 0.35, seed: i + 3 } );

	}

} );

// Pots of plants at a front step.
const hachi = ( far = false ) => made( m => {

	for ( const [ x, z, r, h, pot, leaf, bloom ] of [ [ - 0.55, 0, 0.17, 0.5, 0x9a5a3c, 0x4f7a3c, null ], [ - 0.12, 0.08, 0.13, 0.28, 0xd9d6cc, 0x5f8a45, 0xd0506a ], [ 0.24, - 0.04, 0.2, 0.75, 0x5a6a78, 0x3f6535, null ], [ 0.66, 0.05, 0.14, 0.32, 0x9a5a3c, 0x6d9450, 0xf0c63a ] ].slice( 0, far ? 3 : 4 ) ) {

		m.turned( x, z, [ [ 0, r * 0.75 ], [ r * 1.5, r ], [ r * 1.62, r * 1.08 ] ], pot, far ? 5 : 8 );
		m.lump( [ x, r * 1.5 + h / 2, z ], [ r * 1.35, h / 2 + 0.05, r * 1.35 ], leaf, { sides: far ? 5 : 7, rows: far ? 3 : 5, rough: 0.5, seed: Math.round( h * 100 ) } );
		if ( bloom && ! far ) for ( let i = 0; i < 6; i ++ ) m.lump( [ x + Math.sin( i * 1.9 ) * r, r * 1.5 + h * ( 0.6 + i % 3 * 0.17 ), z + Math.cos( i * 1.9 ) * r ], [ 0.045, 0.04, 0.045 ], bloom, { sides: 5, rows: 3 } );

	}

} );

// One of the thousand gates of Fushimi Inari: vermilion posts on black feet, close enough to touch from inside, the next one a step on.
const senbon = ( far = false ) => made( m => {

	const red = 0xd8411c, black = 0x1d1b1a;
	for ( const s of [ - 1, 1 ] ) {

		m.pipe( [ s * 0.86, 0.34, 0 ], [ s * 0.8, 2.5, 0 ], 0.105, red, far ? 4 : 8, 0.095 );
		m.pipe( [ s * 0.87, - 0.5, 0 ], [ s * 0.86, 0.34, 0 ], 0.125, black, far ? 4 : 8 );

	}

	m.box( 0, 2.1, 0, 1.9, 0.15, 0.09, red, 'xXyYzZ' );
	m.box( 0, 2.44, 0, 2.3, 0.15, 0.2, red, 'xXyYzZ' );
	m.box( 0, 2.59, 0, 2.46, 0.09, 0.27, black, 'xXyYzZ' );

} );

KIT.shingo = shingo;
const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
for ( const [ name, make ] of Object.entries( { mirror, tomare, chari, chika, hachi, senbon } ) ) both( name, make );
both( 'charib', chari2 );
for ( const k of [ 0, 1, 2 ] ) both( `hei${ k }`, far => hei( k, far ) );
// (The same with its board in English alone, for Hong Kong, Singapore and Seoul.)
both( 'chikaen', far => chika( far, 'chikaen' ) );
for ( const k of [ 0, 1, 2, 3, 4, 5 ] ) both( `denchu${ k }`, far => pole( far, k > 2, k % 3 === 2 ? null : k % 3 ) );
for ( const k of [ 0, 1, 2, 3, 4 ] ) both( `nobori${ k }`, far => nobori( k, far ) );
