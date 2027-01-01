import { archiveOf, release } from './place.js';
import { saysSo, tradeOf } from './trade-plan.js';

// The real shops, cafés, restaurants and bars of a place built from the open map: Overture Maps'
// places (Meta's, Microsoft's, Foursquare's and others'), as the records shops.js puts names on
// fronts from, the same as a listed city's own <city>.shops.json:
//   [ east * 10, north * 10, name, kind, room ]
// east and north in m from the place's middle; kind: cafe, food, bar, shop, health, bank or other;
// room: what's behind its window (shops.js's ROOMS). The most certain and most shop-like come first.
// A built place's tiles of these are big (0.3 MB to 8 MB for the middle of Manhattan) and mostly
// offices, so they're read in a Worker, only near the start, and only what a street would show is
// kept. Plain JS with no page or three.js in it: it runs in the page, a Worker and node alike.

const R = 6371008.8;
const Z = 14;

// What a street's ground floor has in it, by Overture's category: [ test, kind, room, how much a
// street wants it (a certain bakery before a certain phone repairer) ]. First match wins.
const SORTS = [
	[ /coffee|^cafe|tea_room|bakery|pastry|patisserie|donut|dessert|ice_cream|non_alcoholic_beverage/, 'cafe', 'cafe', 0.3 ],
	[ /fast_food|restaurant|eatery|pizz|noodle|sushi|diner|bistro|food_court|sandwich/, 'food', 'food', 0.25 ],
	[ /^bar$|_bar$|^pub$|lounge|brewery|beer|wine_bar|izakaya/, 'bar', 'bar', 0.2 ],
	[ /pharmacy|drug_store|optic|vision_or_eye|personal_care_and_beauty_store|cosmetic/, 'health', 'health', 0.3 ],
	[ /convenience|grocery|supermarket|food_and_beverage_store|butcher|deli$|greengrocer|market$/, 'food_shop', 'grocery', 0.3 ],
	[ /apparel|fashion|clothing|shoe|jewel|second_hand|sporting_goods|sportswear|boutique/, 'shop', 'fashion', 0.2 ],
	// (The office's room is the one with plants in its window, pictures on its walls and screens on its desks; the goods' is all books and vases.)
	[ /flowers|electronics_store|art_gallery|musical_instrument/, 'shop', 'office', 0.12 ],
	[ /shopping$|department_store/, 'shop', 'fashion', 0.12 ],
	[ /gifts|book|music_and_video|toy|hobby|arts_crafts|hardware|home_and_garden|furniture|specialty_store|souvenir|stationery|pet_store/, 'shop', 'goods', 0.12 ],
	[ /bank_or_credit|^bank$/, 'bank', 'office', 0.15 ],
	[ /personal_or_beauty|hair_salon|barber|nail_salon|laundr|dry_clean|tailor/, 'shop', 'health', 0 ],
	[ /printing_service|shipping_or_delivery|travel_agen/, 'shop', 'office', - 0.15 ],
];
// (A family game's street.)
const NOT_HERE = /\b(sex|adult|xxx|strip ?club|gentlem[ae]n|escort|erotic|lingerie|cannabis|weed|marijuana|dispensary|vape|smoke ?shop|massage|gun|firearm|ammo)/i;
// Upstairs or down, by the address: not on the street.
const UPSTAIRS = /\b(suite|ste|unit|apt|rm|room|floor|fl|flr|etage|étage|piso|office)\b\.?|#\s*\w|\b\d+(st|nd|rd|th) (fl|floor)|(?:^|[^0-9])(?:[2-9]|1\d|B\d)\s?[FＦ]|[2-9２-９]階|地下/i;

const FUEL = /^(gas_station|fuel_station|petrol_station)$/;
const sortOf = category => category && SORTS.find( ( [ test ] ) => test.test( category ) );

