import { Color } from 'three';
import { BARS, strip } from './ironwork.js';
import { PLAIN } from './walls.js';

// A Paris apartment house's front built out from the wall, as fronts.js does San Francisco's: a painted wooden
// shopfront or a carriage door to each part of the ground floor, a moulding over that, and the two long iron balconies,
// on the second floor and under the roof, that go right along the street and round its corners. The windows' own
// small rails stay in the picture (make-walls.py's `haussmann`; `paris_trim` has the rest). Its mansard's dormers
// are here too: ringedRoof (build.js) asks for them over the walls on a street.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// paris_trim's tiles, and the few of haussmann's that are asked for by name.
const SHOP = 0, FRENCH = 1, DORMER = 2, CARRIAGE = 3, CAFE = 4;
const WINDOW = 1, WAY_IN = 3;
const WHITE = new Color( 1, 1, 1 ), LEAD = new Color( '#7d868c' ), FOUNDATION = new Color( '#a39c92' ), IRON = new Color( '#17191b' );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;
export const PART = 4.7;

// ctx: as fronts.js's raiseFront, and { facade( floors ) (what its plain wall would wear), turns: [ how far the street's line turns
// at a and at b (radians, more than 0 round a corner that sticks out), or null where the next wall isn't on a street ] }
export function raiseHaussmann( ctx, a, b, street ) {

	const { walls, plain, iron, kit, tint, at, foot, floors, storey, eave, seed, index, facade, turns = [ null, null ] } = ctx;
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const own = kit.base( 'haussmann' ), dressing = kit.base( 'paris_trim' ), trim = new Color().copy( tint ).lerp( WHITE, 0.25 ), shade = new Color();
	const tile = ( n, column, base = dressing, whose = seed ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
	const face = ( u0, u1, y0, y1, cells, wears, colour = tint ) => walls.slab( spot( u0, 0, y0 ), spot( u1, 0, y0 ), spot( u1, 0, y1 ), spot( u0, 0, y1 ), colour, cells, wears );
	const box = ( v0, v1, k ) => [ [ k, v0 ], [ k + 1, v0 ], [ k + 1, v1 ], [ k, v1 ] ];
	// (How much longer or shorter something `out` from the wall is at each end, to meet the next wall's.)
	const joined = turns.map( turn => turn !== null && Math.abs( turn ) < 1.9 ), grow = ( end, out ) => joined[ end ] ? out * Math.tan( turns[ end ] / 2 ) : 0;

	const n = Math.max( 1, Math.round( L / PART ) ), W = L / n, tight = W < 3;
	const door = n === 1 ? - 1 : Math.min( n - 1, Math.floor( n * ( 0.25 + 0.5 * chance( index, 1 ) ) ) );
	const grand = n > 3 && chance( index, 2 ) < 0.7, shops = street.shop || chance( index, 3 ) < 0.72;
	// (Up a hill the ground floor steps up with the street, a part at a time.)
	const tops = [];
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, mid = ( u0 + u1 ) / 2;
		const g0 = at( a.x + ux * u0, a.y + uy * u0 ), g1 = at( a.x + ux * u1, a.y + uy * u1 );
		let g = Math.max( g0, g1, at( a.x + ux * mid, a.y + uy * mid ) ) - 0.06;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		tops.push( first );
		// Its ground floor: one shop to every two or three parts, each its own colour.
		const shop = Math.floor( ( k + seed ) / ( 2 + seed % 2 ) ), whose = seed + shop * 131;
		const what = k === door ? tile( left, grand ? CARRIAGE : WAY_IN, grand ? dressing : own ) : shops && ! tight ? tile( left, chance( index + shop, 4 ) < 0.3 ? CAFE : SHOP, dressing, whose ) : tile( left, WINDOW, own );
		face( u0, u1, g, first, box( 0, 1, k ), what );
		shade.copy( tint ).lerp( FOUNDATION, 0.7 );
		plain.slab( spot( u0, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, g ), spot( u0, 0, g ), shade );
		if ( left < 2 ) continue;
		// Over it the wall as it would be, but for the floors with a balcony: tall windows there, and nothing drawn before them.
		const bare = TOUCH || left < 4 ? [] : left > 4 ? [ 2, left - 1 ] : [ left - 1 ];
		let v = 1;
		const up = w => w === left ? eave : first + ( w - 1 ) * storey;
		for ( const w of [ ...bare, left ] ) {

			if ( w > v ) face( u0, u1, up( v ), up( w ), [ [ k, v ], [ k + 1, v ], [ k + 1, w ], [ k, w ] ], facade( left ) );
			if ( w < left ) face( u0, u1, up( w ), up( w + 1 ), box( 0, 1, k ), tile( left, FRENCH ) );
			v = w + 1;

		}

	}

	// The moulding over the ground floor, and the balconies (as many floors up as the highest part of the street has it).
	if ( TOUCH || L < 1.2 ) return { laid: [], hedges: [] };
	const highest = Math.max( ...tops ), floorsUp = Math.round( ( eave - highest ) / storey ) + 1;
	for ( let k = 0, from = 0; k < n; k ++ ) if ( tops[ k + 1 ] !== tops[ k ] ) { band( tops[ k ] - 0.24, 0.16, 0.24, from * W, ( k + 1 ) * W ); from = k + 1; }
	if ( floorsUp > 4 ) balcony( highest + storey, true );
	if ( floorsUp > 3 ) balcony( eave - storey, false );
	return { laid: [], hedges: [] };

	// A ledge along the wall.
	function band( y, out, high, s, t ) {

		const e0 = s > 0 ? 0 : grow( 0, out ), e1 = t < L - 0.01 ? 0 : grow( 1, out );
		plain.slab( spot( s, 0.01, y - 0.1 ), spot( t, 0.01, y - 0.1 ), spot( t + e1, out, y ), spot( s - e0, out, y ), trim );
		plain.slab( spot( s - e0, out, y ), spot( t + e1, out, y ), spot( t + e1, out, y + high ), spot( s - e0, out, y + high ), trim );
		plain.slab( spot( s - e0, out, y + high ), spot( t + e1, out, y + high ), spot( t, 0, y + high + 0.04 ), spot( s, 0, y + high + 0.04 ), trim );

	}

	function balcony( y, noble ) {

		const out = Math.min( noble ? 0.8 : 0.62, street.room + 1.4 ), thick = noble ? 0.2 : 0.16, e0 = grow( 0, out ), e1 = grow( 1, out ), s = joined[ 0 ] ? 0 : 0.12, t = joined[ 1 ] ? L : L - 0.12;
		plain.slab( spot( s, 0, y - thick ), spot( t, 0, y - thick ), spot( t + e1, out, y - thick ), spot( s - e0, out, y - thick ), trim );
		plain.slab( spot( s - e0, out, y - thick ), spot( t + e1, out, y - thick ), spot( t + e1, out, y ), spot( s - e0, out, y ), trim );
		plain.slab( spot( s - e0, out, y ), spot( t + e1, out, y ), spot( t, 0, y ), spot( s, 0, y ), trim );
		const o = out - 0.06, d0 = grow( 0, o ), d1 = grow( 1, o ), high = 0.98;
		// (The pattern's a fixed length: stretched a little to end where the railing does.)
		const long = t + d1 - s + d0, posts = Math.max( 1, Math.round( long / 0.5 ) ) * 0.5;
		strip( iron, spot( s - d0, o, y ), spot( t + d1, o, y ), high, posts, chance( index, 5 ) < 0.75 ? undefined : BARS, IRON );
		if ( ! joined[ 0 ] ) { strip( iron, spot( s, 0, y ), spot( s, o, y ), high, 0.5, undefined, IRON ); plain.slab( spot( s, 0, y - thick ), spot( s, out, y - thick ), spot( s, out, y ), spot( s, 0, y ), trim ); }
		if ( ! joined[ 1 ] ) { strip( iron, spot( t, 0, y ), spot( t, o, y ), high, 0.5, undefined, IRON ); plain.slab( spot( t, out, y - thick ), spot( t, 0, y - thick ), spot( t, 0, y ), spot( t, out, y ), trim ); }
		// The stone brackets that carry the lower one, either side of every window.
		if ( ! noble ) return;
		const half = 0.09, deep = out * 0.78, tall = 0.52;
		for ( let k = 0; k < n; k ++ ) for ( const f of tight ? [ 0.5 ] : [ 0.07, 0.43, 0.57, 0.93 ] ) {

			const u = ( k + f ) * W, y1 = y - thick, y0 = y1 - tall;
			plain.slab( spot( u - half, 0.03, y0 ), spot( u + half, 0.03, y0 ), spot( u + half, deep, y1 - 0.16 ), spot( u - half, deep, y1 - 0.16 ), trim );
			plain.slab( spot( u - half, deep, y1 - 0.16 ), spot( u + half, deep, y1 - 0.16 ), spot( u + half, deep, y1 ), spot( u - half, deep, y1 ), trim );
			for ( const [ v, w ] of [ [ - half, 1 ], [ half, - 1 ] ] ) w > 0 ? plain.tri( spot( u + v, 0, y0 ), spot( u + v, deep, y1 - 0.08 ), spot( u + v, 0, y1 ), FLAT, PLAIN, trim ) : plain.tri( spot( u + v, deep, y1 - 0.08 ), spot( u + v, 0, y0 ), spot( u + v, 0, y1 ), FLAT, PLAIN, trim );

		}

	}

}
const FLAT = [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ] ];

