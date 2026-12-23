import { Making } from './new-york-paint.js';
import { KIT, WELL, WORDED, bike } from './new-york-kit.js';

// What stands on London's sidewalks, made here in code and painted with new-york-paint.js's one material, so that it goes in
// the same one draw as New York's and Paris's things do (new-york-kerb.js): the red telephone boxes and post boxes, the
// Underground's stairs, zebra crossings' striped posts with their amber globes, iron bollards like old cannons, black litter bins,
// bus stops' flags, finger posts, the maps on slabs, rows of red bicycles to hire, benches, bins put out, and
// the streets' names on white plates on the walls.
// Each stands on y = 0, its middle over the origin, its front to +z. Names no brand; the words are only what such things say.

const RED = 0xb4141c, DEEP = 0x8f1016, BLACK = 0x1b1c1f, NAVY = 0x1c2b5e, STONE = 0xcfc8b8, OPAL = 0xfaf4e2, GOLD = 0xc9a24a, GLASS = 0x8fa3a6, AMBER = 0xffa51e, WHITE = 0xf1f0eb, OAK = 0x8a6440;

const made = fn => { const m = new Making(); fn( m ); return m; };
// The four sides of a square thing: [ its right, its way out ].
const SIDES = [ [ [ 1, 0 ], [ 0, 1 ] ], [ [ 0, - 1 ], [ 1, 0 ] ], [ [ - 1, 0 ], [ 0, - 1 ] ], [ [ 0, 1 ], [ - 1, 0 ] ] ];

// The telephone box: cast iron, a door of small panes on three sides, a lit sign on each, a low dome.
function redbox( far = false, x0 = 0, m = new Making() ) {

	const h = 0.45;
	m.box( x0, 0.06, 0, 0.98, 0.12, 0.98, 0x3a3a3a, 'xXYzZ' );
	for ( const [ [ rx, rz ], [ ox, oz ] ] of SIDES ) {

		const p = ( s, y, out ) => [ x0 + rx * s + ox * ( h + out ), y, rz * s + oz * ( h + out ) ];
		const slab = ( s0, s1, y0, y1, out, hex ) => m.quad( p( s0, y0, out ), p( s1, y0, out ), p( s1, y1, out ), p( s0, y1, out ), hex );
		// The panes, a little lit from the lamp inside, and the frame round them.
		m.lit( 0.3, () => slab( - 0.32, 0.32, 0.42, 2.0, - 0.035, GLASS ) );
		slab( - 0.45, - 0.32, 0.1, 2.12, 0, RED ); slab( 0.32, 0.45, 0.1, 2.12, 0, RED ); slab( - 0.32, 0.32, 0.1, 0.42, 0, RED ); slab( - 0.32, 0.32, 2.0, 2.12, 0, RED );
		if ( ! far ) {

			slab( - 0.27, 0.27, 0.17, 0.36, 0.006, DEEP );
			for ( let i = 1; i < 8; i ++ ) slab( - 0.32, 0.32, 0.42 + i * 0.1975 - 0.013, 0.42 + i * 0.1975 + 0.013, - 0.015, RED );
			for ( const s of [ - 0.205, 0.205 ] ) slab( s - 0.013, s + 0.013, 0.42, 2.0, - 0.013, RED );

		} else for ( const y of [ 0.94, 1.48 ] ) slab( - 0.32, 0.32, y - 0.02, y + 0.02, - 0.015, RED );
		// The band over it: the word in black on opal glass.
		m.lit( 0.75, () => m.words( 'TELEPHONE', p( 0, 2.27, 0.036 ), [ rx, 0, rz ], 0.15, OPAL, { wide: 0.7, ink: 0.6, squeeze: 0.78 } ) );
		// A curved gable over each side.
		const bow = [ - 0.46, - 0.3, 0, 0.3, 0.46 ].map( s => [ s, 2.4 + 0.13 * Math.cos( s / 0.46 * 1.45 ) ] );
		for ( let i = 0; i < 4; i ++ ) m.quad( p( bow[ i ][ 0 ], 2.36, 0.02 ), p( bow[ i + 1 ][ 0 ], 2.36, 0.02 ), p( bow[ i + 1 ][ 0 ], bow[ i + 1 ][ 1 ], 0.02 ), p( bow[ i ][ 0 ], bow[ i ][ 1 ], 0.02 ), RED );

	}

	m.box( x0, 2.27, 0, 0.94, 0.26, 0.94, RED, 'xXyYzZ' );
	m.turned( x0, 0, far ? [ [ 2.4, 0.64 ], [ 2.68, 0.1 ] ] : [ [ 2.38, 0.655 ], [ 2.5, 0.64 ], [ 2.58, 0.52 ], [ 2.65, 0.32 ], [ 2.69, 0.06 ] ], RED, 4, { flat: true } );
	return m;

}

