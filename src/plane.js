import { AdditiveBlending, CylinderGeometry, Euler, ExtrudeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, Vector3 } from 'three';
import { enuToLocal } from './geo.js';
import { PLANE_TRICKS, countTricks, followLoop, loopGate, loopOffset, noseAngle, planeTricksOf } from './plane-tricks.js';
import { CLIMB_EASE, COURSE_FLOOR, DASH, FLIGHT, HOOP_HEADROOM, climbRate, courseStep, createDashes, energyStep, stallStep } from './plane-flight.js';

// Plane mode (World Drive): T turns the ride into a little plane. Wings swing down from its sides
// with a jet under each, a fin rises at the back and (on a ride whose wheels can, cars.js) the
// wheels fold flat as fans, and it lifts off. T again flies it down and folds it back into a car on
// the ground. It does tricks of its own: Q/E (or , and .) roll it, Z (or /) loops it nose up and
// over and X nose down and under (on a touch screen, the ↺ button is TRICK: tapped, a roll; held with
// UP or DOWN, a loop), scored as the car's tricks are, but bounded (plane-tricks.js), since a plane
// never has to land a trick. B boosts it (PLANE_BOOST: the car's booster and gauge, which its tricks
// top up as a car's do; not in a hoop run, which has its own tank). Nothing else of the car's scoring
// goes with it (no drifts, no challenge runs), and the app keeps it out of the levels' distance. Its run carries on when it's
// down: the points it scored flying are kept.
//
// How fast it may go depends on how high it is (SPEEDS): a crawl just off the ground, for looking
// at a place, and faster the higher it climbs, as the ground below it gets further away. Climbing
// and coming down are quicker the higher it is too (CLIMB).
//
// Never slower than CAR_SHARE times the ride's own top speed, though: a plane's speed even low
// down. T again, flying, drops out of it: the kit folds away, the car falls (as fast as a skydiver,
// DROP, faster head-down with W, its speed across the ground shed quickly) and a parachute opens
// over it in good time before the ground (PARACHUTE), lowering it slowly, steered a little with A/D,
// S spilling air to come down faster, onto its wheels; T while dropping unfolds it again. Within
// DROP.low m of the ground it lands and folds back as it always did.
//
// On a runway (City Drive's airports: the driver's `airfield`, null anywhere else) it stays on its
// wheels instead till it's fast enough to lift off, and lands on them again: see rollOn, and
// airfield-flight.js for its rules.
//
// It's made by the Driver it belongs to (the `plane` option) and drives that Driver's vehicle,
// using its position (east, north, y, heading, speed), its rays and its camera.

const KMH_ = 3.6;
// How long (s) the kit takes to unfold and fold, and how high (m) it lifts as it unfolds.
export const UNFOLD = 0.9;
export const FOLD = 0.7;
const LIFT = 3;
// The lowest it flies over the ground (m), and the highest (m over the ground).
const CLEARANCE = 0.8;
const CEILING = 12000;
// On a world too small for that (WORLDS' `plane`: Phobos's, 26 km long), its own ceiling (m over the
// ground) and top speed (km/h) instead: the driver's planeCeiling and planeTop (main.js).
// The fastest it may go (km/h) at each height over the ground (m), and in between, on a log
// scale of the height: 60 km/h just off the ground, 325 km/h at 150 m, 1,700 km/h at 2 km, 5,000
// at 6 km and 12,000 km/h (3,333 m/s) at its ceiling. (Since 2026-11-22, the owner wanting 10,000
// km/h and more for the far places: it was 1,170 at 2 km, 2,340 at 6 and 3,500 at the ceiling; low
// down it's as it was. Faster over the Earth means more of Google's tiles fetched a minute: not more of Google's
// bill, which is by the session (main.js), but more for the device to download, and this table is
// the one place to turn it back.) The live protocol's top speed is over the last of these
// (live-protocol.js's TOP_SPEED, live.js's MAX_SPEED): they go up together.
const SPEEDS = [ [ 0, 60 ], [ 30, 130 ], [ 150, 325 ], [ 600, 700 ], [ 2000, 1700 ], [ 6000, 5000 ], [ 12000, 12000 ] ];
// On a world whose sights are far apart (WORLDS' `planeReach`: Mars's 4.5), the top speed is that
// many times the table's at the ceiling, from REACH_FROM m up (on the same log scale of the height),
// as it is below: 700 km/h at 600 m, about 4,100 at 2 km, 18,000 at 6 km and 54,000 at Mars's ceiling.
// What's sent to others stays under live.js's MAX_SPEED whatever it is, so the live protocol is as it
// was: they see it go from word to word.
const REACH_FROM = 600;
// Climbing or coming down (m/s): this much, plus this share of the height, up to the most.
const CLIMB = { base: 6, share: 0.12, most: 250 };
// Stalled, it sinks at this (m/s) till it has its speed back (plane-flight.js's stallStep).
const STALL_SINK = 15;
// Free flight's cruise (W and S's speed): a climb keeps at least this share of it, and level again it
// comes back at this rate (1/s).
const CRUISE_KEPT = 0.75;
const CRUISE_BACK = 0.5;
// TRICK with the phone's stick pushed past this, up or down, loops (as with UP or DOWN).
const STICK_LOOP = 0.5;
// Flips with the flying controls alone (2026-12-12, the owner: "flip with just the controls"): the
// stick held at its edge, up or down (past `edge`), for `hold` s loops it (inside up, outside down),
// round and on by itself until `turn` of a whole loop, then again while it's still held; on a
// keyboard, UP (Space) or DOWN (Shift) tapped twice within `tap` s does one.
export const STICK_FLIP = { edge: 0.9, hold: 0.35, turn: 0.9, tap: 0.3 };
// Arrow keys (and the stick's flicks) a dash is asked with, by direction.
const DASH_KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
// The share of live weather's wind (m/s) the plane is carried along by (move).
const PLANE_DRIFT = 0.7;
// Speeding up (m/s²): at least this, or this share of the top speed there a second; slowing down
// twice as fast.
const ACCEL = { least: 6, share: 0.35 };
// The boost (B, or the touch BOOST button: the car's own booster and its gauge, drive.js's
// boostPlane), free flight only (a hoop run has its own tank, so a run's time is as it was): it
// pushes past the top speed for the height, to `share` times it or `add` m/s over it, whichever is
// more, at `accel` m/s² or `quick` of that speed a second, whichever is more; the view widens by
// the supersonic look's `warp` (main.js's SUPERSONIC_FOV) while it fires. Let go, it eases back to
// the top speed as a dive does. (2026-12-12: the owner found plane flying lame without one.)
export const PLANE_BOOST = { share: 1.8, add: 200 / KMH_, accel: 40, quick: 0.6, warp: 0.6 };
// Turning (°/s) slow and at TURN_FAST km/h and over.
const TURN = [ 80, 28 ];
const TURN_FAST = 1170;
const KMH = 3.6;
const CAR_SHARE = 2;
// The parachute a plane's drop comes down under (here; drive.js's fallStep and airSpin read it
// too): opened PARACHUTE.open m over the ground, or on the Earth `floor` m (where the drop is
// fastest, and over buildings), or, coming at the ground faster, as high as it takes to slow from
// that and then come down `lead` s at its sink (chuteHeight, closingSpeed), it slows the fall at `settle` (1/s) to `sink` m/s times the square root of the
// gravity, but never slower than `sinkLeast` m/s (on Vesta and Ceres that would be minutes of
// hanging there), and S held spills air from it for `spill` times that. Its speed across the ground
// slows at `drag` (1/s), and it turns back upright at `right` (1/s), so it lands on its wheels.
// `size`: the canopy's radius as a share of the vehicle's width (at least `least` m). On the
// Earth that's 10 m/s (it was 2.5, a long, slow float): a few seconds down from 45 m.
export const PARACHUTE = { open: 25, floor: 45, lead: 2, sink: 10, sinkLeast: 3, settle: 6, spill: 2, drag: 0.25, right: 3, size: 1.3, least: 2.5 };
// The drop (T, flying): falling faster at `boost` times the gravity, and at `pull` m/s² at least (in
// weak gravity a fall would crawl), so it drops like a stone rather than drifting, and at most at
// `terminal` m/s on the Earth (well past a skydiver's: it's a game), `least` m/s on the Moon and
// lighter worlds, in between by the gravity, and `dive` times that head-down (W held). Above the
// ride's own top speed, its speed across the ground is shed at `shed` (1/s, gone in a couple of
// seconds after a bail-out at 3,500 km/h, so it reads as a fall); turned `steer` °/s with A/D;
// and under `low` m over the ground, no drop, it lands and folds as before. (There's no air on
// the Moon, Vesta or Ceres to set a falling speed: `least` is a game's cap there, which keeps the
// parachute's opening sane and everything far under the live protocol's top speed.)
// (Faster twice on 2026-11-22, the owner finding the fall far too slow, the plane now flying from
// 12 km: 700 m/s on the Earth (1,120 diving), 450 on the Moon, reached at 10 times the gravity (60
// m/s² at least): about 20 s down from the ceiling, 13 diving. It was 160 and 100 at 2.5 times and
// 12, then 300 and 200 at 5 and 30. The parachute opens as high as it takes to slow to its sink
// and then come down `lead` 2 s at it (chuteHeight: about 135 m up spread out on the Earth) and
// bites hard, `settle` 6, so it lands at its sink a few seconds after opening.)
// Bailing out drops a car, not a skydiver (drop): the free fall and the parachute below are paused,
// at the owner's asking (2026-12-08: stuck falling flat, able to turn but not flip, slow to the ground).
export const BAIL_AS_CAR = true;
export const DROP = { terminal: 700, least: 450, dive: 1.6, pull: 60, boost: 10, shed: 1.5, steer: 90, low: 12 };
// Driving the car about as it falls (the drop and the parachute, fall): GAS (W, ↑) pushes it on the
// way it faces at `accel` m/s² up to the car's own top speed (`chute` of it under the parachute),
// BRAKE (S, ↓) slows it at `brake` m/s² and then backs it at up to `reverse` m/s. (It was steering
// alone at 30°/s, GAS only diving and BRAKE nothing: only the booster moved it, 2026-12-06.)
export const DROP_DRIVE = { accel: 12, brake: 16, reverse: 8, chute: 0.5 };
// Up and down as it falls: UP (Space) spreads out and floats, falling at `float` of its usual speed
// (its sink under the parachute halved); DOWN (Shift or B) dives head-down, as fast as the booster's
// dive (and under the parachute spills air, sinking twice as fast). (Before 2026-12-06 W dived and S
// spilled: W and S drive it now.)
export const DROP_UPDOWN = { float: 0.3, chuteFloat: 0.5 };
// Course mode (World Drive's hoop runs: docs/world-drive.md, "Hoop runs"), on only while a hoop run
// is set up and flown (challenges.js turns it on and off: setCourse). Every ride flies the same in it
// (its own top speed counts for nothing), and its speeds are challenge-rules.js's COURSE (copied
// here, km/h, so the challenges' code stays out of the page's first load: scripts/test-drive-plane.mjs
// fails if they differ), whose boost is the fastest a hoop run's time and ghost are checked against:
// nothing here goes past it.
//   cruise, boost, least: m/s. It goes at `cruise` by itself and never hovers: W boosts (up to
//     `boost`, speeding up at `boostAccel` m/s²), burning the tank at `burn` bars a second (`tank`
//     bars at most, `full` at the start); S brakes (at `brake`), to `least` at slowest. Let go, it
//     eases back to the cruise at `ease` (a share of what it's over a second, `rise` m/s² up to it).
//   dive: m/s gained each metre it comes down (and lost each metre it climbs), so a dive is speed;
//     climb: how fast (m/s) Space and Shift take it up and down; ceiling: m over the ground at most.
//   turn: °/s at `least` and at `boost`; bleed: the share of its speed over the cruise a full turn
//     sheds a second (a carve sheds none).
//   carve: holding a hard turn (`hold` of the steering or more, at `cruise` times `fast` or more)
//     charges it, a level at each of `levels` s (yellow, teal, pink, as the car's drift); letting
//     go (under `release`) fires a burst: `bursts` of the cruise on top, for `times` s. Carving turns
//     `sharper` times as fast.
//   trick: tricks paid within `trickWindow` s of a hoop add `trick` bars (a trick hoop's `trickHoop`).
// (Each world's pace: COURSES in challenge-rules.js; the Moon's by default, and COURSE_MODE's own.)
export const COURSE_KMH = {
	moon: { cruise: 450, boost: 900, least: 220 },
	mars: { cruise: 380, boost: 780, least: 200 },
	vesta: { cruise: 650, boost: 1300, least: 300 },
	ceres: { cruise: 450, boost: 900, least: 220 },
	mercury: { cruise: 450, boost: 900, least: 220 },
	venus: { cruise: 380, boost: 780, least: 200 },
	phobos: { cruise: 250, boost: 400, least: 140 },
	pluto: { cruise: 450, boost: 900, least: 220 },
	charon: { cruise: 450, boost: 900, least: 220 },
	enceladus: { cruise: 450, boost: 900, least: 220 },
	deimos: { cruise: 200, boost: 300, least: 120 },
	earth: { cruise: 320, boost: 650, least: 170 },
};
export const COURSE_MODE = {
	cruise: COURSE_KMH.moon.cruise / KMH_, boost: COURSE_KMH.moon.boost / KMH_, least: COURSE_KMH.moon.least / KMH_,
	boostAccel: 90, brake: 110, ease: 0.35, rise: 18,
	tank: 5, full: 3, burn: 1,
	dive: 0.35, climb: 70, ceiling: 600,
	turn: [ 80, 48 ], bleed: 0.18,
	carve: { hold: 0.85, fast: 0.8, release: 0.35, levels: [ 0.7, 1.5, 2.5 ], bursts: [ 0.15, 0.25, 0.4 ], times: [ 0.8, 1.1, 1.5 ], sharper: 1.35 },
	trick: 1, trickHoop: 2, trickWindow: 3,
};

