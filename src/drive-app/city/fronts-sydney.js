import { Color } from 'three';
import { chance, frontTools } from './front-tools.js';
import { FRIEZE, LACE, strip } from './ironwork.js';
import { TIN } from './regions.js';

// Sydney's terrace houses built out from the wall, as fronts-london.js does London's: each house between two walls that stand
// out to the street, a verandah on the ground and a balcony over it hung with cast-iron lace, a curved iron roof on
// that, and a parapet with a shell on its middle; painted each its own colour. Where they're shops (Oxford Street, King Street)
// there's a shopfront with an awning over the sidewalk (canopies.js) in place of the verandah.
// The pictures are make-walls.py's syd_terrace, and ldn_trim's shopfronts.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// syd_terrace's tiles, in walls.js's order, and ldn_trim's shops.
const UPPER = 1, UPPER2 = 2, WAY_IN = 3, TOP = 4, PARAPET = 5;
const SHOP = 0, PUB = 1, CHAIN = 2;
export const SYDNEY = new Set( [ 'syd_terrace' ] );
// Metres of front to a house.
const WIDE = 4.9;
const WHITE = new Color( '#f3f1ea' ), TILED = new Color( '#8d7a6b' ), SOFFIT = new Color( '#d9dcd6' ), shade = new Color(), stone = new Color();
// What the houses in a row are painted, and their iron.
const PAINTS = [ '#f1ede2', '#e4d9c2', '#d9c7a4', '#c9b8a0', '#b9c2ba', '#d8b9a0', '#8f9aa0', '#c7a07e', '#e9e4d8', '#a9b7a4', '#efe2c0', '#b5a99a' ].map( hex => new Color( hex ) );
const IRONS = [ '#f4f2ec', '#f4f2ec', '#1b1d1f', '#f1ead8', '#22352b', '#1b1d1f', '#e9e6dc', '#5a2326' ].map( hex => new Color( hex ) );
const ROOFS = TIN.map( hex => new Color( hex ) );
// The shell and scrolls on a parapet: across the tile ( 0 to 1 ) and how high they stand there ( m of the 1.0 over it ).
const SHELL = TOUCH ? [ [ 0.2, 0 ], [ 0.2, 0.55 ], [ 0.3, 0.62 ], [ 0.39, 0.95 ], [ 0.61, 0.95 ], [ 0.7, 0.62 ], [ 0.8, 0.55 ], [ 0.8, 0 ] ] : [ [ 0.2, 0 ], [ 0.2, 0.55 ], [ 0.275, 0.55 ], [ 0.31, 0.68 ], [ 0.38, 0.92 ], [ 0.5, 1.02 ], [ 0.62, 0.92 ], [ 0.69, 0.68 ], [ 0.725, 0.55 ], [ 0.8, 0.55 ], [ 0.8, 0 ] ];

