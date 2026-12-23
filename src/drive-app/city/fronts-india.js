import { Color } from 'three';
import { BARS, strip } from './ironwork.js';
import { BLADES, blade, BOARDS, board, BOX, HOARDINGS, hoarding } from './india-signs.js';

// An Indian building's front built out from the wall, as fronts.js does San Francisco's. Four kinds: a house of flats, painted
// concrete, its balconies caged in iron bars with washing on them; an old house of Delhi's, with a stone balcony on brackets under
// its own little roof; Bombay's stone arcades over the sidewalk; and Connaught Place's white colonnade. Along the street under
// any of them shops a bay wide, open to the sidewalk or behind their shutters, with their boards one against another over them
// and cloths strung out for shade. The walls' pictures are make-walls.py's (`india_flats`, `haveli`, `bombay_stone`,
// `cp_white`, `india_trim`), the signs' scripts/india/signs.mjs's.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// india_trim's tiles.
const GOODS = 0, SHUTTER = 1, SILKS = 2, GATE = 3, CAGE = 4;
const LIT = new Color( 1, 1, 1 ), CASE = new Color( '#cfcac0' ), WHITE = new Color( '#f3f0e8' ), SLAB = new Color( '#cfc7b8' ), STONE = new Color( '#c98a6a' ), PALE = new Color( '#e3d6ba' ), AC = new Color( '#e4e3de' ), DARK = new Color( '#4a4744' );
const BARS_IN = [ '#e9e6dc', '#7a4a32', '#3f6b57', '#33527a', '#8a8f92', '#5a5652' ].map( c => new Color( c ) );
const CLOTHS = [ '#c0392b', '#2f6fb0', '#e0a92e', '#f0ebe0', '#3a8a5a', '#1f7a9a', '#d8759a', '#8a3f8a' ].map( c => new Color( c ) );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;
export const INDIA = new Set( [ 'india_flats', 'haveli', 'bombay_stone', 'cp_white' ] );
// Floors up that have what's built out; over them it's in the picture.
const BUILT = TOUCH ? 2 : 4;

