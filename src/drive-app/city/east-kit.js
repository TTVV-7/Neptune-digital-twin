import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands along the streets of Shanghai, Beijing, Bangkok and Cairo, made here in code and painted with new-york-paint.js's
// one material, so that it goes in the same one draw as New York's things do (new-york-kerb.js; east-plan.js says where).
// China: shared bicycles in rows, delivery scooters, a breakfast cart, the white railing at the kerb, a post of red lanterns,
// a pair of stone drums. Bangkok: a noodle cart with its stools, a fruit cart with its glass case, a spirit house on its
// pillar, square concrete poles for a street's wires. Cairo: a bread seller's racks, a coffee house's chairs and water pipe, a
// cane-juice cart, clay water jars, black and white kerb blocks. Each stands on y = 0, its middle over the origin, its front to
// +z. Names no brand.

const STEEL = 0xa3a8aa, DARK = 0x232527, WOOD = 0x7b5736, PALE = 0xa98258, RUBBER = 0x1b1c1e, WHITE = 0xeeeeea, RED = 0xb8241c, GOLD = 0xc99a35, CONCRETE = 0xa9a69e;
const TAU = Math.PI * 2;
const made = fn => { const m = new Making(); fn( m ); return m; };
const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
const sheet = ( m, a, b, c, d, hex, under = hex ) => { m.quad( a, b, c, d, hex ); m.quad( b, a, d, c, under ); };

function hoop( m, x, y, z, r, far, thick = 0.02 ) {

	const sides = far ? 6 : 12, on = ( i, k ) => [ x, y + Math.sin( i / sides * TAU ) * k, z + Math.cos( i / sides * TAU ) * k ];
	for ( let i = 0; i < sides; i ++ ) { m.pipe( on( i, r ), on( i + 1, r ), thick, RUBBER, 3 ); if ( ! far && i % 3 === 0 ) m.pipe( [ x, y, z ], on( i, r ), 0.005, STEEL, 3 ); }

}

// A parasol of cloth in two colours by turns, on a pole.
function parasol( m, x, z, r, top, hexes, far ) {

	const sides = far ? 6 : 8, rim = i => [ x + Math.cos( i / sides * TAU ) * r, top - r * 0.32, z + Math.sin( i / sides * TAU ) * r ];
	m.pipe( [ x, 0, z ], [ x, top, z ], 0.022, STEEL, far ? 3 : 5 );
	for ( let i = 0; i < sides; i ++ ) {

		const a = rim( i ), b = rim( i + 1 ), hex = hexes[ i % hexes.length ], peak = [ x, top, z ];
		sheet( m, b, a, peak, peak, hex );
		if ( ! far ) sheet( m, [ b[ 0 ], b[ 1 ] - 0.14, b[ 2 ] ], [ a[ 0 ], a[ 1 ] - 0.14, a[ 2 ] ], a, b, hex );

	}

}

// A plastic stool.
const stool = ( m, x, z, hex, far ) => { m.box( x, 0.42, z, 0.28, 0.03, 0.28, hex, 'xXYyzZ' ); if ( far ) m.box( x, 0.2, z, 0.2, 0.4, 0.2, hex, 'xXzZ' ); else for ( const a of [ - 1, 1 ] ) for ( const b of [ - 1, 1 ] ) m.box( x + a * 0.12, 0.2, z + b * 0.12, 0.05, 0.41, 0.05, hex, 'xXzZ' ); };

// --- China -----------------------------------------------------------------------------------------

