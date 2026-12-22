// Real buildings as they really look, worked out from photos (scripts/new-york/): what each named one's
// walls are made of, their colour and their glass, the shapes the open map hasn't got right (a tower's
// setbacks, its crown, its spire), and what each neighbourhood's other buildings are like. place.js asks here as it dresses a
// part of the world that has a file of them, in the page, the outskirts' worker and node: plain data and sums only.
//
// A file (scripts/make-looks.mjs writes it) has:
//   styles   names, for the numbers below
//   hoods    [ { ring: [ lat, lon, ... ], look } ]   `look` as a part of regions.js's, for what differs from its own
//   looks    [ lat, lon, style, colour, glass, floor (dm), bay (dm), tiers, roof ]   the building that spot is in; `roof` the colour of its sloping roofs
//   colours  [ lat, lon, colour ]   a building of which only its walls' colour is known
//   shapes   [ { at: [ lat, lon ], reach, own, pieces: [ [ ring, floor10, top10, colour, style, glass, floor, bay, finish, top ring ] ] } ]
//            rings in dm east and north of `at`; `own`: 1 where the mapped building stays and these are added to it
const NEW_YORK = () => import( './looks/new-york.js' ), FILES = { nyc: NEW_YORK, boroughs: NEW_YORK, sanfrancisco: () => import( './looks/san-francisco.js' ) };

const inside = ( ring, x, y ) => {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ];
		if ( ( ay > y ) !== ( by > y ) && x < ax + ( y - ay ) / ( by - ay ) * ( bx - ax ) ) hit = ! hit;

	}

	return hit;

};

// (`given`: a file in hand, as scripts/new-york/ has while it's being written.)
export async function realLooks( region, { south, north, west, east }, given = null ) {

	const file = given ?? ( await FILES[ region ]?.().catch( err => { console.warn( 'City Drive: no real looks', err?.message ?? err ); return null; } ) )?.default;
	if ( ! file ) return null;
	const { styles, hoods, looks, shapes, colours = [] } = file;
	const near = ( [ lat, lon ] ) => lat > south && lat < north && lon > west && lon < east;
	return {
		styles, looks: looks.filter( near ), colours: colours.filter( near ), shapes: shapes.filter( s => near( s.at ) ),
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

	const looks = new Map(), colours = new Map(), shapes = new Map();
	for ( const look of real.looks ) for ( const id of at( ...project( look[ 0 ], look[ 1 ] ) ) ) if ( ! looks.has( id ) ) looks.set( id, look );
	for ( const [ lat, lon, colour ] of real.colours ) for ( const id of at( ...project( lat, lon ) ) ) colours.set( id, colour );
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
		replaced: id => shapes.has( id ),
		shapes: placed,
		hoodAt: ( x, y ) => hoods.find( h => x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1 && inside( h.ring, x, y ) )?.look ?? null,
	};

}
