// A fairground drawn (fair-plan.js says what stands where): its roller coasters (coasters.js), rides and stalls, in a few meshes of
// painted shapes like the big bridges. The ones that turn are a mesh each (turning.js). All of it is solid.
import { Group, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';
import { coasterTrain } from './coaster-trains.js';
import { drawCoaster, drawStation } from './coasters.js';
import { planFair } from './fair-plan.js';
import { turns } from './turning.js';

const BRIGHT = [ 0xd8342c, 0xf0b428, 0x2a78c8, 0x2f9e58, 0xe8702a, 0xc23a86, 0x7a4ab0 ], CREAM = 0xf2eada, WHITE = 0xf4f2ec, STEEL = 0xb9bdc0, DARK = 0x35343a, GOLD = 0xc79a35;
const TAU = Math.PI * 2;

export function buildFair( city, { at } ) {

	const group = new Group(), plan = planFair( city ), parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 80 );
	group.name = 'fair';
	for ( const coaster of plan.coasters ) { drawCoaster( parts, coaster, at, plan.clear ); drawStation( parts, coaster, at, plan.clear ); const train = coasterTrain( coaster, at ); if ( train ) group.add( train ); }
	for ( const ride of plan.rides ) { const stand = standRide( parts, ride, at( ride.e, ride.n ) ); if ( stand ) group.add( stand ); }

	for ( const { e, n, turn, seed } of plan.stalls ) {

		const ground = at( e, n ), c = Math.cos( turn ), s = Math.sin( turn );
		stall( parts.within( ( [ x, y, z ] ) => [ e + x * c - z * s, ground + y, n + x * s + z * c ] ), seed );

	}

	group.add( ...parts.meshes( steelPaint(), 'fairground' ) );
	return group;

}

// One ride: what stands still goes in `parts`; returns what turns, if it does.
function standRide( parts, { kind, e, n, turn, seed, size = 1 }, ground ) {

	const c = Math.cos( turn ), s = Math.sin( turn );
	// (Its own measures: x to its front, y up, z along.)
	const here = parts.within( ( [ x, y, z ] ) => [ e + ( x * c - z * s ) * size, ground + y * size, n + ( x * s + z * c ) * size ] ), moving = new Parts( ( [ x, y, z ] ) => new Vector3( - x, y, z ) );
	const speed = DRAW[ kind ]( here, moving, seed );
	if ( ! speed ) return null;
	// (A wheel turns about the line through its hub; the rest about their middle.)
	const [ rate, axis = 'y', high = 0 ] = speed, turner = new Group(), stand = new Group();
	turner.add( ...moving.meshes( steelPaint(), 'ride' ) );
	turner.position.y = high;
	stand.position.set( - e, ground, n );
	stand.rotation.y = axis === 'y' ? 0 : turn;
	stand.scale.setScalar( size );
	stand.name = `ride-${ kind }`;
	stand.add( turner );
	turns( turner, rate, axis );
	return stand;

}

/** A ride on its own, in a landmark's house (icon-places.js `ride`): { kind, e, n, turn, seed } on ground `y` high. */
export function buildRide( ride, y ) {

	const group = new Group(), parts = new Parts( ( [ e, up, n ] ) => new Vector3( - e, up, n ), 80 ), stand = standRide( parts, ride, y );
	group.name = 'ride';
	group.add( ...parts.meshes( steelPaint(), 'ride-foot' ), ...stand ? [ stand ] : [] );
	return group;

}

const paint = ( seed, k = 0 ) => BRIGHT[ ( seed + k ) % BRIGHT.length ];

