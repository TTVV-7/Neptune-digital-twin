// The plane's flight rules (World Drive's plane, src/plane.js; its why:
// docs/superpowers/specs/2026-11-30-plane-handling-design.md): momentum (the way it travels follows
// the way it points, more slowly the faster it goes, so it slides wide in a hard turn), energy
// (climbing costs speed, diving gives it), the stall (too slow while climbing: after a warning, the
// nose drops), the quicker climb near the ground, and the dash's double tap. Free flight and a hoop
// run's course mode each have their own numbers. Plain functions, importing nothing that needs a
// browser (nor plane.js, which uses them), so they're tested in node (scripts/test-drive-flight.mjs).

// Per mode: grip, [ slow, fast ] (1/s): how fast the course comes round to the heading, from a
// standstill to its top speed; stall (m/s: course mode's is its least's share, `stallShare`); warn
// (s) before a stall; energy, the share of g × sin(pitch) it gains diving and loses climbing (more
// than a real plane's: a hoop run's 5 is about what its old dive gave, 0.35 m/s for each m/s of climb).
export const FLIGHT = {
	free: { grip: [ 7, 2.5 ], stall: 25, warn: 0.5, energy: 1.5 },
	course: { grip: [ 7, 3 ], stallShare: 0.9, warn: 0.5, energy: 5 },
};
// A stall's over once it's this much faster than its stall speed.
const RECOVER = 1.2;
const G = 9.81;

// The dash (a double-tapped arrow, or two flicks of the stick past `flick`): two of the same within
// `window` s; a burst of `boost` of its speed for `time` s, then none for `cooldown` s.
export const DASH = { window: 0.3, boost: 0.4, time: 0.4, cooldown: 1, flick: 0.8 };

// The most a hoop run's plane goes (dives and dashes included) over its world's boost speed: the
// Worker's check (challenge-rules.js's fastestFor) allows this share of it. Measured in
// test-drive-plane.mjs ("fastest real run is accepted") with a margin.
export const HOOP_HEADROOM = 1.3;
// A hoop run's plane may fall to this share of its least speed, from a climb's cost (and stall).
export const COURSE_FLOOR = 0.7;

// Free flight's climb and dive (m/s) at `height` m: today's (plane.js's CLIMB: 6 m/s, plus 0.12 of the
// height, at most 250) times CLIMB_SHARE, at most CLIMB_MOST; eased in at CLIMB_EASE (1/s).
const CLIMB = { base: 6, share: 0.12, most: 250 };
const CLIMB_SHARE = 3.5;
const CLIMB_MOST = 375;
export const CLIMB_EASE = 8;

export function climbRate( height ) {

	return Math.min( CLIMB_MOST, CLIMB_SHARE * ( CLIMB.base + Math.max( 0, height ) * CLIMB.share ) );

}

// The course (degrees: the way it travels) a step on, toward `heading` at the grip for `speedShare`
// (its speed over its top, 0..1).
export function courseStep( course, heading, speedShare, dt, mode ) {

	const [ slow, fast ] = FLIGHT[ mode ].grip;
	const grip = slow + ( fast - slow ) * Math.min( 1, Math.max( 0, speedShare ) );
	const slip = ( ( heading - course ) % 360 + 540 ) % 360 - 180;
	if ( slip === 0 ) return course;
	return course + slip * Math.min( 1, dt * grip );

}

// Its speed (m/s) a step on, climbing at `vy` (m/s, + up): less climbing, more diving.
export function energyStep( speed, vy, dt, mode ) {

	if ( ! vy ) return speed;
	const sin = vy / Math.hypot( speed, vy );
	return Math.max( 0, speed - FLIGHT[ mode ].energy * G * sin * dt );

}

// The stall a step on: state { timer: s it's been slow and climbing, stalled, warn: true on the
// step the warning starts }. `stall`: its stall speed (m/s; free flight's own if not given).
export function stallStep( state, { speed, vy, dt, mode, stall = FLIGHT[ mode ].stall } ) {

	const { warn: after } = FLIGHT[ mode ];
	if ( state.stalled ) return speed > stall * RECOVER ? { timer: 0, stalled: false, warn: false } : { ...state, warn: false };
	if ( speed < stall && vy > 0.5 ) {

		const timer = state.timer + dt;
		return { timer, stalled: timer >= after, warn: state.timer === 0 };

	}

	return { timer: 0, stalled: false, warn: false };

}

// The dash's double taps: press( dir, t ) for each press of a direction ('left', 'right', 'up',
// 'down') at `t` (s), which answers that direction if it's a dash, else null; ready( t ), whether a
// dash may come (not in the cooldown after one); take( t ), a dash made elsewhere, if it may.
export function createDashes() {

	let last = null;
	let until = - Infinity;
	return {
		press( dir, t ) {

			const dash = last && last.dir === dir && t - last.t <= DASH.window && t >= until;
			if ( dash ) {

				last = null;
				until = t + DASH.cooldown;
				return dir;

			}

			last = { dir, t };
			return null;

		},
		ready: t => t >= until,
		// A dash already made (the stick's double flick, timed by the stick itself: flight-stick.js),
		// at `t`: true, and the cooldown begun, unless it's in the cooldown.
		take( t ) {

			if ( t < until ) return false;
			last = null;
			until = t + DASH.cooldown;
			return true;

		},
	};

}
