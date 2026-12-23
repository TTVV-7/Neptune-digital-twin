import { Making } from './new-york-paint.js';
import { KIT, WELL, WORDED } from './new-york-kit.js';

// What stands on the sidewalks of Paris, made here in code and painted with new-york-paint.js's one material,
// so that it goes in the same one draw as New York's things do (new-york-kerb.js): the Metro's entrances, the green iron ones of
// 1900 with their two stalks and amber lamps, and the plain stone ones with a red sign on a post; the
// green drinking fountains; poster columns; newspaper kiosks; double benches; bins; the thin
// iron posts along every narrow street, and the building's bins put out by them.
// Each stands on y = 0, its middle over the origin, its front to +z. Names no brand; the words are only what such things say.

const IRON = 0x2f5b44, DEEP = 0x1f4433, BRONZE = 0x3b7355, AMBER = 0xff9a3c, CREAM = 0xf0dfa6, POST = 0x2a2622, STONE = 0xc9c1ae, SLAT = 0x3d5a45, RED = 0xb8242a;

const made = fn => { const m = new Making(); fn( m ); return m; };

// A run of the old entrances' iron, from [ x, z ] to [ x, z ]: panels between stems, each with a shield in it and a bow over it.
function ironwork( m, a, b, far ) {

	const dx = b[ 0 ] - a[ 0 ], dz = b[ 1 ] - a[ 1 ], long = Math.hypot( dx, dz ), ux = dx / long, uz = dz / long;
	const on = ( t, y ) => [ a[ 0 ] + ux * t, y, a[ 1 ] + uz * t ], panels = Math.max( 1, Math.round( long / 0.95 ) ), wide = long / panels;
	m.pipe( on( 0, 0.2 ), on( long, 0.2 ), 0.03, IRON, 3 );
	if ( far ) { m.pipe( on( 0, 1.02 ), on( long, 1.02 ), 0.04, IRON, 3 ); }
	for ( let i = 0; i < panels; i ++ ) {

		const t = i * wide, mid = t + wide / 2;
		// (The shield, seen from both sides.)
		const p = [ [ - 0.15, 0.86 ], [ - 0.17, 0.52 ], [ 0, 0.3 ], [ 0.17, 0.52 ], [ 0.15, 0.86 ], [ 0, 0.95 ] ].map( ( [ s, y ] ) => on( mid + s, y ) );
		m.quad( p[ 5 ], p[ 0 ], p[ 1 ], p[ 2 ], BRONZE ); m.quad( p[ 5 ], p[ 2 ], p[ 3 ], p[ 4 ], BRONZE );
		m.quad( p[ 2 ], p[ 1 ], p[ 0 ], p[ 5 ], BRONZE ); m.quad( p[ 4 ], p[ 3 ], p[ 2 ], p[ 5 ], BRONZE );
		if ( far ) continue;
		// The stem, and the bow from it to the next, higher in the middle; a thin whip either side of the shield.
		m.pipe( on( t, 0.05 ), on( t, 1.12 ), 0.038, IRON, 4, 0.026 );
		const bow = [ 0, 0.3, 0.7, 1 ].map( k => on( t + wide * k, 1 + 0.14 * Math.sin( Math.PI * k ) ) );
		for ( let k = 0; k < 3; k ++ ) m.pipe( bow[ k ], bow[ k + 1 ], 0.03, IRON, 3 );
		for ( const s of [ - 1, 1 ] ) { m.pipe( on( mid + s * wide * 0.42, 0.2 ), on( mid + s * 0.27, 0.62 ), 0.012, IRON, 3 ); m.pipe( on( mid + s * 0.27, 0.62 ), on( mid + s * wide * 0.36, 1.03 ), 0.012, IRON, 3 ); }

	}

	if ( ! far ) m.pipe( on( long, 0.05 ), on( long, 1.12 ), 0.038, IRON, 5, 0.026 );

}

