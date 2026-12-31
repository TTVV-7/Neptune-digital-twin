// Which stretch of a way is a bridge or a tunnel. The map says so as shares of the way's whole length ("from 0.42 to
// 0.68"), and a long railway is only here as far as the tiles round the player go: taken as shares of what's here, the
// bridges and tunnels land kilometres off (Seoul's line 2 came up out of the ground at City Hall). The way's joints with
// others have their shares too (`connectors`), and other ways that start or end at a joint say where it is.

const near = ( a, b ) => Math.abs( a[ 0 ] - b[ 0 ] ) + Math.abs( a[ 1 ] - b[ 1 ] ) < 1.5;
const listed = p => { try { return JSON.parse( p.connectors ?? '[]' ); } catch { return []; } };

/** Where joints are: id => [ x, y ], from the ways ([ type, line, p ]) that start or end at one. `cut( end, before )`:
 *  whether a line's end is only where a tile stops. */
export function jointSpots( segments, cut ) {

	const spots = new Map();
	for ( const [ type, line, p ] of segments ) {

		if ( type !== 2 || line.length < 2 || ! p.connectors ) continue;
		for ( const { connector_id: id, at } of listed( p ) ) {

			if ( at !== 0 && at !== 1 || spots.has( id ) ) continue;
			const [ end, before ] = at ? [ line[ line.length - 1 ], line[ line.length - 2 ] ] : [ line[ 0 ], line[ 1 ] ];
			if ( ! cut( end, before ) ) spots.set( id, end );

		}

	}

	return spots;

}

/** The pieces of one way, joined end to start as far as they go. */
export function joinPieces( pieces ) {

	const chains = pieces.map( piece => [ ...piece ] );
	for ( let i = 0; i < chains.length; ) {

		const next = chains.findIndex( ( other, k ) => k !== i && near( chains[ i ][ chains[ i ].length - 1 ], other[ 0 ] ) );
		if ( next < 0 ) { i ++; continue; }
		chains[ i ].push( ...chains[ next ].slice( 1 ) );
		chains.splice( next, 1 );
		if ( next < i ) i --;

	}

	return chains;

}

/** How far along a line (m) each share of its way is, from the shares that are known: { from, to (the shares at its
 *  ends), at( share ) => m }, or null where too few are. `ends`: whether the line's start and end are the way's own. */
export function sharesOf( line, ends, p, spots ) {

	const along = [ 0 ];
	for ( let i = 1; i < line.length; i ++ ) along.push( along[ i - 1 ] + Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) );
	const total = along[ along.length - 1 ];
	if ( ! total ) return null;
	if ( ends[ 0 ] && ends[ 1 ] ) return { from: 0, to: 1, at: share => share * total };
	const known = ends[ 0 ] ? [ [ 0, 0 ] ] : [];
	for ( const { connector_id: id, at } of listed( p ).sort( ( a, b ) => a.at - b.at ) ) {

		const spot = spots.get( id );
		if ( ! spot || at === 0 || at === 1 ) continue;
		let off = 2, far = null;
		for ( let i = 1; i < line.length; i ++ ) {

			const [ ax, ay ] = line[ i - 1 ], ex = line[ i ][ 0 ] - ax, ey = line[ i ][ 1 ] - ay;
			const t = Math.max( 0, Math.min( 1, ( ( spot[ 0 ] - ax ) * ex + ( spot[ 1 ] - ay ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
			const d = Math.hypot( ax + ex * t - spot[ 0 ], ay + ey * t - spot[ 1 ] );
			if ( d < off ) { off = d; far = along[ i - 1 ] + ( along[ i ] - along[ i - 1 ] ) * t; }

		}

		const last = known[ known.length - 1 ];
		if ( far !== null && ( ! last || far > last[ 1 ] && at > last[ 0 ] ) ) known.push( [ at, far ] );

	}

	if ( ends[ 1 ] && ( ! known.length || known[ known.length - 1 ][ 1 ] < total ) ) known.push( [ 1, total ] );
	const first = known[ 0 ], last = known[ known.length - 1 ];
	// (Two joints a few metres apart, a switch and the next, say nothing of how long the way is.)
	if ( known.length < 2 || last[ 1 ] - first[ 1 ] < Math.max( 15, total * 0.02 ) ) return null;
	const long = ( last[ 1 ] - first[ 1 ] ) / ( last[ 0 ] - first[ 0 ] );	// the whole way, m
	if ( long < total * 0.95 ) return null;
	const clamp = v => Math.max( 0, Math.min( 1, v ) );
	return {
		from: ends[ 0 ] ? 0 : clamp( first[ 0 ] - first[ 1 ] / long ), to: ends[ 1 ] ? 1 : clamp( last[ 0 ] + ( total - last[ 1 ] ) / long ),
		at: share => {

			if ( share <= first[ 0 ] ) return Math.max( 0, first[ 1 ] - ( first[ 0 ] - share ) * long );
			if ( share >= last[ 0 ] ) return Math.min( total, last[ 1 ] + ( share - last[ 0 ] ) * long );
			const i = known.findIndex( k => k[ 0 ] >= share ), a = known[ i - 1 ], b = known[ i ];
			return a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * ( share - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] );

		},
	};

}
