import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands on Miami's sidewalks, made here in code and painted with new-york-paint.js's one material, so that it goes in
// the same one draw as New York's things do (new-york-kerb.js; miami-plan.js says where): café tables under big canvas
// umbrellas, rows of newspaper boxes in bright plastic, rented scooters, a valet's stand. Each stands on y = 0, its middle
// over the origin, its front to +z. Names no brand.

const WHITE = 0xf4f3ee, STEEL = 0x9aa0a3, DARK = 0x26292c;
const made = fn => { const m = new Making(); fn( m ); return m; };
const TAU = Math.PI * 2;

// An umbrella: a pole, eight panels of canvas in one colour or two, a short skirt round the edge.
export function umbrella( m, x, z, r, y, cloth, other, far ) {

	const sides = far ? 6 : 8, on = ( i, q, h ) => { const a = i / sides * TAU; return [ x + Math.sin( a ) * r * q, h, z + Math.cos( a ) * r * q ]; };
	m.pipe( [ x, 0, z ], [ x, y + 0.62, z ], 0.028, WHITE, far ? 3 : 5 );
	for ( let i = 0; i < sides; i ++ ) {

		const hex = i % 2 ? other : cloth, top = [ x, y + 0.6, z ];
		m.quad( on( i, 1, y ), on( i + 1, 1, y ), top, top, hex );
		m.quad( on( i + 1, 1, y ), on( i, 1, y ), top, top, hex );
		if ( ! far ) { m.quad( on( i, 1, y - 0.16 ), on( i + 1, 1, y - 0.16 ), on( i + 1, 1, y ), on( i, 1, y ), hex ); m.quad( on( i + 1, 1, y - 0.16 ), on( i, 1, y - 0.16 ), on( i, 1, y ), on( i + 1, 1, y ), hex ); }

	}

}

export const chair = ( m, x, z, way, hex ) => {

	const c = Math.cos( way ), s = Math.sin( way ), at = ( a, y, b ) => [ x + a * c + b * s, y, z - a * s + b * c ];
	for ( const a of [ - 0.19, 0.19 ] ) for ( const b of [ - 0.19, 0.19 ] ) m.pipe( at( a, 0, b ), at( a, b < 0 ? 0.86 : 0.45, b * ( b < 0 && 1.15 || 1 ) ), 0.016, STEEL, 3 );
	m.quad( at( - 0.21, 0.46, 0.21 ), at( 0.21, 0.46, 0.21 ), at( 0.21, 0.46, - 0.21 ), at( - 0.21, 0.46, - 0.21 ), hex );
	for ( const [ p, q ] of [ [ - 0.21, 0.21 ], [ 0.21, - 0.21 ] ] ) m.quad( at( p, 0.6, - 0.21 ), at( q, 0.6, - 0.21 ), at( q, 0.88, - 0.23 ), at( p, 0.88, - 0.23 ), hex );

};

const CLOTHS = [ [ 0xf08fb0, WHITE, 0xf08fb0 ], [ 0x3fb8b4, WHITE, 0x3fb8b4 ], [ 0xf4c93c, 0xf4c93c, WHITE ], [ 0xe9543f, WHITE, WHITE ] ];
// A table for four under it.
const parasol = ( [ cloth, other, seat ], far ) => made( m => {

	umbrella( m, 0, 0, 1.45, 2.15, cloth, other, far );
	m.turned( 0, 0, [ [ 0, 0.26 ], [ 0.05, 0.24 ], [ 0.06, 0.03 ] ], DARK, far ? 5 : 8, { cap: false } );
	m.turned( 0, 0, [ [ 0.71, 0.46 ], [ 0.745, 0.46 ] ], WHITE, far ? 6 : 12 );
	if ( far ) { for ( const [ x, z ] of [ [ 0.8, 0 ], [ - 0.8, 0 ], [ 0, 0.8 ], [ 0, - 0.8 ] ] ) m.box( x, 0.45, z, 0.4, 0.06, 0.4, seat, 'xXYzZ' ); return; }
	for ( let i = 0; i < 4; i ++ ) { const a = i / 4 * TAU + 0.35; chair( m, Math.sin( a ) * 0.82, Math.cos( a ) * 0.82, a + Math.PI, seat ); }
	for ( const [ x, z, h, hex ] of [ [ 0.16, 0.1, 0.17, 0xef7fa6 ], [ - 0.14, 0.18, 0.15, 0xf3a23a ], [ - 0.05, - 0.2, 0.2, 0x79c46b ] ] ) m.turned( x, z, [ [ 0.75, 0.025 ], [ 0.75 + h * 0.4, 0.02 ], [ 0.75 + h, 0.05 ] ], hex, 6 );

} );

