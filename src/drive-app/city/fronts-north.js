import { Color } from 'three';
import { chance, frontTools } from './front-tools.js';
import { BARS, RAIL, strip } from './ironwork.js';

// Montreal's flats built out from the wall, as fronts-sydney.js does Sydney's terraces: two or three homes one over another, each
// with its own front door, so an iron staircase climbs over the front garden to a balcony on the first floor; more balconies
// over that, and a brick parapet stepped up in the middle or a wooden cornice in the house's own colour. The pictures are
// scripts/walls_north.py's mtl_plex; the shops under them are `ldn_trim`'s. (Philadelphia's rows are fronts-america.js's.)

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// mtl_plex's tiles, in walls.js's order.
const GROUND = 0, UPPER = 1, DOORS = 2, WAY_IN = 3, TOP = 4;
export const NORTH = new Set( [ 'mtl_plex' ] );
// Metres of front to a picture, and pictures to a house.
const PART = 2.55, PER = 3;
const colours = list => list.map( hex => new Color( hex ) );
const IRONS = colours( [ '#17191b', '#17191b', '#1d2022', '#17191b', '#1f3a2f', '#5e1f1d', '#e6e4dc', '#e6e4dc', '#23324a', '#4a4d50' ] );
const TRIMS = colours( [ '#2f4a3c', '#6e2a26', '#e6e0d2', '#24364d', '#4a3a2e', '#7a7468', '#d9d2c2', '#8a5a2e', '#35586a' ] );
const COPING = new Color( '#c9c6be' ), BOARDS = new Color( '#8a8175' ), STONE = new Color( '#b5b1a8' ), PAVED = new Color( '#a7a299' );

