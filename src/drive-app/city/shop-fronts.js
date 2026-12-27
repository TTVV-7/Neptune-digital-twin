// Where a built place's shopfronts go: along the ground floor of each building that faces a street,
// in bays side by side as a shopping street has them. Each real shop (place-shops.js) takes the bay
// of its own building nearest to it; the bays left over on a wall among shops get made-up ones with
// plain names (BAKERY, TAILOR), in the language of the country as near as a rough box round it says.
// A street of houses gets none: a shop's kept off a house unless it stands among other shops.

import { INDIA } from './fronts-india.js';

export function hash( n ) {

	n = Math.imul( n ^ ( n >>> 16 ), 0x45d9f3b );
	n = Math.imul( n ^ ( n >>> 16 ), 0x45d9f3b );
	return ( ( n ^ ( n >>> 16 ) ) >>> 0 ) / 4294967296;

}

// Which part of the world, for the look of its streets: rough boxes, the first that holds the spot.
const REGIONS = [
	[ 'jp', 30, 46, 129.2, 146 ], [ 'kr', 33, 38.7, 125, 129.2 ], [ 'cn', 21.8, 25.5, 119.5, 122.2 ], [ 'cn', 18, 42, 98, 123 ],
	[ 'in', 7.5, 31, 69.5, 89 ],
	[ 'uk', 49.8, 61, - 11, 1.8 ], [ 'it', 36.5, 45.6, 6.9, 18.6 ], [ 'de', 47.2, 55, 7.6, 17 ], [ 'de', 50.3, 51.9, 6.25, 7.6 ], [ 'fr', 42.3, 51.2, - 5, 8.2 ], [ 'es', 35.9, 43.8, - 9.6, 3.4 ],
	// (Mexico and Central America, Brazil, and the rest of South America.)
	[ 'es', 7, 25.8, - 112, - 83 ], [ 'es', 25.8, 31, - 116, - 107 ], [ 'br', - 30, 5, - 57.5, - 34 ], [ 'es', - 56, 12.6, - 82, - 53 ],
	// (Quebec.)
	[ 'qc', 45.2, 53, - 74.5, - 69.5 ],
	[ 'us', 15, 72, - 170, - 52 ], [ 'uk', - 48, - 9, 112, 179 ], [ 'uk', - 35.5, - 17, 11, 41 ], [ 'eu', 35, 71, - 11, 32 ],
];
export function regionOf( [ lat, lon ] = [ 0, 0 ] ) {

	return REGIONS.find( ( [ , s, n, w, e ] ) => lat > s && lat < n && lon > w && lon < e )?.[ 0 ] ?? 'any';

}

// What its shops' signs are written in, where that isn't its region's own language: rough boxes again.
const TONGUES = [
	[ 'pt', 36.9, 42.1, - 9.6, - 6.9 ], [ 'cz', 48.7, 50.95, 12.4, 18.8 ], [ 'nl', 51.2, 53.6, 3.3, 6.25 ], [ 'nl', 51.95, 53.6, 6.2, 7.05 ], [ 'pl', 49.3, 54.9, 14.7, 23.6 ],
	[ 'hu', 45.8, 47.9, 16.6, 21.8 ], [ 'da', 54.8, 57.8, 8, 12.68 ], [ 'sv', 57.2, 59.5, 11.3, 12.7 ], [ 'sv', 55.3, 63, 12.68, 19.5 ], [ 'el', 34.8, 41.3, 20.5, 26.2 ],
	[ 'tr', 36.8, 42.1, 26.2, 42 ], [ 'ru', 55, 68, 28.3, 60 ],
];
export const tongueOf = ( [ lat, lon ] = [ 0, 0 ] ) => TONGUES.find( ( [ , s, n, w, e ] ) => lat > s && lat < n && lon > w && lon < e )?.[ 0 ] ?? null;

