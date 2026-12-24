import { Color } from 'three';
import { BARS, strip } from './ironwork.js';
import { BLADES, blade, BOARDS, board, BOX, HOARDINGS, hoarding } from './east-signs.js';

// The street fronts of Shanghai, Beijing, Bangkok and Cairo, built out from the wall as fronts.js does San Francisco's. Shanghai's
// lane houses with their washing on poles over the lane; Beijing's courtyard houses, one floor under deep eaves; China's flats with
// their steel cages; Bangkok's shophouses under a crowd of upright signs; Cairo's flats, its downtown's iron balconies and the old
// city's wooden bays. Along the street under any of them shops a bay wide with their boards over them. The walls' pictures are
// make-walls.py's (EAST below, and `east_trim`), the signs' scripts/east/signs.mjs's.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// east_trim's tiles, and the walls' own way in.
const GOODS = 0, SHUTTER = 1, KITCHEN = 2, GLASS = 3, WAY_IN = 3;
const LIT = new Color( 1, 1, 1 ), CASE = new Color( '#d9d5cb' ), CONCRETE = new Color( '#bdb6a8' ), STONE = new Color( '#dccfb4' ), WOOD = new Color( '#6b4427' ), WOOD_DARK = new Color( '#4a2d19' ), AC = new Color( '#e4e3de' ), STEEL = new Color( '#c4c9c9' ), IRON = new Color( '#24262a' ), DARK = new Color( '#4a4744' ),
	TILE = new Color( '#63686a' ), TILE_EDGE = new Color( '#7d8283' ), RED = new Color( '#b8241c' ), GOLD = new Color( '#e0b04a' ), POLE = new Color( '#b89a62' ), LEAF = new Color( '#4f7d3a' );
const colours = list => list.map( c => new Color( c ) );
const CLOTHS = colours( [ '#e9e4d8', '#7f2f36', '#3f5f8a', '#d9c9a0', '#4a4a4e', '#c9463f', '#8fb0c4', '#d8759a', '#5a7a5a' ] );
// How each kind's front goes. bay: metres to one. shops: how many of ten have them where the map says nothing. awnings: how many shops of ten have
// one, and their colours. blades: upright signs, to so many metres of front. floors: how many up have what's built out.
const KINDS = {
	china_flats: { bay: 3.6, shops: 0.16, awnings: 0.25, blades: 9, cloth: colours( [ '#1f5a8a', '#b3231c', '#2f6a4a', '#d9b04a' ] ), dress: flats, bars: STEEL },
	lilong: { bay: 3.6, shops: 0.12, awnings: 0.3, blades: 14, cloth: colours( [ '#7a2f2a', '#2f4a44', '#e6dcc4' ] ), dress: lane },
	hutong: { bay: 3.4, shops: 0.12, awnings: 0, blades: 0, cloth: colours( [ '#b8241c' ] ), dress: courtyard },
	thai_shop: { bay: 4, shops: 0.7, awnings: 0.75, blades: 3.6, cloth: colours( [ '#d9341c', '#2f7fd0', '#2f8a4a', '#f0b323', '#f07d1a', '#e8e4da', '#0f8a8a' ] ), dress: flats, bars: STEEL },
	cairo_flats: { bay: 3.8, shops: 0.35, awnings: 0.45, blades: 7, cloth: colours( [ '#b3401c', '#2f6a4a', '#2f5f8a', '#d9b04a', '#e9dcc0' ] ), dress: balconies },
	cairo_brick: { bay: 3.8, shops: 0.3, awnings: 0.4, blades: 9, cloth: colours( [ '#b3401c', '#2f5f8a', '#8a8576', '#d9b04a' ] ), dress: balconies },
	khedivial: { bay: 4.2, shops: 0.75, awnings: 0.4, blades: 6, cloth: colours( [ '#7a2f3a', '#2f6a4a', '#e9dcc0', '#8a5a2a' ] ), dress: iron },
	cairo_old: { bay: 3.6, shops: 0.6, awnings: 0.7, blades: 12, cloth: colours( [ '#b3401c', '#e9dcc0', '#2f5f8a', '#d9b04a', '#5a7a4a' ] ), dress: bays },
};
export const EAST = new Set( Object.keys( KINDS ) );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;
const BUILT = TOUCH ? 2 : 5;

