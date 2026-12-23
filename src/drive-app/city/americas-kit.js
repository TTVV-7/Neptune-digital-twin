import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands on the sidewalks of Rio de Janeiro, Toronto, Mexico City and Buenos Aires, made here in code and painted with
// new-york-paint.js's one material, so that it goes in the same one draw as New York's things do (new-york-kerb.js;
// americas-plan.js says where). Rio's coconut carts, newsstands, orange bins and round-headed stone bollards; Mexico City's
// taco stands and shoeshine chairs; Buenos Aires's green news kiosks and flower stalls; Toronto's ring-and-post bike stands.
// Each stands on y = 0, its middle over the origin, its front to +z. Names no brand.

const WHITE = 0xf4f3ee, STEEL = 0xa9afb2, DARK = 0x26292c, WOOD = 0x8a5f3c;
const made = fn => { const m = new Making(); fn( m ); return m; };
const TAU = Math.PI * 2;

// A canvas umbrella in panels of two colours.
function umbrella( m, x, z, r, y, cloth, other, far ) {

	const sides = far ? 6 : 8, on = ( i, q, h ) => { const a = i / sides * TAU; return [ x + Math.sin( a ) * r * q, h, z + Math.cos( a ) * r * q ]; };
	m.pipe( [ x, 0, z ], [ x, y + 0.55, z ], 0.026, WHITE, far ? 3 : 5 );
	for ( let i = 0; i < sides; i ++ ) {

		const hex = i % 2 ? other : cloth, top = [ x, y + 0.5, z ];
		m.quad( on( i, 1, y ), on( i + 1, 1, y ), top, top, hex );
		m.quad( on( i + 1, 1, y ), on( i, 1, y ), top, top, hex );

	}

}

// A sheet seen from both sides.
const sheet = ( m, a, b, c, d, hex ) => { m.quad( a, b, c, d, hex ); m.quad( b, a, d, c, hex ); };

// Rio's coconut cart: a white box on two wheels, green coconuts heaped on it, a yellow and green umbrella.
const coco = far => made( m => {

	m.box( 0, 0.66, 0, 1.3, 0.62, 0.74, WHITE, 'xXYyzZ' );
	m.box( 0, 0.62, 0.372, 1.3, 0.2, 0.012, 0x2f8a4a, 'Z' );
	umbrella( m, - 0.42, - 0.1, 1.15, 2.1, 0xf2c62e, 0x2f8a4a, far );
	if ( far ) { m.box( 0.05, 1.08, 0, 0.9, 0.24, 0.5, 0x5f9a3c, 'xXYzZ' ); m.box( 0, 0.2, 0, 1, 0.36, 0.1, DARK, 'xXzZ' ); return; }
	for ( const s of [ - 1, 1 ] ) m.pipe( [ - 0.3, 0.28, s * 0.4 ], [ - 0.3, 0.28, s * 0.46 ], 0.28, 0x1c1d1f, 10 );
	for ( const s of [ - 1, 1 ] ) m.pipe( [ 0.52, 0, s * 0.3 ], [ 0.52, 0.36, s * 0.3 ], 0.025, STEEL, 4 );
	m.pipe( [ 0.65, 0.86, 0.28 ], [ 0.95, 0.92, 0.28 ], 0.018, STEEL, 4 ); m.pipe( [ 0.65, 0.86, - 0.28 ], [ 0.95, 0.92, - 0.28 ], 0.018, STEEL, 4 ); m.pipe( [ 0.95, 0.92, - 0.28 ], [ 0.95, 0.92, 0.28 ], 0.018, STEEL, 4 );
	const nut = ( x, y, z, k ) => m.lump( [ x, y, z ], [ 0.125, 0.14, 0.125 ], [ 0x5f9a3c, 0x6fa845, 0x528a38 ][ k % 3 ], { sides: 6, rows: 4 } );
	for ( let i = 0; i < 12; i ++ ) nut( - 0.32 + ( i % 4 ) * 0.25, 1.08, - 0.24 + Math.floor( i / 4 ) * 0.25, i );
	for ( let i = 0; i < 4; i ++ ) nut( - 0.15 + ( i % 2 ) * 0.28, 1.27, - 0.12 + Math.floor( i / 2 ) * 0.25, i + 1 );

} );