// The post box: a red drum on a black foot, its cap a little wider, the slot under it.
const postbox = ( far = false ) => made( m => {

	const sides = far ? 8 : 16;
	m.turned( 0, 0, far ? [ [ 0, 0.25 ], [ 0.14, 0.23 ], [ 1.38, 0.23 ], [ 1.42, 0.27 ], [ 1.5, 0.26 ], [ 1.6, 0.02 ] ]
		: [ [ 0, 0.265 ], [ 0.12, 0.265 ], [ 0.15, 0.235 ], [ 1.34, 0.235 ], [ 1.37, 0.27 ], [ 1.44, 0.285 ], [ 1.49, 0.275 ], [ 1.55, 0.18 ], [ 1.59, 0.02 ] ], far ? [ BLACK, RED ] : [ BLACK, BLACK, RED, RED, RED, RED, RED, RED ], sides );
	if ( far ) return;
	m.quad( [ - 0.12, 1.2, 0.238 ], [ 0.12, 1.2, 0.238 ], [ 0.12, 1.25, 0.238 ], [ - 0.12, 1.25, 0.238 ], 0x0c0c0d );
	m.quad( [ - 0.085, 0.92, 0.24 ], [ 0.085, 0.92, 0.24 ], [ 0.085, 1.14, 0.24 ], [ - 0.085, 1.14, 0.24 ], WHITE );
	for ( const s of [ - 0.16, 0.16 ] ) m.pipe( [ s, 0.3, 0.175 ], [ s, 1.12, 0.175 ], 0.012, DEEP, 3 );

} );

// The Underground's stairs: a low wall of glazed tiles with a dark cap, a rail over it, and the word lit blue over the way in.
function tubestairs( far = false, stone = false ) {

	return made( m => {

		const { long, wide } = WELL, z = wide / 2 + 0.14, x0 = - long / 2, x1 = long / 2 + 0.14, wall = stone ? STONE : 0xe9e6da, cap = stone ? 0xdcd6c8 : 0x24406e, high = stone ? 0.92 : 0.62;
		const run = ( a, b ) => {

			const mx = ( a[ 0 ] + b[ 0 ] ) / 2, mz = ( a[ 1 ] + b[ 1 ] ) / 2, w = Math.abs( b[ 0 ] - a[ 0 ] ) + 0.2, d = Math.abs( b[ 1 ] - a[ 1 ] ) + 0.2;
			m.box( mx, high / 2, mz, w, high, d, wall, 'xXzZ' );
			m.box( mx, high + 0.035, mz, w + 0.08, 0.08, d + 0.08, cap, 'xXyYzZ' );
			if ( stone ) return;
			// (Black iron over it: posts, two rails.)
			const n = far ? 1 : Math.max( 1, Math.round( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 0.8 ) );
			if ( ! far ) for ( let i = 0; i <= n; i ++ ) m.pipe( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * i / n, high, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * i / n ], [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * i / n, 1.12, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * i / n ], 0.022, BLACK, 4 );
			for ( const y of far ? [ 1.12 ] : [ 0.88, 1.12 ] ) m.pipe( [ a[ 0 ], y, a[ 1 ] ], [ b[ 0 ], y, b[ 1 ] ], 0.026, BLACK, far ? 3 : 5 );

		};
		run( [ x0, z ], [ x1, z ] ); run( [ x0, - z ], [ x1, - z ] ); run( [ x1, - z ], [ x1, z ] );
		for ( const s of [ - 1, 1 ] ) {

			if ( stone ) {

				m.box( x0, 0.62, s * z, 0.42, 1.24, 0.42, STONE, 'xXYzZ' );
				m.pipe( [ x0, 1.2, s * z ], [ x0, 2.5, s * z ], 0.05, BLACK, far ? 4 : 7, 0.035 );
				m.lit( 0.9, () => m.lump( [ x0, 2.68, s * z ], [ 0.2, 0.22, 0.2 ], OPAL, { sides: far ? 6 : 10, rows: far ? 4 : 6 } ) );

			} else m.pipe( [ x0, 0, s * z ], [ x0, 3.06, s * z ], 0.055, NAVY, far ? 4 : 7 );

		}

		m.lit( 0.7, () => m.words( 'UNDERGROUND', [ x0, stone ? 2.2 : 2.82, 0 ], [ 0, 0, 1 ], 0.34, 0x1f3f9a, { wide: 1.92, squeeze: 0.7, both: 0.05 } ) );
		if ( far ) return;
		const y = stone ? 2.2 : 2.82;
		for ( const k of [ - 0.19, 0.19 ] ) m.box( x0, y + k, 0, 0.13, 0.035, 1.98, 0xc22a26, 'xXyYzZ' );
		// (The treads' first step, edged in white.)
		m.box( x0 + 0.1, 0.03, 0, 0.12, 0.03, wide, 0xe8e6dd, 'xXY' );

	} );

}