// One of the two stalks either side of the way in: it leans out, bends over, and a long amber lamp looks out from the end.
function stalk( m, x, z, side, far ) {

	const spine = [ [ 0, 0, 0 ], [ - 0.02, 1.2, 0.03 ], [ - 0.03, 2.3, 0.05 ], [ - 0.07, 3.0, 0.02 ], [ - 0.2, 3.42, - 0.05 ], [ - 0.42, 3.55, - 0.12 ], [ - 0.6, 3.44, - 0.17 ] ].map( ( [ a, y, c ] ) => [ x + a, y, z + c * side ] );
	const thick = [ 0.1, 0.062, 0.05, 0.05, 0.055, 0.075, 0.1 ];
	for ( let i = far ? 1 : 0; i + 1 < spine.length; i ++ ) { if ( far && i % 2 === 0 && i > 1 && i < 5 ) continue; m.pipe( far && i === 1 ? spine[ 0 ] : spine[ i ], spine[ far && i > 1 && i < 5 ? i + 2 > 6 ? 6 : i + 2 : i + 1 ], thick[ i ], IRON, far ? 3 : 6, thick[ i + 1 ] ); }
	// (Buds up the stem.)
	if ( ! far ) for ( const [ y, r ] of [ [ 0.55, 0.115 ], [ 2.38, 0.085 ] ] ) m.lump( [ x - 0.02, y, z + 0.03 * side ], [ r, r * 1.6, r ], IRON, { sides: 6, rows: 4 } );
	m.lit( 0.95, () => m.lump( [ x - 0.68, 3.36, z - 0.2 * side ], [ 0.13, 0.17, 0.12 ], AMBER, { sides: far ? 5 : 8, rows: far ? 3 : 5 } ) );

}

function guimard( far = false ) {

	return made( m => {

		const { long, wide } = WELL, z = wide / 2 + 0.14, x0 = - long / 2, x1 = long / 2 + 0.14;
		for ( const side of [ z, - z ] ) m.box( 0, 0.09, side, long + 0.44, 0.2, 0.26, STONE, 'xXYzZ' );
		m.box( x1, 0.09, 0, 0.26, 0.2, wide + 0.04, STONE, 'xXY' );
		ironwork( m, [ x0, z ], [ x1, z ], far );
		ironwork( m, [ x0, - z ], [ x1, - z ], far );
		ironwork( m, [ x1, - z ], [ x1, z ], far );
		stalk( m, x0, z, 1, far );
		stalk( m, x0, - z, - 1, far );
		// The sign between the stalks, over the way in: green letters on cream.
		m.words( 'METROPOLITAIN', [ x0 - 0.03, 2.62, 0 ], [ 0, 0, 1 ], 0.36, CREAM, { wide: 1.9, ink: 0.6, squeeze: 0.72, both: 0.03 } );
		if ( far ) return;
		for ( const y of [ 2.43, 2.81 ] ) m.pipe( [ x0 - 0.03, y, - z ], [ x0 - 0.03, y, z ], 0.03, IRON, 5 );
		for ( const s of [ 1, - 1 ] ) m.pipe( [ x0 - 0.03, 2.81, s * z ], [ x0 - 0.03, 3.02, 0 ], 0.018, IRON, 4 );

	} );

}

