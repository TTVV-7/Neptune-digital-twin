import { readSite } from './records.js';

// Real buildings as they really look, worked out from photos (scripts/new-york/): what each named one's
// walls are made of, their colour and their glass, the shapes the open map hasn't got right (a tower's
// setbacks, its crown, its spire), and what each neighbourhood's other buildings are like. place.js asks here as it dresses a
// part of the world that has a file of them, in the page, the outskirts' worker and node: plain data and sums only.
//
// A file (scripts/make-looks.mjs writes it) has:
//   styles   names, for the numbers below
//   hoods    [ { ring: [ lat, lon, ... ], look } ]   `look` as a part of regions.js's, for what differs from its own
//   looks    [ lat, lon, style, colour, glass, floor (dm), bay (dm), tiers, roof, high ]   the building that spot is in; `roof` the colour of its sloping roofs, `high` (m) where the map has no height for it
//   colours  [ lat, lon, colour ]   a building of which only its walls' colour is known
//   shapes   [ { at: [ lat, lon ], reach, own, pieces: [ [ ring, floor10, top10, colour, style, glass, floor, bay, finish, top ring, hangs, a road on it ] ] } ]
//            rings in dm east and north of `at`; `own`: 1 where the mapped building stays and these are added to it
//   kinds    [ look ]   what a kind of building looks like, by the numbers in MAPS' files, and `squares`, which of those there are
const NEW_YORK = () => import( './looks/new-york.js' ), FILES = {
	kualalumpur: () => import( './looks/kuala-lumpur.js' ),
	jakarta: () => import( './looks/jakarta.js' ),
	manila: () => import( './looks/manila.js' ),
	montreal: () => import( './looks/montreal.js' ),
	philadelphia: () => import( './looks/philadelphia.js' ),
	honolulu: () => import( './looks/honolulu.js' ),
	sandiego: () => import( './looks/san-diego.js' ),
	saopaulo: () => import( './looks/sao-paulo.js' ),
	melbourne: () => import( './looks/melbourne.js' ),
	capetown: () => import( './looks/cape-town.js' ),
	nyc: NEW_YORK, boroughs: NEW_YORK, vancouver: () => import( './looks/vancouver.js' ), sanfrancisco: () => import( './looks/san-francisco.js' ), chicago: () => import( './looks/chicago.js' ), losangeles: () => import( './looks/los-angeles.js' ), vegas: () => import( './looks/las-vegas.js' ), tokyo: () => import( './looks/tokyo.js' ), osaka: () => import( './looks/osaka.js' ), kyoto: () => import( './looks/kyoto.js' ), miami: () => import( './looks/miami.js' ), london: () => import( './looks/london.js' ), sydney: () => import( './looks/sydney.js' ), rome: () => import( './looks/rome.js' ), mumbai: () => import( './looks/mumbai.js' ), delhi: () => import( './looks/delhi.js' ), washington: () => import( './looks/washington.js' ), boston: () => import( './looks/boston.js' ), seattle: () => import( './looks/seattle.js' ), neworleans: () => import( './looks/new-orleans.js' ), rio: () => import( './looks/rio.js' ), toronto: () => import( './looks/toronto.js' ), mexico: () => import( './looks/mexico.js' ), buenosaires: () => import( './looks/buenos-aires.js' ), dubai: () => import( './looks/dubai.js' ), hongkong: () => import( './looks/hong-kong.js' ), singapore: () => import( './looks/singapore.js' ), seoul: () => import( './looks/seoul.js' ), shanghai: () => import( './looks/shanghai.js' ), beijing: () => import( './looks/beijing.js' ), bangkok: () => import( './looks/bangkok.js' ), cairo: () => import( './looks/cairo.js' ) };

