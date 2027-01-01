// The courier's ride, with no drawing: the bike along the course's route, what's in its way and the lights. The
// rider only moves left and right (and brakes): the route does the corners. So a place on it is two numbers, s
// metres along and d metres right of the street's middle, and x east, y north are worked out from those.
// Everything runs on the ride's own clock and the day's own seed, so every rider meets the same street.
import { BOOST_SPEED, SAMPLE, STEP, TOP_SPEED } from './rules.js';

// The route's lights, as the rider's street sees them (s).
export const GREEN = 4.5, AMBER = 1, RED = 3.5, CYCLE = GREEN + AMBER + RED;
const BOOST = 1.6, CLOSE = 0.75, STUN = 1.3, SAFE = 2.4, SIDEWAYS = 6, BRAKED = 3;
// Where riding starts, and the two sides' lanes (m right of the middle).
export const KEEP_RIGHT = 1.3, OVERTAKEN = 1.8, ONCOMING = - 2.1;
const RIDER = { long: 0.75, wide: 0.3 };
const PAINTS = [ '#c43d35', '#2f62b8', '#e8e8e4', '#31353c', '#8f9aa6', '#3c8d5a', '#d98a2b', '#7a3f8f' ];
const KINDS = [ 'sedan', 'hatchback', 'suv', 'wagon', 'compact', 'suv', 'minivan', 'taxi' ];

export function lightAt( i, t ) {

	const at = ( t + i * 3.7 + 1.5 ) % CYCLE;
	return at < GREEN ? 'green' : at < GREEN + AMBER ? 'amber' : 'red';

}

/** The route, [ x, y, half ] every couple of metres, to ask where s metres along it is. */
export function createRoute( flat ) {

	const points = [];
	for ( let i = 0; i < flat.length; i += 3 ) points.push( [ flat[ i ], flat[ i + 1 ], flat[ i + 2 ] ] );
	const run = [ 0 ];
	for ( let i = 1; i < points.length; i ++ ) run.push( run[ i - 1 ] + Math.hypot( points[ i ][ 0 ] - points[ i - 1 ][ 0 ], points[ i ][ 1 ] - points[ i - 1 ][ 1 ] ) );
	const long = run[ run.length - 1 ];
	const at = s => {

		let low = 1, high = run.length - 1;
		while ( low < high ) { const mid = low + high >> 1; if ( run[ mid ] < s ) low = mid + 1; else high = mid; }
		const a = points[ low - 1 ], b = points[ low ], span = run[ low ] - run[ low - 1 ] || 1e-6, f = ( s - run[ low - 1 ] ) / span;
		return { x: a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * f, y: a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * f, half: a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * Math.max( 0, Math.min( 1, f ) ), heading: Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) };

	};
	return {
		long, points, run, at,
		// The heading, eased over a few metres each side, so corners turn and don't snap.
		facing( s ) {

			const a = at( s - 3 ), b = at( s + 3 );
			return Math.atan2( b.x - a.x, b.y - a.y );

		},
		place( s, d ) {

			const p = at( s ), h = this.facing( s );
			return { x: p.x + Math.cos( h ) * d, y: p.y - Math.sin( h ) * d, heading: h };

		},
	};

}

function random( text ) {

	let a = 2166136261;
	for ( const c of text ) a = Math.imul( a ^ c.charCodeAt( 0 ), 16777619 );
	return () => {

		a = a + 0x6D2B79F5 | 0;
		let t = Math.imul( a ^ a >>> 15, 1 | a );
		t = t + Math.imul( t ^ t >>> 7, 61 | t ) ^ t;
		return ( ( t ^ t >>> 14 ) >>> 0 ) / 4294967296;

	};

}