// The gravity (a share of the Earth's) from which a fall is the Earth's, and under which `least`.
const LIGHT = 0.165;

const _a = new Vector3();
const _b = new Vector3();
const _e = new Euler();
const DOWN = new Vector3( 0, - 1, 0 );
const UP = new Vector3( 0, 1, 0 );
// The parachute looks this far ahead (s, along the way the drop is going) for ground rising to
// meet it (see closingSpeed).
const AHEAD = 1;
// A ↺ (TRICK) tap rolls it this much of a whole turn under the key; it coasts on round the rest.
const TAP_ROLL = 0.9;

// The top speed (m/s) at `height` m over the ground, on a world whose `planeReach` is `reach`.
export function planeTopSpeed( height, reach = 1 ) {

	const base = tableSpeed( height );
	if ( reach === 1 ) return base;
	const h = Math.log1p( Math.max( 0, height ) );
	const t = MathUtils.clamp( ( h - Math.log1p( REACH_FROM ) ) / ( Math.log1p( CEILING ) - Math.log1p( REACH_FROM ) ), 0, 1 );
	return base * MathUtils.lerp( 1, reach, t );

}

// SPEEDS' top speed (m/s) at `height` m over the ground.
function tableSpeed( height ) {

	const h = Math.log1p( Math.max( 0, height ) );
	for ( let i = 1; i < SPEEDS.length; i ++ ) {

		const [ h1, s1 ] = SPEEDS[ i ];
		if ( h > Math.log1p( h1 ) && i < SPEEDS.length - 1 ) continue;
		const [ h0, s0 ] = SPEEDS[ i - 1 ];
		const t = MathUtils.clamp( ( h - Math.log1p( h0 ) ) / ( Math.log1p( h1 ) - Math.log1p( h0 ) ), 0, 1 );
		return MathUtils.lerp( s0, s1, t ) / KMH;

	}

	return SPEEDS[ SPEEDS.length - 1 ][ 1 ] / KMH;

}

// How fast (m/s) it climbs or comes down at `height` m over the ground.
export function planeClimbRate( height ) {

	return Math.min( CLIMB.most, CLIMB.base + Math.max( 0, height ) * CLIMB.share );

}

// The drop's falling speed at most (m/s) in `gravity` (a share of the Earth's), `diving` (W held)
// or spread out: 160 (256 diving) on the Earth, about 115 on Mars, 100 (160) on the Moon and lighter.
export function dropTerminal( gravity, diving = false ) {

	const earthly = MathUtils.clamp( ( gravity - LIGHT ) / ( 1 - LIGHT ), 0, 1 );
	return ( DROP.least + ( DROP.terminal - DROP.least ) * earthly ) * ( diving ? DROP.dive : 1 );

}

// How fast (m/s²) the drop falls faster, in `gravity`: DROP.boost times its own, but never under
// DROP.pull (98 on the Earth, 60 on the Moon and lighter).
export function dropPull( gravity ) {

	return Math.max( 9.81 * gravity * DROP.boost, DROP.pull );

}

// The speed (m/s, down) under the parachute in `gravity`, `spilling` air (S held) or not: 10 m/s
// on the Earth, about 6 on Mars, 4 on the Moon, 3 on Vesta and Ceres; twice that spilling.
export function chuteSink( gravity, spilling = false ) {

	return Math.max( PARACHUTE.sink * Math.sqrt( gravity ), PARACHUTE.sinkLeast ) * ( spilling ? PARACHUTE.spill : 1 );

}

// The height (m over the ground) the parachute opens at, coming at the ground at `closing` m/s, in
// `gravity`: PARACHUTE.open, PARACHUTE.floor on the Earth (gravity 1), or as high as it takes to
// slow from that speed to its sink (the fall it sheds at `settle`: what's over the sink over
// `settle` m) and then come down `lead` s at its sink, whichever is highest. (It was `lead` s of the
// closing speed out, which at the faster fall left too little to slow in from a low drop.)
export function chuteHeight( closing, gravity ) {

	const sink = chuteSink( gravity );
	return Math.max( PARACHUTE.open, gravity >= 1 ? PARACHUTE.floor : 0, Math.max( 0, closing - sink ) / PARACHUTE.settle + sink * PARACHUTE.lead );

}

// A lift off speed (m/s) as it's told: km/h, to the nearest ten.
const liftAt = speed => Math.round( speed * KMH / 10 ) * 10;

export class PlaneMode {

	constructor( driver ) {

		this.driver = driver;
		this.kit = null;
		this.reset();

	}

	// Whether it's a plane (unfolding, flying, coming down or folding back).
	get on() {

		return this.phase !== null;

	}

	// Whether it's falling out of a plane (the drop, the parachute and all): the car's booster
	// works then (drive.js's press and boostDrop).
	get dropping() {

		return this.phase === 'dropping';

	}

	// Off at once (a new drive, or getting out), with the kit gone, and a trick being flown with
	// it, unpaid.
	reset() {

		this.driver.showChute?.( false );
		if ( this.driver.air?.plane ) {

			this.driver.air = null;
			this.driver.hud?.setPending?.( null );

		}

		this.clearPass();
		this.counts = {};
		this.phase = null;
		this.deploy = 0;
		this.time = 0;
		this.vy = 0;
		this.resetHandling();
		this.rolls = false;
		this.gear = 0;
		this.aloft = 0;
		this.lifted = Infinity;
		this.sinking = false;
		this.told = null;
		this.steer = 0;
		this.ground = null;
		this.height = 0;
		this.thrust = 0;
		this.boosting = false;
		this.course = null;
		this.kit?.dispose();
		this.kit = null;

	}

