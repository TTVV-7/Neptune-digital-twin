// Where New York's shopfronts go, and what each one is (york-shops.js draws them). The rules of its
// streets, not of any city's (shop-fronts.js has those):
// - an avenue's ground floor is one shop after another, each wall split into fronts of its own widths
//   from end to end, with the narrow door up to the flats between two of them, an office tower's lobby in
//   its middle, and the corner shop carried on round the corner;
// - a side street has the shops the map gives it, runs of them round where it gives many, and is left to
//   the houses' stoops where it gives few;
// - the real shops (place-shops.js) come first, each in its own building's nearest front; the fronts
//   between them get made-up ones, by what that part of town has: bodegas, pizza by the slice, nail
//   salons, banks, a shutter down, a front with paper over its windows; big glass ones on Fifth Avenue and
//   round Times Square, theatres on its side streets.
// Plain JS with no three.js or page in it: node's tests run it (scripts/test-city-york.mjs).
import { hash } from './shop-fronts.js';

// The switch: a region with a line here has its fronts from this file; every other city keeps its own.
// `most`: the fronts kept of a square (the nearest to its start); `walk`: how far from its wall a street is
// looked for (m); `parts`: the parts of town with shops of their own (a spot, how far round it).
export const FRONT_RULES = {
	nyc: { most: 9000, walk: 17, base: 'village', tower: 'midtown', parts: [
		{ part: 'square', at: [ 40.7580, - 73.98555 ], reach: 330, walk: 34 },
		{ part: 'soho', at: [ 40.72330, - 74.00020 ], reach: 520 },
	] },
	boroughs: { most: 7000, walk: 17, base: 'boroughs', tower: 'boroughs', parts: [] },
};

// Lines of streets ( lat, lon to lat, lon ) that go against the rule.
const LINES = [
	// Fifth Avenue's big shops.
	{ part: 'fifth', line: [ 40.7553, - 73.9800, 40.7646, - 73.9730 ] },
	// Avenues of flats and of parks, with hardly a shop.
	{ quiet: true, line: [ 40.7625, - 73.9700, 40.7870, - 73.9521 ] }, // Park Avenue
	{ quiet: true, line: [ 40.7655, - 73.9724, 40.7966, - 73.9495 ] }, // Fifth Avenue along the park
	{ quiet: true, line: [ 40.7686, - 73.9815, 40.8003, - 73.9583 ] }, // Central Park West
	{ quiet: true, line: [ 40.7760, - 73.9876, 40.8029, - 73.9680 ] }, // West End Avenue
	{ quiet: true, line: [ 40.7805, - 73.9855, 40.8180, - 73.9610 ] }, // Riverside Drive
	{ quiet: true, line: [ 40.6724, - 73.9705, 40.6606, - 73.9797 ] }, // Prospect Park West
	{ quiet: true, line: [ 40.6723, - 73.9690, 40.6690, - 73.9300 ] }, // Eastern Parkway
];

// Well-known buildings with no shops in them: [ lat, lon, how far round it (m) ]. The Dakota, Riverside Church.
const BARE = [ [ 40.776776, - 73.976154, 44 ], [ 40.811829, - 73.963177, 60 ] ];

// Each kind of front: what the rest of the game takes it for ( kind, and the room behind its window ).
export const TYPES = {
	deli: [ 'shop', 'grocery' ], market: [ 'shop', 'grocery' ], florist: [ 'shop', 'goods' ], pizza: [ 'food', 'food' ], nails: [ 'shop', 'health' ], barber: [ 'shop', 'health' ],
	laundry: [ 'shop', 'office' ], cleaners: [ 'shop', 'office' ], pharmacy: [ 'health', 'health' ], bank: [ 'bank', 'office' ], bar: [ 'bar', 'bar' ], diner: [ 'food', 'food' ],
	restaurant: [ 'food', 'food' ], cafe: [ 'cafe', 'cafe' ], hardware: [ 'shop', 'goods' ], liquor: [ 'shop', 'grocery' ], phones: [ 'shop', 'goods' ], discount: [ 'shop', 'goods' ],
	gifts: [ 'shop', 'goods' ], books: [ 'shop', 'goods' ], boutique: [ 'shop', 'fashion' ], flagship: [ 'shop', 'fashion' ], shutter: [ 'shop', 'goods' ], vacant: [ 'shop', 'goods' ],
	theatre: [ 'other', 'bar' ], doorway: [ 'door', 'office' ], lobby: [ 'door', 'office' ],
};