function bicycle( m, x, hex, far ) {

	const on = ( dx, y, z ) => [ x + dx + y * 0.06, y, z ];
	for ( const z of [ 0.52, - 0.5 ] ) hoop( m, x + 0.02, 0.32, z, 0.31, far, 0.022 );
	m.pipe( on( 0, 0.32, - 0.5 ), on( 0, 0.52, - 0.1 ), 0.03, hex, far ? 3 : 5 );
	m.pipe( on( 0, 0.5, - 0.12 ), on( 0, 0.62, 0.36 ), 0.045, hex, far ? 3 : 5 );
	m.pipe( on( 0, 0.4, - 0.1 ), on( 0, 0.86, - 0.24 ), 0.026, hex, far ? 3 : 4 );
	m.pipe( on( 0, 0.32, 0.52 ), on( 0, 0.98, 0.32 ), 0.028, hex, far ? 3 : 4 );
	m.box( x + 0.05, 0.9, - 0.27, 0.15, 0.06, 0.26, DARK, 'xXYyzZ' );
	m.pipe( on( - 0.27, 1.0, 0.26 ), on( 0.27, 1.0, 0.26 ), 0.016, DARK, 3 );
	m.box( x + 0.05, 0.84, 0.5, 0.32, 0.2, 0.24, far ? hex : STEEL, 'xXyzZ' );
	if ( far ) return;
	m.box( x + 0.02, 0.64, - 0.5, 0.05, 0.03, 0.5, hex, 'xXYyzZ' );
	m.box( x + 0.02, 0.52, - 0.76, 0.1, 0.12, 0.03, RED, 'xXyzZ' );

}

const cycles = ( hexes, far ) => made( m => hexes.forEach( ( hex, i ) => bicycle( m, ( i - ( hexes.length - 1 ) / 2 ) * 0.52, hex, far ) ) );

function scooter( m, x, hex, box, far ) {

	for ( const z of [ 0.55, - 0.5 ] ) hoop( m, x, 0.23, z, 0.21, far, 0.05 );
	m.box( x, 0.3, 0, 0.26, 0.07, 0.5, DARK, 'xXYyzZ' );
	m.box( x, 0.52, - 0.42, 0.28, 0.42, 0.56, hex, 'xXYyzZ' );
	m.box( x, 0.77, - 0.36, 0.26, 0.09, 0.6, DARK, 'xXYyzZ' );
	m.quad( [ x + 0.19, 0.32, 0.4 ], [ x - 0.19, 0.32, 0.4 ], [ x - 0.13, 0.98, 0.42 ], [ x + 0.13, 0.98, 0.42 ], DARK );
	m.quad( [ x - 0.19, 0.32, 0.44 ], [ x + 0.19, 0.32, 0.44 ], [ x + 0.13, 0.98, 0.46 ], [ x - 0.13, 0.98, 0.46 ], hex );
	m.pipe( [ x - 0.3, 1.03, 0.36 ], [ x + 0.3, 1.03, 0.36 ], 0.02, DARK, 4 );
	if ( box ) m.box( x, 1.06, - 0.62, 0.44, 0.44, 0.42, box, 'xXYyzZ' );
	if ( far ) return;
	m.lump( [ x, 0.86, 0.47 ], [ 0.09, 0.07, 0.04 ], 0xf2f2ec, { sides: 6, rows: 3 } );
	m.lump( [ x, 0.62, - 0.71 ], [ 0.08, 0.04, 0.03 ], RED, { sides: 5, rows: 3 } );
	for ( const s of [ - 1, 1 ] ) { m.pipe( [ x + s * 0.24, 1.03, 0.36 ], [ x + s * 0.27, 1.2, 0.32 ], 0.007, DARK, 3 ); m.lump( [ x + s * 0.28, 1.22, 0.32 ], [ 0.05, 0.035, 0.012 ], DARK, { sides: 5, rows: 3 } ); }

}

const scooters = ( list, far ) => made( m => list.forEach( ( [ hex, box ], i ) => scooter( m, ( i - ( list.length - 1 ) / 2 ) * 0.72, hex, box, far ) ) );