// A ring of flat faces between two circles (a drum, a cone, a disc), its colours in turn.
export function round( p, r0, y0, r1, y1, sides, hexes, { x = 0, z = 0, from = 0 } = {} ) {

	const list = Array.isArray( hexes ) ? hexes : [ hexes ];
	for ( let k = 0; k < sides; k ++ ) {

		const a = from + k / sides * TAU, b = from + ( k + 1 ) / sides * TAU, m = ( a + b ) / 2, rise = y1 - y0, run = r0 - r1;
		const out = Math.abs( rise ) < 1e-3 ? [ 0, 1, 0 ] : [ Math.cos( m ) * Math.abs( rise ), run * Math.sign( rise ), Math.sin( m ) * Math.abs( rise ) ];
		p.quad( [ x + Math.cos( a ) * r0, y0, z + Math.sin( a ) * r0 ], [ x + Math.cos( b ) * r0, y0, z + Math.sin( b ) * r0 ], [ x + Math.cos( b ) * r1, y1, z + Math.sin( b ) * r1 ], [ x + Math.cos( a ) * r1, y1, z + Math.sin( a ) * r1 ], out, list[ k % list.length ] );

	}

}

const ring = ( r, k, n, y = 0 ) => [ Math.cos( k / n * TAU ) * r, y, Math.sin( k / n * TAU ) * r ];