// What the made-up ones are, by part of town: how many of each in a hundred or so.
const MIX = {
	village: { deli: 14, pizza: 7, nails: 6, laundry: 5, cleaners: 4, barber: 5, pharmacy: 3, bank: 3, bar: 8, diner: 3, restaurant: 13, cafe: 8, hardware: 3, liquor: 4, phones: 2, florist: 3, boutique: 6, books: 3, vacant: 5, shutter: 5 },
	midtown: { deli: 12, pizza: 6, nails: 3, cleaners: 2, barber: 3, pharmacy: 6, bank: 9, bar: 7, diner: 4, restaurant: 13, cafe: 12, liquor: 2, phones: 4, gifts: 6, boutique: 9, vacant: 4, shutter: 3 },
	square: { gifts: 20, flagship: 30, pizza: 8, restaurant: 14, cafe: 6, deli: 6, phones: 4, pharmacy: 4, bank: 4, boutique: 6 },
	soho: { boutique: 52, cafe: 12, restaurant: 11, books: 4, flagship: 6, deli: 4, vacant: 5, shutter: 4 },
	fifth: { flagship: 62, boutique: 24, bank: 8, cafe: 4 },
	boroughs: { deli: 17, pizza: 7, nails: 7, laundry: 8, cleaners: 4, barber: 8, pharmacy: 4, bank: 2, bar: 5, diner: 3, restaurant: 11, cafe: 5, hardware: 4, liquor: 4, phones: 4, discount: 5, florist: 2, boutique: 2, vacant: 5, shutter: 9 },
};

// (The map now and then puts another city's branch here, by its name.)
const ELSEWHERE = /[\s-](miami|chicago|boston|los angeles|las vegas|san francisco|dallas|houston|atlanta|seattle|london|lisbon|dubai|toronto|philadelphia)\)?$/i;
// The names of the made-up ones: words in one picture with the rest of the signs' (york-words.js).
export const NAMES = {
	deli: [ 'DELI & GROCERY', 'GOURMET DELI', 'STAR DELI', 'LUCKY DELI', 'CORNER GROCERY', 'FINEST DELI' ], market: [ 'FOOD MARKET', 'FRUIT & VEGETABLES' ], florist: [ 'FLOWERS' ],
	pizza: [ 'PIZZA', 'FAMOUS PIZZA', 'BIG SLICE PIZZA' ], nails: [ 'NAILS & SPA', 'PRETTY NAILS', 'LILY NAILS' ], barber: [ 'BARBER SHOP', 'HAIR SALON' ],
	laundry: [ 'LAUNDROMAT', 'WASH & FOLD' ], cleaners: [ 'DRY CLEANERS', 'FRENCH CLEANERS' ], pharmacy: [ 'PHARMACY', 'DRUGS' ], bank: [ 'HARBOR TRUST', 'FIRST CITY BANK', 'HUDSON SAVINGS' ],
	bar: [ 'THE BLUE DOOR', 'TAPROOM', "McGRADY'S" ], diner: [ 'DINER', 'COFFEE SHOP' ], restaurant: [ 'THAI KITCHEN', 'TAQUERIA', 'NOODLE HOUSE', 'TRATTORIA', 'SUSHI', 'STEAK HOUSE', 'CHINESE RESTAURANT', 'HALAL GRILL', 'FRIED CHICKEN', 'INDIAN CUISINE' ],
	cafe: [ 'COFFEE', 'ESPRESSO BAR', 'HOT BAGELS', 'BAKERY', 'DONUTS' ], hardware: [ 'HARDWARE', 'PAINT & HARDWARE' ], liquor: [ 'WINES & LIQUORS', 'LIQUORS' ], phones: [ 'PHONES & REPAIRS', 'ELECTRONICS' ],
	discount: [ '99¢ & UP', 'BARGAINS' ], gifts: [ 'GIFTS & SOUVENIRS', 'NEW YORK GIFTS' ], books: [ 'BOOKS', 'VINTAGE' ], boutique: [ 'MERCER & VINE', 'HALE', 'LUMEN', 'ATELIER NORD', 'OSLO DENIM', 'FIELD STUDY' ],
	flagship: [ 'LUMEN', 'HALE', 'OSLO DENIM', 'NEW KICKS', 'FIELD STUDY', 'PLAY HALL' ], shutter: [ 'DISCOUNT', 'HARDWARE', 'UPHOLSTERY', 'SHOE REPAIR' ], vacant: [ 'RETAIL SPACE FOR RENT', 'STORE FOR LEASE' ],
	theatre: [ 'THE MARLOWE', 'THE LYRA', 'THE HALCYON', 'THE BELMORE' ],
};

