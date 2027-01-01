// The working places along a main road, from the open map's records of businesses: car dealers with their new cars out in rows, garages
// with their doors up, drive-throughs, car washes and self-storage. Which building is whose, which of its walls is the front, and where the
// cars stand. trade.js draws them. Plain sums, tested in node (scripts/test-city-trade.mjs).
import { fromLine, inside, wallsOf } from './services-plan.js';
import { DEEP, STALL } from './car-parks.js';

// By the map's own word for a business, and, for some, what it calls itself. First match wins.
const KINDS = [
	[ 'dealer', /^(used_|new_)?auto_dealer$|^motorcycle_dealer$/, null ],
	[ 'wash', /^car_wash$/, null ],
	[ 'storage', /^(self_)?storage_facility$/, /storage|lager|stockage|almacen|almacén|depot/i ],
	[ 'fast', /^fast_food_restaurant$/, null ],
	[ 'repair', /^(automotive_repair|auto_body_shop|automotive_service|tire_(shop|dealer_and_repair)|auto_glass_service|truck_repair|auto_electrical_repair|oil_change_station|transmission_repair)$/, null ],
	[ 'market', /^(grocery_store|supermarket)$/, /super|hyper|market|march[eé]|markt|mercado|foods?\b|grocer|safeway|save.?on|no ?frills|t ?& ?t|h ?mart|loblaw|sobeys|metro\b|iga\b|walmart|costco|kroger|trader joe|publix|aldi|lidl|tesco|sainsbury|asda|morrisons|waitrose|co-?op|carrefour|auchan|leclerc|intermarch|rewe|edeka|netto|penny|spar|migros|billa|albert heijn|jumbo|ica\b|coles|woolworths|countdown|mercadona|esselunga|conad|マルエツ|スーパー|イオン|西友|超市|마트/i ],
	[ 'cinema', /^(movie_theater|theatre_venue|theater|theatrical_production)$/, /cinema|cine\b|cin[eé]\b|cineplex|theat(re|er)|movie|odeon|playhouse|opera|kino|teatro?\b|th[eé][aâ]tre|シネマ|映画|劇場|影城|戲院|극장/i ],
	[ 'hotel', /^(hotel|motel|hostel|resort|lodging|inn|bed_and_breakfast)$/, /hotel|h[oô]tel|hostel|motel|\binn\b|suites|lodge|hyatt|hilton|marriott|sheraton|westin|ramada|ホテル|酒店|호텔/i ],
];
// (Those that only add a porch and a sign over their door: whatever shops share the building stay.)
const OVER = new Set( [ 'cinema', 'hotel', 'market' ] );
// (Somebody who sells for a dealer, or comes to you, isn't a place.)
const NOT_ONE = /mobile|sales (rep|consult|excell)|\b(broker|finance|insurance|locksmith|towing|academy|school|reviews?|booking|agency|apartments?|residences|supplies|productions?|company|society|conference|catering|wholesale)\b/i;

// (A record nobody's sure of may be a salesman's own name, which doesn't go on a wall: only one that says what it does.)
const SAYS = /auto|motor|\bcars?\b|garage|tyre|tire|wash|storage|lube|collision|glass|brake|muffler|transmission|radiator|burger|pizza|chicken|donut|taco|grill|truck|tuning|werkstatt|officine|taller/i;
export const saysSo = name => SAYS.test( name );

/** What a business is, of those drawn here, or null. */
export function tradeOf( category, name = '' ) {

	if ( ! category || NOT_ONE.test( name ) ) return null;
	return KINDS.find( ( [ , test, called ] ) => test.test( category ) && ( ! called || called.test( name ) ) )?.[ 0 ] ?? null;

}

