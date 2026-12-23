import { Color } from 'three';
import { chance, frontTools, SMALL_THINGS } from './front-tools.js';
import { balcony, BARS, RAIL } from './ironwork.js';

// Rome's street fronts built out from the wall, as fronts-paris.js does Paris's: a palazzo's ground floor of shops in travertine
// frames, bars under arches and one great arched door; the stone bands, sills and window heads that stand out over the street; louvred shutters
// left ajar; boxes of geraniums; a painted shrine on a corner now and then; and the deep wooden eaves over it all.
// The pictures are make-walls.py's `roma` (the old middle's ochre houses) and `roma_grand` (the capital's streets of the 1880s); `roma_trim` has the
// shops, the carriage door, the eaves' boards, the shutter and the shrine.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// A style's tiles, in walls.js's order, and roma_trim's.
const GROUND = 0, UPPER = 1, UPPER2 = 2, WAY_IN = 3, TOP = 4, NOBLE = 5;
const SHOP = 0, BAR = 1, WORKSHOP = 2, CARRIAGE = 3, EAVES = 4, SMALL = 5;
const TRAVERTINE = new Color( '#e6dcc8' ), GUTTER = new Color( '#7a5f48' ), WHITE = new Color( 1, 1, 1 ), IRON = new Color( '#1b1d1f' ), shade = new Color();

// part: metres of front to one picture. head: where its first floor's window heads are, sill: its sills (both of a storey), and how far each stands out (m).
const KINDS = {
	roma: { part: 4.8, noble: 0.34, corner: 0.35, band: 0.14, head: { [ NOBLE ]: 0.79, [ UPPER ]: 0.745 }, sill: { [ NOBLE ]: 0.105, [ UPPER ]: 0.14, [ UPPER2 ]: 0.14 } },
	roma_grand: { part: 5, noble: 0.72, corner: 0.8, band: 0.24, head: { [ NOBLE ]: 0.775, [ UPPER ]: 0.835 }, sill: { [ NOBLE ]: 0.01, [ UPPER ]: 0.13, [ UPPER2 ]: 0.13 } },
};
export const ROME = new Set( Object.keys( KINDS ) );
// The windows across a tile (its two, as shares of its width), and which of each one's shutters are folded back in its picture.
const WINDOWS = [ [ 0.144, 0.356 ], [ 0.644, 0.856 ] ], LEAF = 0.106;
const OPEN = { roma: { [ UPPER ]: [ [ 1, 1 ], [ 1, 0 ] ], [ UPPER2 ]: [ [ 0, 0 ], [ 1, 1 ] ] }, roma_grand: { [ UPPER ]: [ [ 1, 1 ], [ 1, 1 ] ], [ UPPER2 ]: [ [ 1, 0 ], [ 0, 0 ] ] } };

