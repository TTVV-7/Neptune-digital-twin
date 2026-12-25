import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands in Dyker Heights' front yards at Christmas (yuletide-plan.js says where), all lit from inside or by the bulbs
// on it: snowmen, wooden soldiers, deer of light, Santa and his sleigh, candy canes, presents, trees and bushes of bulbs.
// Made here in code, painted with new-york-paint.js's one material, standing on y = 0 and looking to +z. Nobody's characters.

const RED = 0xc8202a, WHITE = 0xf6f4ee, BLACK = 0x1c1c20, GOLD = 0xe8b83c, SKIN = 0xeab890, GREEN = 0x1f7a3c, CARROT = 0xe8792a, TAU = Math.PI * 2;
const made = fn => { const m = new Making(); fn( m ); return m; };
const both = ( name, make ) => { KIT[ name ] = () => made( m => make( m, false ) ); KIT[ `${ name }-far` ] = () => made( m => make( m, true ) ); };

both( 'yulesnowman', ( m, far ) => {

	const shape = { sides: far ? 6 : 10, rows: far ? 4 : 7 };
	m.lit( 0.62, () => { for ( const [ y, r ] of [ [ 0.52, 0.62 ], [ 1.3, 0.46 ], [ 1.92, 0.33 ] ] ) m.lump( [ 0, y, 0 ], [ r, r * 0.92, r ], WHITE, shape ); } );
	m.lit( 0.25, () => {

		m.turned( 0, 0, [ [ 2.14, 0.42 ], [ 2.18, 0.42 ] ], BLACK, far ? 6 : 10 );
		m.turned( 0, 0, [ [ 2.18, 0.26 ], [ 2.58, 0.27 ] ], BLACK, far ? 6 : 10 );

	} );
	m.lit( 0.6, () => {

		m.turned( 0, 0, [ [ 1.58, 0.37 ], [ 1.72, 0.36 ] ], RED, far ? 6 : 10, { cap: false } );
		m.turned( 0, 0, [ [ 2.18, 0.275 ], [ 2.25, 0.278 ] ], RED, far ? 6 : 10, { cap: false } );
		m.pipe( [ 0, 1.92, 0.28 ], [ 0, 1.9, 0.62 ], 0.05, CARROT, 4, 0.01 );
		if ( far ) return;
		m.box( 0.2, 1.36, 0.42, 0.13, 0.5, 0.05, RED, 'xXYzZ' );
		for ( const s of [ - 0.12, 0.12 ] ) m.box( s, 2.02, 0.3, 0.06, 0.06, 0.05, BLACK, 'xXYyzZ' );
		for ( const y of [ 1.12, 1.32 ] ) m.box( - 0.02, y, 0.45, 0.07, 0.07, 0.05, BLACK, 'xXYyzZ' );
		for ( const s of [ - 1, 1 ] ) { m.pipe( [ s * 0.4, 1.38, 0 ], [ s * 0.92, 1.72, 0.1 ], 0.03, 0x5a3f28, 4 ); m.pipe( [ s * 0.78, 1.63, 0.07 ], [ s * 0.96, 1.6, 0.1 ], 0.02, 0x5a3f28, 3 ); }

	} );

} );

