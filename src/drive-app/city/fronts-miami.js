import { Color } from 'three';
import { BARS, strip } from './ironwork.js';
import { BLADES, BOARDS, blade, board, BOX, mural, MURALS, tube } from './miami-signs.js';

// A Miami building's front built out from the wall, as fronts.js does San Francisco's. Three kinds: a hotel of the thirties
// in South Beach (a ledge right across over each floor's windows, a pylon up the middle with its name, bands of colour, neon,
// a porch along the sidewalk); a tower of flats (white balconies one over another, a garage behind screens under them); and
// a warehouse, painted from end to end in Wynwood. The walls' pictures are make-walls.py's (`south_beach`, `miami_condo`,
// `miami_trim`), the signs' and murals' scripts/miami/signs.py's.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// miami_trim's tiles, and the few of the walls' own that are asked for by name.
const BAR = 0, SHOP = 1, SHUTTER = 2, LOBBY = 3, BLOCKS = 4;
const LOUVRES = 0, GLASS = 3;
const WHITE = new Color( '#f4f1ea' ), CREAM = new Color( '#efe6d3' ), RAIL = new Color( '#a9c4c6' ), SMOKE = new Color( '#7d949a' ), STEEL = new Color( '#d5d8d8' ), LIT = new Color( 1, 1, 1 ), CASE = new Color( '#d9d7d0' );
// The colours a hotel's bands, pylon and porch are picked out in.
const BANDS = [ '#4fb3ad', '#e58a86', '#5f9fc4', '#e9b75c', '#8cc2a0', '#d9759a', '#2f7f8c', '#e8a07a' ].map( c => new Color( c ) );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;
export const MIAMI = new Set( [ 'south_beach', 'miami_condo', 'industrial' ] );
// Floors up that have real balconies; over them they're in the picture.
const BUILT = 12;