// Newspaper boxes in a row on the kerb, each in its own plastic, a window with a paper in it.
const racks = far => made( m => {

	[ 0xd93a34, 0x2f6fc0, 0xf2c230, 0x2fa46a, 0xf07a2c ].slice( 0, 4 ).forEach( ( hex, i ) => {

		const x = ( i - 1.5 ) * 0.52;
		m.box( x, 0.16, 0, 0.12, 0.32, 0.12, DARK, 'xXzZ' );
		m.box( x, 0.72, 0, 0.47, 0.8, 0.42, hex, 'xXYyzZ' );
		if ( far ) return;
		m.box( x, 0.86, 0.213, 0.36, 0.36, 0.012, 0xe9e6dc, 'xXYyZ' );
		m.box( x, 0.95, 0.222, 0.3, 0.09, 0.006, 0x3b3b3b, 'Z' );
		m.box( x + 0.08, 0.8, 0.222, 0.13, 0.15, 0.006, 0x8a8f92, 'Z' );
		m.box( x, 0.62, 0.22, 0.2, 0.03, 0.03, STEEL, 'xXYyZ' );
		m.box( x + 0.15, 1.16, 0, 0.12, 0.1, 0.2, STEEL, 'xXYzZ' );

	} );

} );

// A scooter side on ( along z ), leaning on its stand: two small wheels, a step-through body, a seat, a shield, bars.
function scooter( m, x, hex, far ) {

	const wheel = z => m.pipe( [ x - 0.05, 0.22, z ], [ x + 0.05, 0.22, z ], 0.22, 0x1c1d1f, far ? 6 : 9 );
	wheel( 0.62 ); wheel( - 0.58 );
	if ( ! far ) for ( const z of [ 0.62, - 0.58 ] ) for ( const s of [ - 1, 1 ] ) m.pipe( [ x + s * 0.052, 0.22, z ], [ x + s * 0.056, 0.22, z ], 0.12, STEEL, 6 );
	if ( far ) { m.box( x, 0.52, - 0.42, 0.34, 0.46, 0.72, hex, 'xXYzZ' ); m.box( x, 0.62, 0.42, 0.36, 0.66, 0.1, hex, 'xXYzZ' ); m.box( x, 0.3, 0.12, 0.3, 0.08, 0.56, hex, 'xXYzZ' ); m.box( x, 0.8, - 0.36, 0.28, 0.1, 0.62, DARK, 'xXYzZ' ); return; }
	m.lump( [ x, 0.48, - 0.5 ], [ 0.2, 0.27, 0.42 ], hex, { sides: 8, rows: 6 } );
	m.box( x, 0.3, 0.1, 0.3, 0.07, 0.62, hex, 'xXYyzZ' );
	m.quad( [ x - 0.2, 0.3, 0.4 ], [ x + 0.2, 0.3, 0.4 ], [ x + 0.17, 0.92, 0.5 ], [ x - 0.17, 0.92, 0.5 ], hex );
	m.quad( [ x + 0.2, 0.3, 0.34 ], [ x - 0.2, 0.3, 0.34 ], [ x - 0.17, 0.92, 0.44 ], [ x + 0.17, 0.92, 0.44 ], WHITE );
	m.lump( [ x, 0.42, 0.62 ], [ 0.1, 0.1, 0.27 ], hex, { sides: 7, rows: 4 } );
	m.lump( [ x, 0.8, - 0.36 ], [ 0.15, 0.07, 0.36 ], 0x3a2d26, { sides: 7, rows: 4 } );
	m.pipe( [ x, 0.86, 0.46 ], [ x, 1.02, 0.4 ], 0.05, hex, 6 );
	m.pipe( [ x - 0.31, 1.0, 0.36 ], [ x + 0.31, 1.0, 0.36 ], 0.018, DARK, 5 );
	m.lump( [ x, 1.0, 0.46 ], [ 0.09, 0.08, 0.06 ], WHITE, { sides: 6, rows: 4 } );
	for ( const s of [ - 1, 1 ] ) { m.pipe( [ x + s * 0.24, 1.0, 0.36 ], [ x + s * 0.3, 1.2, 0.34 ], 0.008, STEEL, 3 ); m.lump( [ x + s * 0.3, 1.23, 0.34 ], [ 0.055, 0.045, 0.015 ], STEEL, { sides: 5, rows: 3 } ); }

}