// The dormers along one wall of a mansard: over each window below, a stone-faced window with a lead roof standing out of the slope.
// foot: the slope's; by, high: how far in and up it goes.
// kind: another city's ( { trim, column: its picture, part, stone, lead: their colours } ).
export function dormers( { walls, plain, kit, seed, index, face: stone }, a, b, foot, by, high, { trim = 'paris_trim', column = DORMER, part = PART, stone: own = null, lead = LEAD } = {} ) {

	const L = a.distanceTo( b ), n = Math.max( 1, Math.round( L / part ) ), W = L / n;
	if ( W < 2.4 || high < 2.2 ) return;
	const ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux, spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const wears = [ kit.base( trim ) + 256 * 6, seed % 997, column ], colour = own ? new Color( own ) : new Color().copy( stone ).lerp( WHITE, 0.4 );
	const half = 0.62, y0 = foot + 0.12, y1 = foot + Math.min( 2.35, high - 0.35 ), front = - 0.1, slope = y => - by * ( y - foot ) / high;
	const grey = new Color( lead ), round = chance( index, 8 ) < 0.4;
	for ( let k = 0; k < n; k ++ ) for ( const f of W < 3.4 ? [ 0.5 ] : [ 0.25, 0.75 ] ) {

		const u = ( k + f ) * W, l = u - half, r = u + half, rise = round ? 0.34 : 0.12;
		walls.slab( spot( l, front, y0 ), spot( r, front, y0 ), spot( r, front, y1 ), spot( l, front, y1 ), colour, [ [ k, 0 ], [ k + 1, 0 ], [ k + 1, 0.88 ], [ k, 0.88 ] ], wears );
		// Its cheeks, back to the slope.
		plain.tri( spot( l, slope( y0 ), y0 ), spot( l, front, y1 ), spot( l, slope( y1 ), y1 ), FLAT, PLAIN, grey );
		plain.tri( spot( r, front, y1 ), spot( r, slope( y0 ), y0 ), spot( r, slope( y1 ), y1 ), FLAT, PLAIN, grey );
		// Its roof: up to a ridge from either side, out a little over the front.
		const o = front + 0.16, back = slope( y1 + rise ) - 0.05;
		plain.slab( spot( l - 0.12, o, y1 ), spot( u, o, y1 + rise ), spot( u, back, y1 + rise ), spot( l - 0.12, back, y1 ), grey );
		plain.slab( spot( u, o, y1 + rise ), spot( r + 0.12, o, y1 ), spot( r + 0.12, back, y1 ), spot( u, back, y1 + rise ), grey );
		plain.tri( spot( l - 0.12, o - 0.02, y1 - 0.02 ), spot( r + 0.12, o - 0.02, y1 - 0.02 ), spot( u, o - 0.02, y1 + rise ), FLAT, PLAIN, colour );

	}

}
