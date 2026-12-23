import { hash } from './new-york-plan.js';
import { planTokyo } from './tokyo-plan.js';

// Where the street things of Shanghai, Beijing, Bangkok and Cairo go (east-kit.js is what they look like, new-york-kerb.js stands
// them there), by two lists in each one's rules (new-york-plan.js's KERBS): `corners`, what stands near a corner, and `kerbs`,
// what stands along the kerb, each [ name, how many kinds of it there are, the share of the places it takes, how wide it is (m),
// and where: 'shops' before a front to trade by, 'lanes' in a narrow street only, 'wide' in a broad one only, 'homes' off them ].
// `rail`: how much of a broad street has a railing at its kerb. `poles`: how much of a narrow one has wires overhead (tokyo-plan.js).

const RAIL = 2.9, HEADING = { away: 0, street: Math.PI };

/** @param at new-york-plan.js's own: { net, corners, rules, put, stand, clear, taken, roomFrom, road, small } */
export function* planEast( at ) {

	const { net, corners, rules, put, stand, clear, taken, roomFrom, road, small } = at;
	const made = rules.poles ? yield* planTokyo( { ...at, rules: { poles: rules.poles, pole: rules.pole, narrow: rules.narrow, walls: 0, banners: 0, cycles: 0, stops: 0, mirrors: 0 } } ) : undefined;
	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		const main = one.edge.width >= two.edge.width ? one : two, other = main === one ? two : one, r = k => hash( corner.seed, k ), spot = { ...corner, sides: [ one, two ], junction };
		let roll = r( 1 );
		for ( const [ name, kinds, share, wide, where ] of rules.corners ) {

			if ( ( roll -= share ) >= 0 ) continue;
			if ( where === 'wide' && main.edge.width < 9 || where === 'lanes' && other.edge.width > 8 ) break;
			stand( kinds > 1 ? `${ name }${ Math.floor( r( 2 ) * kinds ) }` : name, spot, where === 'lanes' || r( 3 ) < 0.6 ? other : main, [ 5, 7, 9.5 ], 1.25, wide, { room: 2.5, turn: HEADING.street } );
			break;

		}

	}

	yield;
	let turn = 0;
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 24 || edge.width < 4 ) continue;
		if ( ++ turn % 24 === 0 ) yield;
		const p = edge.middle.p, seed = edge.id * 6.13 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), half = edge.width / 2;
		const spot = ( d, side, off ) => {

			for ( let i = 2; i < p.length; i += 2 ) {

				const dx = p[ i ] - p[ i - 2 ], dy = p[ i + 1 ] - p[ i - 1 ], long = Math.hypot( dx, dy );
				if ( d > long && i + 2 < p.length ) { d -= long; continue; }
				const ux = dx / long, uy = dy / long, out = [ uy * side, - ux * side ];
				return [ p[ i - 2 ] + ux * d + out[ 0 ] * ( half + off ), p[ i - 1 ] + uy * d + out[ 1 ] * ( half + off ), Math.atan2( - out[ 0 ], - out[ 1 ] ), out, [ ux, uy ] ];

			}

		};

		const first = ( edge.trim?.[ 0 ] ?? 5 ) + 2.5, last = edge.length - ( edge.trim?.[ 1 ] ?? 5 ) - 2.5;
		for ( const side of [ 1, - 1 ] ) for ( let d = first; d < last - 2; d += small ? 13 : 8 ) {

			let roll = hash( seed + d * 3.7, side + 9 );
			for ( const [ name, kinds, share, wide, where ] of rules.kerbs ) {

				if ( ( roll -= share ) >= 0 ) continue;
				if ( where === 'wide' && edge.width < 9 || where === 'lanes' && edge.width > 8 ) break;
				const [ x, y, heading, out ] = spot( Math.min( last - 1, d + hash( seed + d, side + 3 ) * 2.5 ), side, 1.0 ), room = roomFrom( x, y, out, 9 );
				if ( room < 0.9 || where === 'shops' && room > 7 || ! clear( x, y, Math.min( 1, wide ) ) || ! taken.free( x, y, wide ) || road( x, y, 0.6 ) ) break;
				put( kinds > 1 ? `${ name }${ Math.floor( hash( seed + d, 5 ) * kinds ) }` : name, x, y, heading, wide );
				break;

			}

		}

		// The railing: whole lengths, a stretch at a time, at the very edge.
		if ( rules.rail && edge.width > 9 ) for ( const side of [ 1, - 1 ] ) for ( let d = first + 3; d < last - 3; d += RAIL ) {

			if ( hash( seed + Math.floor( d / 23 ), side + 17 ) > rules.rail || small && Math.floor( d / RAIL ) % 2 ) continue;
			const [ x, y, heading, , [ ux, uy ] ] = spot( d, side, 0.22 ), ends = [ - 1.2, 0, 1.2 ].map( k => [ x + ux * k, y + uy * k ] );
			if ( ! ends.every( ( [ a, b ] ) => clear( a, b, 0.2 ) && taken.free( a, b, 0.2 ) && ! road( a, b, 0.05 ) ) ) continue;
			put( 'hulan', x, y, heading, 0, { hit: [ x, y, 0.1, 1.4 ], along: true } );
			for ( const [ a, b ] of ends ) taken.add( a, b, 0.2 );

		}

	}

	return made;

}
