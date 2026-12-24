import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands along the streets of Kuala Lumpur, Jakarta and Manila, made as east-kit.js's things are and put in the same one draw
// (new-york-kerb.js; east-plan.js says where). Kuala Lumpur: a stall under a striped canopy, plastic tables and stools, a stall of
// flower garlands, a heap of durians on a cart. Jakarta: a food cart with its painted case and little roof, old bicycles for hire in
// sweet colours, a big round concrete pot of leaves. Manila: an ice-cream cart on its big yellow wheels, a grill with skewers and
// smoke, a stand of green coconuts. Each stands on y = 0, its middle over the origin, its front to +z. Names no brand.

const STEEL = 0xa3a8aa, DARK = 0x232527, WOOD = 0x7b5736, RUBBER = 0x1b1c1e, WHITE = 0xeeeeea, RED = 0xb8241c, GREEN = 0x2f8a4a, BLUE = 0x2f6fc0, YELLOW = 0xf0c02e;
const TAU = Math.PI * 2;
const made = fn => { const m = new Making(); fn( m ); return m; };
const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
const sheet = ( m, a, b, c, d, hex, under = hex ) => { m.quad( a, b, c, d, hex ); m.quad( b, a, d, c, under ); };

// A wheel seen from the side ( along z ), or from the front of its cart ( along x ).
function hoop( m, x, y, z, r, far, thick = 0.02, hex = RUBBER, spokes = STEEL, across = false ) {

	const sides = far ? 6 : 12, on = ( i, k ) => { const a = i / sides * TAU, u = Math.cos( a ) * k; return across ? [ x + u, y + Math.sin( a ) * k, z ] : [ x, y + Math.sin( a ) * k, z + u ]; };
	for ( let i = 0; i < sides; i ++ ) { m.pipe( on( i, r ), on( i + 1, r ), thick, hex, 3 ); if ( ! far && i % 2 === 0 ) m.pipe( [ x, y, z ], on( i, r ), 0.007, spokes, 3 ); }

}

// A canopy of canvas in stripes, from its back ( high ) to its front, with a hem that hangs.
function canopy( m, w, back, front, high, low, hexes, far ) {

	const n = far ? hexes.length : 8;
	for ( let i = 0; i < n; i ++ ) {

		const x0 = - w / 2 + w * i / n, x1 = x0 + w / n, hex = hexes[ i % hexes.length ];
		sheet( m, [ x0, low, front ], [ x1, low, front ], [ x1, high, back ], [ x0, high, back ], hex );
		if ( ! far ) sheet( m, [ x0, low - 0.18, front ], [ x1, low - 0.18, front ], [ x1, low, front ], [ x0, low, front ], hex );

	}

}

const stool = ( m, x, z, hex, far ) => { m.box( x, 0.43, z, 0.3, 0.04, 0.3, hex, 'xXYyzZ' ); if ( far ) m.box( x, 0.21, z, 0.22, 0.4, 0.22, hex, 'xXzZ' ); else for ( const a of [ - 1, 1 ] ) for ( const b of [ - 1, 1 ] ) m.box( x + a * 0.12, 0.21, z + b * 0.12, 0.05, 0.42, 0.05, hex, 'xXzZ' ); };
const table = ( m, x, z, hex, far ) => { m.box( x, 0.72, z, 0.78, 0.035, 0.78, hex, 'xXYyzZ' ); if ( far ) m.box( x, 0.36, z, 0.4, 0.7, 0.4, hex, 'xXzZ' ); else for ( const a of [ - 1, 1 ] ) for ( const b of [ - 1, 1 ] ) m.box( x + a * 0.33, 0.35, z + b * 0.33, 0.05, 0.7, 0.05, hex, 'xXzZ' ); };

// --- Kuala Lumpur ----------------------------------------------------------------------------------

