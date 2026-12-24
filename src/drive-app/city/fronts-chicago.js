import { Color } from 'three';
import { fireEscape } from './ironwork.js';
import { chance, IRON, TOUCH, wallOf } from './fronts-usa.js';

// A Chicago building's front built out from the wall, as fronts.js does San Francisco's. A greystone or a brick two-flat: a bay up its
// whole height, a flight of stone steps to the door beside it, a deep cornice, a garden. A corner block on Milwaukee Avenue:
// shops between iron columns, a round turret over the corner, a tavern's neon, a name painted on the brick a hundred years ago.
// A Loop building of the 1890s, and its lofts: plate glass at the sidewalk, a fire escape, a cornice you can see from the
// next block. The walls' pictures are make-walls.py's (`chi_…`), the signs' scripts/usa/signs.py's.
export const CHICAGO = new Set( [ 'chi_greystone', 'chi_brick', 'chi_school', 'loft', 'tenement' ] );
const UPPER = 1, WAY_IN = 3, TOP = 4, BAY = 5;
const CORNER = 0, TAVERN = 1, PLATE = 2, FLATS = 3, DINER = 4;
const LIME = new Color( '#ddd6c6' ), STEP = new Color( '#aaa49a' ), COPPER = new Color( '#6f9a86' ), SLATE = new Color( '#4c5054' ), TIN = [ '#5f6f66', '#d9d2c0', '#6a3f34', '#3f4a52' ].map( c => new Color( c ) );