// A name as a sign would have it: no branch, no "Ltd", no web address; '' if that leaves nothing fit.
export function signName( name ) {

	let s = String( name ?? '' ).normalize( 'NFC' ).replace( /[\p{Extended_Pictographic}\u200d\ufe0f®™©]/gu, '' ).replace( /\s+/g, ' ' ).trim();
	s = s.replace( /\s*[(（[【].*$/, '' ).replace( /\s+[-–—|•·@/:]\s*.*$/, '' ).replace( /\s*[|｜].*$/, '' );
	s = s.replace( /,?\s+(inc|llc|ltd|limited|corp|co|gmbh|sarl|s\.?a\.?r\.?l|s\.?a\.?|srl|plc|pty)\.?$/i, '' );
	// (A Japanese shop's branch: "… 渋谷店".)
	s = s.replace( /\s+\S*店$/, '' ).trim();
	if ( ! /[\p{L}\p{N}]/u.test( s ) || /https?:|www\.|\.com\b/i.test( s ) ) return '';
	s = s.replace( /[\s.,;:–-]+$/, '' );
	return [ ...s ].length > 30 ? '' : s;

}

// A tile's bytes read by hand: only the points near, and only the few properties wanted of each,
// where a whole reading would make a million strings of phone numbers and web addresses.
function eachPlace( bytes, fn ) {

	const text = new TextDecoder();
	let at = 0;
	const varint = () => { let v = 0, shift = 1, b; do { b = bytes[ at ++ ]; v += ( b & 127 ) * shift; shift *= 128; } while ( b & 128 ); return v; };
	const skip = wire => { if ( wire === 0 ) varint(); else if ( wire === 1 ) at += 8; else if ( wire === 5 ) at += 4; else at += varint(); };
	while ( at < bytes.length ) {

		const tag = varint();
		if ( tag >> 3 !== 3 ) { skip( tag & 7 ); continue; }
		const end = varint() + at;
		const keys = [], values = [], features = [];
		let extent = 4096;
		while ( at < end ) {

			const field = varint(), id = field >> 3;
			if ( id === 5 ) { extent = varint(); continue; }
			if ( ( field & 7 ) !== 2 ) { skip( field & 7 ); continue; }
			const length = varint();
			if ( id === 2 ) features.push( at, at + length );
			else if ( id === 3 ) keys.push( text.decode( bytes.subarray( at, at + length ) ) );
			else if ( id === 4 ) values.push( at );
			at += length;

		}

		const value = index => {

			at = values[ index ];
			const kind = varint();
			if ( kind === 10 ) { const length = varint(); return text.decode( bytes.subarray( at, at + length ) ); }
			const view = new DataView( bytes.buffer, bytes.byteOffset + at, 8 );
			return kind === 25 ? view.getFloat64( 0, true ) : kind === 21 ? view.getFloat32( 0, true ) : varint();

		};

		for ( let i = 0; i < features.length; i += 2 ) {

			let tags = null, x = null, y = null;
			at = features[ i ];
			while ( at < features[ i + 1 ] ) {

				const field = varint();
				if ( ( field & 7 ) !== 2 ) { skip( field & 7 ); continue; }
				const stop = varint() + at;
				if ( field >> 3 === 2 ) { tags = []; while ( at < stop ) tags.push( varint() ); }
				else if ( field >> 3 === 4 ) { varint(); const a = varint(), b = varint(); x = a % 2 ? - ( a + 1 ) / 2 : a / 2; y = b % 2 ? - ( b + 1 ) / 2 : b / 2; }
				at = stop;

			}

			if ( ! tags || x === null ) continue;
			fn( x / extent, y / extent, key => {

				for ( let k = 0; k < tags.length; k += 2 ) if ( keys[ tags[ k ] ] === key ) return value( tags[ k + 1 ] );

			} );

		}

		at = end;

	}

}

/**
 * The shops round a spot.
 * @param reach how far from it (m); most: how many at most, the nearest; megabytes: a tile bigger
 *   than this is left alone (a phone's data and memory)
 * @param version Overture's release, if it's known already
 */
export async function findShops( { lat, lon, reach = 800, most = 900, megabytes = 9, version = null } ) {

	version ??= await release( fetch );
	const cos = Math.cos( lat * Math.PI / 180 ), n = 2 ** Z;
	const archive = archiveOf( version, 'places' );
	const tx = ( lon + 180 ) / 360 * n, ty = ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * n;
	const across = reach / ( 2 * Math.PI * R * cos / n );
	const wanted = [];
	for ( let x = Math.floor( tx - across ); x <= Math.floor( tx + across ); x ++ ) for ( let y = Math.floor( ty - across ); y <= Math.floor( ty + across ); y ++ ) wanted.push( [ x, y ] );
	// (A tile's size is known from the archive's directory before its bytes are asked for.)
	const whole = archive.source;
	archive.source = { getKey: () => whole.getKey(), getBytes: ( offset, length, ...rest ) => length > megabytes * 1e6 ? Promise.reject( new Error( `a tile of ${ ( length / 1e6 ).toFixed( 1 ) } MB` ) ) : whole.getBytes( offset, length, ...rest ) };
	const found = [], fuel = [], trades = [];
	let got = 0;
	try {

		await Promise.all( wanted.map( async ( [ x, y ] ) => {

			const tile = await archive.getZxy( Z, x, y ).catch( () => null );
			if ( ! tile?.data ) return;
			got ++;
			eachPlace( new Uint8Array( tile.data ), ( fx, fy, get ) => {

				// (Only the points inside the tile itself: a neighbour has the rest.)
				if ( fx < 0 || fy < 0 || fx >= 1 || fy >= 1 ) return;
				const lo = ( x + fx ) / n * 360 - 180, la = Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + fy ) / n ) ) ) * 180 / Math.PI;
				const east = ( lo - lon ) * Math.PI / 180 * R * cos, north = ( la - lat ) * Math.PI / 180 * R;
				const far = Math.hypot( east, north );
				if ( far > reach ) return;
				const sure = Number( get( 'confidence' ) ?? 0 );
				if ( sure < 0.62 ) return;
				if ( /closed/.test( get( 'operating_status' ) ?? '' ) ) return;
				const category = get( 'basic_category' ) ?? /"primary":"([^"]+)"/.exec( get( 'taxonomy' ) ?? get( 'categories' ) ?? '' )?.[ 1 ];
				// (Gas stations: roofs-plan.js finds each its canopy.)
				if ( FUEL.test( category ?? '' ) && sure > 0.74 ) fuel.push( [ Math.round( east * 10 ) / 10, Math.round( north * 10 ) / 10, Math.round( sure * 100 ) / 100 ] );
				// (Car dealers, garages, drive-throughs and the like: trade-plan.js. Its own word says more than the plain one.)
				const exact = /"primary":"([^"]+)"/.exec( get( 'taxonomy' ) ?? '' )?.[ 1 ] ?? category, trade = sure > 0.74 ? tradeOf( exact, get( '@name' ) ?? '' ) : null;
				if ( trade ) { const called = signName( get( '@name' ) ); if ( called && ! NOT_HERE.test( called ) && ( sure >= 0.95 || saysSo( called, trade ) ) ) trades.push( [ Math.round( east * 10 ) / 10, Math.round( north * 10 ) / 10, trade, Math.round( sure * 100 ) / 100, called ] ); }
				const sort = sortOf( category );
				if ( ! sort ) return;
				const raw = get( '@name' );
				if ( ! raw || NOT_HERE.test( raw ) ) return;
				const name = signName( raw );
				if ( ! name ) return;
				if ( UPSTAIRS.test( /"freeform":"((?:[^"\\]|\\.)*)"/.exec( get( 'addresses' ) ?? '' )?.[ 1 ] ?? '' ) ) return;
				found.push( { east, north, far, name, sort, score: sure + sort[ 3 ] } );

			} );

		} ) );

	} finally { archive.source = whole; }

	if ( ! got ) return null;
	// (Several of the open map's makers list one shop, a few metres apart: the surest is kept.)
	found.sort( ( a, b ) => b.score - a.score );
	const seen = new Map(), kept = [];
	for ( const p of found ) {

		const key = p.name.toLowerCase().replace( /[^\p{L}\p{N}]/gu, '' );
		const others = seen.get( key ) ?? [];
		if ( others.some( o => Math.hypot( o.east - p.east, o.north - p.north ) < 70 ) ) continue;
		others.push( p );
		seen.set( key, others );
		kept.push( p );

	}

	const near = new Set( [ ...kept ].sort( ( a, b ) => a.far - b.far ).slice( 0, most ) );
	return Object.assign( kept.filter( p => near.has( p ) ).map( ( { east, north, name, sort: [ , kind, room ] } ) => [ Math.round( east * 10 ), Math.round( north * 10 ), name, kind === 'food_shop' ? 'shop' : kind, room ] ), { fuel, trades } );

}

