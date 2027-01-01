// The working places along a main road, from the open map's records of businesses: car dealers with their new cars out in rows, garages
// with their doors up, drive-throughs, car washes and self-storage. Which building is whose, which of its walls is the front, and where the
// cars stand. And a town's public buildings: its libraries, police stations, rinks and the like (civic.js). trade.js draws them. Plain sums, tested in node (scripts/test-city-trade.mjs).
import { fromLine, inside, wallsOf } from './services-plan.js';
import { DEEP, STALL } from './car-parks.js';

// By the map's own word for a business, and, for some, what it calls itself. First match wins.
const KINDS = [
	[ 'hall', /^(town_hall|city_hall|courthouse)$/, /\b(city|town|municipal|village|county|borough) ?hall|h[oô]tel de ville|mairie|rathaus|ayuntamiento|municipio|\bcourts?\b|court ?house|市役所/i ],
	[ 'library', /^(public_)?library$/, /librar|biblio|b[uü]cherei|mediathek|m[eé]diath|図書館|图书馆|도서관/i ],
	[ 'police', /^(police_(station|department)|law_enforcement)$/, /police|polic[ií]a|polizei|polizia|pol[ií]cia|politie|politi\b|rcmp|sheriff|constabulary|gendarmerie|carabinieri|警察|公安|경찰/i ],
	[ 'rink', /^(ice_skating_rink|hockey_arena|sport_or_fitness_facility|sports_and_recreation|sports_complex|stadium_arena)$/, /\b(ice|hockey|winter|curling|skating) ?(arena|rink|club|cent(re|er)|palace|complex|sports)|\brinks?\b|twin ?rinks|patinoire|eishalle|^(?!.*(football|stadium)).*\barena$/i ],
	[ 'rec', /^(community_center|recreation_center|leisure_center|swimming_pool|sport_or_fitness_facility|sports_and_recreation|sports_complex|senior_citizen_service)$/, /\b(communit\w*|recreation\w*|leisure|aquatics?|swim\w*|sports?|activity|seniors'?|neighbou?rhood|civic) ?(and \w+ |& \w+ )?(cent(re|er)|complex|house)\b|\b(community|aquatic|public|outdoor|indoor|municipal|memorial|park|leisure)( swimming)? pool$|\bymca\b|leisureplex|hallenbad|piscine|piscina/i ],
	[ 'embassy', /^(embassy|consulate)$/, /embass|consulat|consulad|consular|konsulat|botschaft|ambassad|embajad|ambasciat|high commission|大使館|领事|領事|대사관|영사관|\bkjri\b|\bkbri\b/i ],
	[ 'museum', /museum$/, /museum|mus[eé]e|museo|museu|博物館|博物馆|박물관/i ],
	[ 'bowl', /^bowling_alley$/, /bowl|lanes|\bpins?\b/i ],
	[ 'depot', /^(hardware_store|home_improvement_store|hardware_home_and_garden_store|building_supply_store|department_store|warehouse_club_store|lumber_store|superstore|discount_store|furniture_store)$/, /home ?depot|\brona\b|lowe'?s\b|canadian tire|costco|walmart|\bikea\b|home hardware|building cent(re|er)|menards|ace hardware|sam's club|\btarget\b|bunnings|mitre ?10|b ?& ?q\b|wickes|homebase|screwfix|leroy merlin|castorama|bricomarch|brico|bauhaus|hornbach|\bobi\b|toom|hagebau|gamma|praxis|sodimac|easy ?home|lumber/i ],
	[ 'nursery', /^(nursery_and_gardening_store|garden_center|plant_nursery|hardware_home_and_garden_store|nursery_and_gardening)$/, /garden|nurser|plants?\b|greenhouse|growers|jardin|garten|vivero|vivaio|florist/i ],
	[ 'rental', /^(machine_and_tool_rental|truck_rental_service|equipment_rental|tool_rental_service|truck_rental|industrial_equipment_manufacturer|industrial_equipment_supplier|rental_service)$/, /(tool|equipment|truck|machine\w*|trailer|crane|lift)s? .*rent|rent\w* .*(tool|equipment|truck|trailer|lift)|u-?haul|penske|ryder|sunbelt|united rentals|herc|cooper equipment|westernone|hire ?(station|shop)|loxam|kiloutou|boels/i ],
	[ 'craft', /^(boat_dealer|boat_service|recreational_vehicle_dealer|rv_dealer|motorcycle_dealer|boat_parts_and_accessories|trailer_dealer|powersports_dealer)$/, /boat|yacht|marine?\b|nautic|sail|\brvs?\b|trailer|camper|caravan|motorhome|motorcycl|motorsport|powersport|moto\b|honda|yamaha|kawasaki|suzuki|ducati|harley|vespa|triumph|bmw|ktm|scooter/i ],
	[ 'brew', /^(brewery|distillery|cidery|winery)$/, /brew|distill|cider|beer|bierwerk|brauerei|brasserie|cervec/i ],
	[ 'child', /^(child_care_and_day_care|day_care_preschool|preschool|kindergarten|nursery_school)$/, /day ?care|child ?care|childcare|child(ren'?s?)? cent|montessori|pre-?school|kinder|early learning|nursery|out of school|after ?school|crèche|creche|maternelle|kita\b|guarder|asilo|幼稚園|保育園/i ],
	[ 'foodtruck', /^(food_truck_stand|food_truck|street_vendor|food_stand|hot_dog_stand)$/, null ],
	[ 'stalls', /^(farmers_market|flea_market|public_market|street_market|night_market)$/, /farmer'?s'? market|flea market|march[eé]|wochenmarkt|flohmarkt|(street|night|saturday|sunday|weekend) market|mercado|feira|mercato/i ],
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
const PUBLIC = [ 'hall', 'embassy', 'library', 'police', 'rink', 'rec', 'museum', 'bowl' ], STREET = [ 'foodtruck', 'stalls' ], YARD = [ 'depot', 'nursery', 'rental', 'craft', 'brew', 'child' ], OVER = new Set( [ 'cinema', 'hotel', 'market', 'brew', 'child', ...PUBLIC ] );
// (Something at one, or about it, isn't the place itself.)
const NOT_IT = /parking|court(house)? (librar|svc|serv|report)|little free|seed library|tax court|court of appeal|tennis|food court|paddle|supercharger|charging|foundation|friends of|association|\bfsc\b|\bassoc|volunteer|bailiff|museum (store|shop)|gift ?shop|\bcafe\b|snack|concession|union|credit|recruit|bridge$|station \(|locker|rental|legal|lawyer|trade comm|visa (app|cent|serv)|passport|honorary|law (firm|corp)/i;
// (Somebody who sells for a dealer, or comes to you, isn't a place.)
const NOT_ONE = /mobile|sales (rep|consult|excell)|\b(broker|finance|insurance|locksmith|towing|academy|school|reviews?|booking|agency|apartments?|residences|supplies|productions?|company|society|conference|catering|wholesale)\b/i;

// (A record nobody's sure of may be a salesman's own name, which doesn't go on a wall: only one that says what it does.)
const SAYS = /food|dogs?\b|kitchen|dosa|cantina|bistro|coffee|cheese|poutine|shawarma|falafel|kebab|curry|noodle|ramen|sushi|bbq|eatery|waffle|crepe|ice cream|gelato|wraps?\b|sandwich|auto|motor|\bcars?\b|garage|tyre|tire|wash|storage|lube|collision|glass|brake|muffler|transmission|radiator|burger|pizza|chicken|donut|taco|grill|truck|tuning|werkstatt|officine|taller/i;
export const saysSo = ( name, kind ) => PUBLIC.includes( kind ) || YARD.includes( kind ) || kind === 'stalls' || SAYS.test( name );

/** What a business is, of those drawn here, or null. */
export function tradeOf( category, name = '' ) {

	if ( ! category ) return null;
	const kind = KINDS.find( ( [ , test, called ] ) => test.test( category ) && ( ! called || called.test( name ) ) )?.[ 0 ] ?? null;
	// (A brewing company, a nursery school and a garden supply are what they say.)
	return NOT_ONE.test( YARD.includes( kind ) ? name.replace( /company|school|society|suppl(y|ies)/gi, '' ) : STREET.includes( kind ) ? name.replace( /(and|&)? ?catering|mobile|society/gi, '' ) : name ) || PUBLIC.includes( kind ) && NOT_IT.test( name ) || YARD.includes( kind ) && /neighbou?rhood|office|\btours?\b|cruise|charter|family (day|child)|administration|services?$|experience|movers/i.test( name ) ? null : kind;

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
	embassy: { least: 60, most: 20000, high: 420, front: 5.5, apart: 9, shared: 90, near: 14 },
	hall: { least: 260, most: 20000, high: 90, front: 8, apart: 80, shared: 6, near: 16 },
	library: { least: 180, most: 20000, high: 60, front: 8, apart: 60, shared: 12, near: 14 },
	police: { least: 150, most: 16000, high: 60, front: 7.5, apart: 80, shared: 6, near: 16 },
	rink: { least: 600, most: 30000, high: 30, front: 10, apart: 80, shared: 6, near: 24 },
	rec: { least: 260, most: 30000, high: 60, front: 9, apart: 70, shared: 8, near: 20 },
	museum: { least: 120, most: 24000, high: 60, front: 7, apart: 50, shared: 6, near: 14 },
	bowl: { least: 300, most: 12000, high: 24, front: 8, apart: 60, shared: 8, near: 14 },
	depot: { least: 700, most: 40000, high: 18, front: 12, apart: 80, shared: 4, near: 24 },
	nursery: { least: 50, most: 9000, high: 12, front: 5, apart: 50, shared: 2, near: 30 },
	rental: { least: 70, most: 9000, high: 13, front: 6, apart: 50, shared: 2, near: 22 },
	craft: { least: 90, most: 9000, high: 14, front: 7, apart: 40, shared: 3, near: 24 },
	brew: { least: 90, most: 9000, high: 22, front: 6.5, apart: 24, shared: 6, near: 12 },
	child: { least: 70, most: 6000, high: 22, front: 7, apart: 40, shared: 5, near: 10 },
	hotel: { least: 160, most: 16000, high: 420, front: 7, apart: 26, shared: 90, near: 12 },
};
const FIRST = [ ...PUBLIC, ...YARD, 'dealer', 'fast', 'wash', 'storage', 'repair', 'market', 'cinema', 'hotel' ];
// How wide a door each of those that share a building keeps clear (m).
const DOORWAY = { hotel: 5.4, cinema: 7.6, market: 17, hall: 13.4, library: 13.4, police: 10.4, rink: 15.2, rec: 16.8, museum: 11, embassy: 5.4, bowl: 12, brew: 12, child: 12 };
// What each has standing out, in rows before its front and beside it: how far apart, how far out the first row is, how much room a piece
// takes (half its width and length), how many at most.
const OUT = {
	depot: { what: [ 'sacks', 'timber', 'table', 'shed', 'trees', 'sacks' ], wide: 3.7, deep: 3.6, from: 2.2, half: [ 1.6, 1.2 ], most: 16, clear: 9 },
	nursery: { what: [ 'table', 'trees', 'table', 'pots', 'table', 'trees', 'sacks' ], wide: 3.5, deep: 2.6, from: 2.4, half: [ 1.5, 0.8 ], most: 20, clear: 4.6 },
	rental: { what: [ 'lift', 'digger', 'truck', 'lift', 'tower', 'truck', 'digger' ], wide: 3.6, deep: 8.4, from: 6.4, half: [ 1.25, 3.1 ], most: 10 },
	craft: { what: [ 'bikes' ], wide: 3.7, deep: 8.6, from: 6.2, half: [ 1.25, 3.4 ], most: 12 },
	stalls: { half: [ 1.6, 1.6 ] },
	brew: { what: [ 'barrel', 'bench' ], wide: 3.2, deep: 2.7, from: 3.6, half: [ 1.1, 1.1 ], most: 6, clear: 1.6, open: true },
};
const hash = s => { let h = 2166136261; for ( const c of String( s ) ) h = Math.imul( h ^ c.charCodeAt( 0 ), 16777619 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
const MOST = 90, CARS = 420, EACH = 46;

// How much by the road is left for people to walk along (m).
const WALK = 1.9;

/**
 * @param trades [ [ east, north (m), kind, how sure, name ] ]
 * @param buildings [ { ring (m), area, high, house } ], the same ones the caller wants marked
 * @param streets [ [ x0, y0, x1, y1, half its width ] ]; shops [ [ east * 10, north * 10 ... ] ] the shops known of
 * @param free( x, y ) whether nothing's built there and it's no road; lie( x, y ) the ground's height
 * @param paved( x, y ) whether the ground's a works' or a shop's own paving
 * @param style whose flag flies (services-plan.js's serviceZone)
 * @param bays the stalls of the car parks (car-parks.js): a dealer's are full
 * @returns { list: [ { kind, name, seed, at, out, long, high, room, doors: [ { at, out, long } ], lane, index (its building) } ], cars: [ [ e, n, heading, number ] ] }
 */
export function planTrades( trades, buildings, { streets = [], shops = [], free = () => true, paved = () => false, lie = () => 0, bays = [], style = 'other', half = Infinity, most = MOST, cars: many = CARS } = {} ) {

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
		// (A rink and a library may be in one building, each with its own door.)
		const beside = list.filter( one => one.index === index ), mate = PUBLIC.includes( kind );
		if ( ! b || taken.has( index ) && ! ( mate && beside.every( one => PUBLIC.includes( one.kind ) && one.kind !== kind ) ) || b.area < fits.least || b.area > fits.most || b.high > fits.high || b.high < 2.7 || ( tenants.get( index ) ?? 0 ) > fits.shared ) continue;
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
		const good = walls.filter( w => w.long >= fits.front && w.clear >= 2 && w.tilt < 1.6 && ( ! mate || w.room >= 2.6 && beside.every( one => Math.hypot( one.at[ 0 ] - w.at[ 0 ], one.at[ 1 ] - w.at[ 1 ] ) > 24 ) ) ).sort( ( p, q ) => q.score - p.score ), front = good[ 0 ];
		if ( ! front || list.some( one => one.kind === kind && Math.hypot( one.at[ 0 ] - front.at[ 0 ], one.at[ 1 ] - front.at[ 1 ] ) < fits.apart ) ) continue;
		const one = { kind, name, seed: hash( name + Math.round( x ) ), at: front.at, out: front.out, long: front.long, room: front.room, high: b.high, index, ...OVER.has( kind ) && ! ( /^(hall|library|police|museum|rink|rec)$/.test( kind ) && ( tenants.get( index ) ?? 0 ) < 2 ) ? { over: true } : {}, ...PUBLIC.includes( kind ) ? { style } : {} };
		if ( kind === 'storage' ) one.doors = good.filter( w => w.clear >= 3.5 ).slice( 0, 6 ).map( ( { at, out, long } ) => ( { at, out, long } ) );
		// (The lane goes along a side with the width for it, past the window.)
		if ( kind === 'fast' ) { const side = good.filter( w => w !== front && w.long > 9 && w.clear >= 5.5 ).sort( ( p, q ) => q.long - p.long )[ 0 ]; if ( side ) one.lane = { at: side.at, out: side.out, long: side.long }; }
		// (A porch needs a sidewalk, and may be a motel's with a drive under it.)
		if ( OVER.has( kind ) && front.room < ( kind === 'market' ? 2 : 2.6 ) ) continue;
		taken.add( index );
		list.push( one );

	}

	// Food trucks, by the street nearest their record where there's paving wide enough to leave the walk clear (a cart where there isn't);
	// a market's tents, in rows along the street, wherever by it there's open ground.
	for ( const [ x, y, kind, , name ] of trades ) {

		if ( ! STREET.includes( kind ) || list.length >= most || Math.max( Math.abs( x ), Math.abs( y ) ) > half - 30 ) continue;
		let near = null;
		for ( const dx of [ 0, - C, C ] ) for ( const dy of [ 0, - C, C ] ) for ( const s of ways.get( key( x + dx, y + dy ) ) ?? [] ) { const [ u, v ] = fromLine( x, y, s[ 0 ], s[ 1 ], s[ 2 ], s[ 3 ] ), d = Math.hypot( u, v ); if ( d < ( near?.d ?? 60 ) && Math.hypot( s[ 2 ] - s[ 0 ], s[ 3 ] - s[ 1 ] ) > 2 ) near = { d, s, u, v }; }
		if ( ! near || list.some( one => one.kind === kind && Math.hypot( one.at[ 0 ] - x, one.at[ 1 ] - y ) < ( kind === 'stalls' ? 120 : 14 ) ) ) continue;
		// (Along the street; across it, away from it on the record's side; its kerb's foot.)
		const { s } = near, l = Math.hypot( s[ 2 ] - s[ 0 ], s[ 3 ] - s[ 1 ] ), tx = ( s[ 2 ] - s[ 0 ] ) / l, ty = ( s[ 3 ] - s[ 1 ] ) / l, side = - near.u * - ty - near.v * tx >= 0 ? 1 : - 1, ax = - ty * side, ay = tx * side, fx = x + near.u, fy = y + near.v, seed = hash( name + Math.round( x ) );
		const spot = ( a, d ) => [ fx + tx * a + ax * ( s[ 4 ] + d ), fy + ty * a + ay * ( s[ 4 ] + d ) ], fits = ( a, d, w, deep, hard ) => [ - w, - w / 2, 0, w / 2, w ].every( u => [ - deep, 0, deep ].every( v => { const [ e, n ] = spot( a + u, d + v ); return free( e, n ) && ( ! hard || paved( e, n ) ); } ) ) && ! list.some( one => Math.hypot( one.at[ 0 ] - spot( a, d )[ 0 ], one.at[ 1 ] - spot( a, d )[ 1 ] ) < 8 );
		if ( kind === 'foodtruck' ) {

			let put = null;
			for ( const [ w, deep, first, last, cart ] of [ [ 3.5, 1.9, 4.6, 13, false ], [ 1, 0.9, 1.6, 4, true ] ] ) for ( let d = first; d <= last && ! put; d += 0.8 ) for ( let k = 0; k < 17 && ! put; k ++ ) { const a = ( k % 2 ? 1 : - 1 ) * Math.ceil( k / 2 ) * 2.5; if ( fits( a, d, w, deep, true ) ) { const at = spot( a, d ); if ( level( at[ 0 ], at[ 1 ], 0, 0, 5 ) < 0.5 ) put = { kind, name, seed, at, out: [ - ax, - ay ], long: cart ? 2 : 7, room: 3, high: 3, cart }; } }
			if ( put ) list.push( put );
			continue;

		}
		const tents = [];
		for ( const d of [ 3.4, 9.6, 14.2, 20.4, 25 ] ) for ( let k = 0; k < 21; k ++ ) { const a = ( k % 2 ? 1 : - 1 ) * Math.ceil( k / 2 ) * 3.6; if ( fits( a, d, 1.5, 1.5 ) ) tents.push( [ a, d ] ); }
		if ( tents.length < 5 ) continue;
		const at = spot( 0, 0 ), flip = Math.sign( ( ay ) * tx - ( ax ) * ty ) || 1;
		// (Two rows look at each other over the aisle between.)
		tents.sort( ( p, q ) => Math.abs( p[ 0 ] ) + p[ 1 ] - Math.abs( q[ 0 ] ) - q[ 1 ] );
		list.push( { kind, name, seed, at, out: [ ax, ay ], long: 8, room: 1, high: 3, goods: tents.slice( 0, 16 ).map( ( [ a, d ], k ) => [ 'tent', - a * flip, d, [ 3.4, 14.2, 25 ].includes( d ) ? 0 : Math.PI, seed % 89 + k ] ) } );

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
	// (Whether a spot's on the strip people walk along by the road.)
	const kerbside = ( x, y ) => ( ways.get( key( x, y ) ) ?? [] ).some( ( [ ax, ay, bx, by, wide ] ) => { const dx = bx - ax, dy = by - ay, t = Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); return Math.hypot( x - ax - dx * t, y - ay - dy * t ) < wide + WALK; } );
	// What the others have out: on paving, clear of the road, of cars for sale and of each other's fronts.
	for ( const one of list ) {

		const set = OUT[ one.kind ];
		if ( ! set?.what ) continue;
		const { at: [ x, y ], out: [ nx, ny ], long, room, seed, name } = one, [ across, along ] = one.kind === 'craft' && ! /boat|yacht|marine?\b|nautic|sail|\brvs?\b|trailer|camper|caravan|motorhome/i.test( name ) ? [ 1.5, 1.1 ] : set.half, what = one.kind !== 'craft' ? set.what : across > 1.3 ? [ 'bikes' ] : /\brvs?\b|trailer|camper|caravan|motorhome/i.test( name ) ? [ 'camper' ] : [ 'boat' ];
		const goods = [], spot = ( u, d ) => [ x - ny * u + nx * d, y + nx * u + ny * d ], deep = across > 1.3 && one.kind === 'craft' ? 3.4 : set.deep;
		// (Long things stand along the front where it isn't deep enough for them nose out.)
		const flat = along > 2 && room < 6.2 + along + WALK && room > 2 * across + WALK + 0.5, [ w, l ] = flat ? [ along, across ] : [ across, along ], wide = flat ? along * 2 + 0.8 : set.wide, from = flat ? room - across - WALK - 0.1 : deep < set.deep ? 2.6 : set.from, side = Math.min( 30, long / 2 + ( set.open ? - 1 : 14 ) );
		for ( let r = 0; r < 6 && goods.length < set.most; r ++ ) for ( let k = 0; k * wide < side && goods.length < set.most; k ++ ) for ( const s of k ? [ 1, - 1 ] : [ 1 ] ) {

			const u = s * k * wide, d = from + r * deep;
			if ( goods.length >= set.most || Math.abs( u ) < ( set.clear ?? 0 ) || r > ( set.open ? 1 : 5 ) ) continue;
			if ( d + l > room - WALK && Math.abs( u ) < long / 2 + w || ! [ - l, 0, l ].every( v => [ - w, 0, w ].every( q => { const [ e, n ] = spot( u + q, d + v ); return free( e, n ) && ( set.open || paved( e, n ) ) && ! kerbside( e, n ); } ) ) ) continue;
			const [ e, n ] = spot( u, d );
			if ( cars.some( c => Math.hypot( c[ 0 ] - e, c[ 1 ] - n ) < 3 + l ) || list.some( other => other !== one && Math.hypot( other.at[ 0 ] - e, other.at[ 1 ] - n ) < Math.max( 9, Math.hypot( u, d ) * 0.8 ) ) ) continue;
			goods.push( [ what[ ( r * 2 + k + ( s > 0 ? 0 : 3 ) + seed ) % what.length ], u, d, flat ? s * Math.PI / 2 : 0, ( seed + goods.length * 5 + r ) % 997 ] );

		}
		one.goods = goods;

	}
	return { list, cars };

}

/** A garage's doors: how many, how wide each with its post (m), and how far off the front's middle they are. */
export function baysOf( { long, seed } ) {

	const office = long > 9.5 ? 3.6 : 0, n = Math.max( 1, Math.min( 6, Math.floor( ( long - 0.8 - office ) / 4.1 ) ) ), W = Math.min( 4.6, ( long - 0.8 - office ) / n );
	return { n, W, office, shift: office ? ( long - 0.8 - n * W ) / 2 * ( seed % 2 ? 1 : - 1 ) : 0 };

}

/** Where those that share their building have their door: no shop's there. `wide` along the wall (m). */
export const porchesOf = plan => ( plan?.list ?? [] ).filter( one => one.over ).map( ( { kind, at, out, long } ) => ( { at, out, wide: Math.min( long - 0.6, DOORWAY[ kind ] ) } ) );

/** Their forecourts, for what mustn't stand there: { rings } in decimetres, as grounds-plan.js's groundsTest takes them. */
export const forecourts = plan => ( { rings: ( plan?.list ?? [] ).flatMap( ( { kind, at, out, long, room, lane, goods } ) => {

	const ring = ( [ x, y ], [ nx, ny ], w, d ) => [ [ - w, 0 ], [ w, 0 ], [ w, d ], [ - w, d ] ].flatMap( ( [ u, v ] ) => [ x - ny * u + nx * v, y + nx * u + ny * v ].map( q => Math.round( q * 10 ) ) );
	return [ ring( at, out, kind === 'dealer' ? Math.min( 24, long / 2 + 6 ) : Math.min( long / 2, kind === 'hotel' ? 4.5 : kind === 'cinema' ? 6 : kind === 'market' ? 14 : ( DOORWAY[ kind ] ?? 28 ) / 2 ), Math.min( room, kind === 'dealer' ? 15 : kind === 'cinema' ? 3.4 : 7 ) ), ...( goods ?? [] ).map( ( [ , u, d, turn ] ) => { const [ w, l ] = turn ? OUT[ kind ].half.toReversed() : OUT[ kind ].half; return ring( [ at[ 0 ] - out[ 1 ] * u + out[ 0 ] * ( d - l ), at[ 1 ] + out[ 0 ] * u + out[ 1 ] * ( d - l ) ], out, w, l * 2 ); } ), ...lane ? [ ring( lane.at, lane.out, lane.long / 2, 5.4 ) ] : [] ];

} ) } );

// A low building that's known to be a town hall, a library, a rink or a builders' store, but that the map has as no more than a building
// (so it was given flats' or a house's walls), has walls of its own sort. Before the buildings are raised; `city` is the ready-made one.
const WALLS = { hall: 'civic', library: 'civic', police: 'concrete_office', museum: 'civic', rink: 'metal_panel', rec: 'concrete_office', bowl: 'metal_panel', depot: 'metal_panel', market: 'metal_panel' };
const HOMELY = new Set( [ 'stucco_apartments', 'lowrise_wood', 'house_shingle', 'house_siding', 'house_stucco', 'house_special', 'balcony_bands', 'ribbon' ] );
export function rightWalls( city, trades = city.trades ) {

	const spots = ( trades ?? [] ).filter( t => WALLS[ t[ 2 ] ] ), { styles, buildings } = city, changed = [];
	if ( ! spots.length || ! styles ) return changed;
	for ( const [ index, b ] of buildings.entries() ) {

		if ( b[ 2 ] - b[ 1 ] > 160 || ! HOMELY.has( styles[ b[ 4 ] ] ) || ! Array.isArray( b[ 0 ] ) ) continue;
		const flat = b[ 0 ];
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let i = 0; i < flat.length; i += 2 ) { x0 = Math.min( x0, flat[ i ] ); x1 = Math.max( x1, flat[ i ] ); y0 = Math.min( y0, flat[ i + 1 ] ); y1 = Math.max( y1, flat[ i + 1 ] ); }
		const of = spots.filter( t => t[ 0 ] * 10 > x0 && t[ 0 ] * 10 < x1 && t[ 1 ] * 10 > y0 && t[ 1 ] * 10 < y1 );
		if ( ! of.length ) continue;
		const ring = []; for ( let i = 0; i < flat.length; i += 2 ) ring.push( [ flat[ i ], flat[ i + 1 ] ] );
		const one = of.find( t => inside( ring, t[ 0 ] * 10, t[ 1 ] * 10 ) );
		// (A museum in an old house is left a house, and a corner grocery's under somebody's flat.)
		if ( ! one || one[ 2 ] === 'museum' && styles[ b[ 4 ] ].startsWith( 'house' ) || one[ 2 ] === 'market' && ( x1 - x0 ) * ( y1 - y0 ) < 150000 ) continue;
		let style = styles.indexOf( WALLS[ one[ 2 ] ] );
		if ( style < 0 ) style = styles.push( WALLS[ one[ 2 ] ] ) - 1;
		b[ 4 ] = style; changed.push( [ index, one[ 2 ], one[ 4 ] ] );

	}
	return changed;

}