both( 'yulesoldier', ( m, far ) => {

	const n = far ? 5 : 8;
	m.turned( 0, 0, [ [ 0, 0.42 ], [ 0.22, 0.42 ] ], GREEN, n );
	m.lit( 0.42, () => {

		for ( const s of [ - 0.13, 0.13 ] ) { m.turned( s, 0, [ [ 0.22, 0.12 ], [ 0.62, 0.11 ] ], BLACK, n, { cap: false } ); m.turned( s, 0, [ [ 0.62, 0.1 ], [ 1.15, 0.12 ] ], WHITE, n, { cap: false } ); }
		m.turned( 0, 0, [ [ 1.1, 0.31 ], [ 1.4, 0.25 ], [ 1.95, 0.3 ], [ 2.02, 0.2 ] ], RED, n );
		m.turned( 0, 0, [ [ 1.36, 0.265 ], [ 1.45, 0.27 ] ], GOLD, n, { cap: false } );
		for ( const s of [ - 1, 1 ] ) { m.pipe( [ s * 0.36, 1.92, 0 ], [ s * 0.37, 1.24, 0.05 ], 0.09, RED, far ? 4 : 6 ); m.lump( [ s * 0.34, 1.97, 0 ], [ 0.14, 0.07, 0.14 ], GOLD, { sides: far ? 4 : 6, rows: 3 } ); if ( ! far ) m.lump( [ s * 0.37, 1.18, 0.05 ], [ 0.08, 0.08, 0.08 ], WHITE, { sides: 5, rows: 3 } ); }
		m.turned( 0, 0, [ [ 2.0, 0.17 ], [ 2.36, 0.18 ] ], SKIN, n, { cap: false } );
		m.turned( 0, 0, [ [ 2.34, 0.21 ], [ 2.8, 0.24 ], [ 2.86, 0.1 ] ], BLACK, n );
		m.turned( 0, 0, [ [ 2.34, 0.225 ], [ 2.41, 0.228 ] ], GOLD, n, { cap: false } );
		if ( far ) return;
		m.box( 0, 2.06, 0.17, 0.2, 0.16, 0.06, WHITE, 'xXyzZ' );
		for ( const s of [ - 0.07, 0.07 ] ) { m.box( s, 2.26, 0.175, 0.05, 0.05, 0.03, BLACK, 'xXYyZ' ); m.box( s, 2.17, 0.18, 0.1, 0.03, 0.03, BLACK, 'xXYyZ' ); }
		for ( let i = 0; i < 3; i ++ ) for ( const s of [ - 0.1, 0.1 ] ) m.box( s, 1.56 + i * 0.14, 0.275, 0.05, 0.05, 0.03, GOLD, 'xXYyZ' );
		m.box( 0, 2.58, 0.24, 0.12, 0.14, 0.03, GOLD, 'xXYyZ' );

	} );

} );

both( 'yuledeer', ( m, far ) => {

	const r = far ? 0.045 : 0.03, W = 0xffe6b4, line = ( a, b, k = 1 ) => m.pipe( a, b, r * k, W, 3 );
	m.lit( 1, () => {

		// (Its body a cage of light: hoops along it, bars between them.)
		const hoops = far ? 2 : 4, bars = far ? 4 : 6, at = ( i, j ) => { const z = - 0.45 + i / ( hoops - 1 ) * 0.9, q = 0.23 * ( 0.8 + 0.3 * Math.sin( i / ( hoops - 1 ) * Math.PI ) ), k = j / bars * TAU; return [ Math.sin( k ) * q * 0.8, 0.98 + Math.cos( k ) * q, z ]; };
		for ( let i = 0; i < hoops; i ++ ) for ( let j = 0; j < bars; j ++ ) { if ( ! far ) line( at( i, j ), at( i, j + 1 ) ); if ( i + 1 < hoops ) line( at( i, j ), at( i + 1, j ) ); }
		for ( const [ x, z ] of [ [ - 0.13, - 0.4 ], [ 0.13, - 0.4 ], [ - 0.13, 0.4 ], [ 0.13, 0.4 ] ] ) { line( [ x, 0.84, z ], [ x, 0.44, z - 0.05 ], 1.5 ); line( [ x, 0.44, z - 0.05 ], [ x, 0, z ], 1.2 ); }
		for ( const x of [ - 0.07, 0.07 ] ) { line( [ x, 1.05, 0.42 ], [ x, 1.52, 0.66 ], 1.3 ); line( [ x, 1.52, 0.66 ], [ x * 0.6, 1.44, 0.96 ], 1.3 ); line( [ x * 0.6, 1.4, 0.96 ], [ x, 1.38, 0.68 ] ); }
		for ( const s of [ - 1, 1 ] ) { line( [ s * 0.07, 1.54, 0.64 ], [ s * 0.3, 1.9, 0.5 ] ); line( [ s * 0.3, 1.9, 0.5 ], [ s * 0.26, 2.16, 0.6 ] ); line( [ s * 0.19, 1.73, 0.56 ], [ s * 0.14, 1.98, 0.74 ] ); if ( ! far ) line( [ s * 0.3, 1.9, 0.5 ], [ s * 0.44, 2.06, 0.42 ] ); }
		line( [ 0, 1.12, - 0.45 ], [ 0, 1.22, - 0.56 ], 1.6 );
		m.lump( [ 0, 1.42, 1.0 ], [ 0.07, 0.07, 0.07 ], 0xff2418, { sides: far ? 4 : 6, rows: 3 } );

	} );

} );