// The breakfast cart: a tricycle with a glass case, a hot plate in it, a red valance.
const breakfast = far => made( m => {

	for ( const x of [ - 0.62, 0.62 ] ) hoop( m, x, 0.3, - 0.2, 0.29, far, 0.03 );
	m.box( 0, 0.62, 0, 1.7, 0.5, 0.86, 0xc9cccd, 'xXYyzZ' );
	m.box( 0, 0.62, 0.436, 1.6, 0.36, 0.012, RED, 'Z' );
	for ( const x of [ - 0.82, 0.82 ] ) for ( const z of [ - 0.4, 0.4 ] ) m.pipe( [ x, 0.86, z ], [ x, 2.06, z ], 0.018, STEEL, far ? 3 : 4 );
	m.box( 0, 2.1, 0, 1.86, 0.06, 1.1, RED, 'xXYyzZ' );
	m.box( 0, 1.96, 0.54, 1.86, 0.24, 0.02, RED, 'xXyzZ' );
	if ( far ) return;
	for ( let i = 0; i < 5; i ++ ) m.box( - 0.68 + i * 0.34, 1.96, 0.554, 0.2, 0.15, 0.006, 0xf0c94a, 'Z' );
	m.turned( - 0.42, 0, [ [ 0.88, 0.3 ], [ 0.95, 0.3 ], [ 0.955, 0.02 ] ], DARK, 12 );
	m.turned( - 0.42, 0, [ [ 0.958, 0.24 ], [ 0.968, 0.23 ], [ 0.97, 0.02 ] ], 0xe3bd72, 12 );
	for ( let i = 0; i < 3; i ++ ) m.turned( 0.1 + i * 0.26, - 0.16, [ [ 0.87, 0.1 ], [ 1.05, 0.11 ], [ 1.07, 0.02 ] ], [ 0x7a3a1f, 0x4f7f35, 0xd9cfae ][ i ], 8 );
	for ( const k of [ 0, 1, 2 ] ) m.turned( 0.42, 0.18, [ [ 0.87 + k * 0.14, 0.2 ], [ 0.99 + k * 0.14, 0.2 ] ], 0xb98d54, 10 );
	m.turned( 0.42, 0.18, [ [ 1.29, 0.2 ], [ 1.36, 0.05 ], [ 1.38, 0.01 ] ], 0xc99c63, 10 );

} );

// The railing at the kerb: white posts and bars, a length of it, along x.
const railing = far => made( m => {

	for ( const x of [ - 1.45, 1.45 ] ) { m.box( x, 0.55, 0, 0.09, 1.1, 0.09, WHITE, 'xXYzZ' ); if ( ! far ) { m.box( x, 0.04, 0, 0.24, 0.08, 0.3, 0x8d8f8c, 'xXYzZ' ); m.lump( [ x, 1.14, 0 ], [ 0.06, 0.06, 0.06 ], WHITE, { sides: 6, rows: 4 } ); } }
	for ( const y of [ 0.24, 0.92 ] ) m.box( 0, y, 0, 2.84, 0.055, 0.04, WHITE, 'xXYyzZ' );
	if ( ! far ) for ( let i = 1; i < 14; i ++ ) m.box( - 1.45 + i * 0.207, 0.58, 0, 0.026, 0.66, 0.026, WHITE, 'xXzZ' );
	else for ( let i = 1; i < 5; i ++ ) m.box( - 1.45 + i * 0.58, 0.58, 0, 0.05, 0.66, 0.03, WHITE, 'zZ' );

} );

// A post with red lanterns, two and two.
const lanterns = far => made( m => {

	m.pipe( [ 0, 0, 0 ], [ 0, 3.7, 0 ], 0.05, 0x7a1f1a, far ? 4 : 7 );
	for ( const y of [ 3.55, 2.75 ] ) {

		m.box( 0, y, 0, 1.24, 0.05, 0.05, 0x7a1f1a, 'xXYyzZ' );
		for ( const x of [ - 0.52, 0.52 ] ) {

			m.turned( x, 0, far ? [ [ y - 0.52, 0.1 ], [ y - 0.31, 0.24 ], [ y - 0.1, 0.1 ] ] : [ [ y - 0.56, 0.09 ], [ y - 0.52, 0.12 ], [ y - 0.44, 0.21 ], [ y - 0.32, 0.245 ], [ y - 0.2, 0.21 ], [ y - 0.12, 0.12 ], [ y - 0.08, 0.09 ] ], 0xd42a1e, far ? 6 : 10 );
			if ( far ) continue;
			m.turned( x, 0, [ [ y - 0.09, 0.095 ], [ y - 0.05, 0.09 ] ], GOLD, 8 );
			m.turned( x, 0, [ [ y - 0.6, 0.09 ], [ y - 0.55, 0.095 ] ], GOLD, 8 );
			m.pipe( [ x, y - 0.6, 0 ], [ x, y - 0.84, 0 ], 0.022, GOLD, 4 );

		}

	}

	m.box( 0, 0.08, 0, 0.4, 0.16, 0.4, 0x8f908c, 'xXYzZ' );

} );