// Where the city's own records and lidar say what each building is (scripts/vancouver/facts.py): a site file to each of
// the map's squares, `rows` by `columns` degrees, asked for as a place needs it (the looks' own `squares` says which there
// are: { row: [ columns ] }). How long its words are (4 bytes), its words (JSON: south, west, n, ny, steps: [ [ which, [ [ ring in dm
// from its spot, from, to ], ... ] ] ]), then columns of bytes: each building's spot (half metres north of the last one's, 255 for more to
// come: `ny` of them; and east, two columns), its kind, its height (half metres up to 120, then 60 more than its metres; 0 the
// map's own) and its roof (1 flat, or 4 for a ridge along it, 8 across, 12 a hip, plus how high).
const MAPS = { vancouver: { rows: 0.03, columns: 0.045, path: '/cities/records/vancouver/' } };
// What those records ask to be said of them, wherever they're used.
export const LOOKS_CREDIT = { vancouver: ' · Buildings: contains information licensed under the Open Government Licence – Vancouver, the Open Government Licence – North Vancouver and the Open Government Licence – Canada' };
const RISES = [ 0.8, 1.6, 2.7, 4 ], HALF = 180 / Math.PI / 6371008.8 / 2;

// The facts in a box: [ lat, lon, kind, height (m, or 0), roof (0 not known, 1 flat, or [ turn, hipped, rise ]), steps ].
// (A square that doesn't come: its buildings are as the map alone has them.)
async function factsOf( region, squares, { south, north, west, east }, site ) {

	const map = MAPS[ region ], wanted = [], facts = [];
	if ( ! map || ! squares ) return facts;
	for ( let r = Math.floor( south / map.rows ); r <= Math.floor( north / map.rows ); r ++ ) for ( let c = Math.floor( west / map.columns ); c <= Math.floor( east / map.columns ); c ++ ) {

		if ( squares[ r ]?.includes( c ) ) wanted.push( Promise.resolve( site( `${ map.path }${ r }_${ c }.bin` ) ).catch( err => { console.warn( 'City Drive: no records', err?.message ?? err ); return null; } ) );

	}

	for ( const file of ( await Promise.all( wanted ) ).filter( Boolean ) ) {

		const long = 4 + new DataView( file.buffer, file.byteOffset ).getUint32( 0, true ), bytes = file.subarray( long );
		const { south: s, west: w, n, ny, steps } = JSON.parse( new TextDecoder().decode( file.subarray( 4, long ) ) );
		const cos = Math.cos( s * Math.PI / 180 ), stepped = new Map( steps );
		for ( let i = 0, k = 0, y = 0; i < n; i ++ ) {

			while ( bytes[ k ] === 255 ) { y += 255; k ++; }
			y += bytes[ k ++ ];
			const lat = s + y * HALF, lon = w + ( bytes[ ny + i ] + bytes[ ny + n + i ] * 256 ) * HALF / cos;
			if ( lat < south || lat > north || lon < west || lon > east ) continue;
			const h = bytes[ ny + n * 3 + i ], roof = bytes[ ny + n * 4 + i ];
			facts.push( [ lat, lon, bytes[ ny + n * 2 + i ], h > 120 ? h - 60 : h / 2, roof < 4 ? roof : [ roof >> 2 === 2 ? 2 : 0, roof >> 2 === 3, RISES[ roof & 3 ] ], stepped.get( i ) ?? null ] );

		}

	}

	return facts;

}

const inside = ( ring, x, y ) => {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ];
		if ( ( ay > y ) !== ( by > y ) && x < ax + ( y - ay ) / ( by - ay ) * ( bx - ax ) ) hit = ! hit;

	}

	return hit;

};

