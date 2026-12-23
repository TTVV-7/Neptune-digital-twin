import { hash } from './new-york-plan.js';

// Where the street things of Rio de Janeiro, Toronto, Mexico City and Buenos Aires go (americas-kit.js is what they look
// like, new-york-kerb.js stands them there). The big ones (a newsstand, a taco stand, a flower stall) stand by the corners of
// the wider streets, bollards across the corners themselves, the small ones along the kerbs, café tables up against the
// fronts. A city's rules (new-york-plan.js's KERBS) say which: `corner`, `turning`, `kerb`: [ kind, share, how much room it takes
// ( m across ), how far in from the kerb, sidewalk it needs ]; `cafes`: how many fronts have tables, of `cloths`.

/**
 * @param at new-york-plan.js's own: { net, corners, rules, put, stand, clear, taken, roomFrom, road, small }
 */
export function* planAmericas( { net, corners, rules, put, stand, clear, taken, roomFrom, road, small } ) {

	const choose = ( list, roll ) => { for ( const one of list ?? [] ) { if ( roll < one[ 1 ] ) return one; roll -= one[ 1 ]; } return null; };
	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		const main = one.edge.width >= two.edge.width ? one : two, other = main === one ? two : one, r = k => hash( corner.seed, k ), at = { ...corner, sides: [ one, two ], junction };
		const big = main.edge.width >= 7 && choose( rules.corner, r( 1 ) );
		if ( big ) stand( big[ 0 ], at, r( 3 ) < 0.6 ? main : other, [ 6.5, 8.5, 11, 14 ], big[ 3 ], big[ 2 ], { room: big[ 4 ], turn: Math.PI } );
		const low = choose( rules.turning, r( 4 ) );
		if ( low ) stand( low[ 0 ], at, r( 5 ) < 0.5 ? main : other, [ 3.5, 5 ], low[ 3 ], low[ 2 ], { room: low[ 4 ] } );

	}

	yield;
	let turn = 0;
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 28 || edge.width < 5 ) continue;
		if ( ++ turn % 24 === 0 ) yield;
		const p = edge.middle.p, seed = edge.id * 6.13 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), wide = edge.width / 2;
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

			for ( let d = first; d < last - 2; d += small ? 19 : 11 ) {

				const one = choose( rules.kerb, hash( seed + d * 3.7, side + 9 ) );
				if ( ! one ) continue;
				const [ kind, , r, off, needs ] = one, [ x, y, heading, out ] = spot( d + hash( seed + d, side + 3 ) * 4, side, off ), room = roomFrom( x, y, out, 9 );
				if ( room > needs - off && clear( x, y, r * 0.8 ) && taken.free( x, y, r ) && ! road( x, y, Math.min( r, off ) * 0.8 ) ) put( kind, x, y, heading + Math.PI, r );

			}

			// (A café at a time: three to six tables of one cloth, up against the front.)
			if ( rules.cafes && edge.width >= 6 ) for ( let d = first; d < last - 6; d += 21 ) {

				const roll = seed + d * 3.7 + side;
				if ( hash( roll, 1 ) > rules.cafes ) continue;
				const kind = `parasol${ rules.cloths[ Math.floor( hash( roll, 2 ) * rules.cloths.length ) ] }`, many = small ? 3 : 3 + Math.floor( hash( roll, 3 ) * 4 );
				for ( let k = 0; k < many && d + k * 3.1 < last; k ++ ) {

					const [ x0, y0, , out ] = spot( d + k * 3.1, side, 0.4 ), room = roomFrom( x0, y0, out, 9 );
					if ( room < 3.9 || room >= 9 ) continue;
					const [ x, y, heading ] = spot( d + k * 3.1, side, 0.4 + Math.min( room - 1.9, 4.6 ) );
					if ( clear( x, y, 1.2 ) && taken.free( x, y, 1.3 ) && ! road( x, y, 1.4 ) ) put( kind, x, y, heading, 1.3 );

				}

			}

		}

	}

}
