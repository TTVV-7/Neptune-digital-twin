// What's inside a building that's been broken into (insides.js draws it): made up from what's known of it, its
// outline, its style and its size. A home has rooms with beds and sofas, an office desks, a shop shelves, a
// warehouse racks. Numbers only, no pictures and nothing of the page, so the tests run it in node.

// Whether a spot is in a ring of corners { x, y }.
export function insideRing( p, x, y ) {

	let hit = false;
	for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) if ( ( p[ i ].y > y ) !== ( p[ j ].y > y ) && x < ( p[ j ].x - p[ i ].x ) * ( y - p[ i ].y ) / ( p[ j ].y - p[ i ].y ) + p[ i ].x ) hit = ! hit;
	return hit;

}

// A run of made-up numbers, the same each time for the same building.
const dice = seed => () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;

const WORKS = /^(industrial|shed|metal_panel)$/, SHOPS = /^(shopfront|shophouse|sg_shophouse|thai_shop|la_strip|lv_casino|cast_iron|theatre)$/;
const OFFICES = /^(glass_|concrete_office|civic|mies|piers_glass|ribbon|granite|gothic|eggcrate|rockefeller|tokyo_office|japan_office|heritage_stone|masonry_cream|portland|chi_school|bombay_stone|cp_white|white_brick)/;

// What's over a shop is a home, or an office if it's a big one.
const upstairs = ( kind, storey, area ) => ! storey || kind !== 'shop' && kind !== 'store' ? kind : area > 500 ? 'office' : 'home';

/** What sort of place a building (one of build.js's footprints) is inside. */
export function kindOf( { style = '', house, parkade, area = 0, carRoof, top = 9, foot = 0 } ) {

	if ( parkade ) return 'parkade';
	if ( house && style !== 'shed' ) return 'home';
	if ( WORKS.test( style ) ) return 'warehouse';
	if ( carRoof || area > 2200 && top - foot < 14 ) return 'store';
	if ( SHOPS.test( style ) ) return 'shop';
	return OFFICES.test( style ) ? 'office' : 'home';

}

// rooms: about how big they're cut, m (0: one big one). door: how wide the ways between them are. windows: 0 none, 1 a house's, 2 an office's.
// floors: what's on them (insides.js's STUFF), in turn by room. walls: their paints.
export const KINDS = {
	home: { rooms: 5.2, door: 1.3, windows: 1, floors: [ 'planks', 'planks', 'carpet' ], ceiling: 'plaster', walls: [ 0xe9e2d3, 0xd8dfd6, 0xe6d3c0, 0xcfd9e2, 0xefe9df ] },
	office: { rooms: 10, door: 2.2, windows: 2, floors: [ 'carpet', 'carpet', 'tiles' ], ceiling: 'panels', walls: [ 0xe8e8e4, 0xdfe4e6, 0xe9e4da ] },
	shop: { rooms: 13, door: 2.6, windows: 1, floors: [ 'tiles', 'planks' ], ceiling: 'panels', walls: [ 0xefe8d8, 0xe2ebe6, 0xf0dcc8 ] },
	store: { rooms: 0, door: 0, windows: 0, floors: [ 'tiles' ], ceiling: 'panels', walls: [ 0xe9ebec ] },
	warehouse: { rooms: 0, door: 0, windows: 0, floors: [ 'concrete' ], ceiling: 'panels', walls: [ 0xb9bdbf, 0xc4bcae ] },
	parkade: { rooms: 0, door: 0, windows: 0, floors: [ 'concrete' ], ceiling: 'panels', walls: [ 0xb5b3ae ] },
};
// The most things and wall panels in one building.
export const MOST = { small: 260, large: 620 };
// How wide a panel of an inside wall is, about (m): what comes away in one go.
const PANEL = 1.25;
const CLOTH = [ 0x4f6d8a, 0x8a4f4a, 0x6b7a4f, 0x7c7468, 0xb08d57, 0x3f4a57 ], WOODS = [ 0xffffff, 0xe6d2b8, 0xc9b59c ];

