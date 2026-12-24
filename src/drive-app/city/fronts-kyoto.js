import { Color } from 'three';

// A Kyoto townhouse's front (machiya) built out from the wall, as fronts.js does San Francisco's: a little tiled roof right
// across it over the ground floor, boards under that on arms from the posts, a lantern by the door of one that's a shop.
// The pictures are make-walls.py's `machiya`.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const LATTICE = 0, SLATS = 1, BLINDS = 2, WAY_IN = 3, SHOP = 4, TILES = 5;
const WHITE = new Color( 1, 1, 1 ), OAK = new Color( '#4b3527' ), BOARDS = new Color( '#6b5340' ), EDGE = new Color( '#4a4f53' ), STONE = new Color( '#a7a297' ), PAPER = new Color( '#f3e6c6' ), RED = new Color( '#c23a26' ), HOOP = new Color( '#1c1814' );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;

// ctx and the rest: fronts.js's raiseFront.
export function raiseMachiya( ctx, a, b, street ) {

	const { walls, plain, kit, name, tint, at, foot, floors, storey, eave, seed, index } = ctx;
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const own = kit.base( name ), tile = ( n, column, whose = seed ) => [ own + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
	const n = Math.max( 1, Math.round( L / 3.7 ) ), W = L / n, shop = street.shop || chance( index, 1 ) < 0.14, door = n === 1 ? 0 : chance( index, 2 ) < 0.5 ? 0 : n - 1;
	const up = chance( index, 3 ) < 0.45 ? SLATS : BLINDS;
	// (All one line right across, at the higher end's door on a slope.)
	const g0 = at( a.x, a.y ), g1 = at( b.x, b.y ), high = Math.max( g0, g1 ), ground = Math.min( high - 0.06, foot + storey * 0.5 );
	const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( ground - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, cells = ( v0, v1 ) => [ [ k, v0 ], [ k + 1, v0 ], [ k + 1, v1 ], [ k, v1 ] ];
		const low = shop && ( k !== door || n < 3 ) ? SHOP : k === door ? WAY_IN : LATTICE;
		walls.slab( spot( u0, 0, ground ), spot( u1, 0, ground ), spot( u1, 0, Math.min( first, eave ) ), spot( u0, 0, Math.min( first, eave ) ), tint, cells( 0, 1 ), tile( left, low, seed + k * 131 ) );
		if ( left > 1 && eave > first + 0.3 ) walls.slab( spot( u0, 0, first ), spot( u1, 0, first ), spot( u1, 0, eave ), spot( u0, 0, eave ), tint, cells( 1, left ), tile( left, up, seed + k * 131 ) );

	}

	plain.slab( spot( 0, 0, Math.min( g0, g1 ) - 1.5 ), spot( L, 0, Math.min( g0, g1 ) - 1.5 ), spot( L, 0, ground ), spot( 0, 0, ground ), STONE );
	const out = Math.min( 1.05, Math.max( 0, street.room + 0.55 ) );
	if ( out < 0.4 || left < 2 || L < 2.2 ) return { laid: [], hedges: [] };
	const top = first + 0.06, edge = top - out * 0.42, thick = 0.13;
	// (Its rows of tiles are the picture's five, a metre deep; as many bays along as the wall has.)
	walls.slab( spot( 0, out, edge ), spot( L, out, edge ), spot( L, 0, top ), spot( 0, 0, top ), WHITE, [ [ 0, 0 ], [ n, 0 ], [ n, 1 ], [ 0, 1 ] ], tile( 1, TILES ) );
	plain.slab( spot( 0, out, edge - thick ), spot( L, out, edge - thick ), spot( L, out, edge ), spot( 0, out, edge ), EDGE );
	plain.slab( spot( 0, 0, top - thick - 0.1 ), spot( L, 0, top - thick - 0.1 ), spot( L, out, edge - thick ), spot( 0, out, edge - thick ), BOARDS );
	plain.slab( spot( 0, 0, top - thick - 0.1 ), spot( 0, out, edge - thick ), spot( 0, out, edge ), spot( 0, 0, top ), EDGE );
	plain.slab( spot( L, out, edge - thick ), spot( L, 0, top - thick - 0.1 ), spot( L, 0, top ), spot( L, out, edge ), EDGE );
	if ( TOUCH ) return { laid: [], hedges: [] };
	// The arms that carry it, one to a post, and the beam along their ends.
	const beam = edge - thick - 0.02;
	for ( let k = 0; k <= n; k ++ ) box( Math.min( L - 0.06, Math.max( 0.06, k * W ) ), 0.055, 0.02, out - 0.12, beam - 0.12, beam, OAK );
	box( L / 2, L / 2, out - 0.26, out - 0.14, beam - 0.1, beam + 0.02, OAK );
	if ( shop ) {

		const u = Math.max( 0.35, Math.min( L - 0.35, ( door + ( door ? 0.06 : 0.94 ) ) * W ) ), r = 0.17, colour = chance( index, 5 ) < 0.4 ? RED : PAPER, y = beam - 0.72, o = Math.max( 0.3, out - 0.42 );
		for ( const [ y0, y1, w, c ] of [ [ y, y + 0.5, r, colour ], [ y - 0.05, y, r * 0.7, HOOP ], [ y + 0.5, y + 0.55, r * 0.7, HOOP ] ] ) box( u, w, o - w, o + w, y0, y1, c );

	}

	return { laid: [], hedges: [] };

	function box( u, half, o0, o1, y0, y1, colour ) {

		const l = u - half, r = u + half;
		plain.slab( spot( l, o1, y0 ), spot( r, o1, y0 ), spot( r, o1, y1 ), spot( l, o1, y1 ), colour );
		plain.slab( spot( l, o0, y0 ), spot( l, o1, y0 ), spot( l, o1, y1 ), spot( l, o0, y1 ), colour );
		plain.slab( spot( r, o1, y0 ), spot( r, o0, y0 ), spot( r, o0, y1 ), spot( r, o1, y1 ), colour );
		plain.slab( spot( l, o0, y0 ), spot( r, o0, y0 ), spot( r, o1, y0 ), spot( l, o1, y0 ), colour );

	}

}
