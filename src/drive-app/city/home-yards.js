import { Group } from 'three';
import { FrontCopies, Shape, showCells } from './front-kit.js';

// What a household keeps round the house: a trampoline in its net, swings, a pool, a picnic table, chairs round a fire, a
// greenhouse, washing on a line, a barbecue and a parasol, a shed, a hot tub, a gazebo, firewood; and out front a basketball hoop,
// the boat or the camper on its trailer, and the carts for the trash. district.js says which has what and where (its `homes`).

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const NEAR = TOUCH ? 26 : 48, SEEN = TOUCH ? 80 : 170;
const WHITE = 0xffffff, STEEL = 0x8a8f92, BLACK = 0x1c1d1f, WOOD = 0x9a744a, CEDAR = 0xa9784a, PALE = 0xe8e6df, GLASS = 0x26323a, RUBBER = 0x202123;

const ring = ( r, y, n, turn = 0 ) => Array.from( { length: n }, ( _, i ) => { const a = ( i + turn ) / n * Math.PI * 2; return [ Math.sin( a ) * r, y, Math.cos( a ) * r ]; } );
// A flat disc, and a band round one.
const disc = ( s, r, y, n, hex ) => s.face( ring( r, y, n ), hex, 0, [ 0, 1, 0 ] );
const band = ( s, r, y0, y1, n, hex, stone = 0 ) => { const a = ring( r, y0, n ), b = ring( r, y1, n ); for ( let i = 0; i < n; i ++ ) { const j = ( i + 1 ) % n, t = ( i + 0.5 ) / n * Math.PI * 2; s.face( [ a[ i ], a[ j ], b[ j ], b[ i ] ], hex, stone, [ Math.sin( t ), 0, Math.cos( t ) ] ); } };
// A wheel facing ( ±x ).
function wheel( s, x, y, z, r, wide, n = 10 ) {

	const at = ( i, q, k = 1 ) => { const a = i / n * Math.PI * 2; return [ q, y + Math.cos( a ) * r * k, z + Math.sin( a ) * r * k ]; }, a = x - wide / 2, b = x + wide / 2;
	for ( let i = 0; i < n; i ++ ) { const t = ( i + 0.5 ) / n * Math.PI * 2; s.face( [ at( i, a ), at( i + 1, a ), at( i + 1, b ), at( i, b ) ], RUBBER, 0, [ 0, Math.cos( t ), Math.sin( t ) ] ); }
	for ( const [ q, e ] of [ [ a, - 1 ], [ b, 1 ] ] ) { s.face( Array.from( { length: n }, ( _, i ) => at( i, q ) ), RUBBER, 0, [ e, 0, 0 ] ); if ( n > 6 ) s.face( Array.from( { length: n }, ( _, i ) => at( i, q + e * 0.006, 0.55 ) ), 0xb9bcbe, 0, [ e, 0, 0 ] ); }

}
// A roof of two slopes, its ridge along z.
function gable( s, w, z, y0, y1, over, hex ) {

	for ( const x of [ - 1, 1 ] ) s.face( [ [ x * ( w + over ), y0 - over * ( y1 - y0 ) / w, - z - over ], [ x * ( w + over ), y0 - over * ( y1 - y0 ) / w, z + over ], [ 0, y1, z + over ], [ 0, y1, - z - over ] ], hex, 0.5, [ x * ( y1 - y0 ), w, 0 ] );

}
// A garden chair, facing `turn` (radians) at ( x, z ).
function chair( s, x, z, turn, hex, fine ) {

	const c = Math.cos( turn ), n = Math.sin( turn ), at = ( a, y, b ) => [ x + a * c + b * n, y, z - a * n + b * c ];
	s.face( [ at( - 0.28, 0.38, 0.28 ), at( 0.28, 0.38, 0.28 ), at( 0.28, 0.3, - 0.25 ), at( - 0.28, 0.3, - 0.25 ) ], hex );
	if ( fine ) { for ( let k = 0; k < 4; k ++ ) { const a = - 0.27 + k * 0.14; s.face( [ at( a, 0.28, - 0.22 ), at( a + 0.12, 0.28, - 0.22 ), at( a + 0.12, k % 3 ? 1.02 : 0.95, - 0.52 ), at( a, k % 3 ? 1.02 : 0.95, - 0.52 ) ], hex ); } for ( const a of [ - 0.33, 0.33 ] ) { s.bar( at( a, 0.56, 0.32 ), at( a, 0.56, - 0.34 ), 0.12, 0.03, hex ); s.angle( at( a, 0, 0.26 ), at( a, 0.56, 0.26 ), 0.07, 0.05, hex ); s.angle( at( a, 0, - 0.5 ), at( a, 0.38, 0.1 ), 0.05, 0.08, hex ); } }
	else s.face( [ at( - 0.28, 0.28, - 0.22 ), at( 0.28, 0.28, - 0.22 ), at( 0.28, 1, - 0.52 ), at( - 0.28, 1, - 0.52 ) ], hex );

}

