import { Color } from 'three';
import { BARS, strip } from './ironwork.js';

// What the street fronts built out from a wall are put together from (fronts-london.js, fronts-sydney.js): spots
// measured along the wall, out from it and up; pieces of a style's pictures; plain blocks; where the ground floor stands on
// sloping ground; and what more than one city has: iron railings on a stone kerb, round columns, chimney stacks.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const KERBSTONE = new Color( '#ded7c8' ), IRON = new Color( '#141618' ), POT = new Color( '#b0694a' ), DARK = new Color( '#4c4843' );
export const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;

/** ctx, a, b, street: fronts.js's raiseFront; and ctx.inside( e, n ): whether a spot is over the building, ctx.deep: how far through it is (m). */
export function frontTools( ctx, a, b, street ) {

	const { walls, plain, iron, kit, name, tint, at, foot, floors, storey, eave, seed, index, roof, turns = [ null, null ], inside = () => true, deep = 9 } = ctx;
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const high = ( u, o = 0 ) => at( a.x + ux * u + nx * o, a.y + uy * u + ny * o );
	const own = kit.base( name ), shade = new Color();
	const tile = ( n, column, base = own, whose = seed ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
	const face = ( u0, o0, u1, o1, y0, y1, cells, wears, colour = tint ) => walls.slab( spot( u0, o0, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o0, y1 ), colour, cells, wears );
	const cells = ( k, v0 = 0, v1 = 1, s = 0, t = 1 ) => [ [ k + s, v0 ], [ k + t, v0 ], [ k + t, v1 ], [ k + s, v1 ] ];
	const joined = turns.map( turn => turn !== null && Math.abs( turn ) < 1.9 ), grow = ( end, out ) => joined[ end ] ? out * Math.tan( turns[ end ] / 2 ) : 0;
	const room = street.room, shops = street.shop && storey > 2.4;

	// A block standing on the wall: `sides` says which of it is drawn (f front, b back, l, r ends, t top, u underneath).
	const block = ( u0, u1, o0, o1, y0, y1, colour, sides = 'flrt' ) => {

		if ( sides.includes( 'f' ) ) plain.slab( spot( u0, o1, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o1, y1 ), colour );
		if ( sides.includes( 'b' ) ) plain.slab( spot( u1, o0, y0 ), spot( u0, o0, y0 ), spot( u0, o0, y1 ), spot( u1, o0, y1 ), colour );
		if ( sides.includes( 'l' ) ) plain.slab( spot( u0, o0, y0 ), spot( u0, o1, y0 ), spot( u0, o1, y1 ), spot( u0, o0, y1 ), colour );
		if ( sides.includes( 'r' ) ) plain.slab( spot( u1, o1, y0 ), spot( u1, o0, y0 ), spot( u1, o0, y1 ), spot( u1, o1, y1 ), colour );
		if ( sides.includes( 't' ) ) plain.slab( spot( u0, o1, y1 ), spot( u1, o1, y1 ), spot( u1, o0, y1 ), spot( u0, o0, y1 ), colour );
		if ( sides.includes( 'u' ) ) plain.slab( spot( u0, o0, y0 ), spot( u1, o0, y0 ), spot( u1, o1, y0 ), spot( u0, o1, y0 ), colour );

	};

	// How the ground lies under a stretch of the front: where its ground floor starts, where the floor over that does, and how many floors there are.
	const stand = ( u0, u1 ) => {

		const g0 = high( u0 ), g1 = high( u1 );
		let g = Math.max( g0, g1, high( ( u0 + u1 ) / 2 ) ) - 0.06;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		shade.copy( tint ).lerp( DARK, 0.55 );
		plain.slab( spot( u0, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, g ), spot( u0, 0, g ), shade );
		return { g, first, left, low: Math.min( g0, g1 ) };

	};

	function column( x, o, r, y0, y1, colour ) {

		const N = TOUCH ? 6 : 8, p = i => [ x + Math.cos( i / N * 6.2832 ), o + Math.sin( i / N * 6.2832 ) ];
		for ( let i = 0; i < N; i ++ ) {

			const [ c, d ] = p( i ), [ e, f ] = p( i + 1 ), q = ( u, v, y, k = 1 ) => spot( x + ( u - x ) * r * k, o + ( v - o ) * r * k, y );
			// (A little narrower at the top.)
			plain.slab( q( e, f, y0 ), q( c, d, y0 ), q( c, d, y1, 0.86 ), q( e, f, y1, 0.86 ), colour );

		}

	}

	// Railings from `from` to `to` along the front, `line` out from it, on a stone kerb.
	function railing( from, to, line, { tall = 1.12, area = null, colour = IRON } = {} ) {

		const parts = Math.max( 1, Math.round( ( to - from ) / 4 ) );
		for ( let i = 0; i < parts; i ++ ) {

			const p = from + ( to - from ) * i / parts, q = from + ( to - from ) * ( i + 1 ) / parts, y0 = high( p, line ) + 0.16, y1 = high( q, line ) + 0.16;
			plain.slab( spot( p, line + 0.1, y0 - 0.5 ), spot( q, line + 0.1, y1 - 0.5 ), spot( q, line + 0.1, y1 ), spot( p, line + 0.1, y0 ), KERBSTONE );
			plain.slab( spot( p, line + 0.1, y0 ), spot( q, line + 0.1, y1 ), spot( q, line - 0.1, y1 ), spot( p, line - 0.1, y0 ), KERBSTONE );
			strip( iron, spot( p, line, y0 ), spot( q, line, y1 ), tall, Math.max( 1, Math.round( ( q - p ) / 0.5 ) ) * 0.5, BARS, colour );
			// (Behind them the area, down in shadow.)
			if ( area ) plain.slab( spot( p, line - 0.1, y0 - 0.12 ), spot( q, line - 0.1, y1 - 0.12 ), spot( q, 0, y1 - 0.12 ), spot( p, 0, y0 - 0.12 ), area );

		}

	}

	// Black railings all along the front, with a way through to each door; `posts`: back to the wall either side of that.
	function railings( gaps, line, { posts = true } = {} ) {

		const open = gaps.sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
		let u0 = joined[ 0 ] ? - grow( 0, line ) : 0.05;
		for ( const [ from, to ] of [ ...open, [ joined[ 1 ] ? L + grow( 1, line ) : L - 0.05, null ] ] ) {

			if ( from - u0 > 0.4 ) railing( u0, from, line, { area: DARK } );
			if ( to === null ) break;
			for ( const u of [ from, to ] ) if ( posts ) strip( iron, spot( u, line, high( u, line ) + 0.14 ), spot( u, 0, high( u ) + 0.14 ), 1.12, Math.max( 0.5, Math.round( line / 0.5 ) * 0.5 ), BARS, IRON );
			u0 = to;

		}

	}

	// A chimney stack on the wall between two houses, its pots in a row across the roof.
	function stack( u, colour = tint ) {

		const long = Math.min( 1.5, deep * 0.16 ), back = - Math.min( deep * 0.3, 3.4 ), c = [ a.x + ux * u + nx * back, a.y + uy * u + ny * back ];
		if ( deep < 5 || ! inside( ...c ) || ! inside( c[ 0 ] - nx * long, c[ 1 ] - ny * long ) ) return;
		const y0 = eave - 0.2, y1 = eave + ( roof ? roof.height * 0.95 : 0.9 ) + 1.05, brick = shade.copy( colour ).multiplyScalar( 0.86 );
		block( u - 0.3, u + 0.3, back - long, back + long, y0, y1, brick, 'fblr' );
		block( u - 0.37, u + 0.37, back - long - 0.07, back + long + 0.07, y1, y1 + 0.16, brick, 'fblrt' );
		if ( TOUCH ) return;
		const pots = Math.max( 2, Math.round( long * 2 / 0.55 ) );
		for ( let i = 0; i < pots; i ++ ) {

			const o = back - long + ( i + 0.5 ) * 2 * long / pots;
			block( u - 0.11, u + 0.11, o - 0.11, o + 0.11, y1 + 0.16, y1 + 0.16 + ( 0.42 + 0.22 * chance( index + i, 3 ) ), POT, 'fblrt' );

		}

	}

	return { L, ux, uy, nx, ny, spot, high, own, tile, face, cells, block, joined, grow, room, shops, stand, column, railing, railings, stack };

}
