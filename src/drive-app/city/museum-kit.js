import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands about in the Metropolitan Museum's halls (hall-met.js), all of it there to be driven through: the desk with the great vase of
// flowers on it, urns of flowers by the piers, ropes on brass posts, suits of armour at the head of the stairs, jars on their stands, a small
// blue hippopotamus, benches, and somebody's easel. Painted with new-york-paint.js's one material and drawn with the street's other things
// (new-york-plan.js puts them there). Each stands on y = 0 and looks to +z.

const TAU = Math.PI * 2, BRASS = 0xb8934c, VELVET = 0x8c1f2c, STONE = 0xd9d0bd, PALE = 0xf0ebe0, OAK = 0x8a6238, STEEL = 0xa3abb3, DARK = 0x2a2c30, LEAF = 0x5b7a3c;
const both = ( name, make ) => { for ( const far of [ false, true ] ) KIT[ far ? `${ name }-far` : name ] = () => { const m = new Making(); make( m, far ); return m; }; };

// A bunch of flowers over a vase's neck, boughs standing up out of it.
const bunch = ( m, y, r, hues, far, n = 9 ) => {

	m.lump( [ 0, y + r * 0.5, 0 ], [ r, r * 0.8, r ], ( v, normal ) => v > 0.1 ? hues[ 0 ] : LEAF, { sides: far ? 5 : 8, rows: far ? 3 : 4, rough: 0.35, seed: 3 } );
	if ( ! far ) for ( let i = 0; i < n; i ++ ) {

		const a = i / n * TAU + 0.3, out = r * ( i % 2 ? 1.05 : 0.6 ), up = y + r * ( i % 2 ? 0.75 : 1.5 );
		m.pipe( [ Math.sin( a ) * r * 0.2, y, Math.cos( a ) * r * 0.2 ], [ Math.sin( a ) * out, up, Math.cos( a ) * out ], 0.016, 0x5f4a30, 3 );
		m.lump( [ Math.sin( a ) * out, up, Math.cos( a ) * out ], [ r * 0.3, r * 0.26, r * 0.3 ], hues[ 1 + i % ( hues.length - 1 ) ], { sides: 5, rows: 3, rough: 0.3, seed: i } );

	}

};

// The desk: eight-sided, limestone, its top oak, the flowers in the middle of it.
both( 'museumdesk', ( m, far ) => {

	m.turned( 0, 0, [ [ 0, 2.3 ], [ 0.12, 2.3 ], [ 0.13, 2.18 ], [ 1.02, 2.18 ], [ 1.03, 2.34 ], [ 1.1, 2.34 ] ], [ DARK, DARK, STONE, OAK, OAK ], 8, { flat: true, cap: false } );
	m.turned( 0, 0, [ [ 1.1, 2.34 ], [ 1.101, 1.5 ], [ 0.8, 1.48 ], [ 0.79, 0 ] ], [ OAK, STONE, DARK ], 8, { flat: true, cap: false } );
	m.box( 0, 0.75, 0, 0.9, 1.5, 0.9, STONE, 'xXYzZ' );
	m.turned( 0, 0, [ [ 1.5, 0.3 ], [ 1.6, 0.22 ], [ 1.95, 0.42 ], [ 2.25, 0.36 ], [ 2.4, 0.4 ] ], PALE, far ? 6 : 12, { cap: false } );
	bunch( m, 2.35, 0.95, [ 0xe9b9c6, 0xf6eef0, 0xd9476a, 0xf3d6de ], far, 11 );
	if ( ! far ) for ( let i = 0; i < 4; i ++ ) { const a = ( i + 0.5 ) / 4 * TAU; m.words( 'INFORMATION', [ Math.sin( a ) * 2.025, 0.62, Math.cos( a ) * 2.025 ], [ Math.cos( a ), 0, - Math.sin( a ) ], 0.2, DARK, { wide: 1.4 } ); }

} );

