import { Color } from 'three';
import { BARS, RAIL, strip } from './ironwork.js';
import { PLAIN } from './walls.js';

// The street fronts of four American cities built out from the wall, as fronts.js does San Francisco's and fronts-london.js London's:
//   Boston       bowed brick fronts at the head of stone steps, Beacon Hill's flat ones with their shutters, three-deckers with a porch to each floor
//   Washington   brick rows with a bay up the whole of each house, a slate turret or a gable on it, iron steps, a front garden
//   Philadelphia flat brick rows two windows wide, white marble steps straight onto the sidewalk
//   New Orleans  townhouses behind galleries of iron lace that stand on posts at the kerb, ferns hung along them; shotgun houses under a deep porch
//   Seattle      bungalows with a wide porch on tapered posts
// The pictures are scripts/walls_america.py's; the shops under the brick rows are `ldn_trim`'s.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// A style's tiles, in walls.js's order.
const GROUND = 0, UPPER = 1, BLANK = 2, WAY_IN = 3, TOP = 4, BAY = 5;
const WHITE = new Color( '#efece4' ), BROWNSTONE = new Color( '#83604f' ), MARBLE = new Color( '#ebe8df' ), GRANITE = new Color( '#b9b4aa' ), PAVED = new Color( '#a59f95' ), IRON = new Color( '#17191b' ), SLATE = new Color( '#565b61' ), DARK = new Color( '#4c4843' ), PIT = new Color( '#1f2326' ), BOARD = new Color( '#8d8577' ), TIN = new Color( '#8e938f' ), FERN = new Color( '#4f7a3a' ), CREAM = new Color( '#e8dfcb' ), COPPER = new Color( '#6f9a86' );
// What New Orleans paints its ironwork, and what Washington paints its cornices.
const LACE = [ '#17191b', '#17191b', '#1f3a2f', '#e9e6dc', '#23392f', '#20262c' ].map( c => new Color( c ) );
const CROWNS = [ '#e6e1d5', '#3a3f44', '#5a3a30', '#d9d2c2', '#2f4038', '#c9c0ac', '#6b4a3a' ].map( c => new Color( c ) );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;

// part: metres of front to one picture; per: how many of them to a house; rise: how high its door stands over the sidewalk (m).
const KINDS = {
	bos_row: { part: 2.45, per: 3, rise: 0.95, stone: BROWNSTONE, bow: 0.8, stacks: 0.9 },
	bos_hill: { part: 2.45, per: 3, rise: 0.5, stone: GRANITE, bow: 0.16, stacks: 0.9 },
	phl_row: { part: 2.45, per: 2, rise: 0.6, stone: MARBLE, bow: 0, stacks: 0.7, crown: true },
	dc_row: { part: 2.85, per: 2, rise: 1.05, stone: GRANITE, bays: 0.86, stacks: 0.35 },
	creole: { part: 3.3 },
	shotgun: { part: 3.9, rise: 0.6 },
	decker: { part: 3.6, rise: 0.55 },
	bungalow: { part: 3.9, rise: 0.75 },
};
export const AMERICA = new Set( Object.keys( KINDS ) );
/** For ringedRoof's dormers (Boston's mansards). */
export const AMERICA_DORMERS = { trim: 'ldn_trim', column: 4, part: 3.6, stone: '#e9e5da', lead: '#6d7278' };

