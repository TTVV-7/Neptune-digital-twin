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

// The ball: its radius (m), how much of its speed into the ground or the dome it bounces back
// with, its roll slowing (1/s), its air drag (1/s), its top speed (m/s), under what speed into the
// ground (m/s) it stops bouncing and rolls, and its gravity (m/s², whatever the world's: Ceres's
// own, a thirty-fifth of the Earth's, kept a kick in the air for most of a minute; at six times
// that, Tom found it floaty, "shoots straight up", Dec 18. Two thirds of the Earth's, as heavy as a
// big ball feels in a car game, comes down in a second or two).
export const BALL = { radius: 2.6, bounce: 0.5, roll: 0.12, drag: 0.01, most: 60, settle: 0.8, gravity: 6.5 };

// Where it's put (m ahead of the car), how far behind (m) it's left before it's brought back ahead,
// and how far (m) its frame's origin may be from it before the frame's moved to it.
export const KEEP = { ahead: 18, leash: 800, reframe: 2000 };

// The glass dome it plays in (Tom, Dec 18: "in a dome so the gravity works similar"): put down
// round the ball with it, its middle where the ball's dropped. Half an egg: its floor an oval
// `width` m across and `length` m along the way the car faced, `height` m to its top. (Tom, Dec 18:
// "make the arena the same size as" the best-known car-ball game's: its field is 8,192 by 10,240
// units and 2,044 high, round a ball 182.5 across, so 45 by 56 balls and 11 high; at our ball's
// 5.2 m that's 233 by 292 m and 58 m high.) The ball bounces off its inside with `bounce` of its
// speed into it, and never leaves (under the floor's height there, a straight wall, `skirt` m deep
// into the ground for the bumps). The car drives in and out by its `doors` (at these headings from
// the way the car faced, `door` m wide and `doorHigh` tall: under the ball, which can't get out by
// them). In it the car's gravity is `carGravity` of the Earth's (half: it still jumps, but comes
// down). Its glass stops the car up to `wallHigh` m over the floor, higher than a car thrown off
// it ever goes (a hard hit throws it up as much as 17 m in the dome's gravity), and its top's left
// open: the Driver looks for the ground from over the car, and mustn't find it on the roof.
export const DOME = { width: 233, length: 292, height: 58, bounce: 0.6, skirt: 8, doors: [ 90, 270 ], door: 12, doorHigh: 4.6, carGravity: 0.5, wallHigh: 24 };

// The car as the ball meets it: a capsule along it, this thick (m, radius), its middle this high
// over its wheels; it bounces the ball back with `bounce` of the speed into it, the car `share` of
// the two's mass (heavy), and every hit gives the ball a little more (`kick` m/s off the car, `lift`
// m/s up) so a nudge still moves it. The car loses `slow` of its speed into the ball.
// Which way it goes (Tom, Dec 18: "should let the ball hit forward not just straight up"): the
// ball meets the car's nose low down on itself, so the touch's own line points up (30° and more);
// it's sent off along the ground's way of that line turned `steer` of the way toward the car's
// heading (all of it for a hit square on the nose, none from the side), and up only `rise` as
// steeply as that line.
// A goal at each end of the dome (since 2026-12-18, Tom picked goals at both ends): its mouth
// `width` m across and `high` m high, cut out of the glass, and a box `deep` m back behind its line,
// with nets. The ball's whole over the line: a goal (goalIn), and after `reset` s it's put back in
// the middle. Sized like the dome, as that field's goals are measured in balls (about 10 across,
// 3.5 high, 5 deep). Its line: where the oval's foot meets its posts.
export const GOAL = { width: 51, high: 18, deep: 25, reset: 3, points: 1500 };
export const GOAL_LINE = DOME.length / 2 * Math.sqrt( 1 - ( GOAL.width / 2 / ( DOME.width / 2 ) ) ** 2 );

export const CAR = { radius: 1.1, middle: 0.8, bounce: 0.55, share: 0.85, kick: 2.5, lift: 0.6, slow: 0.12, steer: 0.6, rise: 0.6 };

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