// Two stone drums, as sit either side of a gate.
const drums = far => made( m => { for ( const x of [ - 0.75, 0.75 ] ) {

	m.box( x, 0.16, 0, 0.32, 0.32, 0.62, 0x9a9a94, 'xXYzZ' );
	m.pipe( [ x - 0.11, 0.62, 0.05 ], [ x + 0.11, 0.62, 0.05 ], 0.31, 0xa3a39c, far ? 8 : 16 );
	if ( ! far ) { for ( const s of [ - 1, 1 ] ) m.pipe( [ x + s * 0.112, 0.62, 0.05 ], [ x + s * 0.13, 0.62, 0.05 ], 0.2, 0x8f8f88, 12 ); m.lump( [ x, 0.98, 0.02 ], [ 0.1, 0.09, 0.16 ], 0x9a9a94, { sides: 7, rows: 4 } ); }

} } );

// --- Bangkok ---------------------------------------------------------------------------------------

// The noodle cart: steel, a glass case with ducks and bowls, its pot, a parasol over it, a folding table with stools.
const noodles = far => made( m => {

	for ( const x of [ - 0.78, 0.4 ] ) hoop( m, x, 0.24, 0.36, 0.22, far, 0.03 );
	m.box( - 0.2, 0.62, 0, 1.5, 0.46, 0.72, 0xbfc4c6, 'xXYyzZ' );
	m.box( - 0.5, 1.12, 0, 0.82, 0.5, 0.5, far ? 0xb9c9c9 : 0xa9b9ba, far ? 'xXYzZ' : 'Yy' );
	m.turned( 0.22, 0, [ [ 0.84, 0.2 ], [ 1.14, 0.21 ], [ 1.16, 0.18 ], [ 1.17, 0.02 ] ], 0xb3b8ba, far ? 7 : 12 );
	parasol( m, - 0.1, - 0.42, 1.25, 2.55, [ 0xd8342a, 0xf0ede2, 0x2f6fb0, 0xf0ede2 ], far );
	m.box( 1.35, 0.7, 0.05, 0.72, 0.03, 0.72, 0xc3c8ca, 'xXYyzZ' );
	m.pipe( [ 1.35, 0, 0.05 ], [ 1.35, 0.7, 0.05 ], 0.03, STEEL, 4 );
	for ( const [ x, z, hex ] of [ [ 1.35, 0.62, 0xc92f2a ], [ 1.35, - 0.52, 0xc92f2a ], [ 1.92, 0.05, 0x2d62b0 ] ] ) stool( m, x, z, hex, far );
	if ( far ) return;
	for ( const x of [ - 0.9, - 0.1 ] ) for ( const z of [ - 0.24, 0.24 ] ) m.pipe( [ x, 0.86, z ], [ x, 1.38, z ], 0.012, STEEL, 3 );
	for ( let i = 0; i < 4; i ++ ) m.lump( [ - 0.78 + i * 0.19, 1.16, 0.06 ], [ 0.06, 0.14, 0.06 ], [ 0x9a4a22, 0xb0602c ][ i % 2 ], { sides: 6, rows: 4 } );
	m.box( - 0.2, 0.62, 0.365, 1.36, 0.3, 0.01, 0xd8342a, 'Z' );
	m.box( - 0.2, 0.62, 0.372, 1.2, 0.17, 0.01, 0xf3e7b4, 'Z' );
	for ( let i = 0; i < 3; i ++ ) m.turned( 1.18 + i * 0.16, 0.0, [ [ 0.715, 0.03 ], [ 0.84, 0.028 ], [ 0.86, 0.012 ] ], [ RED, 0xe8e4d6, 0x9a6a2c ][ i ], 6 );
	m.pipe( [ - 1.0, 0.84, - 0.3 ], [ - 1.2, 0.98, - 0.3 ], 0.016, STEEL, 4 );

} );

