// The courier's ride, with no drawing: the bike on the course's streets, the cars and the lights. Everything runs
// on the ride's own clock and the course's own seed, so every rider meets the same traffic at the same moment.
// Positions are metres east (x) and north (y) of the course's middle.
import { BOOST_SPEED, REACH, SAMPLE, STEP, TOP_SPEED } from './rules.js';

export const GREEN = 6, AMBER = 1.5, ALL_RED = 1, CYCLE = ( GREEN + AMBER + ALL_RED ) * 2;
// (How long a close shave's push lasts, and how near (m) is close.)
const BOOST = 1.8, CLOSE = 3.3;
const CELL = 24, CAR_SPEED = 7, MARGIN = 1.6, SAFE = 3, STUN = 2.2;
const SLIDES = [ 0, 0.35, - 0.35, 0.7, - 0.7, 1.05, - 1.05, 1.4, - 1.4 ], SOFT = 0.45;
const TURN = 2.4;	// rad/s

// What light `i` shows a way heading `heading` (radians clockwise from north) at `t` s.
export function lightAt( light, i, heading, t ) {

	const group = Math.abs( Math.cos( heading - light.axis * Math.PI / 180 ) ) > 0.707 ? 0 : 1;
	const at = ( t + i * 5.3 + ( group ? CYCLE / 2 : 0 ) ) % CYCLE;
	return at < GREEN ? 'green' : at < GREEN + AMBER ? 'amber' : 'red';

}

const lengths = p => { const run = [ 0 ]; for ( let i = 2; i < p.length; i += 2 ) run.push( run[ run.length - 1 ] + Math.hypot( p[ i ] - p[ i - 2 ], p[ i + 1 ] - p[ i - 1 ] ) ); return run; };

// The point `s` m along a line, and the way it runs there.
function along( p, run, s ) {

	let i = 1;
	while ( i < run.length - 1 && run[ i ] < s ) i ++;
	const span = run[ i ] - run[ i - 1 ] || 1e-6, t = ( s - run[ i - 1 ] ) / span, k = ( i - 1 ) * 2;
	const dx = p[ k + 2 ] - p[ k ], dy = p[ k + 3 ] - p[ k + 1 ];
	return { x: p[ k ] + dx * t, y: p[ k + 1 ] + dy * t, ux: dx / span, uy: dy / span };

}

/** The course's streets, to ask where a bike may be: keep( x, y ) gives the nearest spot that's on one. */
export function createStreets( streets ) {

	const cells = new Map();
	for ( const { p, w } of streets ) for ( let i = 0; i + 3 < p.length; i += 2 ) {

		const piece = [ p[ i ], p[ i + 1 ], p[ i + 2 ], p[ i + 3 ], w / 2 + MARGIN ], reach = piece[ 4 ] + 4;
		for ( let cx = Math.floor( ( Math.min( piece[ 0 ], piece[ 2 ] ) - reach ) / CELL ); cx <= Math.floor( ( Math.max( piece[ 0 ], piece[ 2 ] ) + reach ) / CELL ); cx ++ )
			for ( let cy = Math.floor( ( Math.min( piece[ 1 ], piece[ 3 ] ) - reach ) / CELL ); cy <= Math.floor( ( Math.max( piece[ 1 ], piece[ 3 ] ) + reach ) / CELL ); cy ++ ) {

				const key = cx + ',' + cy;
				if ( ! cells.has( key ) ) cells.set( key, [] );
				cells.get( key ).push( piece );

			}

	}

	// { x, y, off }: the spot itself when it's on a street (off 0), else the nearest edge of one.
	return function keep( x, y ) {

		let best = null;
		for ( const [ ax, ay, bx, by, half ] of cells.get( Math.floor( x / CELL ) + ',' + Math.floor( y / CELL ) ) ?? [] ) {

			const dx = bx - ax, dy = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
			const px = ax + dx * t, py = ay + dy * t, d = Math.hypot( x - px, y - py ), off = d - half;
			if ( off <= 0 ) return { x, y, off: 0 };
			if ( ! best || off < best.off ) best = { x: px + ( x - px ) / d * half, y: py + ( y - py ) / d * half, off };

		}

		return best;	// (null: nowhere near a street)

	};

}

