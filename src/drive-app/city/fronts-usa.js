import { Color } from 'three';
import { BLADES, blade, BOARDS, board, BOX, square, SQUARES, tube } from './usa-signs.js';

// What Chicago's, Los Angeles's and Las Vegas's street fronts are built with (fronts-chicago.js, fronts-losangeles.js, fronts-vegas.js):
// a wall's own axes, slabs and blocks standing out of it, signs flat on it and standing out from it, its parts one by one
// with each ground floor on the ground there, and the garden between it and the sidewalk.

export const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
export const LIT = new Color( 1, 1, 1 ), WHITE = new Color( '#f3f0e8' ), CASE = new Color( '#3a3a3c' ), PAVED = new Color( '#b4afa5' ), IRON = new Color( '#1f2022' );
export const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;
const FOUNDATION = new Color( '#a59f94' ), shade = new Color();

// ctx, a, b, street: as fronts.js's raiseFront. dressing: the style with the city's shopfronts in it; part: how wide its parts are, about (m).
export function wallOf( ctx, a, b, street, { dressing, part } ) {

	const { walls, plain, signs, kit, name, tint, at, foot, floors, storey, eave, seed, index, facade } = ctx;
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const n = Math.max( 1, Math.round( L / part ) ), W = L / n;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const high = ( u, out = 0 ) => at( a.x + ux * u + nx * out, a.y + uy * u + ny * out );
	const own = kit.base( name ), trim = kit.base( dressing );
	const tile = ( left, column, base = trim, whose = seed ) => [ base + 256 * Math.max( 1, Math.min( 250, left ) ), whose % 997, column ];
	const slope = ( u0, o0, u1, o1, y0, y1, cells, wears, colour = tint ) => walls.slab( spot( u0, o0, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o0, y1 ), colour, cells, wears );
	const face = ( u0, u1, y0, y1, cells, wears, out = 0, colour = tint ) => slope( u0, out, u1, out, y0, y1, cells, wears, colour );
	const cells = ( k, v0, v1 ) => [ [ k, v0 ], [ k + 1, v0 ], [ k + 1, v1 ], [ k, v1 ] ];
	// Plain: a flat piece from [ u0, o0 ] to [ u1, o1 ]; a level one; and a block standing out of the wall.
	const flat = ( u0, o0, u1, o1, y0, y1, colour ) => plain.slab( spot( u0, o0, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o0, y1 ), colour );
	const level = ( u0, u1, o0, o1, y, colour ) => plain.slab( spot( u0, o1, y ), spot( u1, o1, y ), spot( u1, o0, y ), spot( u0, o0, y ), colour );
	const block = ( u0, u1, o0, o1, y0, y1, colour, under = true ) => {

		flat( u0, o1, u1, o1, y0, y1, colour );
		flat( u0, o0, u0, o1, y0, y1, colour );
		flat( u1, o1, u1, o0, y0, y1, colour );
		level( u0, u1, o0, o1, y1, colour );
		if ( under ) plain.slab( spot( u0, o0, y0 ), spot( u1, o0, y0 ), spot( u1, o1, y0 ), spot( u0, o1, y0 ), colour );

	};
	const print = ( p, q, r, s, [ s0, t0, s1, t1 ] ) => signs.quad( p, q, r, s, [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );
	const sheet = ( u0, u1, y0, y1, out, box ) => print( spot( u0, out, y0 ), spot( u1, out, y0 ), spot( u1, out, y1 ), spot( u0, out, y1 ), box );

	const it = {
		...ctx, street, L, n, W, spot, high, own, trim, tile, slope, face, cells, flat, level, block, sheet, print, signs, ends: { a, b, ux, uy, nx, ny },
		// Its parts, one by one: each one's ground floor stands on the ground there. ground( k, left, whose ) says what tile that is ( or null to
		// leave it open ); over( part ) what's done above it ( true: it's drawn all of it ). Gives { k, u0, u1, mid, g, low, first, left } each.
		parts( ground, over = () => false ) {

			const all = [];
			for ( let k = 0; k < n; k ++ ) {

				const u0 = k * W, u1 = u0 + W, mid = ( u0 + u1 ) / 2, g0 = high( u0 ), g1 = high( u1 );
				let g = Math.max( g0, g1, high( mid ) ) - 0.06;
				const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
				g = Math.min( g, first - storey * 0.5 );
				const one = { k, u0, u1, mid, g, low: Math.min( g0, g1 ), first, left };
				all.push( one );
				const wears = ground( k, left, seed + k * 131, one );
				if ( wears ) face( u0, u1, g, first, cells( k, 0, 1 ), wears );
				flat( u0, 0, u1, 0, one.low - 1.5, g, shade.copy( tint ).lerp( FOUNDATION, 0.7 ).clone() );
				if ( over( one ) ) continue;
				if ( eave > first + 0.02 ) face( u0, u1, first, eave, left > 1 ? cells( k, 1, left ) : [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, left ], [ k, left ] ], facade( left ) );

			}
			it.first = Math.max( ...all.map( p => p.first ) ), it.ground = Math.max( ...all.map( p => p.g ) );
			it.up = Math.max( 0, Math.round( ( eave - it.first ) / storey ) );
			return all;

		},
		// A board flat over a shop, with its box; which: its number, or any.
		board( mid, y, wide, out = 0.16, which = Math.floor( chance( index, mid * 1.7 + 21 ) * BOARDS ) ) {

			if ( ! signs || wide < 0.8 ) return;
			const h = wide / 4, u0 = mid - wide / 2, u1 = mid + wide / 2;
			sheet( u0, u1, y, y + h, out, board( which % BOARDS ) );
			signs.quad( spot( u0, out - 0.14, y + h ), spot( u0, out, y + h ), spot( u1, out, y + h ), spot( u1, out - 0.14, y + h ), BOX, CASE );
			for ( const u of [ u0, u1 ] ) signs.quad( spot( u, out - 0.14, y ), spot( u, out, y ), spot( u, out, y + h ), spot( u, out - 0.14, y + h ), BOX, CASE );

		},
		// An upright sign standing out from the wall, both its sides the same, `high` tall.
		blade( u, y, tall, near = 0.2, which = Math.floor( chance( index, u * 1.3 + 31 ) * BLADES ) ) {

			if ( ! signs || tall < 1 ) return;
			const w = tall / 4, o0 = near, o1 = near + w, t = 0.1, box = blade( which % BLADES );
			print( spot( u - t, o0, y ), spot( u - t, o1, y ), spot( u - t, o1, y + tall ), spot( u - t, o0, y + tall ), box );
			print( spot( u + t, o1, y ), spot( u + t, o0, y ), spot( u + t, o0, y + tall ), spot( u + t, o1, y + tall ), box );
			signs.quad( spot( u - t, o1, y ), spot( u + t, o1, y ), spot( u + t, o1, y + tall ), spot( u - t, o1, y + tall ), BOX, CASE );
			signs.quad( spot( u - t, o0, y ), spot( u + t, o0, y ), spot( u + t, o1, y ), spot( u - t, o1, y ), BOX, CASE );
			for ( const h of [ 0.2, 0.8 ] ) block( u - 0.04, u + 0.04, 0, near, y + tall * h, y + tall * h + 0.08, CASE );

		},
		// One of the square pictures over a stretch of wall, as much of it as fits: never stretched.
		picture( u0, u1, y0, y1, which, out = 0.05 ) {

			if ( ! signs ) return;
			const [ s0, t0, s1, t1 ] = square( ( which % SQUARES + SQUARES ) % SQUARES ), w = u1 - u0, h = y1 - y0, ds = ( s1 - s0 ) * Math.max( 0, 1 - w / h ) / 2, dt = ( t1 - t0 ) * Math.max( 0, 1 - h / w ) / 2;
			sheet( u0, u1, y0, y1, out, [ s0 + ds, t0 + dt, s1 - ds, t1 - dt ] );

		},
		// A line of light: along the wall, or up it.
		tube( u0, u1, y0, y1, out, colour ) { if ( signs ) sheet( u0, u1, y0, y1, out, tube( colour % 8 ) ); },
		// Steps up to a door, between two low walls.
		steps( mid, half, floor, low, run, colour, wall ) {

			const rise = floor - low, many = Math.max( 2, Math.round( rise / 0.19 ) ), landing = Math.min( 1, run * 0.25 ), go = ( run - landing ) / many;
			for ( let i = 0; i < many; i ++ ) {

				const o1 = run - i * go, o0 = i === many - 1 ? 0 : o1 - go, y1 = low + rise * ( i + 1 ) / many;
				flat( mid - half, o1, mid + half, o1, i ? y1 - rise / many : low - 0.4, y1, shade.copy( colour ).multiplyScalar( 0.8 ).clone() );
				level( mid - half, mid + half, o0, o1, y1, colour );

			}
			for ( const side of [ - 1, 1 ] ) {

				const i0 = mid + side * half, i1 = i0 + side * 0.28, y = low + rise + 0.12;
				block( Math.min( i0, i1 ), Math.max( i0, i1 ), 0, run * 0.55, low - 0.4, y, wall, false );
				block( Math.min( i0, i1 ), Math.max( i0, i1 ), run * 0.55, run + 0.1, low - 0.4, low + rise * 0.5 + 0.1, wall, false );

			}

		},
		// Between it and the sidewalk: paving from the doors out ( ways: [ from, to ] each ), and hedges along the rest, where it has a garden.
		yard( ways, hedged, tall = 0.6 ) {

			const laid = [], hedges = [], end = street.room + 0.5;
			if ( street.room < 0.9 || street.room > 14 ) return { laid, hedges };
			const parts = Math.max( 1, Math.round( end / 3 ) ), heading = Math.atan2( nx, ny ), on = ( u, o ) => [ a.x + ux * u + nx * o, a.y + uy * u + ny * o ];
			for ( const [ u0, u1 ] of ways ) {

				for ( let i = 0; i < parts; i ++ ) { const o0 = end * i / parts, o1 = end * ( i + 1 ) / parts, y = ( u, o ) => high( u, o ) + 0.07; plain.slab( spot( u0, o1, y( u0, o1 ) ), spot( u1, o1, y( u1, o1 ) ), spot( u1, o0, y( u1, o0 ) ), spot( u0, o0, y( u0, o0 ) ), PAVED ); }
				laid.push( [ ...on( ( u0 + u1 ) / 2, end / 2 ), heading, u1 - u0, end ] );

			}
			if ( ! hedged || TOUCH || street.room < 1.8 ) return { laid, hedges };
			let from = 0.15;
			const back = street.room - 0.35, deep = Math.min( back, 0.9 );
			for ( const [ u0, u1 ] of [ ...ways, [ L - 0.05, L ] ] ) {

				if ( u0 - 0.1 - from > 0.7 ) { const o = back - deep / 2, g = [ high( from, o ), high( u0, o ) ]; hedges.push( [ ...on( ( from + u0 - 0.1 ) / 2, o ), Math.min( ...g ), heading, deep, tall + Math.abs( g[ 0 ] - g[ 1 ] ), u0 - 0.1 - from ] ); }
				from = Math.max( from, u1 + 0.1 );

			}
			return { laid, hedges };

		},
	};
	return it;

}