// The fruit cart: a glass case on ice, cut fruit in colours, on bicycle wheels.
const cutfruit = far => made( m => {

	for ( const x of [ - 0.58, 0.58 ] ) hoop( m, x, 0.32, 0, 0.31, far, 0.025 );
	m.box( 0, 0.7, 0, 1.2, 0.36, 0.66, 0xd9dcdc, 'xXYyzZ' );
	m.box( 0, 1.38, 0, 1.2, 0.04, 0.66, 0xc9cccd, 'xXYyzZ' );
	for ( const x of [ - 0.58, 0.58 ] ) for ( const z of [ - 0.31, 0.31 ] ) m.box( x, 1.12, z, 0.03, 0.5, 0.03, STEEL, 'xXzZ' );
	[ 0xe8b52a, 0xd63a3a, 0x9cc24a, 0xf0913a ].forEach( ( hex, i ) => m.box( - 0.42 + i * 0.28, 0.98, 0, 0.24, 0.18, 0.5, hex, 'xXYzZ' ) );
	parasol( m, 0.1, - 0.4, 1.05, 2.4, [ 0x2f8a55, 0xe9c63e ], far );
	if ( far ) return;
	for ( let i = 0; i < 8; i ++ ) m.lump( [ - 0.44 + ( i % 4 ) * 0.29, 1.09, i < 4 ? - 0.13 : 0.13 ], [ 0.09, 0.06, 0.09 ], [ 0xf2c43a, 0xdc4646, 0xaccd5a, 0xf5a04a ][ i % 4 ], { sides: 6, rows: 3 } );
	m.box( 0, 0.7, 0.335, 1.06, 0.2, 0.01, 0x2f8a55, 'Z' );

} );

// The spirit house: a white pillar, a table with garlands and offerings, a gilded little temple with a steep roof.
const spirits = far => made( m => {

	m.box( 0, 0.08, 0, 0.8, 0.16, 0.8, WHITE, 'xXYzZ' );
	m.box( 0, 0.62, 0, 0.26, 0.94, 0.26, WHITE, 'xXzZ' );
	m.box( 0, 1.13, 0, 0.92, 0.1, 0.92, WHITE, 'xXYyzZ' );
	m.box( 0, 1.42, - 0.05, 0.44, 0.48, 0.44, GOLD, 'xXYzZ' );
	for ( const [ y, w, h ] of [ [ 1.66, 0.42, 0.3 ], [ 1.8, 0.31, 0.32 ] ] ) for ( const s of [ - 1, 1 ] ) {

		sheet( m, [ s * w, y, 0.36 ], [ s * w, y, - 0.46 ], [ 0, y + h, - 0.46 ], [ 0, y + h, 0.36 ], 0xb5442a, 0x8a3420 );
		m.quad( [ - w * 0.9, y, 0.33 ], [ w * 0.9, y, 0.33 ], [ 0, y + h, 0.33 ], [ 0, y + h, 0.33 ], GOLD );

	}

	m.turned( 0, - 0.05, [ [ 2.08, 0.07 ], [ 2.2, 0.05 ], [ 2.55, 0.006 ] ], GOLD, far ? 4 : 7 );
	if ( far ) return;
	for ( const s of [ - 1, 1 ] ) for ( const z of [ 0.36, - 0.46 ] ) m.pipe( [ s * 0.42, 1.66, z ], [ s * 0.52, 1.82, z ], 0.018, GOLD, 4 );
	for ( const x of [ - 0.38, 0.38 ] ) for ( const z of [ - 0.38, 0.38 ] ) m.pipe( [ x, 1.18, z ], [ x, 1.36, z ], 0.022, GOLD, 5 );
	m.box( 0, 1.38, 0.178, 0.2, 0.3, 0.01, 0x3a2418, 'Z' );
	for ( let i = 0; i < 7; i ++ ) m.lump( [ - 0.33 + i * 0.11, 1.1 - 0.13 * Math.sin( ( i + 0.5 ) / 7 * Math.PI ), 0.475 ], [ 0.055, 0.045, 0.035 ], i % 3 === 1 ? 0xf4f1e6 : 0xf0a01e, { sides: 6, rows: 3 } );
	for ( const [ x, hex ] of [ [ - 0.24, RED ], [ - 0.12, 0xf0b02e ], [ 0.14, RED ], [ 0.26, 0x4f9a4a ] ] ) m.turned( x, 0.32, [ [ 1.18, 0.035 ], [ 1.29, 0.03 ], [ 1.31, 0.012 ] ], hex, 6 );

} );