// ctx and street: fronts.js's raiseFront.
export function raiseRome( ctx, a, b, street ) {

	const { walls, plain, iron, kit, name, tint, storey, eave, seed, index, roof } = ctx, kind = KINDS[ name ];
	const { L, spot, high, tile, face, cells, block, joined, grow, room, shops, stand } = frontTools( ctx, a, b, street );
	const dressing = kit.base( 'roma_trim' ), stone = new Color().copy( TRAVERTINE ).lerp( tint, 0.12 );
	const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, tight = W < 3.1, flip = seed % 2 === 1;
	const door = n === 1 ? - 1 : Math.min( n - 1, Math.floor( n * ( 0.3 + 0.4 * chance( index, 1 ) ) ) );
	const noble = chance( index, 2 ) < kind.noble, grand = n > 3 && ( noble || chance( index, 3 ) < 0.4 ), airy = ! TOUCH && chance( index, 4 ) < 0.6;
	// (Down a side street a workshop or a bar here and there, or none.)
	const some = shops ? 1 : chance( index, 5 ) < 0.45 ? 0.4 : 0;
	const steps = [], near = ! TOUCH && Math.hypot( a.x, a.y ) < SMALL_THINGS;
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, { g, first, left } = stand( u0, u1 ), up = w => w === left ? eave : first + ( w - 1 ) * storey;
		steps.push( { g, first, left } );
		if ( tight ) {

			// (Too narrow for two windows: half the picture, one window.)
			const half = v => W > 1.5 ? cells( k, ...v, 0, 0.5 ) : cells( k, ...v, 0, 0.06 );
			face( u0, 0, u1, 0, g, first, half( [ 0, 1 ] ), tile( left, GROUND ) );
			for ( let w = 1; w < left; w ++ ) face( u0, 0, u1, 0, up( w ), up( w + 1 ), half( [ 0, 1 ] ), tile( left - w + 1, w === left - 1 && left > 2 ? TOP : UPPER ) );
			continue;

		}
		// Its ground floor: each shop has one part or two, its own colour.
		const wide = 1 + seed % 2, one = Math.floor( ( k + seed ) / wide ), whose = seed + one * 131, roll = chance( index + one, 6 );
		const what = k === door ? grand ? tile( left, CARRIAGE, dressing ) : tile( left, WAY_IN ) : chance( index + one, 7 ) < some ? name === 'roma_grand' && roll < 0.45 ? tile( left, GROUND ) : tile( left, roll < 0.6 ? SHOP : roll < 0.84 ? BAR : WORKSHOP, dressing, whose ) : tile( left, GROUND );
		face( u0, 0, u1, 0, g, first, cells( k ), what );
		for ( let w = 1; w < left; w ++ ) {

			const column = w === left - 1 && left > 2 ? TOP : w === 1 ? noble && left > 2 ? NOBLE : UPPER : name === 'roma_grand' && w === 2 ? UPPER : UPPER2;
			face( u0, 0, u1, 0, up( w ), up( w + 1 ), flip ? cells( k, 0, 1, 1, 0 ) : cells( k ), tile( left - w + 1, column ) );
			if ( near && w < 4 && W > 3.6 ) windows( k, w, column, up( w ), up( w + 1 ) - up( w ) );

		}

	}

	if ( ! tight || L > 2 ) dress();
	return { laid: [], hedges: [] };

	// What stands out round one floor's two windows: a stone head and sill as far up as they're seen from the street (not their tops, over everybody's eyes), a shutter ajar, a box of flowers.
	function windows( k, w, column, y, tall ) {

		const at = f => ( k + ( flip ? 1 - f : f ) ) * W, across = ( p, q ) => { const l = at( p ), r = at( q ); return l < r ? [ l, r ] : [ r, l ]; };
		WINDOWS.forEach( ( [ from, to ], i ) => {

			const roll = index * 7 + k * 31 + w * 5 + i, head = kind.head[ column ], sill = kind.sill[ column ];
			if ( head && w < 3 ) { const [ l, r ] = across( from - 0.05, to + 0.05 ); block( l, r, 0, 0.27, y + tall * head, y + tall * ( head + 0.034 ), stone, w === 1 ? 'flru' : 'fu' ); }
			if ( sill && column !== NOBLE && w < 3 ) { const [ l, r ] = across( from - 0.03, to + 0.03 ); block( l, r, 0, 0.17, y + tall * ( sill - 0.026 ), y + tall * sill, stone, w === 1 ? 'flru' : 'fu' ); }
			if ( column === NOBLE || column === TOP ) return;
			if ( chance( roll, 11 ) < 0.13 ) {

				// Geraniums: the picture's upper half, round the box's front and over its top.
				const [ l, r ] = across( from + 0.004, to - 0.004 ), y0 = y + tall * sill + 0.02, s = chance( roll, 12 ) * 0.7, wears = tile( 1, EAVES, dressing );
				face( l, 0.34, r, 0.34, y0, y0 + 0.42, cells( k, 0.56, 0.9, s, s + 0.26 ), wears, WHITE );
				walls.slab( spot( l, 0.34, y0 + 0.42 ), spot( r, 0.34, y0 + 0.42 ), spot( r, 0, y0 + 0.5 ), spot( l, 0, y0 + 0.5 ), WHITE, cells( k, 0.6, 0.94, s, s + 0.26 ), wears );
				for ( const [ u, o0, o1 ] of [ [ l, 0, 0.34 ], [ r, 0.34, 0 ] ] ) face( u, o0, u, o1, y0, y0 + 0.42, cells( k, 0.56, 0.9, s, s + 0.09 ), wears, WHITE );
				return;

			}
			if ( ! airy ) return;
			// Its shutters, not quite back against the wall: a leaf each side, hung from the window's edge.
			( OPEN[ name ][ column ] ?? [] )[ i ]?.forEach( ( open, side ) => {

				if ( ! open || chance( roll + side * 3, 13 ) < 0.4 ) return;
				const hinge = at( side ? to + 0.008 : from - 0.008 ), way = ( side ? 1 : - 1 ) * ( flip ? - 1 : 1 ), lean = 0.18 + 0.75 * chance( roll + side, 14 ) ** 2, wide = LEAF * W;
				const tip = hinge + way * wide * Math.cos( lean ), out = 0.1 + wide * Math.sin( lean ), y0 = y + tall * 0.157, y1 = y + tall * ( name === 'roma' ? 0.7 : 0.718 ), wears = tile( 1, SMALL, dressing );
				const [ p, po, q, qo ] = way > 0 ? [ hinge, 0.1, tip, out ] : [ tip, out, hinge, 0.1 ];
				face( p, po, q, qo, y0, y1, cells( k, 0, 1, 0, 0.25 ), wears );
				face( q, qo - 0.035, p, po - 0.035, y0, y1, cells( k, 0, 1, 0, 0.25 ), wears );

			} );

		} );

	}

	// What runs along the whole front: the band over the ground floor, stone at its corners, a balcony over the door, the shrine, the eaves.
	function dress() {

		for ( let k = 0, from = 0; k < n; k ++ ) if ( steps[ k + 1 ]?.first !== steps[ k ].first ) { if ( steps[ k ].left > 1 ) band( steps[ k ].first - 0.2, 0.2, kind.band, from * W, ( k + 1 ) * W ); from = k + 1; }
		const { g, first, left } = steps[ Math.max( 0, door ) ];
		if ( ! TOUCH && ! tight && chance( index, 8 ) < kind.corner && L > 7 ) for ( const [ end, u0, u1 ] of [ [ 0, 0, 0.55 ], [ 1, L - 0.55, L ] ] ) {

			// A flat pier of travertine from the first floor to the eaves (its picture's last quarter is plain stone).
			const y0 = steps[ end ? n - 1 : 0 ].first + 0.02;
			face( u0, 0.07, u1, 0.07, y0, eave - 0.1, [ [ 0.8, 0 ], [ 0.96, 0 ], [ 0.96, left - 1 ], [ 0.8, left - 1 ] ], tile( left, SMALL, dressing ) );
			for ( const [ u, side ] of [ [ u0, 'l' ], [ u1, 'r' ] ] ) if ( u > 0 && u < L || ! joined[ end ] ) block( u, u, 0, 0.07, y0, eave - 0.1, stone, side );

		}
		if ( ! TOUCH && grand && door >= 0 && left > 2 && chance( index, 9 ) < 0.6 ) balcony( { iron, plain, spot }, ( door + 0.06 ) * W, ( door + 0.94 ) * W, first + 0.04, { out: 0.95, high: 0.98, thick: 0.2, stone, colour: IRON, band: chance( index, 10 ) < 0.5 ? RAIL : BARS } );
		if ( ! TOUCH && ! tight && name === 'roma' && left > 2 && chance( index, 15 ) < 0.09 ) {

			// A shrine to the Madonna up on the corner, between the ground floor's head and the windows.
			const wide = 0.86, u = joined[ 1 ] ? 0.12 : L - 0.12 - wide, y0 = first - 0.75, k = 0;
			face( u, 0.1, u + wide, 0.1, y0, y0 + 1.5, cells( k, 0.1, 0.93, 0.33, 0.73 ), tile( 1, SMALL, dressing ) );
			block( u, u + wide, 0, 0.1, y0, y0 + 1.5, stone, 'lrtu' );
			block( u - 0.06, u + wide + 0.06, 0, 0.42, y0 + 1.5, y0 + 1.58, stone, 'flrtu' );

		}
		if ( roof && ! roof.gable ) eaves();
		return g;

	}

	// A ledge along the wall.
	function band( y, tall, out, s, t ) {

		const e0 = s > 0 ? 0 : grow( 0, out ), e1 = t < L - 0.01 ? 0 : grow( 1, out );
		plain.slab( spot( s, 0.01, y - 0.09 ), spot( t, 0.01, y - 0.09 ), spot( t + e1, out, y ), spot( s - e0, out, y ), stone );
		plain.slab( spot( s - e0, out, y ), spot( t + e1, out, y ), spot( t + e1, out, y + tall ), spot( s - e0, out, y + tall ), stone );
		plain.slab( spot( s - e0, out, y + tall ), spot( t + e1, out, y + tall ), spot( t, 0, y + tall + 0.03 ), spot( s, 0, y + tall + 0.03 ), stone );

	}

	// Under the tiles' overhang (build.js draws that): boards on rafters, and a gutter along its edge.
	function eaves() {

		const out = roof.over + 0.02, e0 = grow( 0, out ), e1 = grow( 1, out ), y0 = eave - 0.34, y1 = eave - 0.13, u = v => v / 4.2;
		walls.slab( spot( 0, 0.005, y0 ), spot( L, 0.005, y0 ), spot( L + e1, out, y1 ), spot( - e0, out, y1 ), WHITE, [ [ 0, 0.01 ], [ u( L ), 0.01 ], [ u( L + e1 ), 0.49 ], [ u( - e0 ), 0.49 ] ], tile( 1, EAVES, dressing ) );
		plain.slab( spot( - e0, out, y1 ), spot( L + e1, out, y1 ), spot( L + e1, out + 0.05, y1 + 0.17 ), spot( - e0, out + 0.05, y1 + 0.17 ), shade.copy( GUTTER ) );

	}

}