/**
 * The same, asked for from the page: read off the page's own thread. Answers null, never an error,
 * when there's nothing to be had. Start it with the place's map and wait for it with `within`.
 * @param small a phone's: nearer, fewer, and no tile over 3 MB; more findShops' own: reach, most, megabytes
 */
export async function placeShops( { lat, lon }, { small = false, ...more } = {} ) {

	if ( navigator.connection?.saveData ) return null;
	const ask = { lat, lon, ...( small ? { reach: 450, most: 350, megabytes: 3 } : {} ), ...more };
	try {

		ask.version = await release( fetch );
		return await new Promise( ( done, fail ) => {

			const worker = new Worker( new URL( './place-shops-worker.js', import.meta.url ), { type: 'module' } );
			worker.onmessage = ( { data } ) => { worker.terminate(); if ( data.error ) fail( new Error( data.error ) ); else done( data.shops && Object.assign( data.shops, { fuel: data.fuel ?? [], trades: data.trades ?? [] } ) ); };
			worker.onerror = event => { worker.terminate(); fail( new Error( event.message || 'no worker' ) ); };
			worker.postMessage( ask );

		} );

	} catch ( err ) {

		console.warn( 'City Drive: no shops', err?.message ?? err );
		return null;

	}

}

// What a promise comes to within `ms`, or null: a slow list of shops never holds a place up.
export const within = ( promise, ms ) => Promise.race( [ promise ?? null, new Promise( done => setTimeout( done, ms, null ) ) ] );
