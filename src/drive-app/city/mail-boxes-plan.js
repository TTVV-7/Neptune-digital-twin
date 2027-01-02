// Canada's community mailboxes: a few grey cabinets side by side on a slab at the kerb, one set to each fifty or so homes, in the
// streets of houses where the post isn't brought to the door. Plain sums: mail-boxes.js draws them.

const CELL = 30, REACH = 85, STEP = 6;

/** Whether a place is in Canada (near enough: the towns along its border on the right side of it). */
export const inCanada = ( lat, lon ) => lat > 41.6 && lon < - 52 && lon > - 141 && ( lat > 49 && ! ( lat > 54 && lon < - 130 && lat < 56.5 && lon < - 130.1 ) || [ [ 48.3, 49, - 125.5, - 123.25 ], [ 45, 49, - 75.5, - 71 ], [ 46, 49, - 71, - 69.9 ], [ 43, 49, - 67, - 52 ], [ 42.95, 45.4, - 82.4, - 78.95 ], [ 43.6, 45.4, - 79, - 76.6 ], [ 45, 49, - 84, - 75 ], [ 41.6, 42.95, - 83, - 79 ] ].some( ( [ s, n, w, e ] ) => lat > s && lat < n && lon > w && lon < e ) );

/**
 * @param roads place.js's: [ line (dm, flat), width, kind, how high its deck is or null, ..., [ 7 ] 1 for a motorway ]
 * @param homes [ [ x, y ] ] the houses' middles
 * @param free( x, y ) whether nothing stands there; walk( x, y ) whether it's paved for walking; street( x, y, by ) whether a road's within so much; lie( x, y ) the ground's height
 * @returns [ { at: [ x, y ], heading (from north, the way the doors face: away from the road when there's a walk behind it, else to the road), many: 2 to 5 cabinets, seed } ]
 */
export function planMailBoxes( roads, homes, { half = Infinity, free = () => true, walk = null, street = () => false, lie = () => 0, most = 400 } = {} ) {

	const list = [], cells = new Map(), key = ( x, y ) => `${ Math.floor( x / CELL ) },${ Math.floor( y / CELL ) }`, served = new Set();
	homes.forEach( ( [ x, y ], i ) => { const k = key( x, y ); cells.has( k ) ? cells.get( k ).push( i ) : cells.set( k, [ i ] ); } );
	const round = ( x, y ) => { const out = [], r = Math.ceil( REACH / CELL ); for ( let b = - r; b <= r; b ++ ) for ( let a = - r; a <= r; a ++ ) for ( const i of cells.get( key( x + a * CELL, y + b * CELL ) ) ?? [] ) if ( ! served.has( i ) && Math.hypot( homes[ i ][ 0 ] - x, homes[ i ][ 1 ] - y ) < REACH ) out.push( i ); return out; };
	for ( const road of roads ) {

		const [ line, width, kind, deck ] = road;
		if ( kind !== 'minor' || deck || road[ 6 ] || road[ 7 ] || width < 5 ) continue;
		let left = 12;
		for ( let i = 0; i + 3 < line.length; i += 2 ) {

			const [ ax, ay, bx, by ] = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], d = Math.hypot( bx - ax, by - ay );
			if ( d < 0.05 ) continue;
			const ux = ( bx - ax ) / d, uy = ( by - ay ) / d;
			for ( ; left < d; left += STEP ) {

				const x = ax + ux * left, y = ay + uy * left;
				if ( Math.max( Math.abs( x ), Math.abs( y ) ) > half - 8 ) continue;
				const near = round( x, y );
				if ( near.length < 22 ) continue;
				const many = Math.min( 5, Math.max( 2, Math.round( near.length / 10 ) ) ), wide = many * 0.27 + 0.3;
				for ( const side of [ 1, - 1 ] ) {

					const ox = uy * side, oy = - ux * side, at = ( m, a = 0 ) => [ x + ox * ( width / 2 + m ) + ux * a, y + oy * ( width / 2 + m ) + uy * a ];
					// (On the strip of grass by the kerb if there's one, else just behind the walk.)
					const m = [ 1.1, 1.9, 2.7, 3.5, 4.3 ].find( m => [ - wide, 0, wide ].every( a => { const [ e, n ] = at( m, a ); return free( e, n ) && ! walk?.( e, n ) && ! walk?.( ...at( m + 0.45, a ) ) && ! walk?.( ...at( m - 0.45, a ) ) && ! street( e, n, 0.5 ); } ) );
					// (Not before a house's own door or drive: clear ground behind it too, and level.)
					if ( m === undefined || ! free( ...at( m + 2.5 ) ) || Math.abs( lie( ...at( m, - wide ) ) - lie( ...at( m, wide ) ) ) > 0.25 ) continue;
					const spot = at( m ), behind = walk && [ 1, 1.8 ].some( more => walk( ...at( m + more ) ) ), k = behind ? 1 : - 1;
					list.push( { at: spot, heading: Math.atan2( ox * k, oy * k ), many, seed: ( near.length * 0.37 + Math.abs( x ) * 0.11 ) % 1 } );
					for ( const i of near ) served.add( i );
					break;

				}
				if ( list.length >= most ) return list;

			}
			left -= d;

		}

	}
	return list;

}