// A plastic table in the open, four stools, glasses of tea.
const tables = ( top, seat, far ) => made( m => {

	table( m, 0, 0, top, far );
	for ( const [ x, z ] of [ [ 0, 0.66 ], [ 0, - 0.66 ], [ 0.68, 0 ], [ - 0.68, 0 ] ] ) stool( m, x, z, seat, far );
	if ( far ) return;
	for ( const [ x, z, hex ] of [ [ - 0.18, 0.12, 0xb0703a ], [ 0.2, - 0.1, 0xc98a4a ], [ 0.05, 0.24, 0xf0a0a8 ] ] ) m.turned( x, z, [ [ 0.74, 0.032 ], [ 0.87, 0.042 ], [ 0.875, 0.005 ] ], hex, 7 );
	m.turned( - 0.05, - 0.06, [ [ 0.74, 0.07 ], [ 0.82, 0.075 ], [ 0.84, 0.01 ] ], 0x3f8a55, 8 );

} );

// A cooked-food stall: steel counter, pots, a griddle, a painted board under a striped canopy.
const stall = far => made( m => {

	m.box( 0, 0.46, 0, 2.2, 0.9, 0.8, 0xbfc4c6, 'xXYzZ' );
	m.box( 0, 0.48, 0.405, 2.1, 0.56, 0.01, RED, 'Z' );
	for ( const x of [ - 1.1, 1.1 ] ) for ( const z of [ - 0.5, 0.75 ] ) m.pipe( [ x, 0, z ], [ x, z < 0 ? 2.6 : 2.2, z ], 0.025, STEEL, far ? 3 : 5 );
	canopy( m, 2.5, - 0.6, 0.95, 2.66, 2.2, [ RED, WHITE ], far );
	m.box( - 0.55, 1.12, - 0.05, 0.8, 0.4, 0.46, far ? 0xb9c9c9 : 0x9fb2b4, far ? 'xXYzZ' : 'Yy' );
	if ( far ) return;
	m.box( 0, 0.48, 0.412, 1.8, 0.3, 0.01, YELLOW, 'Z' );
	for ( const x of [ - 0.94, - 0.16 ] ) for ( const z of [ - 0.27, 0.17 ] ) m.pipe( [ x, 0.92, z ], [ x, 1.32, z ], 0.012, STEEL, 3 );
	for ( let i = 0; i < 4; i ++ ) m.box( - 0.84 + i * 0.19, 0.99, - 0.05, 0.16, 0.12, 0.34, [ 0xb5642a, 0xd99a3a, 0x7a3a1c, 0x5f8a3a ][ i ], 'xXYzZ' );
	m.turned( 0.28, 0, [ [ 0.92, 0.24 ], [ 0.95, 0.27 ], [ 0.955, 0.01 ] ], DARK, 12 );
	m.turned( 0.28, 0, [ [ 0.957, 0.19 ], [ 0.97, 0.18 ], [ 0.972, 0.01 ] ], 0xe6c27a, 12 );
	m.turned( 0.8, 0, [ [ 0.92, 0.2 ], [ 1.24, 0.21 ], [ 1.26, 0.17 ], [ 1.3, 0.02 ] ], 0xb3b8ba, 12 );

} );

// Garlands: strings of marigold, jasmine and rose hung in a row, more in heaps on the trestle.
const garlands = far => made( m => {

	m.box( 0, 0.74, 0, 1.7, 0.08, 0.7, WOOD, 'xXYyzZ' );
	m.box( 0, 0.38, 0.33, 1.7, 0.66, 0.02, 0x8a1f6a, 'zZ' );
	for ( const x of [ - 0.84, 0.84 ] ) m.pipe( [ x, 0, - 0.2 ], [ x, 2.1, - 0.2 ], 0.022, STEEL, far ? 3 : 5 );
	m.pipe( [ - 0.9, 2.0, - 0.2 ], [ 0.9, 2.0, - 0.2 ], 0.018, STEEL, 4 );
	canopy( m, 2.0, - 0.5, 0.6, 2.34, 2.08, [ 0xe07a12, GREEN ], far );
	const hexes = [ 0xf09a1e, 0xf6f2e4, 0xe0522a, 0xf4c42e, 0xd23a6a, 0xf6f2e4, 0xf09a1e ];
	hexes.forEach( ( hex, i ) => {

		const x = - 0.72 + i * 0.24, long = 0.72 + ( i * 5 % 3 ) * 0.12;
		if ( far ) { m.box( x, 1.96 - long / 2, - 0.18, 0.14, long, 0.08, hex, 'xXzZ' ); return; }
		for ( const s of [ - 1, 1 ] ) m.pipe( [ x + s * 0.02, 1.98, - 0.17 ], [ x + s * 0.05, 1.98 - long, - 0.17 ], 0.034, hex, 5 );
		m.lump( [ x, 1.95 - long, - 0.17 ], [ 0.08, 0.07, 0.05 ], hexes[ ( i + 2 ) % 7 ], { sides: 6, rows: 4 } );

	} );
	for ( let i = 0; i < ( far ? 3 : 6 ); i ++ ) m.lump( [ - 0.66 + i * ( far ? 0.62 : 0.265 ), 0.83, 0.1 ], [ far ? 0.28 : 0.14, 0.09, 0.2 ], hexes[ i ], { sides: 6, rows: 3 } );

} );

