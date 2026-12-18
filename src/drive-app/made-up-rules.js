// Made-up planes and boats on the Earth (docs/world-drive.md, "Made-up planes and boats"), kept apart
// from three so node's tests can take them.
//
// adsb.lol turns the Worker's lookups away (429: it throttles Cloudflare's shared addresses, as Launch
// Library does), and live ships are only heard on Finland's coast. So where the live ones aren't, the
// sky and the sea get made-up ones instead: the same for everyone at the same time and place (each
// comes from a seed made of its square of the map and, for a plane, its ten minutes), flying or
// sailing on as time goes on. Both come out as the live feeds' own rows, so planes.js and ships.js
// draw, label and light them as they do the live ones.

const M_PER_DEG = 111320;
const DEG = Math.PI / 180;
const KNOT = 1852 / 3600;

// A small, fast generator of numbers in [ 0, 1 ) from a seed (mulberry32).
export function randomFrom( seed ) {

	let a = seed >>> 0;
	return () => {

		a = ( a + 0x6d2b79f5 ) >>> 0;
		let t = a;
		t = Math.imul( t ^ ( t >>> 15 ), t | 1 );
		t ^= t + Math.imul( t ^ ( t >>> 7 ), t | 61 );
		return ( ( t ^ ( t >>> 14 ) ) >>> 0 ) / 4294967296;

	};

}

// One seed from a few whole numbers (and a salt, so planes and boats don't share them).
export function seedOf( ...numbers ) {

	let h = 2166136261;
	for ( const n of numbers ) {

		h ^= n | 0;
		h = Math.imul( h, 16777619 );
		h ^= h >>> 13;

	}

	return h >>> 0;

}

const pick = ( random, list ) => list[ Math.floor( random() * list.length ) % list.length ];
const between = ( random, low, high ) => low + random() * ( high - low );
// ( lat, lon ) moved `north` and `east` m.
const moved = ( lat, lon, north, east ) => [ lat + north / M_PER_DEG, lon + east / ( M_PER_DEG * Math.max( 0.05, Math.cos( lat * DEG ) ) ) ];

// ---------------------------------------------------------------------------------------------- planes

// Each 1° square starts PLANE_STARTS[ n ]'s share of its ten minutes' slots with n flights.
const PLANE_SLOT = 600;
const PLANE_STARTS = [ 0.15, 0.45, 0.4 ];
const PLANE_SALT = 0x91a3;
// Made-up airlines' call signs (none a real airline's: they're painted in one of feeds-rules.js's
// tail colours, as an airline it doesn't know is).
export const MADE_UP_AIRLINES = [ 'WDA', 'ZQX', 'QJV', 'XKZ', 'VQZ', 'JZQ' ];
// What flies: its share, its aircraft types, its height (ft), its speed (knots), how far it flies (m).
const FLIGHTS = [
	{ share: 0.62, types: [ 'A320', 'A321', 'B738', 'B739', 'A20N', 'B38M', 'E75L', 'BCS3' ], category: 'A3', feet: [ 30000, 39000 ], knots: [ 430, 490 ], far: 260e3 },
	{ share: 0.13, types: [ 'B77W', 'A359', 'B789', 'A333', 'B744' ], category: 'A5', feet: [ 33000, 41000 ], knots: [ 470, 510 ], far: 260e3 },
	{ share: 0.15, types: [ 'DH8D', 'AT76', 'CRJ9', 'E75L', 'A320' ], category: 'A3', feet: [ 9000, 22000 ], knots: [ 260, 330 ], far: 160e3 },
	{ share: 0.1, types: [ 'C172', 'PA28', 'SR22', 'C182' ], category: 'A1', feet: [ 2500, 6000 ], knots: [ 100, 140 ], far: 60e3 },
];
// How long the longest flight takes over its whole way (s): the slots looked back over.
const LONGEST = Math.max( ...FLIGHTS.map( f => f.far / ( f.knots[ 0 ] * KNOT ) ) );

