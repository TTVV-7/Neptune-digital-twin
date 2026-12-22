// The sums behind walking as a third-person game does it (on-foot.js's `follow`): which way is
// "forward" from where the camera looks, how fast the body turns to it, how fast a push of the stick
// walks, the camera easing round behind, a jump asked for a moment early or late, and the feet's
// stride. Kept apart from the scene, so scripts/test-foot-follow.mjs can check them in node.
//
// Headings are degrees clockwise from north, as everywhere in World Drive.

const RAD = 180 / Math.PI;
const clamp = ( v, low, high ) => Math.min( high, Math.max( low, v ) );
const ramp = ( v, from, to ) => clamp( ( v - from ) / ( to - from ), 0, 1 );
const mix = ( a, b, k ) => a + ( b - a ) * k;

export const FOLLOW = {
	// m/s: a gentle push of the stick to a firm one, the jog a key gives, and Shift. A 100 m block
	// takes half a minute jogged and a quarter of one run.
	stroll: 0.9, walk: 1.7, jog: 3.2, run: 6.5,
	// How fast (m/s²) it gets going, stops, and turns its run to a new way (the ground's grip); and in
	// the air, where a jump mostly keeps the way it had.
	start: 22, stop: 26, grip: 60, air: 8,
	// How fast (°/s) the body comes round from a stop, running, in the air, and flying on the jetpack;
	// and how soon it eases off as it gets there (a second's share).
	turn: 720, turnRun: 430, turnAir: 380, turnFly: 190, settle: 16,
	// How long (s) a jump pressed before landing is kept, and one is still allowed off an edge.
	buffer: 0.12, coyote: 0.1,
	// How fast (m/s) it has to be running for a wall to be vaulted or run along without asking.
	parkour: 4.5,
	// The camera coming round behind (°/s at most), how long (s) it leaves a view you turned yourself,
	// and how long it takes to get going after that.
	swing: 28, wait: 1.5, ease: 0.8,
};

// An angle as the shortest way round: -180 to 180.
export const shortest = deg => ( ( deg + 180 ) % 360 + 360 ) % 360 - 180;

// The way (a heading) that ( x right, y forward ) means, seen by a camera looking along `yaw`.
export const wayOf = ( yaw, x, y ) => ( ( yaw + Math.atan2( x, y ) * RAD ) % 360 + 360 ) % 360;

// `heading` turned toward `want` the shortest way, at most `rate` °/s, slowing as it gets there.
export function turnToward( heading, want, rate, dt ) {

	const off = shortest( want - heading );
	const most = rate * dt;
	const eased = off * ( 1 - Math.exp( - dt * FOLLOW.settle ) );
	return ( ( heading + clamp( eased, - most, most ) ) % 360 + 360 ) % 360;

}

export const turnRate = speed => mix( FOLLOW.turn, FOLLOW.turnRun, ramp( speed, FOLLOW.jog, FOLLOW.run ) );

// How much of its pace it takes while still facing `off` ° away from where it's going: next to none
// facing backwards, so it turns on the spot and sets off rather than walking a loop.
export const paceFacing = off => clamp( ( Math.cos( off / RAD ) + 0.25 ) / 1.25, 0.12, 1 );

// m/s for a push of a stick (0 to 1): strolling, walking, and by most of the way over, jogging.
export function paceOf( push ) {

	if ( push < 0.12 ) return 0;
	return push < 0.5 ? mix( FOLLOW.stroll, FOLLOW.walk, ramp( push, 0.12, 0.5 ) ) : mix( FOLLOW.walk, FOLLOW.jog, ramp( push, 0.5, 0.85 ) );

}

// What's pushed, all together: the keys (all or nothing), the touch stick and a gamepad's.
export function pushOf( ...sticks ) {

	let x = 0, y = 0;
	for ( const s of sticks ) {

		x += s.x;
		y += s.y;

	}

	const l = Math.hypot( x, y );
	return l > 1 ? { x: x / l, y: y / l, push: 1 } : { x, y, push: l };

}

// How fast (°/s) the camera comes round behind, going `off` ° from the way it looks: most for
// straight sideways, nothing straight ahead, and nothing coming toward it (it would swing right
// round you). `idle`: seconds since you last turned it yourself.
export function swingBehind( off, idle ) {

	const ahead = 1 - ramp( Math.abs( off ), 100, 130 );
	return FOLLOW.swing * Math.sin( off / RAD ) * ahead * ramp( idle, FOLLOW.wait, FOLLOW.wait + FOLLOW.ease );

}

// How far something easing after a moving point is behind it, a frame on: the point has moved `moved`
// in `dt`. (The sum for a steady move, not just the usual fade, so a frame rate that wavers doesn't
// shake the camera at a run.)
export function trail( behind, moved, rate, dt ) {

	if ( ! ( dt > 0 ) ) return behind;
	const keep = Math.exp( - rate * dt );
	return behind * keep + moved / ( rate * dt ) * ( 1 - keep );

}

// When a jump happens: at once on the ground or just off an edge, and if it's asked for just before
// landing, on landing.
export function createJumpTimer() {

	let asked = 0;
	let ground = 0;
	return {
		ask: () => { asked = FOLLOW.buffer; },
		// Each frame, with whether it stands on something: true if it jumps now.
		update( dt, grounded ) {

			ground = grounded ? FOLLOW.coyote : Math.max( 0, ground - dt );
			const now = asked > 0 && ground > 0;
			if ( now ) this.clear();
			else asked = Math.max( 0, asked - dt );
			return now;

		},
		clear() {

			asked = ground = 0;

		},
	};

}

// The feet at `speed`: `half`, how far each goes in front and behind (m); `stance`, the share of the
// stride it's on the ground, less than half once running (there's a moment with both off it); and
// `rate`, strides a second, from those two: the foot on the ground goes back exactly as fast as the
// body goes on, so it doesn't slide.
export function gaitOf( speed ) {

	const running = ramp( speed, FOLLOW.jog, FOLLOW.run );
	const jogging = ramp( speed, 1.5, FOLLOW.jog );
	const half = speed < 1.5 ? 0.1 + speed * 0.16 : mix( mix( 0.34, 0.42, jogging ), 0.5, running );
	const stance = mix( mix( 0.6, 0.38, jogging ), 0.32, running );
	return { half, stance, rate: speed * stance / ( 2 * half ) };

}

// Where a foot is in its stride (`phase` in radians, standing under the hip at π): { z, up }, z from
// -1 (ahead) to 1 (behind), and up 0 to 1.
export function footAt( phase, stance ) {

	// 0 as it lands ahead, to 1 as it lands again.
	const t = ( ( phase / ( Math.PI * 2 ) - 0.5 + stance / 2 ) % 1 + 1 ) % 1;
	if ( t < stance ) return { z: t / stance * 2 - 1, up: 0 };
	const k = ( t - stance ) / ( 1 - stance );
	return { z: Math.cos( k * Math.PI ), up: Math.sin( k * Math.PI ) };

}