// A square concrete pole for the wires (they hang where tokyo-kit.js's HANGS and BUNDLES say): with drums on some, and coils and boxes in the thick of it.
const wirepole = ( far, transformers, boxes ) => made( m => {

	m.box( 0, 5.2, 0, 0.27, 10.6, 0.27, CONCRETE, 'xXYzZ' );
	for ( const [ y, long ] of [ [ 9.6, 2.1 ], [ 8.3, 1.6 ] ] ) m.box( 0, y, 0.17, long, 0.1, 0.09, STEEL, 'xXYyzZ' );
	if ( transformers ) for ( const s of [ - 1, 1 ] ) { if ( far ) m.pipe( [ s * 0.46, 6.95, 0 ], [ s * 0.46, 7.85, 0 ], 0.27, STEEL, 5 ); else m.turned( s * 0.46, 0, [ [ 6.95, 0.25 ], [ 7.0, 0.28 ], [ 7.8, 0.28 ], [ 7.9, 0.18 ] ], 0x9aa3a3, 10 ); }
	if ( far ) return;
	for ( const [ y, xs ] of [ [ 9.6, [ - 0.85, 0, 0.85 ] ], [ 8.3, [ - 0.6, 0.6 ] ] ] ) for ( const x of xs ) m.turned( x, 0.17, [ [ y + 0.05, 0.035 ], [ y + 0.09, 0.062 ], [ y + 0.14, 0.04 ] ], 0x7a4a32, 6 );
	// (Loops of spare cable, tied to it.)
	for ( const [ x, y, r ] of [ [ 0.3, 5.75, 0.34 ], [ - 0.26, 5.35, 0.26 ], [ 0.18, 5.15, 0.22 ] ] ) for ( let ring = 0; ring < 2; ring ++ ) for ( let i = 0; i < 10; i ++ ) { const p = k => [ x + Math.cos( k / 10 * TAU ) * r * ( 1 - ring * 0.18 ), y + Math.sin( k / 10 * TAU ) * r, 0.2 + ring * 0.05 ]; m.pipe( p( i ), p( i + 1 ), 0.022, DARK, 3 ); }
	if ( boxes ) for ( const [ y, h ] of [ [ 1.9, 0.5 ], [ 4.4, 0.36 ] ] ) m.box( 0, y, 0.2, 0.34, h, 0.18, 0xb5bab8, 'xXYyzZ' );
	for ( let i = 0; i < 4; i ++ ) m.box( 0, 0.5 + i * 0.3, 0, 0.276, 0.15, 0.276, i % 2 ? 0x1d1d1d : 0xe5b514, 'xXzZ' );

} );

// --- Cairo -----------------------------------------------------------------------------------------