// The made-up planes within `far` m of ( lat, lon ) at `t` (s, Unix time), as the Worker's rows:
// [ hex, callsign, type, category, lat, lon, geom (ft), baro (ft), speed (knots), track, climb (ft/min),
// turn (°/s), ago (s) ] (feeds-rules.js's planeNow), the nearest first, `most` at most.
export function madeUpPlanes( lat, lon, t, { far = 90e3, most = 80 } = {} ) {

	const rows = [];
	const reach = far + 130e3;
	const rowsOut = Math.ceil( reach / M_PER_DEG );
	const columnsOut = Math.ceil( reach / ( M_PER_DEG * Math.max( 0.1, Math.cos( lat * DEG ) ) ) );
	const row0 = Math.floor( lat );
	const column0 = Math.floor( lon );
	const slotNow = Math.floor( t / PLANE_SLOT );
	const slotFirst = Math.floor( ( t - LONGEST ) / PLANE_SLOT );
	for ( let r = row0 - rowsOut; r <= row0 + rowsOut; r ++ ) {

		if ( r < - 85 || r > 84 ) continue;
		for ( let c = column0 - columnsOut; c <= column0 + columnsOut; c ++ ) {

			const column = ( ( c + 180 ) % 360 + 360 ) % 360 - 180;
			for ( let slot = slotFirst; slot <= slotNow; slot ++ ) {

				const random = randomFrom( seedOf( PLANE_SALT, r, column, slot ) );
				const x = random();
				const count = x < PLANE_STARTS[ 0 ] ? 0 : x < PLANE_STARTS[ 0 ] + PLANE_STARTS[ 1 ] ? 1 : 2;
				for ( let i = 0; i < count; i ++ ) {

					const y = random();
					let flight = FLIGHTS[ FLIGHTS.length - 1 ];
					for ( let k = 0, sum = 0; k < FLIGHTS.length; k ++ ) {

						sum += FLIGHTS[ k ].share;
						if ( y < sum ) {

							flight = FLIGHTS[ k ];
							break;

						}

					}

					const start = ( slot + random() ) * PLANE_SLOT;
					const middle = [ r + random(), column + random() ];
					const track = random() * 360;
					const knots = Math.round( between( random, ...flight.knots ) );
					const feet = Math.round( between( random, ...flight.feet ) / 500 ) * 500;
					const type = pick( random, flight.types );
					const airline = pick( random, MADE_UP_AIRLINES );
					const number = 1 + Math.floor( random() * 2899 );
					const hex = `f${ seedOf( PLANE_SALT, r, column, slot, i ).toString( 16 ).padStart( 8, '0' ).slice( 0, 5 ) }`;
					const flown = ( t - start ) * knots * KNOT;
					if ( flown < 0 || flown > flight.far ) continue;
					const along = flown - flight.far / 2;
					const [ pLat, pLon ] = moved( middle[ 0 ], middle[ 1 ], along * Math.cos( track * DEG ), along * Math.sin( track * DEG ) );
					const north = ( pLat - lat ) * M_PER_DEG;
					const east = ( pLon - lon ) * M_PER_DEG * Math.cos( lat * DEG );
					const off = Math.hypot( north, east );
					if ( off > far ) continue;
					rows.push( [ [ hex, `${ airline }${ number }`, type, flight.category, round( pLat, 5 ), round( pLon, 5 ), feet, feet, knots, round( track, 1 ), 0, 0, 0 ], off ] );

				}

			}

		}

	}

	return rows.sort( ( a, b ) => a[ 1 ] - b[ 1 ] ).slice( 0, most ).map( ( [ row ] ) => row );

}

// ----------------------------------------------------------------------------------------------- boats

