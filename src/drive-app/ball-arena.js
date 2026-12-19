// The ball arena on Ceres (since 2026-12-19; ball-roll.js draws it and runs it, drive.js hands the
// car to it while it's inside): a closed hall with a flat floor, its floor curving up into the walls
// and the walls into the ceiling, all of it drivable, and a goal let into each end wall. Our own
// design. Pure: no three.js, so node tests it (scripts/test-drive-ball-arena.mjs).
//
// Tom (Dec 19), after the glass dome: walls you can't drive up, getting stuck in them, pushed out,
// the camera bugging out at the walls, the dome on a slant, the gravity not right; "there should
// just be a button to exit". So: the arena's level (on its own foundation), closed (in and out by
// a button, not doors), and inside it the car runs on these rules, not the Driver's: it drives on
// any of its surfaces, sticking to them while it's pressed onto them, and jumps, double-jumps,
// dodges and boosts; the ball and the car share one gravity.
//
// Its frame: metres, x to the right and y ahead (of the way the car faced on dropping in), z up,
// from the middle of its floor. Vectors are [ x, y, z ].

// Its size: that field's measured in balls (45 by 56, 11 high), kept to our 5.2 m ball (Tom,
// Dec 18: "the same size as the rocket league arena"). `curve`: the radius (m) of every bend, floor
// to wall, wall to wall and wall to ceiling. `gravity` (m/s², car and ball): its fall from the
// ceiling takes about 3 s, as long as a ball's takes there, in proportion.
export const ARENA = { width: 233, length: 292, height: 58, curve: 14, gravity: 13 };

// A goal in the middle of each end wall: its mouth `width` by `high`, a box `deep` m back, its
// bends `curve` m round; `over`: how far its box reaches into the hall (past the bend at the
// foot of the end wall, so the floor runs flat into the goal).
export const GOAL = { width: 51, high: 18, deep: 25, curve: 3, over: 18, reset: 3, points: 1500 };
// Its line: the end wall (the ball's all the way past it: a goal).
export const LINE = ARENA.length / 2;

// The car: how it drives (m/s, m/s²), turns (rad/s), jumps (m/s), sticks to what it's on (a share
// of gravity) and grips (1/s: how fast sideways speed goes); slower than `hold` (m/s) on a wall
// or the ceiling it lets go and falls; and its size for the ball (m).
export const CAR = {
	top: 40, boostTop: 65, accel: 20, boostAccel: 32, brake: 45, reverse: 16, coast: 4,
	turn: 2.4, turnFast: 1.3, grip: 9, slide: 1.6,
	jump: 13, doubleJump: 11, dodge: 18, jumpWindow: 1.5,
	stick: 0.55, hold: 7, airPitch: 3.6, airYaw: 2.6, airRoll: 4,
	middle: 0.8, half: 1.7, radius: 1.2,
};

// The ball, in here: its bounce off the walls (share of the speed into them), rolling and air drag
// (1/s), and how a car's hit sends it (see hit).
export const BALL = { radius: 2.6, bounce: 0.6, roll: 0.25, drag: 0.02, most: 90 };
export const HIT = { bounce: 0.5, kick: 3, steer: 0.55, rise: 0.65, slow: 0.12 };

const sub = ( a, b ) => [ a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ], a[ 2 ] - b[ 2 ] ];
const add = ( a, b ) => [ a[ 0 ] + b[ 0 ], a[ 1 ] + b[ 1 ], a[ 2 ] + b[ 2 ] ];
const scale = ( a, k ) => [ a[ 0 ] * k, a[ 1 ] * k, a[ 2 ] * k ];
const dot = ( a, b ) => a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ];
const cross = ( a, b ) => [ a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] ];
const length = a => Math.hypot( a[ 0 ], a[ 1 ], a[ 2 ] );
const unit = ( a, or = [ 0, 0, 1 ] ) => {

	const l = length( a );
	return l > 1e-9 ? scale( a, 1 / l ) : or;

};
// a turned about the unit axis k by angle t (Rodrigues).
const turn = ( a, k, t ) => {

	const [ c, s ] = [ Math.cos( t ), Math.sin( t ) ];
	return add( add( scale( a, c ), scale( cross( k, a ), s ) ), scale( k, dot( k, a ) * ( 1 - c ) ) );

};
export const vec = { sub, add, scale, dot, cross, length, unit, turn };

// How far (m) p is inside a box with rounded edges (its middle `mid`, half its size `half`, its
// bends `r` round): positive inside, negative outside. (The exact distance, a rounded box's.)
function inBox( p, mid, half, r ) {

	const q = [ 0, 1, 2 ].map( i => Math.abs( p[ i ] - mid[ i ] ) - half[ i ] + r );
	const out = Math.hypot( Math.max( q[ 0 ], 0 ), Math.max( q[ 1 ], 0 ), Math.max( q[ 2 ], 0 ) );
	return - ( out + Math.min( Math.max( q[ 0 ], q[ 1 ], q[ 2 ] ), 0 ) - r );

}