// ctx and street: fronts.js's raiseFront.
export function raiseSydney( ctx, a, b, street ) {

	const { walls, plain, iron, kit, tint, storey, eave, seed, index, roof } = ctx;
	const { L, ux, uy, nx, ny, spot, high, tile, face, cells, block, room, shops, stand, railing, stack } = frontTools( ctx, a, b, street );
	const dressing = kit.base( 'ldn_trim' ), laid = [], hedges = [];
	const n = Math.max( 1, Math.round( L / WIDE ) ), W = L / n, tight = W < 3.1;
	// How far the verandah stands out: all of it in a front garden, only a balcony on brackets where the house is on the sidewalk.
	const garden = room > 1.25, deep = shops || tight || room < 0.12 ? 0 : garden ? Math.min( 1.75, room - 0.25 ) : 0.85;
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, whose = index + k * 17, { g, first, left, low } = stand( u0, u1 );
		const paint = n > 1 && k ? PAINTS[ Math.floor( chance( whose, 2 ) * PAINTS.length ) ] : tint, cast = IRONS[ Math.floor( chance( whose, 3 ) * IRONS.length ) ], flip = ( k + seed ) % 2;
		stone.copy( paint ).lerp( WHITE, 0.55 );
		const wears = ( w, column ) => tile( w, column, undefined, seed + k * 131 ), whole = flip ? cells( k, 0, 1, 1, 0 ) : cells( k );
		if ( tight ) {

			face( u0, 0, u1, 0, g, first, W > 1.5 ? cells( k ) : cells( k, 0, 1, 0.02, 0.1 ), wears( left, UPPER2 ), paint );
			if ( left > 1 ) face( u0, 0, u1, 0, first, eave, cells( k, 1, left, 0.02, W > 1.5 ? 1 : 0.1 ), wears( left, UPPER2 ), paint );
			continue;

		}
		const has = deep && chance( whose, 4 ) < 0.9;
		if ( shops ) { const roll = chance( whose, 5 ); face( u0, 0, u1, 0, g, first, cells( k ), tile( left, roll < 0.1 ? PUB : roll < 0.4 ? CHAIN : SHOP, dressing, seed + k * 131 ), paint ); }
		else face( u0, 0, u1, 0, g, first, whole, wears( left, WAY_IN ), paint );
		const up = w => w === left ? eave : first + ( w - 1 ) * storey;
		for ( let w = 1; w < left; w ++ ) face( u0, 0, u1, 0, up( w ), up( w + 1 ), cells( k ), wears( left - w + 1, w === 1 && has ? UPPER : w === left - 1 && left > 2 ? TOP : UPPER2 ), paint );
		if ( has ) verandah( { u0, u1, g, first, left, low, paint, cast, whose } );
		if ( ! roof ) parapet( u0, u1, k, wears( 1, PARAPET ), paint, shops || chance( whose, 6 ) < 0.72 );
		if ( garden && ! shops ) front( u0, u1, low, flip, cast, whose );
		if ( k % 2 === seed % 2 && ( ! roof || ! roof.gable ) ) stack( Math.max( 0.35, u0 ), paint );

	}
	return { laid, hedges };

	// The verandah and the balcony over it, between the walls that stand out either side of the house.
	function verandah( { u0, u1, g, first, left, low, paint, cast, whose } ) {

		const two = left > 1, D = deep, in0 = u0 + 0.11, in1 = u1 - 0.11, along = Math.max( 1, Math.round( ( in1 - in0 ) / 0.5 ) ) * 0.5;
		const foot = two ? first : g, top = Math.min( foot + 3.05, foot + storey - 0.12 ), edge = top - Math.min( 0.75, D * 0.5 ), tiles = ROOFS[ Math.floor( chance( whose, 7 ) * ROOFS.length ) ];
		const down = garden ? low - 0.4 : two ? first - 0.55 : g;
		// (Their caps slope down with the roof.)
		for ( const u of [ u0, u1 ] ) {

			const l = Math.max( 0, u - 0.11 ), r = Math.min( L, u + 0.11 ), y0 = down, back = top + 0.3, front_ = edge + 0.22;
			plain.slab( spot( l, 0, y0 ), spot( l, D, garden ? y0 : y0 + 0.35 ), spot( l, D, front_ ), spot( l, 0, back ), paint );
			plain.slab( spot( r, D, garden ? y0 : y0 + 0.35 ), spot( r, 0, y0 ), spot( r, 0, back ), spot( r, D, front_ ), paint );
			plain.slab( spot( l, D, garden ? y0 : y0 + 0.35 ), spot( r, D, garden ? y0 : y0 + 0.35 ), spot( r, D, front_ ), spot( l, D, front_ ), paint );
			plain.slab( spot( l, D, front_ ), spot( r, D, front_ ), spot( r, 0, back ), spot( l, 0, back ), stone );
			if ( TOUCH ) continue;
			// A console on its end, and a cap.
			block( l - 0.03, r + 0.03, D, D + 0.12, front_ - 0.62, front_ - 0.1, stone, 'flru' );
			block( l - 0.05, r + 0.05, D - 0.25, D + 0.17, front_ - 0.1, front_ + 0.06, stone, 'flrtu' );

		}
		if ( garden ) {

			block( in0, in1, 0, D, low - 0.4, g + 0.05, TILED, 'ft' );
			if ( room > D + 0.4 ) block( in0 + 0.2, in1 - 0.2, D, D + 0.28, low - 0.4, ( low + g ) / 2 + 0.03, stone );

		}
		const posts = TOUCH ? [] : in1 - in0 > 4.1 ? [ 0.34, 0.66 ] : [ 0.5 ], pole = ( y0, y1 ) => { for ( const f of posts ) { const u = in0 + ( in1 - in0 ) * f; block( u - 0.035, u + 0.035, D - 0.1, D - 0.03, y0, y1, cast, 'flrb' ); } };
		const lace = ( y, tall, band ) => strip( iron, spot( in0, D - 0.06, y ), spot( in1, D - 0.06, y ), tall, along, band, cast );
		if ( two ) {

			block( in0, in1, 0, D, first - 0.17, first + 0.02, stone, 'ftu' );
			lace( first + 0.02, 0.95, LACE );
			if ( garden ) { lace( first - 0.55, 0.38, FRIEZE ); pole( g + 0.05, first - 0.17 ); }

		}
		lace( edge - 0.42, 0.38, FRIEZE );
		pole( foot, edge - 0.02 );
		// The roof: iron, curving down at its edge; pale boards under it.
		const line = [ [ 0, top ], [ D * 0.6, top - ( top - edge ) * 0.42 ], [ D * 0.9, top - ( top - edge ) * 0.72 ], [ D + 0.1, edge - 0.02 ] ];
		for ( let i = 0; i < 3; i ++ ) {

			const [ o0, y0 ] = line[ i ], [ o1, y1 ] = line[ i + 1 ];
			plain.slab( spot( in0, o1, y1 ), spot( in1, o1, y1 ), spot( in1, o0, y0 ), spot( in0, o0, y0 ), shade.copy( tiles ).multiplyScalar( 1 - i * 0.07 ) );
			if ( i < 2 ) plain.slab( spot( in1, o1, y1 - 0.05 ), spot( in0, o1, y1 - 0.05 ), spot( in0, o0, y0 - 0.05 ), spot( in1, o0, y0 - 0.05 ), SOFFIT );

		}
		block( in0, in1, D + 0.02, D + 0.12, edge - 0.1, edge, cast, 'fu' );

	}

	// The wall carried up in front of the roof, rings along it, and a shell on its middle.
	function parapet( u0, u1, k, wears, paint, crowned ) {

		const tall = 1.15, y0 = eave - 0.02, y1 = y0 + tall, o = 0.06, u = f => u0 + ( u1 - u0 ) * f;
		face( u0, o, u1, o, y0, y1, cells( k, 0, 0.406 ), wears, paint );
		plain.slab( spot( u0, o + 0.1, y1 ), spot( u1, o + 0.1, y1 ), spot( u1, - 0.24, y1 ), spot( u0, - 0.24, y1 ), stone );
		plain.slab( spot( u0, o, y1 - 0.12 ), spot( u1, o, y1 - 0.12 ), spot( u1, o + 0.1, y1 - 0.06 ), spot( u0, o + 0.1, y1 - 0.06 ), stone );
		plain.slab( spot( u0, o + 0.1, y1 - 0.06 ), spot( u1, o + 0.1, y1 - 0.06 ), spot( u1, o + 0.1, y1 ), spot( u0, o + 0.1, y1 ), stone );
		plain.slab( spot( u1, - 0.24, y0 ), spot( u0, - 0.24, y0 ), spot( u0, - 0.24, y1 ), spot( u1, - 0.24, y1 ), paint );
		// (A block with a ball on it, over the wall between two houses.)
		if ( ! TOUCH ) {

			block( u0 - 0.17, u0 + 0.17, - 0.26, o + 0.12, y1, y1 + 0.34, stone, 'fblr' );
			for ( const [ r, h0, h1 ] of [ [ 0.21, 0.34, 0.41 ], [ 0.13, 0.41, 0.72 ] ] ) block( u0 - r, u0 + r, - 0.07 - r, - 0.07 + r, y1 + h0, y1 + h1, stone, 'fblrt' );

		}
		if ( ! crowned ) return;
		const v = h => 0.406 + h * 0.34;
		for ( let i = 1; i + 2 < SHELL.length; i ++ ) {

			const [ f0, h0 ] = SHELL[ i ], [ f1, h1 ] = SHELL[ i + 1 ];
			walls.slab( spot( u( f0 ), o, y1 ), spot( u( f1 ), o, y1 ), spot( u( f1 ), o, y1 + h1 ), spot( u( f0 ), o, y1 + h0 ), paint, [ [ k + f0, v( 0 ) ], [ k + f1, v( 0 ) ], [ k + f1, v( h1 ) ], [ k + f0, v( h0 ) ] ], wears );
			if ( ! TOUCH ) plain.slab( spot( u( f1 ), - 0.12, y1 ), spot( u( f0 ), - 0.12, y1 ), spot( u( f0 ), - 0.12, y1 + h0 ), spot( u( f1 ), - 0.12, y1 + h1 ), paint );
			plain.slab( spot( u( f0 ), o, y1 + h0 ), spot( u( f1 ), o, y1 + h1 ), spot( u( f1 ), - 0.12, y1 + h1 ), spot( u( f0 ), - 0.12, y1 + h0 ), stone );

		}

	}

	// What's left before the sidewalk: an iron fence with a gate, a paved path to the door, a hedge or a bed of flowers.
	function front( u0, u1, low, flip, cast, whose ) {

		const line = Math.min( room - 0.15, 6 ), mid = ( u0 + u1 ) / 2, door = u0 + ( u1 - u0 ) * ( flip ? 0.753 : 0.247 ), dark = cast.r > 0.5 ? undefined : cast;
		if ( room > 8 ) return;
		laid.push( [ a.x + ux * mid + nx * ( deep + room ) / 2, a.y + uy * mid + ny * ( deep + room ) / 2, Math.atan2( nx, ny ), u1 - u0, room - deep + 0.1 ] );
		if ( room - deep < 0.55 ) return;
		fence( u0, u1, door, line, dark );
		const from = flip ? u0 + 0.35 : door + 0.75, to = flip ? door - 0.75 : u1 - 0.35, o = line - 0.5;
		if ( ! TOUCH && line - deep > 0.95 && to - from > 0.9 && chance( whose, 8 ) < 0.7 ) hedges.push( [ a.x + ux * ( from + to ) / 2 + nx * o, a.y + uy * ( from + to ) / 2 + ny * o, Math.min( high( from, o ), high( to, o ) ), Math.atan2( nx, ny ), 0.55, 0.55 + 0.5 * chance( whose, 9 ), to - from ] );

	}

	function fence( u0, u1, door, line, colour ) {

		for ( const [ from, to ] of [ [ u0 + 0.05, door - 0.55 ], [ door + 0.55, u1 - 0.05 ] ] ) if ( to - from > 0.35 ) railing( from, to, line, { tall: 1.0, colour } );
		for ( const u of [ door - 0.55, door + 0.55 ] ) { const y = high( u, line ); block( u - 0.06, u + 0.06, line - 0.06, line + 0.06, y - 0.4, y + 1.25, colour ?? shade.set( '#141618' ), 'fblrt' ); }

	}

}