// A real shop's front, by its name, or else by what the map says it sells.
const BY_NAME = [
	[ /pizz|slice/i, 'pizza' ], [ /laundr|wash|suds/i, 'laundry' ], [ /cleaner|tailor|alteration/i, 'cleaners' ], [ /nail|spa\b|wax|brow|lash/i, 'nails' ], [ /barber|hair|salon|cuts?\b/i, 'barber' ],
	[ /pharmac|drug|\brx\b|chemist/i, 'pharmacy' ], [ /\bbank|credit union|savings|trust\b/i, 'bank' ], [ /wine|liquor|spirits/i, 'liquor' ], [ /\bdiner\b|coffee shop|luncheon/i, 'diner' ],
	[ /hardware|paint|plumb|lock|electric supply|lumber/i, 'hardware' ], [ /florist|flower|floral|plants?\b/i, 'florist' ], [ /deli\b|grocer|bodega|mini ?ma?rt|convenience|gourmet|food corp|24/i, 'deli' ],
	[ /market|produce|fruit|supermarket|foods\b|butcher|fish/i, 'market' ], [ /\bbar\b|\bpub\b|tavern|ale ?house|saloon|taproom|lounge|beer/i, 'bar' ], [ /gift|souvenir/i, 'gifts' ],
	[ /phone|mobile|wireless|cellular|electronic|computer/i, 'phones' ], [ /book|records?\b|vintage|thrift|antique/i, 'books' ], [ /99|dollar|discount|bargain|variety/i, 'discount' ],
	[ /coffee|caf[eé]|espresso|bakery|bagel|donut|tea\b/i, 'cafe' ], [ /theat(re|er)|playhouse/i, 'theatre' ],
];
const BY_KIND = { cafe: 'cafe', food: 'restaurant', bar: 'bar', health: 'pharmacy', bank: 'bank' };
const BY_ROOM = { grocery: 'deli', fashion: 'boutique', health: 'nails', office: 'phones', goods: 'books' };
export function typeOf( name, kind, room, part, wide = 6 ) {

	const said = BY_NAME.find( ( [ test ] ) => test.test( name ) )?.[ 1 ];
	// (A restaurant called "Market" or a bakery called "Bank Street" goes by what the map says.)
	const type = kind === 'bank' ? 'bank' : ( kind === 'food' || kind === 'bar' ) && said && ! /pizza|diner|bar|cafe/.test( said ) ? BY_KIND[ kind ] : kind === 'shop' && room === 'fashion' ? 'boutique' : said ?? BY_KIND[ kind ] ?? BY_ROOM[ room ] ?? 'books';
	if ( ( part === 'square' || part === 'fifth' ) && wide > 6.5 && /boutique|books|phones|gifts/.test( type ) ) return 'flagship';
	return type;

}

const R = 6371008.8;
const CELL = 50;
// The parts of town whose side streets people live in.
const TOWN = new Set( [ 'village', 'midtown', 'boroughs' ] );