/** A station's name, white on dark blue, along its walls. */
export function tubeSign( name, { stone = false } = {} ) {

	return made( m => {

		const { long, wide } = WELL, z = wide / 2 + 0.14, tall = 0.28, y = stone ? 0.56 : 0.36, gap = 0.112;
		const words = `${ name.normalize( 'NFD' ).replace( /[\u0300-\u036f]/g, '' ).replace( /\s*(underground|tube)?\s*station$/i, '' ).replace( /[–—]/g, '-' ).replace( /’/g, '\'' ).slice( 0, 26 ) } Station`;
		const board = ( at, right, room ) => m.words( words, at, right, tall, NAVY, { squeeze: Math.min( 1, Math.max( 0.5, room / ( words.length * tall * 0.47 ) ) ), both: gap } );
		board( [ 0.2, y, z ], [ 1, 0, 0 ], long - 0.8 );
		board( [ 0.2, y, - z ], [ 1, 0, 0 ], long - 0.8 );

	} );

}

// A zebra crossing's post: black and white bands, an amber globe lit on top.
const belisha = ( far = false ) => made( m => {

	const n = far ? 4 : 7, each = 2.25 / n;
	for ( let i = 0; i < n; i ++ ) m.turned( 0, 0, [ [ i * each, 0.055 ], [ ( i + 1 ) * each, 0.055 ] ], i % 2 ? WHITE : BLACK, far ? 5 : 9, { cap: false } );
	m.lit( 1, () => m.lump( [ 0, 2.45, 0 ], [ 0.17, 0.18, 0.17 ], AMBER, { sides: far ? 6 : 10, rows: far ? 4 : 6 } ) );
	if ( ! far ) m.turned( 0, 0, [ [ 2.24, 0.06 ], [ 2.29, 0.1 ], [ 2.32, 0.06 ] ], BLACK, 9 );

} );

// Iron bollards like the old cannons set on end: four of them, SPACED apart along x (london-plan.js's RUN is all four).
const SPACED = 1.6, cannon = ( m, x, far ) => {

	if ( far ) { m.pipe( [ x, 0, 0 ], [ x, 1.0, 0 ], 0.085, BLACK, 4, 0.06 ); return; }
	m.turned( x, 0, [ [ 0, 0.125 ], [ 0.12, 0.12 ], [ 0.16, 0.095 ], [ 0.62, 0.078 ], [ 0.64, 0.09 ], [ 0.68, 0.09 ], [ 0.7, 0.075 ], [ 0.86, 0.07 ], [ 0.88, 0.1 ], [ 0.93, 0.1 ], [ 0.96, 0.06 ] ], [ BLACK, BLACK, BLACK, BLACK, BLACK, BLACK, WHITE, BLACK, BLACK, BLACK ], 9, { cap: false } );
	m.lump( [ x, 0.99, 0 ], [ 0.072, 0.075, 0.072 ], BLACK, { sides: 8, rows: 4 } );

};
const cannons = ( far = false ) => made( m => { for ( const k of [ - 1.5, - 0.5, 0.5, 1.5 ] ) cannon( m, k * SPACED, far ); } );

