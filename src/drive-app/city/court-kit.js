import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands round the basketball court in the round arena (hall-arena.js), all of it there to be driven through: the two baskets on
// their stands, seats along the lines, the scorers' table, racks of balls, loose balls, and a popcorn cart in the lobby. Painted with
// new-york-paint.js's one material and drawn with the street's other things (new-york-plan.js puts them there). Each stands on y = 0 and
// looks to +z. Nobody's names or badges.

const TAU = Math.PI * 2, ORANGE = 0xe8641c, BLUE = 0x1d428a, WHITE = 0xf2f1ec, STEEL = 0x8b939b, DARK = 0x20242b, BALL = 0xd0662a, WOOD = 0x9a6a3c;
const both = ( name, make ) => { for ( const far of [ false, true ] ) KIT[ far ? `${ name }-far` : name ] = () => { const m = new Making(); make( m, far ); return m; }; };

const ball = ( m, x, y, z, r, far ) => {

	m.lump( [ x, y, z ], [ r, r, r ], BALL, { sides: far ? 5 : 8, rows: far ? 3 : 6 } );
	if ( ! far ) m.turned( x, z, [ [ y - r * 0.09, r * 1.012 ], [ y + r * 0.09, r * 1.012 ] ], DARK, 8, { cap: false } );

};

// The stand behind the line, its arm reaching out over the court: the board's face 3.3 m before its middle, the ring 3.05 m up.
both( 'hoopstand', ( m, far ) => {

	const sides = far ? 6 : 14, FACE = 3.3, RING = FACE + 0.37;
	m.box( 0, 0.62, 0.35, 1.15, 1.0, 2.1, BLUE, 'xXYzZ' );
	m.box( 0, 0.06, 0.2, 1.3, 0.12, 2.6, DARK, 'xXYzZ' );
	m.box( 0, 0.7, 1.41, 0.7, 0.34, 0.02, ORANGE, 'Z' );
	if ( ! far ) for ( const s of [ - 1, 1 ] ) for ( const z of [ - 0.8, 1.2 ] ) m.turned( s * 0.55, z, [ [ 0, 0.09 ], [ 0.14, 0.09 ] ], 0x101215, 6 );
	for ( const s of [ - 0.24, 0.24 ] ) { m.pipe( [ s, 1.05, - 0.1 ], [ s, 3.3, FACE - 0.55 ], 0.075, BLUE, far ? 3 : 5 ); m.pipe( [ s, 1.05, - 0.75 ], [ s, 3.62, FACE - 0.5 ], 0.05, STEEL, far ? 3 : 4 ); }
	m.box( 0, 3.42, FACE - 0.42, 0.72, 0.42, 0.3, BLUE, 'xXyYzZ' );
	m.pipe( [ 0, 3.42, FACE - 0.3 ], [ 0, 3.42, FACE - 0.05 ], 0.14, STEEL, 4 );
	// The board: clear, as good as white under these lamps; its edge padded, its square.
	m.lit( 0.35, () => m.box( 0, 3.44, FACE - 0.03, 1.83, 1.07, 0.05, 0xdfe8ee, 'xXYzZ' ) );
	m.box( 0, 2.89, FACE - 0.03, 1.9, 0.09, 0.1, ORANGE, 'xXyYzZ' );
	for ( const [ x, y, w, h ] of [ [ 0, 3.96, 1.83, 0.05 ], [ - 0.9, 3.44, 0.05, 1.07 ], [ 0.9, 3.44, 0.05, 1.07 ], [ 0, 3.55, 0.61, 0.05 ], [ 0, 3.1, 0.61, 0.05 ], [ - 0.28, 3.32, 0.05, 0.45 ], [ 0.28, 3.32, 0.05, 0.45 ] ] ) m.box( x, y, FACE + 0.005, w, h, 0.012, WHITE, 'Z' );
	// The ring and its net.
	const round = ( r, y, i ) => [ Math.sin( i / sides * TAU ) * r, y, RING + Math.cos( i / sides * TAU ) * r ];
	for ( let i = 0; i < sides; i ++ ) m.pipe( round( 0.235, 3.05, i ), round( 0.235, 3.05, i + 1 ), 0.022, 0xff5a1f, far ? 3 : 4 );
	m.box( 0, 3.05, FACE + 0.08, 0.16, 0.08, 0.16, 0xff5a1f, 'xXyYZ' );
	if ( ! far ) for ( let i = 0; i < 12; i ++ ) for ( const s of [ - 1, 1 ] ) {

		const at = ( r, y, k ) => [ Math.sin( k / 12 * TAU ) * r, y, RING + Math.cos( k / 12 * TAU ) * r ];
		m.pipe( at( 0.23, 3.04, i ), at( 0.16, 2.8, i + s * 0.5 ), 0.008, WHITE, 3 );
		m.pipe( at( 0.16, 2.8, i + s * 0.5 ), at( 0.13, 2.6, i ), 0.008, WHITE, 3 );

	}

} );

