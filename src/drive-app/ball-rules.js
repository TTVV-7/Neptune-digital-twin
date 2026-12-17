// The Ball Bowl on Ceres (docs/world-drive.md, "The Ball Bowl"): a walled bowl on the flat ground
// beside Cerealia Facula with a giant ball in it and a goal at each end. Knock the ball about with
// the car; a match runs for MATCH.seconds from the first touch, and its hits, air touches and goals
// are stunt tricks (drive.js's payTricks), so they go on the run's score and the stunt boards.
//
// Plain rules and numbers only, no three.js, so node can test them (scripts/test-drive-ball.mjs):
// the bowl's shape, the ball's physics (the ground, the banks, the goals and the car), and the
// points. Positions are in the bowl's frame: x m east and y m north of its anchor, z m up from its
// floor. The goals face each other along x.

const RAD = Math.PI / 180;

// The bowl. anchor: its middle; half: the flat floor's half length (x) and half width (y), with
// corners rounded `corner` m; bank: the curved wall all round, `width` m across and `height` m
// high (steepest at its top: 2 × height / width, 53°, under the Driver's 60° wall); rim: the flat
// top, m across; outside: the berm's slope (rise over run) down to the ground outside, so a car
// drives up and over it into the bowl from anywhere. In it, gravity is the Moon's (Ceres's own, a
// thirty-fifth of the Earth's, would keep the ball up for a minute a bounce), and the floor grips.
// near / far: built within `near` m of the car, let go past `far`.
export const BOWL = {
	world: 'ceres',
	anchor: { lat: 19.76, lon: - 120.343 },
	half: { x: 52, y: 34 },
	corner: 22,
	bank: { width: 12, height: 8 },
	rim: 3,
	outside: 1 / 2.5,
	gravity: 1.62,
	surface: { grip: 0.9, oversteer: 0.7, trackLife: 120 },
	near: 1500,
	far: 2200,
};

// The ball: m across (radius), how much of its speed into the ground or a wall it bounces back
// with, its roll slowing (1/s) on the ground, its air drag (1/s), its top speed (m/s), and under
// what speed into the ground (m/s) it stops bouncing and rolls.
export const BALL = { radius: 2.6, bounce: 0.62, roll: 0.35, drag: 0.015, most: 60, settle: 1.2 };

// The car as the ball meets it: a capsule along it, this thick (m, radius), its middle this high
// over its wheels; it bounces the ball back with `bounce` of the speed into it, the car `share` of
// the two's mass (heavy), and every hit gives the ball a little more (`kick` m/s off the car, `lift`
// m/s up) so a nudge still moves it. The car loses `slow` of its speed into the ball.
export const CAR = { radius: 1.1, middle: 0.8, bounce: 0.55, share: 0.85, kick: 2.5, lift: 2, slow: 0.12 };

// The goals: on the floor at each end, their mouths facing the middle: `width` m between the posts,
// `height` m to the bar, `depth` m deep; their lines `line` m from the middle (the back of each
// against the bank). The ball's whole middle over the line, between the posts and under the bar,
// is a goal.
export const GOAL = { width: 20, height: 8, depth: 7, post: 0.35 };
GOAL.line = BOWL.half.x - GOAL.depth;

// A match: this long (s) from the first touch; the ball back on the middle spot `reset` s after a
// goal (dropped from `drop` m).
export const MATCH = { seconds: 120, reset: 2.5, drop: 10 };

// The points (before the stunt multiplier): a hit at `hitMin` m/s or more into the ball, at most
// once every `gap` s; one off the ground (the car in the air, the ball `airOver` m over its resting
// height) an air touch; a goal, and an aerial goal (the last touch an air touch within `aerial` s).
// The names are drive.js's trick names, which the Worker's TRICK lets through.
export const POINTS = { hit: 100, air: 400, goal: 1500, aerialGoal: 2500, hitMin: 4, gap: 0.8, airOver: 1.5, aerial: 4 };
export const TRICKS = { hit: 'Ball hit', air: 'Air touch', goal: 'Goal!', aerialGoal: 'Aerial goal!' };