// Its newsstand: a steel box with its shutter up, magazines hung all round the front.
const COVERS = [ 0xd8443c, 0x2f6fb0, 0xf0c23a, 0xe8e4da, 0x3f8f5a, 0xe98aa8, 0x3a3f46, 0xf08a3a ];
const banca = ( [ metal, roof, high ], far ) => made( m => {

	const W = 3, D = 1.7, H = high;
	m.box( 0, H / 2, - 0.12, W, H, D - 0.24, metal, 'xXzZ' );
	m.box( 0, H + 0.06, 0, W + 0.3, 0.14, D + 0.5, roof, 'xXYyzZ' );
	// (Lit inside.)
	m.box( 0, H / 2 + 0.28, D / 2 - 0.235, W - 0.9, H * 0.52, 0.012, 0x4a4034, 'Z' );
	for ( const s of [ - 1, 1 ] ) m.box( s * ( W / 2 - 0.24 ), H / 2, D / 2 - 0.06, 0.46, H - 0.3, 0.34, metal, 'xXYzZ' );
	m.box( 0, 0.46, D / 2 - 0.02, W - 0.94, 0.86, 0.42, metal, 'xXYzZ' );
	if ( far ) { m.box( 0, 0.96, D / 2 - 0.02, W - 1, 0.1, 0.44, 0xd8a06a, 'xXYzZ' ); return; }
	let k = 0;
	const cover = ( x, y, z ) => m.box( x, y, z, 0.2, 0.27, 0.012, COVERS[ k ++ * 5 % COVERS.length ], 'xXYyZ' );
	for ( const s of [ - 1, 1 ] ) for ( let r = 0; r < 5; r ++ ) for ( let c = 0; c < 2; c ++ ) cover( s * ( W / 2 - 0.24 ) + ( c - 0.5 ) * 0.215, 0.62 + r * 0.33, D / 2 + 0.118 );
	for ( let c = 0; c < 8; c ++ ) cover( ( c - 3.5 ) * 0.245, H - 0.42, D / 2 - 0.222 );
	for ( let c = 0; c < 8; c ++ ) m.box( ( c - 3.5 ) * 0.245, 0.905, D / 2 - 0.02, 0.21, 0.03, 0.34, COVERS[ k ++ * 3 % COVERS.length ], 'xXYzZ' );
	for ( const s of [ - 1, 1 ] ) for ( let r = 0; r < 3; r ++ ) for ( let c = 0; c < 4; c ++ ) m.box( s * ( W / 2 + 0.006 ), 0.9 + r * 0.42, - 0.7 + c * 0.32, 0.012, 0.3, 0.22, COVERS[ k ++ * 5 % COVERS.length ], s < 0 ? 'x' : 'X' );

} );

// Its bin, bright orange on a post; its bollards, stone with a round head, three in a row.
const laranja = far => made( m => {

	m.pipe( [ 0, 0, - 0.16 ], [ 0, 1.15, - 0.16 ], 0.035, STEEL, far ? 3 : 6 );
	m.turned( 0, 0.06, [ [ 0.42, 0.15 ], [ 0.46, 0.18 ], [ 1.0, 0.23 ], [ 1.04, 0.24 ] ], 0xf0761e, far ? 6 : 10 );
	if ( ! far ) m.turned( 0, 0.06, [ [ 1.04, 0.24 ], [ 1.05, 0.2 ], [ 0.98, 0.19 ] ], 0x7a3a12, 10, { cap: true } );

} );
const fradinhos = far => made( m => { for ( const x of [ - 1.2, 0, 1.2 ] ) m.turned( x, 0, [ [ 0, 0.13 ], [ 0.42, 0.11 ], [ 0.45, 0.085 ], [ 0.5, 0.12 ], [ 0.57, 0.135 ], [ 0.65, 0.1 ], [ 0.69, 0.03 ] ].filter( ( _, i ) => ! far || i % 2 === 0 ), 0xb9b2a4, far ? 5 : 9 ); } );