const HALL = { mid: [ 0, 0, ARENA.height / 2 ], half: [ ARENA.width / 2, ARENA.length / 2, ARENA.height / 2 ] };
const GOALS = [ 1, - 1 ].map( end => ( {
	end,
	mid: [ 0, end * ( LINE + ( GOAL.deep - GOAL.over ) / 2 ), GOAL.high / 2 ],
	half: [ GOAL.width / 2, ( GOAL.deep + GOAL.over ) / 2, GOAL.high / 2 ],
} ) );

// How far (m) p is inside the arena (the hall or a goal's box): its surface is where it's 0.
export function depth( p ) {

	let d = inBox( p, HALL.mid, HALL.half, ARENA.curve );
	for ( const goal of GOALS ) d = Math.max( d, inBox( p, goal.mid, goal.half, GOAL.curve ) );
	return d;

}

// The way in from the surface at p (the unit gradient of depth).
export function inward( p, e = 0.02 ) {

	return unit( [ 0, 1, 2 ].map( i => {

		const a = [ ...p ];
		const b = [ ...p ];
		a[ i ] += e;
		b[ i ] -= e;
		return depth( a ) - depth( b );

	} ) );

}

// Kept `room` m in from the surface: put back if it's nearer (or through), with the inward
// way there. Returns that way, or null (clear of it). (The camera's kept in by it too.)
export function keepIn( p, room ) {

	const d = depth( p ) - room;
	if ( d >= 0 ) return null;
	const n = inward( p );
	p[ 0 ] += n[ 0 ] * - d;
	p[ 1 ] += n[ 1 ] * - d;
	p[ 2 ] += n[ 2 ] * - d;
	// (Once more: near a bend one step may not quite reach.)
	const left = depth( p ) - room;
	if ( left < 0 ) {

		const m = inward( p );
		for ( let i = 0; i < 3; i ++ ) p[ i ] += m[ i ] * - left;

	}
	return n;

}

// --- the car ---------------------------------------------------------------------------------

// A car put down at `at` on the floor, facing `heading` (radians: 0 ahead, +y; π/2 to the right).
export function newCar( at = [ 0, - LINE / 2, 0 ], heading = 0 ) {

	return {
		p: [ at[ 0 ], at[ 1 ], at[ 2 ] ?? 0 ], v: [ 0, 0, 0 ],
		f: [ Math.sin( heading ), Math.cos( heading ), 0 ], u: [ 0, 0, 1 ],
		grounded: true, air: 0, jumps: 0, dodge: null, boosting: false, wasJump: false,
	};

}

// The car's frame of `n` (its up) with its nose as near `f` as it can be.
function level( f, n ) {

	const along = sub( f, scale( n, dot( f, n ) ) );
	return unit( along, unit( cross( n, [ 1, 0, 0 ] ), [ 0, 1, 0 ] ) );

}

// One step of the car: `input` { throttle (-1..1), steer (-1..1, + right), boost, jump (held),
// slide (held: the handbrake), pitch (-1..1, + nose up), roll (-1..1, + right) }.
export function stepCar( car, input, dt ) {

	const steps = Math.max( 1, Math.ceil( dt * 120 ) );
	const h = dt / steps;
	for ( let i = 0; i < steps; i ++ ) carStep( car, input, h, i === 0 );

}

