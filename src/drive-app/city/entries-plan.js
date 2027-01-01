// The way in at the foot of an office block, a tower of flats or a walk-up: which buildings have one drawn (entries.js), which
// wall it's in and where along it, clear of the shops' fronts, and of what sort. Plain sums: nothing of three.js.

const OFFICE = /office|ribbon|glass|mies|fins|banded|eggcrate|piers|metal_panel/, FLATS = /tower|flats|balcony|apartments|lowrise|condo|brick|estate|hdb|white|loft/, NEVER = /house|industrial|shed|civic|shop|casino|villa|terrace|trim|stone|school|church/;
// Where flats of three and four floors stand back behind a lawn, with a door and a small porch to the street.
const WALK_UPS = new Set( [ 'vancouver', 'northwest', 'us', 'sunbelt', 'brickcity', 'losangeles', 'toronto', 'austral' ] );
// Each one's width (m), and how much room it wants between the wall and the street's edge.
export const SORTS = { office: { wide: 11.6, room: 3.6, sorts: 3 }, flats: { wide: 7.6, room: 3.2, sorts: 3 }, walk: { wide: 3.8, room: 2.8, sorts: 3 } };

// (How far apart two are, at the least.)
const APART = 18;
const hash = ( x, y ) => { const v = Math.sin( x * 12.9898 + y * 78.233 ) * 43758.5453; return v - Math.floor( v ); };

/** What sort of way in a building has, or null. high: to its top (m). */
export function entryKind( { style = '', high, area, house = false }, region ) {

	if ( house || NEVER.test( style ) || area < 150 ) return null;
	if ( high >= 19 ) return OFFICE.test( style ) ? 'office' : FLATS.test( style ) ? 'flats' : null;
	if ( high >= 12 && area > 500 && OFFICE.test( style ) ) return 'office';
	return high >= 7.5 && area > 260 && WALK_UPS.has( region ) && /apartments|lowrise|brick/.test( style ) ? 'walk' : null;

}

/**
 * @param buildings [ { ring: [ [ e, n ] ], style, high, area, house } ], or null for one that's to have none
 * @param edge( e, n ) how far off the nearest street's edge is (m), or Infinity
 * @param free( e, n, index ) whether nothing stands there, shop( e, n, margin ) whether a shop's front is there, lie( e, n ) the ground's height
 * @returns (a part at a time) [ { kind, sort, at: [ e, n ], out, room, y, seed } ]
 */