	// Course mode on (a hoop run on `world` set up: `up` m over the ground is where it's held till GO)
	// or off (null): its tank full to COURSE_MODE.full, no carve or burst, held where it is, at the
	// world's pace (COURSE_KMH, m/s here: cruise, boost, least).
	setCourse( up, world = 'moon' ) {

		if ( up === null || up === undefined ) {

			this.course = null;
			return;

		}

		const pace = COURSE_KMH[ world ] ?? COURSE_KMH.moon;
		this.course = {
			held: true, up, tank: COURSE_MODE.full, carve: 0, level: 0, burst: null, sinceHoop: Infinity, trickHoop: false, empty: false,
			cruise: pace.cruise / KMH_, boost: pace.boost / KMH_, least: pace.least / KMH_,
		};

	}

	// GO: away at the cruise, the way it faces.
	courseGo() {

		if ( ! this.course ) return;
		this.course.held = false;
		this.driver.speed = this.course.cruise;

	}

	// Through a hoop (challenges.js), `trick` a trick hoop's: tricks paid soon after it boost.
	courseHoop( trick = false ) {

		if ( ! this.course ) return;
		this.course.sinceHoop = 0;
		this.course.trickHoop = trick;

	}

	// `bars` more in the tank (an orb's, a trick's), up to what it holds.
	courseFill( bars ) {

		if ( ! this.course ) return;
		this.course.tank = Math.min( COURSE_MODE.tank, this.course.tank + bars );
		this.course.empty = false;

	}

	// T: into a plane from driving (or from flying on F), or, as one, down and back into a car; while
	// coming down, T flies on instead.
	toggle() {

		if ( this.course && this.phase !== null ) {

			this.driver.hud.flash( 'No bailing out during a hoop run' );
			return;

		}

		if ( this.phase === null ) this.begin();
		else if ( this.phase === 'rolling' ) {

			this.rolls = false;
			this.phase = 'folding';
			this.time = 0;

		} else if ( this.phase === 'flying' && this.height > DROP.low ) this.drop();
		else if ( this.phase === 'flying' ) this.phase = 'landing';
		else if ( this.phase === 'landing' ) this.phase = 'flying';
		else if ( this.phase === 'dropping' ) {

			// Back into a plane, from where it's falling.
			this.driver.showChute( false );
			this.phase = 'unfolding';
			this.time = 0;
			this.from = this.driver.y;
			this.driver.hud.setPlane?.( true );
			this.driver.hud.flash( 'Plane!' );

		}

	}

	// Out of the plane, in the air. Since 2026-12-08 (BAIL_AS_CAR) straight back into a car in the air:
	// the kit gone, the car falling as out of a jump, flipping and spinning on the car's own keys, its
	// booster to dive with (drive.js's bailOut), and no parachute. Before that (BAIL_AS_CAR false) the
	// kit folded away and it fell (fall), the parachute to come. A trick being flown is paid for its
	// whole turns either way.
	drop() {

		this.endPass();
		if ( BAIL_AS_CAR && this.driver.bailOut ) {

			const { vy, ground } = this;
			this.reset();
			this.driver.bailOut( { vy, ground } );
			return;

		}

		this.phase = 'dropping';
		this.time = 0;
		this.vy = Math.min( this.vy, 0 );
		this.driver.chute = { open: false, t: 0 };
		this.driver.hud.setPlane?.( true, true );
		this.driver.hud.flash( 'Freefall! W/S drive · A/D steer · Space up · Shift down' );

	}

	// Its wings torn off in a crash (City Drive's crashes.js): a car in the air from here, falling
	// as any does, and the kit given back for its pieces to be thrown about (and disposed of after).
	breakApart() {

		const d = this.driver;
		this.endPass();
		const { kit, vy, ground } = this;
		this.kit = null;
		this.reset();
		d.cutBooster();
		Object.assign( d, { boost: null, warp: 0, chute: null, bailing: false, flying: false, grounded: false, airTime: 0, course: d.heading, vy: MathUtils.clamp( vy, - 15, 5 ) } );
		d.lastSafe = { east: d.east, north: d.north, y: ground ?? d.y };
		d.hud.setPlane?.( false );
		d.onPlane?.( false );
		if ( d.launch ) d.enterAir();
		return kit;

	}

	begin() {

		const d = this.driver;
		// (On an airport's pavement it unfolds but stays down: rollOn.)
		const onWheels = !! d.airfield && d.grounded && ! d.floats && !! d.airfield.at( d.east, d.north, d.heading )?.paved;
		// Whatever it was doing stops: a drift, the booster, a jump's tricks (not landed, so not scored).
		if ( d.drifting ) d.endDrift( false );
		d.cutBooster();
		d.boost = null;
		// Out of overdrive too: a plane never checks for it (updatePlane), so it would stay on, its
		// flame, streaks, warp and badge with it, for the whole flight.
		if ( d.supersonic ) d.hud.setSupersonic?.( false );
		d.supersonic = false;
		d.nearTop = 0;
		d.warp = 0;
		d.air = null;
		d.flying = false;
		d.grounded = false;
		d.airTime = 0;
		d.driftHop = false;
		if ( d.body ) for ( const spring of [ d.body.pitch, d.body.roll ] ) spring.value = spring.speed = 0;
		d.hud.setFlying?.( false );
		d.hud.setPlane?.( true );
		this.phase = 'unfolding';
		this.time = 0;
		this.vy = 0;
		this.resetHandling();
		this.steer = d.steer;
		this.from = d.y;
		this.rolls = onWheels;
		this.gear = onWheels ? 1 : 0;
		this.aloft = 0;
		this.lifted = Infinity;
		this.sinking = false;
		this.kit = createPlaneKit( { pivot: d.entry.pivot, box: d.ownBox } );
		this.counts = {};
		d.speed = Math.max( 0, d.speed );
		// (Bailing out is the same key as this: T, or F too where F doesn't fly.)
		if ( onWheels ) d.hud.flash( d.airfield.say( 'wings', liftAt( d.airfield.liftSpeed( this.topAt( 0 ) ) ) ) );
		else d.hud.flash( `Plane! Space up · Shift down · B boost · Q/E roll · Space twice to flip · ${ d.fly ? 'T' : 'F/T' } to bail out` );
		d.onPlane?.( true );

	}

	// Back into a car, on the ground: it drives on from here, at what speed it landed with. Its run
	// carries on (what it scored flying is kept: drive.js's newRun isn't called), but a trick boost
	// paid in the air is dropped, or the car would shoot off as it lands.
	finish() {

		const d = this.driver;
		this.endPass();
		this.reset();
		d.boost = null;
		d.grounded = true;
		d.flying = false;
		d.vy = 0;
		d.pitch = 0;
		d.roll = 0;
		d.lastSafe = { east: d.east, north: d.north, y: d.y };
		d.lastGood = d.recentGood = { east: d.east, north: d.north, y: d.y };
		d.hud.setPlane?.( false );
		d.onPlane?.( false );

	}

	// The scene's frame moved under it (Driver.transform, which has carried the vehicle and its
	// velocity): the heights it keeps in the scene's frame (where it lifts off to while unfolding, and
	// the ground last found under it) go up or down by as much as the vehicle did (`dy` m), so a
	// recentre mid-unfold doesn't send it shooting up or diving to the ground; and its climb is the
	// vehicle's, turned with the frame.
	transform( dy ) {

		if ( ! this.on ) return;
		if ( this.from !== undefined ) this.from += dy;
		if ( this.ground !== null ) this.ground += dy;
		// (The driver's climb has the loop's hump in it, which isn't the plane's own: see update.)
		this.vy = this.driver.vy - this.loopVy;

	}

	// Its top speed (m/s) at `height` m.
	topAt( height ) {

		const d = this.driver;
		return Math.min( Math.max( planeTopSpeed( height, d.planeReach ?? 1 ), d.spec.topSpeed / KMH * CAR_SHARE ), ( d.planeTop ?? Infinity ) / KMH );

	}

	// How far folded its wheels are, as fans (drive.js): not while it's on them, or low over a runway.
	get fans() {

		return this.deploy * ( 1 - this.gear );

	}

	// A frame on its wheels, wings out, at an airport: rolling, till it lifts off (or T folds them away).
	rollOn( dt, { forward, back, up, steerInput } ) {

		const d = this.driver;
		const spot = d.airfield.at( d.east, d.north, d.heading );
		const top = this.topAt( 0 );
		if ( this.phase === 'unfolding' ) {

			this.time += dt;
			this.deploy = MathUtils.smootherstep( this.time / UNFOLD, 0, 1 );
			if ( this.time >= UNFOLD ) this.phase = 'rolling';

		}

		const boosting = d.boostPlane?.( dt ) ?? false;
		this.boosting = boosting;
		d.speed = d.airfield.roll( d.speed, { dt, forward, back, boosting, top, paved: !! spot?.paved } );
		this.thrust += ( ( boosting ? 2.2 : forward ? 1.2 : back ? 0.1 : 0.35 ) - this.thrust ) * Math.min( 1, dt * 3 );
		d.warp = ( d.warp ?? 0 ) + ( ( boosting ? PLANE_BOOST.warp * 0.6 : 0 ) - ( d.warp ?? 0 ) ) * Math.min( 1, dt * 3 );
		this.steer += ( steerInput - this.steer ) * Math.min( 1, dt * 5 );
		d.heading += this.steer * d.airfield.turn( d.speed ) * dt;
		d.course = d.heading;
		d.steer = this.steer;
		this.vy = 0;
		this.gear = 1;
		if ( this.move( dt ) ) return;
		const below = this.groundUnder( d.east, d.north, d.y );
		if ( below !== null ) this.ground = below;
		d.grounded = true;
		// (The tyres' puff as they touch, and the marks they leave.)
		this.squeal = Math.max( 0, ( this.squeal ?? 0 ) - dt );
		d.wheelspin = this.squeal > 0 ? 1 : 0;
		const lift = d.airfield.liftSpeed( top );
		const off = d.y - this.ground > 1.5;
		if ( this.phase === 'rolling' && ( up && d.speed >= lift || off ) ) {

			// Off the ground: or off the end of it, over the water, flying if it's fast enough and down onto it if not.
			d.grounded = false;
			d.wheelspin = 0;
			this.rolls = false;
			this.phase = d.speed >= lift * 0.8 ? 'flying' : 'landing';
			this.cruise = null;
			this.lifted = 0;
			this.aloft = 0;
			this.sinking = false;
			this.told = null;
			if ( this.phase === 'flying' ) { d.y = Math.max( d.y, this.ground + CLEARANCE ); this.vy = 1.5; d.hud.flash( 'Airborne!' ); }
			return;

		}

		d.y += ( this.ground - d.y ) * Math.min( 1, dt * 14 );
		this.height = 0;
		if ( up && this.phase === 'rolling' && this.told !== 'slow' ) { this.told = 'slow'; d.hud.flash( d.airfield.say( 'faster', liftAt( lift ) ) ); }
		else if ( ! up && d.speed >= lift && this.told !== 'lift' && forward ) { this.told = 'lift'; d.hud.flash( d.airfield.say( 'lift' ) ); }
		// The nose coming up as it's pulled, and settling after a touch down.
		const nose = this.phase === 'rolling' && up ? 0.09 * MathUtils.clamp( d.speed / lift, 0, 1 ) : back && d.speed > 3 ? - 0.02 : 0;
		d.pitch += ( nose - d.pitch ) * Math.min( 1, dt * 5 );
		d.roll += ( this.steer * 0.03 * Math.min( 1, d.speed / 15 ) - d.roll ) * Math.min( 1, dt * 6 );
		d.vy = 0;
		this.kit?.update( dt, this.deploy, this.thrust );

	}