// Santa, his feet at y: standing with an arm up, or sat.
function santa( m, x, y, z, far, sat = false ) {

	const n = far ? 5 : 9, on = ( rings, hex, cap = true ) => m.turned( x, z, rings.map( ( [ h, r ] ) => [ y + h, r ] ), hex, n, { cap } ), L = sat ? - 0.55 : 0;
	if ( ! sat ) for ( const s of [ - 0.17, 0.17 ] ) { m.turned( x + s, z, [ [ y, 0.14 ], [ y + 0.35, 0.13 ] ], BLACK, n, { cap: false } ); m.turned( x + s, z, [ [ y + 0.35, 0.16 ], [ y + 0.75, 0.18 ] ], RED, n, { cap: false } ); }
	on( [ [ 0.62 + L, 0.42 ], [ 0.72 + L, 0.43 ] ], WHITE );
	on( [ [ 0.7 + L, 0.4 ], [ 1.0 + L, 0.46 ], [ 1.45 + L, 0.32 ], [ 1.56 + L, 0.15 ] ], RED );
	on( [ [ 0.98 + L, 0.465 ], [ 1.08 + L, 0.455 ] ], BLACK, false );
	m.lump( [ x, y + 1.72 + L, z ], [ 0.2, 0.22, 0.2 ], SKIN, { sides: far ? 5 : 8, rows: far ? 3 : 5 } );
	m.lump( [ x, y + 1.58 + L, z + 0.09 ], [ 0.21, 0.2, 0.17 ], WHITE, { sides: far ? 5 : 7, rows: far ? 3 : 4 } );
	on( [ [ 1.82 + L, 0.22 ], [ 1.89 + L, 0.22 ] ], WHITE );
	m.pipe( [ x, y + 1.88 + L, z ], [ x + 0.16, y + 2.14 + L, z - 0.04 ], 0.19, RED, far ? 4 : 7, 0.05 );
	m.lump( [ x + 0.2, y + 2.12 + L, z - 0.03 ], [ 0.07, 0.07, 0.07 ], WHITE, { sides: 5, rows: 3 } );
	for ( const s of [ - 1, 1 ] ) { const up = s > 0 && ! sat, hand = [ x + s * ( up ? 0.72 : 0.5 ), y + ( up ? 1.86 : 0.98 ) + L, z + ( up ? 0.1 : 0.3 ) ]; m.pipe( [ x + s * 0.28, y + 1.4 + L, z ], hand, 0.11, RED, far ? 4 : 6 ); m.lump( hand, [ 0.1, 0.1, 0.1 ], WHITE, { sides: 5, rows: 3 } ); }
	if ( far ) return;
	m.box( x, y + 1.03 + L, z + 0.46, 0.14, 0.12, 0.03, GOLD, 'xXYyZ' );
	m.box( x, y + 1.7 + L, z + 0.24, 0.06, 0.06, 0.06, 0xd88a70, 'xXYyZ' );
	for ( const s of [ - 0.08, 0.08 ] ) m.box( x + s, y + 1.78 + L, z + 0.185, 0.04, 0.04, 0.03, BLACK, 'xXYyZ' );

}