// A dome { x, y (its middle, in the ball's frame), z (its floor's height there), heading (the
// way its doors are turned from: DOME.doors are from it) } put round a ball dropped at (x, y) on
// ground( x, y ), by a car going `heading`.
//
// Its foot follows the ground all the way round (Tom, Dec 18: on a hillside, a dome with a level
// foot "is sunk into the planet"): `foot` is how far (m) the ground at its foot is over its floor
// (the ground at its middle), at FOOT bearings round from north. The glass goes up from there,
// rising less each step up toward its top, which stays level (footAt: up `y` m from the floor at
// that bearing, the shell's lifted by foot × (1 − y / height)). Occator's floor falls 25 m across
// the dome's 120 m.
export function domeAt( x, y, ground, heading = 0 ) {

	const z = ground( x, y );
	const foot = [];
	for ( let i = 0; i < FOOT; i ++ ) {

		const a = heading * RAD + i / FOOT * Math.PI * 2;
		const d = edgeAt( i / FOOT * Math.PI * 2 );
		foot.push( ground( x + Math.sin( a ) * d, y + Math.cos( a ) * d ) - z );

	}
	return { x, y, z, heading, foot };

}

// How far (m) the dome's foot is from its middle `turn` radians round from the way it faces (its
// heading), less `inset`.
export function edgeAt( turn, inset = 0 ) {

	const a = DOME.width / 2 - inset;
	const b = DOME.length / 2 - inset;
	return 1 / Math.hypot( Math.sin( turn ) / a, Math.cos( turn ) / b );

}

// (x, y) in the dome's own frame: [ m to its right, m ahead ] of its middle.
function domeFrame( dome, x, y ) {

	const h = ( dome.heading ?? 0 ) * RAD;
	const [ dx, dy ] = [ x - dome.x, y - dome.y ];
	return [ dx * Math.cos( h ) - dy * Math.sin( h ), dx * Math.sin( h ) + dy * Math.cos( h ) ];

}

// How many bearings round its foot the ground's looked at.
export const FOOT = 48;

// The ground at the dome's foot over its floor (m) at `bearing` (radians round from north),
// between the two nearest it was looked at (`foot` goes round from the dome's heading).
export function footAt( dome, bearing ) {

	if ( ! dome.foot ) return 0;
	const at = ( ( ( bearing - ( dome.heading ?? 0 ) * RAD ) / ( Math.PI * 2 ) ) % 1 + 1 ) % 1 * FOOT;
	const i = Math.floor( at ) % FOOT;
	const k = at - Math.floor( at );
	return dome.foot[ i ] * ( 1 - k ) + dome.foot[ ( i + 1 ) % FOOT ] * k;

}

// How near (m) the car's middle comes to the glass (half a car's length and a little).
const CAR_ROOM = 2.6;

// Whether (x, y) is in one of the dome's doorways (out from its middle that way, and less than
// half a door from the door's line, a car's half width in from its posts).
export function atDoor( dome, x, y ) {

	const [ dx, dy ] = [ x - dome.x, y - dome.y ];
	// (A goal's mouth is a way in and out for the car too: its nets stop it.)
	const [ right ] = domeFrame( dome, x, y );
	if ( Math.abs( right ) < GOAL.width / 2 - 1.5 ) return true;
	return DOME.doors.some( door => {

		const h = ( dome.heading + door ) * RAD;
		const [ ox, oy ] = [ Math.sin( h ), Math.cos( h ) ];
		return dx * ox + dy * oy > 0 && Math.abs( dx * oy - dy * ox ) < DOME.door / 2 - 1;

	} );

}

// The glass as the car meets it, whatever the Driver's rays made of it (a bump in the ground in
// front of the glass hides it from them, and a slow frame on a phone moves the car metres): from
// `was` { x, y } to `now` { x, y } `over` m over the dome's floor, through the glass but not a
// door, it's put back on the side it came from. Returns null (it's fine) or where to put it.
export function keepCar( dome, was, now, over = 0 ) {

	if ( ! dome || ! was || over > DOME.wallHigh ) return null;
	const after = Math.hypot( now.x - dome.x, now.y - dome.y );
	const inside = inDome( dome, was.x, was.y );
	const [ right, ahead ] = domeFrame( dome, now.x, now.y );
	const edge = edgeAt( Math.atan2( right, ahead ) );
	const limit = inside ? edge - CAR_ROOM : edge + CAR_ROOM;
	if ( inside ? after <= limit : after >= limit ) return null;
	if ( atDoor( dome, now.x, now.y ) || atDoor( dome, was.x, was.y ) ) return null;
	const k = limit / Math.max( after, 1e-6 );
	return { x: dome.x + ( now.x - dome.x ) * k, y: dome.y + ( now.y - dome.y ) * k };

}

// How high (m) (x, y, z) is up the dome's level shell, its foot's rise there taken out (domeAt):
// 0 at or under the foot (the wall's straight down there).
function domeUp( dome, x, y, z ) {

	const lift = footAt( dome, Math.atan2( x - dome.x, y - dome.y ) );
	return Math.max( 0, ( z - dome.z - lift ) / Math.max( 0.2, 1 - lift / DOME.height ) );

}