// ctx and street: fronts.js's raiseFront, as fronts-london.js's.
export function raiseAmerica( ctx, a, b, street ) {

	const { walls, plain, iron, kit, name, tint, at, foot, floors, storey, eave, seed, index, roof, turns = [ null, null ], inside = () => true, deep = 9 } = ctx, kind = KINDS[ name ];
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const high = ( u, o = 0 ) => at( a.x + ux * u + nx * o, a.y + uy * u + ny * o );
	const own = kit.base( name ), shade = new Color();
	const tile = ( n, column, base = own, whose = seed ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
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
	const tri = ( p, q, r, colour ) => plain.tri( p, q, r, FLAT, PLAIN, colour );
	const joined = turns.map( turn => turn !== null && Math.abs( turn ) < 1.9 ), grow = ( end, out ) => joined[ end ] ? out * Math.tan( turns[ end ] / 2 ) : 0;
	const lace = ( u0, o0, y0, u1, o1, y1, tall, kind_, colour ) => strip( iron, spot( u0, o0, y0 ), spot( u1, o1, y1 ), tall, Math.max( 1, Math.round( Math.hypot( u1 - u0, o1 - o0 ) / 0.5 ) ) * 0.5, kind_, colour );
	// (Philadelphia has 26,000 of these to a square: a phone draws their steps and ledges with fewer faces, and half the chimneys.)
	const spare = TOUCH && name === 'phl_row';
	const room = street.room, shops = street.shop && storey > 2.4, laid = [], hedges = [], pots = [];

	// How the ground lies under a stretch of the front: where its ground floor starts, where the floor over that does, and how many floors there are.
	const stand = ( u0, u1 ) => {

		const g0 = high( u0 ), g1 = high( u1 );
		let g = Math.max( g0, g1, high( ( u0 + u1 ) / 2 ) ) - 0.06;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		return { g, first: left < 2 ? Math.max( first, eave ) : first, left, low: Math.min( g0, g1 ) };

	};
	const base = ( u0, u1, low, y, colour ) => plain.slab( spot( u0, 0, low - 1.5 ), spot( u1, 0, low - 1.5 ), spot( u1, 0, y ), spot( u0, 0, y ), colour );
	// How high a door may stand over the sidewalk: as far as there's room for its steps, and for the door under the floor above.
	const lift = ( { g, first }, most, reach = room - 0.2 ) => Math.max( 0, Math.min( most, Math.max( 0, reach ) / 1.5, first - g - 2.35 ) );

	if ( name === 'creole' ) townhouse(); else if ( kind.per ) rows(); else wooden();
	return { laid, hedges, pots };

	// --- brick rows -------------------------------------------------------------------------------------

	function rows() {

		const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, flip = seed % 2 === 1, doors = [];
		for ( let k = 0; k < n; ) {

			// (Nothing left over too narrow to be a house of its own.)
			const count = n - k < kind.per * 1.7 ? n - k : kind.per, u0 = k * W, u1 = ( k + count ) * W, number = index + k, it = stand( u0, u1 ), { g, first, left, low } = it;
			const single = count < 2 && W < 3.2 && L < 4, rise = shops ? 0 : lift( it, kind.rise ), y0 = g + rise, door = flip ? k : k + count - 1;
			const out = Math.min( kind.bow ? 0.85 : 1.15, room + 1.2 ), wantsBay = ! single && left > 1 && out > 0.35 && chance( number, 2 ) < ( kind.bow ?? kind.bays ) && count > 1;
			// Which parts the bay takes: all but the door's (two at most).
			const b0 = flip ? k + 1 : Math.max( k, k + count - 3 ), b1 = Math.min( b0 + 2, flip ? k + count : k + count - 1 );
			const up = w => w === left ? eave : first + ( w - 1 ) * storey;
			base( u0, u1, low, y0, shade.copy( kind.stone ).lerp( tint, 0.15 ) );
			if ( shops ) {

				const m = Math.max( 1, Math.round( ( u1 - u0 ) / 3.7 ) ), w = ( u1 - u0 ) / m, whose = seed + k * 131, roll = chance( number, 4 );
				for ( let i = 0; i < m; i ++ ) face( u0 + i * w, 0, u0 + ( i + 1 ) * w, 0, g, first, cells( k + i ), tile( left, roll < 0.16 ? 1 : roll < 0.42 ? 2 : 0, kit.base( 'ldn_trim' ), whose ) );

			}
			for ( let j = k; j < k + count; j ++ ) {

				const behind = wantsBay && j >= b0 && j < b1, s = j * W, t = s + W;
				if ( ! shops ) face( s, 0, t, 0, y0, first, cells( j ), tile( left, j === door ? WAY_IN : behind ? BLANK : GROUND ) );
				for ( let w = 1; w < left; w ++ ) face( s, 0, t, 0, up( w ), up( w + 1 ), cells( j ), tile( left - w + 1, w === left - 1 && left > 2 ? TOP : behind ? BLANK : UPPER ) );
				// (A cellar window beside the steps.)
				if ( ! shops && ! TOUCH && rise > 0.65 && j !== door && ! behind ) block( ( s + t ) / 2 - 0.45, ( s + t ) / 2 + 0.45, 0, 0.02, y0 - 0.55, y0 - 0.14, PIT, 'f' );

			}
			const crown = kind.bays || kind.crown ? CROWNS[ Math.floor( chance( number, 5 ) * CROWNS.length ) ] : shade.copy( tint ).multiplyScalar( 0.9 ).clone();
			if ( wantsBay ) bay( k, ( b0 + b1 ) / 2 * W, Math.min( ( b1 - b0 ) * W / 2 - 0.12, kind.bow ? 2.35 : 1.75 ), out, shops ? first + 0.02 : y0, it, crown, number );
			if ( left > 1 ) ledge( u0, u1, eave - 0.3, kind.bays ? 0.42 : 0.26, 0.34, crown );
			if ( ! shops ) {

				const mid = ( door + 0.5 ) * W;
				doors.push( [ mid - 0.85, mid + 0.85 ] );
				if ( room > 0.4 ) steps( mid, 0.72, 0, y0 + 0.04, low, kind.bays ? null : kind.stone );

			}
			if ( kind.stacks && ( ! roof || ! roof.gable ) && chance( number, 9 ) < ( spare ? 0.35 : kind.stacks ) ) stack( Math.max( 0.35, u0 ) );
			k += count;

		}
		if ( ! shops && room > 2 && room < 11 && ! TOUCH ) garden( doors );

	}

	// A ledge along the wall, sloping in underneath.
	function ledge( s, t, y, out, tall, colour ) {

		const e0 = s > 0.01 ? 0 : grow( 0, out ), e1 = t < L - 0.01 ? 0 : grow( 1, out );
		plain.slab( spot( s, 0.01, y - out * 0.5 ), spot( t, 0.01, y - out * 0.5 ), spot( t + e1, out, y ), spot( s - e0, out, y ), colour );
		plain.slab( spot( s - e0, out, y ), spot( t + e1, out, y ), spot( t + e1, out, y + tall ), spot( s - e0, out, y + tall ), colour );
		if ( ! spare ) plain.slab( spot( s - e0, out, y + tall ), spot( t + e1, out, y + tall ), spot( t, - 0.2, y + tall + 0.05 ), spot( s, - 0.2, y + tall + 0.05 ), colour );
		if ( s <= 0.01 && ! joined[ 0 ] ) block( 0, 0.01, 0, out, y, y + tall, colour, 'l' );
		if ( t >= L - 0.01 && ! joined[ 1 ] ) block( L - 0.01, L, 0, out, y, y + tall, colour, 'r' );

	}

	// A bay the height of the house: Boston's a bow, Washington's square or with its corners cut, and what stands on that.
	function bay( k, mid, half, out, y0, { g, first, left, low }, crown, number ) {

		const line = [], us = [];
		if ( kind.bow ) {

			const N = TOUCH ? 3 : 5;
			for ( let i = 0; i <= N; i ++ ) { const t = i / N * 2 - 1; line.push( [ mid + half * t, out * Math.sqrt( Math.max( 0, 1 - t * t * 0.96 ) ) * ( Math.abs( t ) === 1 ? 0 : 1 ) ] ); us.push( i / N ); }

		} else { const s = chance( number, 6 ) < 0.45 ? 0.1 : out * 0.72; line.push( [ mid - half, 0 ], [ mid - half + s, out ], [ mid + half - s, out ], [ mid + half, 0 ] ); us.push( 0, 0.25, 0.75, 1 ); }
		const top = eave + ( kind.bays ? 0.25 : 0.05 ), over = line.map( ( [ u, o ] ) => [ mid + ( u - mid ) * 1.09, o ? o + 0.24 : 0 ] );
		for ( let i = 0; i + 1 < line.length; i ++ ) {

			const p = line[ i ], q = line[ i + 1 ], c = ( v0, v1 ) => [ [ k + us[ i ] + 0.001, v0 ], [ k + us[ i + 1 ] - 0.001, v0 ], [ k + us[ i + 1 ] - 0.001, v1 ], [ k + us[ i ] + 0.001, v1 ] ];
			if ( ! shops ) {

				plain.slab( spot( ...p, low - 1.5 ), spot( ...q, low - 1.5 ), spot( ...q, y0 ), spot( ...p, y0 ), shade.copy( kind.stone ).lerp( tint, 0.15 ) );
				face( ...p, ...q, y0, first, c( 0, 1 ), tile( left, BAY ) );

			} else {

				const u = v => mid + ( v - mid ) * 0.75;
				plain.slab( spot( u( p[ 0 ] ), 0.02, first - 0.45 ), spot( u( q[ 0 ] ), 0.02, first - 0.45 ), spot( ...q, y0 ), spot( ...p, y0 ), crown );

			}
			face( ...p, ...q, first, top, c( 1, left ), tile( left, BAY ) );
			const [ r, s ] = [ over[ i ], over[ i + 1 ] ];
			plain.slab( spot( ...p, top - 0.3 ), spot( ...q, top - 0.3 ), spot( ...s, top - 0.05 ), spot( ...r, top - 0.05 ), crown );
			plain.slab( spot( ...r, top - 0.05 ), spot( ...s, top - 0.05 ), spot( ...s, top + 0.22 ), spot( ...r, top + 0.22 ), crown );

		}
		// Its lid, or a slate turret, or a gable with a window in it.
		const y = top + 0.22, roll = chance( number, 7 ), ring = [ ...over, [ over.at( - 1 )[ 0 ], - 0.9 ], [ over[ 0 ][ 0 ], - 0.9 ] ];
		if ( ! kind.bays || roll > 0.72 || left < 2 ) { for ( let i = 1; i + 1 < over.length; i ++ ) tri( spot( ...over[ 0 ], y ), spot( ...over[ i ], y ), spot( ...over[ i + 1 ], y ), TIN ); return; }
		if ( roll < 0.46 ) {

			// (Steep, flaring a little at the foot; now and then copper gone green.)
			const tall = 2.3 + chance( number, 8 ) * 1.5, slate = chance( number, 10 ) < 0.15 ? COPPER : SLATE, c = [ mid, ( out - 0.9 ) / 2 ], waist = ring.map( ( [ u, o ] ) => [ c[ 0 ] + ( u - c[ 0 ] ) * 0.66, c[ 1 ] + ( o - c[ 1 ] ) * 0.66 ] );
			ring.forEach( ( p, i ) => {

				const j = ( i + 1 ) % ring.length, q = ring[ j ], side = i % 2 ? slate : shade.copy( slate ).multiplyScalar( 0.93 );
				plain.slab( spot( ...p, y ), spot( ...q, y ), spot( ...waist[ j ], y + tall * 0.24 ), spot( ...waist[ i ], y + tall * 0.24 ), side );
				tri( spot( ...waist[ i ], y + tall * 0.24 ), spot( ...waist[ j ], y + tall * 0.24 ), spot( ...c, y + tall ), side );

			} );
			block( c[ 0 ] - 0.04, c[ 0 ] + 0.04, c[ 1 ] - 0.04, c[ 1 ] + 0.04, y + tall - 0.15, y + tall + 0.55, IRON, 'fblr' );

		} else {

			const w = half + 0.12, o = out + 0.02, peak = y + w * 1.05;
			tri( spot( mid - w, o, y ), spot( mid + w, o, y ), spot( mid, o, peak ), tint );
			block( mid - 0.38, mid + 0.38, o, o + 0.03, y + 0.3, y + w * 0.62, WHITE, 'f' );
			block( mid - 0.29, mid + 0.29, o, o + 0.05, y + 0.38, y + w * 0.55, PIT, 'f' );
			for ( const side of [ - 1, 1 ] ) {

				const e = mid + side * ( w + 0.14 ), f = side < 0 ? [ [ e, o + 0.2 ], [ mid, o + 0.2 ] ] : [ [ mid, o + 0.2 ], [ e, o + 0.2 ] ], h = u => u === mid ? peak + 0.14 : y - 0.02;
				plain.slab( spot( ...f[ 0 ], h( f[ 0 ][ 0 ] ) - 0.2 ), spot( ...f[ 1 ], h( f[ 1 ][ 0 ] ) - 0.2 ), spot( ...f[ 1 ], h( f[ 1 ][ 0 ] ) ), spot( ...f[ 0 ], h( f[ 0 ][ 0 ] ) ), crown );
				plain.slab( spot( ...f[ 0 ], h( f[ 0 ][ 0 ] ) ), spot( ...f[ 1 ], h( f[ 1 ][ 0 ] ) ), spot( f[ 1 ][ 0 ], - 2, h( f[ 1 ][ 0 ] ) ), spot( f[ 0 ][ 0 ], - 2, h( f[ 0 ][ 0 ] ) ), SLATE );

			}

		}

	}

	// A flight of steps from the sidewalk up to a door `y` high, starting `from` out from the wall: stone between low walls, or iron with rails.
	function steps( mid, half, from, y, low, stone ) {

		const g = Math.min( high( mid, from + 1 ), y - 0.1 ), rise = y - g, n = Math.max( 1, Math.round( rise / ( spare ? 0.3 : 0.19 ) ) ), landing = from ? 0 : Math.min( 0.75, Math.max( 0.3, room - 0.2 - ( n - 1 ) * 0.28 ) ), go = spare ? 0.36 : 0.28, colour = stone ?? DARK, run = from + landing + ( n - 1 ) * go;
		if ( rise < 0.12 ) return;
		for ( let i = 0; i < n; i ++ ) {

			const o1 = from + landing + ( n - 1 - i ) * go, o0 = i === n - 1 ? from : o1 - go, y1 = g + rise * ( i + 1 ) / n, y0 = i ? g + rise * i / n : low - 0.5;
			block( mid - half, mid + half, o0, o1, y0, y1, colour, 'f' );
			block( mid - half, mid + half, o0, o1, y0, y1, i === n - 1 || stone ? shade.copy( colour ).lerp( WHITE, 0.12 ) : colour, 't' );

		}
		for ( const side of [ - 1, 1 ] ) {

			const u = mid + side * half, v = mid + side * ( half + 0.2 ), s = Math.min( u, v ), t = Math.max( u, v ), end = run + 0.1;
			if ( spare ) {

				const w = side < 0 ? s : t, l = side < 0;
				plain.slab( spot( w, l ? 0 : end, low - 0.5 ), spot( w, l ? end : 0, low - 0.5 ), spot( w, l ? end : 0, l ? g + 0.32 : y + 0.2 ), spot( w, l ? 0 : end, l ? y + 0.2 : g + 0.32 ), colour );
				plain.slab( spot( s, end, g + 0.32 ), spot( t, end, g + 0.32 ), spot( t, 0, y + 0.2 ), spot( s, 0, y + 0.2 ), colour );

			} else if ( stone && from === 0 ) {

				// (The low wall beside it, sloping down with it.)
				for ( const w of [ s, t ] ) plain.slab( spot( w, w === s ? 0 : end, low - 0.5 ), spot( w, w === s ? end : 0, low - 0.5 ), spot( w, w === s ? end : 0, w === s ? g + 0.32 : y + 0.2 ), spot( w, w === s ? 0 : end, w === s ? y + 0.2 : g + 0.32 ), colour );
				plain.slab( spot( s, end, g + 0.32 ), spot( t, end, g + 0.32 ), spot( t, 0, y + 0.2 ), spot( s, 0, y + 0.2 ), colour );
				block( s, t, end - 0.01, end, low - 0.5, g + 0.32, colour, 'f' );

			} else for ( const [ w, l ] of [ [ u, side < 0 ] ] ) plain.slab( spot( w, l ? from : run, low - 0.5 ), spot( w, l ? run : from, low - 0.5 ), spot( w, l ? run : from, l ? g + rise / n : y ), spot( w, l ? from : run, l ? y : g + rise / n ), colour );
			if ( ! TOUCH && rise > 0.45 ) { const w = stone && ! from ? ( s + t ) / 2 : u; lace( w, from, y + ( stone && ! from ? 0.18 : 0 ), w, run, g + ( stone && ! from ? 0.34 : 0.2 ), 0.88, BARS, IRON ); }

		}

	}

	// Iron railings along the sidewalk with a hedge behind them, open at each door.
	function garden( open ) {

		const line = room - 0.2, fence = chance( index, 11 ), hedge = chance( index, 12 );
		let from = joined[ 0 ] ? 0.05 : 0.05;
		for ( const [ s, t ] of [ ...open.sort( ( p, q ) => p[ 0 ] - q[ 0 ] ), [ L - 0.05, null ] ] ) {

			if ( s - from > 0.5 ) {

				const parts = Math.max( 1, Math.round( ( s - from ) / 4 ) );
				if ( fence < 0.62 ) for ( let i = 0; i < parts; i ++ ) {

					const p = from + ( s - from ) * i / parts, q = from + ( s - from ) * ( i + 1 ) / parts, y0 = high( p, line ) + 0.14, y1 = high( q, line ) + 0.14;
					plain.slab( spot( p, line + 0.08, y0 - 0.5 ), spot( q, line + 0.08, y1 - 0.5 ), spot( q, line + 0.08, y1 ), spot( p, line + 0.08, y0 ), GRANITE );
					plain.slab( spot( p, line + 0.08, y0 ), spot( q, line + 0.08, y1 ), spot( q, line - 0.08, y1 ), spot( p, line - 0.08, y0 ), GRANITE );
					lace( p, line, y0, q, line, y1, 0.95, BARS, IRON );

				}
				if ( hedge < 0.6 && line > 1.2 ) {

					const u = ( from + s ) / 2, o = line - 0.6, g = [ high( from, o ), high( s, o ) ];
					hedges.push( [ a.x + ux * u + nx * o, a.y + uy * u + ny * o, Math.min( ...g ), Math.atan2( nx, ny ), 0.7, 0.6 + chance( index, 13 ) * 0.5 + Math.abs( g[ 0 ] - g[ 1 ] ), s - from - 0.1 ] );

				}

			}
			if ( t === null ) break;
			path( ( s + t ) / 2, 0.7 );
			from = t;

		}

	}
	// A paved way from a door out to the sidewalk.
	function path( mid, half, from = 0 ) {

		const end = room + 0.4, parts = Math.max( 1, Math.round( ( end - from ) / 3 ) );
		if ( end - from < 0.5 ) return;
		for ( let i = 0; i < parts; i ++ ) {

			const o0 = from + ( end - from ) * i / parts, o1 = from + ( end - from ) * ( i + 1 ) / parts, y = ( u, o ) => high( u, o ) + 0.07;
			plain.slab( spot( mid - half, o1, y( mid - half, o1 ) ), spot( mid + half, o1, y( mid + half, o1 ) ), spot( mid + half, o0, y( mid + half, o0 ) ), spot( mid - half, o0, y( mid - half, o0 ) ), PAVED );

		}
		const o = ( from + end ) / 2;
		laid.push( [ a.x + ux * mid + nx * o, a.y + uy * mid + ny * o, Math.atan2( nx, ny ), half * 2, end - from ] );

	}

	// A chimney on the wall between two houses.
	function stack( u ) {

		const long = Math.min( 0.9, deep * 0.12 ), back = - Math.min( deep * 0.3, 3 ), c = [ a.x + ux * u + nx * back, a.y + uy * u + ny * back ];
		if ( deep < 5 || ! inside( ...c ) || ! inside( c[ 0 ] - nx * long, c[ 1 ] - ny * long ) ) return;
		block( u - 0.3, u + 0.3, back - long, back + long, eave - 0.2, eave + ( roof ? roof.height * 0.95 : 0.7 ) + 0.9, shade.copy( tint ).multiplyScalar( 0.82 ), spare ? 'flr' : 'fblrt' );

	}

	// --- New Orleans's townhouses -----------------------------------------------------------------------

	function townhouse() {

		const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, door = n > 2 ? Math.floor( chance( index, 1 ) * n ) : n - 1, tight = W < 2.3, open = chance( index, 3 );
		let firsts = [], sills = [];
		for ( let k = 0; k < n; k ++ ) {

			const u0 = k * W, u1 = u0 + W, { g, first, left, low } = stand( u0, u1 ), up = w => w === left ? eave : first + ( w - 1 ) * storey;
			firsts.push( first ); sills.push( low );
			base( u0, u1, low, g, shade.copy( tint ).lerp( DARK, 0.4 ) );
			const shop = shops && open < 0.4 && W > 2.8;
			face( u0, 0, u1, 0, g, first, cells( k ), tight ? tile( left, BLANK ) : shop ? tile( left, ( k + seed ) % 3 ? 0 : 1, kit.base( 'ldn_trim' ), seed + ( k >> 1 ) * 131 ) : tile( left, k === door && n > 1 ? WAY_IN : GROUND ) );
			for ( let w = 1; w < left; w ++ ) face( u0, 0, u1, 0, up( w ), up( w + 1 ), cells( k ), tile( left - w + 1, tight ? BLANK : w === left - 1 ? TOP : UPPER ) );

		}
		const first = Math.max( ...firsts ), levels = Math.max( 0, Math.round( ( eave - first ) / storey ) ), low = Math.min( ...sills );
		ledge( 0, L, eave - 0.28, 0.32, 0.36, shade.copy( tint ).lerp( WHITE, 0.55 ).clone() );
		if ( levels < 1 ) { if ( room > - 0.6 && L > 3 ) awning(); return; }
		if ( L < 3 ) return;
		// A gallery out to the kerb on posts, or a balcony on brackets; one over another on some, the upper one under a roof.
		const roll = chance( index, 4 ), kerb = room + 2.1, posted = roll < 0.68 && kerb > 1.5, out = posted ? Math.min( 2.7, kerb ) : Math.min( 1, Math.max( 0.6, room + 1.4 ) );
		const two = levels > 1 && chance( index, 5 ) < 0.62, colour = LACE[ Math.floor( chance( index, 6 ) * LACE.length ) ], pattern = chance( index, 7 ) < 0.78 ? RAIL : BARS;
		const e0 = - grow( 0, out ), e1 = L + grow( 1, out ), m = Math.max( 2, Math.round( ( e1 - e0 ) / 2.9 ) ), posts = Array.from( { length: m + 1 }, ( _, i ) => e0 + ( e1 - e0 ) * i / m );
		const built = two ? 2 : 1;
		for ( let f = 0; f < built; f ++ ) {

			const y = first + f * storey - 0.02, o = out - 0.06;
			plain.slab( spot( 0, 0, y ), spot( L, 0, y ), spot( e1, out, y ), spot( e0, out, y ), BOARD );
			plain.slab( spot( e0, out, y ), spot( e1, out, y ), spot( L, 0, y ), spot( 0, 0, y ), BOARD );
			plain.slab( spot( e0, out, y - 0.2 ), spot( e1, out, y - 0.2 ), spot( e1, out, y + 0.02 ), spot( e0, out, y + 0.02 ), colour );
			plain.slab( spot( L, 0, y - 0.2 ), spot( 0, 0, y - 0.2 ), spot( e0, out, y - 0.2 ), spot( e1, out, y - 0.2 ), shade.copy( BOARD ).multiplyScalar( 0.7 ) );
			for ( const [ end, u ] of [ [ 0, 0 ], [ 1, L ] ] ) if ( ! joined[ end ] ) {

				block( u, u, 0, out, y - 0.2, y, colour, end ? 'r' : 'l' );
				lace( u, 0, y, u, o, y, 1.02, pattern, colour );

			}
			lace( e0, o, y, e1, o, y, 1.02, pattern, colour );
			// Lace hung under its edge, between the posts.
			if ( posted && ! TOUCH && pattern === RAIL ) lace( e0, o, y - 0.68, e1, o, y - 0.68, 0.5, RAIL, colour );
			if ( ! posted ) for ( const u of posts ) if ( u > 0 && u < L ) tri( spot( u, 0, y - 0.95 ), spot( u, 0, y - 0.2 ), spot( u, out * 0.85, y - 0.2 ), colour ), tri( spot( u, 0, y - 0.2 ), spot( u, 0, y - 0.95 ), spot( u, out * 0.85, y - 0.2 ), colour );

		}
		const covered = levels > built - 1 && ( two || chance( index, 8 ) < 0.42 ) && out > 0.9, head = first + built * storey - 0.35;
		if ( covered ) {

			// Its roof of painted tin, sloping down to the posts.
			const y0 = Math.min( head + 0.45, eave - 0.05 ), y1 = y0 - 0.5, w = 0.18;
			plain.slab( spot( e0 - ( joined[ 0 ] ? w : 0.05 ), out + w, y1 ), spot( e1 + ( joined[ 1 ] ? w : 0.05 ), out + w, y1 ), spot( L, 0.02, y0 ), spot( 0, 0.02, y0 ), TIN );
			plain.slab( spot( L, 0.02, y0 - 0.06 ), spot( 0, 0.02, y0 - 0.06 ), spot( e0, out + w, y1 - 0.06 ), spot( e1, out + w, y1 - 0.06 ), WHITE );
			plain.slab( spot( e0, out + w, y1 - 0.2 ), spot( e1, out + w, y1 - 0.2 ), spot( e1, out + w, y1 ), spot( e0, out + w, y1 ), colour );
			if ( ! TOUCH ) lace( e0, out - 0.06, y1 - 0.62, e1, out - 0.06, y1 - 0.62, 0.48, pattern, colour );

		}
		const foot_ = posted ? null : first - 0.02, tall = covered ? Math.min( head + 0.45, eave - 0.05 ) - 0.55 : posted ? first + ( built - 1 ) * storey - 0.2 : null, r = 0.055, ferns = chance( index, 9 ) < 0.6 && ! TOUCH;
		for ( const [ i, u ] of posts.entries() ) {

			const o = out - 0.1, v = Math.min( e1 - 0.08, Math.max( e0 + 0.08, u ) );
			if ( tall !== null ) block( v - r, v + r, o - r, o + r, foot_ ?? Math.min( low, high( v, o ) ) - 0.3, tall, colour, 'fblr' );
			if ( posted ) block( v - 0.12, v + 0.12, o - 0.12, o + 0.12, Math.min( low, high( v, o ) ) - 0.3, high( v, o ) + 0.3, colour, 'fblrt' );
			if ( ferns && i < m ) for ( let f = posted ? 0 : 1; f <= ( covered ? built : built - 1 ); f ++ ) {

				const y = f === built ? tall - 0.62 : first + f * storey - 0.95;
				if ( f || posted ) fern( ( u + posts[ i + 1 ] ) / 2, o - 0.05, y - ( f ? 0 : 0.1 ), 0.3 );

			}

		}

	}

	// A one-storey one keeps the sun off with a roof on brackets.
	function awning() {

		const out = Math.min( 1.3, room + 1.7 ), y = eave - 0.45;
		if ( out < 0.6 ) return;
		plain.slab( spot( - 0.1, out, y - 0.35 ), spot( L + 0.1, out, y - 0.35 ), spot( L + 0.1, 0.02, y ), spot( - 0.1, 0.02, y ), TIN );
		plain.slab( spot( L + 0.1, 0.02, y - 0.05 ), spot( - 0.1, 0.02, y - 0.05 ), spot( - 0.1, out, y - 0.4 ), spot( L + 0.1, out, y - 0.4 ), WHITE );
		block( - 0.1, L + 0.1, out - 0.02, out, y - 0.48, y - 0.34, WHITE, 'f' );

	}

	// A fern in its basket: a crown, the fronds that arch out of it, and the points they come down to.
	function fern( u, o, y, r ) {

		const N = 6, at_ = ( i, k, h ) => { const [ x, , z ] = spot( u + Math.cos( i / N * 6.2832 ) * r * k, o + Math.sin( i / N * 6.2832 ) * r * k, 0 ); return [ x, y + h * r, z ]; };
		for ( let i = 0; i < N; i ++ ) {

			const green = shade.copy( FERN ).multiplyScalar( i % 2 ? 1.05 : 0.8 );
			tri( at_( i + 1, 0.85, 0.35 ), at_( i, 0.85, 0.35 ), spot( u, o, y + r * 0.7 ), green );
			plain.slab( at_( i, 1.12, - 0.25 ), at_( i + 1, 1.12, - 0.25 ), at_( i + 1, 0.85, 0.35 ), at_( i, 0.85, 0.35 ), green );
			tri( at_( i, 1.12, - 0.25 ), at_( i + 0.5, 0.95, - 1.15 ), at_( i + 1, 1.12, - 0.25 ), green );
			tri( at_( i, 1.12, - 0.25 ), at_( i + 1, 1.12, - 0.25 ), spot( u, o, y - r * 0.8 ), green );

		}

	}

	// --- wooden houses ----------------------------------------------------------------------------------

	function wooden() {

		const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, wide = L > ( name === 'shotgun' ? 13 : 15 ), past = roof?.gable ? roof.past : 0, it = stand( 0, L ), { g, first, left, low } = it;
		const facing = L > 3.6 && ! wide, porchDeep = Math.min( name === 'shotgun' ? 1.9 : name === 'decker' ? 1.9 : 2.3, room - ( name === 'bungalow' ? 1.4 : 0.55 ) );
		const hasPorch = facing && porchDeep > 1 && ! shops, rise = shops ? 0 : Math.max( 0, Math.min( kind.rise, first - g - 2.3, hasPorch ? 9 : Math.max( 0, room - 0.1 ) / 1.4 ) ), y0 = g + rise;
		const flip = seed % 2 === 1, order = k => flip ? n - 1 - k : k, up = w => w === left ? eave : first + ( w - 1 ) * storey;
		const door = name === 'bungalow' ? Math.floor( n / 2 ) : order( n - 1 ), pairs = name === 'shotgun' && ! wide, trim = shade.copy( WHITE ).lerp( tint, 0.12 ).clone();
		const bays = name === 'decker' && facing && n > 1 && left > 1 && room > 0.2;
		base( 0, L, low, y0, name === 'shotgun' ? BROWNSTONE : name === 'bungalow' ? GRANITE : DARK );
		for ( let k = 0; k < n; k ++ ) {

			const s = k * W, t = s + W, column = shops ? null : pairs ? BAY : k === door ? WAY_IN : bays && k === order( 0 ) ? BLANK : GROUND;
			if ( shops ) face( s, 0, t, 0, g, first, cells( k ), tile( left, 0, kit.base( 'ldn_trim' ), seed + ( k >> 1 ) * 131 ) ); else face( s, 0, t, 0, y0, first, cells( k ), tile( left, column ) );
			for ( let w = 1; w < left; w ++ ) face( s, 0, t, 0, up( w ), up( w + 1 ), cells( k ), tile( left - w + 1, bays && k === order( 0 ) ? BLANK : w === left - 1 && ( name === 'bungalow' || ! roof ) ? TOP : name === 'decker' && k === door ? WAY_IN : UPPER ) );

		}
		if ( bays ) stackedBay( order( 0 ), W, y0, it, trim );
		if ( ! roof ) ledge( 0, L, eave - 0.3, name === 'decker' ? 0.55 : 0.4, 0.3, trim );
		const doors = pairs ? Array.from( { length: n }, ( _, k ) => ( k + 0.253 ) * W ) : [ ( door + 0.5 ) * W ];
		if ( ! hasPorch ) { if ( ! shops && facing ) for ( const u of doors ) if ( room > 0.4 ) steps( u, 0.6, 0, y0, low, name === 'shotgun' ? BROWNSTONE : GRANITE ); if ( name === 'shotgun' && facing && room > - 0.5 ) overhang( trim, first, past ); return; }

		if ( name === 'decker' ) {

			// A porch to every floor, one over another, at the door's end.
			const s = Math.max( 0.05, ( door - ( n > 2 ? 0.35 : 0 ) ) * W ), t = Math.min( L - 0.05, ( door + 1 + ( n > 2 ? 0.35 : 0 ) ) * W );
			for ( let w = 0; w < left; w ++ ) deck( s, t, 0, porchDeep, w ? up( w ) : y0, up( w + 1 ), trim, { slim: 0.09, rail: true, open: w ? null : ( s + t ) / 2, top: w === left - 1 } );
			steps( ( s + t ) / 2, 0.7, porchDeep, y0, low, GRANITE );
			path( ( s + t ) / 2, 0.7, porchDeep + 0.6 );

		} else {

			const all = name === 'shotgun' || L < 7.5 || chance( index, 3 ) < 0.55, s = all ? 0.02 : Math.max( 0.02, ( door + 0.5 ) * W - L * 0.32 ), t = all ? L - 0.02 : Math.min( L - 0.02, ( door + 0.5 ) * W + L * 0.32 );
			const head = Math.min( first, y0 + 2.85 ), one = doors.length > 1 && doors[ 1 ] - doors[ 0 ] < 3 ? [ ( doors[ 0 ] + doors[ 1 ] ) / 2 ] : doors;
			deck( s, t, 0, porchDeep, y0, head, trim, { slim: name === 'shotgun' ? 0.08 : 0, rail: name === 'bungalow' || chance( index, 5 ) < 0.45, lacy: name === 'shotgun', open: one, top: true, gabled: name === 'bungalow' && chance( index, 6 ) < ( roof?.gable ? 0.35 : 0.55 ), past } );
			for ( const u of one ) { steps( u, 0.75, porchDeep, y0, low, name === 'shotgun' ? BROWNSTONE : GRANITE ); path( u, 0.6, porchDeep + 0.7 ); }

		}
		if ( room > porchDeep + 1.6 && ! TOUCH && chance( index, 7 ) < 0.55 ) {

			// Shrubs along the foot of the porch.
			const o = porchDeep + 0.55, mid = doors[ 0 ];
			for ( const [ s, t ] of [ [ 0.2, mid - 1.2 ], [ mid + 1.2, L - 0.2 ] ] ) if ( t - s > 1 && doors.length < 2 ) { const u = ( s + t ) / 2; hedges.push( [ a.x + ux * u + nx * o, a.y + uy * u + ny * o, high( u, o ), Math.atan2( nx, ny ), 0.8, 0.7 + chance( index, 8 ) * 0.4, t - s ] ); }

		}
		if ( name === 'shotgun' && room > porchDeep + 1.4 && chance( index, 9 ) < 0.6 && ! TOUCH ) garden( doors.length > 1 ? [ [ Math.min( ...doors ) - 0.8, Math.max( ...doors ) + 0.8 ] ] : [ [ doors[ 0 ] - 0.8, doors[ 0 ] + 0.8 ] ] );

	}

	// One floor of a porch: boards, posts, a rail with a way through at each of `open`, a beam, and (`top`) its roof.
	function deck( s, t, o0, o1, y, head, trim, { slim, rail, lacy = false, open = null, top = false, gabled = false, past = 0 } ) {

		block( s, t, o0, o1, y - 0.18, y, BOARD, 'flrt' );
		if ( y - 0.18 > high( ( s + t ) / 2, o1 ) + 1.5 ) block( s, t, o0, o1, y - 0.18, y, trim, 'fu' );
		else block( s, t, o0, o1, high( ( s + t ) / 2, o1 ) - 0.7, y - 0.18, slim ? DARK : GRANITE, 'flr' );
		const ways = open === null ? [] : [ open ].flat(), m = Math.max( 1, Math.round( ( t - s ) / ( slim ? 2.5 : 3.6 ) ) ), beam = head - 0.32, r = slim || 0.17, o = o1 - r - 0.03;
		let spots = Array.from( { length: m + 1 }, ( _, i ) => s + r + 0.03 + ( t - s - 2 * r - 0.06 ) * i / m );
		if ( ways.length ) spots = spots.map( ( u, i ) => { const way = ways.find( w => Math.abs( w - u ) < 0.85 + r ); return way === undefined || ! i || i === m ? u : way + ( u < way ? - 0.9 : 0.9 ); } );
		for ( const u of spots ) {

			if ( slim ) { block( u - r, u + r, o - r, o + r, y, beam, trim, 'fblr' ); if ( lacy && ! TOUCH ) { block( u - r - 0.05, u + r + 0.05, o - r - 0.05, o + r + 0.05, y, y + 0.7, trim, 'fblrt' ); block( u - r - 0.06, u + r + 0.06, o - r - 0.06, o + r + 0.06, beam - 0.2, beam, trim, 'fblru' ); } continue; }
			// A tapered post on a pier of brick or stone.
			const pier = y + 1.0, R = 0.29, colour = index % 3 ? shade.copy( GRANITE ).multiplyScalar( 0.86 ) : shade.copy( BROWNSTONE );
			block( u - R, u + R, o - R, o + R, y - 0.7, pier, colour, 'fblr' );
			block( u - R - 0.05, u + R + 0.05, o - R - 0.05, o + R + 0.05, pier, pier + 0.1, WHITE, 'fblrt' );
			const q = ( k, j ) => [ u + k * ( j ? 0.13 : 0.22 ), o ], P = ( x, z, j ) => spot( u + x * ( j ? 0.13 : 0.22 ), o + z * ( j ? 0.13 : 0.22 ), j ? beam : pier + 0.1 );
			for ( const [ x0, z0, x1, z1 ] of [ [ - 1, 1, 1, 1 ], [ 1, 1, 1, - 1 ], [ 1, - 1, - 1, - 1 ], [ - 1, - 1, - 1, 1 ] ] ) plain.slab( P( x0, z0, 0 ), P( x1, z1, 0 ), P( x1, z1, 1 ), P( x0, z0, 1 ), trim );

		}
		if ( rail ) {

			let from = s + 0.05;
			for ( const [ p, q ] of [ ...ways.map( w => [ w - 0.75, w + 0.75 ] ), [ t - 0.05, null ] ] ) { if ( p - from > 0.4 ) lace( from, o, y, p, o, y, 0.92, BARS, trim ); if ( q !== null ) from = q; }
			for ( const u of [ s + 0.06, t - 0.06 ] ) lace( u, o0, y, u, o, y, 0.92, BARS, trim );

		}
		block( s, t, o1 - 0.22, o1, beam, head - 0.02, trim, 'fblru' );
		for ( const u of [ s, t ] ) block( u - 0.05, u + 0.05, o0, o1 - 0.2, beam, head - 0.02, trim, 'lru' );
		if ( lacy && ! TOUCH ) lace( s + 0.1, o, beam - 0.42, t - 0.1, o, beam - 0.42, 0.44, RAIL, trim );
		if ( ! top ) return;
		// (Its ceiling, then a roof sloping back to the wall, or a gable of its own.)
		plain.slab( spot( t, o0, beam + 0.02 ), spot( s, o0, beam + 0.02 ), spot( s, o1, beam + 0.02 ), spot( t, o1, beam + 0.02 ), CREAM );
		const e = 0.28, colour = SLATE, back = Math.max( 0.03, past + 0.02 );
		if ( gabled ) {

			const mid = ( s + t ) / 2, half = ( t - s ) / 2, peak = head + half * 0.5;
			tri( spot( s, o1 - 0.05, head - 0.04 ), spot( t, o1 - 0.05, head - 0.04 ), spot( mid, o1 - 0.05, peak ), tint );
			for ( const side of [ - 1, 1 ] ) {

				const f = side < 0 ? [ [ s - e, - 1 ], [ mid, 1 ] ] : [ [ mid, 1 ], [ t + e, - 1 ] ], h = v => v > 0 ? peak + 0.12 : head - 0.05, [ p, q ] = f;
				plain.slab( spot( p[ 0 ], o1 + 0.3, h( p[ 1 ] ) - 0.2 ), spot( q[ 0 ], o1 + 0.3, h( q[ 1 ] ) - 0.2 ), spot( q[ 0 ], o1 + 0.3, h( q[ 1 ] ) ), spot( p[ 0 ], o1 + 0.3, h( p[ 1 ] ) ), trim );
				plain.slab( spot( p[ 0 ], o1 + 0.3, h( p[ 1 ] ) ), spot( q[ 0 ], o1 + 0.3, h( q[ 1 ] ) ), spot( q[ 0 ], - 0.4, h( q[ 1 ] ) ), spot( p[ 0 ], - 0.4, h( p[ 1 ] ) ), colour );

			}
			return;

		}
		const y1 = head - 0.02, y2 = head + Math.min( 1, ( o1 - o0 ) * 0.32 );
		block( s - e, t + e, o1 + e - 0.02, o1 + e, y1 - 0.16, y1, trim, 'f' );
		plain.slab( spot( s - e, o1 + e, y1 ), spot( t + e, o1 + e, y1 ), spot( t - 0.1, back, y2 ), spot( s + 0.1, back, y2 ), colour );
		tri( spot( s - e, back, y1 ), spot( s - e, o1 + e, y1 ), spot( s + 0.1, back, y2 ), colour );
		tri( spot( t + e, o1 + e, y1 ), spot( t + e, back, y1 ), spot( t - 0.1, back, y2 ), colour );

	}

	// A shotgun house right at the sidewalk: its roof comes out over the steps on brackets.
	function overhang( trim, first, past ) {

		const out = Math.min( 1.15, room + 1.5 ), y = Math.min( first, eave ) - 0.05, back = Math.max( 0.03, past + 0.02 );
		if ( out < 0.6 ) return;
		plain.slab( spot( - 0.25, out, y - 0.12 ), spot( L + 0.25, out, y - 0.12 ), spot( L, back, y + 0.35 ), spot( 0, back, y + 0.35 ), SLATE );
		plain.slab( spot( L + 0.2, back, y - 0.16 ), spot( - 0.2, back, y - 0.16 ), spot( - 0.2, out, y - 0.16 ), spot( L + 0.2, out, y - 0.16 ), trim );
		block( - 0.25, L + 0.25, out - 0.02, out, y - 0.3, y - 0.11, trim, 'f' );
		const n = Math.max( 2, Math.round( L / 1.6 ) );
		for ( let i = 0; i <= n; i ++ ) { const u = 0.12 + ( L - 0.24 ) * i / n; for ( const side of [ - 0.05, 0.05 ] ) { const p = [ spot( u + side, 0, y - 1.05 ), spot( u + side, out * 0.86, y - 0.16 ), spot( u + side, 0, y - 0.16 ) ]; tri( ...( side < 0 ? p : [ p[ 1 ], p[ 0 ], p[ 2 ] ] ), trim ); } }

	}

	// A three-decker's bay, one floor's on another's.
	function stackedBay( k, W, y0, { first, left, low }, trim ) {

		const mid = ( k + 0.5 ) * W, out = Math.min( 0.85, room + 0.4 ), half = Math.min( W / 2 - 0.1, 1.6 ), p = [ [ mid - half, 0 ], [ mid - half + out * 0.8, out ], [ mid + half - out * 0.8, out ], [ mid + half, 0 ] ], us = [ 0, 0.25, 0.75, 1 ];
		const top = eave - ( roof ? 0.02 : 0.28 );
		for ( let i = 0; i < 3; i ++ ) {

			const c = ( v0, v1 ) => [ [ k + us[ i ] + 0.001, v0 ], [ k + us[ i + 1 ] - 0.001, v0 ], [ k + us[ i + 1 ] - 0.001, v1 ], [ k + us[ i ] + 0.001, v1 ] ];
			plain.slab( spot( ...p[ i ], low - 1.5 ), spot( ...p[ i + 1 ], low - 1.5 ), spot( ...p[ i + 1 ], y0 ), spot( ...p[ i ], y0 ), DARK );
			face( ...p[ i ], ...p[ i + 1 ], y0, first, c( 0, 1 ), tile( left, BAY ) );
			face( ...p[ i ], ...p[ i + 1 ], first, top, c( 1, left ), tile( left, BAY ) );
			const o = ( [ u, d ] ) => [ mid + ( u - mid ) * 1.12, d ? d + 0.32 : 0 ];
			plain.slab( spot( ...o( p[ i ] ), top ), spot( ...o( p[ i + 1 ] ), top ), spot( ...o( p[ i + 1 ] ), top + 0.3 ), spot( ...o( p[ i ] ), top + 0.3 ), trim );

		}
		for ( const y of [ top, top + 0.3 ] ) { const q = p.map( ( [ u, d ] ) => [ mid + ( u - mid ) * 1.12, d ? d + 0.32 : 0 ] ).map( v => spot( ...v, y ) ); plain.slab( ...( y > top ? q : [ q[ 3 ], q[ 2 ], q[ 1 ], q[ 0 ] ] ), trim ); }

	}

}
const FLAT = [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ] ];
