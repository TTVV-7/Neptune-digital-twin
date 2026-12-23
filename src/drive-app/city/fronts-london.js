import { Color } from 'three';
import { BARS, RAIL, strip } from './ironwork.js';
import { PLAIN } from './walls.js';

// London's street fronts built out from the wall, as fronts.js does San Francisco's and fronts-paris.js Paris's:
// Belgravia's and Kensington's white porticoes under a balustrade, Bloomsbury's brick terraces with black railings along the area and iron balconies on the first
// floor, rows of Victorian houses with their bay windows, porches and front gardens, red-brick mansion flats with bays up to a gable, the City's and
// Regent Street's Portland stone; and in the shopping streets painted wooden shopfronts and pubs under them all.
// The pictures are make-walls.py's ldn_ styles and `portland`; `ldn_trim` has the shops, the bay opened out flat and the dormer.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// A style's tiles, in walls.js's order, and ldn_trim's.
const GROUND = 0, UPPER = 1, UPPER2 = 2, WAY_IN = 3, TOP = 4, NOBLE = 5, FLAT_BAY = 5;
const SHOP = 0, PUB = 1, CHAIN = 2, BAY = 3, DORMER = 4;
const WHITE = new Color( 1, 1, 1 ), STONE = new Color( '#ded7c8' ), PAVED = new Color( '#a8a297' ), IRON = new Color( '#141618' ), SLATE = new Color( '#565b61' ), POT = new Color( '#b0694a' ), DARK = new Color( '#4c4843' ), PIPE = new Color( '#1c1e20' );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;

// part: metres of front to one picture; per: how many parts to a house, and with what chance it's that rather than one.
const KINDS = {
	ldn_stucco: { part: 4.7, per: 2, pairs: 0.6, rail: true, portico: true, stacks: 0.8 },
	ldn_brick: { part: 4.6, per: 2, pairs: 0.4, rail: true, stacks: 1 },
	ldn_mansion: { part: 4.5, per: 4, pairs: 1, rail: true, bays: true, stacks: 0.5 },
	portland: { part: 4.8, per: 7, pairs: 1 },
	ldn_villa: { part: 5.3 },
};
export const LONDON = new Set( Object.keys( KINDS ) );
/** For ringedRoof's dormers (fronts-paris.js's dormers): their picture and how far apart they stand. */
export const LONDON_DORMERS = { trim: 'ldn_trim', column: DORMER, part: 4.6, stone: '#f0eee8', lead: '#767e84' };

