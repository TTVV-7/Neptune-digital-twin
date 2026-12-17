// The giant ball on Ceres (docs/world-drive.md, "The giant ball on Ceres"): a ball 5.2 m across that
// you push, knock and chase anywhere across Ceres's real ground. It's put down ahead of the car on
// every drop-in on Ceres, rolls down slopes and into craters, bounces off their walls, and comes
// back ahead of you if it's left far behind. Hits and big kicks are stunt tricks (drive.js's
// payTricks), so they go on the run's score and the stunt boards.
//
// Plain rules and numbers only, no three.js, so node can test them (scripts/test-drive-ball.mjs).
// Positions are in a frame of the ball's own (ball-roll.js keeps it near the ball): x m east and y
// m north of its origin, z m over the world's sphere, as the ground's heights are.

const RAD = Math.PI / 180;

export const BALL_WORLD = 'ceres';

// The ball: its radius (m), how much of its speed into the ground it bounces back with, its roll
// slowing (1/s), its air drag (1/s), its top speed (m/s), under what speed into the ground (m/s) it
// stops bouncing and rolls, and how many times the world's gravity pulls it (Ceres's own, a
// thirty-fifth of the Earth's, would keep a kick in the air for most of a minute: it's heavier for
// fun: six times, about the Moon's, so a kick still floats but comes back down).
export const BALL = { radius: 2.6, bounce: 0.45, roll: 0.12, drag: 0.01, most: 60, settle: 0.8, weight: 6 };

// Where it's put (m ahead of the car), how far behind (m) it's left before it's brought back ahead,
// and how far (m) its frame's origin may be from it before the frame's moved to it.
export const KEEP = { ahead: 18, leash: 800, reframe: 2000 };

// The car as the ball meets it: a capsule along it, this thick (m, radius), its middle this high
// over its wheels; it bounces the ball back with `bounce` of the speed into it, the car `share` of
// the two's mass (heavy), and every hit gives the ball a little more (`kick` m/s off the car, `lift`
// m/s up) so a nudge still moves it. The car loses `slow` of its speed into the ball.
export const CAR = { radius: 1.1, middle: 0.8, bounce: 0.55, share: 0.85, kick: 2.5, lift: 1.2, slow: 0.12 };

// The points (before the stunt multiplier): a hit at `hitMin` m/s or more into the ball, at most
// once every `gap` s; a big kick at `bigMin` m/s or more; an air touch with the car off the ground
// and the ball `airOver` m over the ground. The names are drive.js's trick names, which the
// Worker's TRICK lets through.
export const POINTS = { hit: 100, air: 400, big: 600, hitMin: 4, bigMin: 20, gap: 0.8, airOver: 1.5 };
export const TRICKS = { hit: 'Ball hit', air: 'Air touch', big: 'Big kick' };

// ( lat, lon ) of (x, y) in a frame with its origin at `origin` { lat, lon }, and back. (Flat over
// a couple of kilometres: z is each point's own height over the sphere, so the bend doesn't matter.)
export function latLonOf( origin, radius, x, y ) {

	return [ origin.lat + y / radius / RAD, origin.lon + x / ( radius * Math.cos( origin.lat * RAD ) ) / RAD ];

}

export function localOf( origin, radius, lat, lon ) {

	return { x: ( lon - origin.lon ) * RAD * radius * Math.cos( origin.lat * RAD ), y: ( lat - origin.lat ) * RAD * radius };

}

// A ball at rest `ahead` m in front of (x, y) going `heading` (degrees clockwise from north), on
// ground( x, y ) (its height there), dropped from a metre up.
export function ballAhead( x, y, heading, ground, ahead = KEEP.ahead ) {

	const h = heading * RAD;
	const bx = x + Math.sin( h ) * ahead;
	const by = y + Math.cos( h ) * ahead;
	return { x: bx, y: by, z: ground( bx, by ) + BALL.radius + 1, vx: 0, vy: 0, vz: 0, grounded: false };

}

// The ground's normal at (x, y) (unit, up-ish) from ground( x, y ).
export function normalAt( ground, x, y, e = 0.75 ) {

	const gx = ( ground( x + e, y ) - ground( x - e, y ) ) / ( 2 * e );
	const gy = ( ground( x, y + e ) - ground( x, y - e ) ) / ( 2 * e );
	const length = Math.hypot( gx, gy, 1 );
	return [ - gx / length, - gy / length, 1 / length ];

}

