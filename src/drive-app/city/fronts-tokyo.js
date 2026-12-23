import { Color } from 'three';
import { BARS, strip } from './ironwork.js';
import { BLADES, BOARDS, BOX, blade, board } from './tokyo-signs.js';

// A Tokyo building's front built out from the wall, as fronts.js does San Francisco's. Two kinds: a block of flats,
// with a balcony the length of it at every floor (a slab, a parapet of tiles, frosted glass or bars, boards between one
// flat's and the next's, an air conditioner on some); and a narrow building with a business to a floor, their lit signs stacked
// up one edge and lying across it. The pictures are make-walls.py's (`tokyo_office`, `japan_flats`, and `tokyo_trim` for
// the rest), the signs' scripts/tokyo/signs.py's.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// tokyo_trim's tiles, and the few of the walls' own that are asked for by name.
const SHOP = 0, DOORS = 1, SHUTTER = 2, LOBBY = 3, WIDE = 4;
const WINDOWS = 1, FILM = 2, WAY_IN = 3;
const WHITE = new Color( '#e9e8e4' ), CONCRETE = new Color( '#b9b6af' ), FROST = new Color( '#b9c8c6' ), SMOKE = new Color( '#6d7a80' ), STEEL = new Color( '#8b9094' ), DARK = new Color( '#3b3e41' ), UNIT = new Color( '#d8d8d3' ), LIT = new Color( 1, 1, 1 ), CASE = new Color( '#77797b' );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;
export const TOKYO = new Set( [ 'japan_flats', 'tokyo_office' ] );
// Floors up that have real balconies; over them they're in the picture.
const BUILT = 9;

