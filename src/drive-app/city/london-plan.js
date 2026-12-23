import { hash } from './new-york-plan.js';

// Where London's own street things go (london-kit.js is what they look like, new-york-kerb.js stands them there). Where the
// map has them: the bus stops' flags, the post boxes, the bicycles to hire and the litter bins, and a striped post with an
// amber globe at each end of every zebra crossing. Made up, by where such things are found: telephone boxes, maps and finger
// posts by the corners of its wide streets; benches; iron bollards and the houses' bins along the narrow ones; and each
// street's name on the walls at its corners.
// (The Underground's stairs are new-york-plan.js's own rule for a subway's, by the stations on the map.)

const RUN = 6.4;	// A run of four bollards (london-kit.js).

/** The part of London a spot's in, as its plates have it: the letters before the number of its postal district. */
const PARTS = [ [ 51.5145, - 0.1, 'EC' ], [ 51.518, - 0.119, 'WC1' ], [ 51.511, - 0.123, 'WC2' ], [ 51.5135, - 0.142, 'W1' ], [ 51.499, - 0.134, 'SW1' ], [ 51.493, - 0.168, 'SW3' ], [ 51.4965, - 0.18, 'SW7' ], [ 51.5, - 0.194, 'W8' ],
	[ 51.514, - 0.2, 'W11' ], [ 51.515, - 0.178, 'W2' ], [ 51.527, - 0.16, 'NW1' ], [ 51.541, - 0.143, 'NW1' ], [ 51.54, - 0.1, 'N1' ], [ 51.517, - 0.07, 'E1' ], [ 51.526, - 0.077, 'E2' ], [ 51.505, - 0.02, 'E14' ], [ 51.502, - 0.095, 'SE1' ], [ 51.48, - 0.005, 'SE10' ], [ 51.48, - 0.145, 'SW11' ], [ 51.463, - 0.115, 'SW9' ] ];
export const partOf = ( lat, lon ) => { let part = '', most = 0.03; for ( const [ a, b, name ] of PARTS ) { const far = Math.hypot( a - lat, ( b - lon ) * 0.62 ); if ( far < most ) most = far, part = name; } return part; };

/**
 * @param at new-york-plan.js's own: { city, net, corners, rules, put, stand, clear, taken, roomFrom, road, built, small, named( road ) }
 */