// ctx: as fronts.js's raiseFront, and { signs (east-signs.js's), facade( floors ) (what its plain wall would wear) }
export function raiseEast( ctx, a, b, street ) {

	const { walls, plain, iron: bars, signs, kit, name, tint, at, foot, floors, storey, eave, seed, index, facade } = ctx, kind = KINDS[ name ];
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const own = kit.base( name ), dressing = kit.base( 'east_trim' ), shade = new Color();
	const tile = ( n, column, whose = seed, base = dressing ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), whose % 997, column ];
	const face = ( u0, u1, y0, y1, cells, wears ) => walls.slab( spot( u0, 0, y0 ), spot( u1, 0, y0 ), spot( u1, 0, y1 ), spot( u0, 0, y1 ), tint, cells, wears );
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

	const n = Math.max( 1, Math.round( L / kind.bay ) ), W = L / n;
	const shops = W > 1.9 && L > 2.6 && ( street.shop || street.busy && chance( index, 6 ) < 0.85 || chance( index, 2 ) < kind.shops );
	const door = n > 1 || ! shops ? Math.floor( chance( index, 1 ) * n ) : - 1;
	const out = Math.max( 0, Math.min( 1, street.room + 0.75 ) ), hut = name === 'hutong';
	const tops = [], feet = [], kinds = [];
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, mid = ( u0 + u1 ) / 2;
		const g0 = at( a.x + ux * u0, a.y + uy * u0 ), g1 = at( a.x + ux * u1, a.y + uy * u1 );
		let g = Math.max( g0, g1, at( a.x + ux * mid, a.y + uy * mid ) ) - 0.05;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		tops.push( first ), feet.push( g );
		const roll = chance( index * 3 + k, 3 ), whose = seed + k * 131;
		const what = k === door ? 'door' : ! shops ? 'wall' : hut ? 'own' : name === 'cairo_old' ? roll < 0.5 ? 'own' : roll < 0.8 ? 'goods' : 'shut' : roll < 0.3 ? 'goods' : roll < 0.52 ? 'kitchen' : roll < 0.78 ? 'glass' : roll < 0.9 ? 'shut' : 'own';
		kinds.push( what );
		// (A courtyard house's shop has its red front, which its picture keeps for an upper floor.)
		const wears = what === 'door' ? tile( left, WAY_IN, whose, own ) : what === 'goods' ? tile( left, GOODS, whose ) : what === 'kitchen' ? tile( left, KITCHEN, whose ) : what === 'glass' ? tile( left, GLASS, whose ) : what === 'shut' ? tile( left, SHUTTER, whose ) : hut && what === 'own' ? tile( left, 1, whose, own ) : tile( left, 0, whose, own );
		face( u0, u1, g, first, [ [ k, 0 ], [ k + 1, 0 ], [ k + 1, 1 ], [ k, 1 ] ], wears );
		shade.copy( tint ).lerp( CONCRETE, 0.6 );
		plain.slab( spot( u0, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, g ), spot( u0, 0, g ), shade );
		if ( eave > first + 0.02 ) face( u0, u1, first, eave, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, left ], [ k, left ] ], facade( left ) );

	}

	const highest = Math.max( ...tops ), up = Math.max( 0, Math.round( ( eave - highest ) / storey ) ), rolls = ( f, k ) => j => chance( index * 11 + f * 37 + k * 5, j );
	const work = { L, W, n, up, highest, out, index, storey, eave, feet, kinds, shops, street, tint, spot, block, cloth, rolls, bars, plain, kind, name, lantern };
	kind.dress( work );
	if ( shops ) stalls();
	return { laid: [], hedges: [] };

	// The boards over the shops, one to a bay or across two, each as high as the last or a bit off; awnings out over the sidewalk.
	function stalls() {

		const room = street.room, y = highest - ( hut ? 0.95 : 0.62 );
		for ( let k = 0; k < n; k ++ ) {

			if ( kinds[ k ] === 'door' ) continue;
			const roll = j => chance( index * 7 + k, j ), two = k + 1 < n && kinds[ k + 1 ] !== 'door' && roll( 10 ) < 0.4, u0 = k * W + 0.06, u1 = ( k + ( two ? 2 : 1 ) ) * W - 0.06, w = u1 - u0;
			if ( signs ) {

				const h = Math.min( hut ? 0.7 : 1.35, w / 3.4 * ( 1 + roll( 12 ) * 0.25 ) ), lift = hut ? 0 : ( roll( 13 ) - 0.4 ) * 0.2, o = 0.14 + roll( 14 ) * 0.16, wide = Math.min( w, h * 5 ) / 2, mid = ( u0 + u1 ) / 2;
				sheet( mid - wide, mid + wide, y + lift, y + lift + h, o, board( Math.floor( roll( 15 ) * BOARDS ) ) );
				rim( mid - wide, mid + wide, y + lift, y + lift + h, 0, o );

			}
			// (Room under it to walk: nothing hangs out further than the sidewalk goes.)
			if ( room > 1 && roll( 16 ) < kind.awnings ) {

				const far = Math.min( 2.1, room - 0.35 ) * ( 0.7 + roll( 17 ) * 0.3 ), hang = y - 0.05 - far * 0.26, hue = kind.cloth[ Math.floor( roll( 18 ) * kind.cloth.length ) ];
				if ( hang > feet[ k ] + 2 ) {

					cloth( u0, u1, [ 0.05, y - 0.04 ], [ far, hang ], hue );
					cloth( u0, u1, [ far, hang ], [ far + 0.02, hang - 0.22 ], hue );

				}

			}
			if ( two ) k ++;

		}
		if ( ! signs || ! kind.blades || L < 3.2 || up < 1 ) return;
		// Upright signs that stand out from the wall (in Bangkok's Chinatown and Shanghai's shopping streets, one over the next), and now and then a hoarding.
		const many = Math.min( TOUCH ? 3 : 7, Math.max( 1, Math.round( L / kind.blades ) ) );
		for ( let j = 0; j < many; j ++ ) if ( chance( index + j * 5, 20 ) < ( street.busy ? 0.9 : 0.6 ) ) upright( 0.3 + ( L - 0.6 ) * ( j + chance( index + j * 5, 21 ) * 0.8 ) / many, highest + 0.4 + chance( index + j, 22 ) * Math.max( 0.6, ( up - 1 ) * storey * 0.45 ), 0.6 + chance( index + j, 23 ) * ( street.busy ? 0.65 : 0.35 ), chance( index + j, 24 ) );
		if ( up > 1 && L > 7 && chance( index, 25 ) < 0.12 ) {

			const s = Math.min( storey * 1.9, L * 0.5 ), u = L * ( 0.3 + chance( index, 26 ) * 0.4 ), y0 = highest + storey * 0.4 + 0.5;
			sheet( u - s / 2, u + s / 2, y0, y0 + s, out + 0.12, hoarding( Math.floor( chance( index, 27 ) * HOARDINGS ) ) );
			rim( u - s / 2, u + s / 2, y0, y0 + s, 0, out + 0.12 );

		}

	}

	function rim( u0, u1, y0, y1, o0, o1 ) {

		for ( const u of [ u0, u1 ] ) { const [ p, q ] = u === u0 ? [ o0, o1 ] : [ o1, o0 ]; signs.quad( spot( u, p, y0 ), spot( u, q, y0 ), spot( u, q, y1 ), spot( u, p, y1 ), BOX, CASE ); }
		signs.quad( spot( u0, o1, y1 ), spot( u1, o1, y1 ), spot( u1, o0, y1 ), spot( u0, o0, y1 ), BOX, CASE );
		signs.quad( spot( u0, o0, y0 ), spot( u1, o0, y0 ), spot( u1, o1, y0 ), spot( u0, o1, y0 ), BOX, CASE );

	}

	function upright( u, y, w, roll ) {

		const h = Math.min( w * 4, eave - y - 0.2 ), o0 = 0.15, o1 = o0 + h / 4, [ s0, t0, s1, t1 ] = blade( Math.floor( roll * BLADES ) );
		if ( h < 1.2 || street.room < o1 - 0.8 ) return;
		signs.quad( spot( u - 0.07, o0, y ), spot( u - 0.07, o1, y ), spot( u - 0.07, o1, y + h ), spot( u - 0.07, o0, y + h ), [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );
		signs.quad( spot( u + 0.07, o1, y ), spot( u + 0.07, o0, y ), spot( u + 0.07, o0, y + h ), spot( u + 0.07, o1, y + h ), [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], LIT );
		signs.quad( spot( u - 0.07, o1, y ), spot( u + 0.07, o1, y ), spot( u + 0.07, o1, y + h ), spot( u - 0.07, o1, y + h ), BOX, CASE );
		if ( ! TOUCH ) for ( const v of [ y + 0.15, y + h - 0.2 ] ) block( u - 0.03, u + 0.03, 0, o0, v, v + 0.05, DARK, false );

	}

	// A red paper lantern: six sides, gold at its head and foot, a tassel.
	function lantern( u, o, y, r = 0.24 ) {

		const ring = ( q, h ) => [ 0, 1, 2, 3, 4, 5 ].map( i => spot( u + Math.cos( i * Math.PI / 3 ) * q, o + Math.sin( i * Math.PI / 3 ) * q, h ) );
		const rings = [ ring( r * 0.5, y ), ring( r, y + r * 0.6 ), ring( r, y + r * 1.1 ), ring( r * 0.5, y + r * 1.7 ) ];
		for ( let j = 0; j < 3; j ++ ) for ( let i = 0; i < 6; i ++ ) { const m = ( i + 1 ) % 6; plain.slab( rings[ j ][ m ], rings[ j ][ i ], rings[ j + 1 ][ i ], rings[ j + 1 ][ m ], RED ); }
		block( u - 0.05, u + 0.05, o - 0.05, o + 0.05, y + r * 1.7, y + r * 1.7 + 0.12, GOLD, false );
		block( u - 0.03, u + 0.03, o - 0.03, o + 0.03, y - 0.28, y, GOLD, false );

	}

}