// ctx: as fronts.js's raiseFront, and { signs (tokyo-signs.js's), facade( floors ) (what its plain wall would wear) }
export function raiseTokyo( ctx, a, b, street ) {

	const { walls, plain, iron, signs, kit, name, tint, at, foot, floors, storey, eave, seed, index, facade } = ctx;
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const own = kit.base( name ), dressing = kit.base( 'tokyo_trim' ), shade = new Color();
	const tile = ( n, column, base = dressing, whose = seed ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
	const face = ( u0, u1, y0, y1, cells, wears ) => walls.slab( spot( u0, 0, y0 ), spot( u1, 0, y0 ), spot( u1, 0, y1 ), spot( u0, 0, y1 ), tint, cells, wears );
	const box = ( v0, v1, k ) => [ [ k, v0 ], [ k + 1, v0 ], [ k + 1, v1 ], [ k, v1 ] ];
	const flats = name === 'japan_flats', n = Math.max( 1, Math.round( L / ( flats ? 4 : 4.4 ) ) ), W = L / n, tight = W < 3;
	const door = n === 1 ? - 1 : chance( index, 1 ) < 0.5 ? 0 : n - 1;
	const shops = ! tight && ( street.shop || chance( index, 3 ) < ( flats ? 0.16 : 0.34 ) );
	// Whether it has balconies on the street (some face the other way), and how far they can stand out over it.
	const out = Math.min( 1.15, Math.max( 0, street.room + 0.75 ) ), balconies = flats && ! TOUCH && L > 5 && floors > 2 && out > 0.5 && chance( index, 4 ) < 0.8;
	const tops = [];
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, mid = ( u0 + u1 ) / 2;
		const g0 = at( a.x + ux * u0, a.y + uy * u0 ), g1 = at( a.x + ux * u1, a.y + uy * u1 );
		let g = Math.max( g0, g1, at( a.x + ux * mid, a.y + uy * mid ) ) - 0.06;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		tops.push( first );
		const whose = seed + k * 131;
		face( u0, u1, g, first, box( 0, 1, k ), k === door ? tile( left, flats ? LOBBY : WAY_IN, flats ? dressing : own ) : shops ? tile( left, chance( index + k, 5 ) < 0.14 ? SHUTTER : SHOP, dressing, whose ) : tile( left, flats ? chance( index, 6 ) < 0.5 ? LOBBY : WINDOWS : chance( index + k, 6 ) < 0.3 ? SHUTTER : WIDE, flats && chance( index, 6 ) >= 0.5 ? own : dressing ) );
		shade.copy( tint ).lerp( CONCRETE, 0.7 );
		plain.slab( spot( u0, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, g ), spot( u0, 0, g ), shade );
		if ( left < 2 ) continue;
		// Over it, the floors behind balconies, then the wall as it would be.
		const high = balconies ? Math.min( left, BUILT + 1 ) : 1, up = first + ( high - 1 ) * storey;
		if ( high > 1 ) face( u0, u1, first, up, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, high ], [ k, high ] ], tile( left, DOORS ) );
		if ( left > high ) face( u0, u1, up, eave, [ [ k, high ], [ k + 1, high ], [ k + 1, left ], [ k, left ] ], flats || n === 1 || k !== door ? facade( left ) : tile( left, FILM, own ) );

	}

	const highest = Math.max( ...tops ), up = Math.max( 0, Math.round( ( eave - highest ) / storey ) );
	if ( balconies ) for ( let f = 0; f < Math.min( up, BUILT ); f ++ ) balcony( highest + f * storey, f );
	if ( signs && L > 3.2 && up > 0 && ( ! flats || street.shop && ! balconies ) ) hung();
	return { laid: [], hedges: [] };

	function balcony( y, f ) {

		const s = 0.12, t = L - 0.12, thick = 0.18, kind = Math.floor( chance( index, 7 ) * 5 ), high = 1.08;
		const front = kind === 0 ? WHITE : kind === 1 ? FROST : kind === 2 ? SMOKE : shade.copy( tint ).lerp( WHITE, kind === 3 ? 0.45 : 0 );
		plain.slab( spot( s, 0, y - thick ), spot( t, 0, y - thick ), spot( t, out, y - thick ), spot( s, out, y - thick ), CONCRETE );
		plain.slab( spot( s, out, y ), spot( t, out, y ), spot( t, 0, y ), spot( s, 0, y ), CONCRETE );
		if ( kind === 4 && f < 5 ) {

			plain.slab( spot( s, out, y - thick ), spot( t, out, y - thick ), spot( t, out, y + 0.08 ), spot( s, out, y + 0.08 ), WHITE );
			strip( iron, spot( s, out - 0.03, y + 0.06 ), spot( t, out - 0.03, y + 0.06 ), high, t - s, BARS, DARK );

		} else {

			// (Glass has the slab's edge showing under it.)
			const glass = kind === 1 || kind === 2, y0 = glass ? y + 0.1 : y - thick;
			if ( glass ) plain.slab( spot( s, out, y - thick ), spot( t, out, y - thick ), spot( t, out, y + 0.1 ), spot( s, out, y + 0.1 ), WHITE );
			plain.slab( spot( s, out, y0 ), spot( t, out, y0 ), spot( t, out, y + high ), spot( s, out, y + high ), front );
			plain.slab( spot( s, out, y + high ), spot( t, out, y + high ), spot( t, out - 0.12, y + high ), spot( s, out - 0.12, y + high ), glass ? STEEL : WHITE );

		}
		// Its ends, up to the ceiling on some, and the boards between neighbours.
		const wing = chance( index, 8 ) < 0.45 && f < up - 1 ? storey - thick : high;
		plain.slab( spot( s, 0, y - thick ), spot( s, out, y - thick ), spot( s, out, y + wing ), spot( s, 0, y + wing ), tint );
		plain.slab( spot( t, out, y - thick ), spot( t, 0, y - thick ), spot( t, 0, y + wing ), spot( t, out, y + wing ), tint );
		if ( f < 6 ) for ( let k = 2; k < n; k += 2 ) {

			const u = k * W;
			for ( const d of [ - 0.02, 0.02 ] ) d < 0 ? plain.slab( spot( u + d, 0, y ), spot( u + d, out - 0.05, y ), spot( u + d, out - 0.05, y + 2 ), spot( u + d, 0, y + 2 ), WHITE ) : plain.slab( spot( u + d, out - 0.05, y ), spot( u + d, 0, y ), spot( u + d, 0, y + 2 ), spot( u + d, out - 0.05, y + 2 ), WHITE );

		}
		// An air conditioner hung from the ceiling over it.
		if ( f < 4 ) for ( let k = 0; k < n; k += 3 ) if ( chance( index + f * 7 + k, 9 ) < 0.3 ) unit( ( k + 0.3 ) * W, y + storey - thick - 0.72 );

	}

	function unit( u, y ) {

		const w = 0.74, h = 0.55, o0 = 0.3, o1 = 0.62;
		plain.slab( spot( u, o1, y ), spot( u + w, o1, y ), spot( u + w, o1, y + h ), spot( u, o1, y + h ), UNIT );
		plain.slab( spot( u, o0, y ), spot( u + w, o0, y ), spot( u + w, o1, y ), spot( u, o1, y ), UNIT );
		plain.slab( spot( u, o0, y ), spot( u, o1, y ), spot( u, o1, y + h ), spot( u, o0, y + h ), UNIT );
		plain.slab( spot( u + w, o1, y ), spot( u + w, o0, y ), spot( u + w, o0, y + h ), spot( u + w, o1, y + h ), UNIT );

	}

	// Its signs: a blade to a floor up one edge, and boards across the front of some.
	function hung() {

		const room = Math.min( 1.05, street.room + 1.1 ), pick = ( k, of ) => Math.floor( chance( index + k * 17, 12 ) * of );
		if ( room > 0.6 && chance( index, 10 ) < ( street.busy ? 0.92 : street.shop ? 0.72 : 0.14 ) ) {

			// (Where it's all signs some go up as one, two or three floors to a word and wider.)
			const right = chance( index, 11 ) < 0.5, whole = street.busy && up > 3 && chance( index, 16 ) < 0.45, step = whole ? Math.min( 3, Math.floor( up / 2 ) ) : 1;
			const wide = whole ? Math.min( 1.7, room + 0.5 ) : room - 0.16, most = Math.min( up, TOUCH ? 4 : 8 ), tall = Math.min( storey * ( step - 0.06 ), wide * 3 );
			for ( const end of L > ( street.busy ? 11 : 16 ) && ! TOUCH ? [ right, ! right ] : [ right ] ) for ( let f = 0; f + step <= most; f += step ) {

				if ( chance( index + f, 13 + end ) < ( street.busy ? 0.05 : 0.12 ) ) continue;
				const u = end ? L - 0.4 : 0.4, y = highest + f * storey + 0.12, d = 0.11, [ u0, v0, u1, v1 ] = blade( pick( f + ( end ? 40 : 0 ), BLADES ) );
				const face = [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ];
				signs.quad( spot( u - d, 0.16, y ), spot( u - d, 0.16 + wide, y ), spot( u - d, 0.16 + wide, y + tall ), spot( u - d, 0.16, y + tall ), face, LIT );
				signs.quad( spot( u + d, 0.16 + wide, y ), spot( u + d, 0.16, y ), spot( u + d, 0.16, y + tall ), spot( u + d, 0.16 + wide, y + tall ), face, LIT );
				signs.quad( spot( u - d, 0.16 + wide, y ), spot( u + d, 0.16 + wide, y ), spot( u + d, 0.16 + wide, y + tall ), spot( u - d, 0.16 + wide, y + tall ), BOX, CASE );
				if ( ! f ) signs.quad( spot( u - d, 0.16, y ), spot( u + d, 0.16, y ), spot( u + d, 0.16 + wide, y ), spot( u - d, 0.16 + wide, y ), BOX, CASE );

			}

		}
		if ( flats ) return;
		// A board on the roof, on legs, over the busiest streets.
		if ( street.busy && up > 2 && L > 7 && chance( index, 17 ) < 0.3 ) lay( L / 2, eave + 1.3, Math.min( L * 0.9, 13 ), 0.05, pick( 200, BOARDS ), true );
		for ( let f = 0; f < Math.min( up, street.busy ? 5 : 3 ); f ++ ) for ( let k = 0; k < n; k ++ ) {

			if ( chance( index + k * 5 + f * 31, 15 ) > ( street.busy ? f ? 0.3 : 0.7 : street.shop ? f ? 0.2 : 0.42 : 0.05 ) ) continue;
			const wide = Math.min( W * 0.86, 3.6 ), tall = wide / 4;
			lay( ( k + 0.5 ) * W, tops[ k ] + f * storey - tall * 0.42, wide, 0.14, pick( k + f * 9 + 90, BOARDS ) );

		}

		function lay( mid, y, wide, o, which, back = false ) {

			const tall = wide / 4, [ u0, v0, u1, v1 ] = board( which );
			signs.quad( spot( mid - wide / 2, o, y ), spot( mid + wide / 2, o, y ), spot( mid + wide / 2, o, y + tall ), spot( mid - wide / 2, o, y + tall ), [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ], LIT );
			if ( back ) signs.quad( spot( mid + wide / 2, o - 0.4, y ), spot( mid - wide / 2, o - 0.4, y ), spot( mid - wide / 2, o - 0.4, y + tall ), spot( mid + wide / 2, o - 0.4, y + tall ), BOX, CASE );
			if ( back ) for ( const s of [ - 0.36, - 0.12, 0.12, 0.36 ] ) strip( iron, spot( mid + wide * s - 0.08, o - 0.2, y - 1.4 ), spot( mid + wide * s + 0.08, o - 0.2, y - 1.4 ), 1.5, 0.16, BARS, DARK );
			signs.quad( spot( mid - wide / 2, 0, y ), spot( mid - wide / 2, o, y ), spot( mid - wide / 2, o, y + tall ), spot( mid - wide / 2, 0, y + tall ), BOX, CASE );
			signs.quad( spot( mid + wide / 2, o, y ), spot( mid + wide / 2, 0, y ), spot( mid + wide / 2, 0, y + tall ), spot( mid + wide / 2, o, y + tall ), BOX, CASE );

		}

	}

}