// Durians, heaped on a barrow, a cut one in front.
const durians = far => made( m => {

	for ( const x of [ - 0.6, 0.6 ] ) hoop( m, x, 0.3, - 0.1, 0.29, far, 0.03 );
	m.box( 0, 0.62, 0, 1.4, 0.14, 0.86, WOOD, 'xXYyzZ' );
	for ( const x of [ - 0.6, 0.6 ] ) m.box( x, 0.28, 0.36, 0.06, 0.56, 0.06, WOOD, 'xXzZ' );
	const spots = far ? [ [ - 0.36, 0.82, 0, 0.34 ], [ 0.36, 0.82, 0, 0.34 ] ] : [ [ - 0.5, 0.8, - 0.2, 0.17 ], [ - 0.17, 0.8, - 0.2, 0.18 ], [ 0.18, 0.8, - 0.2, 0.17 ], [ 0.5, 0.8, - 0.2, 0.18 ], [ - 0.48, 0.8, 0.15, 0.17 ], [ - 0.14, 0.8, 0.16, 0.16 ], [ 0.2, 0.8, 0.15, 0.18 ], [ - 0.33, 1.03, - 0.03, 0.17 ], [ 0.02, 1.04, - 0.04, 0.17 ], [ 0.36, 1.03, - 0.04, 0.17 ], [ - 0.14, 1.24, - 0.04, 0.16 ], [ 0.2, 1.24, - 0.04, 0.16 ] ];
	spots.forEach( ( [ x, y, z, r ], i ) => m.lump( [ x, y, z ], [ r * 1.05, r, r * 0.95 ], [ 0x8a8f3a, 0x7a7f34, 0x969a48 ][ i % 3 ], { sides: 7, rows: 5, rough: 0.35, seed: i + 1 } ) );
	if ( ! far ) { m.lump( [ 0.52, 0.76, 0.26 ], [ 0.17, 0.09, 0.13 ], 0xf0d77a, { sides: 7, rows: 4 } ); m.box( 0, 0.5, 0.44, 0.9, 0.26, 0.012, YELLOW, 'zZ' ); m.box( 0, 0.5, 0.448, 0.7, 0.1, 0.008, RED, 'Z' ); }

} );

// --- Jakarta ---------------------------------------------------------------------------------------

