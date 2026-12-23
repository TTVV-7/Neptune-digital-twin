import { hash } from './new-york-plan.js';

// Where an Indian street's own things go (india-kit.js is what they look like, new-york-kerb.js stands them there): fruit
// barrows and motorcycles along the kerbs of the shopping streets, tea stalls and paan shops near the corners, yellow and
// black blocks at the crossings, a barrier or a stand of water pots here and there.

/**
 * @param at new-york-plan.js's own: { net, corners, rules, put, stand, clear, taken, roomFrom, road, small }
 */
export function* planIndia( { net, corners, rules, put, stand, clear, taken, roomFrom, road, small } ) {

	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		const main = one.edge.width >= two.edge.width ? one : two, other = main === one ? two : one, r = k => hash( corner.seed, k ), at = { ...corner, sides: [ one, two ], junction };
		if ( r( 1 ) < rules.stalls ) stand( r( 2 ) < 0.55 ? 'chai' : 'paan', at, r( 3 ) < 0.6 ? other : main, [ 5.5, 7.5, 10 ], 1.6, 1.15, { room: 2.8, turn: Math.PI } );
		else if ( r( 1 ) > 1 - rules.pots ) stand( 'matka', at, main, [ 5, 7, 9 ], 1.4, 0.6, { room: 2.2, turn: Math.PI } );
		if ( main.edge.width >= 8 && r( 4 ) < rules.blocks ) stand( 'kerbblocks', at, main, [ 4, 6 ], 0.35, 1.2, { room: 1 } );
		if ( main.edge.width >= 9 && r( 5 ) < rules.barriers ) stand( 'barricade', at, main, [ 7, 9, 12 ], 0.6, 0.9, { room: 1.4 } );

	}

	yield;
	let turn = 0;
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 26 || edge.width < 5 ) continue;
		if ( ++ turn % 24 === 0 ) yield;
		const p = edge.middle.p, seed = edge.id * 5.17 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), wide = edge.width / 2;
		const spot = ( d, side, off ) => {

			for ( let i = 2; i < p.length; i += 2 ) {

				const dx = p[ i ] - p[ i - 2 ], dy = p[ i + 1 ] - p[ i - 1 ], long = Math.hypot( dx, dy );
				if ( d > long && i + 2 < p.length ) { d -= long; continue; }
				const ux = dx / long, uy = dy / long, out = [ uy * side, - ux * side ];
				return [ p[ i - 2 ] + ux * d + out[ 0 ] * ( wide + off ), p[ i - 1 ] + uy * d + out[ 1 ] * ( wide + off ), Math.atan2( - out[ 0 ], - out[ 1 ] ), out ];

			}

		};

		const first = ( edge.trim?.[ 0 ] ?? 5 ) + 2.5, last = edge.length - ( edge.trim?.[ 1 ] ?? 5 ) - 2.5;
		for ( const side of [ 1, - 1 ] ) for ( let d = first; d < last - 2; d += small ? 14 : 8.5 ) {

			const roll = hash( seed + d * 3.7, side + 9 ), at = d + hash( seed + d, side + 3 ) * 3;
			// (Only where there's a front to trade before: somewhere the sidewalk ends at a wall.)
			const one = spot( at, side, 0.95 );
			if ( ! one ) continue;
			const [ x, y, heading, out ] = one, room = roomFrom( x, y, out, 9 );
			if ( roll < rules.bikes ) {

				if ( room > 0.9 && clear( x, y, 1 ) && taken.free( x, y, 1.35 ) && ! road( x, y, 0.75 ) ) put( `bikerow${ hash( seed + d, 5 ) < 0.5 ? 0 : 1 }`, x, y, heading, 1.35 );

			} else if ( roll < rules.bikes + rules.barrows && room < 8 && room > 1.2 ) {

				if ( clear( x, y, 1 ) && taken.free( x, y, 1.25 ) && ! road( x, y, 0.55 ) ) put( `thela${ Math.floor( hash( seed + d, 6 ) * 3 ) }`, x, y, heading + Math.PI, 1.25 );

			}

		}

	}

}
