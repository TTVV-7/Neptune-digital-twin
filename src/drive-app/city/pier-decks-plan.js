// The wide piers, wharves and jetties the map has as outlines, wherever they stand out over the sea: extras.js lays their planks on piles,
// harbour.js puts their handrails round and docks.js their fenders, bollards and lamps, as a ready-made city's have.
const inside = ( ring, x, y ) => { let is = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) is = ! is; } return is; };
const areaOf = ring => Math.abs( ring.reduce( ( sum, [ x, y ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % ring.length ]; return sum + x * v - u * y; }, 0 ) / 2 );
const roundOf = ring => ring.reduce( ( sum, a, i ) => sum + Math.hypot( a[ 0 ] - ring[ ( i + 1 ) % ring.length ][ 0 ], a[ 1 ] - ring[ ( i + 1 ) % ring.length ][ 1 ] ), 0 );
const LEAST = 6, WET = 0.5, ROUND = 14000;

/** A ring cut off at the square's sides (each side in turn). */
function cut( ring, half ) {

	for ( const [ axis, sign ] of [ [ 0, 1 ], [ 0, - 1 ], [ 1, 1 ], [ 1, - 1 ] ] ) {

		const over = q => q[ axis ] * sign - half, out = [];
		ring.forEach( ( b, i ) => {

			const a = ring[ ( i + ring.length - 1 ) % ring.length ], da = over( a ), db = over( b );
			if ( da > 0 !== db > 0 ) { const t = da / ( da - db ); out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ] ); }
			if ( db <= 0 ) out.push( b );

		} );
		ring = out;

	}

	return ring;

}

/**
 * @param list the map's infrastructure: [ type, points (m), tags ]
 * @param half the square's half side (m); wet( east, north ): the sea; free( east, north ): nothing of a landmark's own there
 * @return the rings, flat, in tenths of a metre
 */
export function planPierDecks( list, { half, wet, free = () => true } ) {

	const decks = [], seen = new Set();
	for ( const [ type, points, p ] of list ) {

		if ( type !== 3 || p.class !== 'pier' ) continue;
		let ring = Array.isArray( points[ 0 ]?.[ 0 ] ) ? points[ 0 ] : points;
		ring = ring.filter( ( q, i ) => { const o = ring[ ( i + 1 ) % ring.length ]; return Math.hypot( q[ 0 ] - o[ 0 ], q[ 1 ] - o[ 1 ] ) > 0.05; } );
		if ( ring.length < 3 ) continue;
		ring = cut( ring, half );
		if ( ring.length < 3 || areaOf( ring ) < LEAST ) continue;
		const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), x0 = Math.min( ...xs ), x1 = Math.max( ...xs ), y0 = Math.min( ...ys ), y1 = Math.max( ...ys ), key = [ x0, x1, y0, y1 ].map( Math.round ).join();
		if ( seen.has( key ) ) continue;
		// (Spots all over it, and its corners where it's too slim to have any.)
		const step = Math.max( 1.5, Math.max( x1 - x0, y1 - y0 ) / 40 ), spots = [];
		for ( let x = x0 + step / 2; x < x1; x += step ) for ( let y = y0 + step / 2; y < y1; y += step ) if ( inside( ring, x, y ) ) spots.push( [ x, y ] );
		if ( spots.length < 3 ) spots.push( ...ring );
		if ( spots.filter( q => wet( ...q ) ).length < spots.length * WET || spots.filter( q => ! free( ...q ) ).length > spots.length * 0.3 ) continue;
		const mid = [ ( x0 + x1 ) / 2, ( y0 + y1 ) / 2 ];
		seen.add( key );
		decks.push( { far: Math.hypot( ...mid ), round: roundOf( ring ), ring: ring.flat().map( v => Math.round( v * 10 ) ) } );

	}

	// (The nearest 14 km of edge: more than Vancouver's harbour has in a square.)
	let left = ROUND;
	return decks.sort( ( a, b ) => a.far - b.far ).filter( ( { round } ) => ( left -= round ) > 0 ).map( ( { ring } ) => ring );

}

/**
 * Which piers are for pleasure, not for ships: what the map says of it, or its name ("Llandudno Pier", but not "Pier 35" or "Government Pier").
 * @return their rings
 */
export const pleasurePiers = list => list.filter( ( [ type, , p ] ) => type === 3 && p.class === 'pier' ).filter( ( [ , , p ] ) => {

	const tags = p.source_tags ?? '', name = /"primary":"([^"]*)"/.exec( p.names ?? '' )?.[ 1 ] ?? p[ '@name' ] ?? '';
	if ( /"floating":"yes"|"historic":"ruins"/.test( tags ) || /government|ferry|cargo|terminal|breakwater|\bwall\b|\bpier\s*[A-Z]?\d+/i.test( name ) ) return false;
	return /"tourism":"(attraction|theme_park)"|"leisure":|"heritage":/.test( tags ) || /[a-z]\s+pier$|^pier (de|du|des) |^(scheveningse|sellin\w*|seebr\u00fccke)\b|seebr\u00fccke|pleasure|palace/i.test( name );

} ).map( ( [ , points ] ) => Array.isArray( points[ 0 ]?.[ 0 ] ) ? points[ 0 ] : points ).filter( ring => ring.length > 3 && Math.hypot( ...[ 0, 1 ].map( k => Math.max( ...ring.map( q => q[ k ] ) ) - Math.min( ...ring.map( q => q[ k ] ) ) ) ) > 120 );