// The plain sort: a low stone wall round it, a lamp on a post by the way in with the word in white on red.
function dervaux( far = false ) {

	return made( m => {

		const { long, wide } = WELL, z = wide / 2 + 0.14, x0 = - long / 2, x1 = long / 2 + 0.14;
		for ( const side of [ z, - z ] ) {

			m.box( 0, 0.46, side, long + 0.44, 0.94, 0.2, STONE, 'xXYzZ' );
			m.box( 0, 0.96, side, long + 0.5, 0.08, 0.28, 0xd8d1c0, 'xXyYzZ' );
			if ( ! far ) for ( let i = 0; i <= 3; i ++ ) m.box( x0 + ( x1 - x0 ) * i / 3, 0.5, side, 0.3, 1.02, 0.3, 0xd2cab7, 'xXYzZ' );

		}

		m.box( x1, 0.46, 0, 0.2, 0.94, wide + 0.1, STONE, 'xXY' );
		m.box( x1, 0.96, 0, 0.28, 0.08, wide + 0.1, 0xd8d1c0, 'xXyY' );
		m.turned( x0 - 0.02, z, far ? [ [ 0, 0.09 ], [ 4.1, 0.045 ] ] : [ [ 0, 0.17 ], [ 0.3, 0.16 ], [ 0.4, 0.1 ], [ 1.4, 0.075 ], [ 1.46, 0.1 ], [ 1.52, 0.06 ], [ 3.95, 0.045 ], [ 4.05, 0.11 ] ], DEEP, far ? 4 : 9 );
		m.lit( 0.7, () => { m.lump( [ x0 - 0.02, 4.27, z ], [ 0.23, 0.23, 0.23 ], 0xfdf6e0, { sides: far ? 6 : 10, rows: far ? 4 : 6 } ); m.words( 'METRO', [ x0 - 0.02, 3.42, z ], [ 0, 0, 1 ], 0.4, RED, { wide: 1.25, both: 0.05 } ); } );
		if ( ! far ) for ( const y of [ 3.2, 3.64 ] ) m.pipe( [ x0 - 0.02, y, z - 0.64 ], [ x0 - 0.02, y, z + 0.64 ], 0.025, DEEP, 4 );

	} );

}

/** A station's name, white on blue, on the inside of its railings and across the far end. */
export function parisSign( name, { stone = false } = {} ) {

	return made( m => {

		const { long, wide } = WELL, z = wide / 2 + 0.14, tall = 0.3, y = stone ? 0.62 : 0.66, gap = stone ? 0.115 : 0.06;
		const words = name.normalize( 'NFD' ).replace( /[\u0300-\u036f]/g, '' ).replace( /[–—]/g, '-' ).replace( /’/g, '\'' ).toUpperCase().slice( 0, 30 );
		const board = ( at, right, room ) => m.words( words, at, right, tall, 0x1f3f7a, { squeeze: Math.min( 1, Math.max( 0.5, room / ( words.length * tall * 0.52 ) ) ), both: gap } );
		board( [ 0.2, y, z ], [ 1, 0, 0 ], long - 0.6 );
		board( [ 0.2, y, - z ], [ 1, 0, 0 ], long - 0.6 );
		board( [ long / 2 + 0.14, y, 0 ], [ 0, 0, - 1 ], wide - 0.2 );

	} );

}

// The drinking fountain: four figures holding up a little dome, the water a thread between them.
function wallace( far = false ) {

	return made( m => {

		const G = 0x1d4a38;
		m.turned( 0, 0, far ? [ [ 0, 0.44 ], [ 0.2, 0.36 ], [ 0.95, 0.3 ], [ 1.05, 0.38 ] ] : [ [ 0, 0.5 ], [ 0.12, 0.5 ], [ 0.18, 0.38 ], [ 0.32, 0.33 ], [ 0.86, 0.29 ], [ 0.94, 0.38 ], [ 1.04, 0.41 ], [ 1.1, 0.38 ] ], G, 8, { flat: true } );
		for ( let i = 0; i < 4; i ++ ) {

			const k = i * Math.PI / 2 + Math.PI / 4, x = Math.sin( k ) * 0.25, z = Math.cos( k ) * 0.25;
			if ( far ) { m.pipe( [ x, 1.05, z ], [ x, 2.02, z ], 0.075, G, 3 ); continue; }
			// (A gown, a waist, shoulders, a head, the arms up to the dome.)
			m.turned( x, z, [ [ 1.08, 0.095 ], [ 1.4, 0.075 ], [ 1.52, 0.055 ], [ 1.68, 0.08 ], [ 1.76, 0.03 ] ], G, 7 );
			m.lump( [ x, 1.83, z ], [ 0.05, 0.065, 0.05 ], G, { sides: 6, rows: 4 } );
			for ( const s of [ - 1, 1 ] ) m.pipe( [ x + Math.cos( k ) * 0.07 * s, 1.68, z - Math.sin( k ) * 0.07 * s ], [ x + Math.cos( k ) * 0.09 * s, 2.0, z - Math.sin( k ) * 0.09 * s ], 0.02, G, 4 );

		}

		m.turned( 0, 0, far ? [ [ 1.98, 0.38 ], [ 2.12, 0.38 ], [ 2.4, 0.16 ], [ 2.75, 0.02 ] ] : [ [ 1.96, 0.3 ], [ 2.0, 0.4 ], [ 2.1, 0.42 ], [ 2.14, 0.35 ], [ 2.26, 0.29 ], [ 2.38, 0.18 ], [ 2.44, 0.07 ], [ 2.52, 0.09 ], [ 2.6, 0.03 ], [ 2.78, 0.01 ] ], G, far ? 6 : 12 );
		if ( ! far ) m.pipe( [ 0, 1.1, 0 ], [ 0, 1.98, 0 ], 0.011, 0xdcecf2, 4 );

	} );

}

