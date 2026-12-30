// A bike lane or a footway along a bridge often has a line of its own in the map, and nobody said that it's on the bridge:
// left on the ground, it ran down the bank beside it and across the motorway, the railway or the river below.
// Which stretches of a place's paths are on one: those that go along a bridge from one of its ends to the other.
// Plain JS, positions in metres (east, north), so it's tested in node (scripts/test-city-bridge-paths.mjs).

// How far (m) from a bridge's edge a path of its own can be, how near its ends the stretch must begin and end, the shortest
// that matters, how far below the land must be, and how straight along it goes (a cosine).
const ASIDE = 6, END = 20, LEAST = 10, DROP = 2, ALONG = 0.94, STEP = 2, CELL = 50;

const key = ( x, y ) => Math.floor( x / CELL ) * 65536 + Math.floor( y / CELL );

/**
 * @param paths [ [ [ east, north ], … ], … ]: the paths the map has on the ground
 * @param bridges [ { line, half } ]: the streets' bridges
 * @param height( e, n ) the land's (m)
 * @param below lines of what's on the ground that a bridge may go over: streets, railways
 * @returns [ { path: its place in `paths`, from, to: m along it, on: whether it's in the bridge's own street } ]
 */
export function pathsOnBridges( paths, bridges, height, below = [] ) {

	if ( ! bridges.length ) return [];
	const cells = new Map(), under = new Map(), put = ( into, a, b, pad, piece ) => { for ( let i = Math.floor( ( Math.min( a[ 0 ], b[ 0 ] ) - pad ) / CELL ); i <= ( Math.max( a[ 0 ], b[ 0 ] ) + pad ) / CELL; i ++ ) for ( let j = Math.floor( ( Math.min( a[ 1 ], b[ 1 ] ) - pad ) / CELL ); j <= ( Math.max( a[ 1 ], b[ 1 ] ) + pad ) / CELL; j ++ ) { const k = i * 65536 + j; if ( ! into.has( k ) ) into.set( k, [] ); into.get( k ).push( piece ); } };
	// The bridges' ends: where one goes on in the next there's none.
	const tips = bridges.flatMap( ( { line } ) => [ line[ 0 ], line[ line.length - 1 ] ] ), ends = tips.filter( ( a, i ) => ! tips.some( ( b, j ) => j !== i && Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) < 1.5 ) );
	for ( const { line, half } of bridges ) for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], long = Math.hypot( bx - ax, by - ay );
		if ( long > 0.05 ) put( cells, line[ i - 1 ], line[ i ], half + ASIDE, { ax, ay, ux: ( bx - ax ) / long, uy: ( by - ay ) / long, long, half } );

	}

	for ( const line of below ) for ( let i = 1; i < line.length; i ++ ) if ( cells.has( key( ...line[ i ] ) ) || cells.has( key( ...line[ i - 1 ] ) ) || Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) > CELL ) put( under, line[ i - 1 ], line[ i ], 0, [ line[ i - 1 ], line[ i ] ] );
	// How far outside the nearest bridge's edge a spot is, going (ux, uy) (less than 0: in its street); null where it's by none.
	const beside = ( x, y, ux, uy ) => {

		let least = null;
		for ( const s of cells.get( key( x, y ) ) ?? [] ) {

			const t = ( x - s.ax ) * s.ux + ( y - s.ay ) * s.uy, off = Math.abs( ( x - s.ax ) * s.uy - ( y - s.ay ) * s.ux ) - s.half;
			if ( t > - 1 && t < s.long + 1 && off < ASIDE && Math.abs( ux * s.ux + uy * s.uy ) > ALONG && ( least === null || off < least ) ) least = off;

		}

		return least;

	};
	const crosses = ( a, b ) => ( under.get( key( ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ) ) ?? [] ).some( ( [ c, d ] ) => {

		const side = ( p, q, r ) => ( q[ 0 ] - p[ 0 ] ) * ( r[ 1 ] - p[ 1 ] ) - ( q[ 1 ] - p[ 1 ] ) * ( r[ 0 ] - p[ 0 ] );
		return side( a, b, c ) * side( a, b, d ) < 0 && side( c, d, a ) * side( c, d, b ) < 0;

	} );
	const found = [];
	paths.forEach( ( line, path ) => {

		const spots = [];
		let long = 0;
		for ( let i = 1; i < line.length; i ++ ) {

			const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], l = Math.hypot( bx - ax, by - ay ), n = Math.max( 1, Math.ceil( l / STEP ) );
			if ( l < 0.05 ) continue;
			for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n; spots.push( { at: [ x, y ], d: long + l * k / n, off: beside( x, y, ( bx - ax ) / l, ( by - ay ) / l ) } ); }
			long += l;

		}

		for ( let i = 0; i < spots.length; i ++ ) {

			if ( spots[ i ].off === null ) continue;
			// (A few metres where it bends away don't part it.)
			let last = i;
			for ( let j = i + 1; j < spots.length && spots[ j ].d - spots[ last ].d < 6; j ++ ) if ( spots[ j ].off !== null ) last = j;
			const run = spots.slice( i, last + 1 ), a = run[ 0 ], b = run[ run.length - 1 ];
			i = last;
			if ( b.d - a.d < LEAST ) continue;
			const by = ( { at: [ x, y ] } ) => { let best = null, least = END; for ( const e of ends ) { const d = Math.hypot( e[ 0 ] - x, e[ 1 ] - y ); if ( d < least ) { least = d; best = e; } } return best; };
			const from = by( a ), to = by( b );
			// (And most of the way: not beside only the middle of a short one.)
			if ( ! from || ! to || from === to || b.d - a.d < Math.hypot( from[ 0 ] - to[ 0 ], from[ 1 ] - to[ 1 ] ) * 0.75 ) continue;
			const ha = height( ...a.at ), hb = height( ...b.at );
			const deep = run.some( s => ha + ( hb - ha ) * ( s.d - a.d ) / ( b.d - a.d ) - height( ...s.at ) > DROP ), over = run.some( ( s, k ) => k && crosses( run[ k - 1 ].at, s.at ) );
			if ( ! deep && ! over ) continue;
			const offs = run.map( s => s.off ).filter( off => off !== null ).sort( ( p, q ) => p - q );
			found.push( { path, from: a.d, to: b.d, on: offs[ offs.length >> 1 ] < 0.5 } );

		}

	} );
	return found;

}