function createCars( course, seed ) {

	let state = seed;
	const random = () => ( state = ( state * 16807 ) % 2147483647 ) / 2147483647;
	const lanes = course.lanes.map( lane => ( { ...lane, run: lengths( lane.p ) } ) ).filter( lane => lane.run[ lane.run.length - 1 ] > 3 );
	const from = new Map();	// node -> [ [ lane, way (1: a to b) ] ] out of it
	for ( const lane of lanes ) {

		const out = ( node, way ) => { if ( ! from.has( node ) ) from.set( node, [] ); from.get( node ).push( [ lane, way ] ); };
		if ( lane.ahead ) out( lane.a, 1 );
		if ( lane.back ) out( lane.b, - 1 );

	}

	const lit = new Map();	// node -> the light it's at
	course.nodes.forEach( ( [ x, y ], n ) => {

		const i = course.lights.findIndex( l => Math.hypot( l.at[ 0 ] - x, l.at[ 1 ] - y ) < l.r + 6 );
		if ( i >= 0 ) lit.set( n, i );

	} );
	const long = lanes.filter( lane => lane.run[ lane.run.length - 1 ] > 25 );
	const cars = [];
	const colours = [ '#e5e7ea', '#2f343c', '#b8323a', '#2e5f9e', '#8d949c', '#f2b01e', '#356b52' ];
	for ( let i = 0, tries = 0; i < Math.min( 34, Math.round( long.length * 0.8 ) ) && tries < 400; tries ++ ) {

		const lane = long[ Math.floor( random() * long.length ) ], way = lane.ahead && ( ! lane.back || random() < 0.5 ) ? 1 : - 1;
		const s = random() * ( lane.run[ lane.run.length - 1 ] - 10 ) + 5;
		if ( cars.some( c => c.lane === lane && c.way === way && Math.abs( c.s - s ) < 12 ) ) continue;
		cars.push( { lane, way, s, speed: 0, colour: colours[ i % colours.length ], x: 0, y: 0, ux: 0, uy: 1, taxi: i % 7 === 5 } );
		i ++;

	}

	function place( car ) {

		const { p, run, w } = car.lane, total = run[ run.length - 1 ];
		const at = along( p, run, car.way > 0 ? car.s : total - car.s );
		car.ux = at.ux * car.way; car.uy = at.uy * car.way;
		// (Keeping right.)
		const off = Math.min( 3, w / 4 );
		car.x = at.x + car.uy * off; car.y = at.y - car.ux * off;

	}

	cars.forEach( place );

	function step( t, bike ) {

		for ( const car of cars ) {

			const { lane, way } = car, total = lane.run[ lane.run.length - 1 ], end = way > 0 ? lane.b : lane.a;
			let want = CAR_SPEED;
			const light = lit.get( end );
			if ( light !== undefined ) {

				const stop = total - car.s - course.lights[ light ].r - 2;
				if ( stop > - 1 && stop < 14 && lightAt( course.lights[ light ], light, Math.atan2( car.ux, car.uy ), t ) !== 'green' ) want = Math.min( want, Math.max( 0, stop ) * 1.2 );

			}

			for ( const other of cars ) if ( other !== car && other.lane === lane && other.way === way && other.s > car.s && other.s - car.s < 12 ) want = Math.min( want, Math.max( 0, other.s - car.s - 6.5 ) * 1.4 );
			// (Behind a bike going its way, it waits: it doesn't drive through them.)
			if ( bike && car.ux * Math.sin( bike.heading ) + car.uy * Math.cos( bike.heading ) > 0.7 ) {

				const rx = bike.x - car.x, ry = bike.y - car.y, ahead = rx * car.ux + ry * car.uy;
				if ( ahead > 0 && ahead < 9 && Math.abs( rx * car.uy - ry * car.ux ) < 1.7 ) want = Math.min( want, bike.speed + ( ahead - 4.5 ) * 1.2 );

			}
			want = Math.max( 0, want );
			car.speed += Math.max( - 12 * STEP, Math.min( 3 * STEP, want - car.speed ) );
			car.s += car.speed * STEP;
			if ( car.s >= total ) {

				const ways = ( from.get( end ) ?? [] ).filter( ( [ next ] ) => next !== lane );
				// (Straight on, mostly.)
				const straight = ways.filter( ( [ next, w ] ) => { const a = along( next.p, next.run, w > 0 ? 3 : next.run[ next.run.length - 1 ] - 3 ); return a.ux * w * car.ux + a.uy * w * car.uy > 0.8; } );
				const pick = straight.length && random() < 0.65 ? straight : ways;
				const next = pick.length ? pick[ Math.floor( random() * pick.length ) ] : [ lane, - way ];	// (the course's edge: back again)
				car.s -= total;
				[ car.lane, car.way ] = next;

			}

			place( car );

		}

	}

	return { cars, step };

}

const hash = text => [ ...text ].reduce( ( h, c ) => ( h * 31 + c.charCodeAt( 0 ) ) % 2147483646, 7 ) + 1;

/**
 * @param course the course's file (drive/public/courier/<id>.json), with its start and drops (courses.js)
 * @returns { bike, cars, step( input ): events, … }; input { turn: - 1 (left) … 1, brake }: the bike pedals itself
 */