both( 'yulesanta', ( m, far ) => m.lit( 0.5, () => santa( m, 0, 0, 0, far ) ) );

both( 'yulesleigh', ( m, far ) => {

	// (Along x, its nose to +x, two runners curling up before it; a sack behind him.)
	m.lit( 0.45, () => {

		const side = [ [ - 0.95, 0.35 ], [ - 0.95, 1.25 ], [ - 0.35, 0.85 ], [ 0.45, 0.78 ], [ 0.95, 1.05 ], [ 0.8, 0.35 ] ];
		for ( const s of [ - 1, 1 ] ) { const z = s * 0.45, f = ( [ x, y ] ) => [ x, y, z ], q = [ [ 0, 1, 2, 5 ], [ 2, 3, 4, 5 ] ]; for ( const c of q ) for ( const o of [ c, [ ...c ].reverse() ] ) m.quad( ...o.map( i => f( side[ i ] ) ), RED ); for ( const [ i, j ] of [ [ 1, 2 ], [ 2, 3 ], [ 3, 4 ] ] ) m.pipe( f( side[ i ] ), f( side[ j ] ), 0.035, GOLD, 4 ); }
		m.box( - 0.1, 0.42, 0, 1.6, 0.1, 0.88, RED, 'xXYy' );
		m.quad( [ - 0.95, 0.35, - 0.45 ], [ - 0.95, 0.35, 0.45 ], [ - 0.95, 1.25, 0.45 ], [ - 0.95, 1.25, - 0.45 ], RED ); m.quad( [ - 0.95, 0.35, 0.45 ], [ - 0.95, 0.35, - 0.45 ], [ - 0.95, 1.25, - 0.45 ], [ - 0.95, 1.25, 0.45 ], RED );
		m.quad( [ 0.8, 0.35, 0.45 ], [ 0.8, 0.35, - 0.45 ], [ 0.95, 1.05, - 0.45 ], [ 0.95, 1.05, 0.45 ], RED ); m.quad( [ 0.8, 0.35, - 0.45 ], [ 0.8, 0.35, 0.45 ], [ 0.95, 1.05, 0.45 ], [ 0.95, 1.05, - 0.45 ], RED );
		for ( const z of [ - 0.4, 0.4 ] ) { const run = [ [ - 1.1, 0.06 ], [ 0.85, 0.06 ], [ 1.15, 0.2 ], [ 1.22, 0.46 ], [ 1.05, 0.56 ] ]; for ( let i = 1; i < run.length; i ++ ) m.pipe( [ ...run[ i - 1 ], z ], [ ...run[ i ], z ], 0.035, GOLD, 4 ); for ( const x of [ - 0.7, 0.6 ] ) m.pipe( [ x, 0.06, z ], [ x, 0.4, z ], 0.03, GOLD, 4 ); }
		santa( m, 0.12, 0.5, 0, far, true );
		m.lump( [ - 0.55, 1.12, 0 ], [ 0.36, 0.46, 0.38 ], 0x7a4a2a, { sides: far ? 5 : 8, rows: far ? 3 : 5 } );
		if ( far ) return;
		m.box( - 0.45, 1.55, 0.1, 0.24, 0.2, 0.2, GREEN, 'xXYzZ' ); m.box( - 0.68, 1.5, - 0.12, 0.2, 0.26, 0.2, 0x3f7dff, 'xXYzZ' );

	} );

} );

