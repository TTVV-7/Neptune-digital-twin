import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands along an Indian street, made here in code and painted with new-york-paint.js's one material, so that it goes
// in the same one draw as New York's things do (new-york-kerb.js; india-plan.js says where): fruit barrows on bicycle
// wheels, a tea stall under a tarpaulin, a paan shop's painted box, motorcycles in a row on their stands, the kerb's
// yellow and black blocks, steel barriers, a clay water pot on its stand. Each stands on y = 0, its middle over the
// origin, its front to +z. Names no brand.

const STEEL = 0xa3a8aa, DARK = 0x232527, WOOD = 0x7b5736, PALE = 0xa98258, RUBBER = 0x1b1c1e;
const made = fn => { const m = new Making(); fn( m ); return m; };
const TAU = Math.PI * 2;
// A sheet seen from both sides.
const sheet = ( m, a, b, c, d, hex, under = hex ) => { m.quad( a, b, c, d, hex ); m.quad( b, a, d, c, under ); };

// A spoked wheel standing along z at `x`.
function wheel( m, x, y, z, r, far, plain ) {

	const sides = far ? 7 : 12, hub = STEEL;
	for ( let i = 0; i < sides; i ++ ) {

		const a = i / sides * TAU, b = ( i + 1 ) / sides * TAU, on = ( t, k ) => [ x, y + Math.sin( t ) * k, z + Math.cos( t ) * k ];
		m.pipe( on( a, r ), on( b, r ), 0.022, RUBBER, 3 );
		if ( ! far && ! plain && i % 2 === 0 ) m.pipe( [ x, y, z ], on( a, r ), 0.006, hub, 3 );

	}

	if ( ! far ) m.pipe( [ x - 0.05, y, z ], [ x + 0.05, y, z ], 0.035, hub, 5 );

}

// The heaps on a barrow: rows of fruit, each a low mound with a few whole ones on it.
const FRUITS = [ [ 0xe8892b, 0xf0b32e, 0x7fae3c ], [ 0xc23a2e, 0xe9c23a, 0xd9772a ], [ 0x5f9b3f, 0xb5382e, 0xf2efe2 ] ];
const CLOTHS = [ [ 0x2f6fb5, 0x23568f ], [ 0xc64a36, 0x9c3626 ], [ 0x3e8a57, 0x2d6a41 ] ];
const thela = ( k, far ) => made( m => {

	const fruit = FRUITS[ k ], [ cloth, under ] = CLOTHS[ k ];
	for ( const x of [ - 0.52, 0.52 ] ) for ( const z of [ - 0.36, 0.36 ] ) wheel( m, x * 1.18, 0.33, z * 1.0, 0.33, far, z < 0 );
	m.box( 0, 0.74, 0, 1.9, 0.08, 1.02, WOOD, 'xXYyzZ' );
	for ( const [ x, z, w, d ] of [ [ 0, 0.5, 1.9, 0.04 ], [ 0, - 0.5, 1.9, 0.04 ], [ 0.94, 0, 0.04, 1.02 ], [ - 0.94, 0, 0.04, 1.02 ] ] ) m.box( x, 0.84, z, w, 0.14, d, PALE, 'xXYzZ' );
	for ( const x of [ - 0.8, 0.8 ] ) m.box( x, 0.66, 0, 0.07, 0.12, 0.96, WOOD, 'xXyzZ' );
	fruit.forEach( ( hex, i ) => {

		const x = ( i - 1 ) * 0.6;
		m.lump( [ x, 0.84, 0 ], [ 0.29, 0.24, 0.42 ], hex, { sides: far ? 5 : 8, rows: far ? 3 : 5 } );
		if ( far ) return;
		for ( let j = 0; j < 7; j ++ ) { const a = j / 7 * TAU + i, q = j % 3 === 0 ? 0.28 : 0.62; m.lump( [ x + Math.cos( a ) * 0.27 * q, 0.86 + 0.24 * Math.sqrt( 1 - q * q ), Math.sin( a ) * 0.4 * q ], [ 0.048, 0.045, 0.048 ], hex, { sides: 5, rows: 3 } ); }

	} );
	// Four thin poles and a cloth over, sagging between them.
	for ( const x of [ - 0.92, 0.92 ] ) for ( const z of [ - 0.5, 0.5 ] ) m.pipe( [ x, 0.8, z ], [ x, z > 0 ? 2.02 : 2.16, z ], 0.018, PALE, far ? 3 : 4 );
	const at = ( i, j ) => [ ( i - 1 ) * 1.08, ( j ? 1.98 : 2.16 ) - ( i === 1 ? 0.07 : 0 ), j ? 0.72 : - 0.6 ];
	for ( const i of [ 0, 1 ] ) sheet( m, at( i, 1 ), at( i + 1, 1 ), at( i + 1, 0 ), at( i, 0 ), cloth, under );
	if ( far ) return;
	for ( const i of [ 0, 1 ] ) { const p = at( i, 1 ), q = at( i + 1, 1 ); sheet( m, [ p[ 0 ], p[ 1 ] - 0.13, p[ 2 ] ], [ q[ 0 ], q[ 1 ] - 0.13, q[ 2 ] ], q, p, cloth, under ); }
	// The scales, hung from the front, and a handle to push it by.
	m.pipe( [ 0.7, 1.98, 0.5 ], [ 0.7, 1.56, 0.5 ], 0.006, STEEL, 3 );
	m.box( 0.7, 1.55, 0.5, 0.34, 0.02, 0.02, STEEL, 'xXYyzZ' );
	for ( const s of [ - 1, 1 ] ) m.turned( 0.7 + s * 0.16, 0.5, [ [ 1.3, 0.02 ], [ 1.32, 0.1 ], [ 1.35, 0.11 ] ], STEEL, 7 );
	m.pipe( [ - 1.18, 0.9, - 0.34 ], [ - 1.18, 0.9, 0.34 ], 0.02, STEEL, 4 );
	for ( const z of [ - 0.34, 0.34 ] ) m.pipe( [ - 1.18, 0.9, z ], [ - 0.92, 0.78, z ], 0.02, STEEL, 4 );

} );