// The bread seller's: flat loaves on racks of palm ribs, one on another on a crate.
const bread = far => made( m => {

	m.box( 0, 0.24, 0, 1.3, 0.48, 0.66, WOOD, 'xXYzZ' );
	for ( let k = 0; k < 3; k ++ ) {

		const y = 0.56 + k * 0.3;
		m.box( 0, y, 0, 1.5, 0.035, 0.8, 0xc9a873, 'xXYyzZ' );
		for ( const x of [ - 0.68, 0.68 ] ) m.box( x, y + 0.14, 0, 0.03, 0.26, 0.72, 0xb8965f, 'xXzZ' );
		for ( let i = 0; i < ( far ? 3 : 8 ); i ++ ) far ? m.box( - 0.44 + i * 0.44, y + 0.05, 0, 0.36, 0.06, 0.6, 0xd3a65c, 'xXYzZ' ) : m.turned( - 0.5 + ( i % 4 ) * 0.33, i < 4 ? - 0.18 : 0.18, [ [ y + 0.02, 0.13 ], [ y + 0.055, 0.155 ], [ y + 0.085, 0.09 ], [ y + 0.09, 0.01 ] ], [ 0xd9ad63, 0xcb9a4e, 0xe0b872 ][ ( i + k ) % 3 ], 8 );

	}

} );

// Outside a coffee house: a round tin table, two cane chairs, tea in glasses, a water pipe.
const coffee = far => made( m => {

	m.turned( 0, 0, [ [ 0.7, 0.32 ], [ 0.73, 0.33 ], [ 0.735, 0.01 ] ], 0xb7a56a, far ? 8 : 14 );
	m.pipe( [ 0, 0, 0 ], [ 0, 0.7, 0 ], 0.03, DARK, 4 );
	for ( const s of [ - 1, 1 ] ) {

		const x = s * 0.78;
		m.box( x, 0.45, 0, 0.42, 0.04, 0.42, PALE, 'xXYyzZ' );
		m.box( x + s * 0.2, 0.72, 0, 0.035, 0.44, 0.4, WOOD, 'xXYzZ' );
		for ( const a of [ - 0.18, 0.18 ] ) for ( const b of [ - 0.18, 0.18 ] ) m.box( x + a, 0.22, b, 0.035, 0.44, 0.035, WOOD, 'xXzZ' );

	}

	m.turned( 0.36, 0.52, far ? [ [ 0, 0.13 ], [ 0.3, 0.05 ], [ 0.85, 0.03 ] ] : [ [ 0, 0.11 ], [ 0.1, 0.15 ], [ 0.24, 0.1 ], [ 0.32, 0.04 ], [ 0.42, 0.06 ], [ 0.5, 0.025 ], [ 0.74, 0.025 ], [ 0.78, 0.1 ], [ 0.8, 0.02 ], [ 0.86, 0.055 ], [ 0.9, 0.05 ] ], 0x2f6a8a, far ? 5 : 10 );
	if ( far ) return;
	let last = [ 0.38, 0.4, 0.52 ];
	for ( const next of [ [ 0.56, 0.5, 0.46 ], [ 0.7, 0.38, 0.32 ], [ 0.74, 0.52, 0.16 ] ] ) { m.pipe( last, next, 0.013, RED, 4 ); last = next; }
	for ( const [ x, z ] of [ [ - 0.12, 0.06 ], [ 0.12, - 0.08 ] ] ) m.turned( x, z, [ [ 0.735, 0.026 ], [ 0.83, 0.034 ] ], 0x8a3a1c, 6 );

} );

// The cane-juice cart: green, the cane stood up in it, the press's wheel at its side.
const juice = far => made( m => {

	m.box( 0, 0.62, 0, 1.5, 0.74, 0.74, 0x2f8055, 'xXYyzZ' );
	m.box( 0, 1.02, 0, 1.6, 0.05, 0.84, 0xc9cccd, 'xXYyzZ' );
	for ( const x of [ - 0.5, 0.5 ] ) hoop( m, x, 0.25, 0.3, 0.23, far, 0.035 );
	for ( const x of [ - 0.72, 0.72 ] ) for ( const z of [ - 0.34, 0.34 ] ) m.pipe( [ x, 1.04, z ], [ x, 2.12, z ], 0.02, WHITE, far ? 3 : 4 );
	sheet( m, [ - 0.95, 2.05, 0.7 ], [ 0.95, 2.05, 0.7 ], [ 0.95, 2.22, - 0.45 ], [ - 0.95, 2.22, - 0.45 ], 0xe6d9b8, 0xb9ad8c );
	for ( let i = 0; i < ( far ? 3 : 9 ); i ++ ) m.pipe( [ - 0.56 + ( i % 5 ) * 0.075, 0.5, - 0.4 - Math.floor( i / 5 ) * 0.07 ], [ - 0.62 + ( i % 5 ) * 0.1, 2.5 + ( i * 7 % 5 ) * 0.09, - 0.52 ], 0.024, [ 0x8a9a3f, 0x9c7a3f, 0x77893a ][ i % 3 ], 4 );
	if ( far ) return;
	m.box( 0.3, 1.24, 0, 0.34, 0.4, 0.34, 0xb3b8ba, 'xXYzZ' );
	m.pipe( [ 0.49, 1.28, 0 ], [ 0.53, 1.28, 0 ], 0.22, 0xb8332a, 12 );
	for ( let i = 0; i < 5; i ++ ) m.turned( - 0.5 + i * 0.13, 0.24, [ [ 1.045, 0.035 ], [ 1.2, 0.045 ] ], 0xb7c56a, 7 );
	m.box( 0, 0.66, 0.375, 1.3, 0.42, 0.01, 0xf0e4bd, 'Z' );
	m.box( 0, 0.66, 0.382, 1.14, 0.28, 0.01, 0xb8332a, 'Z' );

} );