both( 'yulecane', ( m, far ) => m.lit( 0.7, () => {

	const line = [ [ 0, 0 ], [ 0, 0.35 ], [ 0, 0.7 ], [ 0, 1.05 ], [ 0.03, 1.2 ], [ 0.13, 1.31 ], [ 0.26, 1.31 ], [ 0.36, 1.2 ], [ 0.38, 1.05 ] ], cut = far ? 1 : 2;
	let k = 0;
	for ( let i = 1; i < line.length; i ++ ) for ( let j = 0; j < cut; j ++ ) { const [ a, b ] = [ line[ i - 1 ], line[ i ] ], at = t => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t, 0 ]; m.pipe( at( j / cut ), at( ( j + 1 ) / cut ), 0.055, k ++ % 2 ? RED : WHITE, far ? 3 : 6 ); }

} ) );

both( 'yulegifts', ( m, far ) => m.lit( 0.5, () => {

	for ( const [ x, z, w, h, d, hex, tie, y = 0 ] of [ [ - 0.24, 0, 0.6, 0.5, 0.55, RED, GOLD ], [ 0.36, 0.1, 0.46, 0.38, 0.46, 0x2f6fe0, WHITE ], [ - 0.18, 0, 0.36, 0.3, 0.36, GREEN, RED, 0.5 ] ] ) {

		m.box( x, y + h / 2, z, w, h, d, hex, 'xXYzZ' );
		if ( far ) continue;
		m.box( x, y + h / 2, z, 0.07, h + 0.015, d + 0.015, tie, 'xXYzZ' ); m.box( x, y + h / 2, z, w + 0.015, h + 0.015, 0.07, tie, 'xXYzZ' );
		for ( const s of [ - 1, 1 ] ) m.lump( [ x + s * 0.09, y + h + 0.06, z ], [ 0.1, 0.05, 0.05 ], tie, { sides: 5, rows: 3 } );

	}

} ) );

// Trees of nothing but bulbs, on a cone of wire; and clipped bushes with a net of them. The five, as yuletide-plan.js counts them.
const HUES = [ [ 0xffe2a0 ], [ 0xff3b2e, 0x2fdc55, 0x4a86ff, 0xffc52e, 0xff52b0 ], [ 0xff2e28 ], [ 0x4a86ff, 0xdfeaff ], [ 0x2be05a ] ];
for ( const [ i, hues ] of HUES.entries() ) {

	both( `yuletree${ i }`, ( m, far ) => {

		const count = far ? 24 : 60, size = far ? 0.1 : 0.065;
		m.turned( 0, 0, [ [ 0.05, 0.66 ], [ 2.5, 0.02 ] ], 0x1d3a26, far ? 5 : 8, { cap: false } );
		m.lit( 1, () => {

			for ( let k = 0; k < count; k ++ ) { const u = ( k + 0.5 ) / count, a = Math.sqrt( u ) * TAU * 7, r = 0.72 * ( 1 - u ) + 0.02; m.box( Math.sin( a ) * r, 0.1 + u * 2.4, Math.cos( a ) * r, size, size, size, hues[ k % hues.length ], far ? 'XZ' : 'xXzZ' ); }
			m.lump( [ 0, 2.62, 0 ], [ 0.14, 0.17, 0.14 ], 0xfff3c4, { sides: 5, rows: 3 } );

		} );

	} );
	both( `yulebush${ i }`, ( m, far ) => {

		m.lump( [ 0, 0.42, 0 ], [ 0.56, 0.48, 0.56 ], 0x1f4a2a, { sides: far ? 6 : 9, rows: far ? 4 : 6, rough: 0.2, seed: i + 1 } );
		const count = far ? 12 : 30;
		m.lit( 1, () => { for ( let k = 0; k < count; k ++ ) { const up = 1 - ( k + 0.5 ) / count * 1.35, a = k * 2.399, out = Math.sqrt( Math.max( 0, 1 - up * up ) ), size = far ? 0.1 : 0.055; m.box( Math.sin( a ) * out * 0.59, 0.44 + up * 0.5, Math.cos( a ) * out * 0.59, size, size, size, hues[ k % hues.length ], far ? 'XZ' : 'xXYzZ' ); } } );

	} );

}