export function* planLondon( { city, net, corners, rules, lists, listed, put, stand, clear, taken, roomFrom, road, built, small, named, shop } ) {

	// The zebras' posts, a step in from the kerb.
	for ( const [ x, y, turn, width, , style ] of net.crossings ?? [] ) {

		if ( style !== 2 ) continue;
		const h = turn / 1800 * Math.PI, out = width / 20 + 0.45;
		for ( const side of [ 1, - 1 ] ) {

			// (By the side they come up on: just before where people step out.)
			const e = x / 10 + Math.cos( h ) * out * side + Math.sin( h ) * 2.1 * side, n = y / 10 - Math.sin( h ) * out * side + Math.cos( h ) * 2.1 * side;
			if ( clear( e, n, 0.2 ) && taken.free( e, n, 0.2 ) && ! road( e, n, 0.15 ) ) put( 'belisha', e, n, h, 0.3 );

		}

	}

	// (A flag's read from along the street.)
	listed( city.props?.stop, 'busflag', () => 'busflag', 0.45, null, Math.PI / 2 );
	yield;
	listed( lists.post, 'postbox', () => 'postbox', 0.45 );
	listed( lists.hire, 'hire', i => ( hash( i, 3 ) < 0.35 ? 'hirebikes3' : 'hirebikes5' ), 2.1 );
	listed( lists.bins, 'litter', () => 'litter', 0.4 );
	// (Made up as well where the map has next to none.)
	const few = list => ( list?.length ?? 0 ) < 6;
	yield;
	const [ lat, lon ] = city.origin, part = ( e, n ) => partOf( lat + n / 111320, lon + e / ( 111320 * Math.cos( lat * Math.PI / 180 ) ) ), plates = new Set();
	let turn = 0;
	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		if ( ++ turn % 24 === 0 ) yield;
		const main = one.edge.width >= two.edge.width ? one : two, cross = main === one ? two : one, avenue = main.edge.width >= 9.5, r = k => hash( corner.seed, k ), at = { ...corner, sides: [ one, two ], junction };
		if ( few( lists.bins ) && r( 2 ) < rules.bins * ( avenue ? 1 : 0.4 ) ) stand( 'litter', at, main, [ 4.6, 5.8, 7.2 ], 0.7, 0.4, { room: 1.5 } );
		// The names, on the wall by the corner: one for each street, on one corner of the crossing or two.
		for ( const [ i, side ] of [ one, two ].entries() ) {

			const said = named( side.edge.road );
			if ( ! said || r( 21 + i ) > rules.plates ) continue;
			for ( const far of [ 3.2, 5, 7.5, 10 ] ) {

				// (Straight in from the kerb to the first wall, if there's one near.)
				const x = corner.e + side.way[ 0 ] * far, y = corner.n + side.way[ 1 ] * far;
				let d = 0.6;
				while ( d < 6 && ! built( x + side.out[ 0 ] * d, y + side.out[ 1 ] * d, null, 0 ) ) d += 0.2;
				if ( d >= 6 || d < 1 ) continue;
				for ( let k = 0; k < 6; k ++ ) if ( built( x + side.out[ 0 ] * ( d - 0.04 ), y + side.out[ 1 ] * ( d - 0.04 ), null, 0 ) ) d -= 0.04;
				// (Square to it: the wall's as far a step along.)
				if ( [ - 0.7, 0.7 ].some( s => built( x + side.way[ 0 ] * s + side.out[ 0 ] * ( d - 0.12 ), y + side.way[ 1 ] * s + side.out[ 1 ] * ( d - 0.12 ), null, 0 ) || ! built( x + side.way[ 0 ] * s + side.out[ 0 ] * ( d + 0.12 ), y + side.way[ 1 ] * s + side.out[ 1 ] * ( d + 0.12 ), null, 0 ) ) ) continue;
				const e = x + side.out[ 0 ] * ( d - 0.22 ), n = y + side.out[ 1 ] * ( d - 0.22 ), key = `${ said } ${ Math.round( e / 14 ) },${ Math.round( n / 14 ) }`;
				if ( plates.has( key ) ) break;
				plates.add( key );
				// (Over a shop's own sign and awning, where there's a shop.)
				put( `plate:${ said }:${ part( e, n ) }`, e, n, Math.atan2( - side.out[ 0 ], - side.out[ 1 ] ), 0, { up: shop?.( e, n ) ? 4.7 : 2.75, fixed: true } );
				break;

			}

		}

		if ( ! avenue ) continue;
		if ( r( 11 ) < rules.phones ) stand( r( 12 ) < 0.42 ? 'redboxes' : 'redbox', at, r( 14 ) < 0.6 ? main : cross, [ 8, 10, 12.5, 15 ], 1.05, 1.2, { room: 2.6 } );
		else if ( few( lists.post ) && r( 13 ) < rules.post ) stand( 'postbox', at, main, [ 6.5, 8, 10 ], 0.75, 0.45, { room: 1.7 } );
		if ( r( 15 ) < rules.maps ) stand( 'mapslab', at, cross, [ 5.5, 7, 9 ], 0.8, 0.5, { room: 2, turn: Math.PI / 2 } );
		else if ( r( 16 ) < rules.fingers ) stand( 'fingerpost', at, main, [ 3.6, 4.6, 6 ], 0.8, 0.35, { room: 1.7, turn: r( 17 ) * 6 } );

	}

	yield;
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 26 || edge.width < 3.5 ) continue;
		if ( ++ turn % 24 === 0 ) yield;
		const p = edge.middle.p, seed = edge.id * 7.31 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), wide = edge.width / 2;
		const spot = ( d, side, off ) => {

			for ( let i = 2; i < p.length; i += 2 ) {

				const dx = p[ i ] - p[ i - 2 ], dy = p[ i + 1 ] - p[ i - 1 ], long = Math.hypot( dx, dy );
				if ( d > long && i + 2 < p.length ) { d -= long; continue; }
				const ux = dx / long, uy = dy / long, out = [ uy * side, - ux * side ];
				return [ p[ i - 2 ] + ux * d + out[ 0 ] * ( wide + off ), p[ i - 1 ] + uy * d + out[ 1 ] * ( wide + off ), Math.atan2( - out[ 0 ], - out[ 1 ] ), out, [ ux, uy ] ];

			}

		};

		const first = ( edge.trim?.[ 0 ] ?? 5 ) + 2.5, last = edge.length - ( edge.trim?.[ 1 ] ?? 5 ) - 2.5;
		const free = ( x, y, out, r, room ) => clear( x, y, r ) && taken.free( x, y, r ) && ! road( x, y, Math.min( 0.4, r ) ) && roomFrom( x, y, out ) >= room;
		for ( const side of [ 1, - 1 ] ) {

			if ( edge.width < 9.5 ) {

				// Bollards: a few by each end of a street that has them, not all along it.
				if ( hash( seed, side + 41 ) < rules.posts * ( small ? 0.6 : 1 ) ) for ( const d of [ first + RUN / 2, first + RUN * 1.5 + 0.2, last - RUN / 2 ] ) {

					if ( d + RUN / 2 > last ) continue;
					const [ x, y, heading, out, u ] = spot( d, side, 0.4 ), post = k => [ x + u[ 0 ] * k * RUN / 4, y + u[ 1 ] * k * RUN / 4 ];
					if ( roomFrom( x, y, out ) >= 5 || ! [ - 1.5, - 0.5, 0.5, 1.5 ].every( k => { const [ a, b ] = post( k ); return clear( a, b, 0.2 ) && taken.free( a, b, 0.2 ) && ! road( a, b, 0.12 ); } ) ) continue;
					put( 'cannons', x, y, heading, 0, { hit: [ x, y, 0.2, RUN / 2 - 0.7 ] } );
					for ( const k of [ - 1.5, - 0.5, 0.5, 1.5 ] ) taken.add( ...post( k ), 0.15 );

				}

				for ( let d = first + 6; d < last - 4; d += 23 ) {

					const roll = seed + d * 3.7 + side;
					if ( hash( roll, 1 ) > rules.out ) continue;
					const [ x, y, heading, out ] = spot( d + hash( roll, 2 ) * 8, side, 0.75 ), room = roomFrom( x, y, out );
					if ( room < 5 && free( x, y, out, 0.9, 1 ) ) put( 'binsout', x, y, heading + Math.PI, 1.2 );

				}

				continue;

			}

			// A stop for the buses, on a block long enough for one.
			if ( few( city.props?.stop ) && edge.length > 75 && hash( seed, side + 61 ) < rules.stops ) {

				const [ x, y, heading, out ] = spot( first + 14 + hash( seed, side + 62 ) * Math.max( 0, last - first - 34 ), side, 0.65 );
				if ( free( x, y, out, 0.45, 1.6 ) ) put( 'busflag', x, y, heading + Math.PI / 2, 0.5 );

			}

			if ( few( lists.hire ) && edge.length > 60 && hash( seed, side + 51 ) < rules.hire ) {

				const [ x, y, heading, out ] = spot( first + 9 + hash( seed, side + 52 ) * Math.max( 0, last - first - 20 ), side, 1.25 );
				if ( free( x, y, out, 1.2, 2.4 ) && taken.free( x, y, 2 ) ) put( hash( seed, side + 53 ) < 0.5 ? 'hirebikes3' : 'hirebikes5', x, y, heading, 2.1 );

			} else if ( edge.length > 55 && hash( seed, side + 54 ) < rules.bikes ) {

				const from = first + 8 + hash( seed, side + 55 ) * Math.max( 0, last - first - 20 ), many = 3 + Math.floor( hash( seed, side + 56 ) * ( small ? 2 : 4 ) );
				for ( let k = 0; k < many; k ++ ) { const [ x, y, heading, out ] = spot( from + k * 1.1, side, 1 ); if ( free( x, y, out, 0.5, 1.6 ) ) put( hash( seed + k, 57 ) < 0.6 ? 'rackbikes' : 'rackbike', x, y, heading, 0.5 ); }

			}

			for ( let d = first + 9; d < last - 4; d += 24 ) {

				if ( hash( seed + d * 5.3 + side, 5 ) > rules.benches ) continue;
				const [ x, y, heading, out ] = spot( d, side, 1.1 );
				if ( free( x, y, out, 1.1, 2.2 ) ) put( 'parkbench', x, y, heading + Math.PI, 1.2 );

			}

		}

	}

}