// The tea stall: a counter with a stove, a kettle, jars and glasses, a tarpaulin on bamboo, a bench before it.
const chai = far => made( m => {

	m.box( 0, 0.45, - 0.1, 1.7, 0.9, 0.7, 0x3d6f9b, 'xXzZ' );
	m.box( 0, 0.92, - 0.1, 1.82, 0.05, 0.82, 0x8c9092, 'xXYyzZ' );
	for ( const x of [ - 0.98, 0.98 ] ) for ( const z of [ - 0.55, 0.62 ] ) m.pipe( [ x, 0, z ], [ x, z > 0 ? 2.05 : 2.3, z ], 0.026, PALE, far ? 3 : 5 );
	sheet( m, [ - 1.2, 2.0, 0.95 ], [ 1.2, 2.0, 0.95 ], [ 1.2, 2.34, - 0.7 ], [ - 1.2, 2.34, - 0.7 ], 0x2b62a8, 0x1f4b84 );
	m.box( - 0.45, 1.0, - 0.1, 0.42, 0.12, 0.42, DARK, 'xXYzZ' );
	m.turned( - 0.45, - 0.1, [ [ 1.06, 0.16 ], [ 1.12, 0.19 ], [ 1.24, 0.17 ], [ 1.32, 0.08 ], [ 1.35, 0.03 ] ], 0xb9bcbd, far ? 6 : 10 );
	m.box( 0, 0.44, 1.15, 1.5, 0.05, 0.3, PALE, 'xXYyzZ' );
	for ( const x of [ - 0.62, 0.62 ] ) m.box( x, 0.21, 1.15, 0.06, 0.42, 0.26, WOOD, 'xXzZ' );
	if ( far ) return;
	m.box( 0, 0.5, 0.256, 1.5, 0.66, 0.012, 0xe8c63c, 'Z' );
	m.box( 0, 0.5, 0.264, 1.38, 0.54, 0.012, 0x3d6f9b, 'Z' );
	m.pipe( [ - 0.28, 1.16, - 0.1 ], [ - 0.16, 1.3, - 0.1 ], 0.022, 0xb9bcbd, 5 );
	[ 0xd08a3e, 0xe9d9b0, 0x9a5a2c, 0xd9b25a ].forEach( ( hex, i ) => { const x = 0.1 + i * 0.2; m.turned( x, - 0.3, [ [ 0.945, 0.075 ], [ 1.15, 0.075 ], [ 1.18, 0.05 ] ], hex, 7 ); m.turned( x, - 0.3, [ [ 1.18, 0.06 ], [ 1.22, 0.06 ] ], 0xb8332a, 7 ); } );
	for ( let i = 0; i < 6; i ++ ) m.turned( 0.12 + ( i % 3 ) * 0.1, 0.08 + Math.floor( i / 3 ) * 0.1, [ [ 0.945, 0.026 ], [ 1.04, 0.034 ] ], 0xb9763a, 5 );
	// (Packets strung up along the front.)
	for ( let i = 0; i < 9; i ++ ) m.box( - 0.72 + i * 0.18, 1.78, 0.62, 0.1, 0.26, 0.015, [ 0xc83a2e, 0xe9b52f, 0x3f8f57, 0x3b6fb8 ][ i % 4 ], 'xXyzZ' );
	m.pipe( [ - 0.98, 1.92, 0.62 ], [ 0.98, 1.92, 0.62 ], 0.008, DARK, 3 );

} );