// Made-up shops: [ name, kind, room ].
const MADE_UP = {
	en: [ [ 'Bakery', 'cafe', 'cafe' ], [ 'Coffee House', 'cafe', 'cafe' ], [ 'Corner Deli', 'shop', 'grocery' ], [ 'Grocery', 'shop', 'grocery' ], [ 'Tailor', 'shop', 'fashion' ], [ 'Shoes', 'shop', 'fashion' ], [ 'Menswear', 'shop', 'fashion' ], [ 'Books', 'shop', 'goods' ], [ 'Florist', 'shop', 'office' ], [ 'Hardware', 'shop', 'goods' ], [ 'Pharmacy', 'health', 'health' ], [ 'Hair & Nails', 'shop', 'health' ], [ 'Noodle Bar', 'food', 'food' ], [ 'Grill', 'food', 'food' ], [ 'Taproom', 'bar', 'bar' ], [ 'Travel', 'shop', 'office' ] ],
	fr: [ [ 'Boulangerie', 'cafe', 'cafe' ], [ 'Café', 'cafe', 'cafe' ], [ 'Brasserie', 'food', 'food' ], [ 'Bistrot', 'food', 'food' ], [ 'Pharmacie', 'health', 'health' ], [ 'Coiffure', 'shop', 'health' ], [ 'Fleuriste', 'shop', 'office' ], [ 'Librairie', 'shop', 'goods' ], [ 'Primeur', 'shop', 'grocery' ], [ 'Cave à Vins', 'bar', 'bar' ], [ 'Prêt-à-porter', 'shop', 'fashion' ], [ 'Chaussures', 'shop', 'fashion' ], [ 'Opticien', 'health', 'health' ] ],
	it: [ [ 'Panetteria', 'cafe', 'cafe' ], [ 'Caffè', 'cafe', 'cafe' ], [ 'Trattoria', 'food', 'food' ], [ 'Pizzeria', 'food', 'food' ], [ 'Farmacia', 'health', 'health' ], [ 'Alimentari', 'shop', 'grocery' ], [ 'Libreria', 'shop', 'goods' ], [ 'Fiori', 'shop', 'office' ], [ 'Abbigliamento', 'shop', 'fashion' ], [ 'Calzature', 'shop', 'fashion' ], [ 'Enoteca', 'bar', 'bar' ] ],
	es: [ [ 'Panadería', 'cafe', 'cafe' ], [ 'Cafetería', 'cafe', 'cafe' ], [ 'Restaurante', 'food', 'food' ], [ 'Farmacia', 'health', 'health' ], [ 'Frutería', 'shop', 'grocery' ], [ 'Librería', 'shop', 'goods' ], [ 'Flores', 'shop', 'office' ], [ 'Zapatería', 'shop', 'fashion' ], [ 'Moda', 'shop', 'fashion' ], [ 'Bodega', 'bar', 'bar' ], [ 'Peluquería', 'shop', 'health' ] ],
	br: [ [ 'Padaria', 'cafe', 'cafe' ], [ 'Café', 'cafe', 'cafe' ], [ 'Lanchonete', 'food', 'food' ], [ 'Sucos', 'food', 'food' ], [ 'Restaurante', 'food', 'food' ], [ 'Churrascaria', 'food', 'food' ], [ 'Botequim', 'bar', 'bar' ], [ 'Drogaria', 'health', 'health' ], [ 'Hortifruti', 'shop', 'grocery' ], [ 'Livraria', 'shop', 'goods' ], [ 'Papelaria', 'shop', 'goods' ], [ 'Flores', 'shop', 'office' ], [ 'Calçados', 'shop', 'fashion' ], [ 'Moda Praia', 'shop', 'fashion' ], [ 'Barbearia', 'shop', 'health' ] ],
	de: [ [ 'Bäckerei', 'cafe', 'cafe' ], [ 'Café', 'cafe', 'cafe' ], [ 'Gasthaus', 'food', 'food' ], [ 'Apotheke', 'health', 'health' ], [ 'Obst & Gemüse', 'shop', 'grocery' ], [ 'Buchhandlung', 'shop', 'goods' ], [ 'Blumen', 'shop', 'office' ], [ 'Schuhe', 'shop', 'fashion' ], [ 'Mode', 'shop', 'fashion' ], [ 'Friseur', 'shop', 'health' ], [ 'Weinstube', 'bar', 'bar' ] ],
	jp: [ [ '喫茶', 'cafe', 'cafe' ], [ 'パン工房', 'cafe', 'cafe' ], [ 'ラーメン', 'food', 'food' ], [ '定食屋', 'food', 'food' ], [ '寿司', 'food', 'food' ], [ '薬局', 'health', 'health' ], [ '青果店', 'shop', 'grocery' ], [ '書店', 'shop', 'goods' ], [ '生花店', 'shop', 'office' ], [ '文具', 'shop', 'goods' ], [ '洋服店', 'shop', 'fashion' ], [ '靴', 'shop', 'fashion' ], [ '居酒屋', 'bar', 'bar' ], [ '美容室', 'shop', 'health' ] ],
	cn: [ [ '茶餐厅', 'food', 'food' ], [ '面馆', 'food', 'food' ], [ '咖啡', 'cafe', 'cafe' ], [ '药房', 'health', 'health' ], [ '水果店', 'shop', 'grocery' ], [ '书店', 'shop', 'goods' ], [ '花店', 'shop', 'office' ], [ '服装', 'shop', 'fashion' ], [ '鞋店', 'shop', 'fashion' ], [ '理发店', 'shop', 'health' ] ],
	kr: [ [ '커피', 'cafe', 'cafe' ], [ '빵집', 'cafe', 'cafe' ], [ '국수', 'food', 'food' ], [ '식당', 'food', 'food' ], [ '약국', 'health', 'health' ], [ '과일', 'shop', 'grocery' ], [ '서점', 'shop', 'goods' ], [ '꽃집', 'shop', 'office' ], [ '옷가게', 'shop', 'fashion' ], [ '미용실', 'shop', 'health' ] ],
	in: [ [ 'Sweets & Namkeen', 'cafe', 'cafe' ], [ 'Chai Point', 'cafe', 'cafe' ], [ 'Bhojanalaya', 'food', 'food' ], [ 'Pure Veg', 'food', 'food' ], [ 'Medical Store', 'health', 'health' ], [ 'Kirana Store', 'shop', 'grocery' ], [ 'Provision Store', 'shop', 'grocery' ], [ 'Saree House', 'shop', 'fashion' ], [ 'Tailors', 'shop', 'fashion' ], [ 'Jewellers', 'shop', 'goods' ], [ 'Book Depot', 'shop', 'goods' ], [ 'Mobile Repair', 'shop', 'office' ], [ 'Opticals', 'shop', 'health' ] ],
	pt: [ [ 'Padaria', 'cafe', 'cafe' ], [ 'Pastelaria', 'cafe', 'cafe' ], [ 'Restaurante', 'food', 'food' ], [ 'Farmácia', 'health', 'health' ], [ 'Mercearia', 'shop', 'grocery' ], [ 'Livraria', 'shop', 'goods' ], [ 'Flores', 'shop', 'office' ], [ 'Sapataria', 'shop', 'fashion' ], [ 'Moda', 'shop', 'fashion' ], [ 'Cabeleireiro', 'shop', 'health' ], [ 'Adega', 'bar', 'bar' ] ],
	cz: [ [ 'Pekařství', 'cafe', 'cafe' ], [ 'Kavárna', 'cafe', 'cafe' ], [ 'Restaurace', 'food', 'food' ], [ 'Lékárna', 'health', 'health' ], [ 'Potraviny', 'shop', 'grocery' ], [ 'Knihkupectví', 'shop', 'goods' ], [ 'Květiny', 'shop', 'office' ], [ 'Obuv', 'shop', 'fashion' ], [ 'Oděvy', 'shop', 'fashion' ], [ 'Kadeřnictví', 'shop', 'health' ], [ 'Vinárna', 'bar', 'bar' ] ],
	nl: [ [ 'Bakkerij', 'cafe', 'cafe' ], [ 'Koffiehuis', 'cafe', 'cafe' ], [ 'Eetcafé', 'food', 'food' ], [ 'Apotheek', 'health', 'health' ], [ 'Groenteman', 'shop', 'grocery' ], [ 'Boekhandel', 'shop', 'goods' ], [ 'Bloemen', 'shop', 'office' ], [ 'Schoenen', 'shop', 'fashion' ], [ 'Mode', 'shop', 'fashion' ], [ 'Kapper', 'shop', 'health' ], [ 'Wijnbar', 'bar', 'bar' ] ],
	pl: [ [ 'Piekarnia', 'cafe', 'cafe' ], [ 'Kawiarnia', 'cafe', 'cafe' ], [ 'Restauracja', 'food', 'food' ], [ 'Apteka', 'health', 'health' ], [ 'Warzywa i Owoce', 'shop', 'grocery' ], [ 'Księgarnia', 'shop', 'goods' ], [ 'Kwiaty', 'shop', 'office' ], [ 'Obuwie', 'shop', 'fashion' ], [ 'Odzież', 'shop', 'fashion' ], [ 'Fryzjer', 'shop', 'health' ], [ 'Winiarnia', 'bar', 'bar' ] ],
	hu: [ [ 'Pékség', 'cafe', 'cafe' ], [ 'Kávéház', 'cafe', 'cafe' ], [ 'Étterem', 'food', 'food' ], [ 'Patika', 'health', 'health' ], [ 'Zöldség', 'shop', 'grocery' ], [ 'Könyvesbolt', 'shop', 'goods' ], [ 'Virágbolt', 'shop', 'office' ], [ 'Cipő', 'shop', 'fashion' ], [ 'Divat', 'shop', 'fashion' ], [ 'Fodrász', 'shop', 'health' ], [ 'Borozó', 'bar', 'bar' ] ],
	da: [ [ 'Bageri', 'cafe', 'cafe' ], [ 'Café', 'cafe', 'cafe' ], [ 'Restaurant', 'food', 'food' ], [ 'Apotek', 'health', 'health' ], [ 'Frugt & Grønt', 'shop', 'grocery' ], [ 'Boghandel', 'shop', 'goods' ], [ 'Blomster', 'shop', 'office' ], [ 'Sko', 'shop', 'fashion' ], [ 'Modetøj', 'shop', 'fashion' ], [ 'Frisør', 'shop', 'health' ], [ 'Vinbar', 'bar', 'bar' ] ],
	sv: [ [ 'Bageri', 'cafe', 'cafe' ], [ 'Kafé', 'cafe', 'cafe' ], [ 'Restaurang', 'food', 'food' ], [ 'Apotek', 'health', 'health' ], [ 'Frukt & Grönt', 'shop', 'grocery' ], [ 'Bokhandel', 'shop', 'goods' ], [ 'Blommor', 'shop', 'office' ], [ 'Skor', 'shop', 'fashion' ], [ 'Mode', 'shop', 'fashion' ], [ 'Frisör', 'shop', 'health' ], [ 'Vinbar', 'bar', 'bar' ] ],
	el: [ [ 'Φούρνος', 'cafe', 'cafe' ], [ 'Καφενείο', 'cafe', 'cafe' ], [ 'Ταβέρνα', 'food', 'food' ], [ 'Φαρμακείο', 'health', 'health' ], [ 'Οπωροπωλείο', 'shop', 'grocery' ], [ 'Βιβλιοπωλείο', 'shop', 'goods' ], [ 'Άνθη', 'shop', 'office' ], [ 'Παπούτσια', 'shop', 'fashion' ], [ 'Ρούχα', 'shop', 'fashion' ], [ 'Κομμωτήριο', 'shop', 'health' ], [ 'Μεζεδοπωλείο', 'bar', 'bar' ] ],
	tr: [ [ 'Fırın', 'cafe', 'cafe' ], [ 'Kahve', 'cafe', 'cafe' ], [ 'Lokanta', 'food', 'food' ], [ 'Eczane', 'health', 'health' ], [ 'Manav', 'shop', 'grocery' ], [ 'Kitabevi', 'shop', 'goods' ], [ 'Çiçekçi', 'shop', 'office' ], [ 'Ayakkabı', 'shop', 'fashion' ], [ 'Moda', 'shop', 'fashion' ], [ 'Kuaför', 'shop', 'health' ], [ 'Meyhane', 'bar', 'bar' ] ],
	ru: [ [ 'Булочная', 'cafe', 'cafe' ], [ 'Кофейня', 'cafe', 'cafe' ], [ 'Ресторан', 'food', 'food' ], [ 'Аптека', 'health', 'health' ], [ 'Продукты', 'shop', 'grocery' ], [ 'Книги', 'shop', 'goods' ], [ 'Цветы', 'shop', 'office' ], [ 'Обувь', 'shop', 'fashion' ], [ 'Одежда', 'shop', 'fashion' ], [ 'Парикмахерская', 'shop', 'health' ], [ 'Винный бар', 'bar', 'bar' ] ],
	// (Words read most places.)
	any: [ [ 'Café', 'cafe', 'cafe' ], [ 'Bar', 'bar', 'bar' ], [ 'Pizza', 'food', 'food' ], [ 'Restaurant', 'food', 'food' ], [ 'Market', 'shop', 'grocery' ], [ 'Fashion', 'shop', 'fashion' ], [ 'Moda', 'shop', 'fashion' ], [ 'Studio', 'shop', 'health' ], [ 'Galerie', 'shop', 'office' ], [ 'Foto', 'shop', 'office' ] ],
};
const TONGUE = { us: 'en', qc: 'fr', uk: 'en', eu: 'any' };