function carStep( car, input, h, first ) {

	const g = [ 0, 0, - ARENA.gravity ];
	const throttle = input.throttle ?? 0;
	const steer = input.steer ?? 0;
	const jumpNow = !! input.jump && ! car.wasJump && first;
	if ( first ) car.wasJump = !! input.jump;
	car.boosting = !! input.boost;
	if ( car.grounded ) {

		const n = inward( car.p );
		// Too slow on a wall or the ceiling: off it, and falling.
		if ( n[ 2 ] < 0.5 && length( car.v ) < CAR.hold && ! jumpNow ) {

			car.grounded = false;
			car.air = 0;
			car.jumps = 1;
			car.v = add( car.v, scale( n, 1.5 ) );
			car.p = add( car.p, scale( car.v, h ) );
			return;

		}
		car.u = n;
		car.f = level( car.f, n );
		// Slow on a slope with nothing pressed: it swings to roll down it (nose or tail first), as
		// grip would otherwise hold it there.
		if ( n[ 2 ] < 0.95 && ! throttle && length( car.v ) < CAR.hold ) {

			const down = level( [ 0, 0, - 1 ], n );
			const toward = dot( car.f, down ) >= 0 ? down : scale( down, - 1 );
			car.f = unit( add( car.f, scale( toward, 4 * h ) ) );

		}
		const side = cross( car.f, car.u );
		let forward = dot( car.v, car.f );
		let across = dot( car.v, side );
		const up = dot( car.v, n );
		// Turning: quicker slow, gentler fast; backwards the other way.
		const speed = Math.abs( forward );
		const rate = ( CAR.turn + ( CAR.turnFast - CAR.turn ) * Math.min( 1, speed / CAR.boostTop ) ) * Math.min( 1, speed / 3 + 0.25 );
		const yaw = - steer * rate * h * ( forward < - 0.5 ? - 1 : 1 );
		car.f = turn( car.f, n, yaw );
		// The pedals and the boost.
		const top = car.boosting ? CAR.boostTop : CAR.top;
		if ( car.boosting ) forward = Math.min( CAR.boostTop, forward + CAR.boostAccel * h );
		else if ( throttle > 0 ) forward = forward < top ? Math.min( top, forward + CAR.accel * throttle * h ) : forward - CAR.coast * h;
		else if ( throttle < 0 ) forward = forward > 0 ? Math.max( 0, forward - CAR.brake * h ) : Math.max( - CAR.reverse, forward - CAR.accel * 0.7 * h );
		else forward = Math.abs( forward ) <= CAR.coast * h ? 0 : forward - Math.sign( forward ) * CAR.coast * h;
		// Grip: sideways speed goes (slowly with the handbrake on: a slide).
		across *= Math.exp( - ( input.slide ? CAR.slide : CAR.grip ) * h );
		const newSide = cross( car.f, car.u );
		car.v = add( add( scale( car.f, forward ), scale( newSide, across ) ), scale( n, up ) );
		// Gravity, and pressed onto what it's on: overhead (the ceiling, its bends), as much more as
		// gravity pulls it off, so it holds there as on the floor while it's going (slow, it's let go,
		// above).
		car.v = add( car.v, scale( add( g, scale( n, - ARENA.gravity * ( CAR.stick + Math.max( 0, - n[ 2 ] ) ) ) ), h ) );
		if ( jumpNow ) {

			car.v = add( car.v, scale( n, CAR.jump ) );
			car.grounded = false;
			car.air = 0;
			car.jumps = 1;

		}

	} else {

		car.air += h;
		car.v = add( car.v, scale( g, h ) );
		if ( car.boosting ) car.v = add( car.v, scale( car.f, CAR.boostAccel * h ) );
		// Turned in the air: pitch about its side, yaw about its up, roll about its nose.
		const side = cross( car.f, car.u );
		const pitch = ( input.pitch ?? 0 ) * CAR.airPitch * h;
		const yaw = - steer * CAR.airYaw * h;
		const roll = ( input.roll ?? 0 ) * CAR.airRoll * h;
		[ car.f, car.u ] = [ turn( car.f, side, pitch ), turn( car.u, side, pitch ) ];
		car.f = turn( car.f, car.u, yaw );
		car.u = turn( car.u, car.f, roll );
		car.f = unit( car.f );
		car.u = unit( sub( car.u, scale( car.f, dot( car.u, car.f ) ) ) );
		// Jumped once and still near the start of it: a second jump, or (a way held) a dodge.
		if ( jumpNow && car.jumps === 1 && car.air < CAR.jumpWindow ) {

			car.jumps = 2;
			const way = add( scale( car.f, throttle ), scale( cross( car.f, car.u ), steer ) );
			if ( length( way ) > 0.3 ) {

				const along = unit( sub( way, scale( car.u, dot( way, car.u ) ) ) );
				car.v = add( car.v, scale( along, CAR.dodge ) );
				// (Its spin's for the look only: dodge { axis (the car's own), t }.)
				car.dodge = { forward: throttle, right: steer, t: 0 };

			} else {

				car.v = add( car.v, scale( car.u, CAR.doubleJump ) );

			}

		}
		if ( car.dodge ) {

			car.dodge.t += h;
			if ( car.dodge.t > 0.55 ) car.dodge = null;

		}

	}
	car.p = add( car.p, scale( car.v, h ) );
	// Against the surface: on it (or landing on it), its speed into it gone.
	const d = depth( car.p );
	if ( d < 0 || ( car.grounded && d < 0.4 && dot( car.v, inward( car.p ) ) < 0.6 ) ) {

		const n = inward( car.p );
		const was = car.grounded;
		car.p = add( car.p, scale( n, - d ) );
		const into = dot( car.v, n );
		if ( into < 0 ) car.v = sub( car.v, scale( n, into ) );
		if ( ! was ) {

			// Landed: on its wheels, whichever way it came down (an arcade car), its nose kept.
			car.f = level( dot( car.f, n ) > 0.95 ? car.u : car.f, n );
			car.u = n;
			car.dodge = null;

		}
		car.grounded = true;
		car.jumps = 0;
		car.air = 0;

	} else if ( car.grounded ) {

		car.grounded = false;
		car.air = 0;
		car.jumps = 1;

	}
	const speed = length( car.v );
	if ( speed > CAR.boostTop * 1.3 ) car.v = scale( car.v, CAR.boostTop * 1.3 / speed );

}