	// Its wheels down on an airport's pavement at `sink` m/s: rolling, and told how good it was.
	touchDown( sink, spot ) {

		const d = this.driver;
		const { words, gauge, hard } = d.airfield.grade( sink, spot.runway?.over ? spot.runway.across : null );
		const flown = this.aloft > 8 && spot.runway?.over;
		this.endPass();
		this.phase = 'rolling';
		this.rolls = true;
		this.vy = 0;
		this.squeal = d.speed > 12 ? 0.35 : 0;
		this.lifted = Infinity;
		this.told = null;
		// (A hard one shakes it.)
		d.pitch += hard ? 0.09 : 0.02;
		if ( flown ) {

			d.gauge = Math.min( 1, ( d.gauge ?? 0 ) + gauge );
			this.landed = { words, sink };

		}

		d.hud.flash( d.airfield.say( 'down', flown ? words : 'Touch down' ) );

	}

	// A key going down while it's a plane (drive.js's press: the car's own keys do nothing as one).
	// ↺ (R; TRICK on a touch screen), flying: a whole roll, toward the way it's steered (right if it
	// isn't), unless UP or DOWN is held with it, which loops it instead (see trickInput).
	press( code ) {

		// UP or DOWN tapped twice: a loop (STICK_FLIP).
		const dir = code === 'Space' ? 1 : code === 'ShiftLeft' || code === 'ShiftRight' ? - 1 : 0;
		if ( dir && this.phase === 'flying' ) {

			const now = this.driver.clock ?? 0;
			const last = this.lastTap;
			this.lastTap = { dir, at: now };
			if ( last?.dir === dir && now - last.at <= STICK_FLIP.tap && ! this.flipLoop ) {

				this.flipLoop = { dir, turned: 0 };
				this.lastTap = null;

			}

			return;

		}

		if ( code !== 'KeyR' || this.phase !== 'flying' ) return;
		const { keys } = this.driver;
		if ( keys.has( 'Space' ) || downHeld( keys ) || Math.abs( this.driver.stick?.y ?? 0 ) > STICK_LOOP ) return;
		this.tapRoll = { dir: this.driver.steerInput() < 0 ? 1 : - 1, from: null };

	}

	// What the keys ask of a trick, each -1 to 1 about the plane's own axes (drive.js's turn): pitch,
	// + nose up (Z or /, or TRICK with UP: a loop) or - nose down (X, or TRICK with DOWN: an outside
	// loop); roll, + over to the left (Q or ,) or - to the right (E or .), or a TRICK tap's roll.
	trickInput( keys ) {

		const trick = keys.has( 'KeyR' );
		const tap = this.tapRoll?.dir ?? 0;
		const left = keys.has( 'KeyQ' ) || keys.has( 'Comma' ) || tap > 0;
		const right = keys.has( 'KeyE' ) || keys.has( 'Period' ) || tap < 0;
		// (On a phone, TRICK with the stick pushed up or down: flight-stick.js.)
		const stick = this.driver.stick?.y ?? 0;
		const loop = keys.has( 'KeyZ' ) || keys.has( 'Slash' ) || trick && ( keys.has( 'Space' ) || stick > STICK_LOOP );
		const outside = keys.has( 'KeyX' ) || trick && ( downHeld( keys ) || stick < - STICK_LOOP );
		// (A flip by the controls, STICK_FLIP, carries on round by itself.)
		const flip = this.flipLoop?.dir ?? 0;
		return { yaw: 0, pitch: loop ? 1 : outside ? - 1 : flip, roll: left ? 1 : right ? - 1 : 0 };

	}

	// A frame of a trick (flying only), on top of how it flies (the driver's `air`, made by the first
	// trick key, so plain flying is untouched): turned by the keys and righted once they're let go
	// (Driver.planeSpin, as a car's tricks flying with F were), and over the loop's hump: this frame's
	// share of it (m) goes in `loopStep`, for update to move it by. Paid once the plane has settled
	// (see endPass).
	// The handling's own state, from nothing: no stall, no dash, the last keys and stick seen.
	resetHandling() {

		this.stall = { timer: 0, stalled: false, warn: false };
		this.dashes = createDashes();
		this.burst = null;
		this.dashed = false;
		this.cruise = null;
		this.lastKeys = new Set();
		this.flipLoop = null;
		this.lastTap = null;
		this.edgeDir = 0;
		this.edgeTime = 0;

	}

	// The stick at its edge (STICK_FLIP), up or down, for long enough, flying with stunts on: a loop
	// that way, and another once it's round if it's still held there.
	stickFlip( dt, stick ) {

		const y = stick?.y ?? 0;
		const edge = this.phase === 'flying' && this.driver.launch && Math.abs( y ) >= STICK_FLIP.edge ? Math.sign( y ) : 0;
		if ( ! edge || edge !== this.edgeDir ) {

			this.edgeDir = edge;
			this.edgeTime = 0;
			return;

		}

		this.edgeTime += dt;
		if ( this.edgeTime >= STICK_FLIP.hold && ! this.flipLoop ) {

			this.flipLoop = { dir: edge, turned: 0 };
			this.edgeTime = 0;

		}

	}

	// Whether it's stalled now (the HUD, the tests).
	get stalled() {

		return !! this.stall?.stalled;

	}

	// The dash (plane-flight.js): an arrow key pressed twice in quick succession, or the stick flicked
	// twice past DASH.flick the same way (flight-stick.js times those itself and hands the dash over:
	// driver.stickDashes); a burst of DASH.boost of its speed that way for DASH.time.
	// (A/D, W/S, Space and Shift never dash.) Only flying, and counted as a trick (dashed) but in a
	// hoop run.
	dashInput( keys ) {

		const d = this.driver;
		const t = d.clock ?? 0;
		const pressed = [];
		for ( const [ code, dir ] of Object.entries( DASH_KEYS ) ) if ( keys.has( code ) && ! this.lastKeys.has( code ) ) pressed.push( dir );
		this.lastKeys = new Set( Object.keys( DASH_KEYS ).filter( code => keys.has( code ) ) );

		// (The stick's double flicks, timed by the stick itself: flight-stick.js. Only the cooldown's
		// here.)
		const made = d.stickDashes?.length ? d.stickDashes.splice( 0 ) : [];
		if ( this.phase !== 'flying' || this.course?.held ) return;
		for ( const dir of [ ...pressed.filter( key => this.dashes.press( key, t ) ), ...made.filter( () => this.dashes.take( t ) ) ] ) {

			this.burst = { dir, left: DASH.time, speed: Math.max( d.speed, 20 ) * DASH.boost };
			this.dashed = ! this.course;
			d.hud.flash( 'Dash!' );

		}

	}

	trick( dt, keys ) {

		const d = this.driver;
		this.loopStep = 0;
		const input = this.trickInput( keys );
		const dashed = this.dashed;
		this.dashed = false;
		const asked = input.pitch !== 0 || input.roll !== 0 || dashed;
		if ( ! d.air ) {

			if ( ! asked ) return;
			// (A pass from nothing: but a TRICK tap that asked for it stays asked.)
			const { tapRoll, flipLoop } = this;
			d.enterAir( true );
			d.air.plane = true;
			this.clearPass();
			this.tapRoll = tapRoll;
			this.flipLoop = flipLoop;
			this.passTop = this.height;

		}

		const { air } = d;
		if ( dashed ) air.dashes = ( air.dashes ?? 0 ) + 1;
		// A TRICK tap rolls it until it's most of the way round; it coasts round the rest.
		if ( this.tapRoll ) {

			if ( this.tapRoll.from === null ) this.tapRoll.from = air.turned.z;
			if ( Math.abs( air.turned.z - this.tapRoll.from ) >= TAP_ROLL * 2 * Math.PI ) this.tapRoll = null;

		}

		// The loop's size: a circle of this radius (m) is what the nose turning at the trick's rate
		// traces at this speed (speed / ω; see loopOffset). Flat out (972 m/s) that's 177 m for a
		// kart (ω = 5.5 rad/s) and 321 m for the biggest rides (trickRate 0.55, ω = 3.0 rad/s); at
		// 325 km/h (150 m up) 16 to 30 m; at the 60 km/h crawl 3 to 6 m. The hump goes up (or down)
		// by as much as the radius at most (LOOP.lift).
		const radius = Math.max( 0, d.speed ) / d.loopRate;
		// Too low to start a loop that way: no nose up or down until it's higher, and righted twice as
		// fast. (Rolls go at any height; a loop already going carries on.)
		let righting = 1;
		if ( input.pitch && Math.abs( this.loop ) < 0.1 && this.height < loopGate( radius, input.pitch < 0 ) ) {

			input.pitch = 0;
			righting = 2;
			// (A flip by the controls too low to start is dropped, not held till it's higher.)
			this.flipLoop = null;

		}

		d.planeSpin( dt, input, righting );
		const was = this.loop;
		this.loop = followLoop( this.loop, noseAngle( air.q ) );
		if ( this.flipLoop ) {

			this.flipLoop.turned += Math.abs( Math.atan2( Math.sin( this.loop - was ), Math.cos( this.loop - was ) ) );
			if ( this.flipLoop.turned >= STICK_FLIP.turn * 2 * Math.PI ) this.flipLoop = null;

		}
		const lift = loopOffset( this.loop, radius );
		this.loopStep = lift - this.loopLift;
		this.loopLift = lift;
		this.passTop = Math.max( this.passTop, this.height - lift );

		// Settled: no trick key for a moment, and back about level.
		this.idle = asked ? 0 : this.idle + dt;
		const off = 2 * Math.acos( Math.min( 1, Math.abs( air.q.w ) ) ) * MathUtils.RAD2DEG;
		if ( this.idle >= PLANE_TRICKS.settle && off <= PLANE_TRICKS.level ) {

			this.endPass();
			return;

		}

		// What it's done so far, on the HUD, when that changes.
		const { lines } = planeTricksOf( air, { height: this.passTop, counts: this.counts } );
		const text = lines.join( '\n' );
		if ( text === this.pending ) return;
		this.pending = text;
		d.hud.setPending?.( lines.length ? lines : null );

	}

