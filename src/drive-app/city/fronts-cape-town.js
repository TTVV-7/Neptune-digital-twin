import { Color } from 'three';
import { chance, frontTools } from './front-tools.js';

// Bo-Kaap's houses built out from the wall, as fronts-sydney.js does Sydney's terraces: a row stepping up the hill, each house its
// own strong colour with white round everything, a raised step along the front (a stoep) with a few stairs down to the street, a
// white ledge, and over that a shaped wall that hides the flat roof. The pictures are make-walls.py's cape_row, and
// ldn_trim's shopfronts for the corner shops.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// cape_row's tiles, in walls.js's order.
const GROUND = 0, UPPER = 1, UPPER2 = 2, WAY_IN = 3, OVER = 4;
export const CAPE_TOWN = new Set( [ 'cape_row' ] );
// Metres of front to a house.
const WIDE = 6.2;
const WHITE = new Color( '#f4f2ec' ), STEP = new Color( '#c4bdb0' ), TREAD = new Color( '#8c4a3c' );
export const VIVID = [ '#e8457a', '#f4c21f', '#2f9fd0', '#7ac143', '#f07a2a', '#19a79b', '#8a5bb0', '#e23b34', '#f7e06a', '#5cc7d8', '#d63f8f', '#2f6fb8', '#b9d63a', '#f3a6bd', '#f29f3d', '#3fae6a' ];
const PAINTS = VIVID.map( hex => new Color( hex ) );
// The wall over the ledge, along a house ( 0 to 1 ) and up ( m ): level with a raised middle, round-shouldered, or stepped.
const SHAPES = [
	[ [ 0, 0.62 ], [ 1, 0.62 ] ],
	[ [ 0, 0.55 ], [ 0.3, 0.55 ], [ 0.3, 0.95 ], [ 0.7, 0.95 ], [ 0.7, 0.55 ], [ 1, 0.55 ] ],
	[ [ 0, 0.5 ], [ 0.2, 0.55 ], [ 0.34, 0.85 ], [ 0.42, 1.08 ], [ 0.58, 1.08 ], [ 0.66, 0.85 ], [ 0.8, 0.55 ], [ 1, 0.5 ] ],
	[ [ 0, 0.8 ], [ 0.12, 0.8 ], [ 0.12, 0.5 ], [ 0.88, 0.5 ], [ 0.88, 0.8 ], [ 1, 0.8 ] ],
];