// How far (m) (x, y) is outside the floor's rounded rectangle (negative inside).
export function outside( x, y ) {

	const r = BOWL.corner;
	const qx = Math.abs( x ) - ( BOWL.half.x - r );
	const qy = Math.abs( y ) - ( BOWL.half.y - r );
	return Math.hypot( Math.max( qx, 0 ), Math.max( qy, 0 ) ) + Math.min( Math.max( qx, qy ), 0 ) - r;

}

// The bowl's height (m over its floor) at `d` m outside the floor's edge: flat, the bank curving up
// (a parabola: level at its foot, 53° at its top), the rim, and the berm down to `foot` m (under
// the ground outside).
export function heightAt( d, foot = - 6 ) {

	const { width, height } = BOWL.bank;
	if ( d <= 0 ) return 0;
	if ( d < width ) return height * ( d / width ) ** 2;
	if ( d <= width + BOWL.rim ) return height;
	return Math.max( foot, height - ( d - width - BOWL.rim ) * BOWL.outside );

}

// How far (m) the berm reaches out from the floor's edge to come down to `foot`.
export function reachOf( foot = - 6 ) {

	return BOWL.bank.width + BOWL.rim + ( BOWL.bank.height - foot ) / BOWL.outside;

}

// Whether (x, y) is on the bowl (floor, bank, rim or berm): where its gravity and grip are.
export function onBowl( x, y ) {

	return outside( x, y ) < reachOf();

}

// The floor's edge and the way out from it: n points round it (straight sides and quarter circles),
// each { x, y, nx, ny }: a ring at d m out is ( x + nx d, y + ny d ), as `outside` has it.
export function edgeRing( { side = 3, corner = 12 } = {} ) {

	const r = BOWL.corner;
	const cx = BOWL.half.x - r;
	const cy = BOWL.half.y - r;
	const out = [];
	// Corners in turn, anticlockwise from the north-east, each with the straight side after it.
	const corners = [ [ cx, cy, 0 ], [ - cx, cy, 90 ], [ - cx, - cy, 180 ], [ cx, - cy, 270 ] ];
	corners.forEach( ( [ x0, y0, from ], k ) => {

		for ( let i = 0; i < corner; i ++ ) {

			const a = ( from + 90 * i / corner ) * RAD;
			out.push( { x: x0 + r * Math.cos( a ), y: y0 + r * Math.sin( a ), nx: Math.cos( a ), ny: Math.sin( a ) } );

		}
		const a = ( from + 90 ) * RAD;
		const [ nx, ny ] = [ Math.round( Math.cos( a ) ), Math.round( Math.sin( a ) ) ];
		const [ x1, y1 ] = corners[ ( k + 1 ) % 4 ];
		const steps = Math.max( 1, Math.round( Math.hypot( x1 - x0, y1 - y0 ) / ( side * 6 ) ) * side );
		for ( let i = 0; i < steps; i ++ ) {

			const t = i / steps;
			out.push( { x: x0 + ( x1 - x0 ) * t + nx * r, y: y0 + ( y1 - y0 ) * t + ny * r, nx, ny } );

		}

	} );
	return out;

}

// ( lat, lon ) of (x, y) in the bowl, and back (flat over a few hundred metres of Ceres: its 470 km
// radius bends 1 cm in 100 m).
export function latLonOf( radius, x, y ) {

	const { lat, lon } = BOWL.anchor;
	return [ lat + y / radius / RAD, lon + x / ( radius * Math.cos( lat * RAD ) ) / RAD ];

}

export function localOf( radius, lat, lon ) {

	const a = BOWL.anchor;
	return { x: ( lon - a.lon ) * RAD * radius * Math.cos( a.lat * RAD ), y: ( lat - a.lat ) * RAD * radius };

}

// A ball at rest on the middle spot.
export function newBall( drop = 0 ) {

	return { x: 0, y: 0, z: BALL.radius + drop, vx: 0, vy: 0, vz: 0, grounded: drop === 0 };

}

// --- the ball's physics ---

