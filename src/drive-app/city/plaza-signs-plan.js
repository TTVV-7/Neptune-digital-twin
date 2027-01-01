// The signs by the road at a shopping plaza: a car park with low shops round it gets one, with those shops' own names on its boards.
// Which car parks are one, whose names, and where the sign stands. plaza-signs.js draws them. Plain sums, tested in node
// (scripts/test-city-plaza-signs.mjs).
import { fromLine, inside } from './services-plan.js';

const LEAST = 420, MOST = 160000, NEAR = 42, TENANTS = 3, BOARDS = 8, APART = 85, LOW = 13;
// What's first on the sign: what a plaza is known by.
// (Some cities' lists don't say what's inside a shop, but a big grocer's or drug store's name does.)
const GROCER = /\b((?<!(pet|health|camp) )foods|supermarket|superstore|supercenter|grocer\w*|safeway|save.?on.?foods|no frills|loblaws?|walmart|costco|winners|thrifty|t ?& ?t|aldi|lidl|tesco)\b|canadian tire/i, DRUGS = /\bdrugs?\b|pharma|rexall|walgreens|\bcvs\b/i;
const WEIGHT = { grocery: 5, health: 3, goods: 2.4, food: 2, cafe: 2, fashion: 2, office: 1.5, bar: 1 };
// (Not on a family game's sign, and no one person's own name.)
const NOT_HERE = /\b(sex|adult|xxx|strip ?club|escort|erotic|lingerie|cannabis|weed|marijuana|dispensary|vap\w*|smokes?|tobacco|massage|guns?|firearms?|ammo|pawn\w*|tattoos?|drs?)\b/i;
// (Nor what's no shop: a till's test record, a road, the car park's own operator, somebody in October only.)
const NO_SHOP = /\b(test|merchant|hwy|highway|parking|impark|halloween|atm|for lease)\b/i;
// (A bank says it's one. Who'd sell you a mortgage has their own name.)
const BANK = /bank|banq|banc|credit|trust|savings|union|caisse|\b(bmo|rbc|cibc|td|hsbc|anz|bnp|ing)\b|vancity|scotia|chase|wells|sparkasse|barclays|lloyds|natwest|post/i;
const hash = s => { let h = 2166136261; for ( const c of String( s ) ) h = Math.imul( h ^ c.charCodeAt( 0 ), 16777619 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
const areaOf = r => Math.abs( r.reduce( ( t, a, i ) => { const b = r[ ( i + 1 ) % r.length ]; return t + a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; }, 0 ) / 2 );
// From a spot to a ring's nearest edge: [ dx, dy ], or [ 0, 0 ] inside it.
const toRing = ( ring, x, y ) => {

	if ( inside( ring, x, y ) ) return [ 0, 0 ];
	let best = null, least = Infinity;
	for ( let k = 0, j = ring.length - 1; k < ring.length; j = k ++ ) { const v = fromLine( x, y, ...ring[ j ], ...ring[ k ] ), d = Math.hypot( ...v ); if ( d < least ) { least = d; best = v; } }
	return best;

};
const crosses = ( ax, ay, bx, by, [ cx, cy, dx, dy ] ) => {

	const side = ( px, py, qx, qy, rx, ry ) => ( qx - px ) * ( ry - py ) - ( qy - py ) * ( rx - px );
	return side( ax, ay, bx, by, cx, cy ) * side( ax, ay, bx, by, dx, dy ) < 0 && side( cx, cy, dx, dy, ax, ay ) * side( cx, cy, dx, dy, bx, by ) < 0;

};

/**
 * @param lots car parks' rings, [ [ x, y ] ] (m); shops [ [ east * 10, north * 10, name, kind, room ] ]
 * @param streets [ [ x0, y0, x1, y1, half its width ] ], without the lanes of the car parks themselves
 * @param high( x, y ) the height of what's built near a spot (m); free( x, y ) whether nothing's there and it's no road; lie( x, y ) the ground
 * @param signs [ [ x, y ] ] where others have a tall sign already
 * @returns [ { at, turn: [ x, y ] the way the road runs, names, look, seed } ]
 */
export function planPlazaSigns( lots, shops, { streets = [], high = () => 5, free = () => true, lie = () => 0, signs = [], half = Infinity, most = 60 } = {} ) {

	const C = 50, key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C ), put = ( map, k, v ) => map.has( k ) ? map.get( k ).push( v ) : map.set( k, [ v ] );
	const spread = ( map, x0, y0, x1, y1, v ) => { for ( let x = Math.floor( x0 / C ) - 1; x <= Math.floor( x1 / C ) + 1; x ++ ) for ( let y = Math.floor( y0 / C ) - 1; y <= Math.floor( y1 / C ) + 1; y ++ ) put( map, x * 65536 + y, v ); };
	const ways = new Map(), cells = new Map();
	for ( const s of streets ) spread( ways, Math.min( s[ 0 ], s[ 2 ] ), Math.min( s[ 1 ], s[ 3 ] ), Math.max( s[ 0 ], s[ 2 ] ), Math.max( s[ 1 ], s[ 3 ] ), s );
	const own = lots.filter( ring => ring.length > 2 ).map( ring => { const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ); return { ring, box: [ Math.min( ...xs ), Math.min( ...ys ), Math.max( ...xs ), Math.max( ...ys ) ], area: areaOf( ring ), shops: [] }; } ).filter( lot => lot.area > 120 && lot.area < MOST );
	own.forEach( lot => spread( cells, ...lot.box, lot ) );
	const between = ( x, y, dx, dy ) => ( ways.get( key( x, y ) ) ?? [] ).some( s => crosses( x, y, x + dx * 1.02, y + dy * 1.02, s ) );

	// Each low shop's car park: the nearest, on its own side of the street. (One that's nearer the street is a street's, with a car park behind.)
	for ( const [ e, n, name, kind, room ] of shops ) {

		const x = e / 10, y = n / 10;
		if ( Math.max( Math.abs( x ), Math.abs( y ) ) > half || ! name || [ ...name ].length > 26 || NOT_HERE.test( name ) || NO_SHOP.test( name ) || kind === 'bank' && ! BANK.test( name ) || high( x, y ) > LOW ) continue;
		let best = null, least = NEAR;
		for ( const lot of cells.get( key( x, y ) ) ?? [] ) { const v = toRing( lot.ring, x, y ), d = Math.hypot( ...v ); if ( d < least && ! between( x, y, ...v ) ) { least = d; best = lot; } }
		if ( ! best || ( ways.get( key( x, y ) ) ?? [] ).some( ( [ x0, y0, x1, y1, w ] ) => Math.hypot( ...fromLine( x, y, x0, y0, x1, y1 ) ) - w < least + 1 ) ) continue;
		best.shops.push( { name, weight: GROCER.test( name ) ? 5 : DRUGS.test( name ) ? 3.2 : WEIGHT[ room ] ?? ( kind === 'bank' ? 3 : 1.5 ), x, y } );

	}

	// Car parks that run into one another are one plaza's.
	const groups = [], joined = new Map();
	for ( const lot of own.filter( one => one.shops.length ) ) {

		if ( joined.has( lot ) ) continue;
		const group = [ lot ]; joined.set( lot, group );
		for ( const a of group ) for ( const b of new Set( a.ring.flatMap( q => cells.get( key( ...q ) ) ?? [] ) ) ) if ( b.shops.length && ! joined.has( b ) && b.ring.some( ( [ x, y ] ) => { const v = toRing( a.ring, x, y ); return Math.hypot( ...v ) < 20 && ! between( x, y, ...v ) } ) ) { joined.set( b, group ); group.push( b ); }
		groups.push( group );

	}
	const list = [], ready = groups.map( group => {

		// (One shop may be listed by more than one name, "Safeway" and "Safeway Pharmacy": the short one's kept.)
		const byName = new Map();
		for ( const shop of group.flatMap( lot => lot.shops ).sort( ( a, b ) => a.name.length - b.name.length ) ) { const k = shop.name.toLowerCase().replace( /[^\p{L}\p{N}]/gu, '' ); if ( k && ! [ ...byName.keys() ].some( had => had.length > 2 && k.startsWith( had ) || had === k ) ) byName.set( k, shop ); }
		return { group, area: group.reduce( ( t, lot ) => t + lot.area, 0 ), tenants: [ ...byName.values() ].sort( ( a, b ) => b.weight - a.weight || hash( a.name ) - hash( b.name ) ) };

	} ).filter( one => one.area >= LEAST && one.tenants.length >= TENANTS ).sort( ( a, b ) => b.tenants.length - a.tenants.length || b.area - a.area );
	for ( const { group, area, tenants } of ready ) {

		if ( list.length >= most ) break;
		// Along each street by it, a little back from the sidewalk: the widest street, by the middle of the car park's side of it.
		const seen = new Set();
		let best = null;
		for ( const lot of group ) for ( const q of lot.ring ) for ( const s of ways.get( key( ...q ) ) ?? [] ) {

			if ( seen.has( s ) ) continue;
			seen.add( s );
			const [ x0, y0, x1, y1, w ] = s, long = Math.hypot( x1 - x0, y1 - y0 );
			if ( long < 3 || w < 2.9 ) continue;
			const tx = ( x1 - x0 ) / long, ty = ( y1 - y0 ) / long;
			for ( let u = 1.5; u < long; u += 4 ) for ( const side of [ 1, - 1 ] ) for ( const back of [ 5.2, 7, 9.5 ] ) {

				const x = x0 + tx * u - ty * side * ( w + back ), y = y0 + ty * u + tx * side * ( w + back );
				if ( Math.max( Math.abs( x ), Math.abs( y ) ) > half ) continue;
				let far = Infinity, edge = 0;
				for ( const one of group ) { if ( x < one.box[ 0 ] - 12 || x > one.box[ 2 ] + 12 || y < one.box[ 1 ] - 12 || y > one.box[ 3 ] + 12 ) continue; const d = Math.hypot( ...toRing( one.ring, x, y ) ); if ( d < far ) { far = d; edge = one.area; } }
				if ( far > 11 ) continue;
				const mid = tenants.reduce( ( t, shop ) => t + Math.hypot( shop.x - x, shop.y - y ), 0 ) / tenants.length;
				const score = Math.min( w, 11 ) * 3 - far * 0.8 - ( back - 5.2 ) * 1.2 - mid * 0.1 + Math.min( edge, 4000 ) / 1000;
				if ( best && score <= best.score ) continue;
				// (Its boards run back from the road.)
				if ( ! [ - 1.9, - 0.9, 0, 0.9, 1.9 ].every( v => [ - 0.8, 0.8 ].every( h => free( x - ty * v + tx * h, y + tx * v + ty * h ) ) ) ) continue;
				if ( list.some( one => Math.hypot( one.at[ 0 ] - x, one.at[ 1 ] - y ) < APART ) || signs.some( ( [ a, b ] ) => Math.hypot( a - x, b - y ) < 45 ) ) continue;
				const hs = [ - 2.5, 0, 2.5 ].flatMap( v => [ - 1.2, 1.2 ].map( h => lie( x - ty * v + tx * h, y + tx * v + ty * h ) ) );
				if ( Math.max( ...hs ) - Math.min( ...hs ) > 0.7 ) continue;
				best = { score, at: [ x, y ], turn: [ tx, ty ] };

			}

		}
		if ( ! best ) continue;
		const names = tenants.slice( 0, BOARDS ).map( shop => shop.name ), seed = hash( names[ 0 ] + Math.round( best.at[ 0 ] ) );
		// (A big one has a tall sign, a little one may have a low one.)
		list.push( { at: best.at, turn: best.turn, names, seed, look: area > 2600 || names.length > 6 ? seed % 2 : seed % 3 } );

	}
	return list;

}

/** The ground they stand on, and before each face so no tree hides it, as trade-plan.js's forecourts. */
export const plazaGrounds = list => ( { rings: list.map( ( { at: [ x, y ], turn: [ tx, ty ] } ) => [ [ - 2.6, - 7 ], [ 2.6, - 7 ], [ 2.6, 7 ], [ - 2.6, 7 ] ].flatMap( ( [ v, h ] ) => [ x - ty * v + tx * h, y + tx * v + ty * h ].map( q => Math.round( q * 10 ) ) ) ) } );