	// The end of a pass of tricks (settled, or cut short by bailing out, coming down to land or
	// getting out of the plane): its whole turns paid (drive.js's payTricks, with the combo bonus,
	// the multiplier, the leaderboard's best jump and the XP), counted for the repeats rule, and the
	// trick's turn handed to the plane's own pitch and roll, which ease back from there rather than
	// snapping level.
	endPass() {

		const d = this.driver;
		if ( ! d.air?.plane ) return;
		const { tricks, lines } = planeTricksOf( d.air, { height: this.passTop, counts: this.counts } );
		// The turn as a yaw, a pitch and a roll (YXZ, as pose() draws them). Each turn has two such
		// readings; the one with the smaller yaw is taken (half-way round a loop, nose up π rather
		// than turned round π and rolled over π), and that yaw goes into the heading, so cut short at
		// any attitude (a bail-out or a landing mid-loop) the plane is drawn as it was, not snapped
		// round. (A settled pass is within PLANE_TRICKS.level of level, so it's a few degrees at most.)
		_e.setFromQuaternion( d.air.q, 'YXZ' );
		let { x, y, z } = _e;
		if ( Math.abs( y ) > Math.PI / 2 ) {

			x = Math.PI - x;
			y -= Math.sign( y ) * Math.PI;
			z -= Math.sign( z || 1 ) * Math.PI;

		}

		d.pitch += x;
		d.roll += z;
		d.heading -= y * MathUtils.RAD2DEG;
		d.course = d.heading;
		d.air = null;
		d.hud.setPending?.( null );
		this.clearPass();
		if ( tricks.length === 0 ) {

			// Whole turns that pay nothing (repeated until they're worth nothing): the combo ends, as
			// it would on the ground, so the multiplier can't be held at its top all flight.
			if ( lines.length && d.mult > 1 ) {

				d.mult = 1;
				d.showScore();

			}

			return;

		}

		countTricks( this.counts, tricks );
		d.payTricks( tricks );
		// A hoop run's trick boost: tricks soon after a hoop fill the tank.
		const { course } = this;
		if ( course && course.sinceHoop <= COURSE_MODE.trickWindow ) {

			const bars = course.trickHoop ? COURSE_MODE.trickHoop : COURSE_MODE.trick;
			this.courseFill( bars );
			course.sinceHoop = Infinity;
			d.hud.flash( `Trick boost! +${ bars } boost` );

		}

	}

	// A pass's own state back to nothing (its hump left where it is: the plane is where it is).
	clearPass() {

		this.loop = 0;
		this.loopLift = 0;
		this.loopStep = 0;
		this.loopVy = 0;
		this.idle = 0;
		this.passTop = 0;
		this.tapRoll = null;
		this.flipLoop = null;
		this.pending = '';

	}