const DRAW = {

	carousel( still, moving, seed ) {

		round( still, 8.2, 0, 8.2, 0.4, 20, CREAM );
		round( still, 8.2, 0.4, 0, 0.4, 20, 0xa8875c );
		round( moving, 7.7, 0.45, 7.7, 0.62, 20, paint( seed ) );
		round( moving, 7.7, 0.62, 0, 0.62, 20, 0x9a7a52 );
		round( moving, 8, 3.9, 8, 4.7, 20, [ paint( seed ), CREAM ] );
		round( moving, 8.3, 4.7, 0.7, 7.2, 20, [ paint( seed ), WHITE ] );
		round( moving, 7.9, 4, 0, 4.15, 20, CREAM );
		round( moving, 0.7, 7.2, 0.05, 8.4, 8, GOLD );
		round( moving, 2, 0.6, 2, 4.1, 10, [ CREAM, GOLD ] );
		for ( const [ r, n ] of [ [ 6.8, 14 ], [ 4.7, 10 ] ] ) for ( let k = 0; k < n; k ++ ) {

			const a = k / n * TAU, c = Math.cos( a ), s = Math.sin( a ), high = 1.1 + 0.5 * ( ( k * 7 ) % 5 ) / 5, coat = [ WHITE, 0x6a4326, 0x2c2a2a, 0xd9c6a0 ][ k % 4 ];
			moving.beam( [ c * r, 0.6, s * r ], [ c * r, 4.1, s * r ], 0.07, 0.07, GOLD );
			// (A horse, its nose the way it goes round.)
			const q = moving.within( ( [ x, y, z ] ) => [ c * ( r + z ) - s * x, high + y, s * ( r + z ) + c * x ] );
			q.box( - 0.65, 0.55, 0.15, 0.65, - 0.18, 0.18, coat );
			q.beam( [ 0.5, 0.5, 0 ], [ 0.85, 1.15, 0 ], 0.26, 0.3, coat );
			q.beam( [ 0.78, 1.12, 0 ], [ 1.2, 0.95, 0 ], 0.2, 0.22, coat );
			q.box( - 0.2, 0.25, 0.62, 0.74, - 0.2, 0.2, paint( k ) );
			for ( const [ x, z ] of [ [ - 0.55, - 0.12 ], [ - 0.55, 0.12 ], [ 0.45, - 0.12 ], [ 0.45, 0.12 ] ] ) q.beam( [ x, 0.2, z ], [ x * 1.25, - 0.4, z ], 0.1, 0.1, coat );

		}

		return [ 0.42 ];

	},

	swings( still, moving, seed ) {

		round( still, 3.4, 0, 3, 0.6, 14, paint( seed, 1 ) );
		round( still, 3, 0.6, 0, 0.6, 14, STEEL );
		round( still, 0.9, 0.6, 0.65, 10.2, 10, [ paint( seed ), CREAM ] );
		round( moving, 5.6, 9.7, 5.6, 10.5, 18, [ paint( seed ), CREAM ] );
		round( moving, 5.6, 10.5, 0.8, 12.4, 18, [ paint( seed ), WHITE ] );
		round( moving, 5.6, 9.7, 0, 9.9, 18, CREAM );
		round( moving, 0.8, 12.4, 0.1, 13.4, 8, GOLD );
		for ( const [ r, n ] of [ [ 5.2, 18 ], [ 3.6, 12 ] ] ) for ( let k = 0; k < n; k ++ ) {

			// (Swung out as they go round.)
			const top = ring( r, k, n, 9.7 ), seat = ring( r + 3.1, k, n, 3.9 );
			moving.beam( top, seat, 0.05, 0.05, STEEL );
			moving.box( seat[ 0 ] - 0.28, seat[ 0 ] + 0.28, 3.5, 3.95, seat[ 2 ] - 0.28, seat[ 2 ] + 0.28, paint( k, seed ) );

		}

		return [ 0.9 ];

	},

	wheel( still, moving, seed ) {

		const hub = 9.2, r = 7.6, n = 12;
		for ( const z of [ - 1.5, 1.5 ] ) for ( const x of [ - 4, 4 ] ) still.beam( [ x, 0, z * 1.5 ], [ 0, hub, z ], 0.34, 0.34, paint( seed, 2 ) );
		still.box( - 5, 5, 0, 0.5, - 3, 3, STEEL );
		still.box( - 0.4, 0.4, hub - 0.4, hub + 0.4, - 1.7, 1.7, STEEL );
		for ( let k = 0; k < n; k ++ ) {

			const a = k / n * TAU, b = ( k + 1 ) / n * TAU, p = z => [ Math.cos( a ) * r, Math.sin( a ) * r, z ], q = z => [ Math.cos( b ) * r, Math.sin( b ) * r, z ];
			for ( const z of [ - 1, 1 ] ) { moving.beam( [ 0, 0, z ], p( z ), 0.13, 0.13, WHITE ); moving.beam( p( z ), q( z ), 0.18, 0.18, paint( seed ) ); }
			moving.beam( p( - 1 ), p( 1 ), 0.1, 0.1, WHITE );
			round( moving.within( ( [ x, y, z ] ) => [ p( 0 )[ 0 ] + x, p( 0 )[ 1 ] + y, z ] ), 0.85, - 0.7, 0.7, 0.35, 8, paint( k ) );

		}

		return [ 0.16, 'z', hub ];

	},

	octopus( still, moving, seed ) {

		round( still, 2.4, 0, 2, 0.7, 12, paint( seed, 1 ) );
		round( still, 2, 0.7, 0, 0.7, 12, DARK );
		round( moving, 1, 0.7, 0.8, 4, 10, [ paint( seed ), CREAM ] );
		round( moving, 1.4, 4, 0.2, 5.4, 10, [ paint( seed ), GOLD ] );
		for ( let k = 0; k < 8; k ++ ) {

			const rise = 1.9 + 1.5 * Math.sin( k / 8 * TAU ), end = ring( 6.6, k, 8, rise + 0.5 );
			moving.beam( ring( 0.8, k, 8, 3.4 ), end, 0.34, 0.34, paint( seed, 2 ) );
			round( moving.within( ( [ x, y, z ] ) => [ end[ 0 ] + x, rise + y - 0.4, end[ 2 ] + z ] ), 1.05, - 0.4, 1.25, 0.5, 8, paint( k, seed ) );
			round( moving.within( ( [ x, y, z ] ) => [ end[ 0 ] + x, rise + y - 0.4, end[ 2 ] + z ] ), 1.25, 0.1, 0, 0.1, 8, DARK );

		}

		return [ 0.6 ];

	},

	ship( still, moving, seed ) {

		still.box( - 5.5, 5.5, 0, 0.5, - 3.4, 3.4, STEEL );
		for ( const z of [ - 2.6, 2.6 ] ) { for ( const x of [ - 3.6, 3.6 ] ) still.beam( [ x, 0.4, z * 1.15 ], [ 0, 9.4, z ], 0.42, 0.42, paint( seed, 2 ) ); still.beam( [ - 1.9, 5, z * 1.07 ], [ 1.9, 5, z * 1.07 ], 0.26, 0.26, paint( seed, 2 ) ); }
		still.beam( [ 0, 9.4, - 2.8 ], [ 0, 9.4, 2.8 ], 0.5, 0.5, STEEL );
		// The boat, part way up its swing.
		const lean = 0.3 + ( seed % 5 ) * 0.09, on = ( x, y ) => { const c = Math.cos( lean ), s = Math.sin( lean ); return [ x * c - ( y - 9.4 ) * s, 9.4 + x * s + ( y - 9.4 ) * c ]; };
		const keel = x => 1.6 + 0.075 * x * x, deck = x => 3 + 0.06 * x * x, wide = x => 1.5 * Math.sqrt( Math.max( 0.02, 1 - ( x / 5.4 ) ** 2 ) );
		for ( let i = - 5; i < 5; i ++ ) for ( const side of [ - 1, 1 ] ) {

			const a = i, b = i + 1, p = ( x, y, z ) => [ ...on( x, y ), z ];
			still.quad( p( a, keel( a ), side * wide( a ) * 0.35 ), p( b, keel( b ), side * wide( b ) * 0.35 ), p( b, deck( b ), side * wide( b ) ), p( a, deck( a ), side * wide( a ) ), [ 0, - 0.3, side ], i % 2 ? paint( seed ) : GOLD );
			still.quad( p( a, deck( a ) - 0.4, 0 ), p( b, deck( b ) - 0.4, 0 ), p( b, deck( b ) - 0.4, side * wide( b ) ), p( a, deck( a ) - 0.4, side * wide( a ) ), [ 0, 1, 0 ], DARK );

		}

		for ( const x of [ - 3, 3 ] ) still.beam( [ ...on( x, deck( x ) ), 0 ], [ 0, 9.4, 0 ], 0.24, 0.24, STEEL );
		return null;

	},

	cups( still, moving, seed ) {

		round( still, 6.6, 0, 6.6, 0.35, 18, paint( seed ) );
		round( moving, 6.4, 0.38, 0, 0.38, 18, [ CREAM, paint( seed, 3 ) ] );
		round( moving, 0.7, 0.4, 0.5, 1.6, 8, GOLD );
		for ( let k = 0; k < 7; k ++ ) {

			const [ x, , z ] = ring( 4.4, k, 7 );
			round( moving, 0.75, 0.4, 1.35, 1.35, 10, paint( k, seed ), { x, z } );
			round( moving, 1.3, 1, 0, 1, 10, DARK, { x, z } );

		}

		return [ 0.5 ];

	},

	bumpers( still, moving, seed ) {

		still.box( - 5.5, 5.5, 0, 0.3, - 8, 8, 0x4c4a50 );
		for ( const x of [ - 5.2, 5.2 ] ) for ( const z of [ - 7.7, - 2.6, 2.6, 7.7 ] ) still.box( x - 0.16, x + 0.16, 0.3, 4.2, z - 0.16, z + 0.16, CREAM );
		still.box( - 5.9, 5.9, 4.2, 4.5, - 8.4, 8.4, 0x8b8c90 );
		// The sign round its roof, in panels.
		for ( let k = 0; k < 8; k ++ ) for ( const x of [ - 5.95, 5.95 ] ) still.box( Math.min( x, x * 1.02 ), Math.max( x, x * 1.02 ), 4, 5.5, - 8.4 + k * 2.1, - 6.3 + k * 2.1, k % 2 ? CREAM : paint( seed ) );
		for ( let k = 0; k < 6; k ++ ) for ( const z of [ - 8.45, 8.45 ] ) still.box( - 6 + k * 2, - 4 + k * 2, 4, 5.5, Math.min( z, z * 1.015 ), Math.max( z, z * 1.015 ), k % 2 ? CREAM : paint( seed ) );
		for ( let k = 0; k < 9; k ++ ) {

			const x = - 3.6 + ( k * 3.7 ) % 7.4, z = - 6.6 + ( k * 5.3 ) % 13.2, a = k * 1.3, c = Math.cos( a ), s = Math.sin( a ), q = still.within( ( [ u, y, w ] ) => [ x + u * c - w * s, 0.3 + y, z + u * s + w * c ] );
			q.box( - 0.85, 0.85, 0.1, 0.35, - 0.6, 0.6, DARK );
			q.box( - 0.7, 0.75, 0.35, 0.72, - 0.5, 0.5, paint( k, seed ) );
			q.beam( [ - 0.6, 0.7, 0 ], [ - 0.7, 3.9, 0 ], 0.05, 0.05, STEEL );

		}

		return null;

	},

	drop( still, moving, seed ) {

		const tall = 26 + seed % 12, w = 0.9, corners = [ [ w, w ], [ - w, w ], [ - w, - w ], [ w, - w ] ];
		still.box( - 3.4, 3.4, 0, 0.6, - 3.4, 3.4, STEEL );
		for ( let k = 0; k < 4; k ++ ) {

			const [ x, z ] = corners[ k ], [ u, v ] = corners[ ( k + 1 ) % 4 ];
			still.beam( [ x, 0.6, z ], [ x, tall, z ], 0.24, 0.24, paint( seed, 2 ) );
			for ( let y = 0.6, i = 0; y < tall - 1; y += 2.6, i ++ ) { still.beam( i % 2 ? [ x, y, z ] : [ u, y, v ], i % 2 ? [ u, y + 2.6, v ] : [ x, y + 2.6, z ], 0.11, 0.11, WHITE ); still.beam( [ x, y, z ], [ u, y, v ], 0.1, 0.1, WHITE ); }

		}

		round( still, 2.2, tall, 2.6, tall + 1.4, 10, [ paint( seed ), GOLD ] );
		round( still, 2.6, tall + 1.4, 0, tall + 2.6, 10, paint( seed ) );
		const seat = 5 + seed % 13;
		round( still, 1.7, seat, 1.7, seat + 1.9, 12, [ paint( seed ), CREAM ] );
		round( still, 2.5, seat, 1.7, seat + 0.5, 12, DARK );
		return null;

	},

};