const MAKE = {
	trampoline( s, fine ) {

		const n = fine ? 12 : 8;
		s.own = true; disc( s, 1.6, 0.72, n, 0x17181a );
		for ( const p of ring( 1.85, 0, 4, 0.5 ) ) { s.angle( [ p[ 0 ], 0, p[ 2 ] ], [ p[ 0 ], fine ? 2.4 : 0.7, p[ 2 ] ], 0.05, 0.05, STEEL ); }
		if ( fine ) { const low = ring( 1.72, 0.78, n ), top = ring( 1.72, 2.4, n ), mid = ring( 1.72, 1.6, n ); for ( let i = 0; i < n; i ++ ) { const j = ( i + 1 ) % n; s.angle( top[ i ], top[ j ], 0.05, 0.05, BLACK ); s.angle( mid[ i ], mid[ j ], 0.012, 0.012, 0x33373a ); for ( const k of [ 0, 0.5 ] ) { const p = low[ i ].map( ( v, a ) => v + ( low[ j ][ a ] - v ) * k ), q = top[ i ].map( ( v, a ) => v + ( top[ j ][ a ] - v ) * k ); s.angle( p, q, 0.012, 0.012, 0x33373a ); } } }
		s.own = false;
		// (Its padded edge, in its own colour.)
		const a = ring( 1.58, 0.78, n ), b = ring( 1.9, 0.76, n ), c = ring( 1.9, 0.62, n );
		for ( let i = 0; i < n; i ++ ) { const j = ( i + 1 ) % n; s.face( [ a[ i ], b[ i ], b[ j ], a[ j ] ], WHITE, 0, [ 0, 1, 0 ] ); const t = ( i + 0.5 ) / n * Math.PI * 2; s.face( [ c[ i ], c[ j ], b[ j ], b[ i ] ], 0xdddddd, 0, [ Math.sin( t ), 0, Math.cos( t ) ] ); }

	},
	swings( s, fine ) {

		s.own = true;
		for ( const x of [ - 1.7, 1.7 ] ) for ( const z of [ - 0.95, 0.95 ] ) s.bar( [ x * 1.08, 0, z ], [ x, 2.2, 0 ], 0.1, 0.1, CEDAR );
		s.bar( [ - 1.95, 2.25, 0 ], [ 1.95, 2.25, 0 ], 0.12, 0.14, CEDAR );
		for ( const x of [ - 1.7, 1.7 ] ) s.bar( [ x * 1.05, 0.9, - 0.58 ], [ x * 1.05, 0.9, 0.58 ], 0.06, 0.1, CEDAR );
		if ( fine ) for ( const x of [ - 0.85, 0.1, 0.95 ] ) for ( const r of [ - 0.22, 0.22 ] ) s.angle( [ x + r, 2.2, 0 ], [ x + r, 0.5, 0 ], 0.02, 0.02, STEEL );
		s.own = false;
		for ( const x of [ - 0.85, 0.1, 0.95 ] ) s.block( x - 0.24, x + 0.24, 0.47, 0.52, - 0.1, 0.1, WHITE, { sides: 'lrtbnf' } );

	},
	// A round pool above the ground, with its ladder.
	pool( s, fine ) {

		const n = fine ? 18 : 10; band( s, 2.3, 0, 1.1, n, WHITE, 0.1 );
		s.own = true; disc( s, 2.28, 0.95, n, 0x3fa9c9 );
		const a = ring( 2.22, 1.12, n ), b = ring( 2.42, 1.1, n ); for ( let i = 0; i < n; i ++ ) s.face( [ a[ i ], b[ i ], b[ ( i + 1 ) % n ], a[ ( i + 1 ) % n ] ], 0xeeeeea, 0, [ 0, 1, 0 ] );
		if ( fine ) { for ( const p of ring( 2.33, 0, n ) ) s.angle( p, [ p[ 0 ], 1.1, p[ 2 ] ], 0.1, 0.06, 0xe9e9e4 ); for ( const x of [ - 0.25, 0.25 ] ) { s.angle( [ x, 0, 3 ], [ x, 1.75, 2.35 ], 0.05, 0.05, PALE ); s.angle( [ x, 1.75, 2.35 ], [ x, 0.6, 2.05 ], 0.05, 0.05, PALE ); } for ( let k = 1; k < 5; k ++ ) s.block( - 0.25, 0.25, k * 0.28, k * 0.28 + 0.04, 2.92 - k * 0.11, 3.06 - k * 0.11, PALE ); }
		s.own = false;

	},
	table( s, fine ) {

		for ( let k = 0; k < ( fine ? 5 : 1 ); k ++ ) { const z = fine ? - 0.38 + k * 0.155 : - 0.38; s.block( - 0.95, 0.95, 0.72, 0.76, z, z + ( fine ? 0.14 : 0.76 ), WHITE, { sides: fine ? 'lrtnf' : 'lrtnf', stone: 0.5 } ); }
		for ( const z of [ - 1, 1 ] ) s.block( - 0.95, 0.95, 0.42, 0.46, z * 0.72 - 0.13, z * 0.72 + 0.13, WHITE, { sides: 'lrtnf', stone: 0.5 } );
		for ( const x of [ - 0.65, 0.65 ] ) { for ( const z of [ - 1, 1 ] ) s.bar( [ x, 0, z * 0.68 ], [ x, 0.72, z * 0.24 ], 0.1, 0.05, 0xdddddd ); s.bar( [ x, 0.4, - 0.8 ], [ x, 0.4, 0.8 ], 0.05, 0.1, 0xdddddd ); }

	},
	// Chairs round a fire in a ring of stones.
	fire( s, fine ) {

		s.own = true;
		const n = fine ? 9 : 6; for ( const [ i, p ] of ring( 0.52, 0, n ).entries() ) s.turned( p[ 0 ], p[ 2 ], [ [ 0.2, 0 ], [ 0.2, 0.2 + ( i % 3 ) * 0.03 ], [ 0, 0.27 ] ], [ 0x8d8a83, 0x7b7872, 0x9a958b ][ i % 3 ], { sides: fine ? 6 : 4, stone: 0.7 } );
		disc( s, 0.42, 0.06, 6, 0x23201e ); if ( fine ) for ( const a of [ 0.3, 1.4, 2.5 ] ) s.bar( [ Math.sin( a ) * 0.32, 0.08, Math.cos( a ) * 0.32 ], [ - Math.sin( a ) * 0.1, 0.34, - Math.cos( a ) * 0.1 ], 0.08, 0.08, 0x3c2c22 );
		s.own = false;
		for ( const a of [ 0.5, 2.2, 3.7, 5.2 ] ) chair( s, Math.sin( a ) * 1.6, Math.cos( a ) * 1.6, a + Math.PI, WHITE, fine );

	},
	greenhouse( s, fine ) {

		const w = 1.2, z = 1.6, y = 1.75, top = 2.35, pane = 0xbfd8d4, frame = 0xe9ebe7;
		s.own = true;
		s.block( - w, w, 0, 0.35, - z, z, 0x94897a, { sides: 'lrnf', stone: 0.6 } ); s.block( - w + 0.02, w - 0.02, 0.35, y, - z + 0.02, z - 0.02, pane, { sides: 'lrnf' } );
		for ( const e of [ - 1, 1 ] ) s.face( [ [ - w, y, e * z ], [ w, y, e * z ], [ 0, top, e * z ] ], pane, 0, [ 0, 0, e ] );
		gable( s, w, z, y, top, 0.03, 0xcfe3df );
		if ( fine ) { for ( const x of [ - w, w ] ) for ( let k = 0; k <= 5; k ++ ) { const at = - z + k * 2 * z / 5; s.angle( [ x, 0.3, at ], [ x, y, at ], 0.05, 0.05, frame ); s.angle( [ x, y + 0.02, at ], [ 0, top + 0.03, at ], 0.05, 0.05, frame ); } for ( const x of [ - w, w ] ) s.angle( [ x, y, - z ], [ x, y, z ], 0.06, 0.06, frame ); s.angle( [ 0, top + 0.04, - z ], [ 0, top + 0.04, z ], 0.07, 0.07, frame ); for ( const e of [ - 1, 1 ] ) for ( const x of [ - 0.42, 0.42 ] ) s.angle( [ x, 0.05, e * ( z + 0.01 ) ], [ x, 1.95, e * ( z + 0.01 ) ], 0.05, 0.05, frame ); }
		s.own = false;

	},
	// A washing line between two posts, and what's on it.
	line( s, fine ) {

		s.own = true;
		for ( const x of [ - 2.1, 2.1 ] ) { s.angle( [ x, 0, 0 ], [ x, 2, 0 ], 0.08, 0.08, STEEL ); s.bar( [ x, 1.95, - 0.6 ], [ x, 1.95, 0.6 ], 0.06, 0.06, STEEL ); }
		if ( fine ) for ( const z of [ - 0.5, 0, 0.5 ] ) s.angle( [ - 2.1, 1.97, z ], [ 2.1, 1.97, z ], 0.012, 0.012, 0xd8d8d4 );
		// (A shirt's its body and two sleeves; sheets and towels hang a little off the straight.)
		for ( const [ x, w, h, z, hex, shirt ] of [ [ - 1.5, 0.95, 1.1, - 0.5, 0xf2f0e6 ], [ - 0.45, 0.5, 0.65, - 0.5, 0x4f7fc0, 1 ], [ 0.35, 0.5, 0.65, - 0.5, 0xc9536b, 1 ], [ 1.3, 0.8, 0.9, - 0.5, 0xdfe7ea ], [ - 1.1, 0.5, 0.65, 0.5, 0x3d4d5c, 1 ], [ - 0.1, 0.6, 0.85, 0.5, 0xe5c04b ], [ 0.9, 0.5, 0.65, 0.5, 0x6f9a6b, 1 ] ] ) { const d = w / 2; s.face( [ [ x - d, 1.95, z ], [ x + d, 1.95, z ], [ x + d * 0.94, 1.95 - h, z + 0.07 ], [ x - d * 0.96, 1.95 - h, z + 0.05 ] ], hex, 0.2 ); if ( shirt && fine ) for ( const e of [ - 1, 1 ] ) s.face( [ [ x + e * d, 1.95, z ], [ x + e * ( d + 0.2 ), 1.68, z + 0.03 ], [ x + e * ( d + 0.08 ), 1.58, z + 0.03 ], [ x + e * d, 1.72, z + 0.01 ] ], hex, 0.2 ); }
		s.own = false;

	},
	// The barbecue, and a table under a parasol with its chairs.
	patio( s, fine ) {

		s.own = true;
		s.turned( 0, 0, [ [ 0.62, 0.72 ], [ 0.62, 0.75 ], [ 0, 0.755 ] ], 0xd9dbd8, { sides: fine ? 12 : 8 } ); s.angle( [ 0, 0, 0 ], [ 0, 2.5, 0 ], 0.06, 0.06, 0xdadada ); s.turned( 0, 0, [ [ 0.3, 0 ], [ 0.26, 0.08 ], [ 0, 0.1 ] ], 0x4a4d50, { sides: 8 } );
		for ( const a of [ 0.8, 2.37, 3.94, 5.5 ] ) { const x = Math.sin( a ) * 1.05, z = Math.cos( a ) * 1.05; s.face( [ [ x - 0.22, 0.45, z - 0.22 ], [ x + 0.22, 0.45, z - 0.22 ], [ x + 0.22, 0.45, z + 0.22 ], [ x - 0.22, 0.45, z + 0.22 ] ], 0x55595c, 0, [ 0, 1, 0 ] ); const o = [ Math.sin( a ), Math.cos( a ) ], t = [ o[ 1 ], - o[ 0 ] ], b = k => [ x + o[ 0 ] * 0.24 + t[ 0 ] * k, z + o[ 1 ] * 0.24 + t[ 1 ] * k ]; s.face( [ [ b( - 0.23 )[ 0 ], 0.45, b( - 0.23 )[ 1 ] ], [ b( 0.23 )[ 0 ], 0.45, b( 0.23 )[ 1 ] ], [ b( 0.21 )[ 0 ] + o[ 0 ] * 0.1, 0.95, b( 0.21 )[ 1 ] + o[ 1 ] * 0.1 ], [ b( - 0.21 )[ 0 ] + o[ 0 ] * 0.1, 0.95, b( - 0.21 )[ 1 ] + o[ 1 ] * 0.1 ] ], 0x6a6f72 ); if ( fine ) for ( const k of [ - 0.2, 0.2 ] ) for ( const m of [ - 0.2, 0.2 ] ) s.angle( [ x + k, 0, z + m ], [ x + k, 0.45, z + m ], 0.03, 0.03, 0x55595c ); }
		if ( fine ) {

			// (A lid, a body, a shelf each side and a cupboard under.)
			const x = 2.3; s.block( x - 0.4, x + 0.4, 0.1, 0.75, - 0.26, 0.26, 0x3a3d40, { sides: 'lrtnf' } ); s.block( x - 0.75, x + 0.75, 0.82, 0.86, - 0.25, 0.25, 0x8f9497, { sides: 'lrtbnf' } );
			for ( let k = 0; k < 4; k ++ ) { const a = k / 4 * Math.PI, b = ( k + 1 ) / 4 * Math.PI; s.face( [ [ x - 0.42, 0.86 + Math.sin( a ) * 0.3, - Math.cos( a ) * 0.28 ], [ x + 0.42, 0.86 + Math.sin( a ) * 0.3, - Math.cos( a ) * 0.28 ], [ x + 0.42, 0.86 + Math.sin( b ) * 0.3, - Math.cos( b ) * 0.28 ], [ x - 0.42, 0.86 + Math.sin( b ) * 0.3, - Math.cos( b ) * 0.28 ] ], 0x232527, 0, [ 0, Math.sin( ( a + b ) / 2 ), - Math.cos( ( a + b ) / 2 ) ] ); }
			for ( const e of [ - 0.42, 0.42 ] ) s.face( [ [ x + e, 0.86, - 0.28 ], [ x + e, 0.86, 0.28 ], [ x + e, 1.07, 0.2 ], [ x + e, 1.16, 0 ], [ x + e, 1.07, - 0.2 ] ], 0x232527, 0, [ e, 0, 0 ] ); s.bar( [ x - 0.3, 1, 0.3 ], [ x + 0.3, 1, 0.3 ], 0.03, 0.03, STEEL );

		}
		s.own = false;
		const n = fine ? 8 : 6, low = ring( 1.4, 2.1, n ), hem = ring( 1.4, 1.95, n );
		for ( let i = 0; i < n; i ++ ) { const j = ( i + 1 ) % n, t = ( i + 0.5 ) / n * Math.PI * 2; s.face( [ low[ i ], low[ j ], [ 0, 2.62, 0 ] ], i % 2 && fine ? 0xe8e8e8 : WHITE, 0, [ Math.sin( t ) * 0.5, 1, Math.cos( t ) * 0.5 ] ); s.face( [ hem[ i ], hem[ j ], low[ j ], low[ i ] ], 0xdddddd, 0, [ Math.sin( t ), 0, Math.cos( t ) ] ); }

	},
	// A garden shed: boards, a pitched roof, two doors and a window.
	shed( s, fine ) {

		const w = 1.35, z = 1.1, y = 1.95, top = 2.6;
		s.block( - w, w, 0.06, y, - z, z, WHITE, { sides: 'lrnf', stone: 0.5 } );
		for ( const x of [ - 1, 1 ] ) s.face( [ [ x * w, y, - z ], [ x * w, y, z ], [ x * w, top, 0 ] ], WHITE, 0.5, [ x, 0, 0 ] );
		s.own = true;
		for ( const e of [ - 1, 1 ] ) s.face( [ [ - w - 0.15, y - 0.1, e * ( z + 0.17 ) ], [ w + 0.15, y - 0.1, e * ( z + 0.17 ) ], [ w + 0.15, top + 0.03, 0 ], [ - w - 0.15, top + 0.03, 0 ] ], 0x55565a, 0.6, [ 0, z, e * ( top - y ) ] );
		if ( fine ) {

			for ( const x of [ - 0.62, 0, 0.6 ] ) s.block( x, x + 0.04, 0.1, 1.85, z, z + 0.02, PALE, { sides: 'lrf' } ); s.block( - 0.62, 0.64, 1.83, 1.9, z, z + 0.025, PALE ); for ( const y of [ 0.45, 1.45 ] ) s.block( - 0.58, 0.6, y, y + 0.08, z, z + 0.015, PALE, { sides: 'tbf' } );
			for ( const x of [ - w, w - 0.07 ] ) for ( const e of [ - 1, 1 ] ) s.block( x - 0.01, x + 0.08, 0.05, y, e > 0 ? z - 0.02 : - z - 0.02, e > 0 ? z + 0.02 : - z + 0.02, PALE, { sides: 'lrnf' } );
			s.block( w, w + 0.02, 1.1, 1.65, - 0.3, 0.3, PALE, { sides: 'rtbnf' } ); s.block( w + 0.02, w + 0.025, 1.15, 1.6, - 0.25, 0.25, GLASS, { sides: 'r' } );

		}
		s.own = false;
		if ( fine ) for ( let k = 1; k < 9; k ++ ) s.block( - w - 0.008, w + 0.008, 0.06 + k * 0.21, 0.075 + k * 0.21, - z - 0.008, z + 0.008, 0xa8a8a8, { sides: 'lrnf' } );

	},
	// A hot tub with its cover folded half back, and steps.
	tub( s, fine ) {

		s.own = true;
		s.block( - 1.05, 1.05, 0, 0.85, - 1.05, 1.05, 0x7b5a40, { sides: 'lrnf', stone: 0.4 } ); s.block( - 1.08, 1.08, 0.85, 0.92, - 1.08, 1.08, 0xdfe2e0, { sides: 'lrnft' } );
		s.face( [ [ - 0.9, 0.925, 0 ], [ - 0.9, 0.925, 0.9 ], [ 0.9, 0.925, 0.9 ], [ 0.9, 0.925, 0 ] ], 0x55b6cf, 0, [ 0, 1, 0 ] );
		s.block( - 0.6, 0.6, 0, 0.4, 1.05, 1.5, 0x6b4d37, { sides: 'lrtf', stone: 0.4 } );
		if ( fine ) for ( let k = 1; k < 12; k ++ ) for ( const e of [ - 1, 1 ] ) { const x = - 1.05 + k * 0.175; s.block( x - 0.008, x + 0.008, 0, 0.85, e > 0 ? 1.05 : - 1.06, e > 0 ? 1.06 : - 1.05, 0x4b3526, { sides: 'nf' } ); s.block( e > 0 ? 1.05 : - 1.06, e > 0 ? 1.06 : - 1.05, 0, 0.85, x - 0.008, x + 0.008, 0x4b3526, { sides: 'lr' } ); }
		s.own = false;
		for ( const k of [ 0, 1 ] ) s.block( - 1.06, 1.06, 0.93 + k * 0.11, 1.03 + k * 0.11, - 1.06, 0, WHITE, { sides: 'lrtnf' } );

	},
	// A cedar gazebo with an eight-sided roof, rails between its posts.
	gazebo( s, fine ) {

		const n = 8, posts = ring( 1.6, 0, n, 0.5 ), eave = ring( 1.95, 2.25, n, 0.5 );
		s.own = true;
		s.turned( 0, 0, [ [ 1.75, 0 ], [ 1.75, 0.2 ], [ 0, 0.21 ] ], 0x9a744a, { sides: n, stone: 0.5 } );
		for ( const [ i, p ] of posts.entries() ) { s.angle( p, [ p[ 0 ], 2.3, p[ 2 ] ], 0.11, 0.11, CEDAR ); const o = posts[ ( i + 1 ) % n ]; if ( i !== 7 ) { s.bar( [ p[ 0 ], 1.05, p[ 2 ] ], [ o[ 0 ], 1.05, o[ 2 ] ], 0.08, 0.05, CEDAR ); if ( fine ) { s.angle( [ p[ 0 ], 0.35, p[ 2 ] ], [ o[ 0 ], 0.35, o[ 2 ] ], 0.05, 0.05, CEDAR ); for ( let k = 1; k < 7; k ++ ) { const x = p[ 0 ] + ( o[ 0 ] - p[ 0 ] ) * k / 7, z = p[ 2 ] + ( o[ 2 ] - p[ 2 ] ) * k / 7; s.angle( [ x, 0.35, z ], [ x, 1.05, z ], 0.03, 0.03, CEDAR ); } } } if ( fine ) s.bar( [ p[ 0 ], 2.2, p[ 2 ] ], [ o[ 0 ], 2.2, o[ 2 ] ], 0.07, 0.16, CEDAR ); }
		s.turned( 0, 0, [ [ 0.06, 3.2 ], [ 0.11, 3.32 ], [ 0, 3.45 ] ], CEDAR, { sides: 6 } );
		s.own = false;
		for ( let i = 0; i < n; i ++ ) { const t = ( i + 1 ) / n * Math.PI * 2; s.face( [ eave[ i ], eave[ ( i + 1 ) % n ], [ 0, 3.25, 0 ] ], WHITE, 0.6, [ Math.sin( t ) * 0.6, 1, Math.cos( t ) * 0.6 ] ); }

	},
	// Firewood split and stacked under a bit of roof.
	wood( s, fine ) {

		s.own = true;
		for ( const x of [ - 1.25, 1.25 ] ) { s.angle( [ x, 0, 0.3 ], [ x, 1.75, 0.3 ], 0.08, 0.08, WOOD ); s.angle( [ x, 0, - 0.3 ], [ x, 1.55, - 0.3 ], 0.08, 0.08, WOOD ); }
		s.face( [ [ - 1.5, 1.78, 0.5 ], [ 1.5, 1.78, 0.5 ], [ 1.5, 1.52, - 0.5 ], [ - 1.5, 1.52, - 0.5 ] ], 0x5a5d60, 0.5, [ 0, 1, 0 ] ); s.block( - 1.2, 1.2, 0.1, 1.3, - 0.24, 0.22, 0x8a6a48, { sides: 'lrtnf', stone: 0.8 } );
		if ( fine ) for ( let r = 0; r < 8; r ++ ) for ( let k = 0; k < 14; k ++ ) { const v = Math.abs( Math.sin( r * 12.9 + k * 78.2 ) * 437.5 ) % 1, x = - 1.14 + k * 0.175 + ( r % 2 ) * 0.05, y = 0.18 + r * 0.147, q = 0.075 + v * 0.015, hex = [ 0xc9a06c, 0xb98a56, 0xd8b583, 0xa87848 ][ Math.floor( v * 4 ) ]; s.face( v < 0.5 ? [ [ x - q, y - q, 0.24 + v * 0.04 ], [ x + q, y - q * 0.7, 0.24 + v * 0.04 ], [ x, y + q, 0.24 + v * 0.04 ] ] : [ [ x - q, y, 0.24 + v * 0.04 ], [ x, y - q, 0.24 + v * 0.04 ], [ x + q, y, 0.24 + v * 0.04 ], [ x, y + q, 0.24 + v * 0.04 ] ], hex, 0, [ 0, 0.2, 1 ] ); }
		s.own = false;

	},
	// A basketball hoop on a stand, facing down the drive (+z).
	hoop( s, fine ) {

		s.own = true;
		s.block( - 0.4, 0.4, 0, 0.18, - 1, - 0.1, 0x2b2d30, { sides: 'lrtnf' } ); s.bar( [ 0, 0.15, - 0.5 ], [ 0, 3.1, - 0.35 ], 0.1, 0.1, BLACK ); for ( const y of [ 2.9, 3.35 ] ) s.angle( [ 0, y - 0.25, - 0.37 ], [ 0, y, 0.1 ], 0.05, 0.05, BLACK );
		s.block( - 0.66, 0.66, 2.9, 3.75, 0.1, 0.14, 0xe9eef0, { sides: 'lrtbnf' } );
		if ( fine ) { for ( const [ x0, x1, y0, y1 ] of [ [ - 0.66, 0.66, 2.9, 2.95 ], [ - 0.66, 0.66, 3.7, 3.75 ], [ - 0.66, - 0.61, 2.9, 3.75 ], [ 0.61, 0.66, 2.9, 3.75 ], [ - 0.3, 0.3, 3.4, 3.44 ], [ - 0.3, 0.3, 3.02, 3.06 ], [ - 0.3, - 0.26, 3.02, 3.44 ], [ 0.26, 0.3, 3.02, 3.44 ] ] ) s.face( [ [ x0, y0, 0.145 ], [ x1, y0, 0.145 ], [ x1, y1, 0.145 ], [ x0, y1, 0.145 ] ], 0xb5301f, 0, [ 0, 0, 1 ] ); }
		const n = fine ? 10 : 6, rim = ring( 0.23, 3.05, n ).map( ( [ x, y, z ] ) => [ x, y, z + 0.42 ] ), net = ring( 0.13, 2.62, n, 0.5 ).map( ( [ x, y, z ] ) => [ x, y, z + 0.42 ] );
		for ( let i = 0; i < n; i ++ ) { s.angle( rim[ i ], rim[ ( i + 1 ) % n ], 0.03, 0.03, 0xe2581e ); if ( fine ) { s.angle( rim[ i ], net[ i ], 0.012, 0.012, 0xf0f0ec ); s.angle( rim[ ( i + 1 ) % n ], net[ i ], 0.012, 0.012, 0xf0f0ec ); } }
		for ( const x of [ - 0.3, 0.3 ] ) if ( fine ) wheel( s, x, 0.1, - 0.05, 0.1, 0.05, 6 );
		s.own = false;

	},
	// A runabout on its trailer, bow to +z.
	boat( s, fine ) {

		const cut = [ [ - 2.5, 0.98, 0.72 ], [ - 1, 1.02, 0.7 ], [ 0.6, 0.98, 0.72 ], [ 1.7, 0.66, 0.84 ], [ 2.5, 0.1, 1.15 ] ], keel = k => cut[ k ][ 2 ] - 0.1, rail = k => 1.42 + k * 0.045;
		// (A cut across it: keel, chine, gunwale.)
		const at = ( k, x ) => { const [ z, w ] = cut[ k ]; return [ [ 0, keel( k ), z ], [ x * w * 0.82, keel( k ) + 0.22, z ], [ x * w, rail( k ), z ] ]; };
		for ( const x of [ - 1, 1 ] ) for ( let k = 0; k + 1 < cut.length; k ++ ) { const a = at( k, x ), b = at( k + 1, x ); s.face( [ a[ 1 ], b[ 1 ], b[ 2 ], a[ 2 ] ], WHITE, 0, [ x, - 0.1, k > 1 ? 0.5 : 0 ] ); s.own = true; s.face( [ a[ 0 ], b[ 0 ], b[ 1 ], a[ 1 ] ], 0xe4e5e2, 0, [ x * 0.5, - 1, 0 ] ); const up = p => [ p[ 0 ] * 1.012, p[ 1 ], p[ 2 ] ], low = ( p, q ) => p.map( ( v, i ) => v + ( q[ i ] - v ) * 0.25 ); if ( fine ) s.face( [ up( low( a[ 2 ], a[ 1 ] ) ), up( low( b[ 2 ], b[ 1 ] ) ), up( b[ 2 ] ), up( a[ 2 ] ) ], 0xf2f2ee, 0, [ x, 0, 0 ] ); s.own = false; }
		s.face( [ at( 0, - 1 )[ 2 ], at( 0, - 1 )[ 1 ], at( 0, 1 )[ 0 ], at( 0, 1 )[ 1 ], at( 0, 1 )[ 2 ] ], WHITE, 0, [ 0, 0, - 1 ] );
		s.own = true;
		// (Foredeck, the well with its floor and seats, the screen; the engine on the stern.)
		for ( let k = 2; k + 1 < cut.length; k ++ ) s.face( [ at( k, - 1 )[ 2 ], at( k, 1 )[ 2 ], at( k + 1, 1 )[ 2 ], at( k + 1, - 1 )[ 2 ] ], 0xeeeee9, 0, [ 0, 1, 0 ] );
		for ( const k of [ 0, 1 ] ) s.face( [ at( k, - 1 )[ 2 ], at( k, 1 )[ 2 ], at( k + 1, 1 )[ 2 ], at( k + 1, - 1 )[ 2 ] ].map( p => [ p[ 0 ] * 0.92, p[ 1 ] - 0.3, p[ 2 ] ] ), 0x8f8a80, 0, [ 0, 1, 0 ] );
		s.block( - 0.8, 0.8, 1.15, 1.6, - 2.3, - 1.9, 0xded6c4, { sides: 'lrtnf' } ); for ( const x of [ - 0.45, 0.45 ] ) s.block( x - 0.24, x + 0.24, 1.15, 1.85, - 0.6, - 0.35, 0xded6c4, { sides: 'lrtnf' } );
		s.face( [ [ - 0.9, 1.5, 0.55 ], [ 0.9, 1.5, 0.55 ], [ 0.75, 1.98, 0.12 ], [ - 0.75, 1.98, 0.12 ] ], 0x7e98a3, 0, [ 0, 0.5, 1 ] );
		s.block( - 0.2, 0.2, 1.45, 2, - 2.95, - 2.52, 0x1f2124, { sides: 'lrtbnf' } ); s.block( - 0.09, 0.09, 0.55, 1.45, - 2.8, - 2.6, 0x2b2d30, { sides: 'lrnf' } );
		for ( const x of [ - 1, 1 ] ) { s.bar( [ x * 0.75, 0.5, - 2.5 ], [ x * 0.75, 0.5, 1.2 ], 0.07, 0.1, STEEL ); s.bar( [ x * 0.75, 0.5, 1.2 ], [ 0, 0.5, 2.9 ], 0.07, 0.1, STEEL ); wheel( s, x * 1, 0.33, - 0.9, 0.33, 0.2, fine ? 10 : 6 ); s.block( x * 1 - 0.13, x * 1 + 0.13, 0.7, 0.74, - 1.3, - 0.5, 0x2b2d30, { sides: 'lrtnf' } ); }
		s.bar( [ 0, 0.5, 2.9 ], [ 0, 0.5, 3.6 ], 0.08, 0.1, STEEL ); s.angle( [ 0, 0, 3.3 ], [ 0, 0.75, 3.3 ], 0.07, 0.07, STEEL ); s.angle( [ 0, 0.5, 2.75 ], [ 0, 1.25, 2.6 ], 0.07, 0.07, STEEL ); for ( const z of [ - 2.4, - 0.9, 0.8 ] ) s.bar( [ - 0.75, 0.5, z ], [ 0.75, 0.5, z ], 0.07, 0.08, STEEL );
		s.own = false;

	},
	// A travel trailer, its hitch to +z: rounded at the nose, a stripe, door, awning rolled up, windows.
	camper( s, fine ) {

		const w = 1.15, y0 = 0.55, y1 = 2.75, side = [ [ - 2.7, y0 + 0.2 ], [ - 2.5, y0 ], [ 2.1, y0 ], [ 2.6, 1.15 ], [ 2.5, 2.25 ], [ 2, y1 ], [ - 2.4, y1 ], [ - 2.7, y1 - 0.3 ] ];
		for ( const x of [ - 1, 1 ] ) s.face( side.map( ( [ z, y ] ) => [ x * w, y, z ] ), WHITE, 0.15, [ x, 0, 0 ] );
		for ( let k = 0; k < side.length; k ++ ) { const [ a, b ] = side[ k ], [ c, d ] = side[ ( k + 1 ) % side.length ]; s.face( [ [ - w, b, a ], [ w, b, a ], [ w, d, c ], [ - w, d, c ] ], k === 5 ? 0xe6e6e2 : WHITE, 0.15, [ 0, a - c, c - a ? d - b + ( k === 5 ? 1 : 0 ) : d - b ].map( ( v, i ) => i === 1 ? ( k === 1 ? - 1 : k === 5 ? 1 : k === 4 || k === 6 ? 0.7 : 0 ) : i === 2 ? ( k === 2 || k === 3 || k === 4 ? 1 : k === 0 || k === 7 || k === 6 ? - 1 : 0 ) : 0 ) ); }
		s.own = true;
		for ( const x of [ - 1, 1 ] ) {

			const on = ( z0, z1, a, b, hex, out = 0.012 ) => s.face( [ [ x * ( w + out ), a, z0 ], [ x * ( w + out ), a, z1 ], [ x * ( w + out ), b, z1 ], [ x * ( w + out ), b, z0 ] ], hex, 0, [ x, 0, 0 ] );
			on( - 2.68, 2.5, 1.18, 1.32, 0x5c6f7d ); if ( fine ) on( - 2.68, 2.5, 1.08, 1.13, 0xb7652f );
			for ( const [ a, b ] of x > 0 ? [ [ - 2.2, - 1.2 ], [ 1, 1.9 ] ] : [ [ - 2.1, - 1.3 ], [ - 0.3, 1 ] ] ) { on( a, b, 1.6, 2.2, 0xd6d8d6 ); on( a + 0.05, b - 0.05, 1.65, 2.15, GLASS, 0.018 ); }
			if ( x > 0 ) { on( - 0.35, 0.35, 0.65, 2.45, 0xd6d8d6, 0.018 ); on( - 0.3, 0.3, 0.7, 2.4, 0xeeeeea, 0.024 ); on( - 0.18, 0.18, 1.7, 2.15, GLASS, 0.03 ); if ( fine ) { s.bar( [ w + 0.06, 2.62, - 2.3 ], [ w + 0.06, 2.62, 1.8 ], 0.1, 0.1, 0x47667a ); s.block( w, w + 0.3, 0.3, 0.34, - 0.28, 0.28, STEEL ); } }
			wheel( s, x * ( w - 0.12 ), 0.34, - 0.35, 0.34, 0.2, fine ? 10 : 6 ); on( - 0.78, 0.08, y0, 0.78, 0x2a2c2e, 0.006 );

		}
		s.face( [ [ - 0.75, 1.5, 2.585 ], [ 0.75, 1.5, 2.585 ], [ 0.75, 2.1, 2.53 ], [ - 0.75, 2.1, 2.53 ] ], GLASS, 0, [ 0, 0.1, 1 ] );
		s.block( - 0.6, 0.6, 1.6, 2.2, - 2.715, - 2.7, GLASS, { sides: 'n' } ); for ( const x of [ - 0.9, 0.9 ] ) s.block( x - 0.08, x + 0.08, 0.85, 1.05, - 2.72, - 2.7, 0xb3221d, { sides: 'n' } );
		for ( const x of [ - 1, 1 ] ) s.bar( [ x * 0.8, 0.5, 2.1 ], [ 0, 0.5, 3.4 ], 0.08, 0.1, BLACK ); s.angle( [ 0, 0, 3.2 ], [ 0, 0.75, 3.2 ], 0.08, 0.08, STEEL );
		for ( const x of [ - 0.17, 0.17 ] ) s.turned( x, 2.85, [ [ 0.15, 0.5 ], [ 0.15, 0.95 ], [ 0.06, 1.08 ], [ 0, 1.1 ] ], 0xe9e9e5, { sides: fine ? 8 : 5 } );
		if ( fine ) s.block( - 0.35, 0.35, y1, y1 + 0.22, - 0.6, 0.3, 0xe2e2de );
		s.own = false;

	},
	// Three carts in a row: trash, recycling, food scraps.
	carts( s, fine ) {

		s.own = true;
		for ( const [ x, hex, k ] of [ [ - 0.72, 0x3a3f43, 1 ], [ 0, 0x24558f, 1 ], [ 0.66, 0x3b6b3c, 0.86 ] ] ) {

			const w = 0.29 * k, y = 0.98 * k, a = [ [ - w * 0.8, - 0.26 * k ], [ w * 0.8, - 0.26 * k ], [ w * 0.8, 0.24 * k ], [ - w * 0.8, 0.24 * k ] ], b = [ [ - w, - 0.34 * k ], [ w, - 0.34 * k ], [ w, 0.34 * k ], [ - w, 0.34 * k ] ];
			for ( let i = 0; i < 4; i ++ ) { const j = ( i + 1 ) % 4; s.face( [ [ x + a[ i ][ 0 ], 0.06, a[ i ][ 1 ] ], [ x + a[ j ][ 0 ], 0.06, a[ j ][ 1 ] ], [ x + b[ j ][ 0 ], y, b[ j ][ 1 ] ], [ x + b[ i ][ 0 ], y, b[ i ][ 1 ] ] ], hex, 0.2, [ [ 0, 0, - 1 ], [ 1, 0, 0 ], [ 0, 0, 1 ], [ - 1, 0, 0 ] ][ i ] ); }
			s.block( x - w - 0.02, x + w + 0.02, y, y + 0.05, - 0.37 * k, 0.38 * k, hex, { sides: 'lrtnf', stone: 0.2 } );
			if ( fine ) { s.face( [ [ x - w, y + 0.051, - 0.3 ], [ x + w, y + 0.051, - 0.3 ], [ x + w * 0.9, y + 0.1, - 0.02 ], [ x - w * 0.9, y + 0.1, - 0.02 ] ], hex, 0, [ 0, 1, - 0.2 ] ); s.bar( [ x - w, y - 0.03, - 0.42 * k ], [ x + w, y - 0.03, - 0.42 * k ], 0.03, 0.03, BLACK ); for ( const e of [ - 1, 1 ] ) wheel( s, x + e * w * 0.95, 0.12, - 0.3 * k, 0.12, 0.05, 8 ); s.face( [ [ x - 0.12, 0.55, 0.325 * k ], [ x + 0.12, 0.55, 0.325 * k ], [ x + 0.12, 0.75, 0.335 * k ], [ x - 0.12, 0.75, 0.335 * k ] ], 0xe6e6e2, 0, [ 0, 0, 1 ] ); }

		}
		s.own = false;

	},
};
const PAINT = {
	trampoline: [ 0x2f6fb5, 0x2f8f5a, 0x35383b, 0x2f6fb5 ], swings: [ 0xd94f3c, 0xf0c93c, 0x3f8a55, 0x2f6fb5 ], pool: [ 0xdfe3e2, 0x6d8c9e, 0xb9ab92 ], table: [ 0xa9814f, 0x8f8b82, 0x7a5a3c, 0x9c5a44 ],
	fire: [ 0x8a5a3a, 0xe9e7e0, 0x4f7a5f, 0xb5523f, 0x3f5f8a ], patio: [ 0xb5483a, 0xd9cdb0, 0x2f5f76, 0x4d7a55, 0xe0ddd4 ], shed: [ 0x8a6b4a, 0x8d9b86, 0x9c5a4a, 0xc4c1b6, 0x6d7d88, 0xb59a6e ],
	tub: [ 0x5c4a3e, 0x6f7376, 0x3f4a50 ], gazebo: [ 0x5d5f62, 0x6e5644, 0x54665a ], boat: [ 0x2b4f86, 0xe8e8e4, 0xa82f2a, 0x1f2a36, 0x3f7f8c ], camper: [ 0xf0efea, 0xe5dfd0, 0xf0efea ],
};
// Where houses have a drive with room for a hoop, a boat or a camper by it: North America, Australia and New Zealand.
export const hasDrives = ( [ lat, lon ] ) => lat > 14 && lon < - 50 || lat < - 10 && lon > 110;
export const HOME_THINGS = Object.keys( MAKE );