export function createRide( course, day = course.id ) {

	const keep = createStreets( course.streets );
	const traffic = createCars( course, hash( course.id + day ) );
	const [ sx, sy ] = course.start, [ dx, dy ] = course.drops[ 0 ];
	const bike = { x: sx, y: sy, heading: Math.atan2( dx - sx, dy - sy ), speed: 0 };
	const inside = course.lights.map( l => Math.hypot( l.at[ 0 ] - sx, l.at[ 1 ] - sy ) < l.r + 3 );
	const ride = { bike, cars: traffic.cars, steps: 0, reds: 0, next: 0, stun: 0, safe: 0, boost: 0, shaves: 0, done: false, line: [ [ sx, sy ] ] };
	const shaved = new Map();	// car -> the step it last gave a push
	// (The lights and cars have been going a while before anyone sets off.)
	const lead = 20;
	for ( let i = 0; i < lead / STEP; i ++ ) traffic.step( i * STEP );
	ride.clock = () => lead + ride.steps * STEP;

	ride.step = function ( input ) {

		const events = [];
		if ( ride.done ) return events;
		traffic.step( ride.clock(), bike );
		ride.steps ++;
		ride.stun = Math.max( 0, ride.stun - STEP ); ride.safe = Math.max( 0, ride.safe - STEP );
		ride.boost = Math.max( 0, ride.boost - STEP );
		const turn = Math.max( - 1, Math.min( 1, input.turn || 0 ) );
		bike.heading += turn * TURN * STEP;
		// (Slower round a turn.)
		const target = ride.stun || input.brake ? 0 : ( ride.boost ? BOOST_SPEED : TOP_SPEED ) * ( 1 - Math.abs( turn ) * 0.3 );
		bike.speed += Math.max( - 14 * STEP, Math.min( ( ride.boost ? 14 : 5 ) * STEP, target - bike.speed ) );

		// (Met by a kerb, it goes along it: the nearest way to the one asked for that stays on a street, slower the
		// further round that is.)
		let moved = ! bike.speed;
		// (A hair further out than it is already is let by, or a notch between two streets would hold it.)
		const limit = Math.max( SOFT, Math.min( 0.9, ( keep( bike.x, bike.y )?.off ?? 0 ) + 0.004 ) );
		for ( let k = 0; ! moved && k < SLIDES.length; k ++ ) {

			const a = SLIDES[ k ], far = bike.speed * STEP * Math.cos( a );
			const x = bike.x + Math.sin( bike.heading + a ) * far, y = bike.y + Math.cos( bike.heading + a ) * far;
			const on = keep( x, y );
			if ( ! on || on.off > limit ) continue;
			bike.x = x; bike.y = y; moved = true;
			bike.speed *= 1 - Math.abs( a ) * 0.015;
			// (And the bike's nose comes round with it.)
			if ( ! turn ) bike.heading += a * 0.12;

		}
		if ( ! moved ) bike.speed = 0;

		course.lights.forEach( ( light, i ) => {

			const d = Math.hypot( bike.x - light.at[ 0 ], bike.y - light.at[ 1 ] );
			if ( inside[ i ] ) { if ( d > light.r + 3 ) inside[ i ] = false; return; }
			if ( d >= light.r ) return;
			inside[ i ] = true;
			if ( lightAt( light, i, bike.heading, ride.clock() ) === 'red' ) { ride.reds ++; events.push( 'red' ); }

		} );

		if ( ! ride.safe ) for ( const car of traffic.cars ) {

			const rx = bike.x - car.x, ry = bike.y - car.y;
			if ( car.speed < 1.5 ) continue;
			const ahead = Math.abs( rx * car.ux + ry * car.uy ), aside = Math.abs( rx * car.uy - ry * car.ux );
			const way = car.ux * Math.sin( bike.heading ) + car.uy * Math.cos( bike.heading );
			// (One going your way is passing you: only across you or head on is a knock.)
			if ( ahead <= 2.8 && aside <= 1.4 && way <= 0.5 ) {

				ride.stun = STUN; ride.safe = STUN + SAFE; ride.boost = 0; bike.speed = 0;
				events.push( 'crash' );
				break;

			}
			// (A close shave, at speed: a push.)
			if ( bike.speed > 6 && Math.hypot( rx, ry ) < CLOSE && ride.steps - ( shaved.get( car ) ?? - 1e9 ) > 6 / STEP ) {

				shaved.set( car, ride.steps );
				ride.boost = BOOST; ride.shaves ++;
				events.push( 'shave' );

			}

		}

		const drop = course.drops[ ride.next ];
		if ( Math.hypot( bike.x - drop[ 0 ], bike.y - drop[ 1 ] ) <= REACH ) {

			ride.next ++;
			ride.done = ride.next === course.drops.length;
			events.push( ride.done ? 'done' : 'drop' );

		}

		if ( ride.steps % SAMPLE === 0 || ride.done ) ride.line.push( [ bike.x, bike.y ] );
		return events;

	};

	return ride;

}