// ctx and street: fronts.js's raiseFront.
export function raiseCapeTown( ctx, a, b, street ) {

	const { walls, plain, kit, tint, storey, eave, seed, index, roof, name } = ctx;
	const { L, spot, tile, face, cells, block, room, shops, stand } = frontTools( ctx, a, b, street );
	const n = Math.max( 1, Math.round( L / WIDE ) ), W = L / n, tight = W < 3.4;
	// (One building of several houses: each its own paint, no two in a row alike.)
	const from = Math.floor( chance( index, 2 ) * PAINTS.length );
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, whose = seed + k * 131, { g, first, left, low } = stand( u0, u1 );
		const paint = k ? PAINTS[ ( from + k * 5 ) % PAINTS.length ] : tint, wears = ( w, column ) => tile( w, column, undefined, whose );
		const part = tight ? cells( k, 0, 1, 0.02, W > 1.5 ? 0.5 : 0.1 ) : cells( k ), shop = shops && ! tight && kit.has( 'ldn_trim' );
		face( u0, 0, u1, 0, g, first, part, shop ? tile( left, 0, kit.base( 'ldn_trim' ), whose ) : wears( left, tight ? GROUND : WAY_IN ), paint );
		if ( left > 1 ) face( u0, 0, u1, 0, first, eave, tight ? cells( k, 1, left, 0.02, W > 1.5 ? 0.5 : 0.1 ) : cells( k, 1, left ), wears( left, seed % 2 ? UPPER : UPPER2 ), paint );
		if ( ! roof ) crown( u0, u1, k, paint, wears( 1, OVER ), tight ? 0 : Math.floor( chance( index + k, 3 ) * SHAPES.length ) );
		if ( ! shop && ! tight && room > 0.75 ) stoep( u0, u1, g, low, paint );

	}
	return { laid: [], hedges: [] };

	function crown( u0, u1, k, paint, wears, which ) {

		const y0 = eave - 0.02, shape = SHAPES[ which ], u = f => u0 + ( u1 - u0 ) * f, o = 0.03;
		block( u0, u1, 0, 0.3, y0 - 0.16, y0 + 0.06, WHITE, 'ftu' );
		if ( ! TOUCH ) block( u0, u1, 0, 0.17, y0 - 0.3, y0 - 0.16, WHITE, 'fu' );
		for ( let i = 0; i + 1 < shape.length; i ++ ) {

			const [ f0, h0 ] = shape[ i ], [ f1, h1 ] = shape[ i + 1 ];
			if ( f1 === f0 ) {

				// (The upright side of a step.)
				const up = h1 > h0, lo = Math.min( h0, h1 ), hi = Math.max( h0, h1 ), q = [ spot( u( f0 ), - 0.24, y0 + lo ), spot( u( f0 ), o, y0 + lo ), spot( u( f0 ), o, y0 + hi ), spot( u( f0 ), - 0.24, y0 + hi ) ];
				plain.slab( ...( up ? q : [ q[ 1 ], q[ 0 ], q[ 3 ], q[ 2 ] ] ), WHITE );
				continue;

			}
			walls.slab( spot( u( f0 ), o, y0 ), spot( u( f1 ), o, y0 ), spot( u( f1 ), o, y0 + h1 ), spot( u( f0 ), o, y0 + h0 ), paint, [ [ k + f0, 0.03 ], [ k + f1, 0.03 ], [ k + f1, 0.03 + h1 / 3.6 ], [ k + f0, 0.03 + h0 / 3.6 ] ], wears );
			plain.slab( spot( u( f1 ), - 0.24, y0 - 0.1 ), spot( u( f0 ), - 0.24, y0 - 0.1 ), spot( u( f0 ), - 0.24, y0 + h0 ), spot( u( f1 ), - 0.24, y0 + h1 ), paint );
			// Its white coping.
			for ( const [ p, q, r, s ] of [ [ 0.09, - 0.1, 0.09, 0.02 ], [ 0.09, 0.02, - 0.28, 0.02 ] ] ) plain.slab( spot( u( f0 ), p, y0 + h0 + q ), spot( u( f1 ), p, y0 + h1 + q ), spot( u( f1 ), r, y0 + h1 + s ), spot( u( f0 ), r, y0 + h0 + s ), WHITE );

		}

	}

	// The raised step: as deep as there's room for, low walls at its ends, stairs down in front of the door.
	function stoep( u0, u1, g, low, paint ) {

		const deep = Math.min( 1.5, room - 0.15 ), mid = ( u0 + u1 ) / 2, top = g + 0.04, drop = top - low;
		if ( deep < 0.55 ) return;
		const stairs = drop > 0.24 && deep > 0.9 ? Math.min( 5, Math.ceil( drop / 0.2 ) ) : 0, run = stairs ? Math.min( 0.3, ( deep - 0.45 ) / stairs ) : 0, half = 0.72;
		const across = stairs ? [ [ u0, mid - half ], [ mid + half, u1 ] ] : [ [ u0, u1 ] ];
		for ( const [ p, q ] of across ) block( p, q, 0, deep, low - 0.5, top, STEP, 'flr' ), block( p, q, 0, deep, top, top + 0.02, TREAD, 't' );
		if ( stairs ) {

			const back = deep - stairs * run;
			block( mid - half, mid + half, 0, back, low - 0.5, top + 0.02, TREAD, 'ft' );
			for ( let i = 0; i < stairs; i ++ ) block( mid - half, mid + half, back + i * run, back + ( i + 1 ) * run, low - 0.5, top - drop * ( i + 1 ) / ( stairs + 1 ), STEP, 'ft' );

		}
		if ( TOUCH || deep < 0.8 ) return;
		for ( const u of [ u0, u1 ] ) { const p = Math.max( 0, u - 0.12 ), q = Math.min( L, u + 0.12 ); block( p, q, 0, deep, top, top + 0.72, paint, 'flr' ); block( p - 0.03, q + 0.03, 0, deep + 0.03, top + 0.72, top + 0.8, WHITE ); }

	}

}
