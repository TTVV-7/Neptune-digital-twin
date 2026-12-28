import { PLAIN } from './walls.js';
import { Color } from 'three';
import { BARS, strip } from './ironwork.js';
import { BLADES, blade, BOARDS, board, BOX, mural, MURALS } from './americas-signs.js';

// The street fronts of Rio de Janeiro, Toronto, Mexico City and Buenos Aires built out from the wall, as fronts.js does San
// Francisco's. Four kinds: flats with a balcony to every floor over shops and a railed lobby; an old Spanish or Portuguese
// house, iron balconies before its tall windows and a heavy ledge along the top; Toronto's brick terrace, a bay window under a
// steep gable beside a porch; and La Boca's tenements of painted iron sheets, no two alike. The walls' pictures are
// make-walls.py's (`latin_flats`, `casona`, `bay_gable`, `conventillo`, `americas_trim`), the signs' scripts/americas/signs.mjs's.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// americas_trim's tiles, and the few of the walls' own that are asked for by name.
const GOODS = 0, SHUTTER = 1, CAFE = 2, WINDOW = 3, GABLE = 4;
const GROUND = 0, UPPER = 1, BLANK = 2, WAY_IN = 3, BAY = 4;
const LIT = new Color( 1, 1, 1 ), CASE = new Color( '#d2ccc0' ), WHITE = new Color( '#f1ede4' ), SLAB = new Color( '#d8d2c6' ), STONE = new Color( '#cbbda9' ), AC = new Color( '#e2e2dd' ), DARK = new Color( '#33302e' ), IRON = new Color( '#1f2123' ), GLASS = new Color( '#9fbcc4' ), STEP = new Color( '#a8a197' ), SLATE = new Color( '#585c62' );
const CLOTHS = [ '#c0392b', '#2f6fb0', '#e0a92e', '#efe8da', '#2f7a4a', '#d9643a', '#1f7a8a', '#7a2f3a' ].map( c => new Color( c ) );
const LEAVES = [ '#4d7a3c', '#5f8f45', '#3f6b38' ].map( c => new Color( c ) ), BLOOMS = [ '#d9527a', '#e8703a', '#c03ab0' ].map( c => new Color( c ) );
// (What was left over from painting the ships.)
const SHIP = [ '#e8b52a', '#2f73b8', '#d8432f', '#2f9a62', '#ef8a3a', '#e87aa0', '#54b8d0', '#7a4a9a', '#f2ead8', '#c8d23a' ].map( c => new Color( c ) );
const PORCH = [ '#f1ede4', '#2f4a40', '#5a2a26', '#33485c', '#8a7a5a' ].map( c => new Color( c ) );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;
export const AMERICAS = new Set( [ 'latin_flats', 'casona', 'bay_gable', 'conventillo' ] );
const FLAT = [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ] ];
const WIDE = { latin_flats: 4.2, casona: 3.7, bay_gable: 5.2, conventillo: 3.3 };
// Floors up that have what's built out; over them it's in the picture.
const BUILT = TOUCH ? 3 : 9;