// The five-legged cart: a wooden box on two wheels, its glass case painted along the top, a roof of its own, a pot and jars.
const gerobak = ( paint, lid, far ) => made( m => {

	for ( const x of [ - 0.66, 0.66 ] ) hoop( m, x, 0.3, 0.05, 0.29, far, 0.035 );
	m.box( 0, 0.68, 0, 1.24, 0.56, 0.68, paint, 'xXYyzZ' );
	m.box( 0, 1.02, 0, 1.44, 0.05, 0.8, 0xc9a873, 'xXYyzZ' );
	for ( const x of [ - 0.6, 0.6 ] ) for ( const z of [ - 0.3, 0.3 ] ) m.box( x, 1.42, z, 0.045, 0.78, 0.045, paint, 'xXzZ' );
	m.box( 0, 1.72, 0, 1.24, 0.24, 0.66, paint, 'xXzZ' );
	m.box( 0, 1.9, 0, 1.56, 0.06, 0.96, lid, 'xXYyzZ' );
	m.box( 0, 1.24, - 0.3, 1.16, 0.4, 0.02, 0xb9c9c9, 'zZ' );
	for ( const x of [ - 0.5, 0.5 ] ) m.pipe( [ x * 0.6, 0.86, - 0.34 ], [ x * 0.6, 0.92, - 0.82 ], 0.02, WOOD, 4 );
	if ( far ) return;
	m.box( 0, 1.72, 0.336, 1.06, 0.17, 0.01, YELLOW, 'Z' );
	for ( const x of [ - 0.36, - 0.12, 0.12, 0.36 ] ) m.box( x, 1.72, 0.343, 0.14, 0.09, 0.006, RED, 'Z' );
	m.box( 0, 0.68, 0.346, 1.02, 0.34, 0.01, WHITE, 'Z' );
	m.box( 0, 0.68, 0.353, 0.86, 0.18, 0.006, paint, 'Z' );
	m.turned( - 0.34, 0, [ [ 1.05, 0.2 ], [ 1.32, 0.21 ], [ 1.34, 0.18 ], [ 1.38, 0.03 ] ], 0xb3b8ba, 12 );
	for ( let i = 0; i < 4; i ++ ) m.turned( 0.08 + i * 0.13, 0.18, [ [ 1.05, 0.04 ], [ 1.24, 0.038 ], [ 1.27, 0.015 ] ], [ RED, 0x4f2a18, 0x3f8a3a, 0xe8b52a ][ i ], 6 );
	for ( let i = 0; i < 5; i ++ ) m.lump( [ 0.06 + i * 0.11, 1.1, - 0.1 ], [ 0.055, 0.05, 0.055 ], 0xa58a72, { sides: 6, rows: 4 } );
	stool( m, 0.95, 0.35, 0x2d62b0, false );

} );

// Old upright bicycles in a row, sweet colours, a straw hat on some of the bars.
const onthel = ( hexes, far ) => made( m => hexes.forEach( ( hex, i ) => {

	const x = ( i - ( hexes.length - 1 ) / 2 ) * 0.56, on = ( dx, y, z ) => [ x + dx + y * 0.05, y, z ], n = far ? 3 : 4;
	for ( const z of [ 0.55, - 0.53 ] ) hoop( m, x + 0.02, 0.34, z, 0.33, far, 0.02 );
	for ( const [ a, b, r ] of [ [ on( 0, 0.34, - 0.53 ), on( 0, 0.36, - 0.05 ), 0.018 ], [ on( 0, 0.36, - 0.05 ), on( 0, 0.9, - 0.22 ), 0.022 ], [ on( 0, 0.78, - 0.18 ), on( 0, 0.84, 0.34 ), 0.022 ], [ on( 0, 0.36, - 0.05 ), on( 0, 0.74, 0.37 ), 0.022 ], [ on( 0, 0.34, 0.55 ), on( 0, 1.06, 0.3 ), 0.024 ], [ on( 0, 0.34, - 0.53 ), on( 0, 0.78, - 0.18 ), 0.016 ] ] ) m.pipe( a, b, r, hex, n );
	m.box( x + 0.05, 0.95, - 0.24, 0.17, 0.07, 0.25, WOOD, 'xXYyzZ' );
	m.pipe( on( - 0.28, 1.08, 0.2 ), on( 0.28, 1.08, 0.2 ), 0.015, STEEL, 3 );
	if ( far ) return;
	m.box( x + 0.02, 0.7, - 0.55, 0.13, 0.02, 0.4, DARK, 'xXYyzZ' );
	if ( i % 2 === 0 ) { m.turned( x + 0.06, 0.32, [ [ 1.1, 0.2 ], [ 1.12, 0.2 ], [ 1.13, 0.1 ], [ 1.22, 0.085 ], [ 1.24, 0.01 ] ], 0xe6d2a0, 9 ); m.turned( x + 0.06, 0.32, [ [ 1.13, 0.104 ], [ 1.16, 0.1 ] ], hex, 9 ); }

} ) );