// (`given`: a file in hand, as scripts/new-york/ has while it's being written.)
export async function realLooks( region, { south, north, west, east }, given = null, site = readSite ) {

	const file = given ?? ( await FILES[ region ]?.().catch( err => { console.warn( 'City Drive: no real looks', err?.message ?? err ); return null; } ) )?.default;
	if ( ! file ) return null;
	const { styles, hoods, looks, shapes, colours = [], kinds = [], squares = null } = file;
	const near = ( [ lat, lon ] ) => lat > south && lat < north && lon > west && lon < east;
	return {
		styles, kinds, facts: kinds.length ? await factsOf( region, squares, { south, north, west, east }, site ) : [], looks: looks.filter( near ), colours: colours.filter( near ), shapes: shapes.filter( s => near( s.at ) ),
		// (A neighbourhood's edge can be outside the square.)
		hoods: hoods.map( ( { ring, look } ) => {

			let s = 90, n = - 90, w = 180, e = - 180;
			for ( let i = 0; i < ring.length; i += 2 ) { s = Math.min( s, ring[ i ] ); n = Math.max( n, ring[ i ] ); w = Math.min( w, ring[ i + 1 ] ); e = Math.max( e, ring[ i + 1 ] ); }
			return { ring, look, s, n, w, e };

		} ).filter( h => h.n > south && h.s < north && h.e > west && h.w < east ),
	};

}

// Which of the mapped buildings stand on a spot: ( x, y ) => ids. outlines: [ [ ring, id ] ].
export function spotter( outlines ) {

	const C = 50, cells = new Map();
	outlines.forEach( ( [ ring ], i ) => {

		let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
		for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		for ( let cx = Math.floor( x0 / C ); cx <= Math.floor( x1 / C ); cx ++ ) for ( let cy = Math.floor( y0 / C ); cy <= Math.floor( y1 / C ); cy ++ ) {

			const key = cx * 65536 + cy;
			if ( ! cells.has( key ) ) cells.set( key, [] );
			cells.get( key ).push( i );

		}

	} );
	return ( x, y ) => ( cells.get( Math.floor( x / C ) * 65536 + Math.floor( y / C ) ) ?? [] ).filter( i => inside( outlines[ i ][ 0 ], x, y ) ).map( i => outlines[ i ][ 1 ] );

}

// Which look, shape and neighbourhood each mapped building has. at: every building's whole outline, in a
// spotter; project: ( lat, lon ) => [ east, north ].
export function matchLooks( real, at, project ) {

	const looks = new Map(), colours = new Map(), shapes = new Map(), facts = new Map();
	for ( const look of real.looks ) for ( const id of at( ...project( look[ 0 ], look[ 1 ] ) ) ) if ( ! looks.has( id ) ) looks.set( id, look );
	for ( const [ lat, lon, colour ] of real.colours ) for ( const id of at( ...project( lat, lon ) ) ) colours.set( id, colour );
	for ( const fact of real.facts ?? [] ) for ( const id of at( ...project( fact[ 0 ], fact[ 1 ] ) ) ) if ( ! facts.has( id ) ) facts.set( id, { look: real.kinds[ fact[ 2 ] ] ?? null, h: fact[ 3 ], roof: fact[ 4 ], steps: fact[ 5 ], at: fact[ 5 ] && project( fact[ 0 ], fact[ 1 ] ) } );
	const placed = real.shapes.map( shape => {

		const [ x, y ] = project( ...shape.at );
		// (Every building whose place it takes: the spots given, or the one it stands on.)
		if ( ! shape.own ) for ( const [ dx, dy ] of [ [ 0, 0 ], ...shape.over ?? [] ] ) for ( const id of at( x + dx, y + dy ) ) shapes.set( id, shape );
		return { ...shape, x, y };

	} );
	const hoods = real.hoods.map( ( { ring, look, s, n, w, e } ) => {

		const own = [];
		for ( let i = 0; i < ring.length; i += 2 ) own.push( project( ring[ i ], ring[ i + 1 ] ) );
		const [ x0, y0 ] = project( s, w ), [ x1, y1 ] = project( n, e );
		return { ring: own, look, x0, x1, y0, y1 };

	} );
	return {
		lookOf: id => looks.get( id ) ?? null,
		colourOf: id => colours.get( id ) ?? null,
		factOf: id => facts.get( id ) ?? null,
		replaced: id => shapes.has( id ),
		shapes: placed,
		hoodAt: ( x, y ) => hoods.find( h => x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1 && inside( h.ring, x, y ) )?.look ?? null,
	};

}