// --- the ball --------------------------------------------------------------------------------

export function newBall( at = [ 0, 0, BALL.radius ] ) {

	return { p: [ ...at ], v: [ 0, 0, 0 ], grounded: true };

}

export function stepBall( ball, dt ) {

	const steps = Math.max( 1, Math.ceil( dt * 120 ) );
	const h = dt / steps;
	for ( let i = 0; i < steps; i ++ ) {

		ball.v[ 2 ] -= ARENA.gravity * h;
		ball.v = scale( ball.v, Math.max( 0, 1 - BALL.drag * h ) );
		ball.p = add( ball.p, scale( ball.v, h ) );
		const n = keepIn( ball.p, BALL.radius );
		ball.grounded = false;
		if ( n ) {

			const into = dot( ball.v, n );
			if ( into < 0 ) {

				// Bounced off it (a gentle one only rolls on: no endless small hops).
				const back = into < - 1.5 ? BALL.bounce : 0;
				ball.v = sub( ball.v, scale( n, ( 1 + back ) * into ) );

			}
			// Rolling along it.
			const along = sub( ball.v, scale( n, dot( ball.v, n ) ) );
			ball.v = sub( ball.v, scale( along, 1 - Math.exp( - BALL.roll * h ) ) );
			ball.grounded = n[ 2 ] > 0.5;
			if ( ball.grounded && length( ball.v ) < 0.05 ) ball.v = [ 0, 0, 0 ];

		}

	}
	const speed = length( ball.v );
	if ( speed > BALL.most ) ball.v = scale( ball.v, BALL.most / speed );

}

// Which goal the ball's all the way into (1 ahead, -1 behind), or 0.
export function goalIn( ball ) {

	const [ x, y, z ] = ball.p;
	if ( Math.abs( y ) < LINE + BALL.radius || Math.abs( x ) > GOAL.width / 2 || z > GOAL.high ) return 0;
	return Math.sign( y );

}

// Whether p (on the floor, or anywhere) is in the arena: in the hall or a goal's box.
export function inArena( p ) {

	return depth( p ) > 0;

}

// --- the car meeting the ball ----------------------------------------------------------------

// The car (its body: a capsule along its nose, CAR.middle up from its wheels) against the ball:
// pushed clear, and sent off. Returns null, or { speed (m/s into the ball), carSlow }.
export function hit( ball, car ) {

	// (Its size: the car's own, `size` { middle, half, radius }, or CAR's.)
	const size = car.size ?? CAR;
	const middle = add( car.p, scale( car.u, size.middle ) );
	const along = Math.max( - size.half, Math.min( size.half, dot( sub( ball.p, middle ), car.f ) ) );
	const near = add( middle, scale( car.f, along ) );
	const off = sub( ball.p, near );
	const gap = length( off );
	const reach = BALL.radius + size.radius;
	if ( gap >= reach ) return null;
	const m = unit( off, car.f );
	ball.p = add( near, scale( m, reach + 0.01 ) );
	const into = dot( sub( car.v, ball.v ), m );
	if ( into <= 0 ) return { speed: 0, carSlow: 0 };
	// The way it goes: the touch's line along what the car's on, turned toward the car's nose the
	// squarer it's hit, and only HIT.rise as steeply up off it (the ball meets the car low on
	// itself, so the line alone points well up: Tom, Dec 18, "should hit forward").
	const up = dot( m, car.u );
	const flat = sub( m, scale( car.u, up ) );
	const facing = Math.max( 0, dot( unit( flat, car.f ), car.f ) );
	const toward = forwardOf( car ) < - 0.5 ? scale( car.f, - 1 ) : car.f;
	const ground = unit( add( scale( unit( flat, toward ), 1 - HIT.steer * facing ), scale( toward, HIT.steer * facing ) ), toward );
	const way = unit( add( scale( ground, Math.sqrt( Math.max( 0, 1 - up * up ) ) ), scale( car.u, up * HIT.rise ) ), ground );
	ball.v = add( ball.v, scale( way, into * ( 1 + HIT.bounce ) + HIT.kick ) );
	const carSlow = into * HIT.slow;
	car.v = sub( car.v, scale( m, carSlow ) );
	return { speed: into, carSlow };

}

const forwardOf = car => dot( car.v, car.f );

// Where the car and ball go for a kickoff: the ball in the middle, the car `back` m behind it
// (toward the goal behind), facing it.
export function kickoff( back = 40 ) {

	return { ball: newBall( [ 0, 0, BALL.radius + 6 ] ), car: newCar( [ 0, - back, 0 ], 0 ) };

}