// China's flats and Bangkok's shophouses: steel cages over the windows, air conditioners under them, a slab over each floor in Bangkok.
function flats( { L, W, n, up, highest, out, index, storey, tint, spot, block, rolls, bars, kind, name, kinds, feet, lantern, street } ) {

	const thai = name === 'thai_shop', deck = tint.clone().lerp( CONCRETE, 0.4 );
	if ( ! thai && ! TOUCH ) for ( let k = 0; k < n; k ++ ) if ( kinds[ k ] === 'kitchen' && street.room > 0.9 ) for ( const u of [ 0.2, 0.8 ] ) lantern( ( k + u ) * W, 0.55, highest - 1.5 );
	if ( thai && up && out > 0.3 ) block( 0.05, L - 0.05, 0, Math.min( 1.1, out + 0.1 ), highest + 0.02, highest + 0.16, deck );
	if ( out < 0.35 || W < 2.2 ) return;
	for ( let f = 0; f < Math.min( up, BUILT ); f ++ ) for ( let k = 0; k < n; k ++ ) {

		const roll = rolls( f, k ), y = highest + f * storey, u0 = k * W + W * 0.09, u1 = k * W + W * 0.91, far = Math.min( out, 0.6 );
		if ( roll( 33 ) < ( thai ? 0.4 : 0.34 ) ) {

			// A cage, with its floor and its roof of tin.
			const y0 = y + storey * 0.25, y1 = y + storey * 0.8;
			block( u0, u1, 0, far, y0 - 0.05, y0, STEEL );
			strip( bars, spot( u0, far - 0.02, y0 ), spot( u1, far - 0.02, y0 ), y1 - y0, u1 - u0, BARS, kind.bars );
			for ( const u of [ u0, u1 ] ) strip( bars, spot( u, 0, y0 ), spot( u, far - 0.02, y0 ), y1 - y0, far, BARS, kind.bars );
			block( u0 - 0.05, u1 + 0.05, 0, far + 0.12, y1, y1 + 0.05, roll( 34 ) < 0.4 ? kind.cloth[ Math.floor( roll( 35 ) * kind.cloth.length ) ] : STEEL );
			if ( roll( 36 ) < 0.5 && ! TOUCH ) for ( let j = 0; j < 3; j ++ ) block( u0 + 0.2 + j * 0.6, u0 + 0.55 + j * 0.6, 0.12, far - 0.1, y0, y0 + 0.3 + roll( 37 + j ) * 0.3, LEAF, false );

		} else if ( ! TOUCH && roll( 40 ) < 0.5 ) block( u0 + 0.1, u0 + 0.92, 0.04, 0.38, y + 0.18, y + 0.76, AC );

	}

}