// How far (x, y, z) is through the dome's shell, as the ball's middle may go: under 1 inside.
function domeShare( dome, x, y, z, inset = BALL.radius ) {

	const [ right, ahead ] = domeFrame( dome, x, y );
	return Math.hypot( right / ( DOME.width / 2 - inset ), ahead / ( DOME.length / 2 - inset ), domeUp( dome, x, y, z ) / ( DOME.height - inset ) );

}

// Whether (x, y) is under the dome (the car's gravity there: ball-roll.js).
export function inDome( dome, x, y ) {

	if ( ! dome ) return false;
	const [ right, ahead ] = domeFrame( dome, x, y );
	return Math.hypot( right / ( DOME.width / 2 ), ahead / ( DOME.length / 2 ) ) < 1;

}

// The end (1 ahead, -1 behind) of the dome's goal (x, y) is toward, with { right, along } (m: to the
// goal's right, looking out through it, and out from the middle).
function goalSide( dome, x, y ) {

	const [ right, ahead ] = domeFrame( dome, x, y );
	const end = ahead < 0 ? - 1 : 1;
	return { end, right: right * end, along: ahead * end };

}

// The ground at a goal's floor (the dome's foot at its end, m).
export function goalFloor( dome, end ) {

	return dome.z + footAt( dome, ( dome.heading ?? 0 ) * RAD + ( end > 0 ? 0 : Math.PI ) );

}

// Whether (x, y) is in a goal's box (behind its line: the car's in the arena there too).
export function inGoal( dome, x, y ) {

	if ( ! dome ) return false;
	const { right, along } = goalSide( dome, x, y );
	return along > GOAL_LINE && along < GOAL_LINE + GOAL.deep && Math.abs( right ) < GOAL.width / 2;

}

// Under the dome or in a goal.
export function inArena( dome, x, y ) {

	return inDome( dome, x, y ) || inGoal( dome, x, y );

}

// Which goal the ball's all the way in (1, -1), or 0.
export function goalIn( dome, ball ) {

	if ( ! dome ) return 0;
	const { end, right, along } = goalSide( dome, ball.x, ball.y );
	return along > GOAL_LINE + BALL.radius && Math.abs( right ) < GOAL.width / 2 && ball.z - goalFloor( dome, end ) < GOAL.high ? end : 0;

}

// In a goal's mouth or box: kept in by its posts, bar, sides, roof and back net (not the dome's
// glass, cut away there). Whether it's there (false: the glass is what keeps it).
export function againstGoal( ball, dome ) {

	const { end, right, along } = goalSide( dome, ball.x, ball.y );
	const up = ball.z - goalFloor( dome, end );
	if ( Math.abs( right ) >= GOAL.width / 2 || up >= GOAL.high || along < GOAL_LINE - BALL.radius - 2 ) return false;
	if ( along < GOAL_LINE - BALL.radius ) return true;
	const h = ( dome.heading ?? 0 ) * RAD;
	// Its speed in the goal's frame (to the right, out, up)...
	const vAhead = ball.vx * Math.sin( h ) + ball.vy * Math.cos( h );
	const vRight = ball.vx * Math.cos( h ) - ball.vy * Math.sin( h );
	let [ vr, vo ] = [ vRight * end, vAhead * end ];
	let [ r, o ] = [ right, along ];
	const side = GOAL.width / 2 - BALL.radius;
	if ( Math.abs( r ) > side ) {

		r = Math.sign( r ) * side;
		if ( vr * Math.sign( r ) > 0 ) vr = - vr * DOME.bounce;

	}
	const back = GOAL_LINE + GOAL.deep - BALL.radius;
	if ( o > back ) {

		o = back;
		if ( vo > 0 ) vo = - vo * DOME.bounce;

	}
	const roof = goalFloor( dome, end ) + GOAL.high - BALL.radius;
	if ( ball.z > roof ) {

		ball.z = roof;
		if ( ball.vz > 0 ) ball.vz = - ball.vz * DOME.bounce;

	}
	// ...and back to east and north.
	const [ rr, aa ] = [ r * end, o * end ];
	ball.x = dome.x + rr * Math.cos( h ) + aa * Math.sin( h );
	ball.y = dome.y - rr * Math.sin( h ) + aa * Math.cos( h );
	const [ wr, wa ] = [ vr * end, vo * end ];
	ball.vx = wr * Math.cos( h ) + wa * Math.sin( h );
	ball.vy = - wr * Math.sin( h ) + wa * Math.cos( h );
	return true;

}

