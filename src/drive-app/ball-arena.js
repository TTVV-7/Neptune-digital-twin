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
// to wall, wall to wall and wall to ceiling. `gravity` (m/s², car and ball): that field's, in
// the same proportion as its size (a fall from the ceiling takes 2.5 s, as there; it was 13 until
// Dec 19, which made every jump hang: Tom, "the speed at which you jump is different").
export const ARENA = { width: 233, length: 292, height: 58, curve: 14, gravity: 18.5 };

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
	// Its pull: `accel` m/s² from a stand, falling away to `accelTop` at its top speed (a quick
	// start, a soft arrival; a flat pull felt like a switch); off the gas it slows by `coast`.
	top: 40, boostTop: 65, accel: 45, accelTop: 4.5, boostAccel: 30, brake: 70, reverse: 28, coast: 14,
	// Its turning: how tightly (1/m: the turn's rate over its speed) at each speed (m/s), so it
	// doesn't turn standing still, turns tightly slow and sweeps wide fast (that field's car's, in
	// proportion). (Until Dec 19 late a flat rate that turned it on the spot.)
	turns: [ [ 0, 0.243 ], [ 14.2, 0.14 ], [ 28.4, 0.083 ], [ 42.6, 0.048 ], [ 49.7, 0.039 ], [ 65.3, 0.031 ] ],
	grip: 9,
	// The power slide (held; Tom, Dec 19: "add like a power slide"): its grip sideways drops to
	// `slide` (1/s), it turns `slideTurn` times as fast, and it keeps going the way it was while
	// its nose comes round; let go, the grip's back and it shoots off the way it points.
	// The grip comes back over a moment (`gripBack`, 1/s), and `carry` of the sideways speed it
	// takes goes into the way the car points (the gas held), so a slide's exit keeps its pace.
	slide: 1.1, slideTurn: 1.25, gripBack: 5, carry: 0.7,
	jump: 8.3, jumpHold: 0.2, jumpLift: 41.5, doubleJump: 8.3, dodge: 14, jumpWindow: 1.5,
	// A dodge flips it once over the way it dodged, in `flip` s (Tom, Dec 19: "it doesn't
	// directionally kind of rotate"): at a steady rate from the first moment, slowing only at the
	// end (it eased in and out at first, in 0.65 s: "forced and clunky"). While it flips, from
	// `flatFrom` to `flatTo` s, it neither climbs nor drops much (`flat`, 1/s: its speed up or
	// down goes), so a dodge is a lunge the way it's pushed, not a hop.
	flip: 1, flatFrom: 0.12, flatTo: 0.6, flat: 9,
	stick: 0.55, hold: 7,
	// Turned in the air: up to these rates (rad/s), got up to at `airPush` (rad/s²) and, let go,
	// dying away at `airDamp` (1/s): with some weight, not on and off like a switch.
	airPitch: 4.2, airYaw: 3.2, airRoll: 5, airPush: [ 13, 10, 26 ], airDamp: [ 4.5, 3.5, 7 ],
	middle: 0.8, half: 1.7, radius: 1.2,
	// Its steering eases in and out (1/s) rather than snapping hard over (Tom, Dec 19: "it's not
	// smooth").
	steerEase: 11,
	// Its boost tank: `tank` full, burnt `burn` a second while it boosts, `start` in it at every
	// kickoff, and filled only from the pads on the floor (PAD, below; since 2026-12-22, Tom: "the
	// boost pads are obviously different". Until then there were none: it filled itself and from
	// hits on the ball).
	tank: 100, burn: 30, start: 34,
};