// Shanghai's lanes: poles pushed out from the upper windows with the washing on them, a hood over a door, a lantern by a restaurant's.
function lane( { W, n, up, highest, index, storey, street, block, cloth, rolls, kinds, lantern } ) {

	for ( let k = 0; k < n; k ++ ) if ( kinds[ k ] !== 'wall' && kinds[ k ] !== 'door' && ! TOUCH && street.room > 0.8 && chance( index + k, 50 ) < 0.4 ) lantern( ( k + 0.12 ) * W, 0.5, highest - 1.45 );
	if ( TOUCH || street.room < 0.6 ) return;
	const reach = Math.min( 2.3, street.room + 0.9 );
	for ( let f = 0; f < Math.min( up, 2 ); f ++ ) for ( let k = 0; k < n; k ++ ) {

		const roll = rolls( f, k ), y = highest + f * storey + 0.75, u = ( k + 0.5 ) * W;
		if ( roll( 41 ) > 0.4 ) continue;
		for ( const du of roll( 42 ) < 0.5 ? [ 0 ] : [ - 0.35, 0.35 ] ) {

			block( u + du - 0.02, u + du + 0.02, 0, reach, y, y + 0.04, POLE );
			for ( let o = 0.3, j = 0; o < reach - 0.45; j ++ ) {

				const w = 0.35 + roll( 43 + j ) * 0.35, hue = CLOTHS[ Math.floor( roll( 47 + j ) * CLOTHS.length ) ], drop = 0.55 + roll( 51 + j ) * 0.45;
				hanging( u + du, o, Math.min( reach - 0.05, o + w ), y, drop, hue );
				o += w + 0.08;

			}

		}

	}

	// (Hung along the pole, so seen from up and down the street.)
	function hanging( u, o0, o1, y, drop, hue ) { block( u - 0.015, u + 0.015, o0, o1, y - drop, y, hue, false ); }

}