	// Each frame while it's a plane: moves the vehicle (the Driver poses it and places the camera).
	update( dt ) {

		const d = this.driver;
		const { keys } = d;
		const forward = keys.has( 'KeyW' ) || keys.has( 'ArrowUp' );
		const back = keys.has( 'KeyS' ) || keys.has( 'ArrowDown' );
		// (F only climbs where it doesn't also turn the plane back into a car: the `fly` option on.
		// With TRICK held, UP and DOWN loop it instead: see trickInput.)
		const trick = keys.has( 'KeyR' );
		const up = ( keys.has( 'Space' ) || d.fly && keys.has( 'KeyF' ) ) && ! trick;
		const down = downHeld( keys ) && ! trick;
		// The keys (all or nothing) and the phone's stick (flight-stick.js: a share, −1..1) together.
		const stick = d.stick ?? null;
		const steerInput = MathUtils.clamp( d.steerInput() + ( stick?.x ?? 0 ), - 1, 1 );
		// The stick held at its edge, up or down, flips it (STICK_FLIP); while it does, the stick and
		// UP and DOWN don't climb.
		this.stickFlip( dt, stick );
		const flipping = !! this.flipLoop;
		const climbInput = flipping ? 0 : MathUtils.clamp( ( up ? 1 : 0 ) - ( down ? 1 : 0 ) + ( trick ? 0 : stick?.y ?? 0 ), - 1, 1 );
		this.dashInput( keys );

		// The ground under it: looked for as far down as it may be, and remembered for when it can't
		// be found (tiles not in yet), so the height doesn't jump.
		const ground = this.groundUnder( d.east, d.north, d.y );
		if ( ground !== null ) this.ground = ground;
		if ( this.ground === null ) this.ground = d.y;
		this.height = Math.max( 0, d.y - this.ground );
		if ( this.phase === 'dropping' ) {

			this.fall( dt, steerInput );
			return;

		}

		if ( this.rolls ) {

			this.rollOn( dt, { forward, back, up: up || ( stick?.y ?? 0 ) > 0.4, steerInput } );
			return;

		}

		const field = this.phase === 'flying' && ! this.course && this.height < 160 ? d.airfield?.at( d.east, d.north, d.heading ) ?? null : null;
		this.aloft += dt;
		this.lifted += dt;
		if ( climbInput ) this.sinking = climbInput < 0;
		// Its wheels come down low over a runway, and go away again once it's off.
		this.gear += ( ( field?.near && this.height < 30 && this.vy < 2 ? 1 : 0 ) - this.gear ) * Math.min( 1, dt * 3 );
		if ( field?.runway && this.told !== 'line' && this.aloft > 8 && this.height > 8 && field.runway.off < 25 ) {

			this.told = 'line';
			d.hud.flash( d.airfield.say( 'line', field.runway.name ) );

		}

		const top = this.topAt( this.height );
		const ceiling = d.planeCeiling ?? CEILING;
		const rate = planeClimbRate( this.height );

		// Unfolding (lifting off as it goes) and folding back (settling onto the ground).
		if ( this.phase === 'unfolding' ) {

			this.time += dt;
			this.deploy = MathUtils.smootherstep( this.time / UNFOLD, 0, 1 );
			if ( this.time >= UNFOLD ) this.phase = 'flying';

		} else if ( this.phase === 'folding' ) {

			this.time += dt;
			this.deploy = 1 - MathUtils.smootherstep( this.time / FOLD, 0, 1 );
			d.y += ( this.ground - d.y ) * Math.min( 1, dt * 10 );
			d.speed *= Math.max( 0, 1 - dt * 0.8 );
			if ( this.time >= FOLD ) {

				d.y = this.ground;
				this.finish();
				return;

			}

		}

		const flying = this.phase === 'flying' || this.phase === 'landing';
		const { course } = this;
		// (The boost only fires flying free: anything else, it's out and its gauge refills.)
		if ( this.phase !== 'flying' || course ) {

			this.boosting = false;
			d.cutBooster?.();
			if ( d.warp ) d.warp += ( 0 - d.warp ) * Math.min( 1, dt * 3 );

		}

		if ( course && ( flying || this.phase === 'unfolding' ) ) this.courseThrust( dt, forward, back, steerInput );
		else if ( flying || this.phase === 'unfolding' ) {

			// Thrust: W speeds up, S slows down (to a hover), neither keeps the speed, as a plane
			// cruises. Never over the top speed for its height: coming down, it eases off to that.
			// (Just off a runway it gathers speed as it did along it, then as a plane does anywhere.)
			const quick = Math.max( ACCEL.least, top * ACCEL.share ), accel = Math.min( quick, Math.max( 9, quick * ( 0.3 + this.lifted * 0.12 ) ) );
			// The boost (PLANE_BOOST): past the top speed while it fires.
			const boosting = this.phase === 'flying' && ( d.boostPlane?.( dt ) ?? false );
			this.boosting = boosting;
			if ( boosting ) {

				const most = Math.max( top * PLANE_BOOST.share, top + PLANE_BOOST.add );
				if ( d.speed < most ) d.speed = Math.min( most, d.speed + Math.max( PLANE_BOOST.accel, most * PLANE_BOOST.quick ) * dt );

			}

			if ( forward && d.speed < top ) d.speed = Math.min( top, d.speed + accel * dt );
			if ( back ) d.speed = Math.max( 0, d.speed - accel * 2 * dt );
			// Its cruise: the speed W and S set (or it had when it took off). A climb costs speed but
			// never more than CRUISE_KEPT of it (so a climb from a cruise doesn't stall: only a slow
			// one does), and level again it eases back to it.
			// (Boosting, the cruise is what it was before: let go, it comes back to that.)
			if ( this.cruise === null || ( forward || back ) && ! boosting ) this.cruise = Math.min( d.speed, top );
			else if ( Math.abs( this.vy ) < 0.5 && ! boosting ) d.speed += ( this.cruise - d.speed ) * Math.min( 1, dt * CRUISE_BACK );
			if ( d.speed > top && ! boosting ) d.speed = Math.max( top, d.speed - ( d.speed - top ) * Math.min( 1, dt * 1.5 ) - dt );
			this.thrust += ( ( boosting ? 2.2 : forward ? 1 : back ? 0.15 : 0.5 ) - this.thrust ) * Math.min( 1, dt * ( boosting ? 8 : 3 ) );
			d.warp = ( d.warp ?? 0 ) + ( ( boosting ? PLANE_BOOST.warp : 0 ) - ( d.warp ?? 0 ) ) * Math.min( 1, dt * 3 );

		}

		// Up and down: Space or F climbs, Shift comes down, neither holds the height; coming down to
		// land, it comes down by itself (steering and thrust still its own). Unfolding, it lifts off.
		let want = 0;
		if ( course?.held ) want = MathUtils.clamp( ( this.ground + course.up - d.y ) * 2, - COURSE_MODE.climb, COURSE_MODE.climb );
		else if ( this.phase === 'unfolding' ) want = ( this.from + LIFT - d.y ) * 3;
		else if ( this.phase === 'landing' ) want = - rate;
		else if ( course ) want = climbInput * COURSE_MODE.climb;
		else if ( flying ) want = climbInput * climbRate( this.height );
		// Over a runway: eased down near the ground, settling onto it once let go, and away from it no steeper than a plane goes.
		if ( field?.near ) {

			if ( climbInput < 0 ) want = Math.max( want, - d.airfield.flare( this.height ) );
			else if ( climbInput === 0 && this.sinking && field.runway?.over ) want = - d.airfield.settle( this.height, d.speed );

		}

		if ( this.lifted < 8 && want > 0 && d.airfield ) want = Math.min( want, d.airfield.climb( d.speed, this.lifted ) );
		// The stall (plane-flight.js): too slow while climbing, after a warning, the nose drops and it
		// sinks till it has its speed back.
		if ( this.phase === 'flying' && ! course?.held ) {

			// (Only climbing as asked: rising as it lifts off from a standstill is no stall.)
			this.stall = stallStep( this.stall, { speed: d.speed, vy: climbInput > 0 ? this.vy : 0, dt, mode: course ? 'course' : 'free', ...course ? { stall: course.least * FLIGHT.course.stallShare } : {} } );
			if ( this.stall.warn ) d.hud.flash( 'Stall!' );
			if ( this.stall.stalled ) want = - STALL_SINK;

		} else this.stall = { timer: 0, stalled: false, warn: false };
		if ( this.height >= ( course ? Math.min( COURSE_MODE.ceiling, ceiling ) : ceiling ) && want > 0 ) want = 0;
		// Over the ceiling, it comes back down to it: where the frame stays where it was dropped in (the
		// Moon, Mars, the Earth) the world curves away under a level flight, so in the end flying level
		// is climbing, up to where others would stop being sent it (live-protocol.js's STATE_RADII).
		if ( this.height > ceiling ) want = Math.min( want, - Math.min( rate, this.height - ceiling ) );
		// (Free flight's climb answers quicker: CLIMB_EASE; a hoop run's and landing as they were.)
		this.vy += ( want - this.vy ) * Math.min( 1, dt * ( flying && ! course && this.phase === 'flying' ? CLIMB_EASE : 2.5 ) );
		if ( this.vy > 0 ) {

			// Not up through a roof or a bridge.
			enuToLocal( d.east, d.north, d.y + d.height / 2, _a );
			if ( d.cast( _a, UP, d.height / 2 + this.vy * dt + 0.3 ) ) this.vy = 0;

		}

		// Turning: banked into it, quicker slow than fast.
		this.steer += ( steerInput - this.steer ) * Math.min( 1, dt * ( course ? 5 : 3 ) );
		const turn = course ? this.courseTurn() : MathUtils.lerp( ...TURN, MathUtils.clamp( d.speed * KMH / TURN_FAST, 0, 1 ) );
		if ( this.phase !== 'folding' ) d.heading += this.steer * turn * dt;
		// Momentum (plane-flight.js): the way it travels follows the way it points, slower the faster
		// it goes, so it slides wide in a hard turn.
		d.course = this.phase === 'flying' ? courseStep( d.course ?? d.heading, d.heading, course ? d.speed / course.boost : d.speed / top, dt, course ? 'course' : 'free' ) : d.heading;
		d.steer = this.steer;

		// Tricks, flying (with stunts on: drive.js's crash: 'launch', World Drive's); anything else
		// (coming down to land, folding) ends a pass.
		this.loopStep = 0;
		if ( this.phase === 'flying' && d.launch ) this.trick( dt, keys );
		else this.endPass();
		if ( this.loopStep > 0 ) {

			// Not up through a roof or a bridge on a loop's hump either.
			enuToLocal( d.east, d.north, d.y + d.height / 2, _a );
			// What's blocked comes off the hump as well, so it comes down by only what it went up
			// (loopOffset's rule: a loop leaves the plane as high as it went in).
			if ( d.cast( _a, UP, d.height / 2 + this.loopStep + 0.3 ) ) {

				this.loopLift -= this.loopStep;
				this.loopStep = 0;

			}

		}

		if ( this.move( dt ) ) return;
		// Its own climb, and the loop's hump (not kept in this.vy: the climb is as it was).
		d.y += this.vy * dt + this.loopStep;
		// Energy (plane-flight.js): a dive is speed, and a climb costs it. A hoop run's within a share
		// of its least (so it can stall) and HOOP_HEADROOM of its boost.
		if ( this.phase === 'flying' && ! course?.held ) {

			d.speed = energyStep( d.speed, this.vy, dt, course ? 'course' : 'free' );
			if ( course ) d.speed = MathUtils.clamp( d.speed, course.least * COURSE_FLOOR, course.boost * HOOP_HEADROOM );
			else if ( this.cruise !== null ) d.speed = Math.max( d.speed, this.cruise * CRUISE_KEPT );

		}

		// The dash's burst: up or down here (not up through a roof or a bridge), to the side in move;
		// over as it stops flying.
		if ( this.burst && this.phase !== 'flying' ) this.burst = null;
		if ( this.burst ) {

			const step = ( this.burst.dir === 'up' ? 1 : this.burst.dir === 'down' ? - 1 : 0 ) * this.burst.speed * dt;
			if ( step > 0 ) {

				enuToLocal( d.east, d.north, d.y + d.height / 2, _a );
				if ( d.cast( _a, UP, d.height / 2 + step + 0.3 ) ) this.burst = null;

			}

			if ( this.burst ) d.y += step;
			if ( this.burst ) {

				this.burst.left -= dt;
				if ( this.burst.left <= 0 ) this.burst = null;

			}

		}
		this.loopVy = dt > 0 ? this.loopStep / dt : 0;

		// Never under the ground: kept CLEARANCE over it, or, coming down to land, down on it and
		// folding back into a car.
		const below = this.groundUnder( d.east, d.north, d.y );
		if ( below !== null ) {

			this.ground = below;
			const floor = below + ( this.phase === 'folding' ? 0 : CLEARANCE );
			// Its wheels on an airport's pavement, asked down onto it and the right way up.
			if ( field?.paved && ! d.air && this.sinking && this.vy < - 0.2 && d.y <= floor + 0.02 ) {

				this.touchDown( - this.vy, field );
				return;

			}

			if ( d.y < floor ) {

				d.y = floor;
				this.vy = Math.max( 0, this.vy );

			}

			if ( this.phase === 'landing' && d.y <= floor + 0.05 ) {

				this.phase = 'folding';
				this.time = 0;
				d.hud.flash( 'Landed' );

			}

		}

		this.height = Math.max( 0, d.y - this.ground );

		// Nose up climbing and down diving; banked into turns, more the faster it goes.
		const pitch = this.phase === 'unfolding' ? 0.12 * Math.sin( Math.PI * this.deploy ) : MathUtils.clamp( Math.atan2( this.vy, Math.max( 8, d.speed ) ), - 0.6, 0.6 );
		const roll = - this.steer * MathUtils.lerp( 0.25, 0.6, MathUtils.clamp( d.speed / 40, 0, 1 ) ) * this.deploy;
		d.pitch += ( pitch - d.pitch ) * Math.min( 1, dt * 3 );
		d.roll += ( roll - d.roll ) * Math.min( 1, dt * 3 );
		// The climb others are sent (live.js) has the hump in it, so they see the plane loop up and
		// over rather than flat.
		d.vy = this.vy + this.loopVy;

		this.kit?.update( dt, this.deploy, this.thrust );

	}