// Pushes the ball out of the ground and bounces it; whether it's touching.
function againstGround( ball, ground ) {

	const n = normalAt( ground, ball.x, ball.y );
	const h = ground( ball.x, ball.y );
	// How far its middle is from the ground, along the normal (as if flat there).
	const gap = ( ball.z - h ) * n[ 2 ];
	if ( gap >= BALL.radius ) return false;
	const push = BALL.radius - gap;
	ball.x += n[ 0 ] * push;
	ball.y += n[ 1 ] * push;
	ball.z += n[ 2 ] * push;
	const into = ball.vx * n[ 0 ] + ball.vy * n[ 1 ] + ball.vz * n[ 2 ];
	if ( into < 0 ) {

		const back = - into > BALL.settle ? BALL.bounce : 0;
		ball.vx -= ( 1 + back ) * into * n[ 0 ];
		ball.vy -= ( 1 + back ) * into * n[ 1 ];
		ball.vz -= ( 1 + back ) * into * n[ 2 ];

	}

	return true;

}

function clampSpeed( ball ) {

	const speed = Math.hypot( ball.vx, ball.vy, ball.vz );
	if ( speed <= BALL.most ) return;
	const k = BALL.most / speed;
	ball.vx *= k;
	ball.vy *= k;
	ball.vz *= k;

}

// A step of `dt` s on ground( x, y ) in `gravity` m/s² (the world's: the ball's weight multiplies
// it): falling, drag, bouncing, and rolling down slopes (the ground pushing back along its normal
// leaves the slope's pull). Cut into steps of at most 1/60 s.
export function stepBall( ball, dt, ground, gravity ) {

	const steps = Math.max( 1, Math.ceil( dt * 60 ) );
	const h = dt / steps;
	const g = gravity * BALL.weight;
	for ( let i = 0; i < steps; i ++ ) {

		ball.vz -= g * h;
		const drag = Math.max( 0, 1 - BALL.drag * h );
		ball.vx *= drag;
		ball.vy *= drag;
		ball.vz *= drag;
		ball.x += ball.vx * h;
		ball.y += ball.vy * h;
		ball.z += ball.vz * h;
		const touching = againstGround( ball, ground );
		if ( touching ) {

			const roll = Math.max( 0, 1 - BALL.roll * h );
			ball.vx *= roll;
			ball.vy *= roll;
			// At rest on near-flat ground: still (no creeping).
			if ( Math.hypot( ball.vx, ball.vy, ball.vz ) < 0.08 ) {

				const n = normalAt( ground, ball.x, ball.y );
				if ( n[ 2 ] > 0.995 ) [ ball.vx, ball.vy, ball.vz ] = [ 0, 0, 0 ];

			}

		}
		ball.grounded = touching;

	}

}

// The car meeting the ball: car { x, y, z (its wheels' height, as the ball's z), heading (degrees
// clockwise from north), half (m, half its length), vx, vy, vz }. Returns null (not touching), or
// the hit: { speed (m/s into the ball: 0 if it was moving away), carSlow (m/s the car loses) }, the
// ball pushed clear and sent off.
export function hitByCar( ball, car ) {

	const r = BALL.radius + CAR.radius;
	const h = car.heading * RAD;
	const [ fx, fy ] = [ Math.sin( h ), Math.cos( h ) ];
	const reach = Math.max( 0, car.half - CAR.radius );
	const cz = car.z + CAR.middle;
	// The nearest point on the car's line to the ball's middle.
	const along = Math.max( - reach, Math.min( reach, ( ball.x - car.x ) * fx + ( ball.y - car.y ) * fy ) );
	const [ px, py ] = [ car.x + fx * along, car.y + fy * along ];
	let [ dx, dy, dz ] = [ ball.x - px, ball.y - py, ball.z - cz ];
	const d = Math.hypot( dx, dy, dz );
	if ( d >= r ) return null;
	if ( d < 1e-6 ) [ dx, dy, dz ] = [ fx, fy, 0 ];
	const length = Math.hypot( dx, dy, dz );
	const n = [ dx / length, dy / length, dz / length ];
	ball.x = px + n[ 0 ] * r;
	ball.y = py + n[ 1 ] * r;
	ball.z = cz + n[ 2 ] * r;
	const into = ( ball.vx - car.vx ) * n[ 0 ] + ( ball.vy - car.vy ) * n[ 1 ] + ( ball.vz - car.vz ) * n[ 2 ];
	if ( into >= 0 ) return { speed: 0, carSlow: 0 };
	const j = - ( 1 + CAR.bounce ) * into * CAR.share;
	// A kick off the car (along the ground) and up, more the harder it's hit (all of it from 10 m/s).
	const more = Math.min( 1, - into / 10 );
	const ground = Math.hypot( n[ 0 ], n[ 1 ] ) || 1;
	ball.vx += n[ 0 ] * j + n[ 0 ] / ground * CAR.kick * more;
	ball.vy += n[ 1 ] * j + n[ 1 ] / ground * CAR.kick * more;
	ball.vz += n[ 2 ] * j + CAR.lift * more;
	clampSpeed( ball );
	ball.grounded = false;
	return { speed: - into, carSlow: - into * CAR.slow };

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