// A taco stand: a steel counter with a grill and pots under a tarpaulin on poles, stools before it.
const puesto = ( [ tarp, front ], far ) => made( m => {

	const W = 2.7, D = 1.9;
	for ( const x of [ - 1, 1 ] ) for ( const z of [ - 1, 1 ] ) m.pipe( [ x * W / 2, 0, z * D / 2 ], [ x * W / 2, z > 0 ? 2.15 : 2.45, z * D / 2 ], 0.022, STEEL, far ? 3 : 4 );
	sheet( m, [ - W / 2 - 0.1, 2.12, D / 2 + 0.25 ], [ W / 2 + 0.1, 2.12, D / 2 + 0.25 ], [ W / 2 + 0.1, 2.48, - D / 2 - 0.1 ], [ - W / 2 - 0.1, 2.48, - D / 2 - 0.1 ], tarp );
	sheet( m, [ - W / 2 - 0.1, 1.92, D / 2 + 0.26 ], [ W / 2 + 0.1, 1.92, D / 2 + 0.26 ], [ W / 2 + 0.1, 2.12, D / 2 + 0.25 ], [ - W / 2 - 0.1, 2.12, D / 2 + 0.25 ], tarp );
	sheet( m, [ - W / 2, 0.9, - D / 2 ], [ W / 2, 0.9, - D / 2 ], [ W / 2, 2.45, - D / 2 ], [ - W / 2, 2.45, - D / 2 ], tarp );
	m.box( 0, 0.5, 0.05, W - 0.4, 0.9, 0.72, front, 'xXzZ' );
	m.box( 0, 0.97, 0.05, W - 0.3, 0.05, 0.84, 0xc9ced0, 'xXYyzZ' );
	if ( far ) return;
	m.box( 0, 0.56, 0.416, W - 0.7, 0.34, 0.012, WHITE, 'Z' );
	m.words( 'TACOS', [ - 0.62, 0.47, 0.428 ], [ 1, 0, 0 ], 0.22, 0xb8322a );
	m.box( - 0.75, 1.03, 0, 0.62, 0.08, 0.5, 0x3a3634, 'xXYzZ' );
	for ( const [ x, z ] of [ [ - 0.9, - 0.1 ], [ - 0.7, 0.05 ], [ - 0.6, - 0.12 ], [ - 0.85, 0.12 ] ] ) m.lump( [ x, 1.085, z ], [ 0.09, 0.03, 0.08 ], 0x9a4f2e, { sides: 6, rows: 3 } );
	for ( const [ x, z, r, h, hex ] of [ [ 0, - 0.12, 0.17, 0.26, STEEL ], [ 0.42, - 0.1, 0.15, 0.2, 0x3f6fb0 ], [ 0.2, 0.26, 0.08, 0.09, 0x3f8f3a ], [ 0.4, 0.27, 0.08, 0.09, 0xc93a2a ], [ 0.6, 0.27, 0.08, 0.09, 0xf0e6d0 ], [ 0.86, 0.0, 0.14, 0.3, 0xe07a9a ] ] ) m.turned( x, z, [ [ 1, r ], [ 1 + h, r ], [ 1 + h - 0.02, r * 0.85 ] ], hex, 8 );
	// (A bulb over it, and three plastic stools.)
	m.lit( 1, () => m.lump( [ 0, 2.02, 0.1 ], [ 0.05, 0.07, 0.05 ], 0xfff0c8, { sides: 6, rows: 4 } ) );
	for ( const x of [ - 0.8, 0, 0.8 ] ) { m.turned( x, 0.78, [ [ 0.42, 0.15 ], [ 0.45, 0.16 ] ], 0xc8322e, 8 ); for ( const [ a, b ] of [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ] ) m.pipe( [ x + a * 0.15, 0, 0.78 + b * 0.15 ], [ x + a * 0.1, 0.42, 0.78 + b * 0.1 ], 0.018, 0xc8322e, 3 ); }

} );