// Three padded seats, folded out: who sat there has got up out of the way.
for ( const [ i, cloth ] of [ BLUE, ORANGE ].entries() ) both( `courtseats${ i }`, ( m, far ) => {

	for ( const x of [ - 0.6, 0, 0.6 ] ) {

		m.box( x, 0.45, 0.02, 0.48, 0.07, 0.46, cloth, 'xXYzZ' );
		m.box( x, 0.76, - 0.23, 0.48, 0.5, 0.05, cloth, 'xXYzZ' );
		if ( far ) { m.box( x, 0.2, 0, 0.4, 0.4, 0.36, DARK, 'xXzZ' ); continue; }
		for ( const s of [ - 0.2, 0.2 ] ) { m.pipe( [ x + s, 0, 0.2 ], [ x + s, 0.5, - 0.22 ], 0.014, STEEL, 3 ); m.pipe( [ x + s, 0, - 0.24 ], [ x + s, 0.42, 0.18 ], 0.014, STEEL, 3 ); }
		m.box( x, 0.86, - 0.201, 0.3, 0.12, 0.01, WHITE, 'Z' );

	}

} );

// The scorers' table: its front a lit board, a screen and a lamp or two on it.
both( 'scoretable', ( m, far ) => {

	m.box( 0, 0.4, 0, 2.5, 0.8, 0.7, DARK, 'xXzZ' );
	m.box( 0, 0.8, 0, 2.54, 0.05, 0.76, 0x3a3f48, 'xXYzZ' );
	m.lit( 0.9, () => {

		m.box( 0, 0.42, 0.36, 2.4, 0.6, 0.01, BLUE, 'Z' );
		m.words( 'NEW YORK', [ 0, 0.42, 0.372 ], [ 1, 0, 0 ], 0.42, ORANGE, { wide: 2.0 } );

	} );
	for ( const x of [ - 0.75, 0.55 ] ) {

		m.box( x, 1.02, 0.12, 0.5, 0.32, 0.03, 0x14171c, 'xXYZ' );
		m.lit( 0.8, () => m.box( x, 1.02, 0.1, 0.46, 0.28, 0.012, 0x9fc4ff, 'z' ) );
		if ( ! far ) m.box( x, 0.84, 0.12, 0.08, 0.06, 0.08, 0x14171c, 'xXzZ' );

	}

	if ( far ) return;
	m.box( - 0.1, 0.84, - 0.05, 0.3, 0.02, 0.22, WHITE, 'xXYzZ' );
	m.turned( 1.05, 0.05, [ [ 0.82, 0.035 ], [ 1.02, 0.04 ] ], 0x6fb1e0, 6 );
	m.turned( - 0.35, 0.1, [ [ 0.82, 0.035 ], [ 1.02, 0.04 ] ], 0x6fb1e0, 6 );

} );

both( 'ballrack', ( m, far ) => {

	for ( const s of [ - 1, 1 ] ) for ( const z of [ - 0.16, 0.16 ] ) m.pipe( [ s * 0.72, 0.05, z ], [ s * 0.72, 1.16, z ], 0.02, STEEL, 3 );
	for ( const y of [ 0.24, 0.62, 1.0 ] ) {

		for ( const z of [ - 0.1, 0.1 ] ) m.pipe( [ - 0.72, y, z ], [ 0.72, y, z ], 0.014, STEEL, 3 );
		if ( far ) m.box( 0, y + 0.13, 0, 1.3, 0.2, 0.2, BALL, 'xXYzZ' );
		else for ( let i = 0; i < 5; i ++ ) if ( y !== 1.0 || i !== 3 ) ball( m, - 0.52 + i * 0.26, y + 0.13, 0, 0.122, true );

	}

} );

both( 'basketball', ( m, far ) => ball( m, 0, 0.125, 0, 0.125, far ) );