export function raiseChicago( ctx, a, b, street ) {

	const { name, tint, floors, storey, eave, index, facade, iron, plain, walls, turns } = ctx;
	const homes = name === 'chi_greystone' || name === 'chi_brick', w = wallOf( ctx, a, b, street, { dressing: 'chi_trim', part: name === 'chi_school' || name === 'loft' ? 5.2 : name === 'chi_brick' ? 4.1 : 3.8 } );
	const { L, n, W, own, tile, face, slope, cells, flat, level, block, spot } = w, r = k => chance( index, k );
	const shops = street.shop && W > 2.3, flip = r( 1 ) < 0.5, door = n < 4 ? flip ? 0 : n - 1 : Math.floor( n / 2 );
	const raised = homes && ! shops && floors > 1 && street.room > 2 && n > 1, out = Math.min( 1.05, street.room + 0.7 );
	const bays = homes && ! shops && floors > 1 && W > 2.8 && out > 0.45 && r( 2 ) < ( name === 'chi_greystone' ? 0.94 : 0.6 ), square_ = name === 'chi_brick' && r( 3 ) < 0.6;
	const crown = TIN[ Math.floor( r( 4 ) * TIN.length ) ], stone = name === 'chi_greystone' ? tint : LIME;
	// One shop to one or two parts of it, each its own front.
	const shopOf = k => Math.floor( ( k + ( flip ? 1 : 0 ) ) / 2 ), kinds = homes || name === 'tenement' ? [ CORNER, CORNER, TAVERN, PLATE, DINER ] : [ PLATE, CORNER, PLATE ];

	const parts = w.parts( ( k, left, whose ) => {

		if ( ! shops ) return name === 'loft' || name === 'tenement' ? facade( left ) : tile( left, k === door ? raised ? UPPER : WAY_IN : 0, own, whose );
		if ( k === door && n > 2 ) return tile( left, FLATS );
		return tile( left, kinds[ Math.floor( chance( index + shopOf( k ) * 7, 5 ) * kinds.length ) ], undefined, ctx.seed + shopOf( k ) * 131 );

	}, p => {

		const { k, u0, u1, mid, g, first, left } = p;
		if ( ! homes || left < 2 ) return false;
		const bay = bays && ( k !== door || n === 1 ) && ( n < 4 || ( k + n ) % 2 === 1 );
		if ( bay ) {

			// The bay, from the ground to the cornice: three sides, or square.
			face( u0, u1, first, eave, cells( k, 1, left ), tile( left, UPPER, own ) );
			const half = Math.min( W / 2 - 0.1, 1.75 ), s = square_ ? 0.05 : out * 0.75, q = [ [ mid - half, 0 ], [ mid - half + s, out ], [ mid + half - s, out ], [ mid + half, 0 ] ], us = [ 0, 0.25, 0.75, 1 ], y1 = eave - 0.1;
			for ( let i = 0; i < 3; i ++ ) {

				slope( ...q[ i ], ...q[ i + 1 ], g, y1, [ [ k + us[ i ] + 0.001, 0 ], [ k + us[ i + 1 ] - 0.001, 0 ], [ k + us[ i + 1 ] - 0.001, left ], [ k + us[ i ] + 0.001, left ] ], tile( 1, BAY, own ) );
				flat( ...q[ i ], ...q[ i + 1 ], p.low - 1, g, LIME );
				// Its roof, and the edge of that.
				const lip = v => [ mid + ( v[ 0 ] - mid ) * 1.08, v[ 1 ] ? v[ 1 ] + 0.18 : 0 ];
				flat( ...lip( q[ i ] ), ...lip( q[ i + 1 ] ), y1 - 0.1, y1 + 0.22, name === 'chi_greystone' ? crown : LIME );

			}
			plain.slab( spot( mid - half + s, out + 0.18, y1 + 0.22 ), spot( mid + half - s, out + 0.18, y1 + 0.22 ), spot( mid + half, 0, y1 + 0.34 ), spot( mid - half, 0, y1 + 0.34 ), SLATE );

		} else if ( raised && k === door ) {

			// The door at the head of its steps, half a floor up.
			const lift = Math.min( 1.25, Math.max( 0.35, street.room * 0.34 ) );
			face( u0, u1, g + lift, first + lift * 0.4, cells( k, 0, 1 ), tile( left, WAY_IN, own ), 0.03 );
			w.steps( mid, 0.85, g + lift, p.low, Math.min( street.room - 0.3, lift * 2.1 + 0.6 ), STEP, stone );
			if ( r( 6 ) < 0.45 ) { block( mid - 1.25, mid + 1.25, 0, 1.15, first + lift * 0.4 - 0.1, first + lift * 0.4 + 0.18, stone ); for ( const s of [ - 1, 1 ] ) block( mid + s * 1.05 - 0.11, mid + s * 1.05 + 0.11, 0.85, 1.07, g + lift, first + lift * 0.4 - 0.1, stone, false ); }
			face( u0, u1, first, eave, cells( k, 1, left ), tile( left, UPPER, own ) );

		} else face( u0, u1, first, eave, cells( k, 1, left ), tile( left, left > 2 && k % 2 ? 2 : UPPER, own ) );
		return true;

	} );

	const { first, up } = w;
	// Up at the top: the cornice, and on a brick front a parapet stepped up in the middle.
	const deep = name === 'chi_school' || name === 'loft' ? 0 : name === 'chi_greystone' ? 0.42 : 0.16;
	if ( deep ) { block( 0, L, 0, deep, eave - 0.42, eave - 0.18, name === 'chi_greystone' ? crown : LIME ); block( 0, L, 0, deep + 0.14, eave - 0.18, eave + 0.06, name === 'chi_greystone' ? crown : LIME ); }
	if ( name === 'chi_brick' || name === 'tenement' && r( 7 ) < 0.5 ) {

		const high = 0.7 + r( 8 ) * 0.6, half = L * ( 0.16 + r( 9 ) * 0.12 );
		block( 0, L, - 0.28, 0.02, eave, eave + high * 0.6, tint ); block( L / 2 - half, L / 2 + half, - 0.28, 0.03, eave + high * 0.6, eave + high * 1.25, tint );
		block( 0, L, - 0.32, 0.07, eave + high * 0.6, eave + high * 0.6 + 0.12, LIME ); block( L / 2 - half - 0.05, L / 2 + half + 0.05, - 0.32, 0.08, eave + high * 1.25, eave + high * 1.25 + 0.13, LIME );

	}
	if ( shops ) {

		// Between the shops, iron columns; over them a sign each, and one standing out from the wall.
		block( 0, L, 0, 0.14, first - 0.16, first + 0.06, homes ? LIME : IRON );
		let from = 0;
		for ( let k = 1; k <= n; k ++ ) {

			if ( k < n && shopOf( k ) === shopOf( k - 1 ) && k !== door && k - 1 !== door ) continue;
			const u0 = from * W, u1 = k * W, mine = shopOf( k - 1 ), wide = u1 - u0;
			from = k;
			if ( k < n ) block( u1 - 0.11, u1 + 0.11, 0, 0.14, parts[ k ].low - 0.3, first - 0.16, IRON, false );
			if ( n > 2 && k - 1 === door || chance( index + mine, 11 ) > 0.85 ) continue;
			w.board( ( u0 + u1 ) / 2, first - 0.2 + ( up ? 0.1 : - 0.5 ), Math.min( 4.4, wide * 0.78 ), 0.24, Math.floor( chance( index + mine * 13, 12 ) * 16 ) );
			if ( up && street.room + 1.4 > 1 && chance( index + mine, 13 ) < ( street.busy ? 0.75 : 0.34 ) ) w.blade( u1 - 0.6, first + 0.5, Math.min( up * storey - 0.6, 3.6 + chance( index + mine, 14 ) * 1.6 ), 0.22, Math.floor( chance( index + mine * 5, 15 ) * 15 ) );

		}
		// The turret over a corner.
		if ( homes && up > 0 && turns?.[ 1 ] > 1.1 && turns[ 1 ] < 2 && r( 16 ) < 0.62 ) turret();

	}
	if ( ! homes && up > 2 && n > 1 && ! TOUCH && r( 17 ) < 0.5 && ( name !== 'chi_school' || r( 18 ) < 0.4 ) ) {

		const k = r( 19 ) < 0.5 ? 0 : n - 1, mid = ( k + 0.5 ) * W, half = Math.min( 1.8, W / 2 - 0.25 );
		fireEscape( { iron, spot }, mid - half, mid + half, Array.from( { length: Math.min( up, 9 ) }, ( _, i ) => first + 0.12 + i * storey ) );

	}
	// (An old name on the brick, on a few plain walls near the top.)
	if ( ( name === 'loft' || name === 'tenement' ) && up > 2 && L > 9 && ! shops && r( 20 ) < 0.3 ) { const s = Math.min( L * 0.6, up * storey * 0.55, 9 ); w.picture( L / 2 - s / 2, L / 2 + s / 2, eave - 0.9 - s, eave - 0.9, [ 0, 1, 7 ][ Math.floor( r( 21 ) * 3 ) ], 0.06 ); }
	const mid = ( door + 0.5 ) * W;
	return w.yard( shops || ! homes ? [ [ 0, L ] ] : [ [ mid - 0.9, mid + 0.9 ] ], homes, 0.5 + r( 22 ) * 0.4 );

	function turret() {

		const R = Math.min( 1.7, W * 0.42 ), y0 = first + 0.1, y1 = eave + 0.5, sides = TOUCH ? 6 : 9, { a: A, ux, uy, nx, ny } = w.ends;
		// (Round the corner at the wall's far end, all of it that's outside: a little more than half.)
		const from = - Math.PI * 0.62, by = Math.PI * 1.75 / sides, on = ( i, q, y ) => { const t = from + i * by; return spot( L + Math.sin( t ) * R * q, Math.cos( t ) * R * q, y ); };
		for ( let i = 0; i < sides; i ++ ) {

			const c = i % 3 / 3;
			walls.slab( on( i, 1, y0 ), on( i + 1, 1, y0 ), on( i + 1, 1, y1 ), on( i, 1, y1 ), tint, [ [ c, 0 ], [ c + 0.333, 0 ], [ c + 0.333, up ], [ c, up ] ], tile( 1, BAY, own ) );
			plain.slab( on( i, 0.25, y0 - 0.9 ), on( i + 1, 0.25, y0 - 0.9 ), on( i + 1, 1, y0 ), on( i, 1, y0 ), LIME );
			plain.slab( on( i, 1.12, y1 - 0.1 ), on( i + 1, 1.12, y1 - 0.1 ), on( i + 1, 1.12, y1 + 0.2 ), on( i, 1.12, y1 + 0.2 ), LIME );
			plain.slab( on( i, 1.12, y1 + 0.2 ), on( i + 1, 1.12, y1 + 0.2 ), on( i + 1, 0.03, y1 + 0.2 + R * 1.7 ), on( i, 0.03, y1 + 0.2 + R * 1.7 ), COPPER );

		}

	}

}
