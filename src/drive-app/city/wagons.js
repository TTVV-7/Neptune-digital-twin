import { Group, Mesh, MeshBasicMaterial } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';
import { PAINTS, WAGONS } from './wagons-plan.js';

// The freight cars standing in rail yards (wagons-plan.js says where): boxcars, tank cars, grain hoppers, open cars of coal,
// sulphur and scrap, containers two high, wrapped lumber, car carriers and the shunters that push them about. Each a shape of
// its own with a plainer one for further off, copied wherever one stands, in its railway's colour and some years of weather.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const NEAR = TOUCH ? 45 : 95, SEEN = TOUCH ? 260 : 620, RAIL = 0.27;
const WHITE = 0xffffff, DARK = 0x26282a, BLACK = 0x17181a, STEEL = 0x8c9295, RUST = 0x4a3a32, GLASS = 0x1b252c, PALE = 0xd9d8d2, YELLOW = 0xd8a91e, TYRE = 0x5b5f61;
// How worn its paint is.
const WORN = 0.55;

// What they all ride on: two trucks (bogies) of four wheels, the sill between, couplers at the ends.
function under( s, long, fine, { sill = 0.34, high = 1.02 } = {} ) {

	s.own = true;
	for ( const end of [ - 1, 1 ] ) {

		const z = end * ( long / 2 - 2.2 );
		if ( fine ) for ( const dz of [ - 0.86, 0.86 ] ) for ( const x of [ - 1, 1 ] ) { const at = a => [ x * 0.76, 0.43 + Math.cos( a ) * 0.43, z + dz + Math.sin( a ) * 0.43 ]; s.face( Array.from( { length: 10 }, ( _, k ) => at( - x * k / 5 * Math.PI ) ), TYRE ); }
		for ( const x of fine ? [ - 1, 1 ] : [ 0 ] ) s.block( x ? x * 0.9 - 0.09 : - 0.95, x ? x * 0.9 + 0.09 : 0.95, 0.3, 0.72, z - 1.25, z + 1.25, RUST, { sides: 'lrtnf' } );
		s.block( - 0.9, 0.9, 0.5, 0.86, z - 0.25, z + 0.25, BLACK, { sides: 'lrnf' } );
		if ( fine ) { s.block( - 0.13, 0.13, 0.78, 1.02, end > 0 ? long / 2 - 0.3 : - long / 2 - 0.45, end > 0 ? long / 2 + 0.45 : - long / 2 + 0.3, DARK, { sides: 'lrtbnf' } ); s.block( - 1.3, - 1.22, 0.55, 0.62, z - 0.2, z + 0.9, STEEL ); }

	}
	if ( sill ) s.block( - sill, sill, high - 0.34, high, - long / 2 + 0.25, long / 2 - 0.25, BLACK, { sides: 'lrbnf' } );
	s.own = false;

}

// Ladders and hand brakes up the ends, and the lettering as pale patches: a road's name, a number, a panel of small print.
function trim( s, long, w, foot, top, { ladders = true, letters = true } = {} ) {

	s.own = true;
	for ( const x of [ - 1, 1 ] ) for ( const end of [ - 1, 1 ] ) if ( ladders ) for ( let y = foot + 0.3; y < top - 0.2; y += 0.42 ) { const z = end * ( long / 2 - 0.45 ); s.block( x > 0 ? w + 0.01 : - w - 0.07, x > 0 ? w + 0.07 : - w - 0.01, y, y + 0.04, z - 0.24, z + 0.24, STEEL ); }
	if ( letters ) for ( const x of [ - 1, 1 ] ) { const on = ( z0, z1, y0, y1, hex ) => s.face( x > 0 ? [ [ w + 0.012, y0, z1 ], [ w + 0.012, y0, z0 ], [ w + 0.012, y1, z0 ], [ w + 0.012, y1, z1 ] ] : [ [ - w - 0.012, y0, z0 ], [ - w - 0.012, y0, z1 ], [ - w - 0.012, y1, z1 ], [ - w - 0.012, y1, z0 ] ], hex ), q = - x; for ( const [ a, b ] of [ [ 0, 0.3 ], [ 0.38, 0.62 ], [ 0.7, 1 ], [ 1.08, 1.38 ] ] ) on( ...[ q * long * 0.28 + a * 1.2 - 0.8, q * long * 0.28 + b * 1.2 - 0.8 ], top - 1.15, top - 0.7, PALE ); for ( let k = 0; k < 3; k ++ ) on( - q * long * 0.3 - 0.5, - q * long * 0.3 + 0.5, foot + 0.35 + k * 0.22, foot + 0.47 + k * 0.22, PALE ); }
	s.own = false;

}