// An urn of flowers on its foot, taller than whoever looks at it.
both( 'museumurn', ( m, far ) => {

	m.box( 0, 0.45, 0, 0.9, 0.9, 0.9, STONE, 'xXYzZ' );
	m.turned( 0, 0, [ [ 0.9, 0.3 ], [ 1.0, 0.16 ], [ 1.25, 0.4 ], [ 1.75, 0.52 ], [ 1.95, 0.42 ], [ 2.05, 0.5 ] ], 0xc9c0ac, far ? 6 : 12, { cap: false } );
	bunch( m, 2.0, 1.0, [ 0xd8c26a, 0xf4f0dd, 0xe2832f, 0xc7d08a ], far, 9 );

} );

// A rope of red velvet between two posts.
both( 'museumrope', ( m, far ) => {

	for ( const s of [ - 1, 1 ] ) m.turned( s * 0.85, 0, far ? [ [ 0, 0.15 ], [ 0.05, 0.04 ], [ 0.98, 0.04 ] ] : [ [ 0, 0.17 ], [ 0.03, 0.16 ], [ 0.07, 0.035 ], [ 0.9, 0.032 ], [ 0.94, 0.055 ], [ 1.0, 0.04 ] ], BRASS, far ? 4 : 7 );
	const n = far ? 2 : 6, at = t => [ ( t - 0.5 ) * 1.7, 0.88 - 1.05 * t * ( 1 - t ), 0 ];
	for ( let i = 0; i < n; i ++ ) m.pipe( at( i / n ), at( ( i + 1 ) / n ), 0.028, VELVET, far ? 3 : 4 );

} );

// A jar on a stand: blue on white, or black with red people on it.
for ( const [ i, [ ground, ink ] ] of [ [ 0xeef0ee, 0x24508f ], [ 0x25211f, 0xb5613a ] ].entries() ) both( `museumjar${ i }`, ( m, far ) => {

	m.box( 0, 0.5, 0, 0.56, 1.0, 0.56, PALE, 'xXYzZ' );
	m.turned( 0, 0, [ [ 1.0, 0.13 ], [ 1.08, 0.15 ], [ 1.24, 0.25 ], [ 1.42, 0.29 ], [ 1.6, 0.24 ], [ 1.7, 0.11 ], [ 1.82, 0.1 ], [ 1.88, 0.15 ] ], [ ink, ground, ink, ground, ink, ground, ink ], far ? 6 : 14, { cap: false } );

} );

// A knight's own armour, standing up without him.
both( 'museumarmor', ( m, far ) => {

	const n = far ? 5 : 8;
	m.box( 0, 0.12, 0, 0.9, 0.24, 0.9, OAK, 'xXYzZ' );
	for ( const s of [ - 1, 1 ] ) {

		m.pipe( [ s * 0.16, 0.26, 0 ], [ s * 0.13, 0.75, 0.02 ], 0.075, STEEL, n - 2, 0.085 );
		m.pipe( [ s * 0.13, 0.75, 0.02 ], [ s * 0.11, 1.14, 0 ], 0.095, STEEL, n - 2, 0.12 );
		m.pipe( [ s * 0.3, 1.66, 0 ], [ s * 0.4, 1.34, 0.02 ], 0.08, STEEL, n - 2, 0.065 );
		m.pipe( [ s * 0.4, 1.34, 0.02 ], [ s * 0.24, 1.16, 0.26 ], 0.06, STEEL, n - 2, 0.055 );
		if ( far ) continue;
		m.box( s * 0.17, 0.28, 0.08, 0.12, 0.08, 0.3, STEEL, 'xXYzZ' );
		m.lump( [ s * 0.13, 0.76, 0.07 ], [ 0.09, 0.09, 0.07 ], STEEL, { sides: 5, rows: 3 } );
		m.lump( [ s * 0.3, 1.68, 0 ], [ 0.14, 0.11, 0.15 ], STEEL, { sides: 6, rows: 3 } );

	}

	m.turned( 0, 0, [ [ 1.0, 0.24 ], [ 1.2, 0.17 ], [ 1.45, 0.24 ], [ 1.68, 0.2 ], [ 1.76, 0.09 ] ], STEEL, n, { cap: false } );
	m.lump( [ 0, 1.9, 0 ], [ 0.13, 0.17, 0.15 ], STEEL, { sides: n, rows: far ? 3 : 5 } );
	m.box( 0, 1.91, 0.135, 0.2, 0.025, 0.05, DARK, 'YyZ' );
	m.lump( [ 0, 2.12, - 0.08 ], [ 0.05, 0.16, 0.2 ], VELVET, { sides: 5, rows: 3 } );
	// (Both hands on a sword, its point on the floor.)
	m.pipe( [ 0, 0.26, 0.3 ], [ 0, 1.2, 0.3 ], 0.018, 0xd5dade, 3 );
	m.box( 0, 1.2, 0.3, 0.3, 0.035, 0.04, BRASS, 'xXyYzZ' );

} );

