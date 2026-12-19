// The ball arena on Ceres's points (docs/world-drive.md, "The ball arena on Ceres"; its physics are
// ball-arena.js's): hits, big kicks, air touches and goals are stunt tricks (drive.js's
// payTricks), so they go on the run's score and the stunt boards; and the longest kick.
//
// Plain rules and numbers only, no three.js, so node can test them (scripts/test-drive-ball.mjs).

const RAD = Math.PI / 180;

export const BALL_WORLD = 'ceres';

// The points (before the stunt multiplier): a hit at `hitMin` m/s or more into the ball, at most
// once every `gap` s; a big kick at `bigMin` m/s or more; an air touch with the car off the ground
// and the ball `airOver` m over the ground. The names are drive.js's trick names, which the
// Worker's TRICK lets through.
export const POINTS = { hit: 100, air: 400, big: 600, hitMin: 4, bigMin: 20, gap: 0.8, airOver: 1.5 };
export const TRICKS = { hit: 'Ball hit', air: 'Air touch', big: 'Big kick', goal: 'Goal' };

// ( lat, lon ) of (x, y) in a frame with its origin at `origin` { lat, lon }, and back. (Flat over
// a couple of kilometres: z is each point's own height over the sphere, so the bend doesn't matter.)
export function latLonOf( origin, radius, x, y ) {

	return [ origin.lat + y / radius / RAD, origin.lon + x / ( radius * Math.cos( origin.lat * RAD ) ) / RAD ];

}

export function localOf( origin, radius, lat, lon ) {

	return { x: ( lon - origin.lon ) * RAD * radius * Math.cos( origin.lat * RAD ), y: ( lat - origin.lat ) * RAD * radius };

}

// Touches so far: { time (s), touches, lastPaid, kick (the kick going: where it started, or
// null), longest (m) }.
export function newTally( longest = 0 ) {

	return { time: 0, touches: 0, lastPaid: - Infinity, kick: null, longest };

}

// The tricks a hit is worth: [] or [ { name, points } ] (too soft, or too soon after the last paid
// one, is worth nothing). `carInAir`: the car off the ground; `above`: the ball's bottom over the
// ground (m).
export function hitTricks( tally, hit, carInAir, above ) {

	if ( ! hit || hit.speed < POINTS.hitMin ) return [];
	tally.touches ++;
	if ( tally.time - tally.lastPaid < POINTS.gap ) return [];
	tally.lastPaid = tally.time;
	if ( carInAir && above > POINTS.airOver ) return [ { name: TRICKS.air, points: POINTS.air } ];
	if ( hit.speed >= POINTS.bigMin ) return [ { name: TRICKS.big, points: POINTS.big } ];
	return [ { name: TRICKS.hit, points: POINTS.hit } ];

}

// A kick's length: from where it was hit to where it first comes to rest (or is hit again).
// Returns the length (m) when one ends, else null.
export function kickStep( tally, ball, hitNow ) {

	let ended = null;
	if ( tally.kick && ( hitNow || ( ball.grounded && Math.hypot( ball.vx, ball.vy, ball.vz ) < 0.5 ) ) ) {

		ended = Math.hypot( ball.x - tally.kick.x, ball.y - tally.kick.y );
		tally.longest = Math.max( tally.longest, ended );
		tally.kick = null;

	}
	if ( hitNow ) tally.kick = { x: ball.x, y: ball.y };
	return ended;

}