// The litter bin: black, round, a gold band, an open mouth under its lid.
const litter = ( far = false ) => made( m => {

	const n = far ? 7 : 14;
	m.turned( 0, 0, far ? [ [ 0, 0.27 ], [ 0.85, 0.3 ], [ 1.12, 0.3 ], [ 1.2, 0.18 ] ] : [ [ 0, 0.25 ], [ 0.06, 0.28 ], [ 0.72, 0.3 ], [ 0.75, 0.315 ], [ 0.79, 0.315 ], [ 0.82, 0.3 ], [ 1.06, 0.3 ], [ 1.09, 0.33 ], [ 1.15, 0.32 ], [ 1.22, 0.12 ] ], far ? BLACK : [ BLACK, BLACK, GOLD, GOLD, GOLD, BLACK, BLACK, BLACK, BLACK ], n );
	if ( far ) return;
	for ( const s of [ 1, - 1 ] ) m.quad( [ - 0.15 * s, 0.86, s * 0.302 ], [ 0.15 * s, 0.86, s * 0.302 ], [ 0.15 * s, 1.03, s * 0.302 ], [ - 0.15 * s, 1.03, s * 0.302 ], 0x050505 );
	m.words( 'LITTER', [ 0, 0.5, 0.302 ], [ 1, 0, 0 ], 0.1, BLACK, { both: 0 } );

} );

// A bus stop's flag on its post, and the times lower down.
const busflag = ( far = false ) => made( m => {

	m.pipe( [ 0, 0, 0 ], [ 0, 3.05, 0 ], 0.045, 0xd9dbd8, far ? 4 : 8 );
	m.lit( 0.18, () => {

		m.box( 0.31, 2.72, 0, 0.5, 0.58, 0.04, RED, 'xXyYzZ' );
		for ( const s of [ 1, - 1 ] ) {

			m.words( 'BUS', [ 0.31, 2.82, s * 0.0225 ], [ s, 0, 0 ], 0.2, RED, { wide: 0.46 } );
			if ( far ) continue;
			m.words( 'STOP', [ 0.31, 2.66, s * 0.0225 ], [ s, 0, 0 ], 0.13, RED, { wide: 0.46 } );
			// (The routes that call.)
			for ( const [ x, words ] of [ [ - 0.12, '12' ], [ 0.12, '88' ] ] ) m.words( words, [ 0.31 + x, 2.34, s * 0.02 ], [ s, 0, 0 ], 0.13, WHITE, { wide: 0.2, ink: 0.6 } );

		}

	} );
	if ( far ) return;
	m.box( 0.16, 1.35, 0, 0.24, 0.62, 0.04, 0x2b2e31, 'xXyYzZ' );
	for ( const s of [ 1, - 1 ] ) m.quad( [ 0.16 - 0.1 * s, 1.07, s * 0.022 ], [ 0.16 + 0.1 * s, 1.07, s * 0.022 ], [ 0.16 + 0.1 * s, 1.63, s * 0.022 ], [ 0.16 - 0.1 * s, 1.63, s * 0.022 ], 0xffffff, 'paper' );

} );

// A finger post: black and gold, its arms pointing off along the streets.
const WAYS = [ [ 'River', 0.1 ], [ 'Market', 1.75 ], [ 'Gallery', 3.3 ], [ 'Station', 4.6 ] ];
const fingerpost = ( far = false ) => made( m => {

	m.turned( 0, 0, far ? [ [ 0, 0.1 ], [ 3.1, 0.05 ] ] : [ [ 0, 0.14 ], [ 0.1, 0.14 ], [ 0.14, 0.09 ], [ 0.75, 0.08 ], [ 0.78, 0.1 ], [ 0.83, 0.1 ], [ 0.86, 0.055 ], [ 3.0, 0.045 ], [ 3.02, 0.075 ], [ 3.06, 0.075 ] ], far ? BLACK : [ BLACK, BLACK, BLACK, BLACK, GOLD, BLACK, BLACK, BLACK, GOLD ], far ? 4 : 9 );
	m.lump( [ 0, 3.13, 0 ], [ 0.075, 0.09, 0.075 ], GOLD, { sides: far ? 4 : 8, rows: far ? 3 : 5 } );
	for ( const [ i, [ words, turn ] ] of WAYS.entries() ) m.words( words, [ Math.cos( turn ) * 0.52, 2.78 - i * 0.14, - Math.sin( turn ) * 0.52 ], [ Math.cos( turn ), 0, - Math.sin( turn ) ], 0.125, BLACK, { wide: 0.86, both: 0.014 } );

} );