// ctx and street: fronts.js's raiseFront.
export function raiseNorth( ctx, a, b, street ) {

	const { plain, iron, kit, tint, storey, eave, seed, index, roof } = ctx;
	const { L, ux, uy, nx, ny, spot, high, tile, face, cells, block, room, shops, stand } = frontTools( ctx, a, b, street );
	const n = Math.max( 1, Math.round( L / PART ) ), W = L / n, shade = new Color(), laid = [], hedges = [];
	const rail = ( p, q, tall, kind, colour ) => strip( iron, spot( ...p ), spot( ...q ), tall, Math.max( 1, Math.round( Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) / 0.5 ) ) * 0.5, kind, colour );
	for ( let k = 0; k < n; ) {

		// (Nothing left over too narrow to be a house of its own.)
		const count = n - k < PER * 1.7 ? n - k : PER, u0 = k * W, u1 = ( k + count ) * W, number = index + k, it = stand( u0, u1 ), { g, first, left } = it;
		const flip = ( seed + k ) % 2 === 1, door = flip ? k : k + count - 1, whose = seed + k * 131, small = count < 2 || W < 1.9;
		const metal = IRONS[ Math.floor( chance( number, 1 ) * IRONS.length ) ], paint = TRIMS[ Math.floor( chance( number, 2 ) * TRIMS.length ) ];
		const up = w => w === left ? eave : first + ( w - 1 ) * storey, wears = ( w, column ) => tile( w, column, undefined, whose );
		// How far a balcony comes out: over the garden, or a little over the sidewalk where the wall is on it.
		const deep = Math.min( 1.35, room + 0.9 ), hung = ! small && left > 1 && deep > 0.7;
		for ( let j = k; j < k + count; j ++ ) {

			const s = j * W, t = s + W, way = j === door && ! small;
			face( s, 0, t, 0, g, first, cells( j ), shops ? tile( left, ( whose >> 2 ) % 3, kit.base( 'ldn_trim' ), whose ) : wears( left, j === door ? WAY_IN : GROUND ) );
			for ( let w = 1; w < left; w ++ ) face( s, 0, t, 0, up( w ), up( w + 1 ), cells( j ), wears( left - w + 1, way && hung ? DOORS : w === left - 1 && ! roof ? TOP : UPPER ) );

		}
		if ( hung ) {

			const d0 = door * W, d1 = d0 + W, wide = chance( number, 3 ) < 0.45 && count > 2 ? W * 0.9 : 0.05;
			const s = Math.max( u0 + 0.1, d0 - ( flip ? 0 : wide ) ), t = Math.min( u1 - 0.1, d1 + ( flip ? wide : 0 ) );
			const stairs = ! shops && climb( flip ? t : s, flip ? 1 : - 1, flip ? u1 - t : s - u0, first, deep, metal );
			balcony( s, t, first, deep, metal, stairs, flip, stairs ? 'posts' : 'brackets', it );
			for ( let w = 2; w < left; w ++ ) if ( chance( number, 4 ) < 0.85 ) balcony( d0 + 0.1, d1 - 0.1, up( w ), Math.min( 1.15, deep ), metal, null, flip, 'brackets', it );
			if ( ! shops && room > 1.6 ) garden( u0, u1, ( d0 + d1 ) / 2, number );

		}
		if ( ! roof ) crown( u0, u1, chance( number, 5 ), paint, count );
		k += count;

	}
	return { laid, hedges };

	// A floor of boards on iron, a rail round it: `stairs` { side, from, to } leaves a way through at that end.
	function balcony( s, t, y, out, metal, stairs, flip, on, { low } ) {

		block( s, t, 0, out, y - 0.16, y, metal, 'flr' );
		block( s, t, 0, out, y - 0.16, y + 0.01, BOARDS, 'tu' );
		const o = out - 0.04, kind = seed % 3 ? BARS : RAIL;
		rail( [ s, o, y ], [ t, o, y ], 1.02, kind, metal );
		for ( const u of [ s, t ] ) {

			if ( stairs && u === ( flip ? t : s ) ) { if ( stairs.from > 0.25 ) rail( [ u, 0, y ], [ u, stairs.from, y ], 1.02, kind, metal ); continue; }
			rail( [ u, 0, y ], [ u, o, y ], 1.02, kind, metal );

		}
		if ( TOUCH ) return;
		for ( const u of [ s + 0.06, t - 0.06 ] ) {

			if ( on === 'posts' ) block( u - 0.04, u + 0.04, o - 0.08, o, Math.min( low, high( u, o ) ) - 0.2, y - 0.16, metal, 'flr' );
			else for ( const [ p, q ] of [ [ 0, out * 0.8 ], [ out * 0.8, 0 ] ] ) plain.tri( spot( u, 0, y - 0.7 ), spot( u, p, y - 0.16 ), spot( u, q, y - 0.16 ), [ [ 0, 0 ], [ 0, 0 ], [ 0, 0 ] ], [ 0, 0, 9 ], metal );

		}

	}

	// The staircase, from the balcony's end at `u` down along the front ( `way`: 1 or - 1 ) and round toward the street at its foot, if
	// there's room for it. Returns where on the balcony it comes in, or null.
	function climb( u, way, free, top, deep, metal ) {

		const half = 0.46, line = deep - half - 0.06;
		if ( room < 1.5 || line < half ) return null;
		// (It ends over the garden, short of the sidewalk.)
		const round = Math.min( 1.5, room - 0.25 - line - 0.2 ), r = round > 0.6 ? round : 0, foot = high( u + way * Math.min( free, 3 ), line + r ), rise = top - foot, count = Math.max( 3, Math.round( rise / 0.205 ) );
		const straight = free - 0.15 - ( r || 0.1 ), long = straight + r * Math.PI / 2, go = Math.min( 0.27, long / count );
		if ( rise < 1.8 || rise > 5.2 || straight < 0.4 || go < 0.17 ) return null;
		const run = Math.max( 0, count * go - r * Math.PI / 2 );
		// Where its middle is so far along it, and which way it's heading there.
		const at_ = d => {

			if ( d <= run || ! r ) return [ u + way * d, line, way, 0 ];
			const turn = Math.min( Math.PI / 2, ( d - run ) / r );
			return [ u + way * ( run + Math.sin( turn ) * r ), line + ( 1 - Math.cos( turn ) ) * r, way * Math.cos( turn ), Math.sin( turn ) ];

		};
		const side = ( [ p, o, du, dv ], k, y ) => spot( p - dv * half * k, o + du * half * k, y ), flat = ( [ p, o, du, dv ], k ) => [ p - dv * half * k, o + du * half * k ];
		const every = TOUCH ? Math.ceil( count / 3 ) : 1, y = i => top - rise * i / count;
		for ( let i = 0; i < count; i += every ) {

			const j = Math.min( count, i + every ), p = at_( i * go ), q = at_( j * go ), h = TOUCH ? y( j ) : y( i + 1 ) + 0.02, k = TOUCH ? y( i ) : h;
			plain.slab( side( p, 1, k ), side( q, 1, h ), side( q, - 1, h ), side( p, - 1, k ), metal );
			// (A phone does without its far iron: the near one hides it.)
			plain.slab( side( p, - 1, k - 0.05 ), side( q, - 1, h - 0.05 ), side( q, 1, h - 0.05 ), side( p, 1, k - 0.05 ), metal );
			// (The irons it hangs between.)
			plain.slab( side( p, 1, y( i ) - 0.26 ), side( q, 1, y( j ) - 0.26 ), side( q, 1, y( j ) + 0.03 ), side( p, 1, y( i ) + 0.03 ), metal );
			if ( ! TOUCH ) plain.slab( side( q, - 1, y( j ) - 0.26 ), side( p, - 1, y( i ) - 0.26 ), side( p, - 1, y( i ) + 0.03 ), side( q, - 1, y( j ) + 0.03 ), metal );

		}
		// Its rails, in lengths of a few steps.
		const parts = TOUCH ? ( r ? 3 : 1 ) : r ? 5 : 2, bends = parts - ( TOUCH ? 1 : 2 ), runs = parts - bends;
		for ( let i = 0; i < parts; i ++ ) {

			const c = r ? ( i < runs ? run * i / runs : run + r * Math.PI / 2 * ( i - runs ) / bends ) : count * go * i / parts, d = r ? ( i < runs ? run * ( i + 1 ) / runs : run + r * Math.PI / 2 * ( i - runs + 1 ) / bends ) : count * go * ( i + 1 ) / parts;
			for ( const k of [ 1, - 1 ] ) rail( [ ...flat( at_( c ), k ), top - rise * c / ( count * go ) ], [ ...flat( at_( d ), k ), top - rise * d / ( count * go ) ], 0.9, BARS, metal );

		}
		const end = at_( count * go );
		block( Math.max( 0, end[ 0 ] - 0.6 ), Math.min( L, end[ 0 ] + 0.6 ), end[ 1 ] - 0.3, Math.min( room, end[ 1 ] + 0.6 ), foot - 0.4, foot + 0.05, STONE, 'fblrt' );
		return { from: line - half };

	}

	// The top of the wall: a ledge, and over that brickwork stepped up in the middle and at the ends, or a wooden cornice.
	function crown( u0, u1, roll, paint, count ) {

		const y = eave - 0.02, wide = u1 - u0;
		if ( roll < 0.36 ) {

			block( u0, u1, 0, 0.42, y - 0.5, y + 0.12, paint, 'ftu' );
			block( u0, u1, 0, 0.55, y + 0.12, y + 0.26, paint, 'ftu' );
			if ( u0 < 0.01 ) block( 0, 0, 0, 0.55, y - 0.5, y + 0.26, paint, 'l' );
			if ( u1 > L - 0.01 ) block( L, L, 0, 0.55, y - 0.5, y + 0.26, paint, 'r' );
			if ( ! TOUCH ) for ( let i = 0; i <= count * 2; i ++ ) { const u = u0 + 0.12 + ( wide - 0.24 ) * i / ( count * 2 ); block( u - 0.07, u + 0.07, 0.42, 0.5, y - 0.45, y + 0.12, paint, 'flr' ); }
			return;

		}
		const brick = shade.copy( tint ).multiplyScalar( 0.94 ).clone(), steps = roll < 0.72 && wide > 4 ? [ [ 0, 0.1, 0.62 ], [ 0.1, 0.32, 0.3 ], [ 0.32, 0.42, 0.62 ], [ 0.42, 0.58, 0.95 ], [ 0.58, 0.68, 0.62 ], [ 0.68, 0.9, 0.3 ], [ 0.9, 1, 0.62 ] ] : [ [ 0, 1, 0.35 ] ];
		// (On a phone two steps, and their faces to the street: a tenth of what all of it takes.)
		if ( TOUCH ) {

			for ( const [ p, q, tall ] of roll < 0.72 && wide > 4 ? [ [ 0, 1, 0.36 ], [ 0.36, 0.64, 0.95 ] ] : [ [ 0, 1, 0.35 ] ] ) {

				block( u0 + wide * p, u0 + wide * q, - 0.24, 0.04, y - 0.05, y + tall, brick, p ? 'flr' : 'f' );
				block( u0 + wide * p - 0.03, u0 + wide * q + 0.03, - 0.28, 0.1, y + tall, y + tall + 0.09, COPING, 'ft' );

			}
			return;

		}
		for ( const [ p, q, tall ] of steps ) {

			block( u0 + wide * p, u0 + wide * q, - 0.24, 0.04, y - 0.05, y + tall, brick, 'fblr' );
			block( u0 + wide * p - 0.03, u0 + wide * q + 0.03, - 0.28, 0.1, y + tall, y + tall + 0.09, COPING, 'fblrt' );

		}

	}

	// What's before a house: a hedge along the sidewalk or none, and the way to its door on the ground.
	function garden( u0, u1, door, number ) {

		const parts = Math.max( 1, Math.round( room / 3 ) ), y = ( u, o ) => high( u, o ) + 0.07, end = room + 0.3;
		for ( let i = 0; i < parts; i ++ ) {

			const o0 = end * i / parts, o1 = end * ( i + 1 ) / parts;
			plain.slab( spot( door - 0.6, o1, y( door - 0.6, o1 ) ), spot( door + 0.6, o1, y( door + 0.6, o1 ) ), spot( door + 0.6, o0, y( door + 0.6, o0 ) ), spot( door - 0.6, o0, y( door - 0.6, o0 ) ), PAVED );

		}
		laid.push( [ a.x + ux * door + nx * end / 2, a.y + uy * door + ny * end / 2, Math.atan2( nx, ny ), 1.2, end ] );
		const [ s, t ] = door < ( u0 + u1 ) / 2 ? [ door + 0.8, u1 - 0.15 ] : [ u0 + 0.15, door - 0.8 ], o = room - 0.45;
		if ( chance( number, 8 ) < 0.4 || t - s < 1.5 || room < 2.6 ) return;
		// (Half of the way along: the staircase comes down over the rest.)
		const near = door < ( u0 + u1 ) / 2 ? [ s + ( t - s ) * 0.62, t ] : [ s, s + ( t - s ) * 0.38 ], u = ( near[ 0 ] + near[ 1 ] ) / 2, low = Math.min( high( near[ 0 ], o ), high( near[ 1 ], o ) );
		hedges.push( [ a.x + ux * u + nx * o, a.y + uy * u + ny * o, low, Math.atan2( nx, ny ), 0.6, 0.7 + chance( number, 9 ) * 0.5, near[ 1 ] - near[ 0 ] ] );

	}

}