const vespas = ( list, far ) => made( m => list.forEach( ( hex, i ) => scooter( m, ( i - ( list.length - 1 ) / 2 ) * 0.92, hex, far ) ) );

// A valet's stand: a podium with keys behind it, a sign, a red umbrella over it.
const valet = far => made( m => {

	umbrella( m, 0, - 0.35, 1.15, 2.2, 0xb3242c, 0xb3242c, far );
	m.box( 0, 0.55, 0.1, 0.62, 1.1, 0.42, 0x3a2620, 'xXYzZ' );
	m.box( 0, 1.13, 0.1, 0.7, 0.05, 0.5, 0x211512, 'xXYyzZ' );
	if ( far ) return;
	m.box( 0, 0.62, 0.316, 0.5, 0.7, 0.012, 0xc9a24a, 'Z' );
	m.box( 0, 0.62, 0.324, 0.46, 0.66, 0.012, 0x4a3028, 'Z' );
	// (A P for parking, in brass.)
	m.box( - 0.07, 0.64, 0.334, 0.05, 0.36, 0.012, 0xe6c36a, 'xXYyZ' );
	for ( const [ x, y, w, h ] of [ [ 0.02, 0.8, 0.16, 0.05 ], [ 0.02, 0.65, 0.16, 0.05 ], [ 0.09, 0.725, 0.05, 0.19 ] ] ) m.box( x, y, 0.334, w, h, 0.012, 0xe6c36a, 'xXYyZ' );
	for ( const s of [ - 1, 1 ] ) { m.turned( s * 1.0, 0.1, [ [ 0, 0.16 ], [ 0.03, 0.15 ], [ 0.04, 0.025 ], [ 0.92, 0.025 ], [ 0.95, 0.05 ], [ 1.0, 0.03 ] ], 0xc9a24a, 8 ); m.pipe( [ s * 1.0, 0.86, 0.1 ], [ s * 0.66, 0.68, 0.1 ], 0.022, 0x8e1c26, 4 ); m.pipe( [ s * 0.66, 0.68, 0.1 ], [ s * 0.32, 0.86, 0.1 ], 0.022, 0x8e1c26, 4 ); }

} );

const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
CLOTHS.forEach( ( cloth, k ) => both( `parasol${ k }`, far => parasol( cloth, far ) ) );
both( 'racks', racks );
both( 'vespas0', far => vespas( [ 0x8fd3cf, 0xf3b7c6, 0xf6efdc ], far ) );
both( 'vespas1', far => vespas( [ 0xe9543f, 0xf4c93c, 0x7fb4e0 ], far ) );
both( 'valet', valet );