// A map on a slab: dark blue, a yellow head, the streets round about on it.
const mapslab = ( far = false ) => made( m => {

	const slate = 0x2a2f3d;
	m.box( 0, 1.05, 0, 0.62, 2.1, 0.12, slate, 'xXzZ' );
	m.box( 0, 2.16, 0, 0.62, 0.12, 0.12, 0xf2c230, 'xXYzZ' );
	if ( far ) return;
	for ( const s of [ 1, - 1 ] ) {

		const z = s * 0.063, p = ( x, y ) => [ x * s, y, z + s * 0.002 ], on = ( x0, y0, x1, y1, hex, up = 0 ) => m.quad( ...[ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ].map( ( [ x, y ] ) => { const q = p( x, y ); q[ 2 ] += s * up; return q; } ), hex );
		m.lit( 0.25, () => {

			on( - 0.26, 0.85, 0.26, 1.75, 0xe9ecec );
			// (Streets, a park, the river, and where you are.)
			for ( const [ x, w ] of [ [ - 0.14, 0.03 ], [ 0.05, 0.045 ], [ 0.18, 0.025 ] ] ) on( x - w / 2, 0.85, x + w / 2, 1.75, 0xf7d774, 0.002 );
			for ( const [ y, w ] of [ [ 1.03, 0.03 ], [ 1.27, 0.045 ], [ 1.5, 0.03 ] ] ) on( - 0.26, y - w / 2, 0.26, y + w / 2, 0xf7d774, 0.003 );
			on( - 0.12, 1.3, 0.02, 1.48, 0x9cc78e, 0.002 ); on( - 0.26, 0.85, 0.26, 0.93, 0x8fbfe0, 0.004 ); on( 0.025, 1.245, 0.075, 1.295, 0xd2322d, 0.005 );

		} );
		m.words( 'YOU ARE HERE', [ 0, 1.86, z ], [ s, 0, 0 ], 0.1, slate, { wide: 0.5, squeeze: 0.8 } );

	}

} );

// Bicycles to hire: a row of five docks, a red bicycle in most of them. (Along x; the front wheels toward the road.)
const hirebikes = ( many, far = false ) => made( m => {

	for ( let i = 0; i < 5; i ++ ) {

		const x = ( i - 2 ) * 0.78;
		m.box( x, 0.42, 0.72, 0.16, 0.84, 0.2, 0x3b4147, far ? 'xXYz' : 'xXYzZ' );
		if ( ! far ) m.box( x, 0.76, 0.615, 0.1, 0.08, 0.012, 0x39b36a, 'z' );
		if ( many === 3 && ( i === 1 || i === 4 ) ) continue;
		const one = new Making();
		if ( far ) { one.box( 0, 0.5, 0, 0.8, 0.42, 0.05, 0xb81f26, 'yYzZ' ); for ( const s of [ - 0.52, 0.52 ] ) one.box( s, 0.33, 0, 0.5, 0.6, 0.03, 0x1b1c1e, 'zZ' ); }
		else { bike( one, 0, 0xc4242b, 0 ); one.box( 0.62, 0.86, 0, 0.26, 0.2, 0.3, 0x2b2e31, 'xXyzZ' ); one.box( - 0.55, 0.72, 0, 0.42, 0.03, 0.12, 0xc4242b, 'xXyYzZ' ); }
		m.place( one, x, 0, 0, - Math.PI / 2 );

	}

} );

