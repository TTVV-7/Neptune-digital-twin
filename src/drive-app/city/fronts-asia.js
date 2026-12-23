import { Color } from 'three';
import { BARS, strip } from './ironwork.js';
import { BLADES, BOARDS, BOX, blade, board } from './tokyo-signs.js';

// The fronts of Hong Kong's old blocks of flats, Singapore's shophouses, Seoul's brick villas and Deira's flats, built out
// from the wall as fronts.js does San Francisco's: a concrete canopy over the sidewalk, cages and air conditioners, signs
// hung out right over the street; a five-foot way behind pillars; a glazed balcony over the parking; a row of lit shop boards
// under balconies. The walls' pictures are make-walls.py's (`hk_flats`, `sg_shophouse`, `seoul_villa`, `dxb_flats`, and
// `asia_trim` for the rest), the signs' scripts/asia/signs.py's, laid out as Tokyo's are.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// asia_trim's tiles, and the few of the walls' own that are asked for by name.
const GOODS = 0, CAFE = 1, SHUTTER = 2, GATE = 3, GLAZED = 4;
const GROUND = 0, WAY_IN = 3;
const WHITE = new Color( '#ece9e1' ), CONCRETE = new Color( '#aaa79f' ), STEEL = new Color( '#8b9094' ), DARK = new Color( '#3a3d40' ), UNIT = new Color( '#d9d9d3' ), GRILLE = new Color( '#54585b' ), LIT = new Color( 1, 1, 1 ), CASE = new Color( '#77797b' ), GLASS = new Color( '#8fa7ab' ), FLOOR = new Color( '#b98d72' );
const CLOTHS = [ '#2f6f5a', '#b03a32', '#2d5f96', '#d9a53a', '#e9e4d6' ].map( c => new Color( c ) );
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;
// Metres to a bay, and the share of fronts with shops where the street isn't one of shops.
const KINDS = { hk_flats: { bay: 3.6, shops: 0.35 }, sg_shophouse: { bay: 5.2, shops: 0.3 }, seoul_villa: { bay: 4.1, shops: 0.12 }, dxb_flats: { bay: 4, shops: 0.25 } };
export const ASIA = new Set( Object.keys( KINDS ) );
// How deep a five-foot way is (m): more than five feet, on most.
const WAY = 2.1;