// ctx: as fronts.js's raiseFront, and { signs (miami-signs.js's), facade( floors ) (what its plain wall would wear) }
export function raiseMiami( ctx, a, b, street ) {

	const { walls, plain, iron, signs, kit, name, tint, at, foot, floors, storey, eave, seed, index, facade } = ctx;
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const own = kit.base( name ), dressing = kit.base( 'miami_trim' ), shade = new Color();
	const tile = ( n, column, base = dressing, whose = seed ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
	const face = ( u0, u1, y0, y1, cells, wears, out = 0 ) => walls.slab( spot( u0, out, y0 ), spot( u1, out, y0 ), spot( u1, out, y1 ), spot( u0, out, y1 ), tint, cells, wears );
	const box = ( v0, v1, k ) => [ [ k, v0 ], [ k + 1, v0 ], [ k + 1, v1 ], [ k, v1 ] ];
	// A block standing out of the wall: its front, its two ends, its top and its underside.
	const block = ( u0, u1, o0, o1, y0, y1, colour, under = true ) => {

		plain.slab( spot( u0, o1, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o1, y1 ), colour );
		plain.slab( spot( u0, o0, y0 ), spot( u0, o1, y0 ), spot( u0, o1, y1 ), spot( u0, o0, y1 ), colour );
		plain.slab( spot( u1, o1, y0 ), spot( u1, o0, y0 ), spot( u1, o0, y1 ), spot( u1, o1, y1 ), colour );
		plain.slab( spot( u0, o1, y1 ), spot( u1, o1, y1 ), spot( u1, o0, y1 ), spot( u0, o0, y1 ), colour );
		if ( under ) plain.slab( spot( u0, o0, y0 ), spot( u1, o0, y0 ), spot( u1, o1, y0 ), spot( u0, o1, y0 ), colour );

	};
	const sheet = ( u0, u1, y0, y1, out, [ s0, t0, s1, t1 ] ) => signs.quad( spot( u0, out, y0 ), spot( u1, out, y0 ), spot( u1, out, y1 ), spot( u0, out, y1 ), [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );

	const hotel = name === 'south_beach', flats = name === 'miami_condo';
	const n = Math.max( 1, Math.round( L / ( hotel ? 4.2 : flats ? 4.4 : 5 ) ) ), W = L / n, middle = ( n - 1 ) / 2;
	const door = Math.round( n > 2 ? middle : chance( index, 1 ) * ( n - 1 ) );
	const shops = W > 2.6 && ( street.shop || hotel && chance( index, 2 ) < 0.3 );
	const parked = flats && floors > 12 ? Math.min( 7, 2 + Math.floor( floors / 9 ) ) : 0, screens = chance( index, 3 ) < 0.5;
	const out = Math.min( hotel ? 0.55 : 1.55, Math.max( 0, street.room + 0.9 ) ), balconies = flats && ! TOUCH && L > 6 && floors > 2 && out > 0.7;
	const tops = [], feet = [];
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, mid = ( u0 + u1 ) / 2;
		const g0 = at( a.x + ux * u0, a.y + uy * u0 ), g1 = at( a.x + ux * u1, a.y + uy * u1 );
		let g = Math.max( g0, g1, at( a.x + ux * mid, a.y + uy * mid ) ) - 0.06;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		tops.push( first ), feet.push( g );
		const whose = seed + k * 131;
		const wears = flats || hotel ? k === door ? tile( left, LOBBY ) : shops ? tile( left, hotel && chance( index, 4 ) < 0.6 ? BAR : SHOP, dressing, whose ) : flats ? parked ? tile( left, screens ? BLOCKS : LOUVRES, screens ? dressing : own ) : tile( left, GLASS, own ) : facade( left ) : facade( left );
		face( u0, u1, g, first, box( 0, 1, k ), wears );
		shade.copy( tint ).lerp( CREAM, 0.4 );
		plain.slab( spot( u0, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, g ), spot( u0, 0, g ), shade );
		if ( left < 2 ) { if ( eave > first + 0.02 ) face( u0, u1, first, eave, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, left ], [ k, left ] ], facade( left ) ); continue; }
		// Over it: the garage's floors behind their screens, those behind balconies, then the wall as it would be.
		const cars = Math.min( left - 1, parked ), high = balconies ? Math.min( left, 1 + cars + BUILT ) : 1 + cars, level = v => v === left ? eave : first + ( v - 1 ) * storey;
		const cells = ( v0, v1 ) => [ [ k, v0 ], [ k + 1, v0 ], [ k + 1, v1 ], [ k, v1 ] ];
		if ( cars ) face( u0, u1, first, level( 1 + cars ), cells( 1, 1 + cars ), tile( left, screens ? BLOCKS : LOUVRES, screens ? dressing : own ) );
		if ( high > 1 + cars ) face( u0, u1, level( 1 + cars ), level( high ), cells( 1 + cars, high ), tile( left, GLASS, own ) );
		if ( left > high ) face( u0, u1, level( high ), eave, cells( high, left ), facade( left ) );

	}

	const highest = Math.max( ...tops ), up = Math.max( 0, Math.round( ( eave - highest ) / storey ) ), ground = Math.max( ...feet );
	if ( flats ) {

		if ( balconies ) for ( let f = parked; f < Math.min( up, parked + BUILT ); f ++ ) balcony( highest + f * storey );
		// The slab its lobby stands behind.
		if ( street.room > 1.2 && L > 7 ) block( ( door - 0.1 ) * W, ( door + 1.1 ) * W, 0, Math.min( 2.6, street.room - 0.4 ), highest - 0.42, highest - 0.16, WHITE );

	} else if ( hotel ) deco();
	else works();
	return { laid: [], hedges: [] };

	function balcony( y ) {

		const kind = Math.floor( chance( index, 7 ) * 4 ), pairs = chance( index, 8 ) < 0.4 && n > 3, s = 0.18, high = 1.08;
		for ( let k = 0; k < n; k += pairs ? 2 : n ) {

			const u0 = k * W + s, u1 = Math.min( L, ( k + ( pairs ? 2 : n ) ) * W ) - s;
			block( u0, u1, 0, out, y - 0.22, y, WHITE );
			if ( kind === 3 ) strip( iron, spot( u0, out - 0.04, y ), spot( u1, out - 0.04, y ), high, u1 - u0, BARS, STEEL );
			else {

				const glass = kind === 2 ? SMOKE : RAIL;
				plain.slab( spot( u0, out - 0.05, y + 0.07 ), spot( u1, out - 0.05, y + 0.07 ), spot( u1, out - 0.05, y + high ), spot( u0, out - 0.05, y + high ), glass );
				plain.slab( spot( u1, out - 0.1, y + 0.07 ), spot( u0, out - 0.1, y + 0.07 ), spot( u0, out - 0.1, y + high ), spot( u1, out - 0.1, y + high ), glass );
				block( u0, u1, out - 0.11, out - 0.03, y + high, y + high + 0.05, STEEL, false );

			}
			for ( const [ u, way ] of [ [ u0, 1 ], [ u1, - 1 ] ] ) plain.slab( ...( way > 0 ? [ spot( u, 0, y ), spot( u, out - 0.05, y ), spot( u, out - 0.05, y + high ), spot( u, 0, y + high ) ] : [ spot( u, out - 0.05, y ), spot( u, 0, y ), spot( u, 0, y + high ), spot( u, out - 0.05, y + high ) ] ), kind === 3 ? WHITE : RAIL );

		}

	}

	function deco() {

		const band = BANDS[ Math.floor( chance( index, 9 ) * BANDS.length ) ], neon = Math.floor( chance( index, 10 ) * 8 ), glows = signs && chance( index, 11 ) < 0.75;
		// The pylon, up the middle of most and at one end of some, its shoulders stepping down to the parapet.
		const tall = L > 7 && up > 0 && chance( index, 12 ) < 0.85, wide = Math.min( 3.2, Math.max( 2, L * 0.17 ) ), side = chance( index, 13 );
		const c = L < 11 && side < 0.5 ? side < 0.25 ? wide / 2 + 0.2 : L - wide / 2 - 0.2 : L / 2, crown = eave + ( up > 3 ? 3.4 : 2.2 ) + chance( index, 14 ) * 1.2;
		if ( tall ) {

			shade.copy( tint ).lerp( WHITE, chance( index, 15 ) < 0.5 ? 0.75 : 0.25 );
			block( c - wide / 2, c + wide / 2, - 0.45, 0.38, highest - 0.05, crown, shade.clone() );
			for ( const [ far, high ] of [ [ 0.75, 0.62 ], [ 1.5, 0.3 ] ] ) for ( const way of [ - 1, 1 ] ) {

				const e0 = c + way * wide / 2, e1 = Math.max( 0, Math.min( L, e0 + way * far ) );
				if ( Math.abs( e1 - e0 ) > 0.2 ) block( Math.min( e0, e1 ), Math.max( e0, e1 ), - 0.35, 0.12 + 0.1 * high, eave - 0.1, eave + ( crown - eave ) * high, tint );

			}
			// Its fins, or bands of colour across it, and its name down it.
			if ( chance( index, 16 ) < 0.5 ) for ( const t of [ - 0.36, 0.36 ] ) block( c + wide * t - 0.09, c + wide * t + 0.09, 0.38, 0.55, highest + 0.4, crown + 0.7, band );
			else for ( let j = 0; j < 3; j ++ ) block( c - wide / 2 - 0.03, c + wide / 2 + 0.03, 0, 0.44, crown - 0.32 - j * 0.3, crown - 0.18 - j * 0.3, band );
			if ( signs ) {

				const room = crown - highest - 1.7, w = Math.min( wide * 0.42, room / 4 );
				if ( w > 0.4 ) sheet( c - w / 2, c + w / 2, highest + 0.45, highest + 0.45 + w * 4, 0.46, blade( Math.floor( chance( index, 17 ) * BLADES ) ) );
				if ( glows ) for ( const t of [ - 0.5, 0.5 ] ) sheet( c + wide * t - 0.04, c + wide * t + 0.04, highest + 0.2, crown, 0.4, tube( neon ) );

			}

		}
		// The ledges, either side of it.
		const parts = tall ? [ [ 0, c - wide / 2 ], [ c + wide / 2, L ] ] : [ [ 0, L ] ];
		for ( const [ u0, u1 ] of parts ) {

			if ( u1 - u0 < 0.8 ) continue;
			for ( let f = 0; f < Math.min( up, 9 ); f ++ ) {

				const y = highest + f * storey + storey * 0.81;
				if ( out > 0.3 ) block( u0, u1, 0, out, y, y + 0.13, WHITE );
				if ( glows && f === up - 1 && out > 0.3 ) sheet( u0, u1, y + 0.03, y + 0.1, out + 0.015, tube( neon ) );

			}
			for ( let j = 0; j < 3; j ++ ) block( u0, u1, 0, 0.05, eave - 0.14 - j * 0.17, eave - 0.05 - j * 0.17, band, false );

		}
		// The porch: a flat roof on posts along the sidewalk, its name along the edge.
		const deep = Math.min( 3, street.room - 0.35 );
		if ( deep > 1.4 && L > 7 && chance( index, 18 ) < 0.8 ) {

			const y = highest - 0.62, edge = chance( index, 19 ) < 0.5 ? WHITE : band;
			block( 0.3, L - 0.3, 0, deep, y, y + 0.3, edge );
			const posts = Math.max( 2, Math.round( L / 4.4 ) );
			for ( let k = 0; k <= posts; k ++ ) { const u = 0.55 + ( L - 1.1 ) * k / posts; block( u - 0.13, u + 0.13, deep - 0.4, deep - 0.14, ground - 0.5, y, WHITE, false ); }
			if ( glows ) sheet( 0.3, L - 0.3, y + 0.02, y + 0.09, deep + 0.015, tube( ( neon + 1 ) % 8 ) );
			if ( signs ) { const w = Math.min( 4.6, L * 0.5 ), h = w / 4; named( L / 2, w, y + 0.3, h, deep - 0.06 ); }

		} else if ( signs && shops && L > 6 ) { const w = Math.min( 4, L * 0.5 ); named( L * ( chance( index, 20 ) < 0.5 ? 0.28 : 0.72 ), w, highest - 0.35, w / 4, 0.16 ); }

	}

	function named( mid, w, y, h, o ) {

		sheet( mid - w / 2, mid + w / 2, y, y + h, o, board( Math.floor( chance( index, 21 ) * BOARDS ) ) );
		signs.quad( spot( mid + w / 2, o - 0.1, y ), spot( mid - w / 2, o - 0.1, y ), spot( mid - w / 2, o - 0.1, y + h ), spot( mid + w / 2, o - 0.1, y + h ), BOX, CASE );
		for ( const u of [ mid - w / 2, mid + w / 2 ] ) signs.quad( spot( u, o - 0.1, y ), spot( u, o, y ), spot( u, o, y + h ), spot( u, o - 0.1, y + h ), BOX, CASE );
		signs.quad( spot( mid - w / 2, o, y + h ), spot( mid + w / 2, o, y + h ), spot( mid + w / 2, o - 0.1, y + h ), spot( mid - w / 2, o - 0.1, y + h ), BOX, CASE );

	}

	// A warehouse: where the hood is all murals one or more across the whole front, then its roller doors over them.
	function works() {

		const y0 = Math.min( ...feet ) + 0.05, y1 = eave - 0.12, high = y1 - y0;
		if ( street.busy && signs && L > 3.5 && high > 2.4 && chance( index, 22 ) < 0.86 ) {

			const m = Math.max( 1, Math.round( L / ( high * 1.7 ) ) ), w = L / m, from = Math.floor( chance( index, 23 ) * MURALS );
			for ( let k = 0; k < m; k ++ ) {

				// (As much of the picture as fits the stretch of wall: never stretched.)
				const [ s0, t0, s1, t1 ] = mural( ( from + k * 3 ) % MURALS ), s = Math.min( 1, w / high ), t = Math.min( 1, high / w ), ds = ( s1 - s0 ) * ( 1 - s ) / 2, dt = ( t1 - t0 ) * ( 1 - t ) / 2;
				sheet( k * w, ( k + 1 ) * w, y0, y1, 0.05, [ s0 + ds, t0 + dt, s1 - ds, t1 - dt ] );

			}

		}
		const doors = Math.max( 1, Math.round( L / 13 ) );
		if ( L > 6 ) for ( let k = 0; k < doors; k ++ ) if ( chance( index + k * 7, 24 ) < 0.8 ) {

			const u = L * ( k + 0.2 + chance( index + k, 25 ) * 0.6 ) / doors, w = 1.75, g = at( a.x + ux * u, a.y + uy * u ) - 0.04;
			if ( u < w + 0.3 || u > L - w - 0.3 ) continue;
			face( u - w, u + w, g, g + Math.min( 3.3, high - 0.4 ), box( 0, 1, k ), tile( 1, chance( index + k, 26 ) < 0.6 ? SHUTTER : SHOP, dressing, seed + k * 57 ), 0.09 );

		}

	}

}