// The paan shop: a painted tin box on legs, its front let down for a counter and up for an awning, its shelves full.
const paan = far => made( m => {

	m.box( 0, 0.35, 0, 1.3, 0.5, 0.9, 0x2f7d5b, 'xXYyzZ' );
	m.box( 0, 1.35, - 0.38, 1.3, 1.5, 0.14, 0x2f7d5b, 'xXzZ' );
	for ( const x of [ - 0.62, 0.62 ] ) m.box( x, 1.35, 0, 0.06, 1.5, 0.9, 0x2f7d5b, 'xXzZ' );
	m.box( 0, 2.13, 0, 1.42, 0.08, 1.04, 0x276a4d, 'xXYyzZ' );
	m.box( 0, 2.32, 0.46, 1.36, 0.32, 0.05, 0xd2372c, 'xXYzZ' );
	m.box( 0, 0.64, 0.5, 1.24, 0.05, 0.34, PALE, 'xXYyzZ' );
	for ( const x of [ - 0.55, 0.55 ] ) m.box( x, 0.05, 0, 0.1, 0.1, 0.8, 0x6b6e70, 'xXzZ' );
	if ( far ) { m.box( 0, 1.3, - 0.3, 1.16, 1.1, 0.02, 0xc79a3c, 'Z' ); return; }
	m.box( 0, 2.32, 0.489, 1.24, 0.22, 0.008, 0xf3d24b, 'Z' );
	for ( let i = 0; i < 5; i ++ ) m.box( - 0.44 + i * 0.22, 2.32, 0.496, 0.14, 0.1, 0.006, 0xb1261e, 'Z' );
	for ( const [ r, y ] of [ 0.95, 1.3, 1.65 ].entries() ) {

		m.box( 0, y, - 0.2, 1.18, 0.03, 0.24, PALE, 'xXYyzZ' );
		for ( let i = 0; i < 7; i ++ ) m.box( - 0.48 + i * 0.16, y + 0.12, - 0.2, 0.11, 0.2, 0.14, [ 0xc8342b, 0xf0c23a, 0x3a77bd, 0xefece1, 0x3f9159, 0x7a3f8c ][ ( i * 5 + r * 2 ) % 6 ], 'xXYzZ' );

	}

	for ( let i = 0; i < 4; i ++ ) m.turned( - 0.42 + i * 0.26, 0.5, [ [ 0.665, 0.07 ], [ 0.8, 0.07 ], [ 0.82, 0.04 ] ], [ 0x8b2c22, 0x4f8a3b, 0xe5dcc4, 0xc98a36 ][ i ], 7 );

} );

// A motorcycle side on ( along z ), leaning a little on its stand.
function motorcycle( m, x, hex, far ) {

	const lean = 0.05, on = ( dx, y, z ) => [ x + dx + y * lean, y, z ];
	for ( const z of [ 0.63, - 0.6 ] ) {

		if ( far ) m.pipe( on( - 0.04, 0.3, z ), on( 0.04, 0.3, z ), 0.3, RUBBER, 7 );
		else { m.pipe( on( - 0.04, 0.3, z ), on( 0.04, 0.3, z ), 0.3, RUBBER, 10 ); for ( const s of [ - 1, 1 ] ) m.pipe( on( s * 0.042, 0.3, z ), on( s * 0.046, 0.3, z ), 0.21, STEEL, 8 ); }

	}

	m.lump( on( 0, 0.78, 0.14 ), [ 0.13, 0.13, 0.27 ], hex, { sides: far ? 5 : 8, rows: far ? 3 : 5 } );
	m.lump( on( 0, 0.77, - 0.38 ), [ 0.13, 0.065, 0.4 ], DARK, { sides: far ? 5 : 7, rows: 3 } );
	m.box( x + 0.02, 0.42, 0.04, 0.2, 0.34, 0.36, 0x6d7173, 'xXYyzZ' );
	if ( far ) return;
	m.box( x + 0.03, 0.62, - 0.3, 0.24, 0.16, 0.26, hex, 'xXYyzZ' );
	for ( const s of [ - 1, 1 ] ) m.pipe( on( s * 0.07, 0.3, 0.63 ), on( s * 0.07, 0.94, 0.4 ), 0.02, STEEL, 4 );
	m.pipe( on( - 0.34, 1.0, 0.3 ), on( 0.34, 1.0, 0.3 ), 0.014, DARK, 4 );
	m.lump( on( 0, 0.88, 0.5 ), [ 0.085, 0.085, 0.07 ], 0xe9e9e4, { sides: 7, rows: 4 } );
	m.pipe( on( 0.13, 0.28, 0.1 ), on( 0.15, 0.36, - 0.78 ), 0.038, STEEL, 6 );
	m.quad( on( - 0.07, 0.62, 0.7 ), on( 0.07, 0.62, 0.7 ), on( 0.07, 0.62, 0.42 ), on( - 0.07, 0.62, 0.42 ), hex );
	m.quad( on( 0.08, 0.66, - 0.72 ), on( - 0.08, 0.66, - 0.72 ), on( - 0.08, 0.42, - 0.95 ), on( 0.08, 0.42, - 0.95 ), DARK );
	m.lump( on( 0, 0.68, - 0.8 ), [ 0.06, 0.035, 0.03 ], 0xc4271f, { sides: 5, rows: 3 } );
	for ( const s of [ - 1, 1 ] ) { m.pipe( on( s * 0.24, 1.0, 0.3 ), on( s * 0.3, 1.18, 0.26 ), 0.007, DARK, 3 ); m.lump( on( s * 0.3, 1.2, 0.26 ), [ 0.05, 0.035, 0.012 ], DARK, { sides: 5, rows: 3 } ); }

}