// The buildings each can be in (m², m), the shortest front, how near another of its kind may be, and how many shops may share the building.
const FITS = {
	dealer: { least: 140, most: 9000, high: 16, front: 9, apart: 42, shared: 4, near: 26 },
	wash: { least: 45, most: 1200, high: 9, front: 4.6, apart: 60, shared: 1, near: 14 },
	storage: { least: 220, most: 30000, high: 18, front: 9, apart: 60, shared: 2, near: 20 },
	fast: { least: 90, most: 720, high: 9, front: 7, apart: 30, shared: 1, near: 12 },
	repair: { least: 70, most: 3200, high: 11, front: 5.4, apart: 14, shared: 2, near: 9 },
	market: { least: 650, most: 20000, high: 20, front: 12, apart: 60, shared: 7, near: 14 },
	cinema: { least: 260, most: 24000, high: 70, front: 8, apart: 34, shared: 90, near: 12 },
	hotel: { least: 160, most: 16000, high: 420, front: 7, apart: 26, shared: 90, near: 12 },
};
const FIRST = [ 'dealer', 'fast', 'wash', 'storage', 'repair', 'market', 'cinema', 'hotel' ];
const hash = s => { let h = 2166136261; for ( const c of String( s ) ) h = Math.imul( h ^ c.charCodeAt( 0 ), 16777619 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
const MOST = 90, CARS = 420, EACH = 46;

/**
 * @param trades [ [ east, north (m), kind, how sure, name ] ]
 * @param buildings [ { ring (m), area, high, house } ], the same ones the caller wants marked
 * @param streets [ [ x0, y0, x1, y1, half its width ] ]; shops [ [ east * 10, north * 10 ... ] ] the shops known of
 * @param free( x, y ) whether nothing's built there and it's no road; lie( x, y ) the ground's height
 * @param paved( x, y ) whether the ground's a works' or a shop's own paving
 * @param bays the stalls of the car parks (car-parks.js): a dealer's are full
 * @returns { list: [ { kind, name, seed, at, out, long, high, room, doors: [ { at, out, long } ], lane, index (its building) } ], cars: [ [ e, n, heading, number ] ] }
 */
export function planTrades( trades, buildings, { streets = [], shops = [], free = () => true, paved = () => false, lie = () => 0, bays = [], half = Infinity, most = MOST, cars: many = CARS } = {} ) {

	const C = 40, key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C ), cells = new Map(), put = ( map, k, v ) => map.has( k ) ? map.get( k ).push( v ) : map.set( k, [ v ] );
	buildings.forEach( ( b, index ) => {

		if ( b.house || b.area < 45 ) return;
		const xs = b.ring.map( q => q[ 0 ] ), ys = b.ring.map( q => q[ 1 ] );
		for ( let x = Math.floor( Math.min( ...xs ) / C ); x <= Math.floor( Math.max( ...xs ) / C ); x ++ ) for ( let y = Math.floor( Math.min( ...ys ) / C ); y <= Math.floor( Math.max( ...ys ) / C ); y ++ ) put( cells, x * 65536 + y, index );

	} );
	const ways = new Map();
	for ( const s of streets ) for ( let x = Math.floor( Math.min( s[ 0 ], s[ 2 ] ) / C ) - 1; x <= Math.floor( Math.max( s[ 0 ], s[ 2 ] ) / C ) + 1; x ++ ) for ( let y = Math.floor( Math.min( s[ 1 ], s[ 3 ] ) / C ) - 1; y <= Math.floor( Math.max( s[ 1 ], s[ 3 ] ) / C ) + 1; y ++ ) put( ways, x * 65536 + y, s );
	// The building a spot's in, or the nearest within `near` m.
	const ownerOf = ( x, y, near ) => {

		let best = - 1, least = near;
		const seen = new Set();
		for ( const dx of [ 0, - C, C ] ) for ( const dy of [ 0, - C, C ] ) for ( const i of cells.get( key( x + dx, y + dy ) ) ?? [] ) {

			if ( seen.has( i ) ) continue;
			seen.add( i );
			const { ring } = buildings[ i ];
			if ( inside( ring, x, y ) ) return i;
			for ( let k = 0, j = ring.length - 1; k < ring.length; j = k ++ ) { const d = Math.hypot( ...fromLine( x, y, ...ring[ j ], ...ring[ k ] ) ); if ( d < least ) { least = d; best = i; } }

		}
		return best;

	};
	const tenants = new Map();
	for ( const [ e, n ] of shops ) { const i = ownerOf( e / 10, n / 10, 0.5 ); if ( i >= 0 ) tenants.set( i, ( tenants.get( i ) ?? 0 ) + 1 ); }
	// How far out from a spot on a wall it's clear (m), for somebody `wide` m across.
	const clearOf = ( x, y, nx, ny, wide, far ) => { let d = 1; for ( ; d <= far; d += 1 ) if ( ! [ - wide / 2, 0, wide / 2 ].every( u => free( x + nx * d - ny * u, y + ny * d + nx * u ) ) ) break; return d - 1; };
	const list = [], taken = new Set(), level = ( x, y, nx, ny, long ) => { const hs = [ - 0.5, 0, 0.5 ].map( k => lie( x - ny * k * long + nx, y + nx * k * long + ny ) ); return Math.max( ...hs ) - Math.min( ...hs ); };
	for ( const [ x, y, kind, , name ] of [ ...trades ].sort( ( a, b ) => FIRST.indexOf( a[ 2 ] ) - FIRST.indexOf( b[ 2 ] ) || b[ 3 ] - a[ 3 ] ) ) {

		// (Where there's only room for some, a third is kept for the hotels, cinemas and supermarkets, which come last.)
		const fits = FITS[ kind ];
		if ( ! fits || list.length >= ( OVER.has( kind ) ? most : most * 0.65 ) || Math.max( Math.abs( x ), Math.abs( y ) ) > half ) continue;
		const index = ownerOf( x, y, fits.near ), b = buildings[ index ];
		if ( ! b || taken.has( index ) || b.area < fits.least || b.area > fits.most || b.high > fits.high || b.high < 2.7 || ( tenants.get( index ) ?? 0 ) > fits.shared ) continue;
		const walls = wallsOf( b.ring ).map( wall => {

			const at = [ ( wall.a[ 0 ] + wall.b[ 0 ] ) / 2, ( wall.a[ 1 ] + wall.b[ 1 ] ) / 2 ], { nx, ny, long } = wall, wide = Math.min( long, 9 );
			let room = 60, faces = 0.3;
			for ( const [ x0, y0, x1, y1, w ] of ways.get( key( ...at ) ) ?? [] ) {

				const [ dx, dy ] = fromLine( at[ 0 ] + nx * 2, at[ 1 ] + ny * 2, x0, y0, x1, y1 ), d = Math.hypot( dx, dy ), to = ( dx * nx + dy * ny ) / ( d || 1 );
				if ( to > 0.6 && d + 2 - w < room ) { room = d + 2 - w; faces = to; }

			}
			const clear = clearOf( ...at, nx, ny, wide, 18 );
			return { at, out: [ nx, ny ], long, room: Math.min( room, clear + 0.5 ), clear, tilt: level( ...at, nx, ny, Math.min( long, kind === 'market' ? 17 : OVER.has( kind ) ? 9 : 36 ) ), score: Math.min( long, 30 ) * faces / ( 16 + room ) * Math.min( 1, clear / ( kind === 'fast' ? 3 : 8 ) ) };

		} );
		const good = walls.filter( w => w.long >= fits.front && w.clear >= 2 && w.tilt < 1.6 ).sort( ( p, q ) => q.score - p.score ), front = good[ 0 ];
		if ( ! front || list.some( one => one.kind === kind && Math.hypot( one.at[ 0 ] - front.at[ 0 ], one.at[ 1 ] - front.at[ 1 ] ) < fits.apart ) ) continue;
		const one = { kind, name, seed: hash( name + Math.round( x ) ), at: front.at, out: front.out, long: front.long, room: front.room, high: b.high, index, ...OVER.has( kind ) ? { over: true } : {} };
		if ( kind === 'storage' ) one.doors = good.filter( w => w.clear >= 3.5 ).slice( 0, 6 ).map( ( { at, out, long } ) => ( { at, out, long } ) );
		// (The lane goes along a side with the width for it, past the window.)
		if ( kind === 'fast' ) { const side = good.filter( w => w !== front && w.long > 9 && w.clear >= 5.5 ).sort( ( p, q ) => q.long - p.long )[ 0 ]; if ( side ) one.lane = { at: side.at, out: side.out, long: side.long }; }
		// (A porch needs a sidewalk, and may be a motel's with a drive under it.)
		if ( one.over && front.room < ( kind === 'market' ? 2 : 2.6 ) ) continue;
		taken.add( index );
		list.push( one );

	}

	// The cars: a dealer's for sale, in every stall near and in a row across its front; those waiting at a window; one at a garage's door.
	const cars = [], stood = new Map(), stand = ( e, n, heading, k ) => {

		if ( cars.length >= many || Math.max( Math.abs( e ), Math.abs( n ) ) > half ) return false;
		for ( const dx of [ 0, - C, C ] ) for ( const dy of [ 0, - C, C ] ) for ( const q of stood.get( key( e + dx, n + dy ) ) ?? [] ) if ( Math.hypot( q[ 0 ] - e, q[ 1 ] - n ) < 2.3 ) return false;
		cars.push( [ e, n, heading, k ] ); put( stood, key( e, n ), [ e, n ] );
		return true;

	};
	const open = ( e, n, heading ) => { const sx = Math.sin( heading ), sy = Math.cos( heading ); return [ - 2.3, 0, 2.3 ].every( v => [ - 0.95, 0.95 ].every( u => free( e + sx * v + sy * u, n + sy * v - sx * u ) ) ); };
	const stalls = [];
	if ( list.some( one => one.kind === 'dealer' ) ) for ( let k = 0; k + 3 < bays.length; k += 4 ) {

		const turn = bays[ k + 2 ] / 50 * Math.PI / 180, ix = Math.sin( turn ), iy = Math.cos( turn );
		for ( let i = 0; i < bays[ k + 3 ]; i ++ ) { const along = ( i + 0.5 ) * STALL; stalls.push( [ bays[ k ] / 10 + iy * along + ix * DEEP / 2, bays[ k + 1 ] / 10 - ix * along + iy * DEEP / 2, turn, k * 31 + i ] ); }

	}
	for ( const one of list ) {

		const { kind, at: [ x, y ], out: [ nx, ny ], long, room, seed } = one, spot = ( u, d ) => [ x - ny * u + nx * d, y + nx * u + ny * d ], facing = Math.atan2( nx, ny );
		if ( kind === 'dealer' ) {

			let n = 0;
			if ( room > 9 ) for ( let u = - Math.min( 20, long / 2 + 5 ); u <= Math.min( 20, long / 2 + 5 ) && n < 14; u += 3 ) { const [ e, k ] = spot( u, Math.min( room - 3.4, 11 ) ), turn = facing + 0.5; if ( open( e, k, turn ) && stand( e, k, turn, seed % 9973 + n ) ) n ++; }
			// (And where its yard's only known to be paved, in rows either side of lanes to walk them by.)
			const fill = ( sides, least ) => { for ( let r = 0; r < 9 && n < least; r ++ ) for ( const s of sides ) for ( let u = - 40.5; u <= 40.5 && n < least; u += 2.8 ) {

				const d = s > 0 ? 9 + Math.floor( r / 2 ) * 17 + ( r % 2 ) * 5.4 : - ( 4 + Math.floor( r / 2 ) * 17 + ( r % 2 ) * 5.4 ), [ e, k ] = spot( u, d );
				if ( Math.hypot( u, d ) > 46 || ! paved( e, k ) || ! open( e, k, facing ) ) continue;
				if ( list.some( other => other !== one && Math.hypot( other.at[ 0 ] - e, other.at[ 1 ] - k ) < Math.hypot( u, d ) ) ) continue;
				if ( stand( e, k, facing + ( r % 2 ? Math.PI : 0 ), Math.round( Math.abs( u * 7 + d * 31 ) ) + seed % 97 ) ) n ++;

			} };
			fill( [ 1 ], 24 );
			for ( const [ e, k, turn, id ] of stalls.filter( s => Math.hypot( s[ 0 ] - x, s[ 1 ] - y ) < 48 ).sort( ( p, q ) => Math.hypot( p[ 0 ] - x, p[ 1 ] - y ) - Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) ) ) { if ( n >= EACH ) break; if ( id % 9 && free( e, k ) && stand( e, k, turn, id ) ) n ++; }
			fill( [ 1, - 1 ], EACH );

		} else if ( kind === 'repair' && room > 6.5 ) { const { shift, W, n } = baysOf( one ), [ e, k ] = spot( shift + ( seed % n - ( n - 1 ) / 2 ) * W, 3.4 ); if ( open( e, k, facing ) ) stand( e, k, facing + Math.PI, seed % 997 ); }
		else if ( kind === 'wash' && room > 8 ) { const [ e, k ] = spot( 0, 4.6 ); if ( open( e, k, facing ) ) stand( e, k, facing + Math.PI, seed % 997 ); }
		if ( one.lane ) {

			const { at: [ a, b ], out: [ ox, oy ], long: l } = one.lane;
			for ( let k = 0; k < 2 + seed % 2; k ++ ) { const u = 1.5 - k * 6.2, e = a - oy * u + ox * 2.5, n = b + ox * u + oy * 2.5, turn = Math.atan2( - oy, ox ); if ( Math.abs( u ) < l / 2 + 4 && open( e, n, turn ) ) stand( e, n, turn, seed % 991 + k ); }

		}

	}
	return { list, cars };

}

