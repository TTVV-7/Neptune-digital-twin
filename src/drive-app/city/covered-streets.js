// The map calls a few metres of street under something built over it (the walkway between two shopping centres, a covered
// lane's roof) a tunnel, and a tunnel is dug, with ramps: an ordinary flat street went down under the ground and up again there.
// Which of a place's short tunnels are only that: what's on the ground doesn't go over them, nor does the land.

// The longest one that can be (m) and the longest that the map puts a level down, how near what lies right over it is, and how much higher the land has to be over a real one.
const LONGEST = 120, LOW = 40, OVER = 3, HILL = 3, STEP = 4, MEET = 1.5, CELL = 50;

const off = ( [ x, y ], [ ax, ay ], [ bx, by ] ) => { const ex = bx - ax, ey = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ); return Math.hypot( ax + ex * t - x, ay + ey * t - y ); };

/**
 * @param tunnels [ [ [ east, north ], … ]  (m), … ]: the short tunnels' roads
 * @param ground the streets and railways on the ground, lines too
 * @param others the rest of the tunnels: one that goes on in another, or that starts under the ground, is a tunnel
 * @param height( e, n ) the land's (m)
 * @param low which of them the map puts a level down (it does so with many that aren't); paths the footways: one of those under one of these is under something
 * @returns the ones to leave on the ground, by their places in `tunnels`
 */
export function coveredStreets( tunnels, ground, others, height, { low = () => false, paths = [] } = {} ) {

	// (The pieces of what's about, by squares: only those with a short tunnel in them.)
	const found = [], key = ( i, j ) => i * 65536 + j, wanted = new Map();
	const squares = ( points, by, use ) => { const xs = points.map( p => p[ 0 ] ), ys = points.map( p => p[ 1 ] ); for ( let i = Math.floor( ( Math.min( ...xs ) - by ) / CELL ); i <= ( Math.max( ...xs ) + by ) / CELL; i ++ ) for ( let j = Math.floor( ( Math.min( ...ys ) - by ) / CELL ); j <= ( Math.max( ...ys ) + by ) / CELL; j ++ ) use( key( i, j ) ); };
	for ( const line of tunnels ) for ( let i = 1; i < line.length; i ++ ) squares( [ line[ i - 1 ], line[ i ] ], OVER, k => wanted.set( k, [] ) );
	for ( const [ list, dug ] of [ [ ground, false ], [ paths, null ], [ others, true ], [ tunnels, true ] ] ) for ( const way of list ) for ( let i = 1; i < way.length; i ++ ) squares( [ way[ i - 1 ], way[ i ] ], 0, k => wanted.get( k )?.push( [ way[ i - 1 ], way[ i ], dug, way ] ) );
	const about = q => wanted.get( key( Math.floor( q[ 0 ] / CELL ), Math.floor( q[ 1 ] / CELL ) ) ) ?? [];
	tunnels.forEach( ( line, which ) => {

		const spots = [];
		let long = 0;
		for ( let i = 1; i < line.length; i ++ ) {

			const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], l = Math.hypot( bx - ax, by - ay ), n = Math.max( 1, Math.ceil( l / STEP ) );
			for ( let k = 0; k < n; k ++ ) spots.push( [ ax + ( bx - ax ) * k / n, ay + ( by - ay ) * k / n, long + l * k / n ] );
			long += l;

		}

		if ( long > ( low( which ) ? LOW : LONGEST ) || long < 0.5 ) return;
		const ends = [ line[ 0 ], line[ line.length - 1 ] ], near = new Set();
		for ( let i = 1; i < line.length; i ++ ) squares( [ line[ i - 1 ], line[ i ] ], OVER, k => { for ( const piece of wanted.get( k ) ) near.add( piece ); } );
		const meets = ( q, dug ) => about( q ).some( ( [ a, b, under, way ] ) => under === dug && way !== line && off( q, a, b ) < MEET );
		if ( ends.some( q => meets( q, true ) || ! meets( q, false ) ) ) return;
		// (Not by its ends, where it meets the streets it joins.)
		const inside = [ ...spots.filter( ( [ , , d ] ) => d > OVER + 1 && d < long - OVER - 1 ) ];
		if ( ! inside.length ) { const [ a, b ] = ends; inside.push( [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2, long / 2 ] ); }
		const reach = Math.min( OVER, long / 2 - 0.1 );
		for ( const [ a, b, dug ] of near ) if ( ( dug === false || dug === null && low( which ) ) && inside.some( p => off( p, a, b ) < reach ) ) return;
		const from = height( ...line[ 0 ] ), to = height( ...line[ line.length - 1 ] );
		if ( inside.some( ( [ x, y, d ] ) => height( x, y ) > from + ( to - from ) * d / long + HILL ) ) return;
		found.push( which );

	} );
	return found;

}