// A poster column: a tall drum of posters on a green foot, a skirted roof with a small dome.
function morris( far = false, first = 0 ) {

	return made( m => {

		const sides = far ? 8 : 16, r = 0.68;
		m.turned( 0, 0, far ? [ [ 0, 0.78 ], [ 0.6, 0.7 ] ] : [ [ 0, 0.8 ], [ 0.12, 0.8 ], [ 0.2, 0.72 ], [ 0.52, 0.7 ], [ 0.6, 0.75 ] ], DEEP, sides );
		// The drum: four posters round it, each over a quarter.
		m.lit( 0.32, () => {

			const each = sides / 4;
			for ( let i = 0; i < sides; i ++ ) {

				const rim = k => { const a = k / sides * Math.PI * 2; return [ Math.sin( a ), Math.cos( a ) ]; }, [ s0, c0 ] = rim( i ), [ s1, c1 ] = rim( i + 1 ), k = i % each;
				const [ px, py, w, h ] = [ ( ( Math.floor( i / each ) * 3 + first ) % 8 ) * 128, 736, 128, 224 ], u = f => ( px + 2 + ( w - 4 ) * f ) / 1024;
				m.quad( [ s0 * r, 0.6, c0 * r ], [ s1 * r, 0.6, c1 * r ], [ s1 * r, 2.95, c1 * r ], [ s0 * r, 2.95, c0 * r ], 0xffffff, { uv: [ u( k / each ), 1 - ( py + h - 2 ) / 1024, u( ( k + 1 ) / each ), 1 - ( py + 2 ) / 1024 ], ink: 0 }, [ [ s0, 0, c0 ], [ s1, 0, c1 ], [ s1, 0, c1 ], [ s0, 0, c0 ] ] );

			}

		} );
		m.turned( 0, 0, far ? [ [ 2.95, 0.86 ], [ 3.15, 0.86 ], [ 3.75, 0.3 ], [ 4.2, 0.02 ] ] : [ [ 2.93, 0.7 ], [ 2.95, 0.9 ], [ 3.0, 0.92 ], [ 3.14, 0.84 ], [ 3.2, 0.72 ], [ 3.46, 0.66 ], [ 3.7, 0.46 ], [ 3.84, 0.2 ], [ 3.88, 0.09 ], [ 4.0, 0.11 ], [ 4.1, 0.03 ], [ 4.36, 0.008 ] ], DEEP, sides );
		if ( far ) return;
		// (Its little brackets, and the pale line under the roof.)
		for ( let i = 0; i < 8; i ++ ) { const a = i / 8 * Math.PI * 2; m.pipe( [ Math.sin( a ) * 0.71, 2.74, Math.cos( a ) * 0.71 ], [ Math.sin( a ) * 0.88, 2.95, Math.cos( a ) * 0.88 ], 0.02, IRON, 3 ); }

	} );

}