// A bench: oak slats on black iron ends, its back to the road (+z).
const parkbench = ( far = false ) => made( m => {

	for ( const z of far ? [ 0 ] : [ - 0.17, 0, 0.17 ] ) m.box( 0, 0.45, z - 0.04, 1.9, 0.045, far ? 0.46 : 0.13, OAK, 'xXyYzZ' );
	for ( const y of far ? [ 0.74 ] : [ 0.62, 0.76, 0.9 ] ) m.box( 0, y, 0.22 + ( y - 0.62 ) * 0.2, 1.9, far ? 0.32 : 0.1, 0.035, OAK, 'xXyYzZ' );
	for ( const x of far ? [ - 0.92, 0.92 ] : [ - 0.92, 0, 0.92 ] ) { m.box( x, 0.23, 0, 0.06, 0.46, 0.5, BLACK, 'xXzZ' ); m.box( x, 0.72, 0.27, 0.06, 0.56, 0.05, BLACK, 'xXYzZ' ); if ( x && ! far ) m.box( x, 0.66, - 0.03, 0.06, 0.04, 0.5, BLACK, 'xXyYzZ' ); }

} );

// The houses' bins out for the lorry: black and blue, on wheels, and a sack or two beside them.
const binsout = ( far = false ) => made( m => {

	for ( const [ x, hex, lid, h ] of [ [ - 0.36, 0x26282b, 0x26282b, 1 ], [ 0.36, 0x2b5a8c, 0x2b5a8c, 1.03 ] ] ) {

		const p = ( sx, y, sz ) => { const k = 0.21 + 0.055 * y; return [ x + sx * k * 1.12, y * h, sz * k * 1.25 ]; };
		m.quad( p( - 1, 0.08, 1 ), p( 1, 0.08, 1 ), p( 1, 0.98, 1 ), p( - 1, 0.98, 1 ), hex ); m.quad( p( 1, 0.08, - 1 ), p( - 1, 0.08, - 1 ), p( - 1, 0.98, - 1 ), p( 1, 0.98, - 1 ), hex );
		m.quad( p( 1, 0.08, 1 ), p( 1, 0.08, - 1 ), p( 1, 0.98, - 1 ), p( 1, 0.98, 1 ), hex ); m.quad( p( - 1, 0.08, - 1 ), p( - 1, 0.08, 1 ), p( - 1, 0.98, 1 ), p( - 1, 0.98, - 1 ), hex );
		m.box( x, 1.01 * h, 0.01, 0.63, 0.07, 0.72, lid, 'xXYzZ' );
		if ( ! far ) for ( const s of [ - 1, 1 ] ) m.pipe( [ x + s * 0.2, 0.1, - 0.26 ], [ x + s * 0.26, 0.1, - 0.26 ], 0.1, 0x17181a, 8 );

	}

	if ( ! far ) for ( const [ x, z, r, i ] of [ [ 0.98, 0.05, 0.27, 1 ], [ 1.3, - 0.12, 0.22, 2 ] ] ) m.lump( [ x, r * 0.95, z ], [ r, r * 1.05, r ], 0x1a1b1d, { sides: 7, rows: 5, rough: 0.22, seed: i } );

} );

/** A street's name on the wall at its corner: black on white, the part of London in red under it. (Its back at z = 0.) */
export function plate( name, part = '' ) {

	return made( m => {

		const words = name.normalize( 'NFD' ).replace( /[\u0300-\u036f]/g, '' ).replace( /’/g, '\'' ).toUpperCase().slice( 0, 30 ), tall = 0.2, squeeze = Math.min( 0.9, 1.7 / ( words.length * tall * 0.52 ) );
		const across = m.words( words, [ 0, 0.05, 0.035 ], [ 1, 0, 0 ], tall, WHITE, { wide: 0.9, ink: 0.6, squeeze: Math.max( 0.5, squeeze ) } );
		m.words( part || ' ', [ 0, - 0.105, 0.035 ], [ 1, 0, 0 ], 0.11, 0xc3262b, { wide: across } );
		m.box( 0, - 0.005, 0.016, across + 0.03, 0.33, 0.032, 0x2b2c2e, 'xXyYZ' );

	} );

}

const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
for ( const [ name, make ] of Object.entries( { redbox, postbox, tubestairs, belisha, cannons, litter, busflag, fingerpost, mapslab, parkbench, binsout } ) ) both( name, make );
both( 'tubestone', far => tubestairs( far, true ) );
both( 'redboxes', far => redbox( far, 0.62, redbox( far, - 0.62 ) ) );
for ( const k of [ 3, 5 ] ) both( `hirebikes${ k }`, far => hirebikes( k, far ) );
WORDED.tube = ( stone, name ) => tubeSign( name, { stone: stone === '1' } );
WORDED.plate = plate;
