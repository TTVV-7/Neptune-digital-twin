import { hash } from './new-york-plan.js';

// Where Chicago's, Los Angeles's and Las Vegas's own street things go (usa-kit.js and miami-kit.js are what they look like,
// new-york-kerb.js stands them there). new-york-plan.js's KERBS has a list to a city; each line of it is one sort of thing:
//   kinds   which, by turns;  share  how many of the places it could stand have one
//   out     m from the kerb to its middle;  r  how much room it takes round that;  room  m of sidewalk it needs behind it
//   run, step   so many in a row, so far apart;  each  one place every so many metres (none: one a side of a street)
//   wide    only on roads at least so wide (m);  front  against the buildings, not at the kerb;  toward  its front to the road, not the buildings
//   near    only inside these: [ south, west, north, east ] each;  corner  at the corners of streets, not along them

/**
 * @param at new-york-plan.js's own: { city, net, corners, rules, put, stand, clear, taken, roomFrom, road, small }
 */
export function* planUsa( { city, net, corners, rules, put, stand, clear, taken, roomFrom, road, small } ) {

	const [ lat0, lon0 ] = city.origin, across = 111195 * Math.cos( lat0 * Math.PI / 180 );
	const inside = ( near, x, y ) => { if ( ! near ) return true; const lat = lat0 + y / 111195, lon = lon0 + x / across; return near.some( ( [ s, w, n, e ] ) => lat > s && lat < n && lon > w && lon < e ); };
	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		const main = one.edge.width >= two.edge.width ? one : two, at = { ...corner, sides: [ one, two ], junction };
		rules.things.forEach( ( { kinds, share, corner: here, wide = 8, r = 1.1, room = 2, near }, k ) => {

			if ( here && main.edge.width >= wide && hash( corner.seed, k + 2 ) < share && inside( near, corner.e, corner.n ) ) stand( kinds[ Math.floor( hash( corner.seed, k + 31 ) * kinds.length ) ], at, main, [ 5, 6.5, 8.5, 11 ], here, r, { room, turn: Math.PI } );

		} );

	}

	yield;
	let turn = 0;
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 30 || edge.width < 6 ) continue;
		if ( ++ turn % 24 === 0 ) yield;
		const p = edge.middle.p, seed = edge.id * 7.31 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), half = edge.width / 2;
		const spot = ( d, side, off ) => {

			for ( let i = 2; i < p.length; i += 2 ) {

				const dx = p[ i ] - p[ i - 2 ], dy = p[ i + 1 ] - p[ i - 1 ], long = Math.hypot( dx, dy );
				if ( d > long && i + 2 < p.length ) { d -= long; continue; }
				const ux = dx / long, uy = dy / long, out = [ uy * side, - ux * side ];
				return [ p[ i - 2 ] + ux * d + out[ 0 ] * ( half + off ), p[ i - 1 ] + uy * d + out[ 1 ] * ( half + off ), Math.atan2( out[ 0 ], out[ 1 ] ), out ];

			}

		};

		const first = ( edge.trim?.[ 0 ] ?? 5 ) + 3, last = edge.length - ( edge.trim?.[ 1 ] ?? 5 ) - 3;
		if ( last - first < 4 ) continue;
		for ( const side of [ 1, - 1 ] ) rules.things.forEach( ( { kinds, share, out: off = 1, r = 1, room = 1.8, run = 1, step = 3, each = 0, wide = 6, front = false, toward = false, near, corner }, k ) => {

			if ( corner || edge.width < wide || ! inside( near, p[ 0 ], p[ 1 ] ) ) return;
			const places = each ? Math.max( 1, Math.floor( ( last - first ) / each ) ) : 1;
			for ( let j = 0; j < places; j ++ ) {

				const roll = seed + j * 3.7 + side * 1.9 + k * 17.3;
				if ( hash( roll, 1 ) > share ) continue;
				const from = each ? first + ( j + hash( roll, 2 ) * 0.4 ) * each : first + hash( roll, 2 ) * Math.max( 0, last - first - run * step ), kind = kinds[ Math.floor( hash( roll, 3 ) * kinds.length ) ];
				for ( let i = 0; i < ( small ? Math.ceil( run / 2 ) : run ) && from + i * step < last; i ++ ) {

					let at = spot( from + i * step, side, off );
					const space = roomFrom( at[ 0 ], at[ 1 ], at[ 3 ], 9 );
					if ( space < room || front && space >= 9 ) continue;
					if ( front ) at = spot( from + i * step, side, off + Math.min( space - r - 0.55, 4.6 ) );
					const [ x, y, heading ] = at;
					if ( clear( x, y, r ) && taken.free( x, y, r ) && ! road( x, y, Math.min( r, off * 0.8 ) ) ) put( kind, x, y, heading + ( toward ? Math.PI : 0 ), r );

				}

			}

		} );

	}

}