// A courtyard house: its eaves out over the lane, round tile ends along them, a red lantern each side of the door and the shops'.
function courtyard( { L, W, n, index, eave, feet, kinds, shops, street, block, cloth, spot, plain, lantern } ) {

	const far = Math.min( 0.75, street.room + 0.6 );
	if ( far > 0.25 && eave - Math.max( ...feet ) < 5.5 ) {

		plain.slab( spot( - 0.1, far, eave - 0.16 ), spot( L + 0.1, far, eave - 0.16 ), spot( L + 0.1, - 0.05, eave + 0.2 ), spot( - 0.1, - 0.05, eave + 0.2 ), TILE );
		plain.slab( spot( - 0.1, far, eave - 0.3 ), spot( L + 0.1, far, eave - 0.3 ), spot( L + 0.1, far, eave - 0.16 ), spot( - 0.1, far, eave - 0.16 ), TILE_EDGE );
		plain.slab( spot( - 0.1, 0, eave - 0.2 ), spot( L + 0.1, 0, eave - 0.2 ), spot( L + 0.1, far, eave - 0.3 ), spot( - 0.1, far, eave - 0.3 ), WOOD_DARK );
		if ( ! TOUCH ) for ( let u = 0.1; u < L; u += 0.32 ) block( u - 0.05, u + 0.05, far - 0.5, far + 0.02, eave - 0.2, eave - 0.1, TILE_EDGE, false );

	}
	for ( let k = 0; k < n; k ++ ) if ( kinds[ k ] === 'door' ? chance( index, 52 ) < 0.45 : shops && kinds[ k ] !== 'wall' && chance( index + k, 53 ) < 0.6 ) for ( const u of [ 0.1, 0.9 ] ) lantern( ( k + u ) * W, Math.max( 0.3, far - 0.32 ), eave - 1.05, 0.22 );
	// A step to the door.
	for ( let k = 0; k < n; k ++ ) if ( kinds[ k ] === 'door' && street.room > 0.5 ) block( ( k + 0.18 ) * W, ( k + 0.82 ) * W, 0, 0.45, feet[ k ] - 0.3, feet[ k ] + 0.12, CONCRETE, false );

}

