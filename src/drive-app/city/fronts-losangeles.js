import { Color } from 'three';
import { BARS, RAIL, strip } from './ironwork.js';
import { chance, IRON, TOUCH, wallOf, WHITE } from './fronts-usa.js';

// A Los Angeles building's front built out from the wall, as fronts.js does San Francisco's. Spanish flats of the twenties: a skirt of
// clay tiles, a wooden balcony, a tiled doorway behind hedges. A "dingbat": a stucco box on thin poles over its own parking,
// a starburst on it. The low shops along the boulevards: a sign as wide as the shop, a blade over the sidewalk, a
// poster on the roof. The walls' pictures are make-walls.py's (`la_…`), the signs' scripts/usa/signs.py's.
export const ANGELENO = new Set( [ 'la_spanish', 'la_dingbat', 'la_strip', 'loft', 'chi_school', 'deco' ] );
const UPPER = 1, BLANK = 2, WAY_IN = 3, TILES = 4;
const STAND = 0, GRILLE = 1, GLASS = 2, ROLLER = 3, COURT = 4;
const TIMBER = new Color( '#4a3426' ), CLAY = new Color( '#c07a54' ), CONCRETE = new Color( '#b9b4aa' ), GOLD = new Color( '#c9a24a' );
const PAINTS = [ '#d8583a', '#2f7f8c', '#e9b23a', '#efeae0', '#3a4a6a', '#6f8f5a', '#e58aa0', '#1f2226' ].map( c => new Color( c ) );