// The least room (m) between an upper floor and its ceiling, and what's between that ceiling and the next floor.
export const DECK = 0.3;
const ROOM = 2.2;
/** Which of a building's floors over `from` (m, its ground floor's ceiling, or a raised part's underside) something at
 * a height of `y` is on: { k (1, 2, 3...), floor, ceiling }, or null if it's too high for any. */
export function storeyAt( f, from, y ) {

	const { front } = f, eave = f.eave ?? f.top, first = f.raised ? from : front ? front.base + front.first : f.foot + f.storey;
	let up = ( front ? front.up : f.storey ) || 3;
	// (Two of its own to one of these, if they're that low.)
	up *= Math.max( 1, Math.ceil( ( ROOM + DECK ) / up ) );
	const start = first + Math.max( 0, Math.ceil( ( from + 0.12 - first ) / up - ( f.raised ? 1 : 0 ) ) ) * up, last = Math.floor( ( eave - 0.15 - ROOM - start ) / up );
	if ( ! ( last >= 0 ) || y > eave - 0.5 ) return null;
	const k = Math.max( 0, Math.min( last, Math.floor( ( y + 0.7 - start ) / up ) ) ), floor = start + k * up;
	return { k: k + 1, floor: floor + 0.02, ceiling: Math.min( floor + up - DECK, eave - 0.15 ) };

}

/** Whether something this big round its middle (m) stands in the way in from a door ({ e, n, oe, on (the way out of it) }). */
export function inDoorway( { e, n, oe, on }, x, y, room = 0 ) {

	const deep = ( e - x ) * oe + ( n - y ) * on, side = ( x - e ) * on - ( y - n ) * oe;
	return deep > - 1 && deep < 1.9 + room && Math.abs( side ) < 0.85 + room;

}

/**
 * @param doors those somebody might walk in at, kept clear
 * @param storey which floor it's of: 0 the ground's
 * @param f a footprint: { p (its corners { x east, y north }), index, area, style, house... }
 * @param free ( east, north ) => whether something may stand there (not on a street that runs through, nor in another building's walls)
 * @returns { kind, floor, paint, axis: [ x, y ], walls: [ east, north, heading, wide, paint ], things: [ name, east, north, heading, hex ] }
 */