// Pushes `ball` out of the bowl's surface (floor, bank) if it's in it, and bounces it.
function againstBowl( ball ) {

	const d = outside( ball.x, ball.y );
	const r = BALL.radius;
	const width = BOWL.bank.width;
	// Past the bank's top, an invisible fence keeps it in (bounced back in along the ground).
	if ( d > width - r * 0.4 ) {

		const [ gx, gy ] = gradient( ball.x, ball.y );
		const into = ball.vx * gx + ball.vy * gy;
		ball.x -= gx * ( d - ( width - r * 0.4 ) );
		ball.y -= gy * ( d - ( width - r * 0.4 ) );
		if ( into > 0 ) {

			ball.vx -= ( 1 + BALL.bounce ) * into * gx;
			ball.vy -= ( 1 + BALL.bounce ) * into * gy;

		}

	}

	const dd = outside( ball.x, ball.y );
	const h = heightAt( dd );
	// The surface's slope there (rise per m out) and its normal.
	const slope = dd > 0 && dd < width ? 2 * BOWL.bank.height * dd / width ** 2 : 0;
	const [ gx, gy ] = slope ? gradient( ball.x, ball.y ) : [ 0, 0 ];
	const length = Math.hypot( slope, 1 );
	const n = [ - gx * slope / length, - gy * slope / length, 1 / length ];
	// How far the ball's middle is from the surface, along its normal (as if it were flat there).
	const gap = ( ball.z - h ) * n[ 2 ];
	if ( gap >= r ) return false;
	const push = r - gap;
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

// The way out (unit, along the ground) from the floor's edge at (x, y).
function gradient( x, y ) {

	const e = 0.05;
	const gx = outside( x + e, y ) - outside( x - e, y );
	const gy = outside( x, y + e ) - outside( x, y - e );
	const length = Math.hypot( gx, gy ) || 1;
	return [ gx / length, gy / length ];

}

// The goals: each one's box (its back, sides and top are solid), and which end it's at (+1 east, -1
// west).
export function goalBoxes() {

	return [ 1, - 1 ].map( end => ( {
		end,
		x: end > 0 ? [ GOAL.line, GOAL.line + GOAL.depth ] : [ - GOAL.line - GOAL.depth, - GOAL.line ],
		y: [ - GOAL.width / 2, GOAL.width / 2 ],
		z: [ 0, GOAL.height ],
	} ) );

}

// Whether the ball is in a goal: its end (+1, -1) or 0.
export function goalOf( ball ) {

	if ( Math.abs( ball.x ) <= GOAL.line + BALL.radius * 0.2 ) return 0;
	if ( Math.abs( ball.y ) > GOAL.width / 2 - GOAL.post || ball.z > GOAL.height - GOAL.post ) return 0;
	return Math.sign( ball.x );

}

// Keeps the ball out of a goal's frame unless it's going in its mouth: the box is solid but for its
// open end, and the ball going in through that is left for goalOf.
function againstGoals( ball ) {

	const r = BALL.radius;
	let hit = false;
	for ( const box of goalBoxes() ) {

		// In through the mouth: not hit (a goal, or about to be).
		const mouth = box.end > 0 ? box.x[ 0 ] : box.x[ 1 ];
		const pastMouth = box.end > 0 ? ball.x > mouth - r : ball.x < mouth + r;
		const inMouth = Math.abs( ball.y ) < box.y[ 1 ] - GOAL.post && ball.z < box.z[ 1 ] - GOAL.post;
		if ( pastMouth && inMouth && ( box.end > 0 ? ball.x - r < box.x[ 1 ] : ball.x + r > box.x[ 0 ] ) ) continue;
		// The nearest point of the box to the ball's middle.
		const px = Math.min( Math.max( ball.x, box.x[ 0 ] ), box.x[ 1 ] );
		const py = Math.min( Math.max( ball.y, box.y[ 0 ] ), box.y[ 1 ] );
		const pz = Math.min( Math.max( ball.z, box.z[ 0 ] ), box.z[ 1 ] );
		let [ dx, dy, dz ] = [ ball.x - px, ball.y - py, ball.z - pz ];
		let d = Math.hypot( dx, dy, dz );
		if ( d >= r ) continue;
		if ( d < 1e-6 ) {

			// Its middle inside the box (from above): out the top.
			[ dx, dy, dz, d ] = [ 0, 0, 1, 1 ];
			ball.z = box.z[ 1 ];

		}
		const n = [ dx / d, dy / d, dz / d ];
		const push = r - ( d < 1e-6 ? 0 : d );
		ball.x += n[ 0 ] * push;
		ball.y += n[ 1 ] * push;
		ball.z += n[ 2 ] * push;
		const into = ball.vx * n[ 0 ] + ball.vy * n[ 1 ] + ball.vz * n[ 2 ];
		if ( into < 0 ) {

			ball.vx -= ( 1 + BALL.bounce ) * into * n[ 0 ];
			ball.vy -= ( 1 + BALL.bounce ) * into * n[ 1 ];
			ball.vz -= ( 1 + BALL.bounce ) * into * n[ 2 ];

		}
		hit = true;

	}

	return hit;

}

// The car meeting the ball: car { x, y, z (its wheels' height over the floor), heading (degrees
// clockwise from north), half (m, half its length), vx, vy, vz }. Returns null, or the hit: { speed
// (m/s into the ball), carSlow (m/s the car loses) }, the ball pushed clear and sent off.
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

function clampSpeed( ball ) {

	const speed = Math.hypot( ball.vx, ball.vy, ball.vz );
	if ( speed <= BALL.most ) return;
	const k = BALL.most / speed;
	ball.vx *= k;
	ball.vy *= k;
	ball.vz *= k;

}

// A step of `dt` s: gravity, drag, rolling, the bowl and the goals. Steps longer than 1/60 s are
// cut into ones that long, so a fast ball doesn't go through a goal's net. Returns whether it hit
// a goal's frame.
export function stepBall( ball, dt, gravity = BOWL.gravity ) {

	const steps = Math.max( 1, Math.ceil( dt * 60 ) );
	const h = dt / steps;
	let frame = false;
	for ( let i = 0; i < steps; i ++ ) {

		ball.vz -= gravity * h;
		const drag = Math.max( 0, 1 - BALL.drag * h );
		ball.vx *= drag;
		ball.vy *= drag;
		ball.vz *= drag;
		ball.x += ball.vx * h;
		ball.y += ball.vy * h;
		ball.z += ball.vz * h;
		const touching = againstBowl( ball );
		if ( touching ) {

			// Rolling: slowing along the ground.
			const roll = Math.max( 0, 1 - BALL.roll * h );
			ball.vx *= roll;
			ball.vy *= roll;
			if ( Math.hypot( ball.vx, ball.vy ) < 0.05 && Math.abs( ball.vz ) < 0.3 && outside( ball.x, ball.y ) <= 0 ) [ ball.vx, ball.vy ] = [ 0, 0 ];

		}
		ball.grounded = touching;
		frame = againstGoals( ball ) || frame;

	}

	return frame;

}

// --- the match ---

// A match: { clock (s left, or null before the first touch), goals, touches, lastAir (the time of
// the last air touch), lastPaid, time }.
export function newMatch() {

	return { clock: null, goals: 0, touches: 0, lastAir: - Infinity, lastPaid: - Infinity, time: 0, best: 0 };

}

// The tricks a hit is worth: [] or [ { name, points } ] (a hit too soon after the last paid one,
// or too soft, is worth nothing). `carInAir`: the car off the ground.
export function hitTricks( match, ball, hit, carInAir ) {

	if ( ! hit || hit.speed < POINTS.hitMin ) return [];
	match.touches ++;
	if ( match.time - match.lastPaid < POINTS.gap ) return [];
	match.lastPaid = match.time;
	const air = carInAir && ball.z > BALL.radius + POINTS.airOver;
	if ( air ) match.lastAir = match.time;
	return [ air ? { name: TRICKS.air, points: POINTS.air } : { name: TRICKS.hit, points: POINTS.hit } ];

}

// What a goal is worth: an aerial goal if the last touch was in the air not long ago.
export function goalTricks( match ) {

	match.goals ++;
	const aerial = match.time - match.lastAir < POINTS.aerial;
	return [ aerial ? { name: TRICKS.aerialGoal, points: POINTS.aerialGoal } : { name: TRICKS.goal, points: POINTS.goal } ];

}

// "1:42".
export function clockText( seconds ) {

	const s = Math.max( 0, Math.ceil( seconds ) );
	return `${ Math.floor( s / 60 ) }:${ String( s % 60 ).padStart( 2, '0' ) }`;

}