// Everything that's in the street on a day: parked cars (some open a door), cones, cars going your way and cars coming.
function laid( route, stops, rand ) {

	const things = [], clear = ( s, room ) => stops.every( stop => s < stop.s - room || s > stop.s + stop.r * 2 + room );
	const car = ( more ) => ( { kind: KINDS[ rand() * KINDS.length | 0 ], colour: PAINTS[ rand() * PAINTS.length | 0 ], long: 2.2, wide: 0.92, speed: 0, ...more } );
	for ( let s = 34; s < route.long - 14; s += 9 + rand() * 13 ) if ( clear( s, 7 ) ) {

		const half = route.at( s ).half;
		things.push( car( { type: 'parked', s, d: half - 0.95, door: rand() < 0.4 ? 0 : null } ) );

	}
	for ( let s = 80; s < route.long - 30; s += 55 + rand() * 50 ) if ( clear( s, 10 ) ) {

		const d = rand() < 0.5 ? 1.3 : - 0.4;
		for ( let k = 0; k < 3; k ++ ) things.push( { type: 'cone', s: s + k * 2.2, d: d + k * 0.3, long: 0.2, wide: 0.22, speed: 0 } );

	}
	for ( let s = 26; s < route.long - 60; s += 30 + rand() * 30 ) if ( clear( s, 4 ) ) things.push( car( { type: 'same', s, d: OVERTAKEN, speed: 4 + rand() * 2 } ) );
	for ( let s = 70; s < route.long + 330; s += 26 + rand() * 34 ) things.push( car( { type: 'oncoming', s, d: ONCOMING, speed: - ( 6 + rand() * 2 ) } ) );
	return things;

}

/**
 * @param course the course's file, with its start and drops
 * @param day whose traffic
 */