// A newspaper kiosk: a green cabin open to the sidewalk (+z), magazines on its shutters, a scalloped edge and a small dome.
export function presse( far = false, said = 'JOURNAUX', long = 1.5 ) {

	return made( m => {

		const w = 2.9, d = 1.7, h = 2.35;
		m.box( 0, 0.09, 0, w + 0.1, 0.18, d + 0.1, 0x55575a, 'xXYzZ' );
		m.box( 0, h / 2 + 0.1, - d / 2 + 0.05, w, h, 0.1, DEEP, 'xXzZ' );
		for ( const s of [ - 1, 1 ] ) m.box( s * ( w / 2 - 0.05 ), h / 2 + 0.1, - 0.05, 0.1, h, d - 0.1, DEEP, 'xXzZ' );
		// (A poster on each end, two on its back, lit.)
		m.lit( 0.3, () => {

			for ( const [ s, picture ] of [ [ - 1, 'affiche6' ], [ 1, 'affiche1' ] ] ) { const x = s * ( w / 2 + 0.012 ), z = 0.56 * s; m.quad( [ x, 0.42, z - 0.05 ], [ x, 0.42, - z - 0.05 ], [ x, 2.3, - z - 0.05 ], [ x, 2.3, z - 0.05 ], 0xffffff, picture ); }
			for ( const [ x, picture ] of [ [ 0.7, 'affiche3' ], [ - 0.7, 'affiche0' ] ] ) m.quad( [ x + 0.55, 0.42, - d / 2 - 0.012 ], [ x - 0.55, 0.42, - d / 2 - 0.012 ], [ x - 0.55, 2.3, - d / 2 - 0.012 ], [ x + 0.55, 2.3, - d / 2 - 0.012 ], 0xffffff, picture );

		} );
		// Inside: rows of covers at the back, a counter with the day's papers.
		m.lit( 0.35, () => m.quad( [ - w / 2 + 0.1, 0.95, - d / 2 + 0.12 ], [ w / 2 - 0.1, 0.95, - d / 2 + 0.12 ], [ w / 2 - 0.1, 2.3, - d / 2 + 0.12 ], [ - w / 2 + 0.1, 2.3, - d / 2 + 0.12 ], 0xffffff, 'magazines' ) );
		m.box( 0, 0.55, d / 2 - 0.4, w - 0.2, 0.9, 0.62, IRON, 'xXY' );
		m.quad( [ - w / 2 + 0.1, 0.1, d / 2 - 0.09 ], [ w / 2 - 0.1, 0.1, d / 2 - 0.09 ], [ w / 2 - 0.1, 1, d / 2 - 0.09 ], [ - w / 2 + 0.1, 1, d / 2 - 0.09 ], 0xd8d8d8, 'magazines' );
		// The roof over it, its lit band, the scallops hanging from its edge.
		m.box( 0, h + 0.2, 0.18, w + 0.5, 0.22, d + 0.75, DEEP, 'xXyYzZ' );
		if ( ! far ) for ( const [ from, to, n ] of [ [ [ - w / 2 - 0.25, d / 2 + 0.55 ], [ w / 2 + 0.25, d / 2 + 0.55 ], 14 ], [ [ - w / 2 - 0.25, - d / 2 - 0.19 ], [ - w / 2 - 0.25, d / 2 + 0.55 ], 9 ], [ [ w / 2 + 0.25, d / 2 + 0.55 ], [ w / 2 + 0.25, - d / 2 - 0.19 ], 9 ] ] ) for ( let i = 0; i < n; i ++ ) {

			const p = ( t, y ) => [ from[ 0 ] + ( to[ 0 ] - from[ 0 ] ) * t, y, from[ 1 ] + ( to[ 1 ] - from[ 1 ] ) * t ], a = p( i / n, h + 0.1 ), b = p( ( i + 1 ) / n, h + 0.1 ), c = p( ( i + 0.5 ) / n, h - 0.08 );
			m.quad( c, c, b, a, BRONZE ); m.quad( c, c, a, b, BRONZE );

		}

		m.words( said, [ 0, h + 0.2, d / 2 + 0.565 ], [ 1, 0, 0 ], 0.2, CREAM, { wide: long, ink: 0.6 } );
		// (Eight-sided, with a dome like a little tent and a knob on it.)
		m.turned( 0, 0, far ? [ [ h + 0.3, 1.0 ], [ h + 1, 0.05 ] ] : [ [ h + 0.3, 1.12 ], [ h + 0.42, 1.0 ], [ h + 0.7, 0.74 ], [ h + 0.94, 0.34 ], [ h + 1.02, 0.1 ], [ h + 1.12, 0.12 ], [ h + 1.24, 0.03 ], [ h + 1.42, 0.01 ] ], DEEP, 8, { flat: true } );

	} );

}