// A round concrete pot as wide as a man is tall, with leaves of green and red.
const pot = far => made( m => {

	m.turned( 0, 0, [ [ 0, 0.42 ], [ 0.12, 0.44 ], [ 0.5, 0.66 ], [ 0.62, 0.7 ], [ 0.68, 0.66 ], [ 0.62, 0.58 ], [ 0.6, 0.01 ] ], 0xb5b1a6, far ? 7 : 14 );
	for ( let i = 0; i < ( far ? 3 : 7 ); i ++ ) { const a = i * 2.4, r = i ? 0.32 : 0; m.lump( [ Math.cos( a ) * r, 0.9 + ( i * 3 % 4 ) * 0.07, Math.sin( a ) * r ], [ 0.3, 0.32, 0.3 ], [ 0x4f8a3a, 0x8a2f3f, 0x5f9a44, 0x3f7a34 ][ i % 4 ], { sides: 6, rows: 4, rough: 0.3, seed: i + 3 } ); }

} );

// --- Manila ----------------------------------------------------------------------------------------

// The ice-cream cart: a white and blue box between two big wheels with yellow spokes, three lids, a bell, a little roof on some.
const icecream = far => made( m => {

	for ( const z of [ - 0.4, 0.4 ] ) hoop( m, 0, 0.42, z, 0.4, far, 0.03, YELLOW, YELLOW, true );
	m.box( 0, 0.72, 0, 1.3, 0.46, 0.66, WHITE, 'xXYyzZ' );
	m.box( 0, 0.56, 0, 1.32, 0.1, 0.68, BLUE, 'xXzZ' );
	m.box( 0, 0.92, 0, 1.34, 0.05, 0.7, RED, 'xXzZ' );
	for ( const [ k, hex ] of [ [ - 1, 0x7a3fb0 ], [ 0, YELLOW ], [ 1, 0x4a2a1c ] ] ) m.turned( k * 0.4, 0, far ? [ [ 0.95, 0.15 ], [ 1.05, 0.02 ] ] : [ [ 0.95, 0.15 ], [ 1.0, 0.16 ], [ 1.03, 0.1 ], [ 1.07, 0.03 ], [ 1.12, 0.025 ], [ 1.13, 0.005 ] ], far ? 0xc4c8ca : hex, far ? 6 : 10 );
	for ( const z of [ - 0.24, 0.24 ] ) m.pipe( [ - 0.65, 0.8, z ], [ - 1.0, 0.94, z ], 0.02, WOOD, 4 );
	m.pipe( [ - 1.0, 0.94, - 0.26 ], [ - 1.0, 0.94, 0.26 ], 0.022, WOOD, 4 );
	if ( far ) return;
	for ( const [ x, hex ] of [ [ - 0.42, RED ], [ - 0.14, BLUE ], [ 0.14, GREEN ], [ 0.42, 0xe0602a ] ] ) m.lump( [ x, 0.74, 0.335 ], [ 0.085, 0.085, 0.008 ], hex, { sides: 10, rows: 4 } );
	for ( let i = 0; i < 4; i ++ ) m.turned( 0.56, - 0.2 + i * 0.13, [ [ 0.95, 0.012 ], [ 1.08, 0.045 ], [ 1.085, 0.01 ] ], 0xd9a55a, 6 );
	m.turned( - 0.6, 0.27, [ [ 0.95, 0.05 ], [ 1.0, 0.045 ], [ 1.05, 0.015 ] ], 0xc99a35, 7 );
	m.box( 0.5, 0.2, 0, 0.06, 0.4, 0.06, WOOD, 'xXzZ' );

} );