	// A frame of course mode's speed (instead of the cruise W and S set): held at the start till GO;
	// then W boosts while the tank lasts, S brakes, a carve charges and bursts, a hard turn sheds
	// speed, and otherwise it eases back to the cruise. Never under its least or over the boost's top.
	courseThrust( dt, forward, back, steerInput ) {

		const d = this.driver;
		const c = this.course;
		const m = COURSE_MODE;
		if ( c.held ) {

			d.speed = 0;
			this.thrust += ( 0.5 - this.thrust ) * Math.min( 1, dt * 3 );
			return;

		}

		c.sinceHoop += dt;
		// The carve: charged holding a hard turn at speed, fired letting go.
		const hard = Math.abs( steerInput ) >= m.carve.hold && d.speed >= c.cruise * m.carve.fast;
		if ( hard ) {

			c.carve += dt;
			const level = m.carve.levels.filter( at => c.carve >= at ).length;
			if ( level > c.level ) {

				c.level = level;
				d.hud.flash( [ 'Carve!', 'Carve!!', 'CARVE!!!' ][ level - 1 ] );

			}

		} else if ( Math.abs( steerInput ) < m.carve.release || d.speed < c.cruise * m.carve.fast ) {

			if ( c.level > 0 ) {

				c.burst = { extra: m.carve.bursts[ c.level - 1 ] * c.cruise, left: m.carve.times[ c.level - 1 ], level: c.level };
				d.hud.flash( `Carve boost ${ [ 'I', 'II', 'III' ][ c.level - 1 ] }!` );

			}

			c.carve = 0;
			c.level = 0;

		}

		if ( c.burst ) {

			c.burst.left -= dt;
			if ( c.burst.left <= 0 ) c.burst = null;

		}

		// What it's going for: the cruise, a burst on top of it, or the boost's top while W burns the
		// tank.
		const boosting = forward && c.tank > 0;
		if ( forward && c.tank <= 0 && ! c.empty ) {

			c.empty = true;
			d.hud.flash( 'Boost empty! Orbs and tricks fill it' );

		}

		if ( boosting ) c.tank = Math.max( 0, c.tank - m.burn * dt );
		const goal = boosting ? c.boost : Math.min( c.boost, c.cruise + ( c.burst?.extra ?? 0 ) );
		if ( back ) d.speed = Math.max( Math.min( c.least, d.speed ), d.speed - m.brake * dt );
		else if ( d.speed < goal ) d.speed = Math.min( goal, d.speed + ( boosting || c.burst ? m.boostAccel : m.rise ) * dt );
		else if ( d.speed > goal ) d.speed = Math.max( goal, d.speed - ( ( d.speed - goal ) * m.ease + 2 ) * dt );
		// A hard turn sheds what it's over the cruise (unless it's a carve's, which is how it's charged).
		if ( ! hard && d.speed > c.cruise ) d.speed -= ( d.speed - c.cruise ) * Math.abs( steerInput ) * m.bleed * dt;
		// (Under its least only from a climb's cost, over the boost's top only from a dive or a dash:
		// see update's energy.)
		d.speed = MathUtils.clamp( d.speed, c.least * COURSE_FLOOR, c.boost * HOOP_HEADROOM );
		this.thrust += ( ( boosting ? 1 : back ? 0.15 : c.burst ? 0.85 : 0.5 ) - this.thrust ) * Math.min( 1, dt * 3 );

	}

	// How fast (°/s) a hoop run's plane turns: quicker slow than fast, and quicker carving.
	courseTurn() {

		const m = COURSE_MODE;
		const c = this.course;
		const turn = MathUtils.lerp( ...m.turn, MathUtils.clamp( ( this.driver.speed - c.least ) / ( c.boost - c.least ), 0, 1 ) );
		return c.held ? 0 : turn * ( c.carve > 0 ? m.carve.sharper : 1 );

	}

	// A frame of the drop: the kit folding away, falling (or under the parachute, once it's open),
	// steered a little, until it's down on its wheels and a car again.
	fall( dt, steerInput ) {

		const d = this.driver;
		const { keys } = d;
		const chute = d.chute ?? ( d.chute = { open: false, t: 0 } );
		this.time += dt;
		this.deploy = Math.max( 0, this.deploy - dt / FOLD );
		// The car's booster (B or Shift, drive.js's boostDrop: { top, accel } while it fires, its gauge
		// draining): it packs the parachute away and won't let it open while it fires, falls
		// head-down, and drives the car on the way it faces. Let go or run dry, the parachute opens
		// again in time, as ever.
		const boosting = d.boostDrop?.( dt ) ?? null;
		if ( boosting && chute.open ) {

			d.showChute( false );
			chute.open = false;
			chute.t = 0;
			d.chute = chute;

		}

		if ( ! boosting && ! chute.open && this.vy < 0 && this.height <= chuteHeight( this.closingSpeed(), d.gravity ) ) {

			chute.open = true;
			d.showChute( true );
			d.hud.flash( 'Parachute! W go · A/D steer · Space float · Shift drop faster' );

		}

		const top = d.spec.topSpeed / KMH;
		const gas = keys.has( 'KeyW' ) || keys.has( 'ArrowUp' );
		const brake = keys.has( 'KeyS' ) || keys.has( 'ArrowDown' );
		const down = downHeld( keys, true );
		const up = keys.has( 'Space' ) && ! down;
		if ( chute.open ) {

			// Lowered slowly; DOWN spills air from the canopy, to come down faster; UP floats.
			chute.t += dt;
			const sink = chuteSink( d.gravity, down ) * ( up ? DROP_UPDOWN.chuteFloat : 1 );
			this.vy += ( - sink - this.vy ) * Math.min( 1, dt * PARACHUTE.settle );
			if ( ! gas && ! boosting ) d.speed *= Math.exp( - PARACHUTE.drag * dt );

		} else {

			// Falling faster up to a skydiver's speed (more head-down, DOWN or the booster; spread out
			// and slower, UP), and no faster: one falling faster than that (out of a plane diving, or let
			// go of DOWN or taken to UP) eases back to it.
			const terminal = dropTerminal( d.gravity, !! boosting || down ) * ( up ? DROP_UPDOWN.float : 1 );
			if ( this.vy > - terminal ) this.vy = Math.max( - terminal, this.vy - dropPull( d.gravity ) * dt );
			else this.vy += ( - terminal - this.vy ) * Math.min( 1, dt * 2 );

		}

		// What's left of the plane's speed over the car's own is shed fast, chute or not; boosting, over
		// the booster's top speed, which it drives the car on towards.
		const most = boosting ? boosting.top : top;
		if ( d.speed > most ) d.speed = Math.max( most, d.speed * Math.exp( - DROP.shed * dt ) );
		else if ( boosting ) d.speed = Math.min( most, d.speed + boosting.accel * dt );
		else {

			// Driven about as it comes down (DROP_DRIVE).
			const reach = top * ( chute.open ? DROP_DRIVE.chute : 1 );
			if ( gas && d.speed < reach ) d.speed = Math.min( reach, d.speed + DROP_DRIVE.accel * dt );
			else if ( brake ) d.speed = Math.max( - DROP_DRIVE.reverse, d.speed - DROP_DRIVE.brake * dt );

		}

		d.heading += steerInput * DROP.steer * dt;
		d.course = d.heading;
		d.steer = steerInput;
		// (Where it was before this frame's fall: the ground is looked for from over that, below.)
		const before = d.y;
		if ( this.move( dt ) ) return;
		d.y += this.vy * dt;
		d.vy = this.vy;
		d.pitch += ( 0 - d.pitch ) * Math.min( 1, dt * PARACHUTE.right );
		d.roll += ( 0 - d.roll ) * Math.min( 1, dt * PARACHUTE.right );
		this.kit?.update( dt, this.deploy, 0 );
		// Looked for from over where it was before this frame's fall, not from where it is now: a free
		// fall goes metres a frame (160 m/s, 8 m a frame on a phone at 20 fps), and from under the
		// ground's surface the ray finds nothing (Google's map is a skin, seen only from above), so it
		// landed on the ground it had found before, under the road, and stood half in it.
		const below = this.groundUnder( d.east, d.north, Math.max( d.y, before ) );
		if ( below !== null ) this.ground = below;
		this.height = Math.max( 0, d.y - this.ground );
		if ( d.y > this.ground ) return;

		// Down: on its wheels, a car again, rolling on at no more than the booster would have it.
		d.y = this.ground;
		d.speed = Math.min( d.speed, top * 2 );
		d.hud.flash( 'Landed' );
		this.finish();

	}

	// How fast (m/s) it's coming at the ground: its fall, and the ground rising to meet it along the
	// way it's going, from the ground AHEAD s along it (a slope on Mars or Vesta, a hill). (Ground
	// ahead higher than it is isn't found, and counts as none: it would be a wall, which move()
	// stops it at.)
	closingSpeed() {

		const d = this.driver;
		const rad = d.heading * Math.PI / 180;
		const reach = Math.max( 0, d.speed ) * AHEAD;
		const ahead = this.groundUnder( d.east + Math.sin( rad ) * reach, d.north + Math.cos( rad ) * reach, d.y );
		const rise = ahead === null || this.ground === null ? 0 : ( ahead - this.ground ) / AHEAD;
		return Math.max( 0, - this.vy ) + Math.max( 0, rise );

	}

