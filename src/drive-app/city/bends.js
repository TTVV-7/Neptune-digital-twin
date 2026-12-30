// The map draws a bend as a few straight pieces. This eases each corner between two of them into a short curve, so the
// kerbs, the lines and the rails go round it without a kink. (place.js, before anything's made of the lines.)

// How sharp a corner is eased (degrees), how far the line may move for it (m), the longest stretch of a side it takes, and how much a step of the curve turns (degrees).
const LEAST = 5, MOST = 75, MOVE = 0.7, REACH = 22, STEP = 7;
const R = Math.PI / 180;

const keyOf = ( [ x, y ] ) => `${ Math.round( x * 10 ) },${ Math.round( y * 10 ) }`;

/** Where more than one of these lines have a corner or an end: those spots stay ([ [ [ x, y ], ... ], ... ] in m). */
export function sharedSpots( lines ) {

	const seen = new Set(), shared = new Set();
	for ( const line of lines ) for ( const k of new Set( line.map( keyOf ) ) ) if ( seen.has( k ) ) shared.add( k ); else seen.add( k );
	return shared;

}

/** A line with its corners eased, but for its ends and the `shared` ones; the very same line where there's nothing to ease. */
export function easeBends( line, shared = null ) {

	let out = null;
	for ( let i = 1; i < line.length - 1; i ++ ) {

		const [ x, y ] = line[ i ], ax = line[ i - 1 ][ 0 ] - x, ay = line[ i - 1 ][ 1 ] - y, bx = line[ i + 1 ][ 0 ] - x, by = line[ i + 1 ][ 1 ] - y;
		const a = Math.hypot( ax, ay ), b = Math.hypot( bx, by );
		const turn = a > 0.5 && b > 0.5 ? Math.PI - Math.acos( Math.min( 1, Math.max( - 1, ( ax * bx + ay * by ) / a / b ) ) ) : 0;
		if ( turn < LEAST * R || turn > MOST * R || shared?.has( keyOf( line[ i ] ) ) ) { out?.push( line[ i ] ); continue; }
		// (No more than half of either side, so that the next corner has its own half; the curve's middle is half of t sin( turn / 2 ) from the corner.)
		const t = Math.min( a / 2, b / 2, REACH, 2 * MOVE / Math.sin( turn / 2 ) ), steps = Math.max( 2, Math.min( 6, Math.ceil( turn / R / STEP ) ) );
		if ( t < 0.6 ) { out?.push( line[ i ] ); continue; }
		out ??= line.slice( 0, i );
		for ( let k = 0; k <= steps; k ++ ) {

			const s = k / steps, p = ( 1 - s ) ** 2 * t / a, q = s ** 2 * t / b, spot = [ x + ax * p + bx * q, y + ay * p + by * q ], last = out[ out.length - 1 ];
			// (Two corners' curves meet at the middle of a short side.)
			if ( Math.hypot( spot[ 0 ] - last[ 0 ], spot[ 1 ] - last[ 1 ] ) > 0.3 ) out.push( spot );

		}

	}

	if ( ! out ) return line;
	out.push( line[ line.length - 1 ] );
	return out;

}