export function raiseAngeleno( ctx, a, b, street ) {

	const { name, tint, floors, storey, eave, index, facade, iron, plain, walls, kit, deep: far = 9 } = ctx;
	const w = wallOf( ctx, a, b, street, { dressing: 'la_trim', part: name === 'la_strip' ? 4.8 : name === 'la_dingbat' ? 4.4 : name === 'la_spanish' ? 4.1 : 5.2 } );
	const { L, n, W, own, tile, face, cells, flat, level, block, spot } = w, r = k => chance( index, k ), paint = PAINTS[ Math.floor( r( 1 ) * PAINTS.length ) ];
	const door = n < 3 ? n - 1 : Math.floor( n / 2 );
	if ( name === 'la_dingbat' ) return dingbat();
	if ( name === 'la_spanish' ) return spanish();
	return shopsRow();

	function spanish() {

		const shops = street.shop && W > 2.6, balcony = floors > 1 && n > 2 && r( 2 ) < 0.55 && street.room > 0.2;
		w.parts( ( k, left, whose ) => shops ? tile( left, k === door && n > 2 ? COURT : [ GLASS, GRILLE, GLASS ][ Math.floor( chance( index + k * 7, 3 ) * 3 ) ], undefined, whose ) : tile( left, k === door ? WAY_IN : 0, own ), ( { k, u0, u1, first, left } ) => {

			if ( left < 2 ) return false;
			face( u0, u1, first, eave - storey, cells( k, 1, left - 1 ), tile( left, ( k + ( index | 0 ) ) % 3 === 1 ? BLANK : UPPER, own ) );
			face( u0, u1, eave - storey, eave, cells( k, 0, 1 ), tile( left, r( 4 ) < 0.45 && ( k === door || n < 3 ) ? 4 : ( k % 2 ? UPPER : BLANK ), own ) );
			return true;

		} );
		const { first, up } = w, reach = 0.75, y = eave - 0.12;
		// The skirt of tiles, on rafters' ends.
		if ( kit.has( 'sf_trim' ) ) walls.slab( spot( - 0.1, reach, y - 0.05 ), spot( L + 0.1, reach, y - 0.05 ), spot( L + 0.1, - 0.5, y + 0.6 ), spot( - 0.1, - 0.5, y + 0.6 ), WHITE, [ [ 0, 0.01 ], [ L / 3.4, 0.01 ], [ L / 3.4, 0.24 ], [ 0, 0.24 ] ], tile( 1, TILES, kit.base( 'sf_trim' ) ) );
		else plain.slab( spot( - 0.1, reach, y - 0.05 ), spot( L + 0.1, reach, y - 0.05 ), spot( L + 0.1, - 0.5, y + 0.6 ), spot( - 0.1, - 0.5, y + 0.6 ), CLAY );
		plain.slab( spot( - 0.1, 0, y - 0.1 ), spot( L + 0.1, 0, y - 0.1 ), spot( L + 0.1, reach, y - 0.06 ), spot( - 0.1, reach, y - 0.06 ), TIMBER );
		if ( ! TOUCH ) for ( let u = 0.3; u < L; u += 0.8 ) block( u - 0.05, u + 0.05, 0, reach - 0.08, y - 0.24, y - 0.08, TIMBER );
		// A long wooden balcony on brackets, its rail iron or turned wood.
		if ( balcony && up > 0 ) {

			const k0 = Math.floor( r( 5 ) * ( n - 1 ) ), u0 = k0 * W + 0.2, u1 = Math.min( L - 0.2, u0 + W * 2 - 0.4 ), at = first + ( up > 1 ? storey * Math.floor( r( 6 ) * ( up - 1 ) ) : 0 ), o = Math.min( 1.15, street.room + 0.6 );
			block( u0, u1, 0, o, at - 0.14, at, TIMBER );
			strip( iron, spot( u0, o - 0.05, at ), spot( u1, o - 0.05, at ), 1, u1 - u0, r( 7 ) < 0.5 ? RAIL : BARS, IRON );
			for ( const u of [ u0, u1 ] ) strip( iron, spot( u, 0, at ), spot( u, o - 0.05, at ), 1, o, BARS, IRON );
			for ( let u = u0 + 0.2; u < u1; u += 1.3 ) block( u - 0.07, u + 0.07, 0, o * 0.8, at - 0.42, at - 0.14, TIMBER );
			for ( const u of [ u0 + 0.06, ( u0 + u1 ) / 2, u1 - 0.06 ] ) block( u - 0.05, u + 0.05, o - 0.12, o - 0.02, at, at + 2.35, TIMBER, false );
			plain.slab( spot( u0 - 0.15, o + 0.15, at + 2.3 ), spot( u1 + 0.15, o + 0.15, at + 2.3 ), spot( u1 + 0.15, 0, at + 2.75 ), spot( u0 - 0.15, 0, at + 2.75 ), CLAY );

		}
		if ( shops ) boards( [ 0.62 ] );
		// A blade up the front of the bigger ones, as the old apartment houses had.
		else if ( floors > 4 && L > 14 && r( 8 ) < 0.5 ) w.blade( L * 0.5, eave - 5.6, 4.6, 0.3, 7 );
		const mid = ( door + 0.5 ) * W;
		return w.yard( shops ? [ [ 0, L ] ] : [ [ mid - 0.9, mid + 0.9 ] ], ! shops, 0.7 + r( 9 ) * 0.7 );

	}

	function dingbat() {

		const open = floors > 1 && L > 8 && far > 7 && street.room > 1, back = Math.min( 5.2, far - 3 ), stripes = r( 2 ) < 0.5;
		const parts = w.parts( ( k, left ) => open && k !== door ? null : tile( left, k === door ? WAY_IN : 0, own ), ( { k, u0, u1, first, left } ) => { face( u0, u1, first, eave, cells( k, 1, left ), tile( left, k === door ? BLANK : UPPER, own ) ); return true; } );
		const { first, up } = w;
		if ( open ) for ( const { k, u0, u1, g, low, left } of parts ) {

			if ( k === door ) { for ( const u of [ u0, u1 ] ) flat( u, 0, u, - back, low - 0.3, first, tint ); continue; }
			// The parking under it: its back wall, its ceiling, its floor, a pole at the front.
			face( u0, u1, g, first, cells( k, 0, 1 ), tile( left, 0, own ), - back );
			plain.slab( spot( u0, - back, first ), spot( u1, - back, first ), spot( u1, 0, first ), spot( u0, 0, first ), WHITE );
			level( u0, u1, - back, 0, g + 0.05, CONCRETE );
			for ( const [ u, end ] of [ [ u0, k === 0 ], [ u1, k === n - 1 ] ] ) { if ( end ) flat( u, 0, u, - back, low - 0.3, first, tint ); else if ( u === u0 || k + 1 === door ) block( u - 0.06, u + 0.06, - 0.3, - 0.18, low - 0.2, first, WHITE, false ); }

		}
		block( 0, L, 0, 0.12, first - 0.02, first + 0.3, paint );
		if ( stripes ) for ( let k = 0; k < n; k ++ ) if ( k % 2 ) block( k * W + 0.12, k * W + 0.3, 0, 0.16, first + 0.3, eave, paint );
		block( - 0.05, L + 0.05, - 0.2, 0.3, eave - 0.04, eave + 0.2, WHITE );
		// The starburst.
		if ( up > 0 ) {

			const u = ( door + 0.5 ) * W + ( n > 2 ? W * 0.9 : 0 ), y = eave - storey * 0.42, R = 0.85, c = r( 3 ) < 0.6 ? GOLD : paint;
			for ( let i = 0; i < 8; i ++ ) {

				const t = i / 8 * Math.PI, R1 = i % 2 ? R * 0.62 : R, du = Math.cos( t ), dy = Math.sin( t ), s = 0.035;
				plain.slab( spot( u - du * R1, 0.1, y - dy * R1 ), spot( u + dy * s, 0.13, y - du * s ), spot( u + du * R1, 0.1, y + dy * R1 ), spot( u - dy * s, 0.13, y + du * s ), c );

			}

		}
		return w.yard( open ? [ [ 0, L ] ] : [ [ door * W, ( door + 1 ) * W ] ], ! open, 0.6 );

	}

	// The shops: each with its own front and its own colour of band.
	function boards( [ at ] ) {

		if ( street.quiet ) return;	// (Dear shops, as along Rodeo Drive, go without the boulevards' signs.)
		let from = 0;
		for ( let k = 1; k <= n; k ++ ) {

			if ( k < n && chance( index + k, 31 ) < 0.45 && k - from < 2 ) continue;
			const u0 = from * W, u1 = k * W, one = index + k * 13;
			from = k;
			w.board( ( u0 + u1 ) / 2, w.first - at, Math.min( 6, ( u1 - u0 ) * 0.86 ), 0.26, Math.floor( chance( one, 32 ) * 16 ) );
			if ( ( w.up > 0 || street.busy ) && chance( one, 33 ) < ( street.busy ? 0.6 : 0.22 ) ) w.blade( u1 - 0.5, w.first + 0.5, Math.min( 4.4, Math.max( 2.6, w.up * storey - 0.4 ) ), 0.2, Math.floor( chance( one, 34 ) * 15 ) );

		}

	}

	function shopsRow() {

		const strips = name === 'la_strip', shops = street.shop || strips;
		w.parts( ( k, left, whose ) => {

			if ( ! shops ) return facade( left );
			const s = chance( index + k * 7, 5 );
			return ! strips || floors > 2 ? tile( left, s < 0.55 ? GLASS : GRILLE, undefined, whose ) : s < 0.34 ? tile( left, 0, own, whose ) : tile( left, s < 0.42 ? STAND : s < 0.62 ? GRILLE : s < 0.84 ? GLASS : ROLLER, undefined, whose );

		} );
		const { first, up } = w;
		if ( shops ) {

			if ( up ) block( 0, L, 0, 0.16, first - 0.12, first + 0.08, strips ? paint : WHITE );
			boards( [ up ? 0.02 : 0.95 ] );

		}
		if ( strips ) {

			// A parapet higher over the door, in the band's colour; or a skirt of tiles; or neither.
			const kind = r( 6 ), high = 0.7 + r( 7 ) * 0.9;
			if ( kind < 0.4 ) { const u0 = L * ( r( 8 ) < 0.5 ? 0 : 0.35 ), u1 = u0 + L * 0.65; block( u0, u1, - 0.25, 0.1, eave - 0.2, eave + high, tint ); block( u0, u1, - 0.27, 0.13, eave + high, eave + high + 0.14, paint ); }
			else if ( kind < 0.7 ) { plain.slab( spot( - 0.1, 0.9, eave - 0.3 ), spot( L + 0.1, 0.9, eave - 0.3 ), spot( L + 0.1, 0, eave + 0.35 ), spot( - 0.1, 0, eave + 0.35 ), CLAY ); plain.slab( spot( - 0.1, 0, eave - 0.36 ), spot( L + 0.1, 0, eave - 0.36 ), spot( L + 0.1, 0.9, eave - 0.31 ), spot( - 0.1, 0.9, eave - 0.31 ), TIMBER ); }
			else for ( let j = 0; j < 2; j ++ ) block( 0, L, 0, 0.06, eave - 0.2 - j * 0.24, eave - 0.08 - j * 0.24, paint, false );
			// A wall painted from end to end, where the neighbourhood does.
			// A poster on the roof, on legs.
			if ( w.signs && ! street.quiet && L > 9 && eave - w.ground < 11 && r( 9 ) < ( street.busy ? 0.42 : 0.1 ) ) {

				const s = Math.min( 6, L * 0.5 ), u = L * ( 0.3 + r( 10 ) * 0.4 ), y = eave + 1.5, o = - 1.1;
				for ( const t of [ - 0.35, 0.35 ] ) block( u + s * t - 0.09, u + s * t + 0.09, o - 0.5, o - 0.3, eave, y + s * 0.6, IRON, false );
				block( u - s / 2 - 0.12, u + s / 2 + 0.12, o - 0.3, o - 0.03, y - 0.12, y + s + 0.12, IRON );
				w.picture( u - s / 2, u + s / 2, y, y + s, [ 0, 1, 2, 3, 6 ][ Math.floor( r( 11 ) * 5 ) ], o );
				block( u - s / 2, u + s / 2, o, o + 0.7, y - 0.3, y - 0.22, IRON );

			}

		} else if ( up > 4 && L > 10 && shops && ! street.quiet && r( 12 ) < 0.3 ) w.blade( L * 0.5, first + storey, 7, 0.3, [ 7, 10, 13 ][ Math.floor( r( 13 ) * 3 ) ] );
		return w.yard( [ [ 0, L ] ], false );

	}

}