// Cairo's flats: balconies up every other bay, some let into it and some hung out, washing along their fronts, awnings against the sun, air conditioners between.
function balconies( { W, n, up, highest, out, index, storey, tint, spot, block, cloth, rolls, bars, kind, name } ) {

	if ( out < 0.4 || W < 2.3 ) return;
	const bare = name === 'cairo_brick', deck = bare ? CONCRETE : tint.clone().lerp( STONE, 0.5 ), front = bare ? new Color( '#a4644a' ) : tint, every = 2 + Math.floor( chance( index, 31 ) * 1.6 ), shift = Math.floor( chance( index, 32 ) * every ), railed = chance( index, 30 ) < 0.35;
	for ( let f = 0; f < Math.min( up, BUILT + 2 ); f ++ ) for ( let k = 0; k < n; k ++ ) {

		const roll = rolls( f, k ), y = highest + f * storey, u0 = k * W + 0.12, u1 = ( k + 1 ) * W - 0.12, high = 0.95;
		if ( ( k + shift ) % every === 0 || n === 1 ) {

			block( u0, u1, 0, out, y - 0.15, y + 0.02, deck );
			if ( railed ) {

				strip( bars, spot( u0, out - 0.04, y ), spot( u1, out - 0.04, y ), high, u1 - u0, BARS, IRON );
				for ( const u of [ u0, u1 ] ) strip( bars, spot( u, 0, y ), spot( u, out - 0.04, y ), high, out, BARS, IRON );

			} else { block( u0, u1, out - 0.1, out, y, y + high, front, false ); for ( const u of [ u0, u1 - 0.08 ] ) block( u, u + 0.08, 0, out - 0.1, y, y + high, front, false ); }
			if ( ! TOUCH && roll( 34 ) < 0.55 ) for ( let j = 0, u = u0 + 0.15; u < u1 - 0.5 && j < 6; j ++ ) {

				const w = 0.35 + roll( 35 + j ) * 0.4, drop = 0.5 + roll( 41 + j ) * 0.6;
				cloth( u, Math.min( u1 - 0.05, u + w ), [ out + 0.05, y + high + 0.08 ], [ out + 0.08, y + high + 0.08 - drop ], CLOTHS[ Math.floor( roll( 47 + j ) * CLOTHS.length ) ] );
				u += w + 0.1;

			}
			// (A canvas blind let down over the balcony.)
			if ( roll( 60 ) < 0.28 ) cloth( u0, u1, [ 0.05, y + storey - 0.35 ], [ out + 0.25, y + storey * 0.52 ], kind.cloth[ Math.floor( roll( 61 ) * kind.cloth.length ) ] );

		} else if ( ! TOUCH && roll( 36 ) < 0.4 ) block( ( k + 0.4 ) * W, ( k + 0.4 ) * W + 0.8, 0.02, 0.34, y + 0.3, y + 0.85, AC );

	}

}

