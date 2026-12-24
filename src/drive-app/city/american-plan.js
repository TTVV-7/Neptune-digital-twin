import { hash } from './new-york-plan.js';

// Where the street things of Washington, Boston, Seattle and New Orleans go (american-kit.js and miami-kit.js are what they look
// like, new-york-kerb.js stands them there): a café's tables up against a front with room for them and its chalkboard at the kerb
// side of them, bikes to hire along the wider streets, newspaper boxes near the corners.

/**
 * @param at new-york-plan.js's own: { net, corners, rules, put, stand, clear, taken, roomFrom, road, small, shop }
 */
export function* planAmerica( { net, corners, rules, put, stand, clear, taken, roomFrom, road, small, shop } ) {

	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		const main = one.edge.width >= two.edge.width ? one : two, at = { ...corner, sides: [ one, two ], junction };
		if ( main.edge.width >= 8 && hash( corner.seed, 2 ) < rules.racks ) stand( 'racks', at, main, [ 5, 6.5, 8.5 ], 0.55, 1.1, { room: 2, turn: Math.PI } );

	}

	yield;
	let turn = 0;
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 30 || edge.width < 5 ) continue;
		if ( ++ turn % 24 === 0 ) yield;
		const p = edge.middle.p, seed = edge.id * 5.77 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), wide = edge.width / 2;
		// ( `d` m along the street, `off` in from the kerb on a side of it: where, which way the road is, and which way it isn't.)
		const spot = ( d, side, off ) => {

			for ( let i = 2; i < p.length; i += 2 ) {

				const dx = p[ i ] - p[ i - 2 ], dy = p[ i + 1 ] - p[ i - 1 ], long = Math.hypot( dx, dy );
				if ( d > long && i + 2 < p.length ) { d -= long; continue; }
				const ux = dx / long, uy = dy / long, out = [ uy * side, - ux * side ];
				return [ p[ i - 2 ] + ux * d + out[ 0 ] * ( wide + off ), p[ i - 1 ] + uy * d + out[ 1 ] * ( wide + off ), Math.atan2( - out[ 0 ], - out[ 1 ] ), out ];

			}

		};

		const first = ( edge.trim?.[ 0 ] ?? 5 ) + 3, last = edge.length - ( edge.trim?.[ 1 ] ?? 5 ) - 3;
		for ( const side of [ 1, - 1 ] ) {

			for ( let d = first; d < last - 5; d += 19 ) {

				const roll = seed + d * 3.7 + side;
				if ( hash( roll, 1 ) > rules.cafes ) continue;
				const kind = `bistro${ rules.cloths[ Math.floor( hash( roll, 2 ) * rules.cloths.length ) ] }`, many = small ? 2 : 2 + Math.floor( hash( roll, 3 ) * 4 );
				let stood = 0;
				for ( let k = 0; k < many && d + k * 2.7 < last; k ++ ) {

					const [ x0, y0, , out ] = spot( d + k * 2.7, side, 0.4 ), room = roomFrom( x0, y0, out, 9 );
					if ( room < 3.4 || room >= 9 ) continue;
					// (Before a shop, where the city says which those are.)
					if ( shop && ! shop( x0 + out[ 0 ] * ( room - 0.6 ), y0 + out[ 1 ] * ( room - 0.6 ) ) ) continue;
					const [ x, y, heading ] = spot( d + k * 2.7, side, 0.4 + Math.min( room - 1.6, 4.6 ) );
					if ( clear( x, y, 1 ) && taken.free( x, y, 1.15 ) && ! road( x, y, 1.2 ) ) { put( kind, x, y, heading, 1.15 ); stood ++; }

				}

				if ( ! stood || d - 2.4 < first ) continue;
				const [ x, y, heading, out ] = spot( d - 2.2, side, 1.1 );
				if ( clear( x, y, 0.4 ) && taken.free( x, y, 0.5 ) && ! road( x, y, 0.4 ) && roomFrom( x, y, out ) > 1.6 ) put( 'chalkboard', x, y, heading + Math.PI / 2, 0.45 );

			}

			if ( edge.width >= 8 && last - first > 16 && hash( seed, side + 51 ) < ( rules.bikes ?? 0 ) ) {

				const [ x, y, heading, out ] = spot( first + 3 + hash( seed, side + 52 ) * ( last - first - 8 ), side, 1.3 );
				if ( clear( x, y, 1.6 ) && taken.free( x, y, 1.9 ) && ! road( x, y, 0.9 ) && roomFrom( x, y, out ) > 2.6 ) put( `dockbikes${ rules.dock }`, x, y, heading, 1.9 );

			}

		}

	}

}