// Clay jars of water for whoever passes, in an iron stand under a bit of roof, a tin cup on a chain.
const jars = far => made( m => {

	for ( const x of [ - 0.62, 0.62 ] ) for ( const z of [ - 0.24, 0.24 ] ) m.pipe( [ x, 0, z ], [ x, z < 0 ? 1.75 : 1.6, z ], 0.02, 0x3d5a4a, far ? 3 : 4 );
	sheet( m, [ - 0.72, 1.58, 0.36 ], [ 0.72, 1.58, 0.36 ], [ 0.72, 1.78, - 0.32 ], [ - 0.72, 1.78, - 0.32 ], 0x8f8a78, 0x6a6658 );
	m.box( 0, 0.42, 0, 1.28, 0.04, 0.5, 0x3d5a4a, 'xXYyzZ' );
	for ( const x of [ - 0.32, 0.32 ] ) m.turned( x, 0, [ [ 0.2, 0.05 ], [ 0.42, 0.2 ], [ 0.68, 0.255 ], [ 0.88, 0.2 ], [ 1.0, 0.13 ], [ 1.08, 0.16 ], [ 1.09, 0.17 ], [ 1.11, 0.01 ] ], 0xb8744a, far ? 6 : 11 );

} );

const stripes = () => made( m => { for ( let i = 0; i < 4; i ++ ) m.box( ( i - 1.5 ) * 0.62, 0.14, 0, 0.62, 0.28, 0.24, i % 2 ? 0x1f2022 : WHITE, i === 0 ? 'xYzZ' : i === 3 ? 'XYzZ' : 'YzZ' ); } );

both( 'sharebikes0', far => cycles( [ 0xf0c419, 0xf0c419, 0x2fa8c9, 0xf0c419 ], far ) );
both( 'sharebikes1', far => cycles( [ 0x2fa8c9, 0x2fa8c9, 0x39b36a, 0x2fa8c9 ], far ) );
both( 'escooters0', far => scooters( [ [ 0xe9e6dc, null ], [ 0xf0b81e, 0xf0b81e ], [ 0x3a3f45, null ] ], far ) );
both( 'escooters1', far => scooters( [ [ 0x2f6fb5, 0x2f7fc9 ], [ 0xa3231d, null ], [ 0xd9d6cc, null ] ], far ) );
both( 'jianbing', breakfast );
both( 'hulan', railing );
both( 'denglong', lanterns );
both( 'mendun', drums );
both( 'noodlecart', noodles );
both( 'fruitcart', cutfruit );
both( 'spirithouse', spirits );
for ( const k of [ 0, 1, 2, 3, 4, 5 ] ) both( `saofai${ k }`, far => wirepole( far, k > 2, k % 3 === 1 ) );
both( 'breadracks', bread );
both( 'coffeechairs', coffee );
both( 'canejuice', juice );
both( 'waterjars', jars );
KIT.kerbstripes = () => stripes();