// The boulevards' bench: two seats back to back, green slats on iron legs.
const davioud = () => made( m => {

	for ( const s of [ - 1, 1 ] ) {

		for ( const z of [ 0.14, 0.27, 0.4 ] ) m.box( 0, 0.45, s * z, 2.3, 0.04, 0.1, SLAT, 'xXyYzZ' );
		m.quad( ...( s > 0 ? [ [ - 1.15, 0.72, 0.05 ], [ 1.15, 0.72, 0.05 ], [ 1.15, 0.9, 0.02 ], [ - 1.15, 0.9, 0.02 ] ] : [ [ 1.15, 0.72, - 0.05 ], [ - 1.15, 0.72, - 0.05 ], [ - 1.15, 0.9, - 0.02 ], [ 1.15, 0.9, - 0.02 ] ] ), SLAT );

	}

	m.quad( [ - 1.15, 0.9, 0.02 ], [ 1.15, 0.9, 0.02 ], [ 1.15, 0.9, - 0.02 ], [ - 1.15, 0.9, - 0.02 ], SLAT );
	for ( const x of [ - 0.92, 0, 0.92 ] ) { m.box( x, 0.24, 0, 0.06, 0.48, 0.12, POST, 'xXzZ' ); m.box( x, 0.41, 0, 0.05, 0.05, 0.86, POST, 'xXyzZ' ); m.box( x, 0.66, 0, 0.05, 0.4, 0.06, POST, 'xXYzZ' ); m.box( x, 0.03, 0, 0.07, 0.06, 0.6, POST, 'xXYzZ' ); }

} );

// The city's bin: a see-through green bag on a hoop, bars round it.
const poubelle = ( far = false ) => made( m => {

	m.lump( [ 0, 0.62, 0 ], [ 0.2, 0.34, 0.2 ], y => y > 0.1 ? 0x7fae62 : 0x5c8a48, { sides: far ? 5 : 9, rows: far ? 3 : 5, rough: 0.18 } );
	m.turned( 0, 0, [ [ 0.96, 0.25 ], [ 1.02, 0.26 ], [ 1.05, 0.2 ] ], 0x6d7471, far ? 6 : 12, { cap: false } );
	if ( far ) return;
	for ( let i = 0; i < 8; i ++ ) { const a = i / 8 * Math.PI * 2, x = Math.sin( a ) * 0.245, z = Math.cos( a ) * 0.245; m.pipe( [ x, 0.12, z ], [ x, 0.98, z ], 0.011, 0x6d7471, 3 ); }
	m.turned( 0, 0, [ [ 0, 0.16 ], [ 0.06, 0.16 ], [ 0.1, 0.25 ], [ 0.14, 0.25 ] ], 0x6d7471, 10 );

} );

