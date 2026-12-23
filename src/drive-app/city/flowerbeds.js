// The beds a street winds between (San Francisco's crooked block of Lombard Street): a clipped hedge along each side of
// it, following the bends, and hydrangeas and shrubs filling the ground from there to the steps. place.js says which
// street ( city.crooked ); district.js plants what this works out with its own hedges and shrubs.

const FLOWERS = [ 0xd77a9c, 0xe3a3bd, 0xb7709f, 0x8f7fc0, 0xe9e2e4, 0xc94f77 ], LEAVES = [ 0x3f6d35, 0x4f7d3e, 0x355e2e, 0x5f8646 ];
const roll = ( a, b ) => ( ( Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453 ) % 1 + 1 ) % 1;

/**
 * @param crooked { lines: [ [ east, north, ... ] in dm ], width (m), deep: how far (m) the beds reach either side of the block's middle }
 * @param roadsNear( e, n, margin ), built( e, n ) what they keep off
 * @returns { hedges: [ [ east, north, heading, thick, tall, length ] ], shrubs: [ [ east, north, r, tall, colour ] ] }
 */
export function flowerbeds( { lines, width, deep }, { roadsNear, built, few = false } ) {

	const hedges = [], shrubs = [], half = width / 2, points = lines.map( line => { const p = []; for ( let i = 0; i < line.length; i += 2 ) p.push( [ line[ i ] / 10, line[ i + 1 ] / 10 ] ); return p; } );
	// The distance from a spot to the street's middle line, and the block's own straight axis.
	const off = ( x, y ) => { let best = Infinity; for ( const p of points ) for ( let i = 1; i < p.length; i ++ ) { const [ ax, ay ] = p[ i - 1 ], dx = p[ i ][ 0 ] - ax, dy = p[ i ][ 1 ] - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); best = Math.min( best, Math.hypot( x - ax - dx * t, y - ay - dy * t ) ); } return best; };
	const all = points.flat();
	let a = all[ 0 ], b = all[ 0 ], far = 0;
	for ( const p of all ) for ( const q of all ) { const d = Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ); if ( d > far ) { far = d; a = p; b = q; } }
	if ( far < 20 ) return { hedges, shrubs };
	const ux = ( b[ 0 ] - a[ 0 ] ) / far, uy = ( b[ 1 ] - a[ 1 ] ) / far;
	// The hedges: a metre and a bit at a time along each edge, none where a bend brings the street back on itself.
	for ( const p of points ) for ( let i = 1; i < p.length; i ++ ) {

		const [ ax, ay ] = p[ i - 1 ], dx = p[ i ][ 0 ] - ax, dy = p[ i ][ 1 ] - ay, length = Math.hypot( dx, dy );
		if ( length < 0.3 ) continue;
		const n = Math.max( 1, Math.round( length / 1.5 ) );
		for ( let k = 0; k < n; k ++ ) for ( const side of [ - 1, 1 ] ) {

			const t = ( k + 0.5 ) / n, out = half + 0.75, x = ax + dx * t - dy / length * out * side, y = ay + dy * t + dx / length * out * side, along = ( x - a[ 0 ] ) * ux + ( y - a[ 1 ] ) * uy;
			if ( along < 2 || along > far - 2 || off( x, y ) < half + 0.6 || roadsNear( x, y, 0.3 ) || built( x, y ) ) continue;
			hedges.push( [ x, y, Math.atan2( dx, dy ), 0.7, 0.75, length / n + 0.45 ] );

		}

	}

	// What grows between: rows across the block, each spot nudged about.
	const step = few ? 2.3 : 1.45;
	for ( let s = 2; s < far - 2; s += step ) for ( let w = - deep; w <= deep; w += step ) {

		const r0 = roll( s, w ), r1 = roll( w, s + 3 ), x = a[ 0 ] + ux * ( s + r0 ) - uy * ( w + r1 ), y = a[ 1 ] + uy * ( s + r0 ) + ux * ( w + r1 );
		if ( off( x, y ) < half + 1.7 || roadsNear( x, y, 1 ) || built( x, y ) ) continue;
		const r = 0.62 + roll( s, w + 7 ) * 0.42, bloom = roll( s + 5, w ) < 0.62;
		// (They come in drifts, a few steps of one colour.)
		const drift = Math.floor( roll( Math.floor( s / 6 ), Math.floor( w / 5 ) ) * FLOWERS.length );
		shrubs.push( [ x, y, r, r * ( 0.75 + roll( s, w + 9 ) * 0.4 ), bloom ? FLOWERS[ ( drift + ( roll( s, w + 11 ) < 0.2 ? 1 : 0 ) ) % FLOWERS.length ] : LEAVES[ Math.floor( roll( s + 1, w ) * LEAVES.length ) ] ] );

	}

	return { hedges, shrubs };

}
