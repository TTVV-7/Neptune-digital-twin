import { hash } from './new-york-plan.js';

// Where Miami's own street things go (miami-kit.js is what they look like, new-york-kerb.js stands them there): tables under
// umbrellas along the fronts where the sidewalk's wide enough, scooters for rent at the kerb, newspaper boxes near the
// corners, a valet's stand here and there on the avenues.

/**
 * @param at new-york-plan.js's own: { net, corners, rules, put, stand, clear, taken, roomFrom, road, small }
 */
export function* planMiami( { net, corners, rules, put, stand, clear, taken, roomFrom, road, small } ) {

	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		const main = one.edge.width >= two.edge.width ? one : two, r = k => hash( corner.seed, k ), at = { ...corner, sides: [ one, two ], junction };
		if ( main.edge.width >= 8 && r( 2 ) < rules.racks ) stand( 'racks', at, main, [ 5, 6.5, 8.5 ], 0.55, 1.1, { room: 2, turn: Math.PI } );

	}

	yield;
	let turn = 0;
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 30 || edge.width < 6 ) continue;
		if ( ++ turn % 24 === 0 ) yield;
		const p = edge.middle.p, seed = edge.id * 7.31 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), wide = edge.width / 2;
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

			// (A café at a time: three to six tables of one cloth, up against the front.)
			for ( let d = first; d < last - 6; d += 21 ) {

				const roll = seed + d * 3.7 + side;
				if ( hash( roll, 1 ) > rules.cafes ) continue;
				const kind = `parasol${ Math.floor( hash( roll, 2 ) * 4 ) }`, many = small ? 3 : 3 + Math.floor( hash( roll, 3 ) * 4 );
				for ( let k = 0; k < many && d + k * 3.1 < last; k ++ ) {

					const [ x0, y0, , out ] = spot( d + k * 3.1, side, 0.4 ), room = roomFrom( x0, y0, out, 9 );
					if ( room < 3.9 || room >= 9 ) continue;
					const [ x, y, heading ] = spot( d + k * 3.1, side, 0.4 + Math.min( room - 1.9, 4.6 ) );
					if ( clear( x, y, 1.2 ) && taken.free( x, y, 1.3 ) && ! road( x, y, 1.4 ) ) put( kind, x, y, heading, 1.3 );

				}

			}

			if ( hash( seed, side + 51 ) < rules.scooters ) {

				const at = first + 4 + hash( seed, side + 52 ) * Math.max( 0, last - first - 14 ), kind = `vespas${ hash( seed, side + 53 ) < 0.5 ? 0 : 1 }`;
				for ( let k = 0; k < ( small ? 1 : 2 ); k ++ ) {

					const [ x, y, heading, out ] = spot( at + k * 2.9, side, 1.05 );
					if ( clear( x, y, 1.1 ) && taken.free( x, y, 1.3 ) && ! road( x, y, 0.7 ) && roomFrom( x, y, out ) > 1.7 ) put( kind, x, y, heading, 1.3 );

				}

			}

			if ( edge.width > 9 && hash( seed, side + 61 ) < rules.valets ) {

				const [ x, y, heading, out ] = spot( ( first + last ) / 2, side, 1.3 );
				if ( clear( x, y, 0.8 ) && taken.free( x, y, 1.2 ) && ! road( x, y, 0.9 ) && roomFrom( x, y, out ) > 1.8 ) put( 'valet', x, y, heading, 1 );

			}

		}

	}

}