// The sea map's squares (sea.js's: 1/24°), each with a boat this often, a second this often.
const SQUARE = 1 / 24;
const BOAT_CHANCE = 0.25;
const SECOND_CHANCE = 0.06;
const BOAT_SALT = 0x5b07;
// A route is looked along this often (m), out from the boat's square both ways, for where the sea ends.
const ROUTE_STEP = 250;
// What sails: its share, its kind as AIS has it (type), its length (m), its speed (knots), how far it
// goes each way from where it starts (m), and the route it needs at least (m: shorter, it's a motor boat).
const BOATS = [
	{ share: 0.24, type: 36, length: [ 8, 16 ], knots: [ 4, 7 ], reach: 3000, least: 400 },
	{ share: 0.22, type: 37, length: [ 6, 14 ], knots: [ 8, 22 ], reach: 4000, least: 400 },
	{ share: 0.14, type: 30, length: [ 12, 28 ], knots: [ 5, 9 ], reach: 5000, least: 600 },
	{ share: 0.1, type: 70, length: [ 110, 260 ], knots: [ 11, 16 ], reach: 25000, least: 8000 },
	{ share: 0.06, type: 80, length: [ 120, 250 ], knots: [ 10, 14 ], reach: 25000, least: 8000 },
	{ share: 0.09, type: 60, length: [ 30, 55 ], knots: [ 12, 18 ], reach: 12000, least: 3000 },
	{ share: 0.03, type: 60, length: [ 120, 230 ], knots: [ 14, 19 ], reach: 25000, least: 8000 },
	{ share: 0.06, type: 52, length: [ 20, 32 ], knots: [ 6, 10 ], reach: 6000, least: 800 },
	{ share: 0.03, type: 40, length: [ 25, 40 ], knots: [ 25, 32 ], reach: 12000, least: 3000 },
	{ share: 0.03, type: 50, length: [ 14, 18 ], knots: [ 12, 20 ], reach: 6000, least: 800 },
];
const FIRST = [ 'Sea', 'Silver', 'Northern', 'Blue', 'Ocean', 'Morning', 'Island', 'Golden', 'Coastal', 'Harbour', 'Wild', 'Lucky', 'Southern', 'Bright', 'Quiet', 'Salt', 'Red', 'Evening', 'Swift', 'Grey' ];
const SECOND = [ 'Star', 'Wind', 'Spirit', 'Otter', 'Gull', 'Dawn', 'Pearl', 'Tide', 'Wave', 'Heron', 'Crest', 'Dream', 'Fox', 'Breeze', 'Runner', 'Orca', 'Light', 'Rose', 'Explorer', 'Trader' ];