const bikes = ( list, far ) => made( m => list.forEach( ( hex, i ) => motorcycle( m, ( i - ( list.length - 1 ) / 2 ) * 0.74, hex, far ) ) );

// The kerb's concrete blocks, in yellow and black by turns, and the police's yellow barrier.
const blocks = far => made( m => { for ( let i = 0; i < 4; i ++ ) m.box( ( i - 1.5 ) * 0.62, 0.22, 0, 0.56, 0.44, 0.3, i % 2 ? DARK : 0xeab92d, far ? 'xXYzZ' : 'xXYzZ' ); } );
const barrier = far => made( m => {

	for ( const y of [ 0.42, 0.72, 1.02 ] ) m.box( 0, y, 0, 1.7, 0.2, 0.03, y === 0.72 ? 0xc92f28 : 0xf0c02f, 'xXYyzZ' );
	for ( const x of [ - 0.8, 0.8 ] ) { m.box( x, 0.6, 0, 0.05, 1.12, 0.05, STEEL, 'xXYzZ' ); if ( ! far ) for ( const s of [ - 1, 1 ] ) m.pipe( [ x, 0.42, 0 ], [ x, 0.03, s * 0.3 ], 0.022, STEEL, 4 ); }
	if ( ! far ) for ( const x of [ - 0.6, 0.6 ] ) m.pipe( [ x, 0.06, - 0.12 ], [ x, 0.06, 0.12 ], 0.06, RUBBER, 7 );

} );

// Clay water pots on a stand under a tin lid, for whoever passes.
const matka = far => made( m => {

	m.box( 0, 0.5, 0, 1.1, 0.06, 0.5, PALE, 'xXYyzZ' );
	for ( const x of [ - 0.48, 0.48 ] ) for ( const z of [ - 0.2, 0.2 ] ) m.box( x, 0.24, z, 0.06, 0.48, 0.06, WOOD, 'xXzZ' );
	for ( const x of [ - 0.29, 0.29 ] ) {

		m.turned( x, 0, [ [ 0.53, 0.09 ], [ 0.62, 0.2 ], [ 0.74, 0.235 ], [ 0.87, 0.18 ], [ 0.93, 0.09 ], [ 0.98, 0.12 ] ], 0xa9532f, far ? 6 : 11 );
		m.turned( x, 0, [ [ 0.98, 0.13 ], [ 1.0, 0.13 ], [ 1.02, 0.02 ] ], STEEL, far ? 6 : 10 );

	}

} );

const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
for ( const k of [ 0, 1, 2 ] ) both( `thela${ k }`, far => thela( k, far ) );
both( 'chai', chai );
both( 'paan', paan );
both( 'bikerow0', far => bikes( [ 0x16181b, 0xa3231d, 0x1d3f78 ], far ) );
both( 'bikerow1', far => bikes( [ 0x8b1f1c, 0x17191c, 0x5b6063 ], far ) );
// (Plain already, near or far.)
KIT.kerbblocks = () => blocks( false );
both( 'barricade', barrier );
both( 'matka', matka );