// The thin iron posts that keep cars off the narrow sidewalks: four of them, SPACED apart along x (paris-plan.js's RUN is all four).
const SPACED = 1.55, potelet = ( m, x, far ) => {

	if ( far ) { m.pipe( [ x, 0, 0 ], [ x, 1.1, 0 ], 0.045, POST, 3 ); return; }
	m.turned( x, 0, [ [ 0, 0.055 ], [ 0.14, 0.05 ], [ 0.17, 0.036 ], [ 0.94, 0.034 ], [ 0.96, 0.046 ], [ 1.0, 0.046 ], [ 1.02, 0.026 ] ], POST, 7, { cap: false } );
	m.lump( [ x, 1.07, 0 ], [ 0.052, 0.055, 0.052 ], POST, { sides: 7, rows: 4 } );

};
const potelets = ( far = false ) => made( m => { for ( const k of [ - 1.5, - 0.5, 0.5, 1.5 ] ) potelet( m, k * SPACED, far ); } );

// The buildings' bins out for the truck: green, on wheels, each lid the colour of what goes in.
const bacs = ( far = false ) => made( m => {

	for ( const [ x, lid, h ] of far ? [ [ - 0.36, 0x2f7a45, 1 ], [ 0.36, 0xe0b52a, 1 ] ] : [ [ - 0.68, 0x2f7a45, 1 ], [ 0, 0xe0b52a, 0.96 ], [ 0.68, 0x2f7a45, 1.03 ] ] ) {

		const p = ( sx, y, sz ) => { const k = 0.21 + 0.055 * y; return [ x + sx * k * 1.12, y * h, sz * k * 1.25 ]; }, G = 0x2f6b40;
		m.quad( p( - 1, 0.08, 1 ), p( 1, 0.08, 1 ), p( 1, 0.98, 1 ), p( - 1, 0.98, 1 ), G );
		m.quad( p( 1, 0.08, - 1 ), p( - 1, 0.08, - 1 ), p( - 1, 0.98, - 1 ), p( 1, 0.98, - 1 ), G );
		m.quad( p( 1, 0.08, 1 ), p( 1, 0.08, - 1 ), p( 1, 0.98, - 1 ), p( 1, 0.98, 1 ), G );
		m.quad( p( - 1, 0.08, - 1 ), p( - 1, 0.08, 1 ), p( - 1, 0.98, 1 ), p( - 1, 0.98, - 1 ), G );
		m.box( x, 1.01 * h, 0.01, 0.63, 0.07, 0.72, lid, 'xXYzZ' );
		if ( far ) continue;
		m.box( x, 0.93 * h, - 0.38, 0.5, 0.05, 0.06, G, 'xXyYz' );
		for ( const s of [ - 1, 1 ] ) m.pipe( [ x + s * 0.2, 0.1, - 0.26 ], [ x + s * 0.26, 0.1, - 0.26 ], 0.1, 0x17181a, 8 );

	}

} );

/* The traffic lights: a slim dark post at the kerb where the traffic stops, a small head high on it, a smaller one again at the height of
   a driver's eyes (whoever's first at the line can't see the other), and the crossing's man on its side. As props.js has its own: +x over the road, facing -z. */

const FEU = 0x2b2f2f, HOOD = 0x16191a, UPPER = [ 2.94, 0.26 ], LOWER = [ 1.42, 0.135 ];
const heights = ( [ y, step ] ) => ( { red: y + step, amber: y, green: y - step } );
/** Where its lamps are, for signals.js. */
export const POST_LAMPS = [ [ 0.02, - 0.292, heights( UPPER ), 0.82 ], [ 0.02, - 0.168, heights( LOWER ), 0.4 ] ];

