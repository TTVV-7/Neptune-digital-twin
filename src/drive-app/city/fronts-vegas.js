import { Color } from 'three';
import { chance, IRON, wallOf, WHITE } from './fronts-usa.js';

// A Las Vegas building's front built out from the wall, as fronts.js does San Francisco's. A resort's hotel tower: light up its edges and
// along its crown, its name at the top, a lit porch for the cars. The long halls under them: screens as big as houses, bands of
// bulbs, a colonnade. Fremont Street's and the boulevard's low fronts: casino mouths open to the sidewalk, upright
// neon, motels, chapels. The walls' pictures are make-walls.py's (`lv_…`), the signs' scripts/usa/signs.py's.
export const VEGAN = new Set( [ 'lv_tower', 'lv_casino', 'la_strip' ] );
const MOUTH = 0, GIFTS = 1, CHAPEL = 2, PAWN = 3, MOTEL = 4;
const GOLD = new Color( '#d2a24c' ), SAND = new Color( '#e8dcc4' ), PLUM = new Color( '#4a1f3a' );
const PAINTS = [ '#c8302e', '#2f6f8c', '#e2a93a', '#7a2f6a', '#2f8a6a', '#e0673a' ].map( c => new Color( c ) );

export function raiseVegas( ctx, a, b, street ) {

	const { name, tint, floors, storey, eave, index, facade } = ctx;
	const w = wallOf( ctx, a, b, street, { dressing: 'lv_trim', part: name === 'lv_casino' ? 6 : name === 'lv_tower' ? 4.2 : 4.8 } );
	const { L, n, W, tile, block, own } = w, r = k => chance( index, k ), neon = Math.floor( r( 1 ) * 8 ), paint = PAINTS[ Math.floor( r( 2 ) * PAINTS.length ) ];

	if ( name === 'lv_tower' ) {

		w.parts( ( k, left ) => tile( left, Math.abs( k - ( n - 1 ) / 2 ) < 1 ? 3 : 0, own ) );
		const { up, first } = w;
		if ( up > 3 && L > 9 ) {

			for ( const u of [ 0.12, L - 0.12 ] ) w.tube( u - 0.1, u + 0.1, first, eave, 0.1, neon );
			w.tube( 0, L, eave - 0.35, eave - 0.1, 0.12, neon );
			block( 0, L, 0, 0.1, eave - 1.1, eave - 0.4, SAND, false );
			if ( r( 3 ) < 0.6 ) w.board( L / 2, eave - Math.min( 5, L * 0.12 ) - 1.2, Math.min( 26, L * 0.46 ), 0.3 );

		}
		porch( first );
		return w.yard( [ [ 0, L ] ], false );

	}

	if ( name === 'lv_casino' ) {

		w.parts( ( k, left ) => tile( left, k % 3 === 1 ? 3 : 0, own ) );
		const { first, up } = w, high = eave - first;
		// Bands of light at its head and over the colonnade; screens and upright signs between them.
		block( 0, L, 0, 0.5, first - 0.5, first + 0.1, GOLD );
		w.tube( 0, L, first - 0.3, first - 0.12, 0.52, 5 );
		block( - 0.1, L + 0.1, - 0.3, 0.35, eave - 0.35, eave + 0.5, SAND );
		w.tube( 0, L, eave - 0.1, eave + 0.12, 0.37, neon );
		if ( up > 0 && L > 8 ) {

			const s = Math.min( 12, high - 0.9 ), many = Math.max( 1, Math.floor( L / ( s * ( street.busy ? 1.7 : 3.2 ) ) ) );
			if ( s > 2.4 ) for ( let k = 0; k < many; k ++ ) {

				const u = L * ( k + 0.5 ) / many, one = index + k * 11;
				if ( chance( one, 5 ) < ( street.busy ? 0.9 : 0.4 ) ) { const wide = Math.min( s * 1.2, L * 0.9 ); block( u - wide / 2 - 0.15, u + wide / 2 + 0.15, 0, 0.28, first + 0.3, first + 0.6 + s, IRON ); w.picture( u - wide / 2, u + wide / 2, first + 0.45, first + 0.45 + s, Math.floor( chance( one, 6 ) * 8 ), 0.31 ); }
				if ( street.busy && chance( one, 7 ) < 0.6 ) w.blade( u + L / many / 2 - 0.8, first + 0.3, Math.min( high + 2, 10 ), 0.6, Math.floor( chance( one, 8 ) * 15 ) );

			}

		}
		porch( first );
		return w.yard( [ [ 0, L ] ], false );

	}

	// The low fronts.
	const motel = floors > 1 && floors < 4 && ! street.busy && ! street.shop, kinds = street.busy ? [ MOUTH, MOUTH, GIFTS, MOUTH, PAWN ] : [ GIFTS, PAWN, null, CHAPEL, GIFTS, PAWN, null ];
	const of = k => chance( index + k * 7, 5 );
	w.parts( ( k, left, whose ) => { const kind = motel ? MOTEL : kinds[ Math.floor( of( k ) * kinds.length ) ]; return kind === null ? tile( left, 0, own, whose ) : tile( left, kind, undefined, whose ); } );
	const { first, up } = w;
	if ( motel ) {

		for ( let f = 0; f < up; f ++ ) { const y = first + f * storey, o = Math.min( 1.3, street.room + 0.5 ); block( 0, L, 0, o, y - 0.14, y + 0.02, WHITE ); block( 0, L, o - 0.06, o, y + 0.9, y + 0.97, paint ); for ( let k = 0; k <= n; k ++ ) { const u = Math.min( L - 0.06, Math.max( 0.06, k * W ) ); block( u - 0.05, u + 0.05, o - 0.12, o - 0.02, y - storey, y + 1, paint, false ); } }
		w.board( L / 2, eave + 0.1, Math.min( 6, L * 0.5 ), 0.1, 7 );

	} else for ( let k = 0; k < n; k ++ ) {

		const mid = ( k + 0.5 ) * W, one = index + k * 13;
		w.board( mid, first - ( up ? 0.1 : 1 ), W * ( street.busy ? 0.94 : 0.78 ), 0.34, Math.floor( chance( one, 8 ) * 16 ) );
		if ( street.busy && chance( one, 9 ) < 0.6 ) w.blade( mid + W / 2 - 0.4, first + 0.7, Math.max( 3.6, Math.min( 9, up * storey + 1.5 ) ), 0.35, Math.floor( chance( one, 10 ) * 15 ) );

	}
	if ( street.busy ) {

		// A canopy of bulbs over the sidewalk.
		const o = Math.min( 2.2, street.room + 1 );
		if ( o > 0.9 ) { block( 0, L, 0, o, first - 0.55, first - 0.12, PLUM ); w.tube( 0, L, first - 0.42, first - 0.24, o + 0.02, neon ); w.tube( 0, L, first - 0.2, first - 0.14, o + 0.02, 5 ); }
		if ( up && L > 7 ) { const s = Math.min( up * storey - 1.4, L * 0.7, 9 ); if ( s > 2.4 && r( 11 ) < 0.6 ) w.picture( L / 2 - s * 0.6, L / 2 + s * 0.6, first + 1.1, first + 1.1 + s, Math.floor( r( 12 ) * 8 ), 0.12 ); }
		block( 0, L, - 0.25, 0.15, eave - 0.1, eave + 0.8, paint ); w.tube( 0, L, eave + 0.55, eave + 0.7, 0.17, neon + 2 );

	} else block( 0, L, - 0.25, 0.1, eave - 0.1, eave + 0.5, paint );
	return w.yard( [ [ 0, L ] ], false );

	// A roof out over where the cars pull up, its underside all light.
	function porch( first ) {

		const deep = Math.min( 9, street.room - 0.5 );
		if ( deep < 3 || L < 16 ) return;
		const half = Math.min( 9, L * 0.3 ), y = Math.max( first, w.ground + 4.6 );
		block( L / 2 - half, L / 2 + half, 0, deep, y, y + 1.1, GOLD );
		w.tube( L / 2 - half, L / 2 + half, y + 0.15, y + 0.4, deep + 0.03, 5 );
		w.board( L / 2, y + 1.1, Math.min( 10, half * 1.3 ), deep - 0.2 );
		for ( const s of [ - 1, 1 ] ) block( L / 2 + s * ( half - 0.6 ) - 0.4, L / 2 + s * ( half - 0.6 ) + 0.4, deep - 1.2, deep - 0.4, w.ground - 0.6, y, SAND, false );

	}

}