// The big streets of a square: the map's own, and (Brooklyn's 7th Avenue is a "minor" road to it) those a
// good deal wider than most round them.
export function bigRoads( roads ) {

	const long = roads.map( ( [ line, width, kind ] ) => { let sum = 0; for ( let i = 2; i < line.length; i += 2 ) sum += Math.hypot( line[ i ] - line[ i - 2 ], line[ i + 1 ] - line[ i - 1 ] ); return [ width, kind === 'major' ? 0 : sum ]; } ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
	let half = long.reduce( ( sum, [ , l ] ) => sum + l, 0 ) / 2, usual = Infinity;
	for ( const [ width, l ] of long ) if ( l && ( half -= l ) <= 0 ) { usual = width; break; }
	return roads.filter( ( [ , width, kind ] ) => kind === 'major' || width >= Math.max( 9.5, usual * 1.2 ) );

}

// Things by where they are: near( x, y, reach ) lists those within reach.
function spread( list ) {

	const grid = new Map(), key = ( x, y ) => Math.floor( x / CELL ) * 100003 + Math.floor( y / CELL );
	for ( const it of list ) { const k = key( it[ 0 ], it[ 1 ] ), cell = grid.get( k ); if ( cell ) cell.push( it ); else grid.set( k, [ it ] ); }
	return ( x, y, reach, out = [] ) => {

		out.length = 0;
		for ( let cx = Math.floor( ( x - reach ) / CELL ); cx <= Math.floor( ( x + reach ) / CELL ); cx ++ ) for ( let cy = Math.floor( ( y - reach ) / CELL ); cy <= Math.floor( ( y + reach ) / CELL ); cy ++ ) {

			const cell = grid.get( cx * 100003 + cy );
			if ( cell ) for ( const it of cell ) if ( ( it[ 0 ] - x ) ** 2 + ( it[ 1 ] - y ) ** 2 < reach * reach ) out.push( it );

		}

		return out;

	};

}

const inRing = ( p, x, y ) => {

	let inside = false;
	for ( let j = 0, k = p.length - 1; j < p.length; k = j ++ ) if ( ( p[ j ].y > y ) !== ( p[ k ].y > y ) && x < ( p[ k ].x - p[ j ].x ) * ( y - p[ j ].y ) / ( p[ k ].y - p[ j ].y ) + p[ j ].x ) inside = ! inside;
	return inside;

};

// A building's straight walls: corners in one line are one wall ( the map often breaks a front into several ).
// Each: { j (its first corner), x, y (that corner), dx, dy (along it), length, off (how far its middle bulges out of the line) }.
export function straightWalls( { p, ccw } ) {

	const n = p.length, turns = [];
	for ( let i = 0; i < n; i ++ ) {

		const a = p[ ( i + n - 1 ) % n ], b = p[ i ], c = p[ ( i + 1 ) % n ];
		const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - b.x, vy = c.y - b.y, l = Math.hypot( ux, uy ) * Math.hypot( vx, vy );
		// (Sharper than 5 degrees or so.)
		turns.push( l < 1e-6 ? false : Math.abs( ux * vy - uy * vx ) / l > 0.09 || ux * vx + uy * vy < 0 );

	}

	const first = turns.indexOf( true ), out = [];
	if ( first < 0 ) return out;
	for ( let k = 0; k < n; ) {

		const i = ( first + k ) % n;
		let steps = 1;
		while ( steps < n && ! turns[ ( i + steps ) % n ] ) steps ++;
		const a = p[ i ], b = p[ ( i + steps ) % n ], length = Math.hypot( b.x - a.x, b.y - a.y );
		if ( length > 0.01 ) {

			const dx = ( b.x - a.x ) / length, dy = ( b.y - a.y ) / length, ox = ccw ? dy : - dy, oy = ccw ? - dx : dx;
			let off = 0;
			for ( let s = 1; s < steps; s ++ ) { const q = p[ ( i + s ) % n ]; off = Math.max( off, ( q.x - a.x ) * ox + ( q.y - a.y ) * oy ); }
			out.push( { j: i, x: a.x, y: a.y, dx, dy, ox, oy, length, off } );

		}

		k += steps;

	}

	return out;

}

// A wall's length shared out from end to end: [ { t0, t1, use } ], use null (a shop), 'doorway' or 'lobby'.
export function shareOut( length, { n, part, tall, doors = true } ) {

	const from = 0.12, to = length - 0.12, room = to - from, tower = tall > 27, out = [];
	const big = part === 'square' ? 11 : part === 'fifth' ? 13 : part === 'soho' ? 7.6 : tower ? 7.4 : 5.6;
	// The doors up to the flats: a walk-up of its own has one at an end, a long row one each 15 m or so.
	const walkUp = doors && ! tower && tall > 7 && part !== 'square' && part !== 'fifth' && room > 5.2;
	const lobby = doors && tower && room > 17;
	const lots = walkUp ? Math.max( 1, Math.round( room / 13 ) ) : lobby ? 2 : 1, left = hash( n + 1 ) < 0.5;
	let at = from;
	for ( let lot = 0; lot < lots; lot ++ ) {

		const end = lot === lots - 1 ? to : lobby ? from + room * ( 0.36 + hash( n + 2 ) * 0.28 ) : from + room * ( lot + 1 ) / lots;
		if ( lobby && lot === 1 ) { const wide = Math.min( 5.6, 3.6 + hash( n + 3 ) * 2.4 ); out.push( { t0: at, t1: at + wide, use: 'lobby' } ); at += wide; }
		const door = walkUp ? 1.36 : 0;
		if ( door && left ) { out.push( { t0: at, t1: at + door, use: 'doorway' } ); at += door; }
		const stop = door && ! left ? end - door : end, wide = stop - at;
		const count = Math.max( 1, Math.min( Math.floor( wide / 3.1 ), Math.round( wide / ( big * ( 0.8 + hash( n + lot * 5 + 4 ) * 0.45 ) ) ) ) );
		let sum = 0;
		const shares = [];
		for ( let k = 0; k < count; k ++ ) { const s = 0.72 + hash( n + lot * 31 + k * 7 + 6 ) * 0.62; shares.push( s ); sum += s; }
		for ( const s of shares ) { const w = wide * s / sum; out.push( { t0: at, t1: at + w, use: null } ); at += w; }
		at = stop;
		if ( door && ! left ) { out.push( { t0: at, t1: at + door, use: 'doorway' } ); at += door; }

	}

	return out;

}

/**
 * The fronts of a square, a part at a time (slices.js).
 * @param shops the map's, the surest first (place-shops.js), or null where they weren't asked for
 * @param footprints build.js's, with each one's `style` and `storey` (its floors' height, m)
 * @param street( e, n ) whether a spot's on a street; main( e, n ) on an avenue or another big one; built( e, n ) in a building
 * @param origin the square's middle, [ lat, lon ], cos its east-west scale; near where the drive starts
 * @returns [ { f, j, a: { x, y }, dx, dy (its wall), ox, oy (out of it), t0, t1 (m along), off, name, kind, room, type, part, n, real, tall, deep (its sidewalk, m), round (the corner it's carried on round: the front it goes with), painted (an old advert on the side wall by it) } ]
 */
export function* yorkFronts( shops, footprints, { region, street, main, built, origin, cos = Math.cos( origin[ 0 ] * Math.PI / 180 ), near = [ 0, 0 ], most = Infinity } ) {

	const rules = FRONT_RULES[ region ];
	const project = ( lat, lon ) => [ ( lon - origin[ 1 ] ) * Math.PI / 180 * R * cos, ( lat - origin[ 0 ] ) * Math.PI / 180 * R ];
	const parts = rules.parts.map( ( { at, ...rest } ) => ( { ...rest, at: project( ...at ) } ) );
	const lines = LINES.map( ( { line: [ a, b, c, d ], ...rest } ) => ( { ...rest, a: project( a, b ), b: project( c, d ) } ) );
	const bare = BARE.map( ( [ lat, lon, reach ] ) => [ ...project( lat, lon ), reach ] );
	const lineAt = ( x, y ) => lines.find( ( { a, b } ) => {

		const ux = b[ 0 ] - a[ 0 ], uy = b[ 1 ] - a[ 1 ], t = ( ( x - a[ 0 ] ) * ux + ( y - a[ 1 ] ) * uy ) / ( ux * ux + uy * uy );
		return t > 0 && t < 1 && Math.abs( ( x - a[ 0 ] ) * uy - ( y - a[ 1 ] ) * ux ) / Math.hypot( ux, uy ) < 34;

	} );

	// --- the walls that look onto a street, shared out in fronts ---------------------------------------
	const walls = [];
	let count = 0;
	for ( const [ i, f ] of footprints.entries() ) {

		if ( ++ count % 12 === 0 ) yield;
		if ( f.raised || f.parkade || f.wet || f.leans || f.top - f.foot < 3.6 ) continue;
		const tall = f.top - f.foot, own = [];
		for ( const w of straightWalls( f ) ) {

			if ( w.length < 3.2 || w.off > 0.8 ) continue;
			const mx = w.x + w.dx * w.length / 2, my = w.y + w.dy * w.length / 2;
			if ( bare.some( ( [ x, y, reach ] ) => Math.hypot( x - mx, y - my ) < reach ) ) continue;
			const place = parts.find( ( { at, reach } ) => ( at[ 0 ] - mx ) ** 2 + ( at[ 1 ] - my ) ** 2 < reach * reach );
			const walk = place?.walk ?? rules.walk;
			// Straight out from it, a street before another building: [ how far, whether it's a big one ].
			const looks = t => {

				const x = w.x + w.dx * t, y = w.y + w.dy * t, from = w.off + 0.7;
				for ( let d = from; d < walk; d += 1.3 ) {

					if ( built( x + w.ox * d, y + w.oy * d ) ) return null;
					if ( street( x + w.ox * d, y + w.oy * d ) ) return [ d, main( x + w.ox * ( d + 1.5 ), y + w.oy * ( d + 1.5 ) ) ];

				}

				return null;

			};

			const seen = ( w.length > 12 ? [ 0.5, 0.2, 0.8 ] : [ 0.5 ] ).map( s => looks( w.length * s ) ).filter( Boolean );
			if ( ! seen.length || ( w.length > 12 && seen.length < 2 ) ) continue;
			const line = lineAt( mx, my );
			const big = seen.some( s => s[ 1 ] ), part = place?.part ?? ( line?.part ?? ( f.style === 'cast_iron' ? 'soho' : tall > 34 ? rules.tower : rules.base ) );
			const n = i * 997 + w.j * 61 + 13;
			const wall = { f, i, ...w, mx, my, tall, big, part, quiet: !! line?.quiet && big, deep: seen[ 0 ][ 0 ], n, looks, line, bays: [], real: 0 };
			// (Fifth Avenue's shops are on the avenue, not down its side streets.)
			if ( part === 'fifth' && ! big ) wall.part = rules.tower;
			wall.bays = shareOut( w.length, { n, part: wall.part, tall } ).map( ( bay, k ) => ( { ...bay, k, wall, shop: null, x: w.x + w.dx * ( bay.t0 + bay.t1 ) / 2, y: w.y + w.dy * ( bay.t0 + bay.t1 ) / 2 } ) );
			walls.push( wall );
			own.push( wall );

		}

		for ( const wall of own ) wall.beside = own;

	}

	yield;

	// --- the real shops --------------------------------------------------------------------------------
	const real = ( shops ?? [] ).filter( shop => ! ELSEWHERE.test( shop[ 2 ] ) ).map( ( [ x, y, name, kind, room ] ) => [ x / 10, y / 10, { name, kind, room } ] );
	const baysNear = spread( walls.flatMap( wall => wall.bays.filter( bay => ! bay.use ).map( bay => [ bay.x, bay.y, bay ] ) ) ), found = [];
	for ( const [ s, [ x, y, shop ] ] of real.entries() ) {

		if ( s % 40 === 39 ) yield;
		let best = null, least = Infinity;
		for ( const [ bx, by, bay ] of baysNear( x, y, 45, found ) ) {

			if ( bay.shop ) continue;
			const far = Math.hypot( bx - x, by - y );
			if ( far > least + 6 ) continue;
			const own = inRing( bay.wall.f.p, x, y );
			if ( far > 9 && ! own ) continue;
			const score = far - ( own ? 6 : 0 );
			if ( score < least ) { least = score; best = bay; }

		}

		if ( ! best ) continue;
		best.shop = { ...shop, real: true };
		best.wall.real ++;

	}

	yield;

	// --- how much of a shopping street each wall is ------------------------------------------------------
	const taken = spread( walls.flatMap( wall => wall.bays.filter( bay => bay.shop ).map( bay => [ bay.x, bay.y, bay ] ) ) );
	const wallsNear = spread( walls.map( wall => [ wall.mx, wall.my, wall ] ) );
	for ( const [ k, wall ] of walls.entries() ) {

		if ( k % 40 === 39 ) yield;
		const { mx, my, ox, oy, f, big } = wall;
		// The real shops on its own side of its own street, and half as much for those across it.
		let along = 0;
		for ( const [ x, y, { wall: other } ] of taken( mx, my, 80 + wall.length / 2, found ) ) {

			const same = other.ox * ox + other.oy * oy, out = ( x - mx ) * ox + ( y - my ) * oy;
			if ( same > 0.85 && Math.abs( out ) < 9 ) along ++;
			else if ( same < - 0.85 && out > 8 && out < 45 && Math.abs( ( x - mx ) * oy - ( y - my ) * ox ) < 50 ) along += 0.4;

		}
		wall.along = along;
		const joined = ! f.house || wall.deep < 8;
		if ( wall.part === 'square' || wall.part === 'fifth' ) wall.share = big || along > 1 || wall.deep > 14 ? 1 : 0.6;
		else if ( wall.part === 'soho' ) wall.share = big || along > 1 || ! shops ? 1 : 0.7;
		else if ( ! shops ) wall.share = ! big || wall.quiet || ! joined ? 0 : region === 'nyc' ? 1 : wall.deep < 9 ? 0.85 : 0;
		// ( Manhattan's avenues have no blank walls down at the street, whether or not the map knows their shops. )
		else if ( big && region === 'nyc' && ! wall.quiet ) wall.share = along > 0.9 || joined ? 1 : 0.6;
		else if ( big ) wall.share = wall.quiet ? ( along > 4 ? 0.6 : 0 ) : along > 2 ? 1 : along > 0.9 ? 0.85 : joined && along ? 0.55 : 0;
		else wall.share = along > 5 ? 1 : along > 3.5 ? 0.8 : along > 2.2 ? 0.45 : along > 1.6 ? 0.2 : 0;

	}

	yield;

	// --- the fronts between, and the corners -------------------------------------------------------------
	const fronts = [];
	const frontOf = ( bay, shop, extra ) => {

		const { wall } = bay, n = wall.n + bay.k * 7;
		const front = { f: wall.f, j: wall.j, a: { x: wall.x, y: wall.y }, dx: wall.dx, dy: wall.dy, ox: wall.ox, oy: wall.oy, t0: bay.t0, t1: bay.t1, off: wall.off, part: wall.part, n, tall: wall.tall, deep: wall.deep, big: wall.big, wall: wall.n, long: wall.length,
			round: null, ...shop, ...extra, far: Math.hypot( bay.x - near[ 0 ], bay.y - near[ 1 ] ) };
		bay.front = front;
		fronts.push( front );
		return front;

	};

	const made = ( bay, last ) => {

		const { wall } = bay, n = wall.n + bay.k * 7 + 5, mix = MIX[ wall.part ];
		const wide = bay.t1 - bay.t0, all = Object.entries( mix );
		const total = all.reduce( ( sum, [ , share ] ) => sum + share, 0 );
		for ( let go = 0; ; go ++ ) {

			let roll = hash( n + go * 101 ) * total, type = all[ 0 ][ 0 ];
			for ( const [ name, share ] of all ) if ( ( roll -= share ) < 0 ) { type = name; break; }
			// (Not the same as next door, nor a bank or a big shop in a slip of a place.)
			if ( go < 6 && ( type === last || ( wide < 4.2 && /bank|flagship|diner|pharmacy/.test( type ) ) || ( wide > 9 && /nails|barber|florist|cleaners|shutter/.test( type ) ) ) ) continue;
			const names = NAMES[ type ], [ kind, room ] = TYPES[ type ];
			return { name: names[ Math.floor( hash( n + 9 ) * names.length ) ], kind, room, type, real: false };

		}

	};

	for ( const [ w, wall ] of walls.entries() ) {

		if ( w % 60 === 59 ) yield;
		const { share, bays, part } = wall;
		if ( ! share && ! wall.real ) continue;
		// A theatre on the side streets by Times Square: one front the width of its house.
		if ( part === 'square' && ! wall.real && wall.length > 13 && wall.tall < 60 && wall.deep < 9 && Math.abs( wall.oy ) > 0.75 && ( wall.f.style === 'theatre' || hash( wall.n + 3 ) < 0.3 ) ) {

			const wide = Math.min( wall.length - 0.4, 24 ), t0 = ( wall.length - wide ) / 2, k = Math.floor( hash( wall.n + 4 ) * NAMES.theatre.length );
			frontOf( { t0, t1: t0 + wide, k: 0, wall, x: wall.mx, y: wall.my }, { name: NAMES.theatre[ k ], kind: 'other', room: 'bar', type: 'theatre', real: false } );
			continue;

		}

		let last = '';
		for ( const [ k, bay ] of bays.entries() ) {

			if ( bay.shop ) {

				const type = typeOf( bay.shop.name, bay.shop.kind, bay.shop.room, part, bay.t1 - bay.t0 );
				frontOf( bay, { ...bay.shop, type } );
				last = type;
				continue;

			}

			// (Runs of them, not one here and one there; on a side street, between two that are real.)
			const between = ! share ? false : hash( wall.n * 3 + Math.floor( k / 4 ) ) < share;
			const linked = wall.real && [ - 1, 1 ].some( s => bays[ k + s ]?.shop ) && wall.along > 2;
			if ( ! between && ! linked ) continue;
			// (Down a side street only hard by a real one: the rest of the block's houses.)
			if ( ! wall.big && shops && TOWN.has( part ) && ! linked && ! taken( bay.x, bay.y, 22, found ).some( ( [ , , { wall: other } ] ) => other.ox * wall.ox + other.oy * wall.oy > 0.85 ) ) continue;
			// (Its own middle has to look onto the street too: not into a nook, nor at a stair.)
			if ( wall.length > 12 && ! wall.looks( ( bay.t0 + bay.t1 ) / 2 ) ) continue;
			if ( bay.use ) { frontOf( bay, { name: '', kind: 'door', room: 'office', type: bay.use, real: false } ); continue; }
			const shop = made( bay, last );
			frontOf( bay, shop );
			last = shop.type;

		}

	}

	yield;

	// The corner shop, carried on round the corner: the first front down a side street from an avenue's.
	for ( const wall of walls ) {

		if ( wall.big || wall.share > 0.65 ) continue;
		for ( const other of wall.beside ) {

			if ( ! other.big || other.share < 0.8 || Math.abs( other.ox * wall.ox + other.oy * wall.oy ) > 0.6 ) continue;
			for ( const end of [ 0, 1 ] ) {

				const cx = wall.x + wall.dx * wall.length * end, cy = wall.y + wall.dy * wall.length * end;
				for ( const far of [ 0, 1 ] ) if ( Math.hypot( other.x + other.dx * other.length * far - cx, other.y + other.dy * other.length * far - cy ) < 0.6 ) {

					const row = far ? [ ...other.bays ].reverse() : other.bays, first = row.find( bay => bay.front && ! bay.use )?.front;
					const mine = ( end ? [ ...wall.bays ].reverse() : wall.bays ).filter( bay => ! bay.use );
					if ( ! first || first.type === 'theatre' || ! mine.length || mine[ 0 ].front ) continue;
					frontOf( mine[ 0 ], { name: first.name, kind: first.kind, room: first.room, type: first.type, real: false }, { round: first, part: first.part } );

				}

			}

		}

	}

	const corners = new Set();
	// And where two quiet streets meet, the odd corner bodega under a walk-up.
	for ( const wall of walls ) {

		if ( wall.share || wall.real || wall.quiet || wall.f.house || wall.tall > 27 || wall.tall < 7 || hash( wall.i * 7 + 3 ) > 0.3 ) continue;
		for ( const other of wall.beside ) {

			if ( other === wall || other.share || other.real || Math.abs( other.ox * wall.ox + other.oy * wall.oy ) > 0.6 || other.length < wall.length ) continue;
			for ( const [ end, far ] of [ [ 0, 1 ], [ 1, 0 ] ] ) {

				if ( Math.hypot( other.x + other.dx * other.length * far - wall.x - wall.dx * wall.length * end, other.y + other.dy * other.length * far - wall.y - wall.dy * wall.length * end ) > 0.6 ) continue;
				const [ mine, its ] = [ [ wall, end ], [ other, far ] ].map( ( [ w, last ] ) => ( last ? [ ...w.bays ].reverse() : w.bays ).find( bay => ! bay.use && ! bay.front ) );
				if ( ! mine || ! its || corners.has( wall.f ) ) continue;
				corners.add( wall.f );
				const type = [ 'deli', 'deli', 'deli', 'laundry', 'bar', 'cafe', 'pizza' ][ Math.floor( hash( wall.n + 77 ) * 7 ) ], names = NAMES[ type ];
				const first = frontOf( mine, { name: names[ Math.floor( hash( wall.n + 78 ) * names.length ) ], kind: TYPES[ type ][ 0 ], room: TYPES[ type ][ 1 ], type, real: false } );
				frontOf( its, { name: first.name, kind: first.kind, room: first.room, type, real: false }, { round: first } );

			}

		}

	}

	yield;

	const MODERN = new Set( [ 'ribbon', 'piers_glass', 'mies', 'metal_panel', 'rockefeller', 'glass_fins', 'glass_dark', 'curtain' ] ); // (Nobody painted those.)
	// Old painted adverts, high on the side wall of a building that stands over the one next door: the front at
	// that end of it carries it. `painted`: { end (0 the wall's start, 1 its end), k (which), from, to (m, the scene's heights), deep (how far back it runs) }.
	const boxes = footprints.map( f => { let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity; for ( const { x, y } of f.p ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); } return [ x0, x1, y0, y1 ]; } );
	const blocks = new Map(), block = ( x, y ) => Math.floor( x / 40 ) * 65536 + Math.floor( y / 40 );
	for ( const [ i, [ x0, x1, y0, y1 ] ] of boxes.entries() ) for ( let x = Math.floor( x0 / 40 ); x <= Math.floor( x1 / 40 ); x ++ ) for ( let y = Math.floor( y0 / 40 ); y <= Math.floor( y1 / 40 ); y ++ ) { const key = x * 65536 + y, list = blocks.get( key ); if ( list ) list.push( i ); else blocks.set( key, [ i ] ); }
	const topAt = ( x, y ) => { let top = 0; for ( const i of blocks.get( block( x, y ) ) ?? [] ) { const b = boxes[ i ]; if ( x > b[ 0 ] && x < b[ 1 ] && y > b[ 2 ] && y < b[ 3 ] && footprints[ i ].top > top && inRing( footprints[ i ].p, x, y ) ) top = footprints[ i ].top; } return top; };
	let looked = 0;
	for ( const wall of walls ) {

		const { f, tall } = wall;
		if ( ! wall.big || tall < 13 || tall > 70 || wall.part === 'square' || wall.part === 'fifth' || MODERN.has( f.style ) || hash( wall.i * 11 + 7 ) > 0.45 ) continue;
		if ( ++ looked % 6 === 0 ) yield;
		for ( const end of [ 0, 1 ] ) {

			const front = ( end ? wall.bays.at( - 1 ) : wall.bays[ 0 ] ).front, way = end ? 1 : - 1;
			if ( ! front ) continue;
			const cx = wall.x + wall.dx * wall.length * end, cy = wall.y + wall.dy * wall.length * end;
			const side = straightWalls( f ).find( ( { x, y, dx, dy, ox, oy, length } ) => length > 7 && ( ox * wall.dx + oy * wall.dy ) * way > 0.985 && Math.min( Math.hypot( x - cx, y - cy ), Math.hypot( x + dx * length - cx, y + dy * length - cy ) ) < 0.4 );
			if ( ! side ) continue;
			// ( Not where a street runs beside it: that's a front too, with windows. )
			let open = false, next = 0;
			for ( let d = 1; d < 15 && ! open; d += 2 ) open = street( cx + wall.dx * way * d - wall.ox * 5, cy + wall.dy * way * d - wall.oy * 5 );
			if ( open ) continue;
			const deep = Math.min( side.length - 0.8, 13.5 );
			for ( const d of [ 1.5, deep * 0.5, deep ] ) next = Math.max( next, topAt( cx + wall.dx * way * 1.2 - wall.ox * d, cy + wall.dy * way * 1.2 - wall.oy * d ) );
			const from = Math.max( next, f.foot + 6 ) + 0.9, to = Math.min( f.top - 1.3, from + ( deep - 0.8 ) * 0.52 );
			if ( to - from < 3 ) continue;
			front.painted = { end, k: Math.floor( hash( wall.i * 13 + 5 ) * 8 ), from, to, deep: Math.min( deep, 0.8 + ( to - from ) * 2 ) };
			break;

		}

	}

	yield;
	fronts.sort( ( p, q ) => p.far - q.far );
	if ( fronts.length > most ) fronts.length = most;
	return fronts;

}