// A shoeshine chair on its box, a red canopy over it.
const bolero = far => made( m => {

	m.box( 0, 0.3, - 0.1, 0.8, 0.6, 0.9, 0x8e1f24, 'xXYzZ' );
	m.box( 0, 0.12, 0.5, 0.66, 0.24, 0.4, 0x4a4a4c, 'xXYzZ' );
	m.box( 0, 0.78, - 0.12, 0.62, 0.14, 0.56, 0x2a2422, 'xXYyzZ' );
	m.box( 0, 1.2, - 0.42, 0.62, 0.8, 0.1, 0x2a2422, 'xXYzZ' );
	for ( const x of [ - 0.4, 0.4 ] ) for ( const z of [ - 0.5, 0.36 ] ) m.pipe( [ x, 0.5, z ], [ x, 2.1, z ], 0.02, STEEL, far ? 3 : 4 );
	sheet( m, [ - 0.5, 2.02, 0.6 ], [ 0.5, 2.02, 0.6 ], [ 0.5, 2.2, - 0.1 ], [ - 0.5, 2.2, - 0.1 ], 0xb3242c );
	sheet( m, [ - 0.5, 2.2, - 0.1 ], [ 0.5, 2.2, - 0.1 ], [ 0.5, 2.05, - 0.6 ], [ - 0.5, 2.05, - 0.6 ], 0xb3242c );
	if ( far ) return;
	for ( const x of [ - 0.36, 0.36 ] ) { m.box( x, 1.04, - 0.12, 0.07, 0.05, 0.56, STEEL, 'xXYyzZ' ); m.box( x * 0.4, 0.3, 0.52, 0.1, 0.1, 0.3, 0xc9a24a, 'xXYzZ' ); }

} );

// Buenos Aires's flower stall: a green iron box, its doors folded back, buckets of flowers in steps before it.
const flores = far => made( m => {

	m.box( 0, 1.1, - 0.45, 2.3, 2.2, 0.8, 0x2f5a44, 'xXzZ' );
	m.box( 0, 2.26, - 0.15, 2.6, 0.12, 1.6, 0x24483a, 'xXYyzZ' );
	m.box( 0, 1.15, - 0.045, 2.0, 1.7, 0.012, 0x1c2a22, 'Z' );
	const BLOOM = [ 0xe0476a, 0xf4c93c, 0xf4f0ea, 0xb45ac0, 0xf07a3a, 0xe88ab0, 0xd8322e ];
	for ( let r = 0; r < 3; r ++ ) {

		const y = 0.1 + r * 0.36, z = 0.62 - r * 0.32;
		m.box( 0, y / 2 + 0.02, z, 2.2, y, 0.32, 0x5a4632, 'xXYzZ' );
		if ( far ) { m.box( 0, y + 0.32, z, 2.1, 0.3, 0.28, BLOOM[ r * 2 ], 'xXYzZ' ); continue; }
		for ( let c = 0; c < 6; c ++ ) {

			const x = ( c - 2.5 ) * 0.36, hex = BLOOM[ ( c * 3 + r * 2 ) % BLOOM.length ];
			m.turned( x, z, [ [ y + 0.02, 0.1 ], [ y + 0.24, 0.13 ] ], 0x3a3f3a, 5, { cap: false } );
			m.lump( [ x, y + 0.29, z ], [ 0.15, 0.1, 0.13 ], 0x4d7a3c, { sides: 5, rows: 3, rough: 0.2, seed: c + r } );
			m.lump( [ x, y + 0.4, z ], [ 0.165, 0.11, 0.14 ], hex, { sides: 6, rows: 3, rough: 0.35, seed: c * 5 + r } );

		}

	}

} );