function feu() {

	return made( m => {

		m.turned( 0, 0, [ [ - 0.3, 0.085 ], [ 0.5, 0.085 ], [ 0.56, 0.056 ], [ 3.42, 0.052 ], [ 3.48, 0.02 ] ], FEU, 7 );
		const lens = ( x, y, z, r, hex ) => {

			const at = k => [ x - Math.sin( k ) * r, y + Math.cos( k ) * r ];
			for ( let j = 0; j < 8; j ++ ) {

				const [ a, b ] = [ at( j / 8 * 6.2832 ), at( ( j + 1 ) / 8 * 6.2832 ) ];
				m.quad( [ x, y, z ], [ x, y, z ], [ a[ 0 ], a[ 1 ], z ], [ b[ 0 ], b[ 1 ], z ], hex );
				// (The visor over it, seen from in front, above and below.)
				if ( r > 0.08 && ( j < 2 || j > 5 ) ) {

					m.quad( [ b[ 0 ], b[ 1 ], z ], [ a[ 0 ], a[ 1 ], z ], [ a[ 0 ], a[ 1 ], z - 0.16 ], [ b[ 0 ], b[ 1 ], z - 0.16 ], HOOD );
					m.quad( [ a[ 0 ], a[ 1 ], z ], [ b[ 0 ], b[ 1 ], z ], [ b[ 0 ], b[ 1 ], z - 0.16 ], [ a[ 0 ], a[ 1 ], z - 0.16 ], HOOD );

				}

			}

		};

		for ( const [ [ y, step ], w, d, z, r ] of [ [ UPPER, 0.28, 0.17, - 0.19, 0.105 ], [ LOWER, 0.15, 0.1, - 0.105, 0.05 ] ] ) {

			m.box( 0.02, y, z, w, step * 3.06, d, HOOD, 'xXyYzZ' );
			for ( const [ i, hex ] of [ 0x4a0f0a, 0x4a3006, 0x07381c ].entries() ) lens( 0.02, y + step * ( 1 - i ), z - d / 2 - 0.004, r, hex );

		}

		for ( const y of [ 2.62, 3.26 ] ) m.box( 0.01, y, - 0.08, 0.05, 0.04, 0.1, FEU, 'xXyY' );
		// The crossing's two lamps, looking across the street, and the button for it.
		m.box( 0.17, 2.35, 0.02, 0.18, 0.5, 0.24, HOOD, 'xXyYzZ' );
		for ( const [ y, hex ] of [ [ 2.46, 0x55150f ], [ 2.24, 0x0c4a24 ] ] ) m.quad( [ 0.264, y - 0.08, 0.1 ], [ 0.264, y - 0.08, - 0.06 ], [ 0.264, y + 0.08, - 0.06 ], [ 0.264, y + 0.08, 0.1 ], hex );
		m.box( 0, 1.05, 0.08, 0.1, 0.17, 0.07, 0xc9a63a, 'xXyYZ' );

	} );

}

KIT.feu = feu;

/** A street's name on the wall at its corner: white on blue enamel with a green edge, the arrondissement's number over it. (Its back at z = 0.) */
export function plaque( name, part = '' ) {

	return made( m => {

		const words = name.normalize( 'NFD' ).replace( /[\u0300-\u036f]/g, '' ).replace( /’/g, '\'' ).toUpperCase().slice( 0, 34 ), tall = 0.22, squeeze = Math.min( 0.9, 1.8 / ( words.length * tall * 0.52 ) );
		const across = m.words( words, [ 0, - 0.045, 0.045 ], [ 1, 0, 0 ], tall, 0x1d3a78, { wide: 0.95, squeeze: Math.max( 0.46, squeeze ) } );
		m.words( part || ' ', [ 0, 0.115, 0.045 ], [ 1, 0, 0 ], 0.1, 0x1d3a78, { wide: across } );
		m.box( 0, 0.005, 0.02, across + 0.05, 0.37, 0.045, 0x2f6b4a, 'xXyYZ' );

	} );

}

const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
for ( const [ name, make ] of Object.entries( { guimard, dervaux, wallace, presse, poubelle, potelets, bacs } ) ) both( name, make );
for ( const k of [ 0, 1, 2 ] ) both( `morris${ k }`, far => morris( far, k ) );
KIT.davioud = davioud;
WORDED.plaque = plaque;
WORDED.metro = ( stone, name ) => parisSign( name, { stone: stone === '1' } );