const inRing = ( p, x, y ) => {

	let inside = false;
	for ( let j = 0, k = p.length - 1; j < p.length; k = j ++ ) {

		const a = p[ j ], b = p[ k ];
		if ( ( a.y > y ) !== ( b.y > y ) && x < ( b.x - a.x ) * ( y - a.y ) / ( b.y - a.y ) + a.x ) inside = ! inside;

	}

	return inside;

};

/**
 * @param shops the records, the surest first, or null where the map couldn't be asked
 * @param footprints build.js's
 * @param street( e, n ) whether a spot's on a street; built( e, n ) in a building; main( e, n ) on a big street
 * @param near where the drive starts, [ e, n ]; reach: how far from there (m); most: how many fronts at most, the nearest
 * @returns [ { f, j (its wall), t0, t1 (m along it), name, kind, room, n, real } ]
 */
export function streetFronts( shops, footprints, { street, main, built, region = 'any', tongue = null, near = [ 0, 0 ], reach = 900, most = 900 } ) {

	const CELL = 50;
	const spread = list => {

		const grid = new Map();
		for ( const [ x, y, thing ] of list ) {

			const k = `${ Math.floor( x / CELL ) },${ Math.floor( y / CELL ) }`;
			if ( ! grid.has( k ) ) grid.set( k, [] );
			grid.get( k ).push( [ x, y, thing ] );

		}

		return ( x, y, reach ) => {

			const out = [];
			for ( let cx = Math.floor( ( x - reach ) / CELL ); cx <= Math.floor( ( x + reach ) / CELL ); cx ++ ) for ( let cy = Math.floor( ( y - reach ) / CELL ); cy <= Math.floor( ( y + reach ) / CELL ); cy ++ ) for ( const p of grid.get( `${ cx },${ cy }` ) ?? [] ) if ( Math.hypot( p[ 0 ] - x, p[ 1 ] - y ) < reach ) out.push( p );
			return out;

		};

	};

	const real = ( shops ?? [] ).map( ( [ x, y, name, kind, room ], i ) => [ x / 10, y / 10, { name, kind, room, i } ] );
	const shopsNear = spread( real );

	// The walls that look onto a street, with their bays.
	const walls = [];
	const byBuilding = new Map();
	footprints.forEach( ( f, i ) => {

		if ( f.raised || f.parkade || f.wet || f.sacred || f.top - f.foot < 3.6 ) return;
		// (A row house with steps up to its door has a front yard there, not a shop: front-walls.js.)
		if ( f.front?.door && f.front.door.kind !== 'none' ) return;
		if ( Math.hypot( f.p[ 0 ].x - near[ 0 ], f.p[ 0 ].y - near[ 1 ] ) > reach + 100 ) return;
		// (Small old buildings in a city's middle count as houses by their shape: a house among six
		// shops and more is one with a shop under it.)
		if ( f.house && ( f.area < 25 || shopsNear( f.p[ 0 ].x, f.p[ 0 ].y, 45 ).length < 6 ) ) return;
		// (A whole city's: one with no shop near gets none, so its walls needn't be looked at.)
		if ( shops && reach === Infinity && ! shopsNear( f.p[ 0 ].x, f.p[ 0 ].y, 55 + Math.max( ...f.p.map( q => q.distanceTo( f.p[ 0 ] ) ) ) ).length ) return;
		for ( let j = 0; j < f.p.length; j ++ ) {

			const a = f.p[ j ], b = f.p[ ( j + 1 ) % f.p.length ];
			const length = a.distanceTo( b );
			if ( length < 3.6 ) continue;
			const dx = ( b.x - a.x ) / length, dy = ( b.y - a.y ) / length;
			const ox = f.ccw ? dy : - dy, oy = f.ccw ? - dx : dx;
			// Straight out from it, a street before another building: at its middle, or both its quarters.
			const looks = t => {

				const x = a.x + dx * t, y = a.y + dy * t;
				for ( let d = 0.6; d < 17; d += 1.3 ) {

					if ( built( x + ox * d, y + oy * d ) ) return 0;
					if ( street( x + ox * d, y + oy * d ) ) return main( x + ox * ( d + 1.5 ), y + oy * ( d + 1.5 ) ) ? 2 : 1;

				}

				return 0;

			};

			const on = looks( length / 2 ) || ( length > 12 ? Math.min( looks( length / 4 ), looks( length * 3 / 4 ) ) : 0 );
			if ( ! on ) continue;
			const room = length - 0.7;
			const size = 4.3 + hash( i * 7 + j ) * 2.4;
			const count = Math.max( 1, Math.round( room / size ) );
			const wide = Math.min( 7.4, room / count );
			if ( wide < 2.6 ) continue;
			const first = ( length - wide * count ) / 2;
			const wall = { f, i, j, a, dx, dy, main: on === 2, x: ( a.x + b.x ) / 2, y: ( a.y + b.y ) / 2, bays: Array.from( { length: count }, ( _, k ) => ( { t0: first + k * wide + 0.06, t1: first + ( k + 1 ) * wide - 0.06, shop: null } ) ) };
			walls.push( wall );
			if ( ! byBuilding.has( i ) ) byBuilding.set( i, [] );
			byBuilding.get( i ).push( wall );

		}

	} );

	const wallsNear = spread( walls.flatMap( wall => wall.bays.map( bay => [ wall.a.x + wall.dx * ( bay.t0 + bay.t1 ) / 2, wall.a.y + wall.dy * ( bay.t0 + bay.t1 ) / 2, { wall, bay } ] ) ) );
	// Each shop to a free bay: its own building's nearest (up to 45 m round it: a mapped point's often
	// the building's middle), or a neighbour's within 9 m.
	for ( const [ x, y, shop ] of real ) {

		let best = null, least = Infinity;
		for ( const [ bx, by, { wall, bay } ] of wallsNear( x, y, 45 ) ) {

			if ( bay.shop ) continue;
			const far = Math.hypot( bx - x, by - y );
			const own = far > 9 && inRing( wall.f.p, x, y );
			if ( far > 9 && ! own ) continue;
			// (Two of one name don't sit side by side.)
			const score = far - ( inRing( wall.f.p, x, y ) ? 6 : 0 );
			if ( score < least ) { least = score; best = bay; }

		}

		if ( best ) best.shop = { ...shop, real: true };

	}

	// The bays between them.
	const words = MADE_UP[ tongue ?? TONGUE[ region ] ?? region ] ?? MADE_UP.any;
	const fronts = [];
	for ( const [ w, wall ] of walls.entries() ) {

		const { f, i, j } = wall;
		const tall = f.top - f.foot;
		// How much of a shopping street it is: the real shops round it; where the map gave none at all,
		// the tall buildings along the bigger streets.
		const round = shops ? shopsNear( wall.x, wall.y, 55 ).length : wall.main && tall > 9 && ! f.house ? 7 : 0;
		const own = wall.bays.some( bay => bay.shop );
		const share = f.house ? 0 : round < 3 ? 0 : Math.min( 0.85, 0.25 + round * 0.05 + ( own ? 0.2 : 0 ) );
		wall.bays.forEach( ( bay, k ) => {

			const n = i * 997 + j * 61 + k * 7 + 13;
			let { shop } = bay;
			if ( ! shop ) {

				// (India's walls have their own shops, built out: fronts-india.js.)
				if ( INDIA.has( f.style ) ) return;
				// (On a wall of its own with no shop mapped, runs of bays, not one here and one there.)
				if ( hash( w * 31 + Math.floor( k / 3 ) ) > share || hash( n ) > 0.9 ) return;
				const [ name, kind, room ] = words[ Math.floor( hash( n + 5 ) * words.length ) ];
				shop = { name, kind, room, real: false };

			}

			const m = ( bay.t0 + bay.t1 ) / 2;
			fronts.push( { f, j, t0: bay.t0, t1: bay.t1, ...shop, n, tall, far: Math.hypot( wall.a.x + wall.dx * m - near[ 0 ], wall.a.y + wall.dy * m - near[ 1 ] ) } );

		} );

	}

	return fronts.sort( ( p, q ) => p.far - q.far ).slice( 0, most );

}