// The made-up boats within `far` m of ( lat, lon ) at `t` (s, Unix time), as the Worker's ship rows
// (ships-rules.js's): [ mmsi, lat, lon, speed (knots), course, heading, name, type, length, beam, age,
// destination, moored ], the nearest first, `most` at most. `kindAt( lat, lon )`: sea.js's map's kind
// of square there ('sea', 'coast', 'land', 'lake', or null without the map): boats are only ever on
// squares that are all sea, going to and fro along a line the sea's squares hold.
export function madeUpBoats( lat, lon, t, kindAt, { far = 25e3, most = 120 } = {} ) {

	const rows = [];
	const rowsOut = Math.ceil( far / ( M_PER_DEG * SQUARE ) );
	const columnsOut = Math.ceil( far / ( M_PER_DEG * SQUARE * Math.max( 0.1, Math.cos( lat * DEG ) ) ) );
	const row0 = Math.floor( lat / SQUARE );
	const column0 = Math.floor( lon / SQUARE );
	const sea = ( a, b ) => kindAt( a, b ) === 'sea';
	for ( let r = row0 - rowsOut; r <= row0 + rowsOut; r ++ ) {

		for ( let c = column0 - columnsOut; c <= column0 + columnsOut; c ++ ) {

			const random = randomFrom( seedOf( BOAT_SALT, r, c ) );
			const x = random();
			// (Busier by the shore: twice as likely on a square of sea next to a coast's.)
			const middle = [ ( r + 0.5 ) * SQUARE, ( c + 0.5 ) * SQUARE ];
			const odds = x < BOAT_CHANCE * 2 && sea( ...middle ) && [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ].some( ( [ a, b ] ) => ! sea( middle[ 0 ] + a * SQUARE, middle[ 1 ] + b * SQUARE ) ) ? 2 : 1;
			const count = x < SECOND_CHANCE * odds ? 2 : x < BOAT_CHANCE * odds ? 1 : 0;
			if ( ! count ) continue;
			for ( let i = 0; i < count; i ++ ) {

				const start = [ ( r + 0.15 + random() * 0.7 ) * SQUARE, ( c + 0.15 + random() * 0.7 ) * SQUARE ];
				if ( ! sea( ...start ) ) {

					random();
					continue;

				}

				const y = random();
				let boat = BOATS[ BOATS.length - 1 ];
				for ( let k = 0, sum = 0; k < BOATS.length; k ++ ) {

					sum += BOATS[ k ].share;
					if ( y < sum ) {

						boat = BOATS[ k ];
						break;

					}

				}

				const course = random() * 360;
				const dn = Math.cos( course * DEG ), de = Math.sin( course * DEG );
				// How far the sea goes each way along its line (up to its reach).
				const out = sign => {

					let gone = 0;
					while ( gone + ROUTE_STEP <= boat.reach && sea( ...moved( start[ 0 ], start[ 1 ], sign * dn * ( gone + ROUTE_STEP ), sign * de * ( gone + ROUTE_STEP ) ) ) ) gone += ROUTE_STEP;
					return gone;

				};
				let ahead = out( 1 );
				let back = out( - 1 );
				if ( ahead + back < boat.least ) boat = BOATS[ 1 ];
				if ( ahead + back < boat.least ) {

					ahead = 0;
					back = 0;

				}

				const length = Math.round( between( random, ...boat.length ) );
				const beam = Math.round( length * ( boat.type === 36 ? 0.3 : boat.type === 52 ? 0.36 : 0.17 ) * 10 ) / 10 || 1;
				const knots = Math.round( between( random, ...boat.knots ) * 10 ) / 10;
				const name = `${ pick( random, FIRST ) } ${ pick( random, SECOND ) }`;
				const phase = random();
				const mmsi = 900000000 + seedOf( BOAT_SALT, r, c, i ) % 99999999;
				// To and fro along its line: from `back` m behind where it started to `ahead` m in front.
				const span = ahead + back;
				let pLat = start[ 0 ], pLon = start[ 1 ], way = course, moored = 1, speed = 0;
				if ( span > 0 ) {

					const s = ( ( t * knots * KNOT + phase * 2 * span ) % ( 2 * span ) + 2 * span ) % ( 2 * span );
					const along = s < span ? - back + s : ahead - ( s - span );
					[ pLat, pLon ] = moved( start[ 0 ], start[ 1 ], along * dn, along * de );
					way = s < span ? course : ( course + 180 ) % 360;
					moored = 0;
					speed = knots;

				}

				const north = ( pLat - lat ) * M_PER_DEG;
				const east = ( pLon - lon ) * M_PER_DEG * Math.cos( lat * DEG );
				const off = Math.hypot( north, east );
				if ( off > far ) continue;
				rows.push( [ [ mmsi, round( pLat, 6 ), round( pLon, 6 ), speed, round( way, 1 ), round( way, 1 ), name, boat.type, length, beam, 0, '', moored ], off ] );

			}

		}

	}

	return rows.sort( ( a, b ) => a[ 1 ] - b[ 1 ] ).slice( 0, most ).map( ( [ row ] ) => row );

}

function round( value, places ) {

	return Math.round( value * 10 ** places ) / 10 ** places;

}
