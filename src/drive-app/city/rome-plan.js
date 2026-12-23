import { hangPlates, partsOf } from './name-plates.js';
import { hash } from './new-york-plan.js';

// Where Rome's own street things go (rome-kit.js is what they look like, new-york-kerb.js stands them there): the iron
// drinking fountains where the map has one, of which there are more than two thousand; rows of scooters by the kerb of nearly
// every street; newspaper kiosks at the corners of the wide ones; bins and iron posts; and the streets' names on their walls.
// (The Metro's entrances are new-york-plan.js's own rule for a subway's stairs, by the stations on the map.)

const RUN = 6.2;	// A run of four posts (paris-kit.js).

// The old quarters, by their numbers, as the slabs on their walls have them.
const RIONI = [ [ 41.8955, 12.4925, 'R. I' ], [ 41.9010, 12.4845, 'R. II' ], [ 41.9015, 12.4798, 'R. III' ], [ 41.9060, 12.4775, 'R. IV' ], [ 41.9003, 12.4680, 'R. V' ], [ 41.8978, 12.4713, 'R. VI' ], [ 41.8940, 12.4705, 'R. VII' ], [ 41.8985, 12.4750, 'R. VIII' ],
	[ 41.8972, 12.4785, 'R. IX' ], [ 41.8922, 12.4850, 'R. X' ], [ 41.8928, 12.4778, 'R. XI' ], [ 41.8845, 12.4825, 'R. XII' ], [ 41.8885, 12.4685, 'R. XIII' ], [ 41.9032, 12.4610, 'R. XIV' ], [ 41.8950, 12.5030, 'R. XV' ], [ 41.9080, 12.4885, 'R. XVI' ],
	[ 41.9078, 12.4955, 'R. XVII' ], [ 41.9045, 12.5040, 'R. XVIII' ], [ 41.8855, 12.4950, 'R. XIX' ], [ 41.8785, 12.4755, 'R. XX' ], [ 41.8785, 12.4880, 'R. XXI' ], [ 41.9090, 12.4640, 'R. XXII' ] ];

/**
 * @param at new-york-plan.js's own: { city, net, corners, rules, lists, put, stand, clear, taken, kerbAt, roomFrom, road, built, small, shop, named( road ) }
 */
export function* planRome( { city, net, corners, rules, lists, put, stand, clear, taken, kerbAt, roomFrom, road, built, small, shop, named } ) {

	const { fountains = [] } = lists;
	for ( let i = 0; i + 1 < fountains.length; i += 2 ) {

		let e = fountains[ i ] / 10, n = fountains[ i + 1 ] / 10, heading = hash( i, 3 ) * 6.28;
		const q = kerbAt( e, n );
		if ( q && q.gap < 5 ) {

			if ( q.gap < - 3 ) continue;
			e += q.to[ 0 ] * ( q.gap - 0.75 ); n += q.to[ 1 ] * ( q.gap - 0.75 );
			heading = Math.atan2( q.to[ 0 ], q.to[ 1 ] );

		}

		if ( clear( e, n, 0.45 ) && taken.free( e, n, 0.45 ) && ! road( e, n, 0.4 ) ) put( 'nasone', e, n, heading, 0.55 );

	}

	yield;
	const part = partsOf( city, RIONI, 0.009 ), done = new Set();
	let turn = 0;
	for ( const { sides: [ one, two ], junction, ...corner } of corners ) {

		if ( ++ turn % 24 === 0 ) yield;
		const main = one.edge.width >= two.edge.width ? one : two, avenue = main.edge.width >= 9.5, r = k => hash( corner.seed, k ), at = { ...corner, sides: [ one, two ], junction };
		hangPlates( { corner, sides: [ one, two ], share: i => r( 21 + i ) > rules.plates, kind: 'targa', done, part, named, built, put, shop, high: 3.1 } );
		if ( r( 2 ) < rules.bins * ( avenue ? 1 : 0.5 ) ) stand( 'poubelle', at, main, [ 4.4, 5.6, 7 ], 0.65, 0.4, { room: 1.5 } );
		if ( avenue && r( 13 ) < rules.papers ) stand( 'edicola', at, main, [ 9, 12, 15, 18 ], 1.5, 1.9, { room: 3.9, turn: Math.PI } );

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

			// The scooters, nose to the street, three and three and three.
			const rows = hash( seed, side + 71 ) < rules.scooters ? 1 + Math.floor( hash( seed, side + 72 ) * ( small ? 2 : 4 ) ) : 0, from = first + 2 + hash( seed, side + 73 ) * Math.max( 0, last - first - rows * 2.7 - 4 );
			for ( let k = 0; k < rows; k ++ ) {

				const d = from + k * 2.7;
				if ( d + 1.4 > last ) break;
				const [ x, y, heading, out, u ] = spot( d, side, 1.2 );
				if ( roomFrom( x, y, out ) < 1.3 || ! [ - 0.86, 0, 0.86 ].every( s => { const a = x + u[ 0 ] * s, b = y + u[ 1 ] * s; return clear( a, b, 0.5 ) && taken.free( a, b, 0.5 ) && ! road( a, b, 0.35 ); } ) ) continue;
				put( `motorini${ Math.floor( hash( seed + k, side + 74 ) * 3 ) }`, x, y, heading, 0, { hit: [ x, y, 0.85, 1.25 ] } );
				for ( const s of [ - 0.86, 0, 0.86 ] ) taken.add( x + u[ 0 ] * s, y + u[ 1 ] * s, 0.8 );

			}

			if ( edge.width < 9.5 && hash( seed, side + 41 ) < rules.posts * ( small ? 0.6 : 1 ) ) for ( let d = first + RUN / 2; d + RUN / 2 < last; d += RUN ) {

				const [ x, y, heading, out, u ] = spot( d, side, 0.34 ), post = k => [ x + u[ 0 ] * k * RUN / 4, y + u[ 1 ] * k * RUN / 4 ];
				if ( roomFrom( x, y, out ) >= 5 || ! [ - 1.5, - 0.5, 0.5, 1.5 ].every( k => { const [ a, b ] = post( k ); return clear( a, b, 0.2 ) && taken.free( a, b, 0.2 ) && ! road( a, b, 0.12 ); } ) ) continue;
				put( 'potelets', x, y, heading, 0, { hit: [ x, y, 0.2, RUN / 2 - 0.7 ] } );
				for ( const k of [ - 1.5, - 0.5, 0.5, 1.5 ] ) taken.add( ...post( k ), 0.1 );

			}

			if ( edge.width >= 10.5 ) for ( let d = first + 7; d < last - 4; d += 23 ) {

				if ( hash( seed + d * 5.3 + side, 5 ) > rules.benches ) continue;
				const [ x, y, heading, out ] = spot( d, side, 1.35 );
				if ( clear( x, y, 1 ) && taken.free( x, y, 1.2 ) && ! road( x, y, 0.6 ) && roomFrom( x, y, out ) > 2.2 ) put( 'davioud', x, y, heading, 1.3 );

			}

		}

	}

}