// The boost pads on the floor: a small one gives `small` and is back in `smallWait` s, a big one
// fills the tank and is back in `bigWait` s; taken by a car within `reach` (m, along the floor)
// and under `high` m up, whose tank isn't full. Where they are (`at`: [ x, y, big? ]) is our own
// layout: a big one in each corner and at each end of the halfway line, small ones between.
export const PAD = { small: 12, smallWait: 4, big: 100, bigWait: 10, reach: 4, bigReach: 6, high: 4 };
const quarter = [ [ 0, 32 ], [ 0, 82 ], [ 0, 126 ], [ 36, 56 ], [ 70, 26 ], [ 42, 0 ], [ 60, 96 ], [ 100, 62 ], [ 32, 128 ], [ 74, 124 ], [ 102, 0, true ], [ 92, 122, true ] ];
export const PADS = quarter.flatMap( ( [ x, y, big = false ] ) => {

	const all = [];
	for ( const sx of x ? [ 1, - 1 ] : [ 1 ] ) for ( const sy of y ? [ 1, - 1 ] : [ 1 ] ) all.push( { x: x * sx, y: y * sy, big } );
	return all;

} );

// The pads as a match has them: each { x, y, big, wait (s until it's back; 0: there) }.
export const newPads = () => PADS.map( pad => ( { ...pad, wait: 0 } ) );

// `h` s on for the pads, and the car over them: what it took goes in its tank. Returns the pad
// taken just now (or null).
export function stepPads( pads, car, h ) {

	let taken = null;
	for ( const pad of pads ) {

		if ( pad.wait > 0 ) {

			pad.wait = Math.max( 0, pad.wait - h );
			continue;

		}
		if ( ! car || car.tank >= CAR.tank || car.p[ 2 ] > PAD.high ) continue;
		if ( Math.hypot( car.p[ 0 ] - pad.x, car.p[ 1 ] - pad.y ) > ( pad.big ? PAD.bigReach : PAD.reach ) ) continue;
		car.tank = Math.min( CAR.tank, car.tank + ( pad.big ? PAD.big : PAD.small ) );
		pad.wait = pad.big ? PAD.bigWait : PAD.smallWait;
		taken = pad;

	}
	return taken;

}
// A jump (Tom, Dec 19: "that double pop"): a tap's a small pop (`jump` m/s off what it's on), held
// it lifts on for `jumpHold` s (`jumpLift` m/s² more); in the air a second press pops it again
// (`doubleJump`), or with a way held dodges that way.

// The ball, in here: its bounce off the walls (share of the speed into them), rolling and air drag
// (1/s), and how a car's hit sends it (see hit).
export const BALL = { radius: 2.6, bounce: 0.6, roll: 0.25, drag: 0.02, most: 90 };
// (`rise`: how steeply up off what the car's on the ball goes, of the touch's own line, hit from
// the air; `roll`: the same hit with the car's wheels down, far less: driven into, the ball goes
// on along the floor with a small hop, not up over the car. Tom, Dec 19: "it bounces up for
// some reason".)
export const HIT = { bounce: 0.5, kick: 3, steer: 0.55, rise: 0.65, roll: 0.16, slow: 0.12 };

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
		grounded: true, air: 0, jumps: 0, dodge: null, boosting: false, wasJump: false, sliding: false,
		// Its steering as it is now (eased after the stick), its boost tank, how long since it last
		// boosted (s), run dry with the boost still held, and how long its jump's lift has left (s).
		steer: 0, tank: CAR.tank, rest: 0, dry: false, lift: 0,
		// How fast it's turning in the air (rad/s: pitch, yaw, roll), and after a flip cut short by
		// a landing, how long its model takes its time settling (s).
		spin: [ 0, 0, 0 ], settle: 0,
		// A pop just now, for its sound (ball-roll.js takes it): 1 a jump, 2 a second one, 3 a dodge.
		pop: 0,
	};

}

// The car's frame of `n` (its up) with its nose as near `f` as it can be.
function level( f, n ) {

	const along = sub( f, scale( n, dot( f, n ) ) );
	return unit( along, unit( cross( n, [ 1, 0, 0 ] ), [ 0, 1, 0 ] ) );

}

// How tightly it turns (1/m) at a speed (m/s): CAR.turns, joined up.
function tightness( speed ) {

	const { turns } = CAR;
	for ( let i = 1; i < turns.length; i ++ ) {

		if ( speed <= turns[ i ][ 0 ] ) {

			const [ [ a, ka ], [ b, kb ] ] = [ turns[ i - 1 ], turns[ i ] ];
			return ka + ( kb - ka ) * ( speed - a ) / ( b - a );

		}

	}
	return turns[ turns.length - 1 ][ 1 ];

}