// ctx: as fronts.js's raiseFront, and { signs (india-signs.js's), facade( floors ) (what its plain wall would wear) }
export function raiseIndia( ctx, a, b, street ) {

	const { walls, plain, iron, signs, kit, name, tint, at, foot, floors, storey, eave, seed, index, facade } = ctx;
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const own = kit.base( name ), dressing = kit.base( 'india_trim' ), shade = new Color();
	const tile = ( n, column, whose = seed, base = dressing ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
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
	// A sheet seen from both sides: [ out, height ] at its wall side and its street side.
	const cloth = ( u0, u1, [ o0, y0 ], [ o1, y1 ], colour ) => {

		plain.slab( spot( u0, o1, y1 ), spot( u1, o1, y1 ), spot( u1, o0, y0 ), spot( u0, o0, y0 ), colour );
		plain.slab( spot( u1, o1, y1 ), spot( u0, o1, y1 ), spot( u0, o0, y0 ), spot( u1, o0, y0 ), colour );

	};
	const sheet = ( u0, u1, y0, y1, out, [ s0, t0, s1, t1 ] ) => signs.quad( spot( u0, out, y0 ), spot( u1, out, y0 ), spot( u1, out, y1 ), spot( u0, out, y1 ), [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );

	const flats = name === 'india_flats', old = name === 'haveli', arcade = name === 'bombay_stone', white = name === 'cp_white';
	const n = Math.max( 1, Math.round( L / ( flats ? 3.5 : old ? 3.4 : 4 ) ) ), W = L / n;
	const shops = W > 1.9 && ( street.shop || street.busy || chance( index, 2 ) < ( flats ? 0.2 : 0.35 ) );
	const door = n > 1 || ! shops ? Math.floor( chance( index, 1 ) * n ) : - 1;
	const out = Math.max( 0, Math.min( flats ? 1.05 : 0.95, street.room + 0.75 ) );
	const tops = [], feet = [], kinds = [];
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, mid = ( u0 + u1 ) / 2;
		const g0 = at( a.x + ux * u0, a.y + uy * u0 ), g1 = at( a.x + ux * u1, a.y + uy * u1 );
		let g = Math.max( g0, g1, at( a.x + ux * mid, a.y + uy * mid ) ) - 0.05;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		tops.push( first ), feet.push( g );
		const roll = chance( index * 3 + k, 3 ), whose = seed + k * 131;
		const kind = k === door ? 'door' : ! shops ? 'wall' : arcade || white ? 'own' : roll < 0.4 ? 'goods' : roll < 0.62 ? 'silks' : roll < 0.8 ? 'shut' : 'own';
		kinds.push( kind );
		const wears = kind === 'door' && ! arcade && ! white ? old ? tile( left, 3, whose, own ) : tile( left, GATE, whose ) : kind === 'goods' ? tile( left, GOODS, whose ) : kind === 'silks' ? tile( left, SILKS, whose ) : kind === 'shut' ? tile( left, SHUTTER, whose ) : kind === 'own' ? tile( left, 0, whose, own ) : facade( left );
		face( u0, u1, g, first, box( 0, 1, k ), wears );
		shade.copy( tint ).lerp( SLAB, 0.6 );
		plain.slab( spot( u0, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, g ), spot( u0, 0, g ), shade );
		if ( eave > first + 0.02 ) face( u0, u1, first, eave, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, left ], [ k, left ] ], facade( left ) );

	}

	const highest = Math.max( ...tops ), up = Math.max( 0, Math.round( ( eave - highest ) / storey ) ), ground = Math.min( ...feet );
	const deep = white ? Math.min( 3, street.room - 0.5 ) : 0;
	if ( white && deep > 1.5 && L > 5 ) colonnade();
	else if ( shops ) stalls();
	if ( flats ) homes();
	else if ( old ) jharokhas();
	else if ( arcade && ! TOUCH && out > 0.5 && L > 6 ) for ( let f = 0; f < Math.min( up, 3 ); f ++ ) if ( chance( index + f, 5 ) < 0.6 ) gallery( highest + f * storey, 0.3, L - 0.3, PALE );
	return { laid: [], hedges: [] };

	// The boards over the shops, one to a bay or across two, each as high as the last or a bit off; cloths and slabs out over the sidewalk.
	function stalls() {

		const room = street.room, y = highest - 0.62;
		for ( let k = 0; k < n; k ++ ) {

			if ( kinds[ k ] === 'door' || kinds[ k ] === 'wall' ) continue;
			const roll = j => chance( index * 7 + k, j ), two = k + 1 < n && kinds[ k + 1 ] !== 'door' && roll( 10 ) < 0.3, u0 = k * W + 0.06, u1 = ( k + ( two ? 2 : 1 ) ) * W - 0.06, w = u1 - u0;
			if ( signs && ( ! arcade || roll( 11 ) < 0.7 ) ) {

				const h = Math.min( 1.5, w / 4 * ( 1 + roll( 12 ) * 0.25 ) ), lift = ( roll( 13 ) - 0.4 ) * 0.25, o = 0.14 + roll( 14 ) * 0.2;
				named( u0, u1, y + lift, h, o, roll( 15 ) );

			}
			// (Room under it to walk: nothing hangs out further than the sidewalk goes.)
			if ( ! arcade && room > 1 && roll( 16 ) < 0.6 ) {

				const far = Math.min( 2.3, room - 0.35 ) * ( 0.75 + roll( 17 ) * 0.25 ), hang = y - 0.05 - far * 0.22, hue = CLOTHS[ Math.floor( roll( 18 ) * CLOTHS.length ) ];
				if ( hang > feet[ k ] + 2 ) {

					cloth( u0, u1, [ 0.05, y - 0.04 ], [ far, hang ], hue );
					cloth( u0, u1, [ far, hang ], [ far + 0.02, hang - 0.2 ], hue );
					if ( ! TOUCH && roll( 19 ) < 0.5 ) for ( const u of [ u0 + 0.05, u1 - 0.05 ] ) block( u - 0.025, u + 0.025, far - 0.05, far, feet[ k ] - 0.2, hang, DARK, false );

				}

			}
			if ( two ) k ++;

		}
		if ( ! signs || L < 4 || up < 1 ) return;
		// Upright signs that stand out from the wall, and now and then a hoarding over a floor or two.
		for ( let j = 0; j < Math.min( 3, L / 5 ); j ++ ) if ( chance( index + j * 5, 20 ) < 0.55 ) upright( 0.25 + ( L - 0.5 ) * chance( index + j * 5, 21 ), highest + 0.35 + chance( index + j, 22 ) * 0.8, 0.55 + chance( index + j, 23 ) * 0.3, chance( index + j, 24 ) );
		if ( up > 1 && L > 7 && chance( index, 25 ) < 0.14 ) {

			const s = Math.min( storey * 1.9, L * 0.55 ), u = L * ( 0.3 + chance( index, 26 ) * 0.4 ), y0 = highest + storey * 0.35 + 0.5, [ s0, t0, s1, t1 ] = hoarding( Math.floor( chance( index, 27 ) * HOARDINGS ) );
			sheet( u - s / 2, u + s / 2, y0, y0 + s, out + 0.12, [ s0, t0, s1, t1 ] );
			rim( u - s / 2, u + s / 2, y0, y0 + s, 0, out + 0.12 );

		}

	}

	function named( u0, u1, y, h, o, roll ) {

		// (As much of it as fits: a board too narrow for its words is a lower one.)
		const w = u1 - u0, high = Math.min( h, w / 3.2 );
		sheet( u0, u1, y, y + high, o, board( Math.floor( roll * BOARDS ) ) );
		rim( u0, u1, y, y + high, o - 0.12, o );

	}

	function rim( u0, u1, y0, y1, o0, o1 ) {

		for ( const u of [ u0, u1 ] ) { const [ p, q ] = u === u0 ? [ o0, o1 ] : [ o1, o0 ]; signs.quad( spot( u, p, y0 ), spot( u, q, y0 ), spot( u, q, y1 ), spot( u, p, y1 ), BOX, CASE ); }
		signs.quad( spot( u0, o1, y1 ), spot( u1, o1, y1 ), spot( u1, o0, y1 ), spot( u0, o0, y1 ), BOX, CASE );
		signs.quad( spot( u0, o0, y0 ), spot( u1, o0, y0 ), spot( u1, o1, y0 ), spot( u0, o1, y0 ), BOX, CASE );

	}

	function upright( u, y, w, roll ) {

		const h = Math.min( w * 4, eave - y - 0.2 ), o0 = out > 0.6 && up > 1 ? 0.15 : 0.1, o1 = o0 + h / 4, [ s0, t0, s1, t1 ] = blade( Math.floor( roll * BLADES ) );
		if ( h < 1.2 || street.room < o1 - 0.6 ) return;
		signs.quad( spot( u - 0.06, o0, y ), spot( u - 0.06, o1, y ), spot( u - 0.06, o1, y + h ), spot( u - 0.06, o0, y + h ), [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );
		signs.quad( spot( u + 0.06, o1, y ), spot( u + 0.06, o0, y ), spot( u + 0.06, o0, y + h ), spot( u + 0.06, o1, y + h ), [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );
		signs.quad( spot( u - 0.06, o1, y ), spot( u + 0.06, o1, y ), spot( u + 0.06, o1, y + h ), spot( u - 0.06, o1, y + h ), BOX, CASE );

	}

	// Flats: every balcony its own household's: caged to the top, half open, or a rail; a slab over each window; air conditioners.
	function homes() {

		if ( out < 0.35 || W < 2.2 ) return;
		const bars = BARS_IN[ Math.floor( chance( index, 30 ) * BARS_IN.length ) ], deck = shade.copy( tint ).lerp( SLAB, 0.45 ).clone(), every = 2 + Math.floor( chance( index, 31 ) * 2 ), shift = Math.floor( chance( index, 32 ) * every );
		for ( let f = 0; f < Math.min( up, BUILT ); f ++ ) for ( let k = 0; k < n; k ++ ) {

			const roll = j => chance( index * 11 + f * 37 + k * 5, j ), y = highest + f * storey, u0 = k * W + 0.14, u1 = ( k + 1 ) * W - 0.14, high = 0.98;
			if ( ( k + shift ) % every === 0 && n > 1 || n === 1 ) {

				block( u0, u1, 0, out, y - 0.14, y + 0.02, deck );
				const kind = roll( 33 );
				if ( kind < 0.45 ) {

					// Caged: bars from the parapet to the floor over it, washing behind them.
					block( u0, u1, out - 0.09, out, y, y + 0.72, tint, false );
					strip( iron, spot( u0, out - 0.03, y + 0.72 ), spot( u1, out - 0.03, y + 0.72 ), storey - 0.95, u1 - u0, BARS, bars );
					for ( const u of [ u0, u1 ] ) strip( iron, spot( u, 0, y + 0.72 ), spot( u, out - 0.03, y + 0.72 ), storey - 0.95, out, BARS, bars );
					block( u0 - 0.06, u1 + 0.06, 0, out + 0.12, y + storey - 0.24, y + storey - 0.15, deck );

				} else if ( kind < 0.75 ) {

					strip( iron, spot( u0, out - 0.04, y ), spot( u1, out - 0.04, y ), high, u1 - u0, BARS, bars );
					for ( const u of [ u0, u1 ] ) strip( iron, spot( u, 0, y ), spot( u, out - 0.04, y ), high, out, BARS, bars );

				} else {

					block( u0, u1, out - 0.1, out, y, y + high, tint, false );
					for ( const [ u, way ] of [ [ u0, 1 ], [ u1, - 1 ] ] ) plain.slab( ...( way > 0 ? [ spot( u, 0, y ), spot( u, out, y ), spot( u, out, y + high ), spot( u, 0, y + high ) ] : [ spot( u, out, y ), spot( u, 0, y ), spot( u, 0, y + high ), spot( u, out, y + high ) ] ), tint );

				}
				if ( ! TOUCH && roll( 34 ) < 0.6 ) for ( let j = 0, u = u0 + 0.2; u < u1 - 0.5 && j < 5; j ++ ) {

					const w = 0.35 + roll( 35 + j ) * 0.4, drop = 0.6 + roll( 41 + j ) * 0.7, hue = CLOTHS[ Math.floor( roll( 47 + j ) * CLOTHS.length ) ], o = kind < 0.45 ? out - 0.2 : out + 0.06;
					cloth( u, Math.min( u1 - 0.05, u + w ), [ o, y + ( kind < 0.45 ? 2.1 : high + 0.02 ) ], [ o + 0.03, y + ( kind < 0.45 ? 2.1 : high + 0.02 ) - drop ], hue );
					u += w + 0.12;

				}

			} else if ( ! TOUCH ) {

				block( u0, u1 - 0.3, 0, 0.5, y + storey * 0.76, y + storey * 0.76 + 0.07, deck );
				if ( roll( 36 ) < 0.35 ) block( u1 - 1, u1 - 0.22, 0, 0.32, y + 0.35, y + 0.87, AC );

			}

		}

	}

	// An old house's balcony: stone, on brackets, a post every bay, its own sloping roof.
	function jharokhas() {

		if ( out < 0.4 || up < 1 ) return;
		const whole = chance( index, 60 ) < 0.45 || n < 3, first = whole ? 0 : Math.floor( n / 2 ) - ( n % 2 ? 0 : 1 ), last = whole ? n : first + ( n % 2 ? 1 : 2 );
		for ( let f = 0; f < Math.min( up, whole ? 2 : 1 ); f ++ ) {

			const y = highest + f * storey, u0 = first * W + 0.12, u1 = last * W - 0.12;
			gallery( y, u0, u1, STONE );
			const head = y + storey - 0.5;
			for ( let k = first; k <= last; k ++ ) { const u = Math.min( u1 - 0.07, Math.max( u0 + 0.07, k * W ) ); block( u - 0.06, u + 0.06, out - 0.16, out - 0.04, y, head, STONE, false ); }
			cloth( u0 - 0.15, u1 + 0.15, [ 0, head + 0.42 ], [ out + 0.4, head ], STONE );

		}

	}

	// A balcony across, with its brackets under it and its rail.
	function gallery( y, u0, u1, colour ) {

		block( u0, u1, 0, out, y - 0.12, y + 0.02, colour );
		block( u0, u1, out - 0.1, out, y + 0.86, y + 0.96, colour );
		strip( iron, spot( u0, out - 0.05, y ), spot( u1, out - 0.05, y ), 0.9, u1 - u0, BARS, colour );
		for ( const u of [ u0, u1 ] ) strip( iron, spot( u, 0, y ), spot( u, out - 0.05, y ), 0.95, out, BARS, colour );
		if ( ! TOUCH ) for ( let u = u0 + 0.2, step = Math.max( 0.9, ( u1 - u0 - 0.4 ) / 9 ); u < u1; u += step ) block( u - 0.05, u + 0.05, 0, out * 0.75, y - 0.42, y - 0.12, colour );

	}

	// Connaught Place's: columns along the kerb side of the sidewalk, a flat roof back from them to the wall, the shops' names in its shade.
	function colonnade() {

		const y = highest - 0.5, round = TOUCH ? 6 : 10, r = 0.27;
		block( 0, L, 0, deep, y, y + 0.62, WHITE );
		block( 0, L, 0, deep + 0.14, y + 0.62, y + 0.76, WHITE );
		const many = Math.max( 1, Math.round( L / 3.6 ) );
		for ( let k = 0; k <= many; k ++ ) {

			const u = Math.min( L - r, Math.max( r, L * k / many ) ), o = deep - 0.4;
			for ( let i = 0; i < round; i ++ ) {

				const p = i / round * Math.PI * 2, q = ( i + 1 ) / round * Math.PI * 2, on = ( w, h ) => spot( u + Math.sin( w ) * r, o + Math.cos( w ) * r, h );
				plain.slab( on( p, ground - 0.6 ), on( q, ground - 0.6 ), on( q, y ), on( p, y ), WHITE );

			}
			block( u - r - 0.07, u + r + 0.07, o - r - 0.07, o + r + 0.07, y - 0.2, y, WHITE );

		}
		if ( signs && shops ) for ( let k = 0; k < n; k ++ ) if ( chance( index + k, 70 ) < 0.8 ) named( k * W + 0.3, ( k + 1 ) * W - 0.3, y - 0.75, 0.62, 0.16, chance( index + k, 71 ) );

	}

}