// Toronto's bike stand, a ring on a post, with a bicycle or two locked to it.
function bicycle( m, x, z, hex, far ) {

	for ( const s of [ - 0.52, 0.52 ] ) {

		const sides = far ? 6 : 12, at = i => { const a = i / sides * TAU; return [ x, 0.34 + Math.cos( a ) * 0.33, z + s + Math.sin( a ) * 0.33 ]; };
		for ( let i = 0; i < sides; i ++ ) m.pipe( at( i ), at( i + 1 ), 0.02, 0x1c1d1f, 3 );

	}

	const bar = ( a, b ) => m.pipe( [ x, ...a ], [ x, ...b ], 0.018, hex, 3 );
	bar( [ 0.34, z - 0.52 ], [ 0.78, z - 0.2 ] ); bar( [ 0.34, z - 0.52 ], [ 0.32, z - 0.06 ] ); bar( [ 0.32, z - 0.06 ], [ 0.86, z - 0.22 ] ); bar( [ 0.78, z - 0.2 ], [ 0.8, z + 0.34 ] ); bar( [ 0.32, z - 0.06 ], [ 0.74, z + 0.36 ] ); bar( [ 0.34, z + 0.52 ], [ 0.98, z + 0.32 ] );
	m.box( x, 0.9, z - 0.24, 0.13, 0.05, 0.26, DARK, 'xXYzZ' );
	m.pipe( [ x - 0.25, 0.98, z + 0.32 ], [ x + 0.25, 0.98, z + 0.32 ], 0.014, DARK, 3 );

}
const anilla = ( hexes, far ) => made( m => {

	m.pipe( [ 0, 0, 0 ], [ 0, 0.98, 0 ], 0.04, 0x8f9496, far ? 4 : 7 );
	const sides = far ? 6 : 12, at = i => { const a = i / sides * TAU; return [ 0, 0.66 + Math.cos( a ) * 0.21, Math.sin( a ) * 0.21 ]; };
	for ( let i = 0; i < sides; i ++ ) m.pipe( at( i ), at( i + 1 ), 0.025, 0x8f9496, 3 );
	hexes.forEach( ( hex, i ) => bicycle( m, i ? - 0.16 : 0.16, i ? 0.12 : 0, hex, far ) );

} );

// Mexico City's yellow bollards, three in a row.
const bolardos = far => made( m => { for ( const x of [ - 1.2, 0, 1.2 ] ) { m.pipe( [ x, 0, 0 ], [ x, 0.8, 0 ], 0.075, 0xe9b62a, far ? 5 : 8 ); m.lump( [ x, 0.8, 0 ], [ 0.075, 0.05, 0.075 ], 0xe9b62a, { sides: far ? 5 : 8, rows: 3 } ); if ( ! far ) for ( const y of [ 0.3, 0.55 ] ) m.pipe( [ x, y, 0 ], [ x, y + 0.08, 0 ], 0.078, DARK, 8 ); } } );

const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
both( 'coco', coco );
both( 'banca', far => banca( [ 0xb9bfc1, 0x8f9699, 2.5 ], far ) );
both( 'diarios', far => banca( [ 0x2c5a45, 0x24483a, 2.6 ], far ) );
both( 'laranja', laranja );
both( 'fradinhos', fradinhos );
both( 'puesto0', far => puesto( [ 0xd8327a, 0xe8e4dc ], far ) );
both( 'puesto1', far => puesto( [ 0xd8342c, 0xc9ced0 ], far ) );
both( 'puesto2', far => puesto( [ 0x2f6fc0, 0xf0c23a ], far ) );
both( 'bolero', bolero );
both( 'bolardos', bolardos );
both( 'flores', flores );
both( 'anilla0', far => anilla( [ 0x3f7fb0 ], far ) );
both( 'anilla1', far => anilla( [ 0xc9423a, 0x3a3f46 ], far ) );