// ctx and street: fronts.js's raiseFront; and ctx.inside( e, n ): whether a spot is over the building, ctx.deep: how far through it is (m).
export function raiseLondon( ctx, a, b, street ) {

	const { walls, plain, iron, kit, name, tint, at, foot, floors, storey, eave, seed, index, roof, turns = [ null, null ], inside = () => true, deep = 9 } = ctx, kind = KINDS[ name ];
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const high = ( u, o = 0 ) => at( a.x + ux * u + nx * o, a.y + uy * u + ny * o );
	const own = kit.base( name ), dressing = kit.base( 'ldn_trim' ), shade = new Color();
	const tile = ( n, column, base = own, whose = seed ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
	const stone = new Color().copy( name === 'ldn_stucco' || name === 'portland' ? tint : STONE ).lerp( WHITE, 0.3 );
	const face = ( u0, o0, u1, o1, y0, y1, cells, wears, colour = tint ) => walls.slab( spot( u0, o0, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o0, y1 ), colour, cells, wears );
	const cells = ( k, v0 = 0, v1 = 1, s = 0, t = 1 ) => [ [ k + s, v0 ], [ k + t, v0 ], [ k + t, v1 ], [ k + s, v1 ] ];
	// A block standing on the wall: `sides` says which of it is drawn (f front, b back, l, r ends, t top, u underneath).
	const block = ( u0, u1, o0, o1, y0, y1, colour, sides = 'flrt' ) => {

		if ( sides.includes( 'f' ) ) plain.slab( spot( u0, o1, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o1, y1 ), colour );
		if ( sides.includes( 'b' ) ) plain.slab( spot( u1, o0, y0 ), spot( u0, o0, y0 ), spot( u0, o0, y1 ), spot( u1, o0, y1 ), colour );
		if ( sides.includes( 'l' ) ) plain.slab( spot( u0, o0, y0 ), spot( u0, o1, y0 ), spot( u0, o1, y1 ), spot( u0, o0, y1 ), colour );
		if ( sides.includes( 'r' ) ) plain.slab( spot( u1, o1, y0 ), spot( u1, o0, y0 ), spot( u1, o0, y1 ), spot( u1, o1, y1 ), colour );
		if ( sides.includes( 't' ) ) plain.slab( spot( u0, o1, y1 ), spot( u1, o1, y1 ), spot( u1, o0, y1 ), spot( u0, o0, y1 ), colour );
		if ( sides.includes( 'u' ) ) plain.slab( spot( u0, o0, y0 ), spot( u1, o0, y0 ), spot( u1, o1, y0 ), spot( u0, o1, y0 ), colour );

	};
	const joined = turns.map( turn => turn !== null && Math.abs( turn ) < 1.9 ), grow = ( end, out ) => joined[ end ] ? out * Math.tan( turns[ end ] / 2 ) : 0;
	const room = street.room, shops = street.shop && storey > 2.4, laid = [], hedges = [];

	// How the ground lies under a stretch of the front: where its ground floor starts, where the floor over that does, and how many floors there are.
	const stand = ( u0, u1 ) => {

		const g0 = high( u0 ), g1 = high( u1 );
		let g = Math.max( g0, g1, high( ( u0 + u1 ) / 2 ) ) - 0.06;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		shade.copy( tint ).lerp( DARK, 0.55 );
		plain.slab( spot( u0, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, g ), spot( u0, 0, g ), shade );
		return { g, first, left, low: Math.min( g0, g1 ) };

	};
	// A shop under it: every one or two parts another's, a pub now and then.
	const shopFront = ( k, left ) => {

		const wide = 1 + seed % 2, one = Math.floor( ( k + seed ) / wide ), whose = seed + one * 131, roll = chance( index + one, 4 );
		return tile( left, name === 'portland' ? CHAIN : roll < 0.12 ? PUB : roll < 0.4 ? CHAIN : SHOP, dressing, whose );

	};

	if ( name === 'ldn_villa' ) villas(); else terrace();
	return { laid, hedges };

	function terrace() {

		const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, tight = W < 2.7, flip = seed % 2;
		const per = chance( index, 1 ) < kind.pairs ? Math.min( n, kind.per ) : 1, doors = [], runs = [];
		for ( let k = 0; k < n; k ++ ) {

			const u0 = k * W, u1 = u0 + W, { g, first, left, low } = stand( u0, u1 );
			const turn = k % per, door = ! shops && ! tight && turn === ( per > 2 ? Math.min( per, n - ( k - turn ) ) >> 1 : flip ? per - 1 : 0 );
			face( u0, 0, u1, 0, g, first, cells( k ), shops && ! tight ? shopFront( k, left ) : tile( left, door ? WAY_IN : GROUND ) );
			if ( door ) doors.push( { u: u0 + W * ( name === 'ldn_mansion' || name === 'portland' ? 0.5 : 0.264 ), g, first, low, k, left } );
			const last = runs.at( - 1 );
			if ( last && last.first === first ) last.u1 = u1; else runs.push( { u0, u1, first, left } );
			if ( left < 2 ) continue;
			const bay = kind.bays && ! tight && ! door && left > 2 && ( k + ( doors.at( - 1 )?.k ?? 0 ) ) % 2 === 1 && Math.min( 0.75, room + 1.3 ) > 0.4;
			// The floors over it: tall windows on the first of them, small ones at the top.
			const up = w => w === left ? eave : first + ( w - 1 ) * storey, wears = w => w === left - 1 && left > 2 ? TOP : w === 1 && name !== 'ldn_mansion' && left > 2 ? NOBLE : w % 2 ? UPPER : UPPER2;
			if ( tight ) { face( u0, 0, u1, 0, first, eave, cells( k, 1, left, 0.02, 0.1 ), tile( left, UPPER ) ); continue; }
			for ( let w = 1; w < left; w ++ ) face( u0, 0, u1, 0, up( w ), up( w + 1 ), cells( k ), tile( left - w + 1, wears( w ) ) );
			if ( bay ) mansionBay( k, ( u0 + u1 ) / 2, W, first, left );

		}
		if ( L < 1.4 ) return;
		for ( const run of runs ) dress( run, doors, W );
		const railed = kind.rail && ! shops && room > 1.05 && room < 9 && ! TOUCH, line = Math.min( room - 0.22, name === 'ldn_mansion' ? 1.1 : 1.7 );
		for ( const door of doors ) {

			if ( kind.portico && room > 1.5 && door.left > 2 && W > 3.4 ) portico( door, Math.min( 1.95, room - 0.12 ) );
			else if ( room > 0.7 ) block( door.u - 0.85, door.u + 0.85, 0, Math.min( 0.9, room - 0.1 ), door.low - 0.4, door.g + 0.13, stone );

		}
		if ( railed ) railings( doors.map( door => [ door.u - ( kind.portico ? 1.2 : 0.95 ), door.u + ( kind.portico ? 1.2 : 0.95 ) ] ), line );
		if ( kind.stacks && ( ! roof || ! roof.gable ) ) for ( let k = 0; k < n; k += per ) if ( chance( index + k, 9 ) < kind.stacks ) stack( Math.max( 0.35, k * W ) );

	}

	// What runs along a stretch of the front at one height: a ledge over the ground floor, balconies, flat columns.
	function dress( { u0: s, u1: t, first, left }, doors, W ) {

		const ledge = ( y, out, tall, colour = stone ) => {

			const e0 = s > 0 ? 0 : grow( 0, out ), e1 = t < L - 0.01 ? 0 : grow( 1, out );
			plain.slab( spot( s, 0.01, y - 0.1 ), spot( t, 0.01, y - 0.1 ), spot( t + e1, out, y ), spot( s - e0, out, y ), colour );
			plain.slab( spot( s - e0, out, y ), spot( t + e1, out, y ), spot( t + e1, out, y + tall ), spot( s - e0, out, y + tall ), colour );
			plain.slab( spot( s - e0, out, y + tall ), spot( t + e1, out, y + tall ), spot( t, 0, y + tall + 0.03 ), spot( s, 0, y + tall + 0.03 ), colour );
			return [ s - e0, t + e1 ];

		};
		if ( left < 2 ) return;
		if ( name === 'ldn_stucco' && left > 2 && ! shops ) {

			// The balcony all along the first floor, behind a balustrade (the picture's own, brought forward).
			const out = Math.min( 0.6, room + 0.8 ), [ e0, e1 ] = ledge( first - 0.16, out, 0.18 ), n = Math.max( 1, Math.round( ( t - s ) / W ) ), k = Math.round( s / W );
			face( e0, out - 0.05, e1, out - 0.05, first + 0.02, first + 0.92, [ [ k, 0.003 ], [ k + n, 0.003 ], [ k + n, 0.284 ], [ k, 0.284 ] ], tile( left, NOBLE ) );
			plain.slab( spot( e0, out - 0.03, first + 0.92 ), spot( e1, out - 0.03, first + 0.92 ), spot( e1, out - 0.2, first + 0.92 ), spot( e0, out - 0.2, first + 0.92 ), stone );
			for ( const [ end, u, way ] of [ [ 0, s, 1 ], [ 1, t, - 1 ] ] ) if ( ! joined[ end ] || ( end ? t < L - 0.01 : s > 0 ) ) block( Math.min( u, u + way * 0.16 ), Math.max( u, u + way * 0.16 ), 0, out - 0.04, first, first + 0.92, stone, 'lrt' );
			if ( left > 4 ) ledge( eave - storey - 0.12, 0.28, 0.16 );

		} else if ( name === 'ldn_brick' && left > 2 ) {

			ledge( first - 0.1, 0.1, 0.12 );
			// Iron along the first floor: right across, or a small one to each window.
			const roll = chance( index, 5 ), y = first + 0.1, out = 0.55;
			if ( TOUCH || roll > 0.8 || t - s < 2.4 ) return;
			const rail = ( p, q ) => {

				block( p, q, 0, out, y - 0.12, y, stone, 'flrtu' );
				const long = Math.max( 1, Math.round( ( q - p ) / 0.5 ) ) * 0.5, o = out - 0.05;
				strip( iron, spot( p + 0.03, o, y ), spot( q - 0.03, o, y ), 0.95, long, roll < 0.5 ? RAIL : BARS, IRON );
				for ( const u of [ p + 0.03, q - 0.03 ] ) strip( iron, spot( u, 0, y ), spot( u, o, y ), 0.95, 0.5, roll < 0.5 ? RAIL : BARS, IRON );

			};
			const n = Math.max( 1, Math.round( ( t - s ) / W ) );
			if ( roll < 0.42 ) rail( s + 0.12, t - 0.12 ); else for ( let k = 0; k < n; k ++ ) for ( const f of [ 0.264, 0.736 ] ) rail( s + ( k + f ) * W - 0.72, s + ( k + f ) * W + 0.72 );

		} else if ( name === 'portland' ) {

			ledge( first - 0.2, 0.42, 0.26 );
			if ( left > 3 ) ledge( eave - storey + 0.1, 0.5, 0.24 );
			// Flat columns the height of the middle floors, on the lines between the parts.
			const y1 = eave - storey - 0.02, n = Math.max( 1, Math.round( ( t - s ) / W ) );
			if ( left > 3 && y1 - first > 5 && chance( index, 6 ) < 0.55 ) for ( let k = 0; k <= n; k ++ ) {

				const u = s + k * W, half = 0.36, l = Math.max( s, u - half ), r = Math.min( t, u + half );
				block( l, r, 0, 0.26, first + 0.1, y1, stone, 'flr' );
				if ( TOUCH ) continue;
				block( Math.max( s, l - 0.1 ), Math.min( t, r + 0.1 ), 0, 0.36, first + 0.06, first + 0.55, stone );
				for ( const [ d, y, tall ] of [ [ 0.05, y1 - 0.62, 0.3 ], [ 0.14, y1 - 0.32, 0.32 ] ] ) block( Math.max( s, l - d ), Math.min( t, r + d ), 0, 0.26 + d, y, y + tall, stone, 'flrtu' );

			}

		} else if ( name === 'ldn_mansion' ) ledge( first - 0.14, 0.24, 0.18 );
		else ledge( first - 0.1, 0.14, 0.14 );

	}

	// A white portico: two columns a stride out from the door, a slab on them with a parapet round it, steps up to it.
	function portico( { u, g, first, low, k, left }, out ) {

		const half = 1.12, top = first - 0.06, beam = top - 0.42, floor = g + 0.15;
		block( u - half - 0.08, u + half + 0.08, 0, out + 0.05, low - 0.4, floor, stone );
		if ( room > out + 0.45 ) block( u - half + 0.1, u + half - 0.1, out, out + 0.32, low - 0.4, ( low + floor ) / 2 + 0.03, stone );
		block( u - half - 0.06, u + half + 0.06, 0, out + 0.06, beam, top - 0.08, stone, 'flru' );
		block( u - half - 0.16, u + half + 0.16, 0, out + 0.17, top - 0.1, top + 0.1, stone, 'flrtu' );
		// (The parapet: the balustrade's picture again.)
		const y0 = top + 0.1, y1 = y0 + 0.82, wears = tile( left, NOBLE );
		const wall = ( u0, o0, u1, o1, c ) => face( u0, o0, u1, o1, y0, y1, [ [ k, 0.03 ], [ k + c, 0.03 ], [ k + c, 0.284 ], [ k, 0.284 ] ], wears );
		wall( u - half, out, u + half, out, half * 2 / W() ); wall( u - half, 0, u - half, out, out / W() ); wall( u + half, out, u + half, 0, out / W() );
		block( u - half, u + half, out - 0.16, out, y1 - 0.01, y1, stone, 't' );
		for ( const side of [ - 1, 1 ] ) {

			const x = u + side * ( half - 0.2 ), o = out - 0.24, r = 0.19;
			for ( const [ d, from, to ] of TOUCH ? [] : [ [ 0.08, floor, floor + 0.2 ], [ 0.08, beam - 0.16, beam ] ] ) block( x - r - d, x + r + d, o - r - d, o + r + d, from, to, stone, 'flrbt' );
			column( x, o, r, floor, beam );
			// (Half of one against the wall behind it.)
			block( x - r, x + r, 0, 0.1, floor, beam, stone, 'flr' );

		}

	}
	function W() { return kind.part; }

	function column( x, o, r, y0, y1 ) {

		const N = TOUCH ? 6 : 8, p = i => [ x + Math.cos( i / N * 6.2832 ), o + Math.sin( i / N * 6.2832 ) ];
		for ( let i = 0; i < N; i ++ ) {

			const [ c, d ] = p( i ), [ e, f ] = p( i + 1 ), q = ( u, v, y, k = 1 ) => spot( x + ( u - x ) * r * k, o + ( v - o ) * r * k, y );
			// (A little narrower at the top.)
			plain.slab( q( e, f, y0 ), q( c, d, y0 ), q( c, d, y1, 0.86 ), q( e, f, y1, 0.86 ), stone );

		}

	}

	// Black railings along the front, `line` out from it, on a stone kerb, with a way through to each door.
	function railings( gaps, line ) {

		const tall = 1.12, open = gaps.sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
		let u0 = joined[ 0 ] ? - grow( 0, line ) : 0.05;
		for ( const [ from, to ] of [ ...open, [ joined[ 1 ] ? L + grow( 1, line ) : L - 0.05, null ] ] ) {

			if ( from - u0 > 0.4 ) {

				const parts = Math.max( 1, Math.round( ( from - u0 ) / 4 ) );
				for ( let i = 0; i < parts; i ++ ) {

					const p = u0 + ( from - u0 ) * i / parts, q = u0 + ( from - u0 ) * ( i + 1 ) / parts, y0 = high( p, line ) + 0.16, y1 = high( q, line ) + 0.16;
					plain.slab( spot( p, line + 0.1, y0 - 0.5 ), spot( q, line + 0.1, y1 - 0.5 ), spot( q, line + 0.1, y1 ), spot( p, line + 0.1, y0 ), STONE );
					plain.slab( spot( p, line + 0.1, y0 ), spot( q, line + 0.1, y1 ), spot( q, line - 0.1, y1 ), spot( p, line - 0.1, y0 ), STONE );
					strip( iron, spot( p, line, y0 ), spot( q, line, y1 ), tall, Math.max( 1, Math.round( ( q - p ) / 0.5 ) ) * 0.5, BARS, IRON );
					// (Behind them the area, down in shadow.)
					plain.slab( spot( p, line - 0.1, y0 - 0.12 ), spot( q, line - 0.1, y1 - 0.12 ), spot( q, 0, y1 - 0.12 ), spot( p, 0, y0 - 0.12 ), DARK );

				}

			}
			if ( to === null ) break;
			for ( const u of [ from, to ] ) if ( ! kind.portico ) strip( iron, spot( u, line, high( u, line ) + 0.14 ), spot( u, 0, high( u ) + 0.14 ), tall, Math.max( 0.5, Math.round( line / 0.5 ) * 0.5 ), BARS, IRON );
			u0 = to;

		}

	}

	// Mansion flats: a shallow bay from the first floor to the roof, a gable over it.
	function mansionBay( k, mid, W, first, left ) {

		const out = Math.min( 0.75, room + 1.3 ), half = Math.min( W / 2 - 0.1, 1.95 ), p = [ [ mid - half, 0 ], [ mid - half + out * 0.8, out ], [ mid + half - out * 0.8, out ], [ mid + half, 0 ] ], us = [ 0, 0.25, 0.75, 1 ], y0 = first + 0.04, v = left - 1;
		for ( let i = 0; i < 3; i ++ ) {

			face( ...p[ i ], ...p[ i + 1 ], y0, eave + 0.02, [ [ k + us[ i ] + 0.001, 0 ], [ k + us[ i + 1 ] - 0.001, 0 ], [ k + us[ i + 1 ] - 0.001, v ], [ k + us[ i ] + 0.001, v ] ], tile( v, FLAT_BAY ) );
			const under = u => mid + ( u - mid ) * 0.7;
			plain.slab( spot( under( p[ i ][ 0 ] ), 0.02, y0 - 0.5 ), spot( under( p[ i + 1 ][ 0 ] ), 0.02, y0 - 0.5 ), spot( ...p[ i + 1 ], y0 ), spot( ...p[ i ], y0 ), stone );
			// Its own cornice.
			const o = ( [ u, d ] ) => [ mid + ( u - mid ) * 1.08, d ? d + 0.2 : 0 ];
			plain.slab( spot( ...p[ i ], eave - 0.2 ), spot( ...p[ i + 1 ], eave - 0.2 ), spot( ...o( p[ i + 1 ] ), eave ), spot( ...o( p[ i ] ), eave ), stone );
			plain.slab( spot( ...o( p[ i ] ), eave ), spot( ...o( p[ i + 1 ] ), eave ), spot( ...o( p[ i + 1 ] ), eave + 0.22 ), spot( ...o( p[ i ] ), eave + 0.22 ), stone );
			plain.slab( spot( ...o( p[ i ] ), eave + 0.22 ), spot( ...o( p[ i + 1 ] ), eave + 0.22 ), spot( mid + half * ( i === 0 ? - 1 : 1 ) * ( i === 1 ? 1 : 1 ), 0, eave + 0.22 ), spot( mid - half * ( i === 2 ? - 1 : 1 ), 0, eave + 0.22 ), stone );

		}
		// The gable: brick with a white coping, stepped in once on its way up.
		const y = eave + 0.2, tall = 2.7, w = half * 0.92, line = [ [ - w, 0 ], [ - w, 0.9 ], [ - w * 0.62, 1.15 ], [ - w * 0.62, 1.7 ], [ 0, tall ], [ w * 0.62, 1.7 ], [ w * 0.62, 1.15 ], [ w, 0.9 ], [ w, 0 ] ], o = 0.04;
		for ( const back of [ false, true ] ) {

			const d = back ? - 0.32 : o, put = ( [ u, v_ ] ) => spot( mid + u, d, y + v_ );
			for ( const [ i, j ] of [ [ 1, 7 ], [ 2, 6 ], [ 3, 5 ] ] ) {

				const [ q0, q1, q2, q3 ] = [ line[ i - 1 ], line[ j + 1 ], line[ j ], line[ i ] ];
				const c = ( [ u, v_ ] ) => [ k + 0.5 + u / 9, 0.1 + v_ / 40 ];
				if ( back ) plain.slab( put( q1 ), put( q0 ), put( q3 ), put( q2 ), tint );
				else walls.slab( put( q0 ), put( q1 ), put( q2 ), put( q3 ), tint, [ c( q0 ), c( q1 ), c( q2 ), c( q3 ) ], tile( 1, PLAIN_BRICK ) );

			}
			const [ q0, q1, q2 ] = [ line[ 3 ], line[ 5 ], line[ 4 ] ];
			if ( back ) plain.tri( put( q1 ), put( q0 ), put( q2 ), FLAT, PLAIN, tint ); else plain.tri( put( q0 ), put( q1 ), put( q2 ), FLAT, PLAIN, tint );

		}
		for ( let i = 0; i + 1 < line.length; i ++ ) {

			const [ p0, v0 ] = line[ i ], [ p1, v1 ] = line[ i + 1 ];
			plain.slab( spot( mid + p0, o + 0.08, y + v0 ), spot( mid + p1, o + 0.08, y + v1 ), spot( mid + p1, - 0.4, y + v1 ), spot( mid + p0, - 0.4, y + v0 ), stone );
			const n = Math.hypot( p1 - p0, v1 - v0 ) || 1, dx = ( v1 - v0 ) / n * 0.16, dy = - ( p1 - p0 ) / n * 0.16;
			plain.slab( spot( mid + p0 + dx, o + 0.08, y + v0 + dy ), spot( mid + p1 + dx, o + 0.08, y + v1 + dy ), spot( mid + p1, o + 0.08, y + v1 ), spot( mid + p0, o + 0.08, y + v0 ), stone );

		}
		if ( ! TOUCH ) block( mid - 0.55, mid + 0.55, 0, 0.08, y + 0.35, y + 1.35, stone, 'flrt' );

	}

	// A row of Victorian houses: to each a bay window with its door beside it, next to its neighbour's.
	function villas() {

		const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, tight = W < 3.4, gaps = [];
		const tall = chance( index, 2 ) < 0.6 ? 2 : 1, yard = ! shops && room > 1.9 && room < 12;
		for ( let k = 0; k < n; k ++ ) {

			const u0 = k * W, u1 = u0 + W, { g, first, left } = stand( u0, u1 ), flip = ( k + seed ) % 2 === 1, split = flip ? u0 + W * 0.42 : u0 + W * 0.58;
			const up = w => w === left ? eave : first + ( w - 1 ) * storey;
			if ( tight ) {

				face( u0, 0, u1, 0, g, first, cells( k ), W > 1.6 ? tile( left, UPPER2 ) : tile( left, UPPER2 ) );
				for ( let w = 1; w < left; w ++ ) face( u0, 0, u1, 0, up( w ), up( w + 1 ), cells( k ), tile( left, UPPER2 ) );
				continue;

			}
			const [ b0, b1, d0, d1 ] = flip ? [ split, u1, u0, split ] : [ u0, split, split, u1 ], out = Math.min( 0.9, room - 0.35 ), mid = ( b0 + b1 ) / 2, half = Math.min( ( b1 - b0 ) / 2 - 0.08, 1.45 );
			if ( shops ) face( u0, 0, u1, 0, g, first, cells( k ), shopFront( k, left ) );
			else {

				const bay = out > 0.4, high_ = Math.min( tall, left );
				// (The wall behind the bay: brick only.)
				face( b0, 0, b1, 0, g, first, bay ? cells( k, 0, 1, 0.02, 0.2 ) : cells( k ), tile( left, bay ? UPPER2 : GROUND ) );
				face( d0, 0, d1, 0, g, first, cells( k ), tile( left, WAY_IN ) );
				if ( bay ) bayWindow( k, mid, half, out, g, first, left, high_ );
				const door = ( d0 + d1 ) / 2;
				gaps.push( [ door - 0.62, door + 0.62 ] );
				if ( room > 0.8 ) block( door - 0.7, door + 0.7, 0, Math.min( 0.8, room - 0.1 ), Math.min( g, high( door, 0.8 ) ) - 0.4, g + 0.12, stone );

			}
			for ( let w = 1; w < left; w ++ ) {

				const behind = ! shops && out > 0.4 && w < tall;
				face( b0, 0, b1, 0, up( w ), up( w + 1 ), behind ? cells( k, 0, 1, 0.02, 0.2 ) : cells( k ), tile( left, behind ? UPPER2 : w === left - 1 && ! roof?.gable ? TOP : UPPER ) );
				face( d0, 0, d1, 0, up( w ), up( w + 1 ), cells( k ), tile( left, UPPER2 ) );

			}
			// The pipe down between two houses.
			if ( ! TOUCH ) block( u0 + 0.05, u0 + 0.15, 0, 0.12, g, eave - 0.1, PIPE, 'flr' );
			stack( u0 + 0.3 );

		}
		if ( ! tight && ! shops ) { if ( yard ) garden( gaps ); else if ( room > 0.75 && ! TOUCH ) railings( gaps, Math.min( room - 0.2, 1.4 ) ); }

	}

	function bayWindow( k, mid, half, out, g, first, left, tall ) {

		const s = out * 0.8, p = [ [ mid - half, 0 ], [ mid - half + s, out ], [ mid + half - s, out ], [ mid + half, 0 ] ], us = [ 0, 0.25, 0.75, 1 ];
		const top = tall === 1 ? first - 0.12 : Math.min( eave - 0.05, first + storey * ( tall - 1 ) - 0.12 );
		for ( let i = 0; i < 3; i ++ ) {

			const [ q, r ] = [ p[ i ], p[ i + 1 ] ], [ c0, c1 ] = [ k + us[ i ] + 0.001, k + us[ i + 1 ] - 0.001 ];
			for ( let w = 0; w < tall; w ++ ) {

				const y0 = w ? first + storey * ( w - 1 ) - 0.12 : g, y1 = w === tall - 1 ? top : first + storey * w - 0.12;
				face( ...q, ...r, y0, y1, [ [ c0, 0 ], [ c1, 0 ], [ c1, 1 ], [ c0, 1 ] ], tile( left, BAY, dressing ) );

			}
			// (Its own footing, down into the ground.)
			plain.slab( spot( ...q, g - 1.4 ), spot( ...r, g - 1.4 ), spot( ...r, g ), spot( ...q, g ), shade.copy( tint ).lerp( DARK, 0.4 ) );
			// A slate roof on it, back up to the wall.
			const o = ( [ u, d ] ) => [ mid + ( u - mid ) * 1.07, d ? d + 0.12 : 0 ], back = ( [ u ] ) => [ mid + ( u - mid ) * 0.62, 0 ];
			plain.slab( spot( ...o( q ), top - 0.02 ), spot( ...o( r ), top - 0.02 ), spot( ...o( r ), top + 0.12 ), spot( ...o( q ), top + 0.12 ), stone );
			plain.slab( spot( ...o( q ), top + 0.12 ), spot( ...o( r ), top + 0.12 ), spot( ...back( r ), top + 0.62 ), spot( ...back( q ), top + 0.62 ), SLATE );

		}

	}

	// A garden a few steps deep: a low brick wall along the sidewalk with a white coping, posts at the gate, a tiled path, a hedge behind.
	function garden( gaps ) {

		const line = room - 0.2, open = gaps.sort( ( p, q ) => p[ 0 ] - q[ 0 ] ), tall = 0.55 + 0.35 * chance( index, 6 ), hedge = chance( index, 7 );
		const wall = ( p, q ) => {

			if ( q - p < 0.3 ) return;
			const parts = Math.max( 1, Math.round( ( q - p ) / 5 ) );
			for ( let i = 0; i < parts; i ++ ) {

				const s = p + ( q - p ) * i / parts, t = p + ( q - p ) * ( i + 1 ) / parts, y = Math.max( high( s, line ), high( t, line ) ) + tall;
				block( s, t, line - 0.2, line, y - tall - 0.8, y, shade.copy( tint ).multiplyScalar( 0.92 ), 'fblr' );
				block( s, t, line - 0.25, line + 0.05, y, y + 0.08, stone, 'fblrt' );

			}
			if ( hedge < 0.6 && ! TOUCH && q - p > 0.9 ) {

				const u = ( p + q ) / 2, o = line - 0.62, g = [ high( p, o ), high( q, o ) ];
				hedges.push( [ a.x + ux * u + nx * o, a.y + uy * u + ny * o, Math.min( ...g ), Math.atan2( nx, ny ), 0.7, tall + 0.3 + chance( index, 8 ) * 0.5 + Math.abs( g[ 0 ] - g[ 1 ] ), q - p - 0.1 ] );

			}

		};
		let from = 0;
		for ( const [ s, t ] of open ) {

			wall( from, s );
			for ( const u of [ s, t ] ) { const y = high( u, line ); block( u - 0.19, u + 0.19, line - 0.29, line + 0.09, y - 0.6, y + tall + 0.32, shade.copy( tint ).multiplyScalar( 0.92 ), 'fblr' ); block( u - 0.24, u + 0.24, line - 0.34, line + 0.14, y + tall + 0.32, y + tall + 0.44, stone, 'fblrt' ); }
			// Its path.
			const parts = Math.max( 1, Math.round( line / 3 ) ), end = room + 0.3;
			for ( let i = 0; i < parts; i ++ ) {

				const o0 = end * i / parts, o1 = end * ( i + 1 ) / parts, y = ( u, o ) => high( u, o ) + 0.07;
				plain.slab( spot( s + 0.12, o1, y( s, o1 ) ), spot( t - 0.12, o1, y( t, o1 ) ), spot( t - 0.12, o0, y( t, o0 ) ), spot( s + 0.12, o0, y( s, o0 ) ), PAVED );

			}
			const u = ( s + t ) / 2, o = end / 2;
			laid.push( [ a.x + ux * u + nx * o, a.y + uy * u + ny * o, Math.atan2( nx, ny ), t - s, end ] );
			from = t;

		}
		wall( from, L );

	}

	// A chimney stack on the wall between two houses, its pots in a row across the roof.
	function stack( u ) {

		const long = Math.min( 1.5, deep * 0.16 ), back = - Math.min( deep * 0.3, 3.4 ), c = [ a.x + ux * u + nx * back, a.y + uy * u + ny * back ];
		if ( deep < 5 || ! inside( ...c ) || ! inside( c[ 0 ] - nx * long, c[ 1 ] - ny * long ) ) return;
		const y0 = eave - 0.2, y1 = eave + ( roof ? roof.height * 0.95 : 0.9 ) + 1.05, brick = shade.copy( name === 'ldn_stucco' || name === 'portland' ? POT : tint ).multiplyScalar( 0.86 );
		block( u - 0.3, u + 0.3, back - long, back + long, y0, y1, brick, 'fblr' );
		block( u - 0.37, u + 0.37, back - long - 0.07, back + long + 0.07, y1, y1 + 0.16, brick, 'fblrt' );
		if ( TOUCH ) return;
		const pots = Math.max( 2, Math.round( long * 2 / 0.55 ) );
		for ( let i = 0; i < pots; i ++ ) {

			const o = back - long + ( i + 0.5 ) * 2 * long / pots;
			block( u - 0.11, u + 0.11, o - 0.11, o + 0.11, y1 + 0.16, y1 + 0.16 + ( 0.42 + 0.22 * chance( index + i, 3 ) ), POT, 'fblrt' );

		}

	}

}
const FLAT = [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ] ], PLAIN_BRICK = UPPER;