// ctx: as fronts.js's raiseFront, and { signs (americas-signs.js's), facade( floors ) (what its plain wall would wear) }
export function raiseAmericas( ctx, a, b, street ) {

	const { walls, plain, iron, signs, kit, name, tint, at, foot, floors, storey, eave, seed, index, facade, roof } = ctx;
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const own = kit.base( name ), dressing = kit.base( 'americas_trim' ), shade = new Color();
	const tile = ( n, column, whose = seed, base = own ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
	const between = ( u0, o0, u1, o1, y0, y1, cells, wears, colour = tint ) => walls.slab( spot( u0, o0, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o0, y1 ), colour, cells, wears );
	const face = ( u0, u1, y0, y1, cells, wears, colour ) => between( u0, 0, u1, 0, y0, y1, cells, wears, colour );
	const box = ( v0, v1, k ) => [ [ k, v0 ], [ k + 1, v0 ], [ k + 1, v1 ], [ k, v1 ] ];
	// A block standing out of the wall: its front, its two ends, its top and its underside.
	const block = ( u0, u1, o0, o1, y0, y1, colour, under = true ) => {

		plain.slab( spot( u0, o1, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o1, y1 ), colour );
		plain.slab( spot( u0, o0, y0 ), spot( u0, o1, y0 ), spot( u0, o1, y1 ), spot( u0, o0, y1 ), colour );
		plain.slab( spot( u1, o1, y0 ), spot( u1, o0, y0 ), spot( u1, o0, y1 ), spot( u1, o1, y1 ), colour );
		plain.slab( spot( u0, o1, y1 ), spot( u1, o1, y1 ), spot( u1, o0, y1 ), spot( u0, o0, y1 ), colour );
		if ( under ) plain.slab( spot( u0, o0, y0 ), spot( u1, o0, y0 ), spot( u1, o1, y0 ), spot( u0, o1, y0 ), colour );

	};
	// A sheet seen from both sides: [ out, height ] at its wall side and its street side.
	const cloth = ( u0, u1, [ o0, y0 ], [ o1, y1 ], colour ) => {

		plain.slab( spot( u0, o1, y1 ), spot( u1, o1, y1 ), spot( u1, o0, y0 ), spot( u0, o0, y0 ), colour );
		plain.slab( spot( u1, o1, y1 ), spot( u0, o1, y1 ), spot( u0, o0, y0 ), spot( u1, o0, y0 ), colour );

	};
	const sheet = ( u0, u1, y0, y1, out, [ s0, t0, s1, t1 ] ) => signs.quad( spot( u0, out, y0 ), spot( u1, out, y0 ), spot( u1, out, y1 ), spot( u0, out, y1 ), [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );

	const flats = name === 'latin_flats', old = name === 'casona', brick = name === 'bay_gable', tin = name === 'conventillo', pots = tin && ctx.sheet === 'buenosaires-signs';
	const n = Math.max( 1, Math.round( L / WIDE[ name ] ) ), W = L / n;
	const shops = W > 2 && ! brick && ( street.shop || street.busy || chance( index, 2 ) < ( flats ? 0.16 : old ? 0.2 : 0.3 ) ), store = brick && street.shop && W > 2;
	const door = n > 1 || ! ( shops || store ) ? Math.floor( chance( index, 1 ) * n ) : - 1;
	const out = Math.max( 0, Math.min( flats ? 1.25 : tin ? 0.95 : 0.62, street.room + 0.8 ) );
	// (Which side of its part a terrace's door is on: pairs of houses share a porch.)
	const left = k => ( k + seed ) % 2 === 0;
	const tops = [], feet = [], kinds = [];
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, mid = ( u0 + u1 ) / 2;
		const g0 = at( a.x + ux * u0, a.y + uy * u0 ), g1 = at( a.x + ux * u1, a.y + uy * u1 );
		let g = Math.max( g0, g1, at( a.x + ux * mid, a.y + uy * mid ) ) - 0.05;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, up = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		tops.push( first ), feet.push( g );
		const roll = chance( index * 3 + k, 3 ), whose = seed + k * 131;
		const kind = store ? 'shop' : brick ? 'house' : k === door ? 'door' : ! shops ? 'wall' : roll < 0.36 ? 'goods' : roll < 0.6 ? 'cafe' : roll < 0.78 ? 'shut' : flats ? 'wall' : 'goods';
		kinds.push( kind );
		shade.copy( tint ).lerp( STEP, 0.6 );
		plain.slab( spot( u0, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, g ), spot( u0, 0, g ), shade );
		if ( brick ) { terrace( k, u0, u1, g, first, up, whose ); continue; }
		const coat = pots ? SHIP[ Math.floor( chance( index * 5 + k, 4 ) * SHIP.length ) ] : tint;
		const wears = kind === 'door' ? tile( up, WAY_IN, whose ) : kind === 'wall' ? tile( up, GROUND, whose ) : tile( up, kind === 'goods' ? GOODS : kind === 'cafe' ? CAFE : SHUTTER, whose, dressing );
		face( u0, u1, g, first, box( 0, 1, k ), wears, coat );
		if ( eave <= first + 0.02 ) continue;
		// (La Boca's: a new pot of paint to every sheet or two. Valparaiso's are one colour each, all over.)
		if ( tin ) for ( let v = 1; v < up; v ++ ) { const y0 = first + ( v - 1 ) * storey, y1 = v === up - 1 ? eave : y0 + storey; face( u0, u1, y0, y1, box( 0, 1, k ), tile( up, chance( index * 7 + k, v + 5 ) < 0.6 ? UPPER : BLANK, whose + v * 17 ), pots ? SHIP[ Math.floor( chance( index * 9 + k * 3, v + 40 ) * SHIP.length ) ] : tint ); }
		else face( u0, u1, first, eave, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, up ], [ k, up ] ], facade( up ) );

	}

	const highest = Math.max( ...tops ), up = Math.max( 0, Math.round( ( eave - highest ) / storey ) ), ground = Math.min( ...feet );
	if ( flats ) balconies();
	else if ( old ) house();
	else if ( tin ) galleries();
	if ( shops || store ) stalls();
	if ( signs && ! brick && ! shops && up > 0 && L > 7 && chance( index, 90 ) < ( street.busy ? 0.3 : 0.05 ) ) painted();
	return { laid: [], hedges: [] };

	// One house of a brick terrace, or two that share a gable: the door and its porch on one side, the bay on the other.
	function terrace( k, u0, u1, g, first, up, whose ) {

		const mid = ( u0 + u1 ) / 2, near = left( k ), d0 = near ? u0 : mid, d1 = near ? mid : u1, b0 = near ? mid : u0, b1 = near ? u1 : mid;
		const deep = Math.max( 0, Math.min( 0.85, street.room + 0.4 ) ), bay = deep > 0.35 && W > 3.6 && up > 1 && ! store, high = Math.min( up, 3 );
		// Ground: the door's half, the bay's half (or a shop across both).
		if ( store ) face( u0, u1, g, first, box( 0, 1, k ), tile( up, WINDOW, whose, dressing ) );
		else {

			const c = ( d0 + d1 ) / 2, half = Math.min( 1.8, ( d1 - d0 ) / 2 ) / 3.6;
			face( d0, d1, g, first, [ [ k + 0.5 - half, 0 ], [ k + 0.5 + half, 0 ], [ k + 0.5 + half, 1 ], [ k + 0.5 - half, 1 ] ], tile( up, WAY_IN, whose ) );
			if ( ! bay ) face( b0, b1, g, first, [ [ k, 0 ], [ k + 0.5, 0 ], [ k + 0.5, 1 ], [ k, 1 ] ], tile( up, GROUND, whose ) );
			if ( ! TOUCH && deep > 0.3 ) porch( c, d0, d1, g, first, Math.min( 1.7, street.room - 0.25 ), PORCH[ Math.floor( chance( whose, 6 ) * PORCH.length ) ] );

		}
		if ( up < 2 ) return;
		const y1 = foot + floors * storey, w = v => v >= up - 1 ? eave : first + v * storey;
		if ( ! bay ) { face( u0, u1, first, eave, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, up ], [ k, up ] ], tile( up, UPPER, whose ) ); return; }
		face( d0, d1, first, eave, [ [ k, 1 ], [ k + 0.5, 1 ], [ k + 0.5, up ], [ k, up ] ], tile( up, UPPER, whose ) );
		// The bay, from the ground up two floors or three; the wall behind it; its gable, over the eave.
		const top = w( high - 1 ), s = deep * 0.8, p = [ [ b0 + 0.12, 0 ], [ b0 + 0.12 + s, deep ], [ b1 - 0.12 - s, deep ], [ b1 - 0.12, 0 ] ], us = [ 0, 0.25, 0.75, 1 ];
		for ( const [ x0, x1 ] of [ [ b0, p[ 0 ][ 0 ] ], [ p[ 3 ][ 0 ], b1 ] ] ) face( x0, x1, g, eave, [ [ k, 0 ], [ k + 0.04, 0 ], [ k + 0.04, up ], [ k, up ] ], tile( up, BLANK, whose ) );
		for ( let i = 0; i < 3; i ++ ) {

			between( ...p[ i ], ...p[ i + 1 ], g, first, [ [ k + us[ i ], 0 ], [ k + us[ i + 1 ], 0 ], [ k + us[ i + 1 ], 1 ], [ k + us[ i ], 1 ] ], tile( high, BAY, whose ) );
			between( ...p[ i ], ...p[ i + 1 ], first, top, [ [ k + us[ i ], 1 ], [ k + us[ i + 1 ], 1 ], [ k + us[ i + 1 ], high ], [ k + us[ i ], high ] ], tile( high, BAY, whose ) );
			const [ q, r ] = [ p[ i ], p[ i + 1 ] ];
			plain.slab( spot( ...q, ground0( g ) ), spot( ...r, ground0( g ) ), spot( ...r, g ), spot( ...q, g ), STEP );

		}
		if ( eave > top + 0.05 ) face( p[ 0 ][ 0 ], p[ 3 ][ 0 ], top, eave, [ [ k, high ], [ k + 0.5, high ], [ k + 0.5, up ], [ k, up ] ], tile( up, UPPER, whose ) );
		const m = ( b0 + b1 ) / 2, half = ( b1 - b0 ) / 2, rise = half * 1.45, trim = PORCH[ Math.floor( chance( whose, 6 ) * PORCH.length ) ], base = eave > top + 0.05 ? eave : top;
		// (A flat-topped terrace keeps its parapet: the gable stands up in front of it.)
		const cell = ( u, y ) => [ 0.5 + ( u - m ) / 3.6, Math.min( 0.99, ( y - base ) / 3.2 + 0.01 ) ], A = [ b0, base ], B = [ b1, base ], C = [ m, base + rise ], on = ( [ u, y ] ) => spot( u, deep, y );
		walls.tri( on( A ), on( B ), on( C ), [ cell( ...A ), cell( ...B ), cell( ...C ) ], tile( 1, GABLE, whose, dressing ), tint );
		plain.slab( spot( b0, 0, base ), spot( b1, 0, base ), spot( b1, deep, base ), spot( b0, deep, base ), trim );
		for ( const side of [ - 1, 1 ] ) {

			// The boards along its slopes, and the bit of roof behind them.
			const e = side < 0 ? b0 - 0.12 : b1 + 0.12, y = base - 0.1, o = deep + 0.16, q = [ spot( e, o, y - 0.12 ), spot( m, o, base + rise - 0.26 ), spot( m, o, base + rise + 0.12 ), spot( e, o, y + 0.24 ) ], r = [ spot( e, o, y + 0.24 ), spot( m, o, base + rise + 0.12 ), spot( m, - half * 1.1, base + rise + 0.12 ), spot( e, - half * 2.2, y + 0.24 ) ];
			plain.slab( ...( side < 0 ? q : [ q[ 1 ], q[ 0 ], q[ 3 ], q[ 2 ] ] ), trim );
			plain.slab( ...( side < 0 ? r : [ r[ 1 ], r[ 0 ], r[ 3 ], r[ 2 ] ] ), SLATE );

		}
		// (Hipped at the back, down to the roof.)
		plain.tri( spot( b1 + 0.12, - half * 2.2, base + 0.14 ), spot( b0 - 0.12, - half * 2.2, base + 0.14 ), spot( m, - half * 1.1, base + rise + 0.12 ), FLAT, PLAIN, SLATE );

	}

	function ground0( g ) { return g - 1.2; }

	function porch( c, d0, d1, g, first, deep, trim ) {

		const low = at( a.x + ux * c + nx * deep, a.y + uy * c + ny * deep );
		if ( deep < 0.9 ) return;
		const y = first - 0.35, u0 = d0 + 0.15, u1 = d1 - 0.15, floor = Math.max( g, low ) + 0.34;
		block( u0, u1, 0, deep, low - 0.6, floor, STEP, false );
		for ( let i = 0; i < 2; i ++ ) block( c - 0.6, c + 0.6, deep, deep + 0.3 * ( 2 - i ), low - 0.5, low + ( floor - low ) * ( i + 1 ) / 3, STEP, false );
		for ( const u of [ u0 + 0.08, u1 - 0.08 ] ) block( u - 0.07, u + 0.07, deep - 0.16, deep - 0.02, floor, y, trim, false );
		for ( const [ p, q ] of [ [ u0, c - 0.6 ], [ c + 0.6, u1 ] ] ) if ( q - p > 0.3 ) strip( iron, spot( p, deep - 0.09, floor ), spot( q, deep - 0.09, floor ), 0.85, q - p, BARS, trim );
		block( u0 - 0.1, u1 + 0.1, 0, deep + 0.1, y, y + 0.22, trim );
		cloth( u0 - 0.14, u1 + 0.14, [ 0, y + 0.75 ], [ deep + 0.16, y + 0.22 ], SLATE );

	}

	// Flats: a balcony right across, or one to every two parts, floor over floor.
	function balconies() {

		if ( highest - ground > 2.4 ) block( 0, L, 0, Math.min( 0.5, out ), highest - 0.34, highest - 0.12, SLAB );
		if ( out < 0.5 || L < 5 ) return;
		const kind = chance( index, 20 ), whole = chance( index, 21 ) < 0.45 || n < 3, first = whole ? 0 : seed % 2, awn = CLOTHS[ Math.floor( chance( index, 22 ) * CLOTHS.length ) ], hung = chance( index, 23 ) < 0.45;
		for ( let f = 0; f < Math.min( up, BUILT ); f ++ ) for ( let k = first; k < n; k += whole ? n : 2 ) {

			const u0 = k * W + 0.12, u1 = ( whole ? L : ( k + 1 ) * W ) - 0.12, y = highest + f * storey, high = 1;
			block( u0, u1, 0, out, y - 0.18, y + 0.02, WHITE );
			if ( kind < 0.45 ) {

				// A painted front with a pale top.
				block( u0, u1, out - 0.1, out, y, y + high, tint, false );
				if ( ! TOUCH ) block( u0, u1, out - 0.13, out + 0.03, y + high, y + high + 0.06, WHITE, false );

			} else if ( kind < 0.75 ) {

				strip( iron, spot( u0, out - 0.04, y ), spot( u1, out - 0.04, y ), high, u1 - u0, BARS, IRON );

			} else {

				plain.slab( spot( u0, out - 0.05, y + 0.06 ), spot( u1, out - 0.05, y + 0.06 ), spot( u1, out - 0.05, y + high ), spot( u0, out - 0.05, y + high ), GLASS );
				block( u0, u1, out - 0.08, out - 0.02, y + high, y + high + 0.05, AC, false );

			}
			for ( const [ u, way ] of [ [ u0, 1 ], [ u1, - 1 ] ] ) plain.slab( ...( way > 0 ? [ spot( u, 0, y ), spot( u, out - 0.05, y ), spot( u, out - 0.05, y + high ), spot( u, 0, y + high ) ] : [ spot( u, out - 0.05, y ), spot( u, 0, y ), spot( u, 0, y + high ), spot( u, out - 0.05, y + high ) ] ), kind < 0.45 ? tint : kind < 0.75 ? WHITE : GLASS );
			if ( TOUCH ) continue;
			// What people keep on them: plants, a blind let down against the sun.
			for ( let j = 0, many = whole ? n : 1; j < many; j ++ ) {

				const roll = i => chance( index * 13 + f * 41 + ( k + j ) * 7, i ), p = u0 + ( u1 - u0 ) * j / many, w = ( u1 - u0 ) / many;
				if ( roll( 24 ) < 0.4 ) bush( p + w * ( 0.2 + roll( 25 ) * 0.5 ), out - 0.22, y + high - 0.1, 0.32 + roll( 26 ) * 0.5, roll( 27 ) );
				if ( hung && roll( 28 ) < 0.5 ) cloth( p + 0.1, p + w - 0.1, [ out * 0.55, y + storey - 0.22 ], [ out + 0.2, y + storey - 0.85 ], awn );

			}

		}

	}

	// A clump of leaves that hangs over a rail, now and then in flower.
	function bush( u, o, y, r, roll ) {

		const hue = roll < 0.3 ? BLOOMS[ Math.floor( roll * 10 ) ] : LEAVES[ Math.floor( roll * 2.99 ) ], q = r * 0.55;
		for ( const [ p, s ] of [ [ u - r, u ], [ u, u + r ] ] ) { plain.slab( spot( p, o + 0.05, y - q ), spot( s, o + 0.3, y - q ), spot( s, o + 0.2, y + q ), spot( p, o + 0.02, y + q * 0.7 ), hue ); }
		plain.slab( spot( u - r, o + 0.05, y + q * 0.7 ), spot( u + r, o + 0.2, y + q ), spot( u + r * 0.7, o - 0.2, y + q ), spot( u - r * 0.7, o - 0.2, y + q ), hue );

	}

	// The old houses: ledges, iron balconies one to a window or right across, a parapet with a rail of stone or a row of urns.
	function house() {

		const deck = shade.copy( tint ).lerp( STONE, 0.75 ).clone(), far = Math.min( out, 0.7 ), across = chance( index, 30 ) < 0.3 && L > 6;
		if ( up > 0 ) block( 0, L, 0, 0.14, highest - 0.16, highest + 0.02, deck );
		if ( far > 0.3 ) for ( let f = 0; f < Math.min( up, TOUCH ? 1 : 3 ); f ++ ) {

			const y = highest + f * storey, wide = across && f === 0;
			for ( let k = 0; k < ( wide ? 1 : n ); k ++ ) {

				const u0 = wide ? 0.2 : ( k + 0.5 ) * W - Math.min( 1.05, W * 0.4 ), u1 = wide ? L - 0.2 : ( k + 0.5 ) * W + Math.min( 1.05, W * 0.4 );
				block( u0, u1, 0, far, y - 0.1, y + 0.03, deck );
				strip( iron, spot( u0 + 0.04, far - 0.04, y + 0.03 ), spot( u1 - 0.04, far - 0.04, y + 0.03 ), 0.98, u1 - u0, BARS, IRON );
				for ( const u of [ u0 + 0.04, u1 - 0.04 ] ) strip( iron, spot( u, 0, y + 0.03 ), spot( u, far - 0.04, y + 0.03 ), 0.98, far, BARS, IRON );
				if ( TOUCH ) continue;
				for ( const u of wide ? Array.from( { length: n + 1 }, ( _, i ) => 0.3 + ( L - 0.6 ) * i / n ) : [ u0 + 0.2, u1 - 0.2 ] ) block( u - 0.06, u + 0.06, 0, far * 0.7, y - 0.42, y - 0.1, deck );
				if ( chance( index * 13 + f * 41 + k * 7, 31 ) < 0.32 ) bush( u0 + ( u1 - u0 ) * 0.3, far - 0.18, y + 0.6, 0.5, chance( index + k + f, 32 ) );

			}

		}
		if ( roof ) return;
		// The ledge, and what stands on it.
		block( 0, L, - 0.05, 0.28, eave - 0.12, eave + 0.04, deck );
		block( 0, L, - 0.05, 0.42, eave + 0.04, eave + 0.18, deck );
		const kind = chance( index, 33 );
		if ( kind < 0.45 && ! TOUCH ) {

			for ( let u = 0.25, step = Math.max( 0.42, L / 40 ); u < L - 0.2; u += step ) block( u - 0.07, u + 0.07, 0.02, 0.16, eave + 0.18, eave + 0.82, deck, false );
			block( 0, L, 0, 0.2, eave + 0.82, eave + 0.96, deck );
			for ( let k = 0; k <= n; k ++ ) { const u = Math.min( L - 0.2, Math.max( 0.2, k * W ) ); block( u - 0.2, u + 0.2, - 0.02, 0.24, eave + 0.18, eave + 1.05, deck, false ); }

		} else if ( kind < 0.75 ) {

			// A false front that rises in the middle.
			block( 0, L, - 0.1, 0.12, eave + 0.18, eave + 0.7, tint );
			const m = L / 2, w = Math.min( 2.2, L * 0.28 );
			block( m - w, m + w, - 0.1, 0.16, eave + 0.7, eave + 1.35, tint );
			block( m - w - 0.12, m + w + 0.12, - 0.12, 0.28, eave + 1.35, eave + 1.47, deck );
			for ( const [ p, q ] of [ [ 0, m - w ], [ m + w, L ] ] ) block( p, q, - 0.12, 0.24, eave + 0.7, eave + 0.8, deck );

		} else block( 0, L, - 0.1, 0.1, eave + 0.18, eave + 0.62, tint );

	}

	// La Boca: a gallery of planks across the upper floor, washing on it, its rail another colour again.
	function galleries() {

		block( 0, L, 0, 0.14, eave - 0.05, eave + 0.16, pots ? SHIP[ Math.floor( chance( index, 40 ) * SHIP.length ) ] : WHITE );
		if ( out < 0.4 || up < 1 || ! pots && chance( index, 46 ) < 0.65 ) return;
		for ( let f = 0; f < Math.min( up, 2 ); f ++ ) {

			const y = highest + f * storey, whole = chance( index + f, 41 ) < 0.5, first = whole ? 0 : Math.floor( chance( index + f, 42 ) * n ), u0 = first * W + 0.1, u1 = ( whole ? L : ( first + 1 ) * W ) - 0.1, rail = ! pots ? WHITE : SHIP[ Math.floor( chance( index + f, 43 ) * SHIP.length ) ];
			block( u0, u1, 0, out, y - 0.12, y + 0.02, DARK );
			strip( iron, spot( u0, out - 0.04, y ), spot( u1, out - 0.04, y ), 1, u1 - u0, BARS, rail );
			for ( const u of [ u0, u1 ] ) strip( iron, spot( u, 0, y ), spot( u, out - 0.04, y ), 1, out, BARS, rail );
			if ( TOUCH ) continue;
			for ( const u of [ u0 + 0.05, u1 - 0.05 ] ) block( u - 0.05, u + 0.05, out - 0.13, out - 0.03, y, y + storey - 0.35, rail, false );
			cloth( u0 - 0.1, u1 + 0.1, [ 0, y + storey - 0.12 ], [ out + 0.2, y + storey - 0.42 ], STEP );
			for ( let j = 0, u = u0 + 0.3; u < u1 - 0.6 && j < 6; j ++ ) { const w = 0.35 + chance( index + j, 44 ) * 0.45; cloth( u, Math.min( u1 - 0.1, u + w ), [ out - 0.2, y + 2 ], [ out - 0.17, y + 1.25 - chance( index + j, 45 ) * 0.35 ], CLOTHS[ Math.floor( chance( index + j, 46 ) * CLOTHS.length ) ] ); u += w + 0.15; }

		}

	}

	// The boards over the shops, their blinds, and signs that stand out from the wall.
	function stalls() {

		const room = street.room, y = highest - 0.66;
		for ( let k = 0; k < n; k ++ ) {

			if ( kinds[ k ] === 'door' || kinds[ k ] === 'wall' ) continue;
			const roll = j => chance( index * 7 + k, j ), two = k + 1 < n && ! [ 'door', 'wall' ].includes( kinds[ k + 1 ] ) && roll( 10 ) < 0.35, u0 = k * W + 0.12, u1 = ( k + ( two ? 2 : 1 ) ) * W - 0.12, w = u1 - u0;
			if ( signs && roll( 11 ) < 0.88 ) {

				const s = Math.min( w, 4.6 ), h = Math.min( 1.05, s / 4 ), m = ( u0 + u1 ) / 2, o = 0.16;
				sheet( m - s / 2, m + s / 2, y, y + h, o, board( Math.floor( roll( 15 ) * BOARDS ) ) );
				rim( m - s / 2, m + s / 2, y, y + h, 0.02, o );

			}
			// (Room under it to walk: nothing hangs out further than the sidewalk goes.)
			if ( room > 1 && roll( 16 ) < 0.55 ) {

				const far = Math.min( 1.9, room - 0.35 ) * ( 0.75 + roll( 17 ) * 0.25 ), hang = y - 0.08 - far * 0.32, hue = CLOTHS[ Math.floor( roll( 18 ) * CLOTHS.length ) ];
				if ( hang < feet[ k ] + 1.95 ) continue;
				const parts = TOUCH ? 1 : Math.max( 2, Math.round( w / 0.5 ) ), plain_ = roll( 19 ) < 0.5;
				for ( let j = 0; j < parts; j ++ ) {

					const p = u0 + w * j / parts, q = u0 + w * ( j + 1 ) / parts, c = plain_ || j % 2 ? hue : WHITE;
					cloth( p, q, [ 0.05, y - 0.04 ], [ far, hang ], c );
					cloth( p, q, [ far, hang ], [ far + 0.02, hang - 0.2 ], c );

				}

			}
			if ( two ) k ++;

		}
		if ( signs && up > 0 ) for ( let j = 0; j < Math.min( 2, L / 7 ); j ++ ) if ( chance( index + j * 5, 20 ) < 0.42 ) upright( 0.35 + ( L - 0.7 ) * chance( index + j * 5, 21 ), highest + 0.4, 0.6 + chance( index + j, 23 ) * 0.25, chance( index + j, 24 ) );

	}

	function rim( u0, u1, y0, y1, o0, o1 ) {

		for ( const u of [ u0, u1 ] ) { const [ p, q ] = u === u0 ? [ o0, o1 ] : [ o1, o0 ]; signs.quad( spot( u, p, y0 ), spot( u, q, y0 ), spot( u, q, y1 ), spot( u, p, y1 ), BOX, CASE ); }
		signs.quad( spot( u0, o1, y1 ), spot( u1, o1, y1 ), spot( u1, o0, y1 ), spot( u0, o0, y1 ), BOX, CASE );
		signs.quad( spot( u0, o0, y0 ), spot( u1, o0, y0 ), spot( u1, o1, y0 ), spot( u0, o1, y0 ), BOX, CASE );

	}

	function upright( u, y, w, roll ) {

		const h = Math.min( w * 4, eave - y - 0.2 ), o0 = ( flats && out > 0.5 ? out : old ? 0.7 : 0.1 ) + 0.1, o1 = o0 + h / 4, [ s0, t0, s1, t1 ] = blade( Math.floor( roll * BLADES ) );
		if ( h < 1.4 || street.room < o1 - 0.8 ) return;
		signs.quad( spot( u - 0.06, o0, y ), spot( u - 0.06, o1, y ), spot( u - 0.06, o1, y + h ), spot( u - 0.06, o0, y + h ), [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );
		signs.quad( spot( u + 0.06, o1, y ), spot( u + 0.06, o0, y ), spot( u + 0.06, o0, y + h ), spot( u + 0.06, o1, y + h ), [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );
		signs.quad( spot( u - 0.06, o1, y ), spot( u + 0.06, o1, y ), spot( u + 0.06, o1, y + h ), spot( u - 0.06, o1, y + h ), BOX, CASE );

	}

	// A painted wall, over a ground floor with no windows to speak of.
	function painted() {

		const s = Math.min( L - 0.8, ( highest - ground ) * 1.7, 7 ), u = L * ( 0.35 + chance( index, 91 ) * 0.3 ), y = ground + 0.25, h = Math.min( s, highest - ground - 0.5 ), [ s0, t0, s1, t1 ] = mural( Math.floor( chance( index, 92 ) * MURALS ) );
		if ( h < 1.6 ) return;
		const m = Math.max( s / 2 + 0.3, Math.min( L - s / 2 - 0.3, u ) );
		sheet( m - s / 2, m + s / 2, y, y + h, 0.2, [ s0, t0, s1, t0 + ( t1 - t0 ) * Math.min( 1, h / s ) ] );
		rim( m - s / 2, m + s / 2, y, y + h, 0, 0.2 );

	}

}