	// Along the way it points, stopped short of a wall (a building's side, a cliff): a slope is
	// flown up instead, by keeping over the ground. True if that was the end of it as a plane: an app
	// may have it crash (the driver's flownInto, City Drive's: 'through' and the way's clear now,
	// 'slid' along it, 'crashed', or null for the plain bonk).
	move( dt ) {

		const d = this.driver;
		// Along the way it's going (its course: momentum, update) at its speed; a dash's burst to the
		// side; and carried by live weather's wind (drive.js's wind:
		// null but on the Earth with its effects on, never in a challenge's run), PLANE_DRIFT of it:
		// drifting, and slower over the ground into a headwind. Its speed and heading are its own.
		const rad = ( this.phase === 'flying' ? d.course ?? d.heading : d.heading ) * Math.PI / 180;
		let ve = Math.sin( rad ) * d.speed, vn = Math.cos( rad ) * d.speed;
		if ( this.burst && ( this.burst.dir === 'left' || this.burst.dir === 'right' ) ) {

			// (Its right, east and north, from its heading.)
			const side = ( this.burst.dir === 'right' ? 1 : - 1 ) * this.burst.speed;
			const h = d.heading * Math.PI / 180;
			ve += Math.cos( h ) * side;
			vn -= Math.sin( h ) * side;
			// In a hoop run never faster over the ground than its world's boost's top (HOOP_HEADROOM of
			// it: challenge-rules.js's fastestFor, the Worker's check), its speed and the burst together:
			// a dash at that top would otherwise go past it (Phobos's, the slowest, soonest). (A hair under,
			// so the sum's rounding never puts it over.)
			const most = this.course ? this.course.boost * HOOP_HEADROOM * 0.999 : Infinity;
			const across = Math.hypot( ve, vn );
			if ( across > most ) {

				ve *= most / across;
				vn *= most / across;

			}

		}

		if ( d.wind && this.phase !== 'folding' && ! this.rolls ) {

			ve += d.wind.east * PLANE_DRIFT;
			vn += d.wind.north * PLANE_DRIFT;

		}

		const speed = Math.hypot( ve, vn );
		let distance = speed * dt;
		if ( distance < 1e-6 ) return;
		const de = ve / speed, dn = vn / speed;
		_b.set( - de, 0, dn );
		let travel = distance, wall = null;
		const look = () => {

			travel = distance;
			wall = null;
			for ( const share of [ 0.3, 0.7 ] ) {

				enuToLocal( d.east, d.north, d.y + d.height * share, _a );
				const hit = d.cast( _a, _b, distance + d.front );
				if ( ! hit?.face ) continue;
				const normal = _a.copy( hit.face.normal ).transformDirection( hit.object.matrixWorld );
				if ( Math.abs( normal.y ) >= 0.5 ) continue;
				const free = Math.max( 0, hit.distance - d.front );
				if ( free >= travel ) continue;
				travel = free;
				// (Which way it faces, east and north, back at the plane.)
				const flat = Math.hypot( normal.x, normal.z ) * ( normal.x * _b.x + normal.z * _b.z > 0 ? - 1 : 1 );
				wall = { travel, east: - normal.x / flat, north: normal.z / flat };

			}

		};

		look();
		for ( let i = 0; wall && i < 3 && d.flownInto && ! this.course; i ++ ) {

			// (Up to it first: at speed it's metres off yet.)
			d.east += de * travel;
			d.north += dn * travel;
			distance -= travel;
			travel = 0;
			const met = d.flownInto( ve, vn, wall );
			if ( met === 'crashed' ) return true;
			if ( met === 'slid' ) return;
			if ( met !== 'through' ) break;
			look();

		}

		if ( travel < distance ) {

			if ( d.speed > 8 ) d.hud.flash( 'Bonk!' );
			// (A hoop run's plane never hovers: knocked down to its least.)
			d.speed = this.course && ! this.course.held ? this.course.least : 0;

		}

		d.east += de * travel;
		d.north += dn * travel;

	}

	// The ground's height under ( east, north ), looked for from just over y as far down as it
	// could be: null if none is found. (Where a drive has none so high up, its simple land's: `landUnder`.)
	groundUnder( east, north, y ) {

		const d = this.driver;
		enuToLocal( east, north, y + 2, _a );
		const hit = d.cast( _a, DOWN, Math.max( 400, this.height + 3000 ) );
		return hit ? hit.point.y : d.landUnder?.( east, north ) ?? null;

	}

}

// DOWN held: Shift (or, falling out of it, `withB`, B too: the DOWN button on a touch screen then).
// Flying, B is the boost (PLANE_BOOST) instead.
function downHeld( keys, withB = false ) {

	return keys.has( 'ShiftLeft' ) || keys.has( 'ShiftRight' ) || withB && keys.has( 'KeyB' );

}

// The kit that makes a ride a plane, sized to it: wings that swing down from its sides with a jet
// under each, and a fin that rises at the back. On `pivot`, the ride's (facing -Z), sized to `box`,
// the ride's box in the pivot's own frame. update( dt, deploy, thrust ): deploy from 0 (folded away,
// hidden) to 1 (out), the jets' glow by the thrust. The ride's own parts that can join in (its
// wheels, folding flat as fans: cars.js, kart.js) do so through onDrive's `plane`. For a car seen
// driving with you (ghosts.js) too: `noRay` keeps rays off it there.
export function createPlaneKit( { pivot, box, noRay = null } ) {

	const width = box.max.x - box.min.x;
	const length = box.max.z - box.min.z;
	const height = box.max.y - box.min.y;
	const midX = ( box.min.x + box.max.x ) / 2;
	const midZ = ( box.min.z + box.max.z ) / 2;
	const kit = new Group();
	kit.name = 'plane kit';
	pivot.add( kit );

	const skin = new MeshStandardMaterial( { color: 0xdde3ea, metalness: 0.55, roughness: 0.35 } );
	const trim = new MeshStandardMaterial( { color: 0x3de0ff, emissive: 0x3de0ff, emissiveIntensity: 0.8, metalness: 0.2, roughness: 0.4 } );
	const glow = new MeshBasicMaterial( { color: 0x8ff0ff, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false } );
	const materials = [ skin, trim, glow ];
	const geometries = [];
	const keep = geometry => ( geometries.push( geometry ), geometry );

	// A wing: tapered and swept back, from its root at the body's side out along +X, lying flat.
	const span = Math.max( 0.9, width * 0.95 );
	const root = length * 0.34;
	const tip = length * 0.14;
	const sweep = length * 0.16;
	const thick = Math.max( 0.04, height * 0.04 );
	const shape = new Shape();
	shape.moveTo( 0, 0 );
	shape.lineTo( span, sweep );
	shape.lineTo( span, sweep + tip );
	shape.lineTo( 0, root );
	shape.closePath();
	// (Extruded along +Z and laid flat: the shape's y goes back along +Z, its depth down.)
	const wingGeometry = keep( new ExtrudeGeometry( shape, { depth: thick, bevelEnabled: false } ).rotateX( Math.PI / 2 ).translate( 0, thick, - root * 0.45 ) );
	const tipGeometry = keep( new CylinderGeometry( thick * 0.9, thick * 0.9, tip, 8 ).rotateX( Math.PI / 2 ) );
	const podRadius = Math.max( 0.08, Math.min( width, height ) * 0.09 );
	const podLength = root * 0.9;
	const podGeometry = keep( new CylinderGeometry( podRadius * 0.8, podRadius, podLength, 14 ).rotateX( Math.PI / 2 ) );
	const flameGeometry = keep( new CylinderGeometry( podRadius * 0.75, podRadius * 0.15, podLength * 0.9, 12, 1, true ).rotateX( - Math.PI / 2 ) );
	const wingY = box.min.y + height * 0.42;
	const wings = [ - 1, 1 ].map( side => {

		const hinge = new Group();
		hinge.position.set( midX + side * width * 0.45, wingY, midZ - length * 0.02 );
		const wing = new Group();
		wing.scale.x = side;
		hinge.add( wing );
		wing.add( new Mesh( wingGeometry, skin ) );
		const light = new Mesh( tipGeometry, trim );
		light.position.set( span, thick / 2, - root * 0.45 + sweep + tip / 2 );
		wing.add( light );
		const pod = new Mesh( podGeometry, skin );
		pod.position.set( span * 0.45, - podRadius * 0.6, - root * 0.45 + sweep * 0.45 + podLength * 0.45 );
		wing.add( pod );
		const flame = new Mesh( flameGeometry, glow );
		flame.position.set( 0, 0, podLength * 0.5 + podLength * 0.45 );
		pod.add( flame );
		kit.add( hinge );
		return { hinge, wing, side, flame };

	} );

	// The fin: a swept blade on the roof at the back.
	const finShape = new Shape();
	const finHeight = Math.max( 0.5, height * 0.55 );
	const finRoot = length * 0.26;
	finShape.moveTo( 0, 0 );
	finShape.lineTo( finRoot, 0 );
	finShape.lineTo( finRoot, finHeight );
	finShape.lineTo( finRoot * 0.55, finHeight );
	finShape.closePath();
	const finGeometry = keep( new ExtrudeGeometry( finShape, { depth: thick, bevelEnabled: false } ).rotateY( - Math.PI / 2 ).translate( thick / 2, 0, 0 ) );
	const fin = new Group();
	fin.position.set( midX, box.max.y - height * 0.08, box.max.z - finRoot * 1.05 );
	const blade = new Mesh( finGeometry, skin );
	fin.add( blade );
	const stripe = new Mesh( keep( new CylinderGeometry( thick * 0.8, thick * 0.8, finRoot * 0.45, 6 ).rotateX( Math.PI / 2 ) ), trim );
	stripe.position.set( 0, finHeight * 0.98, finRoot * 0.78 );
	fin.add( stripe );
	kit.add( fin );

	kit.traverse( object => {

		if ( ! object.isMesh ) return;
		object.castShadow = object.material !== glow;
		// Not something to stand on or bump into (see blocks in walk.js): it's part of the vehicle.
		object.userData.noCollide = true;
		if ( noRay ) object.raycast = noRay;

	} );

	let flicker = 0;
	const update = ( dt, deploy, thrust ) => {

		kit.visible = deploy > 0.01;
		// Out of the body's sides, folded up against them, then swung down flat.
		const out = MathUtils.smoothstep( deploy, 0, 0.55 );
		const down = MathUtils.smoothstep( deploy, 0.3, 1 );
		for ( const { hinge, side } of wings ) {

			hinge.scale.setScalar( Math.max( 0.001, 0.25 + 0.75 * out ) );
			hinge.rotation.z = side * ( 1 - down ) * 1.45;

		}

		fin.scale.set( 1, Math.max( 0.001, MathUtils.smoothstep( deploy, 0.45, 1 ) ), 1 );
		flicker += dt * 30;
		const burn = deploy * ( 0.35 + 0.65 * thrust ) * ( 0.9 + 0.1 * Math.sin( flicker ) );
		glow.opacity = burn;
		for ( const { flame } of wings ) flame.scale.set( 1, 1, 0.4 + burn );

	};

	update( 0, 0, 0 );
	return {
		group: kit,
		update,
		// What comes off it in a crash, its jets out.
		pieces() {

			glow.opacity = 0;
			return [ ...wings.map( ( { hinge } ) => hinge ), fin ];

		},
		dispose() {

			kit.removeFromParent();
			for ( const geometry of geometries ) geometry.dispose();
			for ( const material of materials ) material.dispose();

		},
	};

}
