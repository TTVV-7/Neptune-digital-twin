import { MathUtils } from 'three';

// How City Drive's cars answer the controls (Driver's `feel`): null everywhere else, where the
// handling stays as it was, since the main game's boards were set on it. Everything here is sums on
// numbers, so scripts/test-drive-feel.mjs can drive it with no browser.
//
// What it's for: city streets are 7 to 15 m wide with a corner every 100 m. The kart handling turned
// at 115°/s at 50 km/h, so a tap of a key threw the car across a lane; let go of the gas, it rolled on
// for half a minute; and the camera hung rigidly behind, jolted by every kerb.
export const CITY_FEEL = {
	// The wheel's travel (shares of full lock a second): `on` is how fast a held key winds it on,
	// standing still and at `fast` m/s, so a tap at speed is a nudge and a hold is a turn; `off` is
	// letting go, and back through the middle to the other lock, always quick. A stick or a pad has
	// eased it already: followed at `stick`.
	steer: { on: [ 9, 4 ], off: 11, stick: 18, fast: 35 },
	// The tyres hold this many g across the car, which is what limits a turn once it's moving, but it
	// always turns at least `least` °/s (at full boost there's still a way round a bus).
	grip: 2.1,
	least: 22,
	// Off the gas it slows by itself (m/s²), as an engine does, so easing off is enough for most corners.
	coast: 2.4,
	// Steering help: hands off the wheel within `within`° of the street's own way, it straightens up
	// along it at `pull` 1/s, at most `most` °/s, coming in over `after` s; from `from` m/s up.
	help: { within: 16, pull: 1.8, most: 11, after: [ 0.12, 0.5 ], from: 5 },
	// The chase view: turned after the car at `turn` 1/s, `lead`° further into a turn; along with the
	// way it's really going by `slide` of a drift; the car's height followed at `height` 1/s (a kerb is
	// 0.15 m: floated over), the slope of the street at `slope` 1/s by `tilt` of it, and in reverse
	// drawn back and up by `reverse`, to see what's behind.
	camera: { turn: 7, lead: 6, slide: 0.45, height: 7, slope: 3, tilt: 0.7, reverse: 0.35, jump: 1.2 },
};

const GRAVITY = 9.81;
export const wrap = degrees => ( ( degrees % 360 ) + 540 ) % 360 - 180;
// The share of the way to where it's going that `rate` 1/s covers in `dt`, the same at any frame rate.
export const ease = ( rate, dt ) => 1 - Math.exp( - rate * dt );

// The wheel after `dt` s, from `steer` toward `input` (-1..1). analog: from a stick, not a key.
export function windWheel( steer, input, speed, dt, feel, analog = false ) {

	const { on, off, stick, fast } = feel.steer;
	if ( analog ) return steer + ( input - steer ) * ease( stick, dt );
	// Letting go, or coming back from the other side: first to the middle, fast.
	const back = input === 0 || steer * input < 0;
	const rate = back ? off : MathUtils.lerp( on[ 0 ], on[ 1 ], MathUtils.clamp( Math.abs( speed ) / fast, 0, 1 ) );
	const by = rate * dt;
	const target = back ? 0 : input;
	if ( Math.abs( target - steer ) > by ) return steer + Math.sign( target - steer ) * by;
	// Through the middle within the frame: the rest of it goes the other way.
	return back && input !== 0 ? Math.sign( input ) * Math.min( Math.abs( input ), by - Math.abs( steer ) ) : target;

}

// The fastest (°/s) it turns at full lock at `speed` m/s, of the kart handling's own `cap`; nimble: a
// ride's own share of the usual (a truck's less).
export function turnLimit( speed, cap, feel, nimble = 1 ) {

	const held = feel.grip * nimble * GRAVITY / Math.max( 0.1, Math.abs( speed ) ) * MathUtils.RAD2DEG;
	return Math.min( cap, Math.max( feel.least, held ) );

}

// How much (°) the help turns it in `dt` s, `hands` s after the wheel was let go of, `off`° from the
// street's way (the street's less the car's).
export function straighten( off, speed, hands, dt, feel ) {

	const { within, pull, most, after, from } = feel.help;
	if ( speed < from || Math.abs( off ) > within ) return 0;
	const share = MathUtils.smoothstep( hands, ...after );
	// (Weaker toward the edge of what it helps with, so it never grabs as it comes into reach.)
	const reach = 1 - MathUtils.smoothstep( Math.abs( off ), within * 0.6, within );
	return MathUtils.clamp( off * pull, - most, most ) * share * reach * dt;

}

// The gas or brake asked for (0..1): a key is all of it, a trigger (or a pedal) its own share.
export const pedal = ( key, share = 0 ) => key ? 1 : share > 0.04 ? Math.min( 1, share ) : 0;