const MAKE = {
	// A boxcar: ribbed sides, a sliding door in the middle, a roof with a shallow ridge.
	box( s, fine, L ) {

		const w = 1.46, y0 = 1.02, y1 = 4.3, z = L / 2 - 0.25;
		s.block( - w, w, y0, y1, - z, z, WHITE, { sides: 'lrbnf', stone: WORN } );
		for ( const x of [ - 1, 1 ] ) s.face( x > 0 ? [ [ w, y1, z ], [ w, y1, - z ], [ 0, y1 + 0.2, - z ], [ 0, y1 + 0.2, z ] ] : [ [ - w, y1, - z ], [ - w, y1, z ], [ 0, y1 + 0.2, z ], [ 0, y1 + 0.2, - z ] ], 0xb9b9b9, WORN );
		if ( fine ) for ( const x of [ - 1, 1 ] ) { for ( let k = 0; k <= 16; k ++ ) { const at = - z + 2 * z * k / 16; if ( Math.abs( at ) > 1.7 ) s.block( x > 0 ? w : - w - 0.05, x > 0 ? w + 0.05 : - w, y0, y1, at - 0.05, at + 0.05, 0xd8d8d8, { sides: 'lrnf', stone: WORN } ); } s.block( x > 0 ? w : - w - 0.09, x > 0 ? w + 0.09 : - w, y0 + 0.02, y1 - 0.1, - 1.55, 1.55, 0xe6e6e6, { stone: WORN } ); for ( const q of [ - 1.2, - 0.4, 0.4, 1.2 ] ) s.block( x > 0 ? w + 0.09 : - w - 0.13, x > 0 ? w + 0.13 : - w - 0.09, y0 + 0.1, y1 - 0.2, q - 0.03, q + 0.03, 0xaaaaaa ); }
		if ( fine ) trim( s, L - 0.5, w + 0.05, y0, y1 );
		under( s, L, fine );

	},
	// A tank car: a long drum with round ends, a dome and a walk round it in the middle, saddles under it.
	tank( s, fine, L ) {

		const r = 1.48, y = 1.15 + r, n = fine ? 16 : 8, half = L / 2 - 0.55, rings = fine ? [ [ - half, 0.3 ], [ - half + 0.18, 0.82 ], [ - half + 0.6, 1 ], [ half - 0.6, 1 ], [ half - 0.18, 0.82 ], [ half, 0.3 ] ] : [ [ - half, 0.6 ], [ - half + 0.5, 1 ], [ half - 0.5, 1 ], [ half, 0.6 ] ];
		const at = ( [ z, k ], i ) => { const a = i / n * Math.PI * 2; return [ Math.sin( a ) * r * k, y + Math.cos( a ) * r * k, z ]; };
		for ( let k = 0; k + 1 < rings.length; k ++ ) for ( let i = 0; i < n; i ++ ) { const a = ( i + 0.5 ) / n * Math.PI * 2, c = [ at( rings[ k ], i + 1 ), at( rings[ k ], i ), at( rings[ k + 1 ], i ), at( rings[ k + 1 ], i + 1 ) ]; const slope = ( rings[ k ][ 1 ] - rings[ k + 1 ][ 1 ] ) * 3; s.face( c, WHITE, WORN, [ Math.sin( a ), Math.cos( a ), slope ] ); }
		for ( const end of [ 0, rings.length - 1 ] ) { const c = Array.from( { length: n }, ( _, i ) => at( rings[ end ], i ) ); s.face( end ? c.reverse() : c, WHITE, WORN, [ 0, 0, end ? 1 : - 1 ] ); }
		s.own = true;
		for ( const end of [ - 1, 1 ] ) s.block( - 1.3, 1.3, 0.86, 1.75, end * ( L / 2 - 2.2 ) - 0.3, end * ( L / 2 - 2.2 ) + 0.3, DARK, { sides: 'lrnf' } );
		s.turned( 0, 0, [ [ 0.5, y + r - 0.1 ], [ 0.5, y + r + 0.34 ], [ 0, y + r + 0.4 ] ], DARK, { sides: fine ? 10 : 6 } );
		if ( fine ) {

			s.block( - 1.35, 1.35, y + r - 0.02, y + r + 0.03, - 1.3, 1.3, STEEL );
			for ( const x of [ - 1.35, 1.35 ] ) { for ( const z of [ - 1.3, 0, 1.3 ] ) s.angle( [ x, y + r, z ], [ x, y + r + 0.95, z ], 0.05, 0.05, STEEL ); for ( const up of [ 0.5, 0.95 ] ) s.angle( [ x, y + r + up, - 1.3 ], [ x, y + r + up, 1.3 ], 0.04, 0.04, STEEL ); for ( let k = 0; k < 8; k ++ ) s.block( x - 0.04 + Math.sign( x ) * 0.15, x + 0.04 + Math.sign( x ) * 0.15, 1.1 + k * 0.38, 1.14 + k * 0.38, - 0.24, 0.24, STEEL ); s.face( x > 0 ? [ [ 1.51, y - 0.1, - 3.2 ], [ 1.51, y - 0.1, - 4.8 ], [ 1.46, y + 0.35, - 4.8 ], [ 1.46, y + 0.35, - 3.2 ] ] : [ [ - 1.51, y - 0.1, 3.2 ], [ - 1.51, y - 0.1, 4.8 ], [ - 1.46, y + 0.35, 4.8 ], [ - 1.46, y + 0.35, 3.2 ] ], PALE ); }
			for ( const z of [ - 2.9, 2.9 ] ) for ( let k = 0; k < 10; k ++ ) { const a = k / 10 * Math.PI * 2, b = ( k + 1 ) / 10 * Math.PI * 2, q = r + 0.02, p = ( t, dz ) => [ Math.sin( t ) * q, y + Math.cos( t ) * q, z + dz ]; s.face( [ p( b, - 0.06 ), p( a, - 0.06 ), p( a, 0.06 ), p( b, 0.06 ) ], STEEL, 0, [ Math.sin( a ), Math.cos( a ), 0 ] ); }

		}
		s.own = false;
		under( s, L, fine );

	},
	// A grain hopper: sides that lean in under a round shoulder, three chutes to the rails, hatches along a walk on the roof.
	grain( s, fine, L ) {

		const z = L / 2 - 1.3, e = L / 2 - 0.3, side = [ [ 1.5, 1.35 ], [ 1.56, 2.4 ], [ 1.5, 3.9 ], [ 1.1, 4.45 ], [ 0.55, 4.6 ] ];
		for ( const x of [ - 1, 1 ] ) for ( let k = 0; k + 1 < side.length; k ++ ) { const [ a, y ] = side[ k ], [ b, v ] = side[ k + 1 ], c = [ [ x * a, y, - z ], [ x * a, y, z ], [ x * b, v, z ], [ x * b, v, - z ] ]; s.face( x > 0 ? c.reverse() : c, WHITE, WORN, [ x * ( v - y ), a - b, 0 ] ); }
		s.block( - 0.55, 0.55, 4.5, 4.6, - z, z, 0xc4c4c4, { sides: 't', stone: WORN } );
		for ( const end of [ - 1, 1 ] ) { const a = [ [ 1.5, 3.9 ], [ 1.1, 4.45 ], [ - 1.1, 4.45 ], [ - 1.5, 3.9 ] ].map( ( [ x, y ] ) => [ x, y, end * z ] ), c = [ [ - 1.5, 3.9, end * z ], [ 1.5, 3.9, end * z ], [ 1.3, 1.9, end * ( z - 1.9 ) ], [ - 1.3, 1.9, end * ( z - 1.9 ) ] ]; s.face( end > 0 ? a : a.toReversed(), WHITE, WORN, [ 0, 0, end ] ); s.face( end > 0 ? c.toReversed() : c, 0xbdbdbd, WORN, [ 0, - 0.5, end ] ); s.face( [ [ - 1.5, 1.35, end * z ], [ 1.5, 1.35, end * z ], [ 1.5, 1.35, end * e ], [ - 1.5, 1.35, end * e ] ], 0x9a9a9a, 0, [ 0, 1, 0 ] ); if ( fine ) for ( const x of [ - 1.4, 1.4 ] ) { s.bar( [ x, 1.35, end * ( e - 0.1 ) ], [ x, 3.95, end * ( z - 0.05 ) ], 0.09, 0.09, 0xcccccc ); for ( let q = 0; q < 6; q ++ ) s.block( x - 0.25, x + 0.25, 1.6 + q * 0.4, 1.64 + q * 0.4, end * ( e - 0.15 - q * 0.17 ) - 0.03, end * ( e - 0.15 - q * 0.17 ) + 0.03, 0xaaaaaa ); } }
		s.block( - 1.52, 1.52, 1.16, 1.4, - e, e, 0xd0d0d0, { sides: 'lrnf', stone: WORN } );
		for ( const c of [ - 1, 0, 1 ] ) { const m = c * z * 0.62, h = z * 0.28; for ( const x of [ - 1, 1 ] ) { const f = [ [ x * 1.3, 1.3, m - h ], [ x * 1.3, 1.3, m + h ], [ x * 0.55, 0.45, m + h * 0.35 ], [ x * 0.55, 0.45, m - h * 0.35 ] ]; s.face( x < 0 ? f.reverse() : f, 0x9a9a9a, WORN, [ x, - 0.6, 0 ] ); } for ( const q of [ - 1, 1 ] ) { const f = [ [ - 1.3, 1.3, m + q * h ], [ 1.3, 1.3, m + q * h ], [ 0.55, 0.45, m + q * h * 0.35 ], [ - 0.55, 0.45, m + q * h * 0.35 ] ]; s.face( q > 0 ? f.reverse() : f, 0x8a8a8a, WORN, [ 0, - 0.6, q ] ); } }
		if ( fine ) { for ( const x of [ - 1, 1 ] ) for ( let k = 0; k <= 10; k ++ ) { const at = - z + 2 * z * k / 10; s.bar( [ x * 1.56, 1.4, at ], [ x * 1.53, 3.85, at ], 0.07, 0.07, 0xdadada ); } s.own = true; for ( let k = 0; k < 9; k ++ ) { const at = - z + 2 * z * ( k + 0.5 ) / 9; s.turned( 0, at, [ [ 0.36, 4.58 ], [ 0.36, 4.74 ], [ 0, 4.8 ] ], STEEL, { sides: 8 } ); } for ( const x of [ - 0.78, 0.78 ] ) s.block( x - 0.16, x + 0.16, 4.7, 4.74, - z, z, STEEL ); s.own = false; trim( s, L - 3, 1.56, 1.6, 3.9, { ladders: false } ); }
		under( s, L, fine, { sill: fine ? 0.2 : 0 } );

	},
	// An open car, of coal, sulphur or scrap, or empty.
	open( s, fine, L ) {

		const w = 1.5, y0 = 1.02, y1 = 2.95, z = L / 2 - 0.3, i = w - 0.09;
		s.block( - w, w, y0, y1, - z, z, WHITE, { sides: 'lrbnf', stone: WORN } );
		for ( const x of [ - 1, 1 ] ) { s.block( x > 0 ? i : - w, x > 0 ? w : - i, y1 - 0.06, y1, - z, z, 0xdddddd ); if ( fine ) for ( let k = 0; k <= 12; k ++ ) { const at = - z + 2 * z * k / 12; s.block( x > 0 ? w : - w - 0.09, x > 0 ? w + 0.09 : - w, y0, y1, at - 0.07, at + 0.07, 0xd2d2d2, { sides: 'lrnf', stone: WORN } ); } }
		s.own = true;
		// (Its inside, and the heap in it: a sort each.)
		s.block( - i, i, y0 + 0.2, y0 + 0.24, - z + 0.1, z - 0.1, RUST, { sides: 't' } );
		for ( const x of [ - 1, 1 ] ) s.face( x < 0 ? [ [ - i, y0, z ], [ - i, y0, - z ], [ - i, y1, - z ], [ - i, y1, z ] ] : [ [ i, y0, - z ], [ i, y0, z ], [ i, y1, z ], [ i, y1, - z ] ], RUST );
		for ( const e of [ - 1, 1 ] ) s.face( e > 0 ? [ [ i, y0, z - 0.08 ], [ - i, y0, z - 0.08 ], [ - i, y1, z - 0.08 ], [ i, y1, z - 0.08 ] ] : [ [ - i, y0, - z + 0.08 ], [ i, y0, - z + 0.08 ], [ i, y1, - z + 0.08 ], [ - i, y1, - z + 0.08 ] ], RUST );
		for ( const [ sort, hex ] of [ [ 0, 0x1c1c1e ], [ 1, 0xd9c52a ], [ 2, 0x6b4a38 ] ] ) {

			s.only( sort );
			const e = y1 - 0.18, top = y1 + ( sort === 2 ? 0.25 : 0.5 ), q = z - 0.1, c = q - 1.3, bumps = fine ? 5 : 1;
			for ( const x of [ - 1, 1 ] ) for ( let k = 0; k < bumps; k ++ ) { const a = - c + 2 * c * k / bumps, b = - c + 2 * c * ( k + 1 ) / bumps, up = n => top - ( fine && n % 2 ? 0.14 : 0 ), edge = n => n === 0 ? - q : n === bumps ? q : - c + 2 * c * n / bumps, f = [ [ x * i, e, edge( k ) ], [ x * i, e, edge( k + 1 ) ], [ 0, up( k + 1 ), b ], [ 0, up( k ), a ] ]; s.face( x > 0 ? f.reverse() : f, hex, 0.9 ); }
			for ( const n of [ - 1, 1 ] ) { const f = [ [ - i, e, n * q ], [ i, e, n * q ], [ 0, top - ( fine && bumps % 2 && n > 0 ? 0.14 : 0 ), n * c ] ]; s.face( n > 0 ? f : f.reverse(), hex, 0.9 ); }

		}
		s.only(); s.own = false;
		if ( fine ) trim( s, L - 0.6, w + 0.09, y0, y1, { letters: false } );
		under( s, L, fine );

	},
	// Containers two high in a well between the trucks; the lower one's colour goes by its sort.
	stack( s, fine, L ) {

		const w = 1.22, z = 6.1, y0 = 0.62, mid = 3.5, top = 6.4;
		const can = ( a, b, hex, stone = WORN ) => { s.block( - w, w, a, b, - z, z, hex, { sides: 'lrtnf', stone } ); if ( fine ) for ( const x of [ - 1, 1 ] ) for ( let k = 0; k <= 14; k ++ ) { const at = - z + 0.2 + ( 2 * z - 0.4 ) * k / 14; s.block( x > 0 ? w : - w - 0.04, x > 0 ? w + 0.04 : - w, a + 0.16, b - 0.14, at - 0.17, at + 0.17, hex, { sides: 'lrnf', stone } ); } };
		can( mid, top, WHITE );
		s.own = true;
		for ( const [ sort, hex ] of [ [ 0, 0x8a3226 ], [ 1, 0x2b567f ], [ 2, 0xb9b8b2 ], [ 3, 0x2b5d45 ] ] ) { s.only( sort ); can( y0, mid - 0.06, hex ); }
		s.only();
		if ( fine ) for ( const e of [ - 1, 1 ] ) for ( const a of [ y0, mid ] ) for ( const x of [ - 0.75, - 0.3, 0.3, 0.75 ] ) s.block( x - 0.025, x + 0.025, a + 0.15, a + 2.6, e > 0 ? z : - z - 0.05, e > 0 ? z + 0.05 : - z, STEEL );
		if ( fine ) for ( const x of [ - 1, 1 ] ) { const f = [ [ x * 1.265, top - 0.95, x * - 4.6 ], [ x * 1.265, top - 0.95, x * - 1.4 ], [ x * 1.265, top - 0.4, x * - 1.4 ], [ x * 1.265, top - 0.4, x * - 4.6 ] ]; for ( const [ a, b ] of [ [ 0, 0.28 ], [ 0.36, 0.62 ], [ 0.7, 1 ] ] ) { const t = v => x * - ( 4.6 - 3.2 * v ); s.face( [ [ f[ 0 ][ 0 ], top - 0.95, t( a ) ], [ f[ 0 ][ 0 ], top - 0.95, t( b ) ], [ f[ 0 ][ 0 ], top - 0.4, t( b ) ], [ f[ 0 ][ 0 ], top - 0.4, t( a ) ] ], PALE, 0, [ x, 0, 0 ] ); } }
		for ( const x of [ - 1, 1 ] ) s.block( x * 1.38 - 0.09, x * 1.38 + 0.09, 0.45, 1.35, - z - 0.2, z + 0.2, 0xa9781f, { sides: 'lrtbnf', stone: 0.5 } );
		for ( const e of [ - 1, 1 ] ) s.block( - 1.45, 1.45, 0.95, 1.25, e > 0 ? z + 0.15 : - L / 2 + 0.25, e > 0 ? L / 2 - 0.25 : - z - 0.15, 0xa9781f, { sides: 'lrtbnf', stone: 0.5 } );
		s.own = false;
		under( s, L, fine, { sill: 0 } );

	},
	// Lumber in wrapped packs, either side of a frame down the middle.
	timber( s, fine, L ) {

		const z = L / 2 - 1.1, y0 = 1.25, y1 = 4.55, packs = 4, long = 2 * z / packs;
		s.block( - 1.42, 1.42, 1, y0, - L / 2 + 0.3, L / 2 - 0.3, WHITE, { sides: 'lrtbnf', stone: WORN } );
		for ( const e of [ - 1, 1 ] ) s.block( - 1.42, 1.42, y0, y1 + 0.1, e > 0 ? z : - z - 0.16, e > 0 ? z + 0.16 : - z, WHITE, { sides: 'lrtnf', stone: WORN } );
		s.block( - 0.13, 0.13, y1 - 0.1, y1 + 0.12, - z, z, WHITE ); if ( fine ) for ( let k = 0; k <= 8; k ++ ) { const at = - z + 2 * z * k / 8; s.block( - 0.1, 0.1, y0, y1, at - 0.07, at + 0.07, WHITE, { sides: 'lrnf' } ); }
		s.own = true;
		for ( let sort = 0; sort < 4; sort ++ ) {

			if ( sort === 3 ) break;
			s.only( sort );
			const wrap = [ PALE, 0xe7e6e0, 0xd6b57c ][ sort ], name = [ 0x2d6a4a, 0x27588f, 0x8a5a2c ][ sort ];
			for ( let k = 0; k < packs; k ++ ) for ( const x of [ - 1, 1 ] ) for ( let r = 0; r < ( fine ? 3 : 1 ); r ++ ) { const a = - z + k * long + 0.06, b = a + long - 0.12, h = ( y1 - y0 - 0.15 ) / ( fine ? 3 : 1 ), y = y0 + 0.04 + r * h; s.block( x > 0 ? 0.14 : - 1.36, x > 0 ? 1.36 : - 0.14, y, y + h - 0.07, a, b, wrap, { sides: x > 0 ? 'rtnf' : 'ltnf' } ); if ( fine ) { const q = x * 1.368, f = [ [ q, y + 0.3, a + 1 ], [ q, y + 0.3, b - 1 ], [ q, y + 0.72, b - 1 ], [ q, y + 0.72, a + 1 ] ]; s.face( f, name, 0, [ x, 0, 0 ] ); } }

		}
		// (Empty: only the frame, and its braces.)
		s.only(); s.own = false;
		if ( fine ) for ( let k = 0; k < 8; k ++ ) { const a = - z + 2 * z * k / 8, b = a + 2 * z / 8; s.bar( [ 0, k % 2 ? y0 : y1, a ], [ 0, k % 2 ? y1 : y0, b ], 0.1, 0.08, WHITE ); }
		under( s, L, fine );

	},
	// A car carrier: tall ribbed sides of pierced panels in galvanised steel, and doors across the ends.
	autos( s, fine, L ) {

		const w = 1.5, y0 = 1.05, y1 = 5.5, z = L / 2 - 0.4;
		s.block( - w, w, y0, y1, - z, z, WHITE, { sides: 'lrbnf', stone: 0.45 } );
		for ( const x of [ - 1, 1 ] ) s.face( x > 0 ? [ [ w, y1, z ], [ w, y1, - z ], [ 0, y1 + 0.28, - z ], [ 0, y1 + 0.28, z ] ] : [ [ - w, y1, - z ], [ - w, y1, z ], [ 0, y1 + 0.28, z ], [ 0, y1 + 0.28, - z ] ], 0xd8d8d8, 0.4 );
		s.own = true;
		for ( const x of [ - 1, 1 ] ) { s.block( x > 0 ? w : - w - 0.06, x > 0 ? w + 0.06 : - w, y0 - 0.1, y0 + 0.45, - z, z, 0xa87a24, { sides: x > 0 ? 'rtb' : 'ltb', stone: 0.5 } ); for ( const h of fine ? [ 1.95, 2.75, 3.55, 4.35 ] : [] ) s.face( [ [ x * ( w + 0.01 ), h, - z + 0.4 ], [ x * ( w + 0.01 ), h, z - 0.4 ], [ x * ( w + 0.01 ), h + 0.12, z - 0.4 ], [ x * ( w + 0.01 ), h + 0.12, - z + 0.4 ] ], 0x5d6467, 0, [ x, 0, 0 ] ); }
		s.own = false;
		if ( fine ) { for ( const x of [ - 1, 1 ] ) for ( let k = 0; k <= 18; k ++ ) { const at = - z + 2 * z * k / 18; s.block( x > 0 ? w : - w - 0.07, x > 0 ? w + 0.07 : - w, y0 + 0.4, y1, at - 0.05, at + 0.05, 0xdcdcdc, { sides: 'lrnf' } ); } trim( s, L - 0.8, w + 0.07, y0, y1, { letters: false } ); }
		under( s, L, fine );

	},
	// A shunter: a cab near one end, a low hood before it and a long one behind with its doors, grille and fans; rails round the walk.
	shunter( s, fine, L ) {

		const z = L / 2 - 0.5, w = 0.9;
		s.own = true; s.block( - 1.5, 1.5, 1.1, 1.5, - z, z, DARK, { sides: 'lrtbnf' } ); s.block( - 1.15, 1.15, 0.45, 1.1, - 2.4, 2.4, BLACK, { sides: 'lrbnf' } ); s.own = false;
		s.block( - w, w, 1.5, 3.55, - z + 1, 2.6, WHITE, { stone: 0.3 } ); s.block( - w, w, 1.5, 2.75, 5.1, z - 0.9, WHITE, { stone: 0.3 } );
		s.block( - 1.48, 1.48, 1.5, 4.3, 2.6, 5.1, WHITE, { stone: 0.3 } );
		s.own = true;
		s.block( - 1.55, 1.55, 4.3, 4.42, 2.5, 5.2, DARK );
		for ( const x of [ - 1, 1 ] ) s.face( [ [ x * 1.49, 3.05, 2.9 ], [ x * 1.49, 3.05, 4.8 ], [ x * 1.49, 3.95, 4.8 ], [ x * 1.49, 3.95, 2.9 ] ], GLASS, 0, [ x, 0, 0 ] );
		for ( const [ q, e ] of [ [ 5.11, 1 ], [ 2.59, - 1 ] ] ) for ( const x of [ - 1, 1 ] ) { const c = x * 0.75 - ( e < 0 ? 0 : 0 ), y = e < 0 ? 3.6 : 3; s.face( [ [ c - 0.5, y, q ], [ c + 0.5, y, q ], [ c + 0.5, 3.98, q ], [ c - 0.5, 3.98, q ] ], GLASS, 0, [ 0, 0, e ] ); }
		for ( const e of [ - 1, 1 ] ) { s.block( - 1.5, 1.5, 0.55, 1.5, e > 0 ? z : - z - 0.06, e > 0 ? z + 0.06 : - z, YELLOW, { sides: 'lrtnf' } ); for ( const x of [ - 0.28, 0.28 ] ) s.turned( x, e > 0 ? z - 0.92 : - z + 1, [ [ 0.1, e > 0 ? 2.45 : 3.2 ], [ 0.1, e > 0 ? 2.65 : 3.4 ] ], 0xfff3d0 ); }
		if ( fine ) {

			for ( const x of [ - 1, 1 ] ) { for ( let k = 0; k < 8; k ++ ) { const a = - z + 1.5 + k * 1; s.face( [ [ x * ( w + 0.01 ), 1.7, a ], [ x * ( w + 0.01 ), 1.7, a + 0.06 ], [ x * ( w + 0.01 ), 3.2, a + 0.06 ], [ x * ( w + 0.01 ), 3.2, a ] ], DARK, 0, [ x, 0, 0 ] ); } s.face( [ [ x * ( w + 0.012 ), 2.5, - z + 1.3 ], [ x * ( w + 0.012 ), 2.5, - z + 3.2 ], [ x * ( w + 0.012 ), 3.35, - z + 3.2 ], [ x * ( w + 0.012 ), 3.35, - z + 1.3 ] ], BLACK, 0, [ x, 0, 0 ] );
				for ( let q = - z + 0.1; q <= z; q += 1.62 ) s.angle( [ x * 1.44, 1.5, q ], [ x * 1.44, 2.5, q ], 0.05, 0.05, WHITE ); for ( const y of [ 2, 2.5 ] ) { s.angle( [ x * 1.44, y, - z + 0.1 ], [ x * 1.44, y, 2.5 ], 0.045, 0.045, WHITE ); s.angle( [ x * 1.44, y, 5.2 ], [ x * 1.44, y, z - 0.05 ], 0.045, 0.045, WHITE ); } }
			for ( const q of [ - z + 2.1, - z + 3.6 ] ) s.turned( 0, q, [ [ 0.62, 3.55 ], [ 0.62, 3.68 ], [ 0, 3.7 ] ], DARK, { sides: 10 } ); s.block( - 0.16, 0.16, 3.55, 3.95, 0.3, 0.9, BLACK ); s.block( - 0.1, 0.1, 4.42, 4.62, 3.2, 3.9, STEEL );

		}
		s.own = false;
		under( s, L, fine, { sill: 0 } );

	},
};

