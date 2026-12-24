// The city's streets as its traffic drives them (drivers.js) and its people walk along them
// (walkers.js): stretches of street between junctions, their lanes where build.js paints them, the
// ways round each junction, and who has to stop there: lights where OpenStreetMap has traffic
// signals, stop signs where a street meets a bigger one (or every way, where they're alike).
// Positions are metres east and north; a street is driven on the right,
// or on the left where they do that (driving-side.js).

import { drivesOn } from './driving-side.js';
import { layout } from './highways.js';
import { parkingSides, PARKED_IN } from './kerbside.js';
import { middleOf, sectionOf } from './street-section.js';

// Junction points this near each other along a street are one junction (a divided street's two, or
// two with no room for a car to stop between).
const ONE = 22;
// The number a bus lane goes by, whatever others there are: laneOf().
const BUSES = 7;
// The lights' cycle (s): each way's green and amber, then red all round.
export const GREEN = 12;
export const AMBER = 3;
export const ALL_RED = 1.8;
export const CYCLE = ( GREEN + AMBER + ALL_RED ) * 2;

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const between = ( a, b ) => {

	let d = ( b - a ) % ( Math.PI * 2 );
	if ( d > Math.PI ) d -= Math.PI * 2;
	if ( d < - Math.PI ) d += Math.PI * 2;
	return d;

};

// A line to drive or walk: { p: [ e, n, ... ], y: its height at each point or null (the ground's),
// run: how far along each point is, length }.
export function track( p, y = null ) {

	const run = new Float32Array( p.length / 2 );
	for ( let i = 1; i < run.length; i ++ ) run[ i ] = run[ i - 1 ] + Math.hypot( p[ i * 2 ] - p[ i * 2 - 2 ], p[ i * 2 + 1 ] - p[ i * 2 - 1 ] );
	return { p, y, run, length: run[ run.length - 1 ] };

}

// The point `d` m along a track, into `out` ({ e, n, y (null: on the ground), ue, un }).
export function along( { p, y, run }, d, out ) {

	let lo = 0, hi = run.length - 2;
	while ( lo < hi ) {

		const mid = ( lo + hi + 1 ) >> 1;
		if ( run[ mid ] <= d ) lo = mid; else hi = mid - 1;

	}

	const span = run[ lo + 1 ] - run[ lo ] || 1e-6, t = ( d - run[ lo ] ) / span;
	const ax = p[ lo * 2 ], ay = p[ lo * 2 + 1 ], bx = p[ lo * 2 + 2 ], by = p[ lo * 2 + 3 ];
	out.e = ax + ( bx - ax ) * t;
	out.n = ay + ( by - ay ) * t;
	out.y = y ? y[ lo ] + ( y[ lo + 1 ] - y[ lo ] ) * Math.min( 1, Math.max( 0, t ) ) : null;
	out.ue = ( bx - ax ) / span;
	out.un = ( by - ay ) / span;
	return out;

}

// A line moved `off` m to the right of the way it runs, and cut `from` m in at its start and `to` m
// at its end.
export function beside( { p, y, run, length }, off, from = 0, to = 0 ) {

	const out = [], heights = y ? [] : null, count = run.length;
	const at = { e: 0, n: 0, y: 0, ue: 0, un: 0 };
	const side = i => {

		// (At a bend, along the middle of the two sides' directions, a little longer.)
		let ue = 0, un = 0, le = 0, ln = 0;
		for ( const k of [ i - 1, i ] ) {

			if ( k < 0 || k > count - 2 ) continue;
			const span = run[ k + 1 ] - run[ k ];
			if ( span < 1e-4 ) continue;
			le = ( p[ k * 2 + 2 ] - p[ k * 2 ] ) / span;
			ln = ( p[ k * 2 + 3 ] - p[ k * 2 + 1 ] ) / span;
			ue += le;
			un += ln;

		}

		const size = Math.hypot( ue, un ) || 1;
		ue /= size;
		un /= size;
		const stretch = Math.min( 1.4, 1 / Math.max( 0.5, ue * le + un * ln ) );
		return [ un * stretch, - ue * stretch ];

	};

	const push = ( e, n, h, [ re, rn ] ) => {

		out.push( e + re * off, n + rn * off );
		heights?.push( h );

	};

	const end = Math.max( from + 0.1, length - to );
	along( { p, y, run }, from, at );
	push( at.e, at.n, at.y, [ at.un, - at.ue ] );
	for ( let i = 1; i < count - 1; i ++ ) if ( run[ i ] > from + 0.6 && run[ i ] < end - 0.6 ) push( p[ i * 2 ], p[ i * 2 + 1 ], y?.[ i ], side( i ) );
	along( { p, y, run }, end, at );
	push( at.e, at.n, at.y, [ at.un, - at.ue ] );
	return track( Float32Array.from( out ), heights );

}