// Popcorn, in a red cart with a lit glass box and a striped top.
both( 'popcorn', ( m, far ) => {

	m.box( 0, 0.62, 0, 1.0, 0.72, 0.66, 0xc22a2a, 'xXYzZ' );
	m.words( 'POPCORN', [ 0, 0.66, 0.335 ], [ 1, 0, 0 ], 0.22, 0xc22a2a, { wide: 0.98 } );
	m.lit( 0.85, () => { m.box( 0, 1.16, 0, 0.84, 0.36, 0.5, 0xf6d98a, 'xXYzZ' ); if ( ! far ) for ( let i = 0; i < 9; i ++ ) m.lump( [ ( i % 5 - 2 ) * 0.17, 1.36 + ( i % 3 ) * 0.03, ( i % 2 - 0.5 ) * 0.24 ], [ 0.13, 0.08, 0.13 ], 0xfff3cf, { sides: 5, rows: 3, rough: 0.5, seed: i } ); } );
	for ( const x of [ - 0.47, 0.47 ] ) for ( const z of [ - 0.3, 0.3 ] ) m.pipe( [ x, 0.95, z ], [ x, 1.8, z ], 0.02, 0xd8a83c, 3 );
	for ( let i = 0; i < 8; i ++ ) m.box( - 0.49 + i * 0.14, 1.88, 0, 0.14, 0.18, 0.84, i % 2 ? WHITE : 0xc22a2a, 'YzZ' );
	for ( const s of [ - 1, 1 ] ) m.box( s * 0.563, 1.88, 0, 0.006, 0.18, 0.84, 0xc22a2a, 'xX' );
	if ( far ) return;
	for ( const s of [ - 1, 1 ] ) for ( let i = 0; i < 10; i ++ ) m.pipe( [ s * 0.55, 0.34 + Math.sin( i / 10 * TAU ) * 0.33, - 0.05 + Math.cos( i / 10 * TAU ) * 0.33 ], [ s * 0.55, 0.34 + Math.sin( ( i + 1 ) / 10 * TAU ) * 0.33, - 0.05 + Math.cos( ( i + 1 ) / 10 * TAU ) * 0.33 ], 0.025, WOOD, 3 );
	m.pipe( [ - 0.4, 0.86, - 0.36 ], [ - 0.4, 0.92, - 0.72 ], 0.02, 0xd8a83c, 3 ); m.pipe( [ 0.4, 0.86, - 0.36 ], [ 0.4, 0.92, - 0.72 ], 0.02, 0xd8a83c, 3 ); m.pipe( [ - 0.4, 0.92, - 0.72 ], [ 0.4, 0.92, - 0.72 ], 0.025, WOOD, 4 );

} );

/** Where it all stands, in the arena's own axes: [ kind, x, z, which way it looks ( x, z ) ]. */
export const COURT = [
	[ 'hoopstand', 0, - 16.4, 0, 1 ], [ 'hoopstand', 0, 16.4, 0, - 1 ],
	// The scorers' along the middle of one side, seats on either hand of them and down the other side, and along the ends.
	...[ - 3.9, - 1.3, 1.3, 3.9 ].map( z => [ 'scoretable', - 9.1, z, 1, 0 ] ),
	...[ - 1, 1 ].flatMap( e => [ 0, 1, 2, 3 ].flatMap( i => [ [ `courtseats${ i % 2 }`, - 9.1, e * ( 6.5 + i * 2 ), 1, 0 ], [ `courtseats${ ( i + 1 ) % 2 }`, 9.1, e * ( 5.8 + i * 2 ), - 1, 0 ] ] ) ),
	...[ - 1, 1 ].flatMap( e => [ - 1, 1 ].flatMap( s => [ 0, 1 ].map( i => [ `courtseats${ i }`, s * ( 5.4 + i * 2 ), e * 18.2, 0, - e ] ) ) ),
	[ 'ballrack', 11.2, - 15.6, - 0.6, 0.8 ], [ 'ballrack', - 11.2, 15.6, 0.6, - 0.8 ],
	...[ [ 3.1, - 7.4 ], [ - 2.2, - 9.6 ], [ 4.6, 2.2 ], [ - 4.4, 5.1 ], [ 1.2, 8.3 ], [ - 1.1, 1.4 ], [ 2.4, 11.1 ] ].map( ( [ x, z ] ) => [ 'basketball', x, z, 0, 1 ] ),
	[ 'popcorn', 8.6, - 62.4, 0, - 1 ], [ 'popcorn', - 8.6, - 62.4, 0, - 1 ],
];

/** The same by the map, for a place with the arena in it: { kind, e, n, heading, r, up }. */
export function courtThings( { landmarks = [] }, id = 'garden-hall' ) {

	const arena = landmarks.find( landmark => landmark.id === id );
	if ( ! arena ) return [];
	const [ e, n ] = arena.at, turn = arena.heading * Math.PI / 180, s = Math.sin( turn ), c = Math.cos( turn );
	return COURT.map( ( [ kind, x, z, fx, fz ] ) => ( { kind, e: e + x * s + z * c, n: n + x * c - z * s, heading: Math.atan2( fx * s + fz * c, fx * c - fz * s ), r: 0, up: 0.04 } ) );

}
