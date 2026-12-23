import { hash } from './new-york-plan.js';
import { planTokyo } from './tokyo-plan.js';

// Where the street things of Hong Kong, Singapore, Seoul and Dubai go (asia-kit.js is what they look like, new-york-kerb.js
// stands them there). Two lists to a city (new-york-plan.js's KERBS):
//   corner  [ kind, how many of the corners, how far from it (m), in from the kerb, how wide, sidewalk it needs ]
//   along   [ kinds, how many of the places, in from the kerb, how wide, sidewalk it needs, the street's least and most width ]
// `rails`: how many of the big streets' corners have railings either side; `poles` and the rest: tokyo-plan.js's, for a city with those too.

/**
 * @param at new-york-plan.js's own: { net, corners, rules, put, stand, clear, taken, roomFrom, road, small }
 */
export function* planAsia( all ) {

	const { net, corners, rules, put, stand, clear, taken, roomFrom, road, small } = all;
	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		const main = one.edge.width >= two.edge.width ? one : two, r = k => hash( corner.seed, k ), at = { ...corner, sides: [ one, two ], junction };
		if ( main.edge.width >= 9 && r( 40 ) < ( rules.rails ?? 0 ) ) for ( const side of [ one, two ] ) for ( const d of small ? [ 4.2 ] : [ 4.2, 7.25, 10.3 ] ) stand( 'hkrail', at, side, [ d ], 0.28, 1.45, { room: 1.4 } );
		for ( const [ i, [ kind, share, off, back, wide, room ] ] of ( rules.corner ?? [] ).entries() ) if ( r( i + 1 ) < share ) stand( kind, at, r( i + 21 ) < 0.6 ? main : main === one ? two : one, [ off, off + 2, off + 4.5 ], back, wide, { room, turn: Math.PI } );

	}

	yield;
	let turn = 0;
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 28 || edge.width < 5 ) continue;
		if ( ++ turn % 24 === 0 ) yield;
		const p = edge.middle.p, seed = edge.id * 6.13 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), half = edge.width / 2;
		const spot = ( d, side, off ) => {

			for ( let i = 2; i < p.length; i += 2 ) {

				const dx = p[ i ] - p[ i - 2 ], dy = p[ i + 1 ] - p[ i - 1 ], long = Math.hypot( dx, dy );
				if ( d > long && i + 2 < p.length ) { d -= long; continue; }
				const ux = dx / long, uy = dy / long, out = [ uy * side, - ux * side ];
				return [ p[ i - 2 ] + ux * d + out[ 0 ] * ( half + off ), p[ i - 1 ] + uy * d + out[ 1 ] * ( half + off ), Math.atan2( - out[ 0 ], - out[ 1 ] ), out ];

			}

		};

		const first = ( edge.trim?.[ 0 ] ?? 5 ) + 3, last = edge.length - ( edge.trim?.[ 1 ] ?? 5 ) - 3;
		for ( const [ i, [ kinds, share, back, wide, room, least = 0, most = 99 ] ] of ( rules.along ?? [] ).entries() ) {

			if ( edge.width < least || edge.width > most ) continue;
			// (A thing keeps to its own streets: half have it, twice as thick.)
			if ( hash( seed, i + 61 ) < 0.5 ) continue;
			const step = wide * 2 + ( small ? 6 : 1.2 );
			for ( const side of [ 1, - 1 ] ) for ( let d = first + wide; d + wide < last; d += step ) {

				const run = Math.floor( d / 19 ), roll = seed + run * 3.7 + side * 1.9 + i * 13;
				if ( hash( roll, 1 ) > share * 2 ) continue;
				const [ x, y, heading, out ] = spot( d, side, back ), free = roomFrom( x, y, out, 9 );
				// (Before a wall, not out in the open.)
				if ( free + back < room || free > 8.5 || ! clear( x, y, wide * 0.8 ) || ! taken.free( x, y, wide ) || road( x, y, Math.min( back, wide ) * 0.8 ) ) continue;
				put( kinds[ Math.floor( hash( roll + d, 2 ) * kinds.length ) ], x, y, heading + Math.PI, wide );

			}

		}

	}

	yield;
	return rules.poles ? yield* planTokyo( all ) : {};

}
