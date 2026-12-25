import { Group, Vector3 } from 'three';
import { Parts, hangers, steelPaint } from './bridge-parts.js';
import { STAYED } from './stayed-spans.js';

// The bridges held up by cables straight from their towers (stayed-spans.js has their measures): the towers from the river bed up,
// the deck's own girders under the roads place.js lays, and the cables, each a rope of hangers()'s from the tower's head to the deck's edge.

const DARK = 0x6f6e69;

/** @param bridge place.js's: { own, line, part, towers, tops, deck }; at the ground's height at (east, north) */
export function stayedBridge( bridge, { at } ) {

	const look = STAYED.find( s => s.id === bridge.own ), group = new Group();
	group.name = bridge.id;
	const [ e0, n0, e1, n1 ] = bridge.line, length = Math.hypot( e1 - e0, n1 - n0 ), ux = ( e1 - e0 ) / length, uy = ( n1 - n0 ) / length;
	const spot = ( d, s ) => [ e0 + ux * d - uy * s, n0 + uy * d + ux * s ];
	const place = ( [ d, y, s ] ) => { const [ e, n ] = spot( d, s ); return new Vector3( - e, y, n ); };
	const road = d => { const i = Math.min( Math.max( d / 10, 0 ), bridge.deck.length - 1.001 ), k = Math.floor( i ); return bridge.deck[ k ][ 1 ] * ( 1 - i + k ) + bridge.deck[ k + 1 ][ 1 ] * ( i - k ); };
	const [ first, last ] = bridge.part, here = d => d >= first && d < last, parts = new Parts( place ), ropes = [];
	const { half, gap = 0, colour } = look;

	// The deck: a girder down each edge, a thin slab between them ( under the roads' own ), a beam across every few metres.
	const slabs = gap ? [ [ - half, - gap ], [ gap, half ] ] : [ [ - half, half ] ], step = 10;
	for ( let d = Math.floor( first / step ) * step; d < last; d += step ) {

		const a = Math.max( d, first, 0 ), c = Math.min( d + step, last, length );
		if ( c - a < 0.1 ) continue;
		const y0 = road( a ) - 0.55, y1 = road( c ) - 0.55;
		for ( const [ s0, s1 ] of slabs ) {

			parts.quad( [ a, y0, s0 ], [ c, y1, s0 ], [ c, y1, s1 ], [ a, y0, s1 ], [ 0, 1, 0 ], 0x86847e );
			parts.quad( [ a, y0 - 0.5, s0 ], [ c, y1 - 0.5, s0 ], [ c, y1 - 0.5, s1 ], [ a, y0 - 0.5, s1 ], [ 0, - 1, 0 ], DARK );
			for ( const s of [ s0 + 0.35, s1 - 0.35 ] ) parts.beam( [ a, y0 - 0.95, s ], [ c, y1 - 0.95, s ], 0.7, 1.9, colour );
			parts.box( a - 0.2, a + 0.2, y0 - 1.9, y0 - 0.4, s0 + 0.6, s1 - 0.6, DARK );

		}

	}

	// A post, square and tapering: from `y0` to `y1`, its middle and its size ( along, across ) at each.
	const post = ( d, y0, y1, s0, s1, [ l0, w0 ], [ l1, w1 ], hex = colour ) => {

		const ring = ( y, s, l, w ) => [ [ d - l / 2, y, s - w / 2 ], [ d + l / 2, y, s - w / 2 ], [ d + l / 2, y, s + w / 2 ], [ d - l / 2, y, s + w / 2 ] ], low = ring( y0, s0, l0, w0 ), high = ring( y1, s1, l1, w1 );
		for ( const [ i, out ] of [ [ 0, 0, - 1 ], [ 1, 0, 0 ], [ 0, 0, 1 ], [ - 1, 0, 0 ] ].entries() ) { const k = ( i + 1 ) % 4; parts.quad( low[ i ], low[ k ], high[ k ], high[ i ], out, hex ); }
		parts.quad( ...high, [ 0, 1, 0 ], hex );

	};

	bridge.towers.forEach( ( t, i ) => {

		const top = bridge.tops[ i ], deck = road( t ), rise = top - deck;
		if ( here( t ) ) {

			const foot = Math.min( ...[ - half, 0, half ].map( s => Math.max( 0, at( ...spot( t, s ) ) ) ) ) - 5;
			if ( look.tower === 'mast' ) {

				// A broad pier up to under the road, a beam out under both decks, and the mast through the slot between them.
				post( t, foot, deck - 5, 0, 0, [ 13, 17 ], [ 12, 13 ] );
				post( t, foot, Math.max( 3.5, foot + 6.5 ), 0, 0, [ 26, 34 ], [ 25, 33 ] );
				parts.box( t - 4, t + 4, deck - 8, deck - 2.6, - half + 3, half - 3, colour );
				post( t, deck - 5, deck + rise * 0.55, 0, 0, [ 12, 7.2 ], [ 9, 6 ] );
				post( t, deck + rise * 0.55, top - 1.5, 0, 0, [ 9, 6 ], [ 8.6, 8.6 ] );
				post( t, top - 1.5, top, 0, 0, [ 9.4, 9.4 ], [ 9.4, 9.4 ] );
				// (The seam down each face, where the cables go in.)
				for ( const side of [ - 1, 1 ] ) parts.box( t + side * 4.42 - 0.12, t + side * 4.42 + 0.12, deck + rise * 0.6, top - 3, - 1.4, 1.4, DARK );

			} else {

				const [ low, high ] = look.legs, knee = deck + rise * ( look.beam ?? 0.35 ), wide = half > 10 ? 4.6 : 2.8, thick = half > 10 ? 3.2 : 2.4;
				for ( const side of [ - 1, 1 ] ) {

					post( t, foot, deck, side * ( low + ( deck - foot ) * 0.02 ), side * low, [ wide * 1.5, thick * 1.25 ], [ wide * 1.15, thick ] );
					post( t, deck, knee, side * low, side * high, [ wide * 1.15, thick ], [ wide, thick ] );
					post( t, knee, top, side * high, side * high, [ wide, thick ], [ wide * 0.9, thick * 0.9 ] );
					post( t, foot, Math.max( 3, foot + 6 ), side * low, side * low, [ wide * 3, thick * 3.4 ], [ wide * 2.8, thick * 3.2 ] );

				}

				parts.box( t - wide * 0.45, t + wide * 0.45, deck - 6, deck - 2.6, - low, low, colour );
				if ( look.beam ) parts.box( t - wide * 0.4, t + wide * 0.4, knee - 3.2, knee + 1.6, - high, high, colour );

			}

		}

		// Its cables: each row's from the tower's head, the furthest from the top, to the deck, evenly out to the end or to half way to the next.
		const reach = way => { const next = bridge.towers[ i + way ]; return next === undefined ? ( way < 0 ? t : length - t ) - 2 : Math.abs( next - t ) / 2 - 3; };
		for ( const way of [ - 1, 1 ] ) for ( const s of look.fans ) for ( let k = 1; k <= look.cables; k ++ ) {

			const near = look.tower === 'mast' ? 14 : 10, d = t + way * ( near + ( reach( way ) - near ) * ( k - 1 ) / ( look.cables - 1 ) );
			if ( ! here( d ) ) continue;
			const up = look.low + ( 0.97 - look.low ) * ( ( k - 1 ) / ( look.cables - 1 ) ) ** 0.8, y = deck + rise * up;
			const [ , high ] = look.legs ?? [], hold = look.tower === 'mast' ? Math.sign( s ) * ( Math.abs( s ) > 12 ? 3.2 : 1.2 ) : Math.sign( s ) * high;
			ropes.push( [ [ d, road( d ) - 0.2, s ], [ t + way * ( look.tower === 'mast' ? 4.2 : 1.8 ), y, hold ] ] );

		}

	} );

	group.add( ...parts.meshes( steelPaint(), look.id ) );
	if ( ropes.length ) group.add( hangers( ropes.map( ends => ends.map( place ) ), { colour: look.cable, thick: look.thick, name: `${ look.id }-stays` } ) );
	return group;

}