let kit = null;
/** @returns { kind: { near, far (shapes' geometry), triangles: [ near, far ] } } */
export const wagonShapes = () => kit ??= Object.fromEntries( Object.entries( MAKE ).map( ( [ kind, make ] ) => {

	const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); make( s, fine, WAGONS[ kind ].long ); return s; } );
	return [ kind, { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } ];

} ) );

// How high and wide each is to run into (m).
const BULK = { box: [ 4.5, 1.5 ], tank: [ 4.15, 1.45 ], grain: [ 4.6, 1.55 ], open: [ 3.2, 1.55 ], stack: [ 6.4, 1.35 ], timber: [ 4.6, 1.42 ], autos: [ 5.7, 1.55 ], shunter: [ 4, 1.5 ] };

/** @param list planWagons()'s, at( e, n ) the ground's height. @returns (a part at a time) { group, solid (what's run into), count, update( camera ) }, or null */
export function* wagonParts( list, at ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], shapes = wagonShapes(), count = {}, solid = new Solid();
	group.name = 'wagons';
	for ( const kind of Object.keys( MAKE ) ) {

		const some = list.filter( one => one.kind === kind );
		if ( ! some.length ) continue;
		count[ kind ] = some.length;
		const copies = new FrontCopies( shapes[ kind ].near, { plain: shapes[ kind ].far, near: NEAR } ), [ high, wide ] = BULK[ kind ];
		for ( const { e, n, heading, long, hex, sort, scale: [ sx, sy, sz ] } of some ) {

			const ue = Math.sin( heading ), un = Math.cos( heading ), r = long / 2 - 2, a = at( e - ue * r, n - un * r ), b = at( e + ue * r, n + un * r ), y = ( a + b ) / 2 + RAIL;
			copies.add( e, y, n, heading, Math.atan2( b - a, r * 2 ), sx, sy, sz, hex, sort );
			solid.box( e, n, y - 0.1, y + high * sy, { x: ue, y: un }, long / 2, wide * sx, hex );

		}
		yield* copies.building( group, cells, 'near', SEEN );

	}
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	const hard = new Group(), mesh = solid.mesh( new MeshBasicMaterial(), 'yard cars' );
	hard.name = 'yard cars'; mesh.visible = false; hard.add( mesh );
	return { group, solid: hard, count, update( camera ) { showCells( cells, camera ); } };

}
