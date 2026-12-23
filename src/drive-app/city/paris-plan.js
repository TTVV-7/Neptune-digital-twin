import { hangPlates, partsOf } from './name-plates.js';
import { hash } from './new-york-plan.js';

// Where Paris's own street things go (paris-kit.js is what they look like, new-york-kerb.js stands them there):
// the drinking fountains where the map has one; poster columns, newspaper kiosks, bins and double benches made up along
// the avenues, by where such things are found; rows of bicycles; the thin iron posts all along the narrow streets, and the bins put out in them.
// (The Metro's entrances are new-york-plan.js's own rule for a subway's stairs, by the stations on the map.)

const RUN = 6.2;	// A run of four posts (paris-kit.js).

// The arrondissements' middles.
const PARTS = [ [ 48.8626, 2.3363 ], [ 48.8679, 2.3441 ], [ 48.8630, 2.3601 ], [ 48.8543, 2.3576 ], [ 48.8445, 2.3498 ], [ 48.8491, 2.3329 ], [ 48.8563, 2.3121 ], [ 48.8727, 2.3126 ], [ 48.8770, 2.3375 ], [ 48.8760, 2.3607 ],
	[ 48.8594, 2.3790 ], [ 48.8400, 2.3880 ], [ 48.8283, 2.3625 ], [ 48.8331, 2.3264 ], [ 48.8412, 2.3003 ], [ 48.8637, 2.2769 ], [ 48.8874, 2.3070 ], [ 48.8925, 2.3445 ], [ 48.8871, 2.3822 ], [ 48.8635, 2.4012 ] ].map( ( [ lat, lon ], i ) => [ lat, lon, i ? `${ i + 1 }e Arr` : '1er Arr' ] );

/**
 * @param at new-york-plan.js's own: { net, corners, rules, lists, put, stand, clear, taken, kerbAt, roomFrom, road, half, skip, small }
 */
export function* planParis( { city, net, corners, rules, lists, listed, put, stand, clear, taken, kerbAt, roomFrom, road, built, small, shop, named } ) {

	const { fountains = [] } = lists;
	for ( let i = 0; i + 1 < fountains.length; i += 2 ) {

		let e = fountains[ i ] / 10, n = fountains[ i + 1 ] / 10, heading = hash( i, 3 ) * 6.28;
		const q = kerbAt( e, n );
		// (By a street: at its kerb, with room to walk by. In a garden or a square: where it is.)
		if ( q && q.gap < 5 ) {

			if ( q.gap < - 3 ) continue;
			e += q.to[ 0 ] * ( q.gap - 1.05 ); n += q.to[ 1 ] * ( q.gap - 1.05 );
			heading = Math.atan2( q.to[ 0 ], q.to[ 1 ] );

		}

		if ( clear( e, n, 0.6 ) && taken.free( e, n, 0.6 ) && ! road( e, n, 0.5 ) ) put( 'wallace', e, n, heading, 0.75 );

	}

	yield;
	const part = partsOf( city, PARTS ), plates = new Set();
	let turn = 0;
	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		if ( ++ turn % 24 === 0 ) yield;
		const main = one.edge.width >= two.edge.width ? one : two, avenue = main.edge.width >= 10.5, r = k => hash( corner.seed, k ), at = { ...corner, sides: [ one, two ], junction };
		hangPlates( { corner, sides: [ one, two ], share: i => r( 21 + i ) > rules.plates, kind: 'plaque', done: plates, part, named, built, put, shop, high: 3 } );
		if ( r( 2 ) < rules.bins * ( avenue ? 1 : 0.55 ) ) stand( 'poubelle', at, main, [ 4.4, 5.6, 7 ], 0.65, 0.4, { room: 1.5 } );
		if ( ! avenue ) continue;
		if ( r( 11 ) < rules.columns ) stand( `morris${ Math.floor( r( 12 ) * 3 ) }`, at, main, [ 8, 10.5, 13.5 ], 1.25, 1, { room: 3.3 } );
		else if ( r( 13 ) < rules.papers ) stand( 'presse', at, main, [ 9, 12, 15, 18 ], 1.5, 1.9, { room: 3.9, turn: Math.PI } );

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
		for ( const side of [ 1, - 1 ] ) {

			if ( edge.width < 9.5 ) {

				if ( hash( seed, side + 41 ) < rules.posts * ( small ? 0.6 : 1 ) ) for ( let d = first + RUN / 2; d + RUN / 2 < last; d += RUN ) {

					const [ x, y, heading, out, u ] = spot( d, side, 0.34 ), post = k => [ x + u[ 0 ] * k * RUN / 4, y + u[ 1 ] * k * RUN / 4 ];
					// (On a straight bit of kerb with a wall somewhere behind it: not where a park or a square runs on.)
					if ( roomFrom( x, y, out ) >= 5 || ! [ - 1.5, - 0.5, 0.5, 1.5 ].every( k => { const [ a, b ] = post( k ); return clear( a, b, 0.2 ) && taken.free( a, b, 0.2 ) && ! road( a, b, 0.12 ); } ) ) continue;
					put( 'potelets', x, y, heading, 0, { hit: [ x, y, 0.2, RUN / 2 - 0.7 ] } );
					for ( const k of [ - 1.5, - 0.5, 0.5, 1.5 ] ) taken.add( ...post( k ), 0.1 );

				}

				for ( let d = first + 6; d < last - 4; d += 23 ) {

					const roll = seed + d * 3.7 + side;
					if ( hash( roll, 1 ) > rules.out ) continue;
					const [ x, y, heading, out ] = spot( d + hash( roll, 2 ) * 8, side, 0.95 ), room = roomFrom( x, y, out );
					if ( room > 1 && room < 5 && clear( x, y, 0.8 ) && taken.free( x, y, 0.9 ) && ! road( x, y, 0.4 ) ) put( 'bacs', x, y, heading, 1.1 );

				}

				continue;

			}

			if ( edge.width < 10.5 ) continue;
			// A row of bicycles somewhere along the block, and the benches between the trees.
			if ( edge.length > 55 && hash( seed, side + 51 ) < rules.bikes ) {

				const from = first + 8 + hash( seed, side + 52 ) * Math.max( 0, last - first - 26 ), many = 4 + Math.floor( hash( seed, side + 53 ) * ( small ? 3 : 6 ) );
				for ( let k = 0; k < many; k ++ ) {

					const [ x, y, heading, out ] = spot( from + k * 1.05, side, 1.0 );
					if ( clear( x, y, 0.4 ) && taken.free( x, y, 0.5 ) && ! road( x, y, 0.3 ) && roomFrom( x, y, out ) > 1.6 ) put( hash( seed + k, 54 ) < 0.75 ? 'rackbikes' : 'rackbike', x, y, heading, 0.5 );

				}

			}

			for ( let d = first + 7; d < last - 4; d += 19 ) {

				const roll = seed + d * 5.3 + side;
				if ( hash( roll, 5 ) > rules.benches ) continue;
				const [ x, y, heading, out ] = spot( d, side, 1.35 );
				if ( clear( x, y, 1 ) && taken.free( x, y, 1.2 ) && ! road( x, y, 0.6 ) && roomFrom( x, y, out ) > 2.2 ) put( 'davioud', x, y, heading, 1.3 );

			}

		}

	}

}