const reversed = ( { p, y } ) => {

	const back = new Float32Array( p.length );
	for ( let i = 0; i < p.length; i += 2 ) {

		back[ i ] = p[ p.length - 2 - i ];
		back[ i + 1 ] = p[ p.length - 1 - i ];

	}

	return track( back, y ? [ ...y ].reverse() : null );

};

/**
 * @param city the city's file: roads [ line (dm), width, kind, deck heights ], lanes, props
 * @param crossings the painted crossings ([ e, n, heading, width ... ] in dm and tenths of a degree)
 */
export function buildNet( city, crossings = [] ) {

	const mapped = city.lanes ?? {}, hand = drivesOn( city.origin );

	// --- which streets -------------------------------------------------------------------
	const used = [], arms = new Map();
	city.roads.forEach( ( [ line, width, kind, heights, , ramp, tunnel, highway = 0 ], id ) => {

		if ( kind === 'path' || line.length < 4 ) return;
		const [ , ahead = 0, back = 0, flags = 0 ] = mapped[ `${ line[ 0 ] },${ line[ 1 ] },${ line[ 2 ] },${ line[ 3 ] }` ] ?? [];
		const oneway = !! ( flags & 16 );
		if ( width < 6 && ! ( oneway && width >= 3.4 && ( kind === 'major' || city.graded ) ) ) return;
		used.push( { line, width, kind, heights: heights || null, id, oneway, ahead, back, ramp, tunnel, highway, section: sectionOf( mapped[ `${ line[ 0 ] },${ line[ 1 ] },${ line[ 2 ] },${ line[ 3 ] }` ] ) } );
		for ( let k = 0; k < line.length; k += 2 ) {

			const key = `${ line[ k ] },${ line[ k + 1 ] }`;
			arms.set( key, ( arms.get( key ) ?? 0 ) + ( k === 0 || k === line.length - 2 ? 1 : 2 ) );

		}

	} );

	// --- the stretches between them ------------------------------------------------------
	const nodes = new Map(), edges = [];
	const nodeAt = key => {

		let node = nodes.get( key );
		if ( ! node ) {

			const [ x, y ] = key.split( ',' );
			nodes.set( key, node = { key, e: x / 10, n: y / 10, arms: [], junction: null, width: 0 } );

		}

		return node;

	};

	// How far to the side they drive on each lane's own middle runs from the street's, from the innermost out,
	// going each way.
	const lanesOf = ( { id, width, kind, oneway, ahead, back, section, highway } ) => {

		if ( highway ) { const { lanes, back } = layout( width, oneway ); return [ lanes, back ]; }

		// (As the city's own records have them: street-section.js.)
		if ( section ) {

			const ways = [ 1, - 1 ].map( way => section.filter( strip => strip.kind === 'lane' && strip.way === way ).map( strip => way * middleOf( strip ) ).sort( ( a, b ) => a - b ) );
			if ( ways[ 0 ].length && ( oneway || ways[ 1 ].length ) ) return hand > 0 ? ways : ways.map( lanes => lanes.map( x => - x ).reverse() );

		}

		const total = ahead + back;
		if ( oneway ) {

			const count = total || ( width >= 9 ? 2 : 1 ), each = Math.min( 3.6, ( width - 0.8 ) / count );
			return [ Array.from( { length: count }, ( _, k ) => each * ( k + 0.5 - count / 2 ) ), [] ];

		}

		if ( ahead && back ) {

			const each = Math.min( 3.6, ( width - 0.8 ) / total ), parting = each * ( ahead - back ) / 2;
			return [ ahead, back ].map( ( count, way ) => Array.from( { length: count }, ( _, k ) => ( way ? parting : - parting ) + each * ( k + 0.5 ) ) );

		}

		if ( width >= 13 ) {

			const count = width >= 21 ? 3 : 2, each = ( width / 2 - ( kind !== 'major' ? 2.3 : 0.4 ) ) / count;
			const lanes = Array.from( { length: count }, ( _, k ) => each * ( k + 0.5 ) );
			return [ lanes, lanes ];

		}

		// One each way, in the room the cars parked at its kerbs leave.
		const parks = parkingSides( id, width, kind ), taken = PARKED_IN * 2 + 0.1;
		const left = - width / 2 + ( parks.includes( - hand ) ? taken : 0.3 ), right = width / 2 - ( parks.includes( hand ) ? taken : 0.3 );
		const middle = ( left + right ) / 2, out = Math.min( 1.9, Math.max( 1.2, ( right - left ) / 4 ) );
		return [ [ middle + out ], [ out - middle ] ];

	};

	// The same of the lane each way that's the buses' own, or null.
	const busesOf = ( { section } ) => section && [ 1, - 1 ].map( way => { const strip = section.find( strip => strip.kind === 'bus' && strip.way === way ); return strip ? way * middleOf( strip ) * hand : null; } );

	for ( const road of used ) {

		const { line, width, kind, heights } = road;
		const lanes = lanesOf( road );
		let start = 0;
		for ( let k = 2; k < line.length; k += 2 ) {

			const key = `${ line[ k ] },${ line[ k + 1 ] }`;
			if ( k < line.length - 2 && arms.get( key ) < 3 ) continue;
			const p = Float32Array.from( line.slice( start, k + 2 ), v => v / 10 );
			const middle = track( p, heights ? heights.slice( start / 2, k / 2 + 1 ).map( v => v / 10 ) : null );
			const a = nodeAt( `${ line[ start ] },${ line[ start + 1 ] }` ), b = nodeAt( key );
			start = k;
			if ( middle.length < 0.5 || a === b ) continue;
			const edge = { id: edges.length, road: road.id, middle, back: null, length: middle.length, width, kind, highway: road.highway, oneway: road.oneway, bridge: !! heights, tunnel: !! road.tunnel, a, b, lanes, section: road.section, buses: busesOf( road ), trim: [ 0, 0 ], ways: [ null, null ], stops: [ [], [] ] };
			edges.push( edge );
			// (An arm: the stretch, and which way along it leads away from the node.)
			a.arms.push( { edge, way: 0 } );
			b.arms.push( { edge, way: 1 } );
			a.width = Math.max( a.width, width );
			b.width = Math.max( b.width, width );

		}

	}

	const list = [ ...nodes.values() ];
	const headingFrom = ( edge, way, far = 9 ) => {

		// The way a stretch runs from one of its ends, by the point a few metres along it.
		const p = along( edge.middle, way ? edge.length - Math.min( far, edge.length ) : Math.min( far, edge.length ), {} );
		const from = way ? edge.b : edge.a;
		return Math.atan2( p.e - from.e, p.n - from.n );

	};

	// --- the junctions -------------------------------------------------------------------
	const junctions = [];
	for ( const node of list ) {

		if ( node.arms.length < 3 || node.junction ) continue;
		const junction = { id: junctions.length, nodes: [], e: 0, n: 0, width: 0, control: 'free', axis: 0, offset: 0, approaches: [], inside: new Set(), coming: new Set() };
		const reach = [ node ];
		node.junction = junction;
		while ( reach.length ) {

			const at = reach.pop();
			junction.nodes.push( at );
			for ( const { edge, way } of at.arms ) {

				const other = way ? edge.a : edge.b;
				if ( ! other.junction && other.arms.length >= 3 && edge.length < Math.max( ONE, ( at.width + other.width ) / 2 + 12 ) && Math.hypot( other.e - node.e, other.n - node.n ) < 48 ) {

					other.junction = junction;
					reach.push( other );

				}

			}

		}

		for ( const at of junction.nodes ) {

			junction.e += at.e / junction.nodes.length;
			junction.n += at.n / junction.nodes.length;
			junction.width = Math.max( junction.width, at.width );

		}

		junction.offset = junction.id * 7.3 % CYCLE;
		junctions.push( junction );

	}

	const signals = city.props?.signal ?? [], lit = new Map();
	for ( let i = 0; i + 1 < signals.length; i += 2 ) {

		const key = `${ Math.floor( signals[ i ] / 400 ) },${ Math.floor( signals[ i + 1 ] / 400 ) }`;
		if ( ! lit.has( key ) ) lit.set( key, [] );
		lit.get( key ).push( signals[ i ] / 10, signals[ i + 1 ] / 10 );

	}

	const signalled = ( e, n, reach ) => {

		const cx = Math.floor( e / 40 ), cy = Math.floor( n / 40 );
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) {

			const near = lit.get( `${ cx + dx },${ cy + dy }` );
			if ( near ) for ( let i = 0; i < near.length; i += 2 ) if ( Math.hypot( near[ i ] - e, near[ i + 1 ] - n ) < reach ) return true;

		}

		return false;

	};

	for ( const junction of junctions ) {

		// Every way in: { edge, way (it's driven along), heading, node, group (its light's), rule }.
		for ( const node of junction.nodes ) for ( const { edge, way } of node.arms ) {

			const inward = way ? 0 : 1;
			if ( ( way ? edge.a : edge.b ).junction === junction || ! edge.lanes[ inward ].length ) continue;
			const approach = { junction, node, edge, way: inward, heading: headingFrom( edge, way ) + Math.PI, group: 0, rule: 'go' };
			junction.approaches.push( approach );
			edge.ways[ inward ] = approach;

		}

		const { approaches } = junction;
		if ( ! approaches.length ) continue;
		const widest = approaches.reduce( ( a, b ) => ( b.edge.width > a.edge.width ? b : a ) );
		junction.axis = widest.heading;
		for ( const approach of approaches ) approach.group = Math.abs( Math.cos( approach.heading - junction.axis ) ) > 0.707 ? 0 : 1;
		// (Where the map has hardly any signals, the crossings of two big streets have them.)
		const big = new Set( approaches.filter( a => a.edge.width >= 11 ).map( a => a.group ) ).size > 1 && approaches.length >= 4;
		if ( signals.length >= 16 ? junction.nodes.some( node => signalled( node.e, node.n, node.width / 2 + 13 ) ) : big ) {

			junction.control = 'signal';
			for ( const approach of approaches ) approach.rule = 'signal';
			continue;

		}

		// Slip roads run into a highway, and out of it, without stopping.
		if ( approaches.every( a => a.edge.highway ) ) { for ( const approach of approaches ) approach.rule = 'go'; continue; }

		// The lesser street stops; where they're all alike, every way does at about half.
		const least = Math.min( ...approaches.map( a => a.edge.width ) );
		const [ node ] = junction.nodes, all = widest.edge.width - least < 0.5;
		// (At a T of like streets the one that ends there stops.)
		const stem = all && approaches.length === 3 && junction.nodes.length === 1 ? approaches.find( a => ! approaches.some( b => b !== a && Math.abs( between( a.heading, b.heading + Math.PI ) ) < 0.5 ) ) : null;
		for ( const approach of approaches ) approach.rule = stem ? ( approach === stem ? 'stop' : 'go' ) : all ? ( hash( node.e * 10, node.n * 10 ) <= 0.6 ? 'stop' : 'free' ) : approach.edge.width > widest.edge.width - 0.5 ? 'go' : 'stop';
		junction.control = approaches.some( a => a.rule === 'stop' ) ? 'stop' : 'free';

	}

	// --- where each stretch's lanes start and end ----------------------------------------
	// Short of a junction by half the widest street there and a bit (build.js's stop lines), and of
	// the crossing before it, where one's mapped.
	for ( const edge of edges ) for ( const end of [ 0, 1 ] ) {

		const node = end ? edge.b : edge.a;
		edge.trim[ end ] = node.junction ? node.width / 2 + 1.4 : node.arms.length === 2 ? Math.min( 3, edge.length * 0.3 ) : 0;

	}

	const cells = new Map(), CELL = 60;
	for ( const edge of edges ) {

		let last = null;
		for ( let d = 0; d < edge.length; d += 15 ) {

			const p = along( edge.middle, d, {} ), key = `${ Math.floor( p.e / CELL ) },${ Math.floor( p.n / CELL ) }`;
			if ( key === last ) continue;
			last = key;
			if ( ! cells.has( key ) ) cells.set( key, [] );
			cells.get( key ).push( edge );

		}

	}

	const near = ( e, n, reach ) => {

		const found = new Set();
		for ( let x = Math.floor( ( e - reach ) / CELL ); x <= Math.floor( ( e + reach ) / CELL ); x ++ ) for ( let y = Math.floor( ( n - reach ) / CELL ); y <= Math.floor( ( n + reach ) / CELL ); y ++ ) for ( const edge of cells.get( `${ x },${ y }` ) ?? [] ) found.add( edge );
		return found;

	};

	// The spot on the nearest stretch to a point: { edge, d (m along it), off (m right of it) }.
	const nearest = ( e, n, reach, fits = () => true ) => {

		let best = null, least = reach;
		for ( const edge of near( e, n, reach + 15 ) ) {

			if ( ! fits( edge ) ) continue;
			const { p, run } = edge.middle;
			for ( let i = 0; i < run.length - 1; i ++ ) {

				const ax = p[ i * 2 ], ay = p[ i * 2 + 1 ], span = run[ i + 1 ] - run[ i ] || 1e-6, ue = ( p[ i * 2 + 2 ] - ax ) / span, un = ( p[ i * 2 + 3 ] - ay ) / span;
				const t = Math.max( 0, Math.min( span, ( e - ax ) * ue + ( n - ay ) * un ) );
				const far = Math.hypot( e - ax - ue * t, n - ay - un * t );
				if ( far < least ) least = far, best = { edge, d: run[ i ] + t, off: ( e - ax ) * un - ( n - ay ) * ue };

			}

		}

		return best;

	};

	for ( const [ x, y, turn ] of crossings ) {

		const spot = nearest( x / 10, y / 10, 6, edge => ! edge.bridge );
		if ( ! spot ) continue;
		const { edge, d } = spot, way = headingFrom( edge, 0 );
		if ( Math.abs( Math.cos( turn / 10 * Math.PI / 180 - way ) ) < 0.7 ) continue;
		for ( const end of [ 0, 1 ] ) {

			const far = end ? edge.length - d : d;
			if ( ( end ? edge.b : edge.a ).junction && far < edge.trim[ end ] + 9 && far > 2 ) edge.trim[ end ] = Math.max( edge.trim[ end ], far + 2.3 );

		}

	}

	for ( const edge of edges ) {

		const [ a, b ] = edge.trim, most = edge.length * 0.8;
		if ( a + b > most ) edge.trim = [ a * most / ( a + b ), b * most / ( a + b ) ];
		edge.back = reversed( edge.middle );
		// (A stretch that goes nowhere: only to be driven into for want of any other.)
		edge.dead = [ edge.b, edge.a ].map( node => node.arms.length < 2 );
		edge.limit = edge.highway ? ( edge.highway === 1 ? 23 : 15 ) : edge.kind === 'major' ? ( edge.width >= 14 ? 14 : 12.5 ) : edge.width >= 9 ? 11 : 8.8;

	}

	// --- bus stops -----------------------------------------------------------------------
	const stops = city.props?.stop ?? [];
	for ( let i = 0; i + 1 < stops.length; i += 2 ) {

		const spot = nearest( stops[ i ] / 10, stops[ i + 1 ] / 10, 18, edge => ! edge.bridge && edge.width >= 7 );
		if ( ! spot ) continue;
		const way = spot.off * hand >= 0 || spot.edge.oneway ? 0 : 1;
		const d = way ? spot.edge.length - spot.d : spot.d;
		if ( d > spot.edge.trim[ way ] + 14 && d < spot.edge.length - spot.edge.trim[ 1 - way ] - 4 ) spot.edge.stops[ way ].push( d );

	}

	// --- lanes and the ways round a junction, as tracks (each made once) -----------------
	const lanes = new Map(), turns = new Map(), rubs = new Map();
	// One lane of a stretch: { track, edge, way, lane, cars, slow: [ [ d, m/s ] of its bends ] }.
	const laneOf = ( edge, way, lane ) => {

		const key = edge.id * 16 + way * 8 + lane;
		let piece = lanes.get( key );
		if ( piece ) return piece;
		const line = beside( way ? edge.back : edge.middle, ( lane === BUSES ? edge.buses[ way ] : edge.lanes[ way ][ lane ] ) * hand, edge.trim[ way ], edge.trim[ 1 - way ] );
		piece = { key: `l${ key }`, track: line, length: line.length, edge, way, lane, turn: null, cars: [], limit: edge.limit, slow: bends( line ), lift: edge.kind === 'major' ? 0.24 : 0.18 };
		lanes.set( key, piece );
		return piece;

	};

	// The buses' own lane beside one of the others, or null.
	const busLane = ( { edge, way } ) => ( edge?.buses?.[ way ] ?? null ) === null ? null : laneOf( edge, way, BUSES );

	const bends = line => {

		const slow = [];
		for ( let i = 1; i < line.run.length - 1; i ++ ) {

			const { p, run } = line;
			const turn = Math.abs( between( Math.atan2( p[ i * 2 ] - p[ i * 2 - 2 ], p[ i * 2 + 1 ] - p[ i * 2 - 1 ] ), Math.atan2( p[ i * 2 + 2 ] - p[ i * 2 ], p[ i * 2 + 3 ] - p[ i * 2 + 1 ] ) ) );
			if ( turn < 0.12 ) continue;
			const radius = Math.max( 3, Math.min( 14, run[ i + 1 ] - run[ i - 1 ] ) / 2 / turn );
			const speed = Math.sqrt( 2.6 * radius );
			if ( speed < 14 ) slow.push( [ run[ i ], speed ] );

		}

		return slow;

	};

	// The curve from the end of one lane to the start of another: { track, angle (right is more), slow }.
	const turnOf = ( from, to ) => {

		const key = `${ from.key }>${ to.key }`;
		let piece = turns.get( key );
		if ( piece ) return piece;
		const a = along( from.track, from.length, {} ), b = along( to.track, 0, {} );
		const angle = between( Math.atan2( a.ue, a.un ), Math.atan2( b.ue, b.un ) );
		const gap = Math.hypot( b.e - a.e, b.n - a.n );
		// (Handles as a circle's: a third of the way round it.)
		const reach = Math.abs( angle ) > 2.6 ? Math.max( 4, gap * 0.9 ) : gap * ( 0.34 + 0.06 * Math.abs( angle ) );
		const steps = Math.abs( angle ) < 0.06 ? 2 : 10, p = new Float32Array( steps * 2 + 2 );
		const raised = a.y !== null || b.y !== null;
		for ( let k = 0; k <= steps; k ++ ) {

			const t = k / steps, s = 1 - t, c0 = s * s * s, c1 = 3 * s * s * t, c2 = 3 * s * t * t, c3 = t * t * t;
			p[ k * 2 ] = c0 * a.e + c1 * ( a.e + a.ue * reach ) + c2 * ( b.e - b.ue * reach ) + c3 * b.e;
			p[ k * 2 + 1 ] = c0 * a.n + c1 * ( a.n + a.un * reach ) + c2 * ( b.n - b.un * reach ) + c3 * b.n;

		}

		const line = track( p );
		if ( raised ) line.ends = [ a.y, b.y ];
		const bend = Math.abs( angle ), radius = bend > 0.15 ? line.length / bend : Infinity;
		const node = from.way ? from.edge.a : from.edge.b;
		piece = { key, track: line, length: line.length, edge: null, turn: angle, from, to, node, cars: [], limit: Math.min( from.limit, to.limit, Math.max( 2.4, Math.sqrt( 2.4 * radius ) ) ), slow: [], lift: Math.max( from.lift, to.lift ) };
		turns.set( key, piece );
		return piece;

	};

	// Where a lane can lead: [ lane piece, turn (rad), weight ] each. The innermost lane turns across the
	// other way's traffic or goes on, the outermost turns the near way or goes on.
	const onward = piece => {

		if ( piece.onward ) return piece.onward;
		const { edge, way } = piece, node = way ? edge.a : edge.b, count = edge.lanes[ way ].length, lane = Math.min( piece.lane, count - 1 );
		const heading = headingFrom( edge, way ? 0 : 1 ) + Math.PI, ways = [];
		for ( const arm of node.arms ) {

			if ( arm.edge === edge ) continue;
			const into = arm.edge.lanes[ arm.way ].length;
			if ( ! into ) continue;
			const angle = between( heading, headingFrom( arm.edge, arm.way ) );
			if ( Math.abs( angle ) > 2.6 ) continue;
			const straight = node.arms.length === 2 || Math.abs( angle ) < 0.6;
			const fits = straight || count === 1 || ( angle * hand > 0 ? lane === count - 1 : lane === 0 );
			const to = straight ? Math.min( into - 1, Math.round( lane * ( into > 1 && count > 1 ? ( into - 1 ) / ( count - 1 ) : into > 1 ? into - 1 : 0 ) ) ) : angle * hand > 0 ? into - 1 : 0;
			ways.push( { to: laneOf( arm.edge, arm.way, to ), angle, weight: ( straight ? 3 : 1 ) * arm.edge.width / 8 * ( fits ? 1 : 0.0001 ) * ( arm.edge.dead[ arm.way ] ? 0.0005 : 1 ) } );

		}

		// (A dead end: round and back.)
		if ( ! ways.length && edge.lanes[ 1 - way ].length ) ways.push( { to: laneOf( edge, 1 - way, 0 ), angle: Math.PI, weight: 1 } );
		return piece.onward = ways;

	};

	// Whether two ways through a junction (lists of pieces) come within a car's width of each other.
	// Ones from the same lane don't count: those follow each other.
	const clash = ( a, b ) => {

		if ( a[ 0 ].from === b[ 0 ].from ) return false;
		const ka = a.key ??= a.map( piece => piece.key ).join( '|' ), kb = b.key ??= b.map( piece => piece.key ).join( '|' );
		const key = ka < kb ? `${ ka }#${ kb }` : `${ kb }#${ ka }`;
		let rub = rubs.get( key );
		if ( rub !== undefined ) return rub;
		const spots = way => {

			const out = [], at = {};
			for ( const piece of way ) for ( let d = 0; d <= piece.length; d += 1.2 ) { along( piece.track, d, at ); out.push( at.e, at.n ); }
			along( way[ way.length - 1 ].track, way[ way.length - 1 ].length, at );
			out.push( at.e, at.n );
			return out;

		};

		const p = a.spots ??= spots( a ), q = b.spots ??= spots( b );
		rub = false;
		for ( let i = 0; i < p.length && ! rub; i += 2 ) for ( let j = 0; j < q.length; j += 2 ) if ( ( p[ i ] - q[ j ] ) ** 2 + ( p[ i + 1 ] - q[ j + 1 ] ) ** 2 < 4.4 ) { rub = true; break; }
		rubs.set( key, rub );
		return rub;

	};

	// Where the signals stand: beyond the junction on the side they drive on, facing each way in.
	// { e, n, ue, un (the way its traffic goes), out (the street's half width), approach }.
	const posts = [];
	for ( const junction of junctions ) if ( junction.control === 'signal' ) for ( const approach of junction.approaches ) {

		const { edge, heading, node } = approach, ue = Math.sin( heading ), un = Math.cos( heading );
		posts.push( { e: node.e, n: node.n, ue, un, half: edge.width / 2, cross: junction.width / 2 + ( junction.nodes.length > 1 ? Math.max( 0, ...junction.nodes.map( o => ( o.e - node.e ) * ue + ( o.n - node.n ) * un ) ) : 0 ), back: edge.trim[ approach.way ? 0 : 1 ], approach } );

	}

	return { hand, nodes: list, edges, junctions, posts, near, nearest, laneOf, busLane, turnOf, onward, clash, headingFrom, lone: signals, crossings };

}

// What a light shows a way in, `clock` s into the city's time: 'green', 'amber' or 'red'.
export function lightOf( junction, group, clock ) {

	const half = CYCLE / 2, t = ( clock + junction.offset + ( group ? half : 0 ) ) % CYCLE;
	return t < GREEN ? 'green' : t < GREEN + AMBER ? 'amber' : 'red';

}

// The seconds of green a way in has left, 0 when it has none.
export function greenLeft( junction, group, clock ) {

	const t = ( clock + junction.offset + ( group ? CYCLE / 2 : 0 ) ) % CYCLE;
	return t < GREEN ? GREEN - t : 0;

}