// Its pull (m/s²) at a speed: all of it from a stand, little left near its top speed.
const pull = speed => CAR.accel + ( CAR.accelTop - CAR.accel ) * Math.min( 1, Math.max( 0, speed ) / CAR.top );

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
	const stick = input.steer ?? 0;
	car.steer = ( car.steer ?? 0 ) + ( stick - ( car.steer ?? 0 ) ) * ( 1 - Math.exp( - CAR.steerEase * h ) );
	if ( Math.abs( car.steer - stick ) < 0.005 ) car.steer = stick;
	const steer = car.steer;
	const jumpNow = !! input.jump && ! car.wasJump && first;
	if ( first ) car.wasJump = !! input.jump;
	// The boost: while it's held and there's some in the tank (run dry, not again till it's let go).
	car.tank ??= CAR.tank;
	if ( ! input.boost ) car.dry = false;
	car.boosting = !! input.boost && ! car.dry && car.tank > 0;
	if ( car.boosting ) {

		car.tank = Math.max( 0, car.tank - CAR.burn * h );
		if ( car.tank === 0 ) car.dry = true;

	}
	if ( car.settle > 0 ) car.settle -= h;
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
		const sliding = !! input.slide;
		car.sliding = sliding && length( car.v ) > 4;
		const side = cross( car.f, car.u );
		let forward = dot( car.v, car.f );
		let across = dot( car.v, side );
		const up = dot( car.v, n );
		// Turning: quicker slow, gentler fast; backwards the other way.
		const speed = sliding ? Math.hypot( forward, across ) : Math.abs( forward );
		const rate = speed * tightness( speed ) * ( sliding ? CAR.slideTurn : 1 );
		const yaw = - steer * rate * h * ( forward < - 0.5 ? - 1 : 1 );
		car.f = turn( car.f, n, yaw );
		// (Sliding, it keeps going the way it was: its speed's split along its nose as that is now.)
		if ( sliding ) {

			forward = dot( car.v, car.f );
			across = dot( car.v, cross( car.f, car.u ) );

		}
		// The pedals and the boost.
		const top = car.boosting ? CAR.boostTop : CAR.top;
		if ( car.boosting ) forward = Math.min( CAR.boostTop, forward + CAR.boostAccel * h );
		else if ( throttle > 0 ) forward = forward < 0 ? Math.min( 0, forward + CAR.brake * h ) : forward < top ? Math.min( top, forward + pull( forward ) * throttle * h ) : forward - CAR.coast * h;
		else if ( throttle < 0 ) forward = forward > 0 ? Math.max( 0, forward - CAR.brake * h ) : Math.max( - CAR.reverse, forward - pull( - forward * CAR.top / CAR.reverse ) * 0.7 * h );
		else {

			// (Off the gas it slows; on a slope far less, so it's never held there: it rolls down.)
			const coast = CAR.coast * ( n[ 2 ] > 0.95 ? 1 : 0.25 );
			forward = Math.abs( forward ) <= coast * h ? 0 : forward - Math.sign( forward ) * coast * h;

		}
		// Grip: sideways speed goes (slowly with the handbrake on: a slide).
		car.grip = sliding ? CAR.slide : Math.min( CAR.grip, ( car.grip ?? CAR.grip ) + ( CAR.grip - CAR.slide ) * CAR.gripBack * h );
		const kept = across * Math.exp( - car.grip * h );
		if ( throttle > 0 && forward > 0 ) forward = Math.min( Math.max( forward, top ), forward + Math.abs( across - kept ) * CAR.carry );
		across = kept;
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
			car.lift = CAR.jumpHold;
			car.pop = 1;

		}

	} else {

		car.sliding = false;
		car.air += h;
		car.v = add( car.v, scale( g, h ) );
		// Its jump held: lifted on for a moment (the way it jumped: its up).
		if ( car.lift > 0 ) {

			if ( input.jump && car.jumps === 1 ) {

				car.v = add( car.v, scale( car.u, CAR.jumpLift * Math.min( h, car.lift ) ) );
				car.lift -= h;

			} else car.lift = 0;

		}
		if ( car.boosting ) car.v = add( car.v, scale( car.f, CAR.boostAccel * h ) );
		// Turned in the air: pitch about its side, yaw about its up, roll about its nose; each
		// spun up toward what's asked, and dying away let go. (Not while it's flipping over in a
		// dodge: that's its turn then.)
		const side = cross( car.f, car.u );
		const asked = car.dodge ? [ 0, 0, 0 ] : [ ( input.pitch ?? 0 ) * CAR.airPitch, - stick * CAR.airYaw, ( input.roll ?? 0 ) * CAR.airRoll ];
		car.spin ??= [ 0, 0, 0 ];
		for ( let i = 0; i < 3; i ++ ) {

			if ( car.dodge ) car.spin[ i ] = 0;
			else if ( asked[ i ] ) car.spin[ i ] += Math.max( - CAR.airPush[ i ] * h, Math.min( CAR.airPush[ i ] * h, asked[ i ] - car.spin[ i ] ) );
			else car.spin[ i ] *= Math.exp( - CAR.airDamp[ i ] * h );

		}
		const [ pitch, yaw, roll ] = car.spin.map( rate => rate * h );
		[ car.f, car.u ] = [ turn( car.f, side, pitch ), turn( car.u, side, pitch ) ];
		car.f = turn( car.f, car.u, yaw );
		car.u = turn( car.u, car.f, roll );
		car.f = unit( car.f );
		car.u = unit( sub( car.u, scale( car.f, dot( car.u, car.f ) ) ) );
		// Jumped once and still near the start of it: a second jump, or (a way held) a dodge.
		if ( jumpNow && car.jumps === 1 && car.air < CAR.jumpWindow ) {

			car.jumps = 2;
			car.lift = 0;
			const way = add( scale( car.f, throttle ), scale( cross( car.f, car.u ), stick ) );
			if ( length( way ) > 0.3 ) {

				const along = unit( sub( way, scale( car.u, dot( way, car.u ) ) ) );
				car.v = add( car.v, scale( along, CAR.dodge ) );
				// (Its flip's for the look only, see flipped: dodge { forward, right (the way), t }.)
				const size = Math.hypot( throttle, stick );
				car.dodge = { forward: throttle / size, right: stick / size, t: 0 };
				car.pop = 3;

			} else {

				// (A pop, whatever it was doing: any fall it had is stopped first, so the second one
				// always kicks.)
				const falling = dot( car.v, car.u );
				if ( falling < 0 ) car.v = sub( car.v, scale( car.u, falling ) );
				car.v = add( car.v, scale( car.u, CAR.doubleJump ) );
				car.pop = 2;

			}

		}
		// A flip cancel: the other way held (back in a front flip, forward in a back flip) stops it
		// turning where it is, and the car's as it was shown (half way: on its roof, nose behind),
		// to be turned in the air from there; what the dodge gave its speed stays. (Tom, Dec 22.)
		if ( car.dodge && car.dodge.t > 0.08 && throttle * car.dodge.forward < - 0.5 ) {

			const shown = flipped( car );
			Object.assign( car, { f: shown.f, u: shown.u, p: shown.p, dodge: null, spin: [ 0, 0, 0 ], cancelled: true } );

		}
		if ( car.dodge ) {

			car.dodge.t += h;
			// (A lunge: its climb or fall held back while the flip's at its height.)
			if ( car.dodge.t > CAR.flatFrom && car.dodge.t < CAR.flatTo ) car.v[ 2 ] *= Math.exp( - CAR.flat * h );
			if ( car.dodge.t > CAR.flip ) car.dodge = null;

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
			// (A flip cut short: its model's let down onto its wheels a little slower.)
			car.settle = car.dodge ? 0.35 : 0;
			car.dodge = null;
			car.spin = [ 0, 0, 0 ];

		}
		car.grounded = true;
		car.jumps = 0;
		car.air = 0;
		car.lift = 0;

	} else if ( car.grounded ) {

		car.grounded = false;
		car.air = 0;
		car.jumps = 1;

	}
	const speed = length( car.v );
	if ( speed > CAR.boostTop * 1.3 ) car.v = scale( car.v, CAR.boostTop * 1.3 / speed );

}