export function planInside( f, { free = () => true, most = MOST.large, storey = 0, sort = null, doors = [] } = {} ) {

	const { p } = f, kind = sort ?? upstairs( kindOf( f ), storey, f.area ), how = KINDS[ kind ], roll = dice( ( ( f.index ?? 0 ) * 7919 + storey * 104729 ) % 2147483646 + 77 );
	for ( let i = 0; i < 3; i ++ ) roll();
	const pick = list => list[ Math.floor( roll() * list.length ) ];
	// Square to its longest wall.
	let ax = 1, ay = 0, longest = 0;
	for ( let i = 0; i < p.length; i ++ ) {

		const a = p[ i ], b = p[ ( i + 1 ) % p.length ], long = Math.hypot( b.x - a.x, b.y - a.y );
		if ( long > longest ) longest = long, ax = ( b.x - a.x ) / long, ay = ( b.y - a.y ) / long;

	}

	let u0 = Infinity, v0 = Infinity, u1 = - Infinity, v1 = - Infinity;
	for ( const { x, y } of p ) { const u = x * ax + y * ay, v = - x * ay + y * ax; u0 = Math.min( u0, u ); v0 = Math.min( v0, v ); u1 = Math.max( u1, u ); v1 = Math.max( v1, v ); }
	const spot = ( u, v ) => [ u * ax - v * ay, u * ay + v * ax ];
	// Which way ( du, dv ) of the building's own is, from north, clockwise.
	const facing = ( du, dv ) => Math.atan2( du * ax - dv * ay, du * ay + dv * ax );
	// Inside, this far from any outer wall (m), and free.
	const clear = ( u, v, room ) => {

		const [ x, y ] = spot( u, v );
		if ( ! insideRing( p, x, y ) || ! free( x, y ) || doors.some( door => inDoorway( door, x, y, room ) ) ) return false;
		for ( let i = 0; i < p.length; i ++ ) {

			const a = p[ i ], b = p[ ( i + 1 ) % p.length ], dx = b.x - a.x, dy = b.y - a.y, t = Math.max( 0, Math.min( 1, ( ( x - a.x ) * dx + ( y - a.y ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
			if ( Math.hypot( x - a.x - dx * t, y - a.y - dy * t ) < room ) return false;

		}

		return true;

	};

	const plan = { kind, floor: pick( how.floors ), paint: pick( how.walls ), axis: [ ax, ay ], walls: [], things: [] };
	const inset = 0.2, all = [ u0 + inset, v0 + inset, u1 - inset, v1 - inset ];

	// --- the rooms ---------------------------------------------------------------------------------

	const rooms = [], area = Math.max( 1, ( u1 - u0 ) * ( v1 - v0 ) );
	// (A big building's are bigger, so there aren't too many.)
	const wideAs = Math.min( 2.5, Math.max( PANEL, area / 1200 ) );
	const size = how.rooms && Math.max( how.rooms, Math.sqrt( area * ( kind === 'home' ? 11 : 7 ) / most ), area * 1.5 / ( wideAs * 0.5 * most ) );
	const wall = ( a, b, c, d ) => {

		const long = Math.hypot( c - a, d - b ), door = Math.min( how.door, long * 0.5 ), from = 0.5 + roll() * Math.max( 0, long - door - 1 ), paint = pick( how.walls );
		for ( const [ s, e ] of [ [ 0, from ], [ from + door, long ] ] ) {

			const n = Math.max( 1, Math.round( ( e - s ) / wideAs ) ), wide = ( e - s ) / n;
			if ( wide < 0.25 ) continue;
			for ( let i = 0; i < n; i ++ ) {

				const t = ( s + ( i + 0.5 ) * wide ) / long, u = a + ( c - a ) * t, v = b + ( d - b ) * t, along = [ ( c - a ) / long * ( wide / 2 - 0.05 ), ( d - b ) / long * ( wide / 2 - 0.05 ) ];
				if ( plan.walls.length >= most * 0.6 || ! clear( u, v, 0.1 ) || ! clear( u + along[ 0 ], v + along[ 1 ], 0.05 ) || ! clear( u - along[ 0 ], v - along[ 1 ], 0.05 ) ) continue;
				plan.walls.push( [ ...spot( u, v ), facing( d - b, - ( c - a ) ), wide, paint ] );

			}

		}

	};
	const cut = ( room, deep ) => {

		const [ a, b, c, d ] = room, w = c - a, h = d - b, long = Math.max( w, h );
		if ( ! size || deep > 7 || long < size * 1.55 ) return void rooms.push( room );
		const at = ( w > h ? a : b ) + long * ( 0.38 + roll() * 0.24 );
		if ( w > h ) { wall( at, b, at, d ); cut( [ a, b, at, d ], deep + 1 ); cut( [ at, b, c, d ], deep + 1 ); }
		else { wall( a, at, c, at ); cut( [ a, b, c, at ], deep + 1 ); cut( [ a, at, c, d ], deep + 1 ); }

	};
	cut( all, 0 );

	// --- what's in them ------------------------------------------------------------------------------

	let taken = [];
	// (`room`: how far round its middle it takes up.)
	const put = ( name, u, v, du, dv, hex = 0xffffff, room = 0.6, by = 0 ) => {

		if ( plan.things.length + plan.walls.length >= most || ! clear( u, v, Math.min( room, 0.75 ) ) || taken.some( t => Math.hypot( t[ 0 ] - u, t[ 1 ] - v ) < t[ 2 ] + room - by ) ) return false;
		taken.push( [ u, v, room ] );
		plan.things.push( [ name, ...spot( u, v ), facing( du, dv ), hex ] );
		return true;

	};
	// Against one of a room's walls (0 to 3), so far along it (0 to 1), its back to it.
	const back = ( [ a, b, c, d ], side, t, deep ) => side === 0 ? [ a + ( c - a ) * t, b + deep, 0, 1 ] : side === 1 ? [ c - deep, b + ( d - b ) * t, - 1, 0 ] : side === 2 ? [ a + ( c - a ) * t, d - deep, 0, - 1 ] : [ a + deep, b + ( d - b ) * t, 1, 0 ];
	const against = ( name, room, deep, wide, hex, sides = [ 0, 1, 2, 3 ] ) => {

		for ( let i = 0; i < 6; i ++ ) if ( put( name, ...back( room, pick( sides ), 0.15 + roll() * 0.7, deep + 0.12 ), hex, wide ) ) return taken.at( - 1 );
		return null;

	};
	const HOME = {
		living( room, mu, mv, w, h ) {

			const cloth = pick( CLOTH ), side = w > h ? 1 : 0, s = back( room, side, 0.5, 0.6 ), t = back( room, side + 2, 0.5, 0.32 );
			put( 'sofa', ...s, cloth, 0.95 );
			put( 'television', ...t, 0xffffff, 0.7 );
			put( 'coffeetable', s[ 0 ] + s[ 2 ] * 1.35, s[ 1 ] + s[ 3 ] * 1.35, s[ 2 ], s[ 3 ], pick( WOODS ), 0.45, 0.2 );
			against( 'bookshelf', room, 0.2, 0.6, pick( WOODS ) );
			against( 'armchair', room, 0.5, 0.55, cloth );
			against( 'houseplant', room, 0.3, 0.3 );
			against( 'floorlamp', room, 0.3, 0.25 );

		},
		kitchen( room, mu, mv, w, h ) {

			const side = w > h ? 0 : 1, long = w > h ? w : h, n = Math.min( 4, Math.floor( ( long - 1.4 ) / 1.25 ) );
			put( 'fridge', ...back( room, side, 0.55 / long, 0.42 ), 0xffffff, 0.4 );
			for ( let i = 0; i < n; i ++ ) put( i === 1 ? 'stove' : 'counter', ...back( room, side, ( 1.65 + i * 1.22 ) / long, 0.4 ), 0xffffff, 0.6 );
			if ( put( 'diningtable', mu, mv, 1, 0, pick( WOODS ), 0.75 ) ) for ( const [ x, y ] of [ [ 0.45, 0.72 ], [ - 0.45, 0.72 ], [ 0.45, - 0.72 ], [ - 0.45, - 0.72 ] ] ) put( 'chair', mu + x, mv + y, 0, - Math.sign( y ), 0xffffff, 0.2, 0.4 );

		},
		bedroom( room, mu, mv, w, h ) {

			const side = pick( w > h ? [ 1, 3 ] : [ 0, 2 ] ), s = back( room, side, 0.5, 1.12 );
			put( 'bed', ...s, pick( CLOTH ), 1.05 );
			for ( const k of [ - 1, 1 ] ) put( 'nightstand', ...( side % 2 ? [ back( room, side, 0.5, 0.35 )[ 0 ], mv + k * 1.15 ] : [ mu + k * 1.15, back( room, side, 0.5, 0.35 )[ 1 ] ] ), s[ 2 ], s[ 3 ], pick( WOODS ), 0.25, 0.4 );
			against( 'wardrobe', room, 0.35, 0.7, pick( WOODS ) );
			against( 'houseplant', room, 0.3, 0.3 );

		},
		bathroom( room ) {

			against( 'bathtub', room, 0.45, 0.9 );
			against( 'toilet', room, 0.4, 0.4 );
			against( 'basin', room, 0.3, 0.45 );

		},
	};
	// Rows of something up and down a room, with room to walk between.
	const rows = ( [ a, b, c, d ], names, step, gap, room, hexes = [ 0xffffff ], pairs = false ) => {

		const w = c - a, h = d - b, over = w > h, long = over ? w : h, across = over ? h : w;
		// (Spread out in a big place, rather than run out half way.)
		const spread = Math.max( 1, Math.sqrt( long * across / ( step * gap ) / Math.max( 10, most * 0.85 - plan.things.length - plan.walls.length ) ) );
		const m = Math.floor( ( across - 2.2 ) / ( gap * spread ) ), n = Math.floor( ( long - 2.4 ) / ( step * spread ) );
		for ( let j = 0; j <= m; j ++ ) {

			const hex = pick( hexes ), name = pick( names );
			for ( let i = 0; i <= n; i ++ ) {

				const s = ( i - n / 2 ) * step * spread, t = ( j - m / 2 ) * gap * spread, turn = pairs && i % 2 ? - 1 : 1;
				if ( over ) put( name, ( a + c ) / 2 + s, ( b + d ) / 2 + t, 0, turn, hex, room ); else put( name, ( a + c ) / 2 + t, ( b + d ) / 2 + s, turn, 0, hex, room );

			}

		}

	};
	const lines = kind === 'home' ? [ 'living', 'kitchen', 'bedroom', 'bathroom' ] : null;
	// (A pillar here and there holds a big floor's ceiling up.)
	if ( ! how.rooms && area > 250 ) {

		const by = Math.max( 9, Math.sqrt( area / 40 ) ), m = Math.floor( ( u1 - u0 - 4 ) / by ), n = Math.floor( ( v1 - v0 - 4 ) / by );
		for ( let i = 0; i <= m; i ++ ) for ( let j = 0; j <= n; j ++ ) put( 'pillar', ( u0 + u1 ) / 2 + ( i - m / 2 ) * by, ( v0 + v1 ) / 2 + ( j - n / 2 ) * by, 0, 1, 0xffffff, 0.35 );

	}

	for ( const [ i, room ] of rooms.entries() ) {

		const [ a, b, c, d ] = room, w = c - a, h = d - b, mu = ( a + c ) / 2, mv = ( b + d ) / 2;
		// (What's in one room is never near what's in the next.)
		if ( how.rooms ) taken = [];
		if ( lines ) HOME[ w * h < 11 && i ? 'bathroom' : lines[ i % 3 ] ]( room, mu, mv, w, h );
		else if ( kind === 'office' ) {

			if ( i % 4 === 3 || w * h < 30 ) {

				// A meeting round a long table.
				const over = w > h;
				if ( put( 'meetingtable', mu, mv, over ? 0 : 1, over ? 1 : 0, 0xffffff, 1.1 ) ) for ( const x of [ - 0.9, 0, 0.9 ] ) for ( const y of [ - 0.95, 0.95 ] ) put( 'officechair', mu + ( over ? x : y ), mv + ( over ? y : x ), over ? 0 : - Math.sign( y ), over ? - Math.sign( y ) : 0, 0xffffff, 0.2, 0.7 );
				against( 'whiteboard', room, 0.2, 0.8 );

			} else rows( room, [ 'desk' ], 1.9, 2.7, 0.8, [ 0xffffff ], false );
			against( 'filing', room, 0.3, 0.45 );
			against( 'copier', room, 0.4, 0.5 );
			against( 'watercooler', room, 0.25, 0.3 );
			against( 'houseplant', room, 0.35, 0.3 );

		} else if ( kind === 'shop' ) {

			if ( i % 2 ) rows( room, [ 'clothesrack' ], 2.1, 2.2, 0.8, CLOTH ); else rows( room, [ 'shelves' ], 2.1, 2.5, 0.95, [ 0xffffff, 0xf0d8c0, 0xd0e0ea ] );
			against( 'checkout', room, 0.7, 1 );
			against( 'drinksfridge', room, 0.4, 0.6 );
			against( 'houseplant', room, 0.35, 0.3 );

		} else if ( kind === 'store' ) {

			for ( let k = 0; k < Math.min( 6, w / 6 ); k ++ ) put( 'checkout', a + 3 + k * 3.2, b + 2.2, 1, 0, 0xffffff, 1 );
			rows( [ a + 1, b + 4.5, c - 1, d - 1 ], [ 'shelves', 'shelves', 'clothesrack', 'drinksfridge' ], 2.05, 3.1, 1, [ 0xffffff, 0xf0d8c0, 0xd0e0ea, 0xf2c6b8 ] );

		} else if ( kind === 'warehouse' ) {

			rows( room, [ 'rack', 'rack', 'crates', 'barrels' ], 2.75, 4, 1.3, [ 0xffffff, 0xe8d8c0 ] );

		}

	}

	return plan;

}