let kit = null;
/** @returns { kind: { near, far, triangles: [ near, far ] } } */
export const homeShapes = () => kit ??= Object.fromEntries( Object.entries( MAKE ).map( ( [ kind, make ] ) => {

	const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); make( s, fine ); return s; } );
	return [ kind, { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } ];

} ) );

/** @param homes district.js's: [ kind, e, n, y, heading, luck (0 to 1) ]. @returns (a part at a time) { group, count, update( camera ) }, or null */
export function* homeYardParts( homes ) {

	if ( ! homes?.length ) return null;
	const group = new Group(), cells = [], shapes = homeShapes(), count = {};
	group.name = 'home yards';
	for ( const kind of HOME_THINGS ) {

		const some = homes.filter( one => one[ 0 ] === kind );
		if ( ! some.length ) continue;
		count[ kind ] = some.length;
		const copies = new FrontCopies( shapes[ kind ].near, { plain: shapes[ kind ].far, near: NEAR, smash: `home-${ kind }` } ), paint = PAINT[ kind ] ?? [ WHITE ];
		for ( const [ , e, n, y, heading, luck ] of some ) copies.add( e, y, n, heading, 0, 1, 1, 1, paint[ Math.floor( luck * paint.length ) ] );
		yield* copies.building( group, cells, 'near', SEEN );

	}
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	return { group, count, update( camera ) { showCells( cells, camera ); } };

}