// The corner grill: a drum cut in half over coals, skewers across it, a tray of sauces, a parasol.
const grill = far => made( m => {

	for ( const x of [ - 0.5, 0.5 ] ) for ( const z of [ - 0.2, 0.2 ] ) m.pipe( [ x, 0, z ], [ x, 0.72, z ], 0.018, DARK, 3 );
	m.box( 0, 0.78, 0, 1.24, 0.2, 0.5, 0x3a3532, 'xXyzZ' );
	m.box( 0, 0.86, 0, 1.18, 0.02, 0.44, 0xd9531e, 'Y' );
	for ( let i = 0; i < ( far ? 4 : 11 ); i ++ ) { const x = - 0.52 + i * ( far ? 0.34 : 0.104 ); m.box( x, 0.915, 0.03, far ? 0.16 : 0.055, 0.035, 0.34, [ 0x8a3a1c, 0xa8501f, 0x74301a ][ i % 3 ], 'xXYzZ' ); if ( ! far ) m.pipe( [ x, 0.92, 0.2 ], [ x, 0.93, 0.42 ], 0.006, 0xd9b87a, 3 ); }
	m.box( 1.0, 0.72, 0, 0.56, 0.04, 0.5, 0x2f6fc0, 'xXYyzZ' );
	m.box( 1.0, 0.36, 0, 0.5, 0.7, 0.44, 0xd9d2c0, 'xXzZ' );
	const sides = far ? 6 : 8, rim = i => [ 0.2 + Math.cos( i / sides * TAU ) * 1.15, 2.02, - 0.35 + Math.sin( i / sides * TAU ) * 1.15 ];
	m.pipe( [ 0.2, 0, - 0.35 ], [ 0.2, 2.42, - 0.35 ], 0.022, STEEL, far ? 3 : 5 );
	for ( let i = 0; i < sides; i ++ ) sheet( m, rim( i + 1 ), rim( i ), [ 0.2, 2.42, - 0.35 ], [ 0.2, 2.42, - 0.35 ], [ RED, YELLOW, BLUE, WHITE ][ i % 4 ] );
	if ( far ) return;
	for ( let i = 0; i < 3; i ++ ) m.turned( 0.84 + i * 0.16, 0.05, [ [ 0.74, 0.055 ], [ 0.9, 0.06 ], [ 0.905, 0.01 ] ], [ 0x4a1c10, 0xd9531e, 0xe6d9b0 ][ i ], 8 );
	stool( m, - 0.95, 0.1, RED, false );

} );

// Green coconuts, heaped on a trestle, a box of ice, a board.
const coconuts = far => made( m => {

	m.box( 0, 0.56, 0, 1.4, 0.07, 0.72, 0x9a7a4c, 'xXYyzZ' );
	for ( const x of [ - 0.6, 0.6 ] ) for ( const z of [ - 0.28, 0.28 ] ) m.box( x, 0.28, z, 0.06, 0.54, 0.06, WOOD, 'xXzZ' );
	const nuts = far ? [ [ - 0.36, 0.74, 0, 0.3 ], [ 0.3, 0.74, 0, 0.3 ] ] : [ ...[ - 0.52, - 0.26, 0, 0.26, 0.52 ].flatMap( x => [ [ x, 0.72, - 0.16, 0.135 ], [ x, 0.72, 0.13, 0.135 ] ] ), [ - 0.38, 0.93, - 0.02, 0.135 ], [ - 0.12, 0.94, - 0.02, 0.135 ], [ 0.14, 0.93, - 0.02, 0.135 ], [ 0.0, 1.13, - 0.02, 0.13 ] ];
	nuts.forEach( ( [ x, y, z, r ], i ) => m.lump( [ x, y, z ], [ r, r * 1.08, r ], [ 0x7fa83a, 0x6f9834, 0x93b04a, 0xc9a43a ][ i % 4 ], { sides: 7, rows: 5 } ) );
	m.box( 1.06, 0.26, 0, 0.56, 0.5, 0.46, 0xe4502a, 'xXzZ' );
	m.box( 1.06, 0.54, 0, 0.6, 0.07, 0.5, WHITE, 'xXYzZ' );
	if ( ! far ) { m.box( 0, 0.36, 0.33, 0.9, 0.28, 0.02, WHITE, 'zZ' ); m.box( 0, 0.36, 0.343, 0.74, 0.12, 0.008, GREEN, 'Z' ); }

} );

both( 'plastik0', far => tables( 0xc92f2a, 0xc92f2a, far ) );
both( 'plastik1', far => tables( 0x2d62b0, 0xe6e4dc, far ) );
both( 'mamak', stall );
both( 'bungarampai', garlands );
both( 'duriancart', durians );
both( 'kakilima0', far => gerobak( 0x2f7fc4, 0xc9cccd, far ) );
both( 'kakilima1', far => gerobak( 0x2f8a55, 0xc4392c, far ) );
both( 'onthel0', far => onthel( [ 0xe86a9a, 0x3fa0d8, 0xf0c02e, 0x7ac26a ], far ) );
both( 'onthel1', far => onthel( [ 0x3fb0a8, 0xe8502a, 0x9a6ad0 ], far ) );
both( 'potbunga', pot );
both( 'sorbetes', icecream );
both( 'ihawan', grill );
both( 'bukocart', coconuts );
