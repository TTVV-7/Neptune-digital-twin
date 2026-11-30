// The far worlds' ground (World Drive's Moon, Mars, Vesta and Ceres: worlds.js's `surface`), and
// what it does to how a vehicle handles there (drive.js's kartSteer and crash): loose dust, so it
// runs wide and, steered hard for long at speed, its tail swings out and has to be caught by
// steering into the slide; and a hit sends it skating and spinning along the ground. The Earth has
// no surface, and nothing here touches it. Plain rules, importing nothing that needs a browser, so
// they're tested in node on their own (scripts/test-drive-surface.mjs). Its why:
// docs/superpowers/specs/2026-11-30-far-world-driving-feel-design.md.

// The least a ride's grip (handling.grip, 1/s: how fast the way it travels comes round to the way
// it points) goes down to on any surface, so the hovercraft (1.4 of its own) stays drivable.
export const GRIP_FLOOR = 1.2;

// Oversteer (in degrees the vehicle points further round than it travels, on top of what its grip
// leaves): it builds only from steering held longer than `after` s at over `from` of the ride's top
// speed, at `build` °/s times the surface's `oversteer`, to `most`°. Steering against it (into the
// slide) takes it off at `recover` °/s; letting go of the steering, at `fade` °/s. So tapping the
// steering is how a far world's corner is driven smoothly, and a long hold at speed loses the tail.
export const OVERSTEER = { after: 0.5, from: 0.4, most: 30, build: 40, recover: 120, fade: 25 };

// A hit on a far world sets the vehicle spinning about the upright at `per` rad/s for each m/s it
// went into what it hit, times how far off its middle the hit was (−1 its left corner, 1 its right),
// at most `most` rad/s, slowing by `decay` rad/s each second.
export const HIT_SPIN = { per: 0.25, most: 4, decay: 1.5 };

// `handling` on `surface`: the same object with no surface (the Earth); on one, a copy whose grip
// is the surface's share of the ride's own, never under GRIP_FLOOR.
export function surfaceHandling( handling, surface ) {

	if ( ! surface ) return handling;
	return { ...handling, grip: Math.max( GRIP_FLOOR, handling.grip * surface.grip ) };

}

// One step of oversteer: `state` { held: s the steering has been held at speed, extra: signed °,
// + the tail out to the right (it points further right than it travels) }, `steer` −1, 0 or 1 (the
// keys: drive.js's steerInput), `speedShare` its speed over the ride's top speed. A new state.
export function oversteer( state, { steer, speedShare, dt, surface } ) {

	if ( ! surface ) return { held: 0, extra: 0 };
	const active = steer !== 0 && speedShare >= OVERSTEER.from;
	const held = active ? state.held + dt : 0;
	let { extra } = state;
	const toward = ( value, rate ) => Math.sign( value ) * Math.max( 0, Math.abs( value ) - rate * dt );
	if ( extra !== 0 && steer !== 0 && Math.sign( steer ) !== Math.sign( extra ) ) {

		// Steering into the slide catches it, back to straight but not past it.
		extra = toward( extra, OVERSTEER.recover );

	} else if ( active && held > OVERSTEER.after ) {

		extra = Math.max( - OVERSTEER.most, Math.min( OVERSTEER.most, extra + Math.sign( steer ) * OVERSTEER.build * surface.oversteer * dt ) );

	} else if ( ! active ) {

		extra = toward( extra, OVERSTEER.fade );

	}

	return { held, extra: extra === 0 ? 0 : extra };

}

// The spin (rad/s about the upright, + turning it right) a hit `into` m/s, `offCentre` (−1..1) off
// the middle of the vehicle's front, sets going.
export function spinFromHit( into, offCentre ) {

	const spin = into * HIT_SPIN.per * offCentre;
	return Math.max( - HIT_SPIN.most, Math.min( HIT_SPIN.most, spin ) ) + 0;

}