// The hippopotamus: shiny blue, flowers of the river drawn on it; four thousand years old and the size of a dog here, the better to be seen.
both( 'museumhippo', ( m, far ) => {

	const BLUE = 0x2f9fc4, INK = 0x17324a, o = far ? { sides: 6, rows: 3 } : { sides: 10, rows: 6 };
	m.box( 0, 0.45, 0, 1.5, 0.9, 0.8, PALE, 'xXYzZ' );
	m.lump( [ - 0.08, 1.24, 0 ], [ 0.52, 0.27, 0.27 ], BLUE, o );
	m.lump( [ 0.46, 1.3, 0 ], [ 0.24, 0.2, 0.19 ], BLUE, o );
	m.lump( [ 0.64, 1.24, 0 ], [ 0.13, 0.14, 0.17 ], BLUE, { sides: 6, rows: far ? 3 : 4 } );
	for ( const s of [ - 1, 1 ] ) for ( const x of [ - 0.38, 0.22 ] ) m.pipe( [ x, 0.9, s * 0.14 ], [ x, 1.14, s * 0.13 ], 0.075, BLUE, far ? 4 : 6, 0.1 );
	if ( far ) return;
	for ( const s of [ - 1, 1 ] ) {

		m.lump( [ 0.38, 1.5, s * 0.1 ], [ 0.03, 0.045, 0.025 ], BLUE, { sides: 4, rows: 3 } );
		m.lump( [ 0.55, 1.43, s * 0.1 ], [ 0.03, 0.03, 0.02 ], INK, { sides: 4, rows: 3 } );
		for ( const [ x, y ] of [ [ - 0.3, 1.24 ], [ - 0.02, 1.27 ] ] ) for ( let i = 0; i < 5; i ++ ) { const a = i / 5 * TAU; m.pipe( [ x, y, s * 0.27 ], [ x + Math.sin( a ) * 0.1, y + Math.cos( a ) * 0.1, s * 0.262 ], 0.009, INK, 3 ); }

	}

} );

both( 'museumbench', ( m, far ) => { m.box( 0, 0.43, 0, 2.0, 0.09, 0.6, OAK, far ? 'xXYzZ' : 'xXyYzZ' ); for ( const s of [ - 1, 1 ] ) m.box( s * 0.8, 0.2, 0, 0.1, 0.4, 0.5, DARK, 'xXzZ' ); } );

// Somebody copying what's on the wall: the easel, the picture half done, a stool.
both( 'museumeasel', ( m, far ) => {

	for ( const s of [ - 1, 1 ] ) m.pipe( [ s * 0.42, 0, 0.12 ], [ s * 0.06, 1.9, - 0.12 ], 0.022, OAK, 3 );
	m.pipe( [ 0, 0, - 0.6 ], [ 0, 1.8, - 0.12 ], 0.02, OAK, 3 );
	m.box( 0, 0.78, 0.07, 0.9, 0.04, 0.1, OAK, 'xXyYZ' );
	m.box( 0, 1.16, 0.05, 0.92, 0.7, 0.03, PALE, 'xXYzZ' );
	m.box( 0, 1.0, 0.068, 0.84, 0.3, 0.004, 0x6f8a52, 'Z' );
	m.box( 0, 1.32, 0.068, 0.84, 0.3, 0.004, 0x9cc0d8, 'Z' );
	if ( far ) return;
	m.lump( [ 0.2, 1.17, 0.07 ], [ 0.13, 0.1, 0.012 ], 0x3f5b35, { sides: 6, rows: 3 } );
	m.box( - 0.18, 1.2, 0.072, 0.1, 0.22, 0.004, 0xb98f5b, 'Z' );
	m.turned( 0.1, 0.75, [ [ 0.5, 0.2 ], [ 0.56, 0.2 ] ], 0x9c6a3a, 7 );
	for ( let i = 0; i < 3; i ++ ) m.pipe( [ 0.1 + Math.sin( i / 3 * TAU ) * 0.2, 0, 0.75 + Math.cos( i / 3 * TAU ) * 0.2 ], [ 0.1, 0.5, 0.75 ], 0.018, OAK, 3 );

} );