// Keeps the ball inside the dome, bouncing it off the glass; whether it touched.
export function againstDome( ball, dome ) {

	const share = domeShare( dome, ball.x, ball.y, ball.z );
	if ( share <= 1 ) return false;
	const a = DOME.width / 2 - BALL.radius;
	const b = DOME.length / 2 - BALL.radius;
	const c = DOME.height - BALL.radius;
	const [ dx, dy ] = [ ball.x - dome.x, ball.y - dome.y ];
	const [ right, ahead ] = domeFrame( dome, ball.x, ball.y );
	const up = domeUp( dome, ball.x, ball.y, ball.z );
	// Back onto the shell (along the line from its middle: near enough for a bounce)...
	ball.x = dome.x + dx / share;
	ball.y = dome.y + dy / share;
	if ( up > 0 ) {

		const lift = footAt( dome, Math.atan2( dx, dy ) );
		ball.z = dome.z + lift + up / share * Math.max( 0.2, 1 - lift / DOME.height );

	}
	// ...and its speed out through it turned back in.
	// (The oval's normal, in its own frame, turned back to east and north.)
	const [ nr, na ] = [ right / ( a * a ), ahead / ( b * b ) ];
	const h = ( dome.heading ?? 0 ) * RAD;
	let n = [ nr * Math.cos( h ) + na * Math.sin( h ), - nr * Math.sin( h ) + na * Math.cos( h ), up / ( c * c ) ];
	const length = Math.hypot( ...n ) || 1;
	n = n.map( v => v / length );
	const out = ball.vx * n[ 0 ] + ball.vy * n[ 1 ] + ball.vz * n[ 2 ];
	if ( out > 0 ) {

		ball.vx -= ( 1 + DOME.bounce ) * out * n[ 0 ];
		ball.vy -= ( 1 + DOME.bounce ) * out * n[ 1 ];
		ball.vz -= ( 1 + DOME.bounce ) * out * n[ 2 ];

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

// A step of `dt` s on ground( x, y ) in `gravity` m/s² (BALL.gravity's), inside `dome` (or none:
// see domeAt): falling, drag, bouncing, and rolling down slopes (the ground pushing back along its
// normal leaves the slope's pull). Cut into steps of at most 1/60 s.
export function stepBall( ball, dt, ground, gravity = BALL.gravity, dome = null ) {

	const steps = Math.max( 1, Math.ceil( dt * 60 ) );
	const h = dt / steps;
	const g = gravity;
	for ( let i = 0; i < steps; i ++ ) {

		ball.vz -= g * h;
		const drag = Math.max( 0, 1 - BALL.drag * h );
		ball.vx *= drag;
		ball.vy *= drag;
		ball.vz *= drag;
		ball.x += ball.vx * h;
		ball.y += ball.vy * h;
		ball.z += ball.vz * h;
		if ( dome && ! againstGoal( ball, dome ) ) againstDome( ball, dome );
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
	// Which way it's sent (see CAR): along the ground, turned toward the car's heading the more
	// squarely it's hit on the nose; and up, a little.
	const flat = Math.hypot( n[ 0 ], n[ 1 ] );
	let [ wx, wy ] = flat > 1e-6 ? [ n[ 0 ] / flat, n[ 1 ] / flat ] : [ fx, fy ];
	// (Behind the car, reversing into it: toward the way it's backing.)
	const facing = wx * fx + wy * fy;
	const toward = CAR.steer * Math.abs( facing );
	const [ ax, ay ] = facing >= 0 ? [ fx, fy ] : [ - fx, - fy ];
	[ wx, wy ] = [ wx + ( ax - wx ) * toward, wy + ( ay - wy ) * toward ];
	const size = Math.hypot( wx, wy ) || 1;
	[ wx, wy ] = [ wx / size, wy / size ];
	let way = [ wx * flat, wy * flat, n[ 2 ] * CAR.rise ];
	const wayLength = Math.hypot( ...way ) || 1;
	way = way.map( v => v / wayLength );
	// A kick off the car (along the ground) and up, more the harder it's hit (all of it from 10 m/s).
	const more = Math.min( 1, - into / 10 );
	ball.vx += way[ 0 ] * j + wx * CAR.kick * more;
	ball.vy += way[ 1 ] * j + wy * CAR.kick * more;
	ball.vz += way[ 2 ] * j + CAR.lift * more;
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