export function* planEntries( buildings, { region, edge, free, shop = () => false, lie = () => 0, half = Infinity, most = Infinity } ) {

	const list = [], done = new Map(), key = ( x, y ) => Math.floor( x / APART ) * 65536 + Math.floor( y / APART ), put = ( x, y ) => { const k = key( x, y ); if ( done.has( k ) ) done.get( k ).push( [ x, y ] ); else done.set( k, [ [ x, y ] ] ); };
	const near = ( x, y ) => [ - APART, 0, APART ].some( dx => [ - APART, 0, APART ].some( dy => done.get( key( x + dx, y + dy ) )?.some( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < APART ) ) );
	let k = 0;
	for ( const [ index, b ] of [ ...buildings.entries() ].filter( ( [ , b ] ) => b && entryKind( b, region ) ).sort( ( p, q ) => q[ 1 ].high - p[ 1 ].high ) ) {

		const kind = entryKind( b, region );
		if ( list.length >= most ) break;
		if ( ++ k % 12 === 0 ) yield;
		const { wide, room: wants, sorts } = SORTS[ kind ], { ring } = b, n = ring.length, walls = [];
		const ccw = ring.reduce( ( t, p, i ) => { const q = ring[ ( i + 1 ) % n ]; return t + p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ]; }, 0 ) > 0;
		for ( let i = 0; i < n; i ++ ) {

			const a = ring[ i ], c = ring[ ( i + 1 ) % n ], long = Math.hypot( c[ 0 ] - a[ 0 ], c[ 1 ] - a[ 1 ] );
			if ( long < wide + 0.3 ) continue;
			const ux = ( c[ 0 ] - a[ 0 ] ) / long, uy = ( c[ 1 ] - a[ 1 ] ) / long, nx = ccw ? uy : - uy, ny = ccw ? - ux : ux, mx = ( a[ 0 ] + c[ 0 ] ) / 2, my = ( a[ 1 ] + c[ 1 ] ) / 2;
			const gap = edge( mx, my );
			// (Facing it: nearer the street out from the wall than at it.)
			if ( gap > 26 || Math.max( Math.abs( mx ), Math.abs( my ) ) > half || edge( mx + nx * 2, my + ny * 2 ) > gap - 1.2 ) continue;
			walls.push( { a, ux, uy, nx, ny, long, score: Math.min( long, 30 ) / ( 9 + gap ) } );

		}
		walls.sort( ( p, q ) => q.score - p.score );
		search: for ( const { a, ux, uy, nx, ny, long } of walls.slice( 0, 4 ) ) for ( let off = 0; off <= ( long - wide ) / 2; off += 1.6 ) for ( const way of off ? [ 1, - 1 ] : [ 1 ] ) {

			const t = long / 2 + off * way, x = a[ 0 ] + ux * t, y = a[ 1 ] + uy * t, across = [ - 0.5, - 0.25, 0, 0.25, 0.5 ].map( f => [ x + ux * wide * f, y + uy * wide * f ] );
			if ( shop( x, y, wide / 2 + 0.3 ) ) continue;
			const room = edge( x, y );
			if ( room < wants || room > 30 ) continue;
			const deep = Math.min( room - 0.4, 3.4 );
			if ( ! across.every( ( [ e, m ] ) => free( e + nx * 0.9, m + ny * 0.9, index ) && free( e + nx * deep, m + ny * deep, index ) ) ) continue;
			const ys = across.map( ( [ e, m ] ) => lie( e + nx, m + ny ) ), top = Math.max( ...ys );
			if ( top - Math.min( ...ys ) > ( kind === 'walk' ? 0.7 : 1 ) || Math.abs( lie( x + nx * deep, y + ny * deep ) - top ) > 1 ) continue;
			// (One to a corner: a tower and what it stands on are often mapped apart.)
			if ( near( x, y ) ) break search;
			const seed = hash( Math.round( x ), Math.round( y ) );
			let sort = Math.floor( seed * sorts );
			// (The ones on posts want more of it.)
			if ( room < 6.2 && ( kind === 'office' && sort === 2 || kind === 'flats' && sort === 0 ) ) sort = 1;
			list.push( { kind, sort, at: [ x, y ], out: [ nx, ny ], room, y: top, seed } );
			put( x, y );
			break search;

		}

	}
	return list;

}

// The ground each one stands on and its path to the sidewalk, as rings of tenths of a metre (grounds-plan.js's groundsTest).
export function doorsteps( list ) {

	return { rings: list.map( ( { kind, at: [ x, y ], out: [ nx, ny ], room } ) => { const w = SORTS[ kind ].wide / 2, d = Math.min( room, 12 ); return [ [ - w, - 0.5 ], [ w, - 0.5 ], [ w, 3.6 ], [ 1.6, 3.6 ], [ 1.6, d ], [ - 1.6, d ], [ - 1.6, 3.6 ], [ - w, 3.6 ] ].flatMap( ( [ u, z ] ) => [ Math.round( ( x - ny * u + nx * z ) * 10 ), Math.round( ( y + nx * u + ny * z ) * 10 ) ] ); } ) };

}

// The stretch of wall each takes, for shops.js to leave alone.
export const waysOf = list => list.map( ( { kind, at, out } ) => ( { at, out, wide: SORTS[ kind ].wide } ) );