const sides = make => [ - 1, 1 ].flatMap( make );
/** Where it all stands, in the museum's own axes: [ kind, x, z, which way it looks ( x, z ), how high over the halls' floor ]. */
export const EXHIBITS = [
	// The great hall.
	[ 'museumdesk', - 11.6, 0, 1, 0 ],
	...sides( e => [ [ 'museumurn', - 17.2, e * 7.1, 1, 0 ], [ 'museumurn', - 6, e * 7.1, - 1, 0 ], [ 'museumrope', - 20.6, e * 5.6, 0, 1 ], [ 'museumbench', - 12, e * 15.4, 0, 1 ], [ `museumjar${ e < 0 ? 0 : 1 }`, - 9.4, e * 19.2, 0, - e ] ] ),
	// At the head of the stairs.
	...sides( e => [ [ 'museumarmor', - 45, e * 5.6, 1, 0, 7.2 ], [ 'museumarmor', - 47.6, e * 5.6, 1, 0, 7.2 ], [ `museumjar${ e < 0 ? 1 : 0 }`, - 51.6, e * 4.6, 1, 0, 7.2 ], [ 'museumrope', - 51.8, e * 1.1, 1, 0, 7.2 ] ] ),
	// The Romans.
	[ 'museumbench', - 11.6, 38, 1, 0 ], [ 'museumjar1', - 11.6, 44, 0, - 1 ], [ 'museumbench', - 11.6, 50, 1, 0 ], [ 'museumeasel', - 13.4, 55.6, - 0.5, - 0.8 ],
	// Egypt.
	[ 'museumhippo', - 11.6, - 55.4, 1, 0 ], [ 'museumbench', - 11.6, - 45, 1, 0 ],
	...sides( e => [ [ 'museumrope', - 11.6 + e * 3.1, - 69.4, 1, 0 ], [ 'museumrope', - 11.6 + e * 3.1, - 71.6, 1, 0 ] ] ),
	[ 'museumbench', - 11.6, - 87, 1, 0 ], [ 'museumeasel', - 15, - 113.4, 0.3, 1 ], [ 'museumjar1', - 25.4, - 111, 0, 1 ],
	// The temple's.
	...[ - 49, - 52.4, - 55.8, - 62.6, - 66, - 69.4, - 76.2 ].map( x => [ 'museumrope', x, - 107.2, 0, 1 ] ),
	...sides( e => [ [ 'museumrope', - 67.4, - 127 + e * 2.7, 1, 0, 1 ], [ 'museumbench', - 65.6, - 127 + e * 8.6, 0, 1, 1 ] ] ),
	[ 'museumeasel', - 58.6, - 137.6, 0.6, 0.7, 1 ], [ 'museumurn', - 38.2, - 110.6, - 1, 0 ], [ 'museumurn', - 38.2, - 103, - 1, 0 ],
];

const FLOOR = 4;
/** The same by the map, for a place with the museum in it: { kind, e, n, heading, r, up, base: whose ground they're that high over }. */
export function exhibits( { landmarks = [] }, id = 'met-hall' ) {

	const museum = landmarks.find( landmark => landmark.id === id );
	if ( ! museum ) return [];
	const [ e, n ] = museum.at, turn = museum.heading * Math.PI / 180, s = Math.sin( turn ), c = Math.cos( turn );
	return EXHIBITS.map( ( [ kind, x, z, fx, fz, up = 0 ] ) => ( { kind, e: e + x * s + z * c, n: n + x * c - z * s, heading: Math.atan2( fx * s + fz * c, fx * c - fz * s ), r: 0, up: FLOOR + up + 0.01, base: [ e, n ] } ) );

}
