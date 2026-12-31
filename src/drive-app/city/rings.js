// Roundabouts and other small loops of streets, round a traffic island or a little square: they're built all but level,
// but a coarse height map can have a hillside or a cliff smeared over them. road-profiles.js keeps the ones found here from climbing.

const RING = 350, LOOP = 130;	// m round, at most: a round one, and any other
const ROUND = 0.85;	// how much of the most ground its length could go round it does (a square: 0.785)
const LEAST = 40;	// m2 inside

/**
 * The small loops in a net of streets: goes round each of the patches of ground between them.
 * @param xs, ys the net's points (m); links per point, what it's joined to: [ point, m, point, m, ... ]
 * @returns [ { round, points: [ ... ] } ] in order round it
 */
export function smallLoops( xs, ys, links ) {

	// (Each point's streets by which way they leave it.)
	const count = xs.length, fans = links.map( ( by, i ) => {

		const list = [];
		for ( let k = 0; k < by.length; k += 2 ) if ( by[ k ] !== i && ! list.includes( by[ k ] ) ) list.push( by[ k ] );
		return list.length > 2 ? list.sort( ( a, b ) => Math.atan2( ys[ a ] - ys[ i ], xs[ a ] - xs[ i ] ) - Math.atan2( ys[ b ] - ys[ i ], xs[ b ] - xs[ i ] ) ) : list;

	} );
	const seen = new Set(), loops = [];
	for ( let i = 0; i < count; i ++ ) for ( const first of fans[ i ].length > 2 ? fans[ i ] : [] ) {

		if ( seen.has( i * count + first ) ) continue;
		// Always the next street round to one side, until it's back where it began.
		const points = [];
		let a = i, b = first, long = 0, area = 0, whole = false;
		while ( long <= RING ) {

			points.push( a );
			seen.add( a * count + b );
			long += Math.hypot( xs[ b ] - xs[ a ], ys[ b ] - ys[ a ] );
			area += ( ( xs[ a ] - xs[ i ] ) * ( ys[ b ] - ys[ i ] ) - ( xs[ b ] - xs[ i ] ) * ( ys[ a ] - ys[ i ] ) ) / 2;
			const fan = fans[ b ], next = fan[ ( fan.indexOf( a ) + fan.length - 1 ) % fan.length ];
			a = b;
			b = next;
			if ( a === i && b === first ) { whole = true; break; }

		}

		// (The other way round it's the outside of a net, not a patch in it.)
		if ( ! whole || area < LEAST ) continue;
		const round = 4 * Math.PI * area / ( long * long ) > ROUND;
		if ( round || long <= LOOP ) loops.push( { round, points } );

	}

	return loops;

}
