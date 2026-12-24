// Taking off from a runway and landing on one, in City Drive: what the plane (src/plane.js) asks of
// where it is (driver.airfield, null in every other world, where it lifts off from a standstill and
// folds back into a car as it always did).
//
// - T on a runway, a taxiway or an apron unfolds the wings but stays on its wheels: W speeds up, S
//   brakes, A/D steer, and Space lifts off once it's fast enough (liftSpeed).
// - Coming down over a runway the sink eases off near the ground (flare), so holding Shift all the way
//   is a fair landing and letting go for the last few metres a perfect one (settle). It touches down on
//   its wheels and rolls on, as good as it was graded (grade): touch and go, or T back into a car.
//
// Plain functions, tested in node (scripts/test-city-airports.mjs).

import { airfieldTest, headingOf } from './airfields.js';

const clamp = ( v, a, b ) => Math.max( a, Math.min( b, v ) );

// On its wheels (m/s²): W's push, the booster's on top, S's brakes, what's lost rolling, and on the grass beside.
const PUSH = 7.5, BOOST = 14, BRAKE = 15, ROLL = 1.1, GRASS = 5;
// Faster than this (m/s) low over a runway it's a fly-past: it isn't let down.
const PASS = 95;
// The grades: a landing at up to `sink` m/s, and the share of the booster's gauge it fills.
export const GRADES = [
	{ sink: 1.3, words: 'Butter! Perfect landing', gauge: 0.5 },
	{ sink: 2.1, words: 'Smooth landing', gauge: 0.3 },
	{ sink: 3.4, words: 'Good landing', gauge: 0.15 },
	{ sink: 6, words: 'Firm landing', gauge: 0.05 },
	{ sink: Infinity, words: 'Hard landing!', gauge: 0 },
];

export const FIELD_RULES = {
	// The speed (m/s) a ride whose plane's top speed is `top` lifts off at: 130 km/h, less for a slow one.
	liftSpeed: top => clamp( top * 0.6, 14, 36 ),
	// Its speed (m/s) a step on, rolling.
	roll( speed, { dt, forward, back, boosting, top, paved } ) {

		const drag = ROLL + ( paved ? 0 : GRASS * Math.min( 1, speed / 12 ) );
		if ( back ) return Math.max( 0, speed - ( BRAKE + drag ) * dt );
		if ( ( forward || boosting ) && speed < top ) return Math.min( top, speed + ( PUSH - ( paved ? 0 : drag ) + ( boosting ? BOOST : 0 ) ) * dt );
		return Math.max( 0, speed - drag * dt );

	},
	// How fast (°/s) it steers on its wheels: tight at a walk, hardly at all at speed.
	turn: speed => Math.min( 1, speed / 4 ) * 75 / ( 1 + speed * 0.22 ),
	// The fastest it's let down (m/s) at `height` m over a runway.
	flare: height => 2.2 + Math.max( 0, height - 0.8 ) * 0.45,
	// Let go of, low over the runway on the way down: how fast it settles (m/s), or 0 where it doesn't.
	settle: ( height, speed ) => height > 9 || speed > PASS ? 0 : 0.9 + Math.max( 0, height - 1 ) * 0.12,
	// The steepest it climbs away (m/s) `time` s after lifting off: a real one's first, then as it likes.
	climb: ( speed, time ) => time > 6 ? Infinity : Math.max( 5, speed * ( 0.2 + time * 0.1 ) ),
	grade( sink, across = null ) {

		const got = GRADES.find( g => sink <= g.sink ), middle = across !== null && Math.abs( across ) < 3 && sink < 6;
		return { words: got.words + ( middle ? ', right on the centreline' : '' ), gauge: got.gauge + ( middle ? 0.1 : 0 ), hard: got.sink === Infinity };

	},
};

// What it's told, by what it's flown with: keys, a phone's stick and buttons, or a controller.
const SAYS = {
	wings: { keys: n => `Wings out! W to speed up, then Space at ${ n } km/h to take off`, touch: n => `Wings out! Hold GAS, then hold UP at ${ n } km/h to take off`, pad: n => `Wings out! Hold RT, then pull up at ${ n } km/h to take off` },
	faster: { keys: n => `Faster first: ${ n } km/h to take off` },
	lift: { keys: () => 'Space to take off!', touch: () => 'Hold UP to take off!', pad: () => 'Pull up to take off!' },
	line: { keys: n => `Lined up with runway ${ n } · Shift eases you down · S to slow`, touch: n => `Lined up with runway ${ n } · Stick down to land · BRAKE to slow`, pad: n => `Lined up with runway ${ n } · Down to land · LT to slow` },
	down: { keys: words => `${ words } · S to brake · T to drive off`, touch: words => `${ words } · BRAKE to stop · ✈ to drive off`, pad: words => `${ words } · LT to brake` },
};
export const sayAt = ( what, by, given ) => ( SAYS[ what ][ by ] ?? SAYS[ what ].keys )( given );

// Where a spot is at an airport (its record: airfields.js), east and north in its own square's metres:
// { paved: on something hard, near: over a runway or just off its end, runway: { name, heading, across } | null } or null, nowhere near one.
// `heading`: the way it's facing (°), for the runway's name from that end.
export function fieldAt( airport, east, north, heading = 0 ) {

	const test = airfieldTest( airport );
	if ( ! test ) return null;
	const off = test.off( east, north );
	if ( Math.min( off.runway, off.strip, off.apron, off.approach ) > 60 ) return null;
	let runway = null, least = 25;
	for ( const { a, b, width, names } of airport.runways ) {

		const long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), ux = ( b[ 0 ] - a[ 0 ] ) / long, uy = ( b[ 1 ] - a[ 1 ] ) / long, along = ( east - a[ 0 ] ) * ux + ( north - a[ 1 ] ) * uy, across = ( east - a[ 0 ] ) * uy - ( north - a[ 1 ] ) * ux;
		if ( along < - 420 || along > long + 420 || Math.abs( across ) - width / 2 > least ) continue;
		least = Math.abs( across ) - width / 2;
		const way = headingOf( a, b ), back = Math.cos( ( heading - way ) * Math.PI / 180 ) < 0, facing = back ? way + 180 : way;
		runway = { name: names?.[ back ? 1 : 0 ] ?? '', heading: ( facing % 360 + 360 ) % 360, across: back ? - across : across, over: along >= 0 && along <= long && Math.abs( across ) < width / 2 + 4, off: Math.abs( ( ( heading - facing ) % 360 + 540 ) % 360 - 180 ) };

	}

	return { paved: Math.min( off.runway, off.strip, off.apron ) < 1.5, near: off.runway < 25 || off.approach < 0, runway };

}

// The driver's `airfield`: its rules, and where it is at whichever square's airport it's over. city(), outskirts(): what's loaded now.
export function createAirfields( { city, outskirts, input = () => 'keys' } ) {

	return {
		...FIELD_RULES,
		say: ( what, given ) => sayAt( what, input(), given ),
		at( east, north, heading ) {

			const outer = outskirts()?.under( east, north );
			if ( outer ) return outer.tile.airport ? fieldAt( outer.tile.airport, outer.east, outer.north, heading ) : null;
			const airport = city()?.data.airport;
			return airport ? fieldAt( airport, east, north, heading ) : null;

		},
	};

}