// The car as it's shown: its nose, up and place ({ f, u, p }), flipped over the way it dodged while a
// dodge lasts (forward: nose down and over; to the right: rolled over to the right), once round,
// starting and ending as it is.
export function flipped( car ) {

	if ( ! car.dodge ) return { f: car.f, u: car.u, p: car.p };
	const k = Math.min( 1, car.dodge.t / CAR.flip );
	const angle = Math.PI * 2 * ( 1 - ( 1 - k ) ** 1.3 );
	const side = cross( car.f, car.u );
	const axis = unit( add( scale( side, - car.dodge.forward ), scale( car.f, car.dodge.right ) ), car.f );
	// (Over its own middle, not its wheels: flipping low over the floor, it doesn't dip into it.)
	const middle = ( car.size ?? CAR ).middle;
	const u = turn( car.u, axis, angle );
	return { f: turn( car.f, axis, angle ), u, p: add( car.p, scale( sub( car.u, u ), middle ) ) };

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

				// (How hard it met it, for its sound: ball-roll.js takes it and puts it back to 0.)
				ball.knock = Math.max( ball.knock ?? 0, - into );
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

// Which goal the ball's going into by itself in the next `within` s (1 ahead, -1 behind), or 0:
// a touch that sends it there is a shot, one that stops it a save.
export function headedFor( ball, within = 2.2 ) {

	const ghost = { p: [ ...ball.p ], v: [ ...ball.v ] };
	for ( let t = 0; t < within; t += 0.05 ) {

		stepBall( ghost, 0.05 );
		const end = goalIn( ghost );
		if ( end ) return end;

	}
	return 0;

}

// Where a ball in the air comes down: { x, y, wait (s) }, or null (it's on the floor, or hardly
// off it).
export function landing( ball ) {

	if ( ball.p[ 2 ] < BALL.radius * 2 && ball.v[ 2 ] < 6 ) return null;
	const ghost = { p: [ ...ball.p ], v: [ ...ball.v ] };
	for ( let t = 0.05; t < 4; t += 0.05 ) {

		stepBall( ghost, 0.05 );
		if ( ghost.p[ 2 ] < BALL.radius + 0.4 ) return { x: ghost.p[ 0 ], y: ghost.p[ 1 ], wait: t };

	}
	return null;

}

// A goal's blast at `from`: a car within BLAST.reach m is thrown away from it and up, harder the
// nearer it is.
export const BLAST = { reach: 75, push: 34, lift: 15 };
export function blast( car, from ) {

	const off = sub( car.p, from );
	off[ 2 ] = 0;
	const k = 1 - length( off ) / BLAST.reach;
	if ( k <= 0 ) return;
	car.v = add( car.v, add( scale( unit( off, [ 0, - 1, 0 ] ), BLAST.push * k ), [ 0, 0, BLAST.lift * k ] ) );
	car.p = add( car.p, scale( car.u, 0.4 ) );
	Object.assign( car, { grounded: false, air: 0, jumps: 1, lift: 0 } );

}

// Whether p (on the floor, or anywhere) is in the arena: in the hall or a goal's box.
export function inArena( p ) {

	return depth( p ) > 0;

}

// --- the car meeting the ball ----------------------------------------------------------------

// The car (its body: a capsule along its nose, CAR.middle up from its wheels) against the ball:
// pushed clear, and sent off. Returns null, or { speed (m/s into the ball), carSlow, at (where they
// met) }. `assist` (your car's only: ball-match.js's ASSIST) helps your aim: a hit already going
// within `within` radians of a goal is turned `pull` of the way to it. `end`: the goal it helps
// toward (1 ahead, -1 behind; 0: whichever it's going to).
export function hit( ball, car, { assist = null, end = 0 } = {} ) {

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
	const at = add( near, scale( m, size.radius ) );
	if ( into <= 0 ) return { speed: 0, carSlow: 0, at };
	// The way it goes: the touch's line along what the car's on, turned toward the car's nose the
	// squarer it's hit, and only HIT.rise as steeply up off it (the ball meets the car low on
	// itself, so the line alone points well up: Tom, Dec 18, "should hit forward").
	const up = dot( m, car.u );
	const flat = sub( m, scale( car.u, up ) );
	const facing = Math.max( 0, dot( unit( flat, car.f ), car.f ) );
	const toward = forwardOf( car ) < - 0.5 ? scale( car.f, - 1 ) : car.f;
	let ground = unit( add( scale( unit( flat, toward ), 1 - HIT.steer * facing ), scale( toward, HIT.steer * facing ) ), toward );
	if ( assist && car.u[ 2 ] > 0.7 ) ground = aimed( ground, ball.p, assist, end );
	const way = unit( add( scale( ground, Math.sqrt( Math.max( 0, 1 - up * up ) ) ), scale( car.u, up * ( car.grounded ? HIT.roll : HIT.rise ) ) ), ground );
	ball.v = add( ball.v, scale( way, into * ( 1 + HIT.bounce ) + HIT.kick ) );
	const carSlow = into * HIT.slow;
	car.v = sub( car.v, scale( m, carSlow ) );
	return { speed: into, carSlow, at };

}

// A hit's way along the floor from `p`, helped toward the goal at `end` (see hit).
function aimed( way, p, { within, pull }, end ) {

	const side = end || Math.sign( way[ 1 ] );
	const goal = unit( [ - p[ 0 ], side * LINE - p[ 1 ], 0 ], way );
	if ( side * ( LINE * side - p[ 1 ] ) <= 0 || dot( way, goal ) < Math.cos( within ) ) return way;
	return unit( add( scale( way, 1 - pull ), scale( goal, pull ) ), way );

}

const forwardOf = car => dot( car.v, car.f );

// Where the car and ball go for a kickoff: the ball in the middle, the car `back` m behind it
// (toward the goal behind), facing it.
export function kickoff( back = 40 ) {

	return { ball: newBall( [ 0, 0, BALL.radius + 1.5 ] ), car: newCar( [ 0, - back, 0 ], 0 ) };

}

// --- the camera ------------------------------------------------------------------------------

// The camera inside (Tom, Dec 19: "it's ball oriented, but it doesn't flip the camera. Like,
// camera stays in the same view"): always the right way up (the arena's up, whatever the car's on:
// a wall, the ceiling), behind the car on the line from the ball through it (the ball cam; without
// it, behind the way the car's heading), swinging round at `turn` (1/s; `swing` rad/s at most) rather than jumping, never nearer the
// car than `near` m, and never out through the walls (`room` m in from them).
export const CAM = { back: 11, up: 3.6, look: 1.4, room: 1.5, turn: 5, swing: 4.5, near: 7, ease: 8, ahead: 8 };

export function newCamera() {

	return { at: null, yaw: null, way: null, off: null, eye: [ 0, 0, 0 ], look: [ 0, 1, 0 ], up: [ 0, 0, 1 ] };

}

// One frame of it: `target` the ball's place (the ball cam), or null. Sets view.eye, view.look and
// view.up (the arena's frame).
export function stepCamera( view, car, target, dt ) {

	const ease = rate => 1 - Math.exp( - dt * rate );
	const mix = ( a, b, k ) => add( a, scale( sub( b, a ), k ) );
	// (Right with the car: following it a moment behind, how far behind changed with every
	// uneven frame, and the car shook in the view.)
	view.at = [ ...car.p ];
	// The way it faces, along the floor: toward the ball, or the way the car's going (pointing
	// straight up or down, or the ball right over or under it: as it was).
	const toward = target ? sub( target, car.p ) : length( car.v ) > 4 && dot( car.v, car.f ) > 0 ? car.v : car.f;
	const flatLength = Math.hypot( toward[ 0 ], toward[ 1 ] );
	const wantYaw = flatLength > ( target ? 2.5 : 0.3 * length( toward ) ) ? Math.atan2( toward[ 0 ], toward[ 1 ] ) : view.yaw;
	if ( view.yaw == null ) view.yaw = wantYaw ?? Math.atan2( car.f[ 0 ], car.f[ 1 ] );
	else if ( wantYaw != null ) {

		let turn = ( wantYaw - view.yaw ) % ( Math.PI * 2 );
		if ( turn > Math.PI ) turn -= Math.PI * 2;
		if ( turn < - Math.PI ) turn += Math.PI * 2;
		view.yaw += Math.max( - CAM.swing * dt, Math.min( CAM.swing * dt, turn * ease( CAM.turn ) ) );

	}
	const flat = [ Math.sin( view.yaw ), Math.cos( view.yaw ), 0 ];
	// How steeply the ball's up or down from it (eased): the camera drops a little to look up at
	// a high ball, and rises to look down on one below.
	const way = target ? unit( toward, flat ) : flat;
	view.way = view.way ? unit( mix( view.way, way, ease( CAM.ease ) ), flat ) : way;
	const steep = Math.max( - 0.7, Math.min( 0.7, view.way[ 2 ] ) );
	const off = add( scale( flat, - CAM.back ), [ 0, 0, CAM.up - steep * 3 ] );
	// Against a wall (or under the ceiling) there's no room behind: kept in, and still `near` m
	// off the car (slid along the wall, away from it).
	const eye = add( view.at, off );
	keepIn( eye, CAM.room );
	for ( let i = 0; i < 2; i ++ ) {

		const from = sub( eye, view.at );
		const gap = length( from );
		if ( gap >= CAM.near - 0.01 ) break;
		const out = gap > 0.01 ? scale( from, 1 / gap ) : inward( view.at );
		const moved = add( view.at, scale( out, CAM.near ) );
		for ( let j = 0; j < 3; j ++ ) eye[ j ] = moved[ j ];
		keepIn( eye, CAM.room );

	}
	// (Eased, so meeting a wall doesn't jolt it; then kept in for sure.)
	const wantOff = sub( eye, view.at );
	view.off = view.off ? mix( view.off, wantOff, ease( CAM.ease ) ) : wantOff;
	const gap = length( view.off );
	if ( gap < CAM.near && gap > 0.01 ) view.off = scale( view.off, CAM.near / gap );
	view.eye = add( view.at, view.off );
	keepIn( view.eye, CAM.room );
	// It looks past the car toward the ball: the car low in the view, the ball beyond it. (Past
	// the car from wherever it is: squeezed against a wall it's not straight behind, and the car's
	// still in the view.)
	// (Over the car's roof: above it on the floor, below it on the ceiling.)
	view.roof = view.roof == null ? car.u[ 2 ] : view.roof + ( car.u[ 2 ] - view.roof ) * ease( CAM.ease );
	const toCar = unit( sub( add( view.at, [ 0, 0, CAM.look * view.roof ] ), view.eye ), flat );
	let aim = unit( add( scale( toCar, 0.72 ), scale( view.way, 0.28 ) ), toCar );
	if ( dot( aim, toCar ) < 0.96 ) aim = unit( add( scale( toCar, 0.88 ), scale( view.way, 0.12 ) ), toCar );
	view.look = add( view.eye, scale( aim, CAM.back + CAM.ahead ) );
	view.up = [ 0, 0, 1 ];
	return view;

}

// How far (m) to move a car's model in from the surface so none of it shows through: its box
// (`size`'s, about its wheels at `p`, turned `f` and `u`) against the arena. Returns the move
// ([ x, y, z ]; nothing to do: zeros). (The model's turn is eased, and it flips: its wheels' place
// alone doesn't keep its corners in.)
export function clearOf( p, f, u, size = CAR ) {

	const side = cross( f, u );
	const long = size.half + size.radius;
	let worst = 0;
	let at = null;
	for ( const along of [ - long, long ] ) for ( const across of [ - size.radius, size.radius ] ) for ( const high of [ 0, size.middle * 2 ] ) {

		const corner = add( add( add( p, scale( f, along ) ), scale( side, across ) ), scale( u, high ) );
		const d = depth( corner );
		if ( d < worst ) {

			worst = d;
			at = corner;

		}

	}
	return at ? scale( inward( at ), - worst ) : [ 0, 0, 0 ];

}