export function createRide( course, day ) {

	const route = createRoute( course.route ), stops = course.stops, rand = random( `${ course.id }:${ day }` );
	const things = laid( route, stops, rand );
	things.forEach( ( thing, i ) => { thing.id = i; thing.gap = Infinity; } );
	let s = 0, d = KEEP_RIGHT, slide = 0;
	const ride = {
		route, things,
		bike: { ...route.place( 0, KEEP_RIGHT ), speed: 0 },
		cars: [], reds: 0, shaves: 0, next: 0, stun: 0, safe: 0, boost: 0, steps: 0, done: false,
		line: [],
		get s() { return s; },
		get d() { return d; },
		clock: () => ride.steps * STEP,
		step,
	};
	ride.cars = things.filter( thing => thing.s < 170 );
	const note = () => ride.line.push( [ ride.bike.x, ride.bike.y ] );
	note();

	// The cars crossing at a light while it's red for the rider: one a little after it turns, one after that.
	function crossing( t ) {

		const out = [];
		stops.forEach( ( stop, i ) => {

			const at = ( t + i * 3.7 + 1.5 ) % CYCLE, since = at - GREEN - AMBER;
			if ( since < 0 ) return;
			[ 0.15, 1.5 ].forEach( ( wait, k ) => {

				const gone = since - wait, side = ( i + k ) % 2 ? - 1 : 1, across = side * ( - 17 + gone * 13 );
				if ( gone < 0 || Math.abs( across ) > 17 ) return;
				out.push( { type: 'cross', id: 1000 + i * 10 + k, kind: KINDS[ ( i * 3 + k ) % KINDS.length ], colour: PAINTS[ ( i * 5 + k * 3 ) % PAINTS.length ], s: stop.s + stop.r + ( k ? 1.8 : - 1.8 ), d: across, side, long: 0.92, wide: 2.2, speed: 13 } );

			} );

		} );
		return out;

	}

	// The moving ones go on their way: they stop at red lights, and don't drive through a rider who's ahead of them.
	function move( t ) {

		for ( const thing of things ) {

			if ( thing.type !== 'same' && thing.type !== 'oncoming' ) continue;
			const way = Math.sign( thing.speed );
			let to = thing.s + thing.speed * STEP;
			stops.forEach( ( stop, i ) => {

				const line = way > 0 ? stop.s - thing.long : stop.s + stop.r * 2 + thing.long;
				if ( lightAt( i, t ) !== 'green' && ( line - thing.s ) * way >= 0 && ( line - to ) * way < 0 ) to = line;

			} );
			const ahead = ( s - thing.s ) * way;
			if ( Math.abs( d - thing.d ) < thing.wide + RIDER.wide && ahead > 0 && ahead < thing.long + RIDER.long + 0.6 && way > 0 ) to = thing.s;
			thing.moving = to !== thing.s;
			thing.s = to;

		}

	}

	function step( { turn = 0, brake = false } = {} ) {

		if ( ride.done ) return [];
		const events = [];
		ride.steps ++;
		const t = ride.steps * STEP;
		ride.stun = Math.max( 0, ride.stun - STEP );
		ride.safe = Math.max( 0, ride.safe - STEP );
		ride.boost = Math.max( 0, ride.boost - STEP );

		const want = ride.stun > 0 ? 0 : brake ? BRAKED : ride.boost > 0 ? BOOST_SPEED : TOP_SPEED;
		let speed = ride.bike.speed;
		speed += Math.max( - 24 * STEP, Math.min( ( ride.boost > 0 ? 18 : 7 ) * STEP, want - speed ) );
		slide += ( ( ride.stun > 0 ? 0 : turn * SIDEWAYS ) - slide ) * Math.min( 1, STEP * 14 );
		const from = s;
		s = Math.min( route.long, s + speed * STEP );
		const half = route.at( s ).half;
		d = Math.max( - half + 0.45, Math.min( half - 0.45, d + slide * STEP ) );

		stops.forEach( ( stop, i ) => {

			if ( from < stop.s && s >= stop.s && lightAt( i, t ) === 'red' ) { ride.reds ++; events.push( 'red' ); }

		} );

		move( t );
		const near = [];
		for ( const thing of things ) if ( thing.s - s > - 60 && thing.s - s < 170 ) near.push( thing );
		const all = [ ...near, ...crossing( t ) ];
		for ( const thing of all ) {

			// A door swings open as you come up on it.
			if ( thing.door !== null && thing.door !== undefined && thing.s - s < 17 && thing.s - s > - 3 ) thing.door = Math.min( 1, thing.door + STEP * 3.5 );
			const boxes = [ [ thing.d, thing.wide, thing.s, thing.long ] ];
			if ( thing.door > 0.4 ) boxes.push( [ thing.d - thing.wide - 0.55 * thing.door, 0.55 * thing.door, thing.s + 0.4, 0.3 ] );
			let gap = Infinity;
			for ( const [ td, wide, ts, long ] of boxes ) gap = Math.min( gap, Math.max( Math.abs( ts - s ) - long - RIDER.long, Math.abs( td - d ) - wide - RIDER.wide ) );
			// (Crossing cars are made afresh each step: what's known of each is kept here.)
			const known = thing.type === 'cross' ? seen.get( thing.id + ':' + Math.floor( t / CYCLE ) ) ?? seen.set( thing.id + ':' + Math.floor( t / CYCLE ), { gap: Infinity } ).get( thing.id + ':' + Math.floor( t / CYCLE ) ) : thing;
			known.gap = Math.min( known.gap, gap );
			if ( gap <= 0 && ride.safe <= 0 ) {

				ride.stun = STUN; ride.safe = SAFE; ride.boost = 0; speed = 0;
				known.hit = true;
				events.push( 'crash' );

			} else if ( ! known.shaved && ! known.hit && known.gap > 0 && known.gap < CLOSE && gap > known.gap + 0.05 && speed > 8 && ride.safe <= 0 ) {

				// (Counted as it's left behind, so it's never one you then hit.)
				known.shaved = true;
				ride.boost = BOOST; ride.shaves ++;
				events.push( 'shave' );

			}

		}
		ride.cars = all;

		ride.bike = { ...route.place( s, d ), speed };
		ride.bike.heading += Math.atan2( slide, Math.max( 4, speed ) );
		if ( ride.next < course.marks.length && s >= course.marks[ ride.next ] - 0.01 ) {

			ride.next ++;
			if ( ride.next === course.marks.length ) { ride.done = true; events.push( 'done' ); } else events.push( 'drop' );

		}
		if ( ride.done || ride.steps % SAMPLE === 0 ) note();
		return events;

	}

	const seen = new Map();
	return ride;

}