// ctx: as fronts.js's raiseFront, and { signs (the city's sheet), facade( floors ) (what its plain wall would wear) }
export function raiseAsia( ctx, a, b, street ) {

	const { walls, plain, iron, signs, kit, name, tint, at, foot, floors, storey, eave, seed, index, facade } = ctx;
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const own = kit.base( name ), dressing = kit.base( 'asia_trim' ), shade = new Color();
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

	const kind = KINDS[ name ], house = name === 'sg_shophouse', hk = name === 'hk_flats', villa = name === 'seoul_villa';
	const n = Math.max( 1, Math.round( L / kind.bay ) ), W = L / n, pick = ( k, of ) => Math.floor( chance( index + k * 17, 12 ) * of );
	const shops = W > 2.4 && ( street.shop || chance( index, 3 ) < kind.shops ), door = n === 1 ? - 1 : chance( index, 1 ) < 0.5 ? 0 : n - 1;
	const inside = house && L > 3 && floors > 1 ? WAY : 0;
	const tops = [], feet = [];
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, mid = ( u0 + u1 ) / 2;
		const g0 = at( a.x + ux * u0, a.y + uy * u0 ), g1 = at( a.x + ux * u1, a.y + uy * u1 );
		let g = Math.max( g0, g1, at( a.x + ux * mid, a.y + uy * mid ) ) - 0.06;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) ), first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		tops.push( first ), feet.push( g );
		const whose = seed + k * 131, roll = chance( index + k * 3, 5 );
		const wears = shops ? k === door && ! house ? tile( left, hk ? GATE : WAY_IN, hk ? dressing : own ) : tile( left, roll < 0.12 ? SHUTTER : roll < ( hk || house ? 0.5 : 0.3 ) ? GOODS : roll < 0.75 ? CAFE : GLAZED, dressing, whose )
			: k === door || n === 1 && villa ? tile( left, WAY_IN, own ) : hk ? tile( left, roll < 0.6 ? SHUTTER : GATE, dressing, whose ) : tile( left, GROUND, own );
		face( u0, u1, g, first, box( 0, 1, k ), wears, - inside );
		shade.copy( tint ).lerp( CONCRETE, 0.6 );
		plain.slab( spot( u0, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, Math.min( g0, g1 ) - 1.5 ), spot( u1, 0, g ), spot( u0, 0, g ), shade );
		if ( left > 1 ) face( u0, u1, first, eave, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, left ], [ k, left ] ], facade( left ) );
		else if ( eave > first + 0.02 ) face( u0, u1, first, eave, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, left ], [ k, left ] ], facade( left ) );

	}

	const highest = Math.max( ...tops ), lowest = Math.min( ...tops ), up = Math.max( 0, Math.round( ( eave - highest ) / storey ) ), ground = Math.max( ...feet );
	if ( hk ) tenement();
	else if ( house ) shophouse();
	else if ( villa ) flatsOnStilts();
	else gulf();
	return { laid: [], hedges: [] };

	// One of the sheet's boards laid flat to the front, in a shallow box.
	function lay( mid, y, wide, o, which, tall = wide / 4 ) {

		const [ u0, v0, u1, v1 ] = board( which );
		signs.quad( spot( mid - wide / 2, o, y ), spot( mid + wide / 2, o, y ), spot( mid + wide / 2, o, y + tall ), spot( mid - wide / 2, o, y + tall ), [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ], LIT );
		for ( const [ u, way ] of [ [ mid - wide / 2, 1 ], [ mid + wide / 2, - 1 ] ] ) signs.quad( spot( u, way > 0 ? o - 0.12 : o, y ), spot( u, way > 0 ? o : o - 0.12, y ), spot( u, way > 0 ? o : o - 0.12, y + tall ), spot( u, way > 0 ? o - 0.12 : o, y + tall ), BOX, CASE );

	}

	// One hung out over the street, a picture on both its sides.
	function out( u, o0, o1, y0, y1, [ s0, t0, s1, t1 ], thick = 0.12 ) {

		const cells = [ [ s0, t0 ], [ s1, t0 ], [ s1, t1 ], [ s0, t1 ] ], d = thick;
		signs.quad( spot( u - d, o0, y0 ), spot( u - d, o1, y0 ), spot( u - d, o1, y1 ), spot( u - d, o0, y1 ), cells, LIT );
		signs.quad( spot( u + d, o1, y0 ), spot( u + d, o0, y0 ), spot( u + d, o0, y1 ), spot( u + d, o1, y1 ), cells, LIT );
		signs.quad( spot( u - d, o1, y0 ), spot( u + d, o1, y0 ), spot( u + d, o1, y1 ), spot( u - d, o1, y1 ), BOX, CASE );
		signs.quad( spot( u - d, o0, y0 ), spot( u + d, o0, y0 ), spot( u + d, o1, y0 ), spot( u - d, o1, y0 ), BOX, CASE );
		signs.quad( spot( u - d, o1, y1 ), spot( u + d, o1, y1 ), spot( u + d, o0, y1 ), spot( u - d, o0, y1 ), BOX, CASE );

	}

	function unit( u, y ) {

		block( u, u + 0.78, 0.02, 0.4, y, y + 0.54, UNIT );

	}

	// Upright signs, a floor or two each, up one edge.
	function blades( share, most ) {

		const room = Math.min( 1.05, street.room + 1.1 );
		if ( ! signs || room < 0.6 || L < 3.2 || up < 1 || chance( index, 10 ) > share ) return;
		const right = chance( index, 11 ) < 0.5, whole = up > 3 && chance( index, 16 ) < 0.5, step = whole ? Math.min( 3, Math.floor( up / 2 ) ) : 1, wide = whole ? Math.min( 1.6, room + 0.4 ) : room - 0.16, tall = Math.min( storey * ( step - 0.06 ), wide * 3 );
		for ( let f = 0; f + step <= Math.min( up, TOUCH ? 3 : most ); f += step ) if ( chance( index + f, 13 ) > 0.1 ) out( right ? L - 0.4 : 0.4, 0.16, 0.16 + wide, highest + f * storey + 0.12, highest + f * storey + 0.12 + tall, blade( pick( f, BLADES ) ) );

	}

	function tenement() {

		// The canopy, with shop boards along its edge.
		const deep = Math.min( 2.7, street.room - 0.4 ), canopy = shops && deep > 1 && L > 4 && chance( index, 18 ) < 0.75, y = highest - 0.5;
		if ( canopy ) block( 0.05, L - 0.05, 0, deep, y, y + 0.32, WHITE );
		if ( signs && shops ) for ( let k = 0; k < n; k ++ ) if ( k !== door && chance( index + k * 5, 15 ) < 0.85 ) {

			const wide = Math.min( W * 0.94, 3.8 ), tall = Math.min( 0.95, wide / 4 );
			lay( ( k + 0.5 ) * W, canopy ? y - 0.1 : highest - 0.62, wide, canopy ? deep + 0.06 : 0.2, pick( k + 90, BOARDS ), tall );

		}
		// Cages and air conditioners on the lower floors, where they're seen.
		if ( ! TOUCH ) for ( let f = 0; f < Math.min( up, 6 ); f ++ ) for ( let k = 0; k < n; k ++ ) {

			const y = tops[ k ] + f * storey, u = k * W, s = W / 3.6, roll = chance( index + f * 7 + k * 3, 9 );
			if ( roll < 0.38 ) unit( u + 0.62 * s, y + 0.34 );
			else if ( roll < 0.62 ) {

				const u0 = u + 1.94 * s, u1 = u + 3.22 * s, y0 = y + storey * 0.27, high = storey * 0.46, o = Math.min( 0.62, street.room + 0.5 );
				if ( o < 0.3 ) continue;
				block( u0, u1, 0, o, y0 - 0.06, y0, GRILLE );
				strip( iron, spot( u0, o, y0 ), spot( u1, o, y0 ), high, u1 - u0, BARS, GRILLE );
				strip( iron, spot( u0, 0, y0 ), spot( u0, o, y0 ), high, o, BARS, GRILLE );
				strip( iron, spot( u1, o, y0 ), spot( u1, 0, y0 ), high, o, BARS, GRILLE );
				plain.slab( spot( u0, o + 0.1, y0 + high - 0.03 ), spot( u1, o + 0.1, y0 + high - 0.03 ), spot( u1, 0, y0 + high + 0.12 ), spot( u0, 0, y0 + high + 0.12 ), CLOTHS[ Math.floor( chance( index + f + k, 14 ) * 5 ) ] );

			} else if ( roll < 0.7 && f ) {

				// (Washing on a pole.)
				const u0 = u + 0.5 * s, w = 0.42;
				for ( let j = 0; j < 3; j ++ ) { const c = CLOTHS[ ( Math.floor( roll * 900 ) + j * 2 ) % 5 ], x = u0 + j * 0.5; for ( const o of [ 0.5, 0.52 ] ) o === 0.5 ? plain.slab( spot( x + w, o, y + 0.15 ), spot( x, o, y + 0.15 ), spot( x, o, y + 0.85 ), spot( x + w, o, y + 0.85 ), c ) : plain.slab( spot( x, o, y + 0.15 ), spot( x + w, o, y + 0.15 ), spot( x + w, o, y + 0.85 ), spot( x, o, y + 0.85 ), c ); }

			}

		}
		if ( ! signs || L < 3.2 || up < 1 ) return;
		blades( street.busy ? 0.7 : street.shop ? 0.45 : 0.08, 5 );
		// The big ones, right out over the road on steel arms.
		const share = street.busy ? 0.85 : street.shop ? 0.4 : 0.03, many = L > 13 && street.busy ? 2 : 1;
		for ( let j = 0; j < many; j ++ ) if ( chance( index + j * 31, 19 ) < share ) {

			const u = L * ( many > 1 ? 0.28 + j * 0.44 : 0.3 + chance( index, 20 ) * 0.4 ), low = Math.max( highest + 1.1, ground + 5.4 ) + chance( index + j, 21 ) * 3.2, wide = Math.min( 5.2, Math.max( 1.6, street.room + 1.4 ) ) * ( 0.7 + 0.3 * chance( index + j, 22 ) ), tall = wide / 4;
			if ( low + tall * 2 > eave + 1.5 ) continue;
			const o0 = 0.7, rows = wide > 2.6 && chance( index + j, 23 ) < 0.45 ? 2 : 1;
			if ( chance( index + j, 24 ) < 0.6 ) for ( let r = 0; r < rows; r ++ ) out( u, o0, o0 + wide, low + r * ( tall + 0.06 ), low + r * ( tall + 0.06 ) + tall, board( pick( j * 7 + r + 40, BOARDS ) ), 0.16 );
			else { const w = Math.min( 1.7, wide * 0.55 ), h = Math.min( w * 3, eave - low ); out( u, o0, o0 + w, low, low + h, blade( pick( j * 7 + 60, BLADES ) ), 0.16 ); }
			for ( const y of [ low + 0.1, low + tall * rows - 0.1 ] ) block( u - 0.05, u + 0.05, 0, o0 + 0.05, y, y + 0.09, STEEL );

		}

	}

	function shophouse() {

		// The way behind its pillars: their fronts, its ceiling, its tiled floor, and a wall across each end.
		const y = lowest;
		if ( inside ) {

			shade.copy( tint ).lerp( WHITE, 0.35 );
			const pier = shade.clone();
			for ( let k = 0; k <= n; k ++ ) { const u = Math.min( L - 0.24, Math.max( 0.24, k * W ) ); block( u - 0.24, u + 0.24, - 0.46, 0.03, Math.min( ...feet ) - 0.8, y + 0.02, pier, false ); plain.slab( spot( u + 0.24, - 0.46, ground - 0.8 ), spot( u - 0.24, - 0.46, ground - 0.8 ), spot( u - 0.24, - 0.46, y ), spot( u + 0.24, - 0.46, y ), pier ); }
			block( 0, L, - 0.34, 0.05, highest - 0.55, highest + 0.04, pier );
			plain.slab( spot( 0, - WAY, y - 0.02 ), spot( L, - WAY, y - 0.02 ), spot( L, 0, y - 0.02 ), spot( 0, 0, y - 0.02 ), WHITE );
			plain.slab( spot( 0, 0, feet[ 0 ] + 0.1 ), spot( L, 0, feet.at( - 1 ) + 0.1 ), spot( L, - WAY, feet.at( - 1 ) + 0.1 ), spot( 0, - WAY, feet[ 0 ] + 0.1 ), FLOOR );
			plain.slab( spot( 0, - WAY, feet[ 0 ] - 0.5 ), spot( 0, 0, feet[ 0 ] - 0.5 ), spot( 0, 0, y ), spot( 0, - WAY, y ), pier );
			plain.slab( spot( 0, 0, feet[ 0 ] - 0.5 ), spot( 0, - WAY, feet[ 0 ] - 0.5 ), spot( 0, - WAY, y ), spot( 0, 0, y ), pier );
			plain.slab( spot( L, - WAY, feet.at( - 1 ) - 0.5 ), spot( L, 0, feet.at( - 1 ) - 0.5 ), spot( L, 0, y ), spot( L, - WAY, y ), pier );
			plain.slab( spot( L, 0, feet.at( - 1 ) - 0.5 ), spot( L, - WAY, feet.at( - 1 ) - 0.5 ), spot( L, - WAY, y ), spot( L, 0, y ), pier );

		}
		// Its cornice, and a little gable over the middle of some.
		block( - 0.05, L + 0.05, - 0.2, 0.34, eave - 0.3, eave - 0.12, WHITE );
		if ( signs && shops ) for ( let k = 0; k < n; k ++ ) if ( chance( index + k * 5, 15 ) < 0.7 ) lay( ( k + 0.5 ) * W, highest - 0.52, Math.min( W * 0.62, 2.9 ), 0.2, pick( k + 90, BOARDS ), 0.56 );
		if ( up > 0 && ( street.shop || street.busy ) ) blades( street.busy ? 0.5 : 0.22, 1 );
		// A bamboo blind or a striped cloth let down between the pillars.
		if ( inside && ! TOUCH ) for ( let k = 0; k < n; k ++ ) if ( chance( index + k, 25 ) < 0.24 ) {

			const c = CLOTHS[ Math.floor( chance( index + k, 26 ) * 5 ) ], u0 = k * W + 0.3, u1 = ( k + 1 ) * W - 0.3, y0 = highest - 1.35, y1 = highest - 0.55;
			plain.slab( spot( u0, 0.42, y0 ), spot( u1, 0.42, y0 ), spot( u1, 0.04, y1 ), spot( u0, 0.04, y1 ), c );
			plain.slab( spot( u1, 0.41, y0 ), spot( u0, 0.41, y0 ), spot( u0, 0.03, y1 ), spot( u1, 0.03, y1 ), c );

		}

	}

	function flatsOnStilts() {

		// A balcony closed in with glass up one bay of most, a porch over the way in, air conditioners.
		const o = Math.min( 1.05, street.room + 0.7 ), bay = n > 1 && chance( index, 7 ) < 0.7 ? door === 0 ? n - 1 : 0 : - 1;
		if ( ! TOUCH && bay >= 0 && o > 0.6 && up > 0 ) for ( let f = 0; f < Math.min( up, 6 ); f ++ ) {

			const u0 = bay * W + 0.15, u1 = ( bay + 1 ) * W - 0.15, y = tops[ bay ] + f * storey + 0.06;
			block( u0, u1, 0, o, y, y + 0.95, shade.copy( tint ).lerp( WHITE, chance( index, 8 ) < 0.5 ? 0.75 : 0.1 ) );
			block( u0 + 0.04, u1 - 0.04, 0, o - 0.05, y + 0.95, y + 2.3, GLASS );
			for ( let j = 0; j <= 4; j ++ ) { const u = u0 + 0.04 + ( u1 - u0 - 0.13 ) * j / 4; plain.slab( spot( u, o - 0.04, y + 0.95 ), spot( u + 0.06, o - 0.04, y + 0.95 ), spot( u + 0.06, o - 0.04, y + 2.3 ), spot( u, o - 0.04, y + 2.3 ), WHITE ); }
			block( u0, u1, 0, o, y + 2.3, y + 2.42, WHITE );

		}
		if ( door >= 0 && street.room > 0.9 ) block( door * W + W * 0.12, ( door + 1 ) * W - W * 0.12, 0, Math.min( 1.1, street.room - 0.2 ), highest - 0.45, highest - 0.28, CONCRETE );
		if ( ! TOUCH ) for ( let f = 0; f < Math.min( up, 4 ); f ++ ) for ( let k = 0; k < n; k ++ ) if ( k !== bay && chance( index + f * 7 + k * 3, 9 ) < 0.3 ) unit( k * W + W * 0.7, tops[ k ] + f * storey + 0.5 );
		if ( ! signs || ! shops ) return;
		for ( let k = 0; k < n; k ++ ) if ( k !== door && chance( index + k * 5, 15 ) < 0.85 ) lay( ( k + 0.5 ) * W, highest - 0.55, Math.min( W * 0.9, 3.7 ), 0.18, pick( k + 90, BOARDS ), 0.85 );
		blades( street.busy ? 0.7 : 0.35, 4 );

	}

	function gulf() {

		// The boards over the shops, one long lit band from end to end; balconies over them.
		if ( signs && shops ) for ( let k = 0; k < n; k ++ ) if ( k !== door ) lay( ( k + 0.5 ) * W, highest - 0.68, W * 0.98, 0.22, pick( k + 90, BOARDS ), Math.min( 1, W / 4 ) );
		const o = Math.min( 1.1, street.room + 0.6 ), every = 2 + Math.floor( chance( index, 7 ) * 2 ), kindOf = Math.floor( chance( index, 8 ) * 3 );
		if ( ! TOUCH && o > 0.6 && L > 6 && up > 0 && chance( index, 4 ) < 0.75 ) for ( let f = 0; f < Math.min( up, 8 ); f ++ ) for ( let k = Math.floor( chance( index, 6 ) * 2 ); k < n; k += every ) {

			const u0 = k * W + 0.2, u1 = ( k + 1 ) * W - 0.2, y = tops[ k ] + f * storey;
			block( u0, u1, 0, o, y - 0.16, y + 0.02, WHITE );
			if ( kindOf ) { block( u0, u1, o - 0.12, o, y + 0.02, y + 0.98, shade.copy( tint ).lerp( WHITE, kindOf === 1 ? 0.6 : 0 ), false ); for ( const u of [ u0, u1 ] ) block( u - 0.06, u + 0.06, 0, o - 0.12, y + 0.02, y + 0.98, shade, false ); plain.slab( spot( u1, o - 0.12, y ), spot( u0, o - 0.12, y ), spot( u0, o - 0.12, y + 0.98 ), spot( u1, o - 0.12, y + 0.98 ), shade ); }
			else { strip( iron, spot( u0, o - 0.03, y ), spot( u1, o - 0.03, y ), 1.05, u1 - u0, BARS, DARK ); strip( iron, spot( u0, 0, y ), spot( u0, o - 0.03, y ), 1.05, o, BARS, DARK ); strip( iron, spot( u1, o - 0.03, y ), spot( u1, 0, y ), 1.05, o, BARS, DARK ); }

		}
		if ( ! TOUCH ) for ( let f = 0; f < Math.min( up, 5 ); f ++ ) for ( let k = 0; k < n; k ++ ) if ( chance( index + f * 7 + k * 3, 9 ) < 0.22 ) unit( k * W + W * 0.4, tops[ k ] + f * storey + 0.12 );
		if ( street.shop ) blades( street.busy ? 0.4 : 0.16, 2 );

	}

}