/** A garage's doors: how many, how wide each with its post (m), and how far off the front's middle they are. */
export function baysOf( { long, seed } ) {

	const office = long > 9.5 ? 3.6 : 0, n = Math.max( 1, Math.min( 6, Math.floor( ( long - 0.8 - office ) / 4.1 ) ) ), W = Math.min( 4.6, ( long - 0.8 - office ) / n );
	return { n, W, office, shift: office ? ( long - 0.8 - n * W ) / 2 * ( seed % 2 ? 1 : - 1 ) : 0 };

}

/** Where those that share their building have their door: no shop's there. `wide` along the wall (m). */
export const porchesOf = plan => ( plan?.list ?? [] ).filter( one => one.over ).map( ( { kind, at, out, long } ) => ( { at, out, wide: Math.min( long - 0.6, kind === 'hotel' ? 5.4 : kind === 'cinema' ? 7.6 : 17 ) } ) );

/** Their forecourts, for what mustn't stand there: { rings } in decimetres, as grounds-plan.js's groundsTest takes them. */
export const forecourts = plan => ( { rings: ( plan?.list ?? [] ).flatMap( ( { kind, at, out, long, room, lane } ) => {

	const ring = ( [ x, y ], [ nx, ny ], w, d ) => [ [ - w, 0 ], [ w, 0 ], [ w, d ], [ - w, d ] ].flatMap( ( [ u, v ] ) => [ x - ny * u + nx * v, y + nx * u + ny * v ].map( q => Math.round( q * 10 ) ) );
	return [ ring( at, out, kind === 'dealer' ? Math.min( 24, long / 2 + 6 ) : Math.min( long / 2, kind === 'hotel' ? 4.5 : kind === 'cinema' ? 6 : 14 ), Math.min( room, kind === 'dealer' ? 15 : kind === 'cinema' ? 3.4 : 7 ) ), ...lane ? [ ring( lane.at, lane.out, lane.long / 2, 5.4 ) ] : [] ];

} ) } );