// A stall: a hut open at the front, a striped awning over its counter, a name board on top.
function stall( p, seed ) {

	const body = seed % 3 ? CREAM : paint( seed, 4 ), stripe = paint( seed ), d = 1.2, w = 1.7;
	p.quad( [ - d, 0, - w ], [ - d, 0, w ], [ - d, 2.6, w ], [ - d, 2.6, - w ], [ - 1, 0, 0 ], body );
	for ( const z of [ - w, w ] ) p.quad( [ - d, 0, z ], [ d, 0, z ], [ d, 2.6, z ], [ - d, 2.6, z ], [ 0, 0, z ], body );
	p.box( d - 0.35, d, 0, 1, - w, w, paint( seed, 2 ) );
	p.quad( [ d - 0.5, 1, - w ], [ d - 0.5, 1, w ], [ d - 0.5, 2.6, w ], [ d - 0.5, 2.6, - w ], [ 1, 0, 0 ], DARK );
	p.box( - d - 0.1, d + 0.1, 2.6, 2.75, - w - 0.1, w + 0.1, 0x8b8c90 );
	for ( let k = 0; k < 6; k ++ ) {

		const a = - w - 0.1 + k * ( 2 * w + 0.2 ) / 6, b = a + ( 2 * w + 0.2 ) / 6, hex = k % 2 ? WHITE : stripe;
		p.quad( [ d, 2.7, a ], [ d, 2.7, b ], [ d + 1.1, 2.15, b ], [ d + 1.1, 2.15, a ], [ 0.5, 1, 0 ], hex );
		p.quad( [ d + 1.1, 2.15, a ], [ d + 1.1, 2.15, b ], [ d + 1.1, 1.9, b ], [ d + 1.1, 1.9, a ], [ 1, 0, 0 ], hex );

	}

	if ( seed % 2 ) p.box( d - 0.1, d, 2.75, 3.5, - w * 0.8, w * 0.8, stripe );

}