// Downtown Cairo's: a long balcony of iron on stone brackets at the first floor and the last, short ones between.
function iron( { L, W, n, up, highest, out, index, storey, tint, spot, block, rolls, bars } ) {

	if ( out < 0.45 || up < 1 ) return;
	const stone = tint.clone().lerp( STONE, 0.35 ), turn = Math.floor( chance( index, 70 ) * 2 );
	const gallery = ( y, u0, u1, deep ) => {

		block( u0, u1, 0, deep, y - 0.12, y + 0.03, stone );
		strip( bars, spot( u0, deep - 0.05, y ), spot( u1, deep - 0.05, y ), 0.95, u1 - u0, BARS, IRON );
		for ( const u of [ u0, u1 ] ) strip( bars, spot( u, 0, y ), spot( u, deep - 0.05, y ), 0.95, deep, BARS, IRON );
		block( u0, u1, deep - 0.09, deep - 0.01, y + 0.93, y + 0.99, IRON );
		if ( ! TOUCH ) for ( let u = u0 + 0.25, step = Math.max( 1, ( u1 - u0 - 0.5 ) / Math.max( 1, Math.round( ( u1 - u0 ) / 2 ) ) ); u < u1; u += step ) { block( u - 0.09, u + 0.09, 0, deep * 0.8, y - 0.34, y - 0.12, stone ); block( u - 0.08, u + 0.08, 0, deep * 0.4, y - 0.62, y - 0.34, stone ); }

	};
	for ( let f = 0; f < Math.min( up, BUILT + 1 ); f ++ ) {

		const y = highest + f * storey;
		if ( f === 0 && L > 7 && chance( index, 71 ) < 0.6 || f === up - 1 && up > 2 && L > 7 ) gallery( y, 0.4, L - 0.4, Math.min( out, 0.85 ) );
		else for ( let k = turn; k < n; k += 2 ) gallery( y, k * W + 0.25, ( k + 1 ) * W - 0.25, Math.min( out, 0.75 ) );
		if ( ! TOUCH ) for ( let k = 1 - turn; k < n; k += 2 ) if ( rolls( f, k )( 36 ) < 0.35 ) block( ( k + 0.45 ) * W, ( k + 0.45 ) * W + 0.8, 0.02, 0.34, y + 0.12, y + 0.66, AC );

	}

}

// The old city's: wooden bays out over the lane on brackets, panels at their feet, lattice over them, a little roof.
function bays( { W, n, up, highest, out, index, storey, spot, block, cloth, rolls, bars } ) {

	if ( out < 0.4 || W < 2.2 ) return;
	const deep = Math.min( out, 0.9 );
	for ( let f = 0; f < Math.min( up, 3 ); f ++ ) for ( let k = 0; k < n; k ++ ) {

		const roll = rolls( f, k );
		if ( ( k + f + index ) % 2 && n > 1 || roll( 33 ) > 0.75 ) continue;
		const y = highest + f * storey + 0.12, u0 = k * W + 0.4, u1 = ( k + 1 ) * W - 0.4, high = storey * 0.8;
		block( u0, u1, 0, deep, y, y + high * 0.36, WOOD );
		block( u0 + 0.04, u1 - 0.04, 0, deep - 0.06, y + high * 0.36, y + high * 0.92, WOOD_DARK );
		strip( bars, spot( u0, deep - 0.01, y + high * 0.36 ), spot( u1, deep - 0.01, y + high * 0.36 ), high * 0.56, u1 - u0, BARS, WOOD );
		for ( const u of [ u0, u1 ] ) strip( bars, spot( u, 0, y + high * 0.36 ), spot( u, deep - 0.01, y + high * 0.36 ), high * 0.56, deep, BARS, WOOD );
		for ( const h of [ 0.36, 0.64, 0.9 ] ) block( u0 - 0.03, u1 + 0.03, 0, deep + 0.04, y + high * h, y + high * h + 0.07, WOOD );
		cloth( u0 - 0.12, u1 + 0.12, [ 0, y + high + 0.2 ], [ deep + 0.25, y + high * 0.95 ], WOOD );
		if ( ! TOUCH ) for ( const u of [ u0 + 0.1, ( u0 + u1 ) / 2, u1 - 0.1 ] ) block( u - 0.06, u + 0.06, 0, deep * 0.7, y - 0.3, y, WOOD_DARK );

	}

}
