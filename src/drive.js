import { BufferGeometry, Box3, DoubleSide, Euler, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Raycaster, SphereGeometry, Vector3 } from 'three';
import { PLACED_ORDER } from './draw-order.js';
import { enuToLocal, headingToYaw, localToEnu, yawToHeading } from './geo.js';
import { blocks, isTyping } from './walk.js';
import { PLAYER } from './config.js';
import { createDriveFx } from './drive-fx.js';
import { PARACHUTE, PlaneMode, chuteSink, dropPull, dropTerminal } from './plane.js';
import { createTyreTracks } from './drive-tracks.js';
import { createDriveShadow } from './drive-shadow.js';
import { HIT_SPIN, OVERSTEER, oversteer, spinFromHit, surfaceHandling } from './drive-surface.js';
import { PhysicsCar, loadPhysics } from './drive-physics.js';
import { ease, pedal, straighten, turnLimit, windWheel, wrap } from './drive-feel.js';

// Race mode: drive a placed vehicle at highway speeds. Arcade physics rather than a simulation:
// the vehicle follows the ground under its wheels, keeps its upward speed off ramps and crests so
// it can jump, and stops dead when it hits a wall or anything else solid.
//
// Four options, off unless an app asks (World Drive turns them on): `fly`, where holding F
// lifts the vehicle off and flies it, and letting go glides it back down; `booster`, a rocket on B
// that pushes well past the top speed while its gauge lasts, and held at full speed goes
// supersonic, with a sonic boom; `drift`, kart handling: sharp
// steering at low speed, and drifts on Space that pay out a boost; and `crash: 'launch'`, where
// hitting something bounces the vehicle off it and throws it into the air, and in the air it can
// spin, flip and roll for tricks that score when it lands on its wheels (crash: 'stop', the
// default, stops it dead). With any of these three on, driving has World Drive's feel too: the
// body leaning on its springs as it speeds up, brakes and turns, tyre smoke and wheelspin floored
// from a standstill, the camera jolted as the booster lights, and bursts for each of those
// moments (drive-fx.js); without them it drives and looks as it always has. And `water`, also off
// unless an app gives one (World Drive's drive-app/water.js, which tells water from ground on
// Google's mesh): every vehicle drives on water as on the ground (it's ground in the mesh), and one
// whose tuning says it `floats` (a hovercraft) throws up spray behind it there.
//
// And `plane`, off unless an app asks: T turns the vehicle into a little plane (plane.js) that
// goes faster the higher it flies, and T again lands it. As one it does the car's rolls and loops
// on top of how it flies (with stunts on), scored by plane-tricks.js's bounded rules and paid
// through payTricks as a jump's are; nothing else of the car's goes with it (no drifts, hops or
// boost), and the run carries on once it's down. canPlane() may say why it can't be one just now
// (a challenge's run going), and onPlane( on ) hears it change.

const KMH = 3.6;
const GRAVITY = 9.81;
// A hop (Space, tapped) leaves the ground at JUMP_SPEED m/s: about 5 m up, over a car or a barrier.
// Its own time in the air (2 × JUMP_SPEED / g, about 2 s) isn't big air: only what more a ramp or a
// drop gives it is (see tricksOf).
const JUMP_SPEED = 10;
// The ground is looked for this far (m) under the wheels; fallen this far (m) under where it last
// stood, with none found, it's put back there. Both further in low gravity (by 1 / gravity), where
// a jump goes higher over the ground falling away beneath it; but never put back from further down
// than FALL_MOST (the Moon's 1.2 km and Mars's 0.5 km are under it): on Vesta, at a fortieth of
// the Earth's gravity, 200 m by that would be 8 km, over four minutes of falling with nothing
// under it.
const REACH_DOWN = 400;
// No upgrades (see setTuning).
const NO_TUNING = Object.freeze( { engine: 1, turbo: 1, air: 1, springs: 1 } );
// How far over itself (m) a vehicle with no ground under it looks for ground it has ended up under
// (a finer tile's road come in over the coarse one it stood on: see update).
const SKIN_LOOK = 40;
// The ball cam (World Drive's ball-roll.js) looks up at most this steeply (degrees).
const FOCUS_UP = 22;
// ...and keeps the vehicle at least this far (degrees) inside the bottom of the view.
const FOCUS_ROOM = 8;
const FALL_RESET = 200;
const FALL_MOST = 1500;
// Ground this much below the wheels means the vehicle has left it (off a ramp or a crest).
const LEAVE_GROUND = 0.35;
// On the ground, the ground under the axles is looked for from this far (m) over the wheels, or
// its top bumper if higher (what's lower that the bumpers didn't stop, it climbs: a monster truck
// over a car), plus as far as it went this step (as steep as 45° climbing). From higher, a
// carport's roof, a scaffold run or a parked excavator's arm that the bumpers pass under is taken
// for the ground, and the vehicle is put on top of it as soon as an axle is under it.
const STEP_UP = 1;
// Getting out, the walker stands this far (m) out from the vehicle's side, back or front.
const STEP_OUT = 1.2;
// Hitting a wall faster than this (m/s) into it says "Crash!" (and squashes and shakes it).
const CRASH_FLASH = 3;
// A hit this hard (m/s lost in a step) in real physics is felt as a crash (see physicsHit).
const PHYSICS_HIT = 5;
// Coming down faster than this (m/s) throws up dust as it lands, a puff off each rear tyre; faster
// than LAND_HARD, a ring of it.
const LAND_SOFT = 2.5;
const LAND_HARD = 5;
// The cameras keep this far (m) in front of anything between them and the vehicle.
const CAMERA_CLEARANCE = 0.4;
// The road's buzz through the chase view at the ride's top speed (m the look point moves, 8 m out:
// about a fifth of a degree), less below it (by the square of the share), none off the ground.
const ROAD_BUZZ = 0.035;
// How far (m) a gravel road rattles the view.
const GRAVEL_SHAKE = 0.035;
// At full boost, the air buffeting the view this much (m at the point it looks at, see placeCamera).
const BUFFET = 0.03;
// ...and the chase camera this far outside the vehicle's own box, boom and all. With less room
// than ROOM behind the vehicle (backed up to a wall) it looks on from above instead.
const OWN_CLEARANCE = 0.3;
const ROOM = 1;
// The wheel moves the chase camera nearer or farther, by this much a notch, between these shares
// of its usual distance (see zoomChase).
const CHASE_STEP = 1.15;
const CHASE_ZOOM = [ 0.5, 4 ];
// Bumper rays look for walls at these heights (m) over the ground under the vehicle, or lower on a
// small one. The low row catches a jersey barrier or a lock block (0.8 m), which a pickup's 0.9 m
// ray passed over, so it drove up and over them; the high one what stands on legs or wheels.
const BUMPERS = [ 0.5, 1.0 ];
// In the cab, the view starts just past (by CAB_MARGIN) a cab whose windscreen isn't see-through
// (painted on), if it's this near (m).
const CAB_SHELL = 1.6;
const CAB_MARGIN = 0.35;

// Flying: climb (m/s) while F is held, slowing to a hover this high (m) over the ground; glide
// down (m/s) once it's let go; turn rate (°/s) at full steer.
const FLY_CLIMB = 7;
const FLY_CEILING = 150;
const FLY_GLIDE = 3;
const FLY_YAW = 75;
// Booster: held down, it burns a full gauge in BOOST_TIME s; let go and it stops, and the gauge
// refills in BOOST_RECHARGE s. Firing pushes at BOOST_ACCEL m/s² up to BOOST_SPEED times the top
// speed. It needs BOOST_MIN of the gauge to light (but, once lit, burns down to empty if held).
// Off the ground it pushes the way the nose points (see pushAlongNose): nose up it climbs, at most
// BOOST_CLIMB m/s, and nose down or back it dives or slows; along the ground never past BOOST_SPEED.
const BOOST_TIME = 2.5;
const BOOST_RECHARGE = 8;
// As a plane's boost (boostPlane), a full gauge lasts this long (s): longer than on the road, the sky
// being bigger.
const PLANE_BOOST_TIME = 4;
const BOOST_ACCEL = 28;
const BOOST_SPEED = 2;
// A boost rush (rush(): World Drive's Discoveries, never in a challenge's run) lets the booster push
// on up to RUSH_SPEED times the top speed while it lasts, so its free boost is more speed, not only
// more of the same.
const RUSH_SPEED = 3;
const BOOST_MIN = 0.15;
const BOOST_CLIMB = 20;
// Supersonic: boosting at `near` or more of the booster's top speed for `after` s goes supersonic,
// with a sonic boom and streaks of air past it (drive-fx.js), a shake, and the view a little wider
// (`warp`, eased in and out at `ease` 1/s, which an app adds to its field of view). It lasts,
// boosting or not, until the speed drops under `below` of that top speed: after the gauge runs
// out, a moment more as it slows.
const SUPERSONIC = { near: 0.85, after: 0.75, below: 0.75, ease: 4, shake: 0.25 };
// The feel (with the booster, drifts or stunts on): the body leans on its springs, nose up as it
// surges ahead and down under the brakes (`pitch` rad for each m/s² it speeds up or slows), and out
// of a turn (`roll` rad for each m/s² across it, less while drifting, which leans it already), at
// most `most` rad either way, scaled by its handling's squash (a soft ride leans more). The springs
// (`stiffness` 1/s², `damping` 1/s) let it settle with a little bounce. The booster lighting kicks
// its nose up at `kick` rad/s besides. It leans about the wheels on the low side, so they stay on
// the ground. Its speed changing by `jump` m/s or more in a frame (put back on the road at a stop,
// say), it wasn't speeding up or slowing down at all.
const BODY = { pitch: 0.004, roll: 0.0025, most: 0.07, stiffness: 90, damping: 9, kick: 0.9, drifting: 0.4, jump: 8 };
// Floored from a standstill, its rear tyres spin up for `time` s at most, or until it's going
// `until` m/s: smoking (drive-fx.js) and turning as if it were going `extra` m/s faster.
const SPIN = { time: 0.9, until: 9, extra: 12 };
// The camera jolted (see jolt), each on a spring that rings out in about a third of a second: the
// field of view punched wider (degrees, `punch`, which an app adds to its own as it does `warp`)
// and the view nodded up (shares of the vehicle's height). JOLTS: how much, for the booster
// lighting, a mini-turbo (for each level) and the sonic boom. A hit kicks it the other way, pulled
// in and dipped, by HIT_JOLT's first share and its second for each share of the hardest hit; coming
// down hard nods it down by LAND_NOD.
const JOLT = { stiffness: 120, damping: 16, gain: 25 };
const JOLTS = { ignite: [ 5, 0.35 ], turbo: [ 1.2, 0.12 ], boom: [ 7, 0.45 ] };
const HIT_JOLT = [ [ - 1.5, - 0.1 ], [ - 4, - 0.25 ] ];
const LAND_NOD = - 0.15;
// A hit hard enough for WHAM! holds its sparks and bits still for this long (s): drive-fx.js's own
// time, never the drive's.
const HIT_HITCH = 0.06;
// Kart handling: the most it turns (°/s) at full lock, from walking pace to top speed.
const KART_YAW = [ 150, 55 ];
// Realistic driving (World Drive's pause-menu switch, `realistic`; never in a challenge's run): it
// steers as a car does, by its turning circle (bicycle model: the turn rate is speed over wheelbase
// times the tangent of the wheels' angle), with less lock the faster it goes (half of it at `fade`
// m/s), the wheel turned at `steer` 1/s rather than snapped; its tyres hold at most `grip` g across
// (times the ground's: the far worlds' dust), so a bend taken too fast runs wide, the tyres
// squealing; and the way it travels follows its nose at `follow` 1/s. Space is a handbrake: the rear
// steps out (its turn `handbrake` times as quick, travel following at `slide`) and it slows at
// `drag` of its grip. Speeding up and braking are held to the tyres' grip too, and it rolls on when
// let go of (`roll` m/s² and `air` per (m/s)²), slowed by the engine (`engine` m/s²).
const REAL = { fade: 22, steer: 3.5, grip: 0.95, follow: 9, handbrake: 1.9, slide: 1.4, drag: 0.6, roll: 0.15, air: 0.0004, engine: 0.35 };
// Hills (World Drive, on every world; never in a challenge's run, whose boards were set on the
// level): on the ground the slope pulls it back going up and on going down, by the world's gravity
// along it (g × sin of the climb, `pull` of it), as Real physics' Rapier world does. Real roads are
// at most about a third as steep (San Francisco's Filbert Street: 31.5 %), and Google's mesh has
// lumps far steeper (a building's skirt), so the pull is held to `most` of g. Downhill it may run
// past its top speed, by up to `over` of it on the steepest, and eases back after; let go of at a
// standstill (under `hold` m/s, not on the gas or the brake) it stays put, as on an auto-hold, rather
// than creeping off down every gentle tilt.
const SLOPE = { pull: 1, most: 0.3, over: 0.25, hold: 0.5 };
// Drifts start above DRIFT_MIN m/s, with a hop of DRIFT_HOP m/s. They turn at DRIFT_YAW °/s
// steering out of the turn to into it, and the way the kart travels follows its nose at
// DRIFT_SLIP (1/s) while sliding, GRIP when not: sliding about 35° wide of its nose round a
// steady turn. Drifting this long (s) earns each boost level, which pays out at once with a kick
// of `kick` m/s and then pushes for `time` s up to `speed` times the top speed: strong and short.
// Space pressed without steering waits to see: held, then steered, it drifts with no hop (the
// DRIFT button is pressed before steering); let go within HOP_TAP s, it hops.
//
// Drifts chain: pressing Space again within DRIFT_CHAIN s of letting go of one, steering, starts
// the next drift at once on the ground, with no hop, so left-right-left S-turns flow. (Each one
// used to hop first, and a hop kept it off the ground for half a second.) Space held as it lands
// at POWERSLIDE.min° or more off the way it's going (up to POWERSLIDE.max°) powerslides: it keeps
// its speed and slides on the way it was going, sideways, into a drift that way, keeping `keep` of
// its speed, instead of losing what was sideways.
const DRIFT_MIN = 5;
const DRIFT_HOP = 1.8;
const DRIFT_CHAIN = 0.35;
const POWERSLIDE = { min: 12, max: 120, keep: 0.97 };
const DRIFT_YAW = [ 40, 110 ];
const DRIFT_SLIP = 2;
const GRIP = 12;
const DRIFT_LEVELS = [ 0.7, 1.5, 2.5 ];
const DRIFT_BOOSTS = [ { time: 0.4, speed: 1.3, kick: 2.5, name: 'Drift boost' }, { time: 0.6, speed: 1.4, kick: 3.5, name: 'Big drift boost' }, { time: 0.85, speed: 1.5, kick: 5, name: 'Mega drift boost' } ];
const DRIFT_BOOST_ACCEL = 24;
const HOP_TAP = 0.3;
// R puts the vehicle back on the ground this far ahead (m). Pressing on for STUCK_TIME s at under
// STUCK_SPEED m/s says how to get unstuck.
const RESPAWN_AHEAD = 4;
const STUCK_TIME = 2;
const STUCK_SPEED = 0.3;

// crash: 'launch'. Met at under SCRAPE_ANGLE° a wall is scraped along, losing SCRAPE_LOSS times
// the speed into it. Slower than BUMP_MIN m/s into it the vehicle stops against it as with 'stop',
// so pressing on into a wall never jitters. Harder, it keeps TANGENT_KEEP of its speed along the
// wall and bounces back with RESTITUTION of its speed into it (at most BOUNCE_MAX m/s across the
// ground, so it isn't flung far); slower than LAUNCH_MIN m/s that's a knock back along the ground,
// and from LAUNCH_MIN it's also thrown up at LAUNCH.base + LAUNCH.gain m/s for each m/s into the
// wall, at most LAUNCH.max: a 0.4 m hop at 22 km/h, 3.5 m at 80, 7.7 m at 120 and never more than
// 8.6 m. (Launched from LAUNCH_MIN of 3 m/s, holding the gas a couple of metres from a wall hopped
// against it over and over, a "Wall bounce" each time.) Only a hit of BOUNCE_SCORE m/s or more
// (BOING! and WHAM!) scores as a wall bounce.
const SCRAPE_ANGLE = 15;
// walls: 'slide' (stunts on, but walls don't throw it about: see slide). Met at under SLIDE_STOP°
// (from along it) a wall turns the vehicle along it, losing SLIDE_LOSS times the speed into it;
// more square on than that, it stops against it as with crash: 'stop'.
const SLIDE_STOP = 65;
const SLIDE_LOSS = 0.5;
const SCRAPE_LOSS = 0.25;
const BUMP_MIN = 3;
const LAUNCH_MIN = 6;
const BOUNCE_SCORE = 9;
const TANGENT_KEEP = 0.85;
const RESTITUTION = 0.4;
const BOUNCE_MAX = 16;
const LAUNCH = { base: 0.6, gain: 0.35, max: 13 };
// The hit sets it spinning: about the upright by the push at the corner that hit (YAW_KICK of what
// a rigid box would get, which is wilder than fun), nose up and over backwards by PITCH_KICK rad/s
// per m/s of a hit square on with its nose (a backflip, if it's helped round), and over sideways
// by ROLL_KICK per m/s of a hit on its side; each at most SPIN_MAX rad/s. A second hit in the same
// jump kicks half as hard. A wall it bounced off is kept clear of for WALL_GUARD s as it turns.
const YAW_KICK = 0.3;
const PITCH_KICK = 0.075;
const ROLL_KICK = 0.05;
const SPIN_MAX = 4.5;
const WALL_GUARD = 0.6;
// In the air it turns as it was set spinning, slowing by AIR_DAMP (1/s), and A/D spin it, W/S flip
// it and Q/E (or Space with A/D, for touch) roll it, at up to AIR_RATE rad/s reached at AIR_ACCEL
// rad/s², a big vehicle more slowly (see start). Let go of the key and that turn stops at AIR_STOP
// (1/s), going on about 45° from full speed, so a flip can be landed. Keys already held KEY_GRACE
// s before it left the ground count only once pressed again, so holding the gas off a ramp
// doesn't flip it. With nothing pressed and under ASSIST_TILT° from upright, it eases toward the
// way it's flying at ASSIST (1/s), as a plain jump does, and on the way down what's left of a hit's
// tumble (or of a flip let go of) dies away at STEADY (1/s), so it lands: a hit at up to 160 km/h
// tips it back 25° to 45° and it comes down on its wheels (left to spin on, one at 60 to 100 km/h
// came down at 43° to 50° and wiped out). A harder one (the booster) still turns it past
// ASSIST_TILT and over: finish the backflip, or wipe out. Spins about the upright carry on: they
// don't stop it landing.
const AIR_RATE = { yaw: 6.5, pitch: 5.5, roll: 6.5 };
const AIR_ACCEL = 22;
const AIR_DAMP = 0.6;
const AIR_STOP = 6;
const KEY_GRACE = 0.25;
const ASSIST = 1.5;
const ASSIST_TILT = 60;
const STEADY = 3;
// Flying (F), Space with W/S flips and with A/D (or Q/E) rolls; let go and it slows at
// FLIGHT_DAMP and rights itself at FLIGHT_RIGHTING (1/s).
const FLIGHT_DAMP = 4;
const FLIGHT_RIGHTING = 3;
// It lands within LAND_TILT° of upright. Past that it's a wipeout: a short tumble, thrown up at
// up to WIPE_HOP m/s and keeping WIPE_KEEP of its speed, then RIGHT_TIME s rolling back onto its
// wheels where it comes down (falling WIPE_FALL times as fast meanwhile).
const LAND_TILT = 40;
const WIPE_HOP = 3;
const WIPE_KEEP = 0.5;
const RIGHT_TIME = 0.55;
// In a wipeout's tumble it comes down this many times as fast as it falls otherwise: thrown, then
// slammed back down, not floating.
const WIPE_FALL = 3;
// With `tumbles` on (City Drive), a wipeout at speed rolls on over and over instead, the way it was
// going, before it rights itself: it keeps TUMBLE.keep of its speed as it goes over and `bounce` of it
// at each bounce, one bounce for every `each` m/s it came down with (at most `most`), up at `lift` of
// the speed it hit the ground at (from `hop[0]` to `hop[1]` m/s), turning at up to `spin` rad/s and
// falling `fall` times as fast as it falls otherwise.
const TUMBLE = { keep: 0.8, bounce: 0.74, each: 9, most: 4, lift: 0.4, hop: [ 2.4, 6 ], spin: 8, fall: 1.4, least: 7 };
// Tricks are whole turns in the air, give or take SPIN_TOL° for spins (a 180 counts) and FLIP_TOL°
// for flips and rolls (as far off as it can land), and BIG_AIR s or more off the ground. POINTS
// for each (air: per second); two or more in one jump are a combo, COMBO_BONUS times the points.
// A jump's points are multiplied by the combo multiplier, which goes up by one for each trick
// landed, to MULT_MAX, and back to 1 on a wipeout or after CHAIN_TIME s without landing a trick.
// Landing tricks tops up the booster by TRICK_GAUGE each and, landing going forward, gives a burst
// of speed (TRICK_BOOST, as a drift boost: `time` s and `each` more per trick, at most `max`).
const SPIN_TOL = 25;
const FLIP_TOL = 40;
const BIG_AIR = 1.5;
const POINTS = { spin: 300, flip: 1000, roll: 800, bounce: 150, air: 300 };
const COMBO_BONUS = 1.5;
const MULT_MAX = 10;
const CHAIN_TIME = 6;
const TRICK_GAUGE = 0.2;
const TRICK_BOOST = { speed: 1.25, time: 0.3, each: 0.15, max: 0.9 };
const BEST_KEY = 'drive.stunt-best';
// The scoring rules as numbers, for the "How scoring works" card (drive-app/scoring.js), so what it
// says is always what the game does.
export const SCORING = { points: POINTS, spinTol: SPIN_TOL, flipTol: FLIP_TOL, bigAir: BIG_AIR, combo: COMBO_BONUS, multMax: MULT_MAX, chainTime: CHAIN_TIME, landTilt: LAND_TILT, bounceMin: BOUNCE_SCORE, gauge: TRICK_GAUGE };
// Hits and landings squash the model, which springs back: a spring of `stiffness` (1/s²) and
// `damping` (1/s), kicked at `hit` per m/s into a wall and `land` per m/s coming down, so it's
// quick (about 0.3 s) and never more than `max` of its size. The camera shakes by SHAKE m per m/s
// into a wall, at most SHAKE_MAX, dying away at SHAKE_DECAY (1/s).
const SQUASH = { stiffness: 320, damping: 11, hit: 0.1, land: 0.2, max: 0.22 };
const SHAKE = 0.025;
const SHAKE_MAX = 0.8;
const SHAKE_DECAY = 6;
// The chase camera turns round after the vehicle at most this fast (°/s), so a wipeout that ends
// facing back the way it came swings it round in a second rather than whipping it. Thrown into the
// air, it eases up and down after the vehicle at AIR_CAMERA (1/s), at most AIR_LAG m behind it,
// so the vehicle is seen to fly up and come down. (With no limit, falling 40 m off a bridge left
// it 10 m above, looking down at a speck.)
const VIEW_TURN = 180;
// Free look (lookBy: World Drive's look.js, a mouse dragged or a finger swiped over the view): the
// view turned round the vehicle by any heading and tilted LOOK_PITCH° down to up, without steering.
// Let go, it stays where it was put while the vehicle is still (slower than LOOK_STILL m/s, and not
// a plane), so a stop can be looked round; moving, it waits LOOK_HOLD s and then swings back
// behind at LOOK_BACK (1/s, most of the way in about a second).
const LOOK_PITCH = [ - 55, 25 ];
const LOOK_STILL = 1.5;
const LOOK_HOLD = 1;
const LOOK_BACK = 2.5;
const AIR_CAMERA = 3;
const AIR_LAG = 3;
// What a hit says, by how hard it was (m/s into it), and how the HUD shows it (drive-hud.js).
const WORDS = [ [ 18, 'WHAM!', 'wham' ], [ 9, 'BOING!', 'boing' ], [ 0, 'BONK!', 'bonk' ] ];
// Water (the `water` option): under a vehicle that floats, on the ground, it's looked for every
// WATER_EVERY s, for its spray.
const WATER_EVERY = 0.2;
// Told once, the first time it's thrown into the air.
const AIR_HINT = 'In the air: A/D spin · W/S flip · Q/E roll';
// A plane's trick keys besides Q/E (plane.js's trickInput): Z and X loop it, and , . and / roll and
// loop it from by the arrow keys. Driving keys only with a plane and stunts on (World Drive): /
// is otherwise the globe's (drive-app/main.js), which isn't up while driving.
const PLANE_TRICK_KEYS = [ 'KeyZ', 'KeyX', 'Comma', 'Period', 'Slash' ];

// How a vehicle handles, which its tuning can change as "handling" (see specFor): whatever it
// leaves out is as the constants above have it, so a vehicle without any handles as it always
// has. grip, slip, driftYaw and turn are GRIP, DRIFT_SLIP, DRIFT_YAW and KART_YAW; lock is the
// steering's full lock (°) near standstill; landTilt is LAND_TILT; bumpers are BUMPERS (m over the
// ground), here not lowered for a small vehicle, and set over a car's roof a vehicle drives up
// onto cars rather than into them. The rest are shares: drag of the rolling resistance and air
// drag, gravity of gravity in the air, launch of how hard (and how hard at most) a hit throws it
// up, air of how fast the keys turn it in the air (at most a kart's rate), kick of how hard a hit
// sets it spinning, squash and shake of a hit's squash and the camera's shake, and rebound of a
// hard landing's speed that it bounces back up with. pivot (°/s) turns it on the spot, as tracks or
// a skid steer's wheels do: at a standstill it turns that fast with the steering, easing out by
// PIVOT_FADE m/s, where its wheels' own steering has taken over (0, none, for anything on wheels).
const HANDLING = { grip: GRIP, slip: DRIFT_SLIP, driftYaw: DRIFT_YAW, turn: KART_YAW, lock: 35, landTilt: LAND_TILT, bumpers: null, drag: 1, gravity: 1, launch: 1, air: 1, kick: 1, squash: 1, shake: 1, rebound: 0, pivot: 0 };
const PIVOT_FADE = 3;
// On a far world, a hit scores a wall bounce at most once in this many seconds (spinOut).
const SPIN_PAY = 3;
// The share of the wind (m/s) a vehicle in the air is carried along by: off a jump, and flying.
const AIR_DRIFT = 0.3;
// A storm's gale on the road (see move): the share of the wind across the car's way it's pushed
// sideways by, and the most (m/s).
const GALE_PUSH = 0.1;
const GALE_PUSH_MOST = 3;
const PLANE_DRIFT = 0.7;
const _trackL = new Vector3();
const _trackR = new Vector3();
const _trackU = new Vector3();
const _trackM = new Matrix4();
// How hard (0..1) the tyres must scrub on the Earth's roads before they leave skid marks.
const SKID_FROM = 0.15;

// Tuning per vehicle; others use the default. Speeds in km/h, acceleration in m/s².
const SPECS = {
	default: { topSpeed: 160, accel: 6, brake: 11, reverse: 30 },
	'semi-tractor-w900': { topSpeed: 120, accel: 2.8, brake: 7, reverse: 15 },
	'haul-truck-hd465': { topSpeed: 70, accel: 1.8, brake: 5, reverse: 12 },
	'flatbed-trailer': { topSpeed: 100, accel: 2.5, brake: 7, reverse: 10 },
};

const _origin = new Vector3();
const _dir = new Vector3();
const _ahead = new Vector3();
const _box = new Box3();
const _size = new Vector3();
const _target = new Vector3();
const _look = new Vector3();
const _normal = new Vector3();
const _eye = new Vector3();
const _toCamera = new Vector3();
const _back = new Vector3();
const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();
const _n = new Vector3();
const _x = new Vector3();
const _y = new Vector3();
const _z = new Vector3();
const _axis = new Vector3();
const _q = new Quaternion();
const _euler = new Euler();
const _attitude = new Quaternion();
const _contact = new Vector3();
const _nose = new Vector3();
const DOWN = new Vector3( 0, - 1, 0 );
const UP = new Vector3( 0, 1, 0 );
const LEVEL = new Quaternion();
const _turn = new Quaternion();
const _velocity = new Vector3();

export class Driver {

	// fly, booster, drift: the options above, all off by default; crash: 'stop' or 'launch'.
	// effects: what drive-fx.js is asked for ({ detail, calm }, see there), which an app may change
	// as it drives; null for its defaults.
	// onScore( run ), with stunts on: called each time a jump's tricks are landed, with the run so
	// far (see runSoFar), for a leaderboard. water: null (the default: no water anywhere), or
	// { look( east, north, y ) }, saying what's under ( east, north ), looked for down from just
	// over y: { level }, the water's surface height there (null where it isn't water). gravity: the
	// world's, as a share of the Earth's (World Drive's Moon: 0.165), which an app may change between
	// drives (see leap).
	constructor( { camera, models, controls, getColliders, hud, onStop, onScore = null, fly = false, booster = false, drift = false, crash = 'stop', walls = 'bounce', water = null, effects = null, gravity = 1, plane = false, canPlane = null, onPlane = null, surfaceOf = null, skidsOf = null } ) {

		this.camera = camera;
		this.models = models;
		this.controls = controls;
		// The level track's upgrades (World Drive's levels.js: tuningAt), as multipliers: none till
		// setTuning says otherwise.
		this.tuning = NO_TUNING;
		this.turbo = 1;
		// A boost rush's seconds left (rush()): boosting doesn't drain the gauge while it lasts.
		this.rushLeft = 0;
		this.springs = 1;
		this.getColliders = getColliders;
		this.hud = hud;
		this.onStop = onStop;
		this.onScore = onScore;
		this.fly = fly;
		this.booster = booster;
		this.drift = drift;
		this.launch = crash === 'launch';
		// With stunts: 'bounce' off walls (and from the ground into the air), or 'slide' along them (the
		// tricks off ramps and jumps all the same). Changed at any time (main.js's trick mode).
		this.walls = walls;
		// Realistic driving (REAL), off unless an app turns it on.
		this.realistic = false;
		// Hills (SLOPE): on unless an app turns them off (World Drive's challenge runs).
		this.slopes = true;
		// How much past its top speed (m/s) the hill it's going down lets it run (see hill).
		this.downhill = 0;
		// How it answers the controls (drive-feel.js's CITY_FEEL), or null for the handling as it was.
		// streetWay( east, north, heading ): how far (°) the street under it runs from the way it faces,
		// or null, for the steering help; backOnRoad( east, north, heading ): spots for R, best first.
		this.feel = null;
		this.streetWay = null;
		this.backOnRoad = null;
		this.help = true;
		// The gas and the brake from a pad's triggers (0..1), beside the keys.
		this.gasShare = 0;
		this.brakeShare = 0;
		// Real physics (drive-physics.js), off unless an app turns it on (setPhysics): whether it's
		// wanted, and the car in Rapier once Rapier has loaded (null till then, or if it can't).
		this.physicsWanted = false;
		this.physics = null;
		this.physicsState = 'off';
		// Pedalled by a real rider (World Drive's ride mode, ride-mode.js), or null: an object whose
		// step( dt, speed, grade, braking ) gives the speed on the ground from the rider's watts, in place
		// of the gas. While it's set there's no booster, hop, drift, flying or plane: a bike, ridden.
		this.pedals = null;
		this.overGrip = 0;
		this.water = water;
		this.gravity = gravity;
		// Ground facing up by less than this (its normal's up: cos of its steepness) is a wall, not a
		// slope to drive up: 0.5, steeper than 60°. A world may drive up steeper (main.js sets it from
		// WORLDS' `steepest`: Phobos, whose crater walls lean 45–75° from its level).
		this.wallNormal = 0.5;
		// The most a car may go on a small world, in m/s (main.js; null for no limit): see move.
		this.most = null;
		// How far over it the ground under the car can come in as it grows finer and still be stood on
		// (a far world's, with no overhangs: main.js); 0 for Earth's, with bridges and roofs over it.
		this.skinUp = 0;
		// The ground's surface where it's driven (drive-surface.js), asked each step: the far worlds'
		// loose dust, or null (the Earth, and World Drive's challenge runs) for the handling as it was.
		this.surfaceOf = surfaceOf;
		// Where it leaves skid marks on the ground when it has no surface (World Drive's Earth: roads,
		// not dust), asked as it's put down: a key for the scene's frame (marks laid in one frame are
		// kept while it's the same, cleared for a new one), or null for none.
		this.skidsOf = skidsOf;
		// And what's under its tyres there, asked each frame where it's set (City Drive, tyre-ground.js):
		// null for hard ground, where they leave rubber as they scrub; `{ soft: true }` for grass, sand or
		// snow, pressed into a track wherever they roll, with `dust` the colour thrown up off it, if any;
		// `{ none: true }` for nothing left at all (afloat).
		this.tyreGround = null;
		this.groove = null;
		// How far (m) off its tracks are seen, or null for as far as they go.
		this.trackFade = null;
		this.resetSurface();
		// The wind, { east, north } (m/s), or null (see move).
		this.wind = null;
		// A real storm's wind on the road, { east, north } (m/s), or null (see move).
		this.gale = null;
		// The colour of the dust a landing throws up (drive-fx.js), or null for the usual grey-beige:
		// another world's own (main.js sets it for each drive).
		this.dust = null;
		// World Drive's feel (see BODY), with any of those on; and whether the camera may move for
		// effect (hits' shakes and the jolts), which an app turns off for those who'd rather it didn't.
		this.lively = booster || drift || this.launch;
		this.motion = true;
		this.effects = effects;
		this.raycaster = new Raycaster();
		this.lookFrom = null;
		this.keys = new Set();
		// When each key last went down (by this.clock, the time driven), for the keys that count in
		// the air (see airKey), and a Space press that may yet be a hop (see release).
		this.pressedAt = new Map();
		this.clock = 0;
		this.spaceTap = null;
		// Stunts (crash: 'launch'): the score this run, its combo multiplier and the best ever; and
		// for onScore, when the run started (by this.clock), its longest air and its best jump.
		this.score = 0;
		this.mult = 1;
		this.best = this.launch ? loadBest() : 0;
		this.scored = null;
		this.runStart = 0;
		this.runAir = 0;
		this.bestAir = 0;
		this.bestJump = null;
		this.hinted = false;
		this.active = false;
		this.cameraMode = 'chase';
		// A ball cam (World Drive's ball-roll.js): `focus()` gives a point in the scene's frame for the
		// chase camera to keep in view while `focusOn` (or null), and `focusView` is the way it looks
		// toward it, eased round (degrees, as the heading).
		this.focus = null;
		this.focusOn = false;
		this.focusView = null;
		// Free look (lookBy): degrees right of and up from the usual view, whether a drag is on, and
		// how long since it let go while moving.
		this.look = { yaw: 0, pitch: 0, held: false, idle: 0 };
		// How far the chase camera is, as a share of its usual distance: kept between drives.
		this.chaseZoom = 1;
		// And farther still with a narrower lens than usual (set by World Drive's page, see driveFov
		// there), so the vehicle stays the size it was on screen.
		this.lens = 1;
		// Machines that aren't driven like a car bring their own controls (see addMachine).
		this.machines = new Map();
		this.machine = null;
		// A place that drives the car by its own rules while it's in it (World Drive's ball arena on
		// Ceres, ball-roll.js): { on, keys, drive( dt, input ), camera( dt, camera ), reset() }, or
		// null. While `on`, see updateArena.
		this.arena = null;
		this.inArena = false;
		this.arenaBoost = false;
		this.arenaScrub = 0;
		// Plane mode (plane.js), with the `plane` option.
		this.aircraft = plane ? new PlaneMode( this ) : null;
		this.canPlane = canPlane;
		this.onPlane = onPlane;

		this.driveKeys = [ 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyR', ...booster ? [ 'KeyB' ] : [], ...this.fly || plane ? [ 'KeyF' ] : [], ...this.launch ? [ 'KeyQ', 'KeyE' ] : [], ...plane ? [ 'KeyT' ] : [], ...plane && this.launch ? PLANE_TRICK_KEYS : [] ];
		window.addEventListener( 'keydown', e => {

			// Browser shortcuts (Ctrl+R, Cmd+F...) are left to the browser, and don't drive or dig.
			if ( ! this.active || isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey ) return;
			if ( this.driveKeys.includes( e.code ) || this.machine?.keys.includes( e.code ) || ( this.arena?.on && this.arena.keys.includes( e.code ) ) ) {

				e.preventDefault();
				if ( e.repeat ) this.keys.add( e.code );
				else this.press( e.code );

			}

			if ( e.code === 'KeyC' && ! e.repeat ) this.toggleCamera();
			if ( ( e.code === 'KeyV' || e.code === 'Escape' ) && ! e.repeat ) {

				// Stop here, so the same key press doesn't start driving again.
				e.stopImmediatePropagation();
				this.stop();

			}

		}, true );
		window.addEventListener( 'keyup', e => this.release( e.code ), true );
		window.addEventListener( 'blur', () => {

			this.keys.clear();
			this.cutBooster();

		} );
		// A HUD with buttons for touch screens (drive-hud.js) presses keys through press() and release().
		hud.attach?.( this );

	}

	// A key (or a HUD button standing in for one) goes down: held keys drive in update(), and some
	// act once as they go down.
	press( code ) {

		if ( ! this.active ) return;
		this.keys.add( code );
		this.pressedAt.set( code, this.clock );
		if ( this.machine ) {

			this.machine.press( code );
			return;

		}

		// In the arena its own rules drive it (updateArena reads the held keys): R puts it back at the
		// kickoff, and nothing else here acts.
		if ( this.arena?.on ) {

			if ( code === 'KeyR' ) this.arena.reset();
			return;

		}

		// Ridden by real legs (pedals): only steering, the brake and R do anything.
		if ( this.pedals ) {

			if ( code === 'KeyR' ) this.respawn();
			return;

		}

		// T: into a plane and back; F too, unless F flies (the `fly` option, off in World Drive: the
		// plane is its way into the air). As one, the car's own keys (hop, booster, reset) do nothing:
		// plane.js reads the held keys itself, and hears them go down (R is its TRICK, for touch).
		if ( this.aircraft && ( code === 'KeyT' || code === 'KeyF' && ! this.fly ) ) {

			this.togglePlane();
			return;

		}

		// Falling out of a plane, the booster still works (boostDrop and plane.js's fall): a way down,
		// and on, rather than hanging there with nothing to do.
		if ( this.aircraft?.dropping && this.booster && ( code === 'KeyB' || code === 'ShiftLeft' || code === 'ShiftRight' ) ) {

			this.ranDry = false;
			this.fireBooster();
			return;

		}

		if ( this.aircraft?.on ) {

			// Flying, B (the touch BOOST button) is the plane's boost (boostPlane): pressed again, it
			// lights again after running dry.
			if ( code === 'KeyB' && this.booster && this.aircraft.phase === 'flying' ) this.ranDry = false;
			if ( this.launch ) this.aircraft.press( code );
			return;

		}

		// With kart handling, Space without steering is a drift waiting for the steering, or a hop
		// if it's let go at once (see release).
		// Realistic driving: Space is the handbrake, held (see realSteer); no drift, no hop.
		if ( code === 'Space' && ( this.realistic || this.physical ) ) return;
		if ( code === 'Space' && this.grounded && this.drift && this.steerInput() === 0 ) this.spaceTap = this.clock;
		else if ( code === 'Space' && this.drift && this.chainable() ) this.startDrift( this.steerInput() );
		else if ( code === 'Space' && this.grounded ) this.hop();
		// The booster goes on Shift, by the gas and steering keys, as well as B.
		else if ( this.booster && ( code === 'KeyB' || code === 'ShiftLeft' || code === 'ShiftRight' ) ) {

			this.ranDry = false;
			this.fireBooster();

		}
		else if ( code === 'KeyR' ) this.respawn();

	}

	release( code ) {

		this.keys.delete( code );
		// Hold to boost: letting go of the last boost key puts the booster out.
		if ( this.booster && this.firing && ( code === 'KeyB' || code === 'ShiftLeft' || code === 'ShiftRight' ) && ! this.boostHeld() ) this.cutBooster();
		if ( code !== 'Space' || this.spaceTap === null ) return;
		const tapped = this.clock - this.spaceTap <= HOP_TAP;
		this.spaceTap = null;
		if ( tapped && this.active && this.grounded && ! this.drifting && ! this.machine && ! this.arena?.on ) this.hop();

	}

	// T: a plane, unless the app says not now (a challenge's run), or it's wiping out; as one, down.
	togglePlane() {

		const plane = this.aircraft;
		if ( ! plane.on ) {

			const reason = this.canPlane?.();
			if ( reason ) {

				this.hud.flash( reason );
				return;

			}

			if ( this.air?.wipeout ) return;

		}

		plane.toggle();

	}

	// A new stunt run (crash: 'launch'): the score from nothing.
	newRun() {

		if ( ! this.launch ) return;
		this.score = 0;
		this.mult = 1;
		this.runStart = this.clock;
		this.runAir = 0;
		this.bestAir = 0;
		this.bestJump = null;
		this.showScore();

	}

	// C: the chase camera, or the driver's seat (the bonnet on a vehicle that doesn't say where its cab is).
	toggleCamera() {

		this.cameraMode = this.cameraMode === 'chase' ? 'hood' : 'chase';
		this.resetLook();

	}

	// Free look: the view turned `yaw` degrees more to the right and `pitch` more up (World Drive's
	// look.js, from a drag or a swipe). It only looks: the vehicle goes on as it was.
	lookBy( yaw, pitch ) {

		const { look } = this;
		look.yaw = ( ( look.yaw + yaw ) % 360 + 540 ) % 360 - 180;
		look.pitch = MathUtils.clamp( look.pitch + pitch, ...LOOK_PITCH );
		look.idle = 0;

	}

	// A drag looking round begins (true) or lets go (false): while one's on, the view stays put.
	holdLook( on ) {

		this.look.held = on;
		this.look.idle = 0;

	}

	// Straight back behind, at once.
	resetLook() {

		Object.assign( this.look, { yaw: 0, pitch: 0, idle: 0 } );

	}

	// Let go and moving, after LOOK_HOLD s the view swings back behind (see LOOK_PITCH).
	easeLook( dt ) {

		const { look } = this;
		if ( ! look.yaw && ! look.pitch ) return;
		const still = Math.abs( this.speed ) < LOOK_STILL && ! this.aircraft?.on;
		if ( look.held || still ) {

			look.idle = 0;
			return;

		}

		look.idle += dt;
		if ( look.idle < LOOK_HOLD ) return;
		const keep = Math.exp( - dt * LOOK_BACK );
		look.yaw *= keep;
		look.pitch *= keep;
		if ( Math.abs( look.yaw ) < 0.2 && Math.abs( look.pitch ) < 0.2 ) look.yaw = look.pitch = 0;

	}

	// A kind of machine, named by `type` in a vehicle's drive spec, that is driven with its own
	// controls rather than like a car: create( { driver, entry, spec } ) returns a controller
	// { keys: [ key codes it uses ], press( code ), update( dt ), stop(), panel } or null to drive it
	// like a car after all. Each frame its update() moves and poses the vehicle, keeps east, north,
	// y and heading here up to date (that's where it parks), shows its readouts in `panel` (an
	// element shown instead of the speedometer) and places the camera.
	addMachine( type, create ) {

		this.machines.set( type, create );

	}

	// The wheel while driving: the chase camera comes nearer (notches under 0) or goes farther.
	// Zooming out from the bonnet camera goes back to the chase camera.
	zoomChase( notches ) {

		if ( this.cameraMode === 'hood' ) {

			if ( notches > 0 ) this.cameraMode = 'chase';
			return;

		}

		this.chaseZoom = MathUtils.clamp( this.chaseZoom * CHASE_STEP ** notches, ...CHASE_ZOOM );

	}

	// The level track's upgrades (World Drive's levels.js: tuningAt; NO_TUNING in a challenge's run),
	// { engine, turbo, air, springs }, each a multiplier: engine the top speed and acceleration, turbo
	// how long the booster's gauge lasts and how fast it refills, air how fast it turns in the air
	// (trickRate: so past a kart's 1, up to 1.3), springs how hard a ramp, a hop or a hit throws it
	// up. Set every frame; only a change does anything.
	setTuning( tuning ) {

		const next = tuning ?? NO_TUNING;
		const was = this.tuning;
		if ( was.engine === next.engine && was.turbo === next.turbo && was.air === next.air && was.springs === next.springs ) return;
		this.tuning = next;
		if ( this.baseSpec ) this.applyTuning();

	}

	applyTuning() {

		const { engine, turbo, air, springs } = this.tuning;
		const base = this.baseSpec;
		this.spec = engine === 1 ? base : { ...base, topSpeed: base.topSpeed * engine, accel: base.accel * engine };
		this.handling.launch = this.baseLaunch * springs;
		this.trickRate = this.baseTrickRate * air;
		this.turbo = turbo;
		this.springs = springs;

	}

	start( entry, spec ) {

		// Driving is in 3D: out of plan view first (plan-view.js), so it's the 3D view that comes back.
		this.controls.plan?.exit( 'Back to 3D to drive' );
		if ( this.active ) this.stop();
		this.entry = entry;
		this.spec = spec;
		entry.driving = true;
		this.aircraft?.reset();
		this.hud.setPlane?.( false );

		// Measure the vehicle in its own frame: it faces -Z there once turned by its front axis.
		const { pivot, state } = entry;
		const rotation = pivot.rotation.clone();
		pivot.rotation.set( 0, 0, 0 );
		pivot.updateMatrixWorld( true );
		_box.setFromObject( pivot ).getSize( _size );
		// The same box in the pivot's own frame, for keeping the chase camera out of it.
		this.ownBox = _box.clone().translate( _origin.copy( pivot.position ).negate() );
		this.ownBox.min.divideScalar( pivot.scale.x );
		this.ownBox.max.divideScalar( pivot.scale.x );
		pivot.rotation.copy( rotation );
		pivot.updateMatrixWorld( true );
		this.length = _size.z;
		// How much smaller than its model it's driven (World Drive's ride-sizes.js), for the chase camera.
		this.fit = entry.fit ?? 1;
		this.width = _size.x;
		this.height = _size.y;
		this.wheelbase = this.length * 0.6;
		const handling = this.handling = { ...HANDLING, ...spec.handling };
		this.bumpers = handling.bumpers ? [ ...handling.bumpers ] : [ ...new Set( BUMPERS.map( up => Math.min( up, this.height * 0.4 ) ) ) ];
		// How far it reaches ahead of and behind where it stands (east, north), which for a crane is
		// its carrier rather than the middle of its box.
		this.front = pivot.position.z - _box.min.z;
		this.rear = _box.max.z - pivot.position.z;
		// Where the driver sits, if the library says (see specFor), from where it stands, and the
		// same point in the pivot's frame.
		const { cab } = spec;
		this.cab = cab ? { ahead: cab.ahead + ( this.front - this.rear ) / 2, right: cab.right + ( _box.min.x + _box.max.x ) / 2 - pivot.position.x, up: cab.up } : null;
		this.cabEye = this.cab ? new Vector3( this.cab.right, this.cab.up, - this.cab.ahead ).divideScalar( pivot.scale.x ) : null;
		// For stunts: the middle of its box, which it turns about in the air, from where it stands
		// (in its own frame, in metres), and half the box's size.
		this.scale = pivot.scale.x;
		this.centre = this.ownBox.getCenter( new Vector3() ).multiplyScalar( this.scale );
		this.half = this.ownBox.getSize( new Vector3() ).multiplyScalar( this.scale / 2 );
		// A big vehicle turns more slowly in the air: a kart at the full rate, a pickup at 0.86 of it.
		// Handling can quicken that, but never past a kart's: the leaderboard works out the most any
		// vehicle can score a second from it (SCORING in worker/drive/scores.js). The Air control
		// upgrade (applyTuning) then takes it up to 1.3 times that, inside the three times RATE allows.
		this.trickRate = Math.min( 1, MathUtils.clamp( Math.sqrt( 4 / this.length ), 0.55, 1 ) * handling.air );
		// What the upgrades make better start from these (applyTuning).
		this.baseSpec = spec;
		this.baseLaunch = handling.launch;
		this.baseTrickRate = this.trickRate;
		this.applyTuning();

		this.east = state.east;
		this.north = state.north;
		this.y = state.up;
		this.heading = state.heading;
		// The way it's travelling, which only differs from the way it points while drifting.
		this.course = this.heading;
		this.speed = 0;
		this.steer = 0;
		this.vy = 0;
		// Tilted as it was parked (see models.park), so it doesn't jolt level first.
		this.pitch = rotation.x;
		this.roll = rotation.z;
		this.grounded = true;
		this.airTime = 0;
		// (The best air is this drive's; the run's is kept across pauses.)
		this.runAir = Math.max( this.runAir, this.bestAir );
		this.bestAir = 0;
		this.topSpeed = 0;
		this.lastSafe = { east: this.east, north: this.north, y: this.y };
		this.flying = false;
		this.chute = null;
		this.gauge = 1;
		this.rushLeft = 0;
		this.firing = false;
		this.ranDry = false;
		// How long it has boosted near its top speed, whether it's supersonic, and how far into the
		// supersonic view it is (0 to 1).
		this.nearTop = 0;
		this.supersonic = false;
		this.warp = 0;
		this.drifting = 0;
		this.driftTime = 0;
		this.driftLevel = 0;
		this.driftEnded = - Infinity;
		this.driftHop = false;
		this.boost = null;
		this.stuckTime = 0;
		this.resetSurface();
		this.setUpTracks();
		// The feel (see BODY, SPIN, JOLT): the body's lean, the rear tyres' spin and the camera's jolts.
		this.body = this.lively ? { pitch: { value: 0, speed: 0 }, roll: { value: 0, speed: 0 }, accel: 0, lateral: 0, lastSpeed: 0, lastCourse: this.course, throttle: false, spinFrom: - Infinity } : null;
		this.wheelspin = 0;
		this.jolts = { fov: { value: 0, speed: 0 }, nod: { value: 0, speed: 0 } };
		// Stunts (crash: 'launch'): what it's doing in the air (see enterAir), the squash spring, the
		// camera's shake and the way the chase camera looks (see placeCamera).
		this.air = null;
		this.squash = { value: 0, speed: 0, along: 'hit' };
		this.shake = 0;
		this.buffet = 0;
		this.view = this.heading;
		this.resetLook();
		this.landedAt = - Infinity;
		this.lastTrick = - Infinity;
		this.scraping = 0;
		this.scrapeAt = { at: new Vector3(), normal: new Vector3(), speed: 0 };
		this.spaceTap = null;
		// Water (see lookForWater): whether it floats (a hovercraft), whether it's on water, and when
		// to look next.
		this.floats = !! spec.floats;
		this.onWater = false;
		// More lean on the live waves (World Drive's waves.js, set by its main.js; rad, added to the
		// pitch and roll the ground gives it): none elsewhere.
		this.waveTilt = { pitch: 0, roll: 0 };
		this.wetIn = 0;
		// A new ride, or a new place, is a new run.
		if ( this.launch && this.scored !== entry ) {

			this.scored = entry;
			this.score = 0;
			this.mult = 1;
			this.runStart = this.clock;
			this.runAir = 0;
			this.bestJump = null;

		}

		// Where R puts it back when it can't go a little ahead: a spot it drove through freely.
		this.lastGood = { east: this.east, north: this.north, y: this.y };
		this.recentGood = this.lastGood;
		this.goodTimer = 0;

		// Parts that move as it drives (a kart's wheels: see kart.js), and what the cab view hides:
		// the driver's own head, and glass, which would only tint the view.
		this.animators = [];
		this.cabHidden = [];
		pivot.traverse( object => {

			if ( object.userData.onDrive ) this.animators.push( object.userData.onDrive );
			const glass = object.isMesh && [ object.material ].flat().every( m => m.transparent );
			if ( object.userData.hideInCab || glass ) this.cabHidden.push( object );

		} );
		this.near = this.camera.near;
		this.cabNear = this.cab ? this.measureCab() : null;
		this.cabShown = false;
		this.lastBase = null;
		// Its effects, with water's (drive-fx.js's pools of droplets, spray and foam) only for a ride
		// that floats, the only one that throws any up: every other drives on water as on the ground.
		// A soft shadow on the ground under it (World Drive's feel: with the effects).
		this.shadow = this.booster || this.drift || this.launch ? createDriveShadow( this.models.group.parent ?? this.models.group, this ) : null;
		this.fx = this.booster || this.drift || this.launch ? createDriveFx( this.models.group.parent ?? this.models.group, spec.fx, { water: !! this.water && this.floats, gravity: this.gravity, ...this.effects ? { effects: this.effects } : {}, ...this.dust ? { dust: this.dust } : {} } ) : null;

		this.keys.clear();
		this.controls.keys?.clear();
		this.controls.enabled = false;
		document.exitPointerLock?.();
		this.active = true;
		this.machine = this.machines.get( spec.type )?.( { driver: this, entry, spec } ) ?? null;
		this.hud.show( entry.state.name, this.machine?.panel );
		this.hud.setFlying?.( false );
		this.hud.setBoost?.( this.booster ? this.gauge : null );
		this.hud.setSupersonic?.( false );
		if ( this.launch ) this.showScore();
		if ( this.machine ) this.machine.update( 0 );
		else this.placeCamera( 1 );

	}

	stop() {

		if ( ! this.active ) return;
		this.active = false;
		// (Put down afresh where the next drive starts.)
		if ( this.physics ) this.physics.written = null;
		this.showChute( false );
		this.disposeChute();
		this.machine?.stop();
		this.machine = null;
		if ( this.aircraft?.on ) {

			this.aircraft.reset();
			this.hud.setPlane?.( false );
			this.onPlane?.( false );

		}

		const { entry } = this;
		entry.driving = false;
		this.showCab( false );
		this.fx?.dispose();
		this.fx = null;
		this.shadow?.dispose();
		this.shadow = null;
		this.scrub = 0;
		this.pedal = 0;
		this.supersonic = false;
		this.warp = 0;
		this.wheelspin = 0;
		this.jolts.fov.value = this.jolts.fov.speed = this.jolts.nod.value = this.jolts.nod.speed = 0;
		// Parked as it stands, not leaning on its springs as it was a moment ago.
		if ( this.body ) {

			this.body.pitch.value = this.body.pitch.speed = this.body.roll.value = this.body.roll.speed = 0;
			this.pose();
			entry.pivot.updateMatrixWorld( true );

		}

		// Park it where it stopped, as it stands: tilted on the ground under its wheels or tracks, up
		// a pile or down in a hole. If it's in the air it drops back onto the ground instead. Save that.
		entry.state.east = Math.round( this.east * 100 ) / 100;
		entry.state.north = Math.round( this.north * 100 ) / 100;
		entry.state.heading = Math.round( ( ( this.heading % 360 ) + 360 ) % 360 * 10 ) / 10;
		entry.state.up = this.y;
		const { x: pitch, z: roll } = entry.pivot.rotation;
		this.models.park( entry, this.grounded ? { pitch: pitch * MathUtils.RAD2DEG, roll: roll * MathUtils.RAD2DEG } : null );
		this.air = null;

		// Step out on the driver's side, facing the way the vehicle points; if that's up against
		// something (a container parked beside, a wall), the other side, then behind and in front, and
		// with no room anywhere, on its roof.
		const rad = this.heading * Math.PI / 180;
		const sin = Math.sin( rad ), cos = Math.cos( rad );
		const ways = [ [ - cos, sin, this.width / 2 ], [ cos, - sin, this.width / 2 ], [ - sin, - cos, this.rear ], [ sin, cos, this.front ] ];
		const out = ways.find( ( [ de, dn, from ] ) => this.roomTo( de, dn, from + STEP_OUT ) );
		const [ de, dn, from ] = out ?? [ 0, 0, 0 ];
		const east = this.east + de * ( from + STEP_OUT );
		const north = this.north + dn * ( from + STEP_OUT );
		this.controls.setPose?.( enuToLocal( east, north, this.y + 1.7 + ( out ? 0.5 : this.height ) ), this.heading, 0 );
		this.controls.setMode?.( 'walk' );
		this.controls.enabled = true;
		this.hud.hide();
		this.onStop?.( entry );

	}

	// The scene's frame moved under it while it drives (World Drive's recentre on a small world,
	// main.js): `matrix` (a Matrix4, turning and moving only) carries whatever was in the scene to
	// where it is now. Everything of its own kept in the scene goes with it, so it drives on as it
	// was, mid-air or mid-drift, its effects and its chase camera too (the camera itself is carried by
	// whoever moved the frame: main.js's globe.capture and restore). Where it is, how it's turned,
	// its velocity, where R and a fall put it back, the way its camera looks and its lean's last
	// course (both headings: left as they were, the camera would swing round by the frame's turn and
	// the body would roll as if it had turned that much in a frame). Not driving, nothing: a parked
	// vehicle is its app's to move.
	transform( matrix ) {

		if ( ! this.active ) return;
		// Its tracks carried too (in their own group's frame).
		if ( this.tracks ) {

			const root = this.tracksRoot;
			root.updateMatrixWorld();
			_trackM.copy( root.matrixWorld ).invert().multiply( matrix ).multiply( root.matrixWorld );
			this.tracks.transform( _trackM );

		}

		_turn.setFromRotationMatrix( matrix );
		// A point in the scene's east, north and up, carried.
		const carry = ( east, north, up ) => localToEnu( enuToLocal( east, north, up, _c ).applyMatrix4( matrix ) );
		const stunt = !! this.air && ! this.air.flight;
		// Its velocity as it was, before its heading and course are turned.
		const rad = this.course * MathUtils.DEG2RAD;
		_velocity.set( - Math.sin( rad ) * this.speed, this.vy, Math.cos( rad ) * this.speed ).applyQuaternion( _turn );
		// Turning any way in the air, the middle of its box is where it is, and its attitude its own;
		// otherwise its wheels, turned by its heading, pitch and roll.
		const at = carry( this.east, this.north, this.y + ( stunt ? this.centre.y : 0 ) );
		const was = this.y;
		this.east = at.east;
		this.north = at.north;
		this.y = at.up - ( stunt ? this.centre.y : 0 );
		if ( stunt ) {

			this.air.q.premultiply( _turn );
			_euler.setFromQuaternion( this.air.q, 'YXZ' );
			this.heading = yawToHeading( _euler.y );

		} else {

			_q.setFromEuler( _euler.set( this.pitch, headingToYaw( this.heading ), this.roll, 'YXZ' ) ).premultiply( _turn );
			_euler.setFromQuaternion( _q, 'YXZ' );
			this.pitch = _euler.x;
			this.roll = _euler.z;
			this.heading = yawToHeading( _euler.y );

		}

		// Every other heading turned as the ground's ways are, so a drift's slip and the chase camera's
		// lag stay as they were: each a way along the ground, carried by the frame's turn and laid flat
		// again. (Not by how much its own yaw changed: nose up or down mid-flip, the yaw of a tilt of a
		// fifth of a degree can swing by tens of degrees, and its course with it.) Its speed what of
		// its velocity is along its course, and vy the rest, up.
		const turn = heading => {

			const r = heading * MathUtils.DEG2RAD;
			_axis.set( - Math.sin( r ), 0, Math.cos( r ) ).applyQuaternion( _turn );
			return heading + ( ( Math.atan2( - _axis.x, _axis.z ) * MathUtils.RAD2DEG - heading ) % 360 + 540 ) % 360 - 180;

		};
		this.course = turn( this.course );
		this.view = turn( this.view );
		if ( this.body ) this.body.lastCourse = turn( this.body.lastCourse );
		const course = this.course * MathUtils.DEG2RAD;
		this.speed = - Math.sin( course ) * _velocity.x + Math.cos( course ) * _velocity.z;
		this.vy = _velocity.y;
		// Where it's put back: as it last stood, and spots it drove through freely (the same spot, just
		// after R).
		const spot = ( { east, north, y } ) => {

			const { east: e, north: n, up } = carry( east, north, y );
			return { east: e, north: n, y: up };

		};
		const good = this.lastGood;
		this.lastSafe = spot( this.lastSafe );
		this.lastGood = spot( good );
		this.recentGood = this.recentGood === good ? this.lastGood : spot( this.recentGood );
		// A plane's heights of its own go with it (plane.js's transform).
		this.aircraft?.transform( this.y - was );

		this.scrapeAt.at.applyMatrix4( matrix );
		this.scrapeAt.normal.applyQuaternion( _turn );
		this.lastBase?.applyMatrix4( matrix );
		const { air } = this;
		if ( air?.wall ) {

			// Which way the wall it bounced off faces, along the ground.
			const facing = localToEnu( enuToLocal( air.wall.east, air.wall.north, 0, _c ).applyQuaternion( _turn ) );
			const length = Math.hypot( facing.east, facing.north ) || 1;
			air.wall.east = facing.east / length;
			air.wall.north = facing.north / length;

		}

		if ( air?.righting ) {

			air.righting.from.premultiply( _turn );
			air.righting.to.premultiply( _turn );
			air.righting.heading = turn( air.righting.heading );

		}

		this.fx?.transform( matrix );
		// Drawn where it is now this frame, as it would be after its next update.
		this.pose();
		this.entry.pivot.updateMatrixWorld( true );

	}

	update( dt ) {

		if ( ! this.active ) return;
		if ( ! this.models.entries.includes( this.entry ) ) {

			this.stop();
			return;

		}

		if ( this.machine ) {

			this.machine.update( dt );
			return;

		}

		this.clock += dt;
		if ( this.arena?.on && ! this.aircraft?.on ) {

			this.updateArena( dt );
			return;

		}
		if ( this.inArena ) this.leaveArena();
		if ( this.grounded ) this.bailing = false;
		if ( this.aircraft?.on ) {

			this.updatePlane( dt );
			return;

		}

		const { keys, spec } = this;
		// Flying with stunts on, holding Space turns W/S and A/D into flips and rolls (see airInput).
		const tricking = this.flying && !! this.air && this.airKey( 'Space' );
		const gas = tricking ? 0 : pedal( keys.has( 'KeyW' ) || keys.has( 'ArrowUp' ), this.gasShare );
		const braking = tricking ? 0 : pedal( keys.has( 'KeyS' ) || keys.has( 'ArrowDown' ), this.brakeShare );
		const throttle = gas > 0;
		const brake = braking > 0;
		// (For the engine's sound: 1 on the gas, -1 on the brake, 0 coasting.)
		this.pedal = throttle ? 1 : brake ? - 1 : 0;
		const steerInput = tricking ? 0 : this.steerInput();
		const shift = keys.has( 'ShiftLeft' ) || keys.has( 'ShiftRight' );
		// With the booster on, Shift fires it (see press); otherwise it boosts a little. F flies,
		// with flying on. A wipeout rights itself first.
		const boost = shift && ! this.booster && ! this.pedals;
		const lift = this.fly && ! this.pedals && keys.has( 'KeyF' );
		if ( lift && ! this.flying && ! this.air?.wipeout ) this.takeOff();
		// A drift carried off the ground, let go of in the air: free to turn from here.
		if ( this.launch && ! this.grounded && ! this.flying && ! this.air && ! this.driftHop && ! this.drifting && ! this.physical ) this.enterAir();
		const east = this.east;
		const north = this.north;
		if ( this.physical ) {

			this.physicsFrame( dt, { throttle, brake, boost, steerInput, east, north } );
			return;

		}

		// Speed. Boost raises the top speed by a third.
		const top = spec.topSpeed * ( boost ? 4 / 3 : 1 ) / KMH;
		if ( this.pedals && ! this.flying ) {

			// The rider's watts against the slope it's on (its pitch, from the ground under both axles),
			// the rolling and the air: ride-rules.js. In the air it keeps the speed it had.
			if ( this.grounded ) this.speed = this.pedals.step( dt, this.speed, Math.tan( this.pitch ), brake );
			this.pedal = this.speed > 0.5 ? 1 : 0;

		} else if ( this.realistic && this.grounded && ! this.flying ) {

			this.realPedals( dt, { throttle, brake, boost, top } );

		} else if ( this.grounded || this.flying ) {

			// (A trigger part way down holds a part of the top speed, so it can cruise down a street.)
			const held = gas < 1 ? top * ( 0.12 + 0.88 * gas ) : top;
			if ( throttle && this.speed >= - 0.5 && ( gas === 1 || this.speed <= held ) ) {

				this.speed += spec.accel * ( boost ? 1.6 : 1 ) * ( gas < 1 ? 0.4 + 0.6 * gas : 1 ) * Math.max( 0, 1 - ( this.speed / held ) ** 2 ) * dt;

			} else if ( brake ) {

				if ( this.speed > 0.5 ) this.speed -= spec.brake * braking * dt;
				else this.speed = Math.max( this.speed - spec.accel * 0.6 * braking * dt, - spec.reverse / KMH );

			} else if ( throttle && this.speed < 0 ) {

				this.speed += spec.brake * dt;

			} else {

				// Rolling resistance and air drag (and with `feel`, the engine's own braking).
				const drag = ( ( this.feel && this.grounded ? this.feel.coast : 0.4 ) + 0.0009 * this.speed * this.speed ) * this.handling.drag * dt;
				this.speed = Math.abs( this.speed ) <= drag ? 0 : this.speed - Math.sign( this.speed ) * drag;

			}

		}

		if ( this.pedals || this.flying ) this.downhill = 0;
		else this.hill( dt, { throttle, brake, top } );
		if ( ! this.pedals && ( this.booster || this.drift || this.launch ) ) this.thrust( dt, top );
		if ( this.booster && ! this.pedals ) this.checkSupersonic( dt );

		if ( this.flying ) {

			// In the air it turns like a hovercraft, at the same rate whatever its speed.
			this.spin = 0;
			this.steer += ( steerInput - this.steer ) * Math.min( 1, dt * 4 );
			this.heading += this.steer * FLY_YAW * dt;
			this.course = this.heading;
			if ( this.air ) this.flightSpin( dt );

		} else if ( this.air ) {

			this.airSpin( dt );

		} else if ( this.pedals ) {

			// A bike, ridden: turned gently, by a rate that eases off with speed (a rider leans through
			// a bend rather than flicking the bars), whatever its short wheelbase would make of it.
			// On a set route (ride-route.js) it steers itself, the rider's own steering over it.
			this.spin = 0;
			const auto = this.pedals.steer?.( dt ) ?? null;
			const input = steerInput !== 0 || auto === null ? steerInput : auto;
			this.steer += ( input - this.steer ) * Math.min( 1, dt * 3 );
			const rate = MathUtils.lerp( 70, 28, MathUtils.clamp( Math.abs( this.speed ) / 15, 0, 1 ) ) * MathUtils.clamp( Math.abs( this.speed ) / 1.5, 0, 1 );
			this.heading += this.steer * rate * Math.sign( this.speed || 1 ) * dt;
			this.course = this.heading;

		} else if ( this.drift ) {

			this.kartSteer( dt, steerInput );

		} else {

			// Steering: smoothed, with less lock at speed (bicycle model).
			this.steer += ( steerInput - this.steer ) * Math.min( 1, dt * 4 );
			const maxAngle = MathUtils.lerp( 35, 3.5, MathUtils.clamp( Math.abs( this.speed ) / 40, 0, 1 ) ) * MathUtils.DEG2RAD;
			const yawRate = this.speed / this.wheelbase * Math.tan( this.steer * maxAngle ) * ( this.grounded ? 1 : 0.2 );
			this.heading += yawRate * MathUtils.RAD2DEG * dt;
			this.course = this.heading;

		}

		this.move( dt );
		if ( this.air && ! this.air.flight ) this.keepClear();

		// Ground under the front and rear axles and the left and right sides.
		const rad = this.heading * Math.PI / 180;
		const fx = Math.sin( rad ), fz = Math.cos( rad );
		const half = this.wheelbase / 2;
		const track = this.width * 0.4;
		const look = this.flying || this.air ? undefined : this.y + Math.max( STEP_UP, ...this.bumpers ) + Math.abs( this.speed ) * dt * Math.max( 1, this.steepClimb );
		const front = this.groundAt( this.east + fx * half, this.north + fz * half, look );
		const rear = this.groundAt( this.east - fx * half, this.north - fz * half, look );
		const left = this.groundAt( this.east - fz * track, this.north + fx * track, look );
		const right = this.groundAt( this.east + fz * track, this.north - fx * track, look );
		const heights = [ front, rear ].filter( h => h !== null );
		// The ground under it, for its shadow (drive-shadow.js): no rays of its own.
		this.underfoot = heights.length ? Math.max( ...heights ) : null;

		if ( this.flying ) {

			this.flyHeight( dt, lift, heights.length ? Math.max( ...heights ) : null );

		} else if ( this.air ) {

			this.airStep( dt );

		} else if ( heights.length === 0 ) {

			// Nothing under it: under the ground's skin, or off the edge of the world. Under the skin is
			// where it is when the ground came up over it: Google's tiles get finer as they stream in, and
			// the finer one's road can be metres over the coarse one it landed on (dropping out of a plane
			// from high up, the ground under it is coarse when it lands), or it was put down under it. It
			// stands on that ground, looked for from well over it (SKIN_LOOK); off the edge, it falls, and
			// is put back where it last stood.
			const over = this.groundAt( this.east, this.north, this.y + SKIN_LOOK );
			if ( over !== null && over > this.y ) {

				this.y = over;
				this.vy = 0;
				this.lastSafe = { east: this.east, north: this.north, y: this.y };

			} else {

				if ( this.y < this.lastSafe.y - this.fallReset ) Object.assign( this, this.lastSafe, { speed: 0, vy: 0 } );
				// (Out of a plane, falling as a drop does: fallStep.)
				if ( this.bailing ) this.fallStep( dt, Infinity );
				else this.vy -= this.fall * dt;
				this.y += this.vy * dt;

			}

		} else {

			// It rests on whichever axle is higher, tilted by the difference.
			let ground = Math.max( ...heights );
			// On a far world's ground (no overhangs: one height everywhere), finer ground that came in
			// over the car while it drove the coarser square under it: stood on, as under the skin above.
			// Without it the car drove on a second under the new ground (seen on Phobos, 1.6 m under) and
			// its tracks were left hanging in the air once it came up (2026-12-08).
			if ( this.skinUp ) {

				const over = this.groundAt( this.east, this.north, this.y + SKIN_LOOK );
				if ( over !== null && over > ground + 0.3 && over < this.y + this.skinUp ) ground = over;

			}
			const slope = front !== null && rear !== null ? ( front - rear ) / this.wheelbase : 0;

			if ( this.grounded && ground < this.y - LEAVE_GROUND ) {

				// The ground fell away (a ramp's end, a crest): keep flying with the upward speed we had.
				// With stunts on it's free to turn from here, and goes up no faster than a hit throws it:
				// a steep lump in Google's mesh (a building's skirt) taken at 90 km/h climbs at 24 m/s,
				// which threw the kart 25 m into the sky.
				this.grounded = false;
				// (In low gravity the climb it carries off is multiplied by leap too, as a hop is; going
				// down it keeps its speed down the slope, which leap would have slowed, sailing it off
				// any slope steep enough to leave: on Vesta a 20° one at 119 m/s, falling at 6.8 m/s
				// rather than 43, came down two and a half minutes later.)
				if ( this.launch && this.vy > 0 ) this.vy = Math.min( this.vy * this.leap * this.springs, LAUNCH.max * this.handling.launch * this.leap );
				if ( this.launch && ! this.driftHop && ! this.drifting ) this.enterAir();

			}

			if ( this.air ) {

				this.airStep( dt );

			} else if ( this.grounded ) {

				this.y = ground;
				// Climb rate from the slope under both axles. Once the front wheels hang over an edge,
				// keep the rate from the ramp so the vehicle carries it into the air.
				const frontSupported = front !== null && front > ground - LEAVE_GROUND;
				if ( frontSupported ) this.vy = this.speed * MathUtils.clamp( slope, - 1, 1 );
				this.pitch += ( Math.atan( frontSupported ? slope : this.vy / Math.max( 1, Math.abs( this.speed ) ) ) - this.pitch ) * Math.min( 1, dt * 10 );
				this.lastSafe = { east: this.east, north: this.north, y: this.y };

			} else {

				this.fallStep( dt, this.y - ground );
				this.y += this.vy * dt;
				this.airTime += dt;
				this.pitch += ( MathUtils.clamp( this.vy / Math.max( 1, Math.abs( this.speed ) ), - 0.5, 0.5 ) - this.pitch ) * Math.min( 1, dt * 2 );
				if ( this.y <= ground ) {

					this.y = ground;
					// A drift's little hop isn't a jump.
					if ( this.airTime > 0.4 && ! this.driftHop ) this.hud.flash( `${ this.airTime.toFixed( 1 ) } s air` );
					if ( ! this.driftHop ) this.bestAir = Math.max( this.bestAir, this.airTime );
					if ( this.vy < - 12 * this.leap ) this.speed *= 0.8;
					if ( this.launch ) this.squashBy( - this.vy * SQUASH.land, 'land' );
					this.vy = 0;
					this.airTime = 0;
					this.grounded = true;
					this.driftHop = false;

				}

			}

		}

		// Water under a hovercraft, for its spray.
		if ( this.water && this.floats ) this.lookForWater( dt );

		// Level with the ground across the wheels; banked into the turn when flying, and leaning out
		// of a drift a little. Turned any way in the air with stunts on, it keeps to that.
		if ( ! this.air || this.air.flight ) {

			const sideSlope = left !== null && right !== null ? ( right - left ) / ( track * 2 ) : 0;
			// The ground's own tilt across the wheels, without the drift's lean (World Drive's underglow
			// lies on it: underglow.js, groundGlow).
			this.groundRoll = Math.atan( sideSlope );
			const lean = this.flying ? - this.steer * 0.3 : this.grounded ? Math.atan( sideSlope ) + this.drifting * 0.05 + Math.sign( this.slip.extra ) * this.sliding * 0.04 : this.roll;
			this.roll += ( lean - this.roll ) * Math.min( 1, dt * 8 );

		}

		this.finish( dt, { throttle, brake, boost, east, north } );

	}

	// Real physics (drive-physics.js) on or off: Rapier is fetched the first time it's on. physicsState
	// says how it's going: 'off', 'loading', 'on', or 'failed' (it couldn't load: driven as before).
	setPhysics( on ) {

		this.physicsWanted = !! on;
		if ( ! on ) {

			if ( this.physicsState === 'on' ) this.physicsState = 'ready';
			return Promise.resolve( false );

		}

		if ( this.physics ) {

			this.physicsState = 'on';
			return Promise.resolve( true );

		}

		if ( this.physicsState === 'failed' ) return Promise.resolve( false );
		this.physicsState = 'loading';
		return loadPhysics().then( RAPIER => {

			if ( ! RAPIER ) {

				this.physicsState = 'failed';
				return false;

			}

			this.physics ??= new PhysicsCar( RAPIER, this );
			this.physicsState = this.physicsWanted ? 'on' : 'ready';
			return this.physicsWanted;

		} );

	}

	// Whether Space is a handbrake (realistic driving, or real physics) rather than a drift or a hop.
	get handbrake() {

		return this.realistic || this.physical;

	}

	// Whether real physics drives it this frame: on and loaded, and on the ground or thrown about
	// (not flying, a plane, pedalled or a machine).
	get physical() {

		return this.physicsWanted && !! this.physics && this.active && ! this.flying && ! this.aircraft?.on && ! this.pedals && ! this.machine;

	}

	// A frame with real physics: the gas, brake, handbrake (Space) and steering to the car in Rapier,
	// which moves and poses it; the booster still fires (its gauge as ever) as more of the engine.
	physicsFrame( dt, { throttle, brake, boost, steerInput, east, north } ) {

		const { spec } = this;
		if ( this.air ) {

			this.air = null;
			this.hud.setPending?.( null );

		}

		if ( this.drifting ) this.endDrift( false );
		const top = spec.topSpeed * ( boost ? 4 / 3 : 1 ) / KMH;
		const speed = this.speed;
		if ( this.booster || this.drift || this.launch ) this.thrust( dt, top );
		this.speed = speed;
		const boosting = this.firing || !! this.boost;
		const hit = this.physics.step( dt, {
			throttle, brake, handbrake: this.keys.has( 'Space' ), steer: steerInput, boosting,
			top: boosting ? this.boostTop() : top, accel: spec.accel * ( boost ? 1.6 : 1 ), brakeRate: spec.brake, reverse: spec.reverse / KMH,
		} );
		this.underfoot = this.grounded ? this.y : this.groundAt( this.east, this.north );
		this.overGrip = this.physics.sliding ?? 0;
		if ( hit > PHYSICS_HIT ) this.physicsHit( hit );
		this.finish( dt, { throttle, brake, boost, east, north, physical: true } );

	}

	// A hard knock in real physics: felt and said as the arcade's crashes are.
	physicsHit( into ) {

		this.squashBy( Math.min( into, 20 ) * SQUASH.hit * 0.6, 'hit' );
		this.shake = Math.max( this.shake, Math.min( 0.3, into * SHAKE * 0.5 ) * this.handling.shake );
		const power = MathUtils.clamp( into / 30, 0, 1 );
		const [ [ fov, nod ], [ fovMore, nodMore ] ] = HIT_JOLT;
		this.jolt( fov + fovMore * power, nod + nodMore * power );
		const tier = WORDS.findIndex( ( [ least ] ) => into >= least );
		this.hud.pop?.( WORDS[ tier ][ 1 ], power, WORDS[ tier ][ 2 ] );
		if ( into > CRASH_FLASH * 2 ) this.hud.flash( 'Crash!', 'crash' );

	}

	// The rest of a frame, however it was moved (drive.js's own driving, or real physics with `physical`,
	// which has posed it and has its own springs): its wheels, effects, readouts and camera.
	finish( dt, { throttle, brake, boost, east, north, physical = false } ) {

		const { keys } = this;
		const { pivot } = this.entry;
		if ( this.body && ! physical ) this.lean( dt, throttle );
		if ( ! physical ) this.pose();
		// (Without stunts it's only squashed by a crash: see crash.)
		if ( this.launch || this.squash.speed || this.squash.value ) this.springSquash( dt );
		pivot.updateMatrixWorld( true );
		// Front wheels turned against a drift, as a kart's are. A model can also follow the vehicle
		// leaving the ground and coming down (its suspension), and the gas. Floored from a standstill,
		// they spin faster than it goes.
		// (Sliding on its own on a far world, they're turned against the slide a little too.)
		const wheels = this.drifting ? this.steer * 0.3 - this.drifting * 0.6 : this.steer - Math.sign( this.slip.extra ) * this.sliding * 0.4;
		const airborne = ! this.grounded && ! this.flying;
		const turning = this.wheelspin > 0 ? this.speed + this.wheelspin * SPIN.extra : this.speed;
		for ( const animate of this.animators ) animate( { steer: wheels, speed: turning, dt, airborne, vy: this.vy, throttle } );
		this.updateFx( dt );

		this.checkStuck( dt, throttle || brake, Math.hypot( this.east - east, this.north - north ) );
		this.topSpeed = Math.max( this.topSpeed, Math.abs( this.speed ) );
		this.hud.update( {
			kmh: Math.abs( this.speed ) * KMH, reverse: this.speed < - 0.3, top: this.topSpeed * KMH, bestAir: this.bestAir, air: this.grounded || this.flying ? 0 : this.airTime,
			boost: this.booster || this.drift ? this.firing || !! this.boost : boost,
			altitude: this.flying ? this.altitude : null, drift: this.drifting ? this.driftLevel : null,
			driftCharge: this.drifting ? Math.min( 1, this.driftTime / DRIFT_LEVELS[ DRIFT_LEVELS.length - 1 ] ) : 0, driftHeld: this.drift && keys.has( 'Space' ),
		} );
		if ( this.booster ) this.hud.setBoost?.( this.gauge );
		this.ringJolts( dt );
		if ( this.launch ) {

			// A combo lasts while tricks keep coming.
			if ( this.mult > 1 && this.grounded && this.clock - this.lastTrick > CHAIN_TIME ) {

				this.mult = 1;
				this.showScore();

			}

			this.turnView( dt );

		}

		// The parachute packs away once it's down (or flying again).
		if ( this.chute && ( this.grounded || this.flying ) ) this.showChute( false );
		else this.placeChute();
		this.placeCamera( dt );

	}

	// A frame in the arena: its rules (this.arena.drive) move it, on any of its surfaces, from the
	// held keys: W/S (or the arrows) the gas and brake, and in the air the nose down and up; A/D
	// steering (in the air, turning); Space a jump (again in the air: a second jump, or with a way
	// held, a dodge that way); Shift or B the boost; Q/E a roll in the air; X a slide. Its camera's
	// the arena's too (kept inside its walls, its up the car's up while it's on a wall).
	updateArena( dt ) {

		const { keys } = this;
		const held = ( ...codes ) => codes.some( code => keys.has( code ) );
		if ( ! this.inArena ) this.joinArena();
		const gas = held( 'KeyW', 'ArrowUp' ) ? 1 : 0;
		const brake = held( 'KeyS', 'ArrowDown' ) ? 1 : 0;
		const steer = this.steerInput();
		const state = this.arena.drive( dt, {
			throttle: gas - brake, steer, boost: held( 'ShiftLeft', 'ShiftRight', 'KeyB' ), jump: held( 'Space' ),
			slide: held( 'KeyX', 'KeyQ', 'KeyE' ), pitch: brake - gas, roll: ( held( 'KeyE' ) ? 1 : 0 ) - ( held( 'KeyQ' ) ? 1 : 0 ),
		} );
		this.pedal = gas ? 1 : brake ? - 1 : 0;
		const { pivot } = this.entry;
		pivot.position.copy( state.position );
		pivot.quaternion.copy( state.quaternion );
		const at = localToEnu( state.position );
		Object.assign( this, { east: at.east, north: at.north, y: at.up, speed: state.speed, vy: state.vy, grounded: state.grounded, airTime: state.grounded ? 0 : this.airTime + dt } );
		// Its heading: its nose's, along the ground (unchanged pointing straight up or down a wall).
		_a.set( 0, 0, - 1 ).applyQuaternion( state.quaternion );
		if ( Math.hypot( _a.x, _a.z ) > 0.2 ) this.heading = this.course = this.view = Math.atan2( - _a.x, _a.z ) * MathUtils.RAD2DEG;
		this.arenaBoost = state.boosting;
		// (How hard its tyres cut into the arena's ground, for its marks there.)
		this.arenaScrub = state.scrub ?? 0;
		// (Its boost tank's the arena's own, on the HUD's gauge.)
		this.hud.setBoost?.( state.tank ?? null );
		// (A trick's boost burst is the Driver's own: not here, nor carried out of the arena.)
		this.boost = null;
		// A combo lasts while tricks keep coming, as outside.
		if ( this.launch && this.mult > 1 && state.grounded && this.clock - this.lastTrick > CHAIN_TIME ) {

			this.mult = 1;
			this.showScore();

		}
		pivot.updateMatrixWorld( true );
		for ( const animate of this.animators ) animate( { steer, speed: this.speed, dt, airborne: ! state.grounded, vy: this.vy, throttle: !! gas } );
		this.updateFx( dt );
		this.topSpeed = Math.max( this.topSpeed, Math.abs( this.speed ) );
		this.hud.update( { kmh: Math.abs( this.speed ) * KMH, reverse: this.speed < - 0.3, top: this.topSpeed * KMH, bestAir: this.bestAir, air: state.grounded ? 0 : this.airTime, boost: state.boosting } );
		this.ringJolts( dt );
		this.arena.camera( dt, this.camera );
		this.controls.yaw = headingToYaw( this.heading );
		this.controls.pitch = 0;

	}

	// Into the arena: out of whatever it was doing (a jump's stunts, a drift, flying, the booster).
	joinArena() {

		this.inArena = true;
		if ( this.air ) {

			this.air = null;
			this.hud.setPending?.( null );

		}
		if ( this.drifting ) this.endDrift( false );
		if ( this.flying ) this.land();
		if ( this.firing ) this.cutBooster();
		Object.assign( this, { boost: null, spaceTap: null, driftHop: false, pitch: 0, roll: 0, steer: 0, stuckTime: 0 } );
		this.resetSurface();
		this.setUpTracks();

	}

	// Out of it (the arena put the car down outside, see moveBy): the camera upright again.
	leaveArena() {

		this.inArena = false;
		this.arenaBoost = false;
		this.arenaScrub = 0;
		this.setUpTracks();
		this.hud.setBoost?.( this.booster ? this.gauge : null );
		this.boost = null;
		this.camera.up.set( 0, 1, 0 );
		this.lastBase = null;
		this.focusView = null;

	}

	// A frame as a plane (plane.js moves it): posed, its parts moved (the kit's `plane` share out for
	// those that fold: cars.js's wheels), the readouts and the camera.
	updatePlane( dt ) {

		const plane = this.aircraft;
		plane.update( dt );
		const { pivot } = this.entry;
		this.pose();
		pivot.updateMatrixWorld( true );
		// (Its wheels spin as fans while it's a plane.)
		// (But not at an airport on its wheels: they roll and steer.)
		const share = plane.fans, fans = plane.on && ! plane.rolls;
		for ( const animate of this.animators ) animate( { steer: fans ? 0 : this.steer, speed: fans ? 20 + this.speed * 0.2 : this.speed, dt, airborne: fans, vy: this.vy, throttle: false, plane: share } );
		this.updateFx( dt );
		this.hud.update( {
			kmh: Math.abs( this.speed ) * KMH, reverse: false, top: this.topSpeed * KMH, bestAir: this.bestAir, air: 0, boost: false,
			altitude: plane.on ? plane.height : null,
		} );
		// (A hoop run's plane has its own boost tank, challenges.js's: the booster's gauge goes then.)
		if ( this.booster ) this.hud.setBoost?.( plane.course ? null : this.gauge );
		this.ringJolts( dt );
		// A combo lasts while tricks keep coming, flying as driving: CHAIN_TIME s without a paid pass
		// (and none being flown) and it's back to 1.
		if ( this.mult > 1 && ! this.air && this.clock - this.lastTrick > CHAIN_TIME ) {

			this.mult = 1;
			this.showScore();

		}

		if ( this.launch ) this.turnView( dt );
		this.placeChute();
		this.placeCamera( dt );

	}

	// Pose the model. It faces -Z in its pivot, so pitch is about X and roll about Z. In the air with
	// stunts on it's turned any way, about the middle of its box; flying, a trick turns it about
	// that middle too.
	pose() {

		const { pivot } = this.entry;
		if ( this.air && ! this.air.flight ) {

			pivot.quaternion.copy( this.air.q );
			enuToLocal( this.east, this.north, this.y + this.centre.y, pivot.position ).sub( _c.copy( this.centre ).applyQuaternion( this.air.q ) );
			return;

		}

		// Leaning on its springs (World Drive's feel, see lean), about the wheels on the low side: lifted
		// by as much as its middle would take them down.
		const pitch = this.body ? this.body.pitch.value : 0;
		const roll = this.body ? this.body.roll.value : 0;
		const lift = this.body ? this.wheelbase / 2 * Math.abs( Math.sin( pitch ) ) + this.width * 0.4 * Math.abs( Math.sin( roll ) ) : 0;
		// (waveTilt.lift: hopping over stones, City Drive's gravel.)
		enuToLocal( this.east, this.north, this.y + lift + ( this.waveTilt?.lift ?? 0 ), pivot.position );
		pivot.rotation.set( this.pitch + pitch + ( this.waveTilt?.pitch ?? 0 ), headingToYaw( this.heading ), this.roll + roll + ( this.waveTilt?.roll ?? 0 ), 'YXZ' );
		if ( ! this.air ) return;
		_c.copy( this.centre ).applyQuaternion( pivot.quaternion ).add( pivot.position );
		pivot.quaternion.multiply( this.air.q );
		pivot.position.copy( _c ).sub( _a.copy( this.centre ).applyQuaternion( pivot.quaternion ) );

	}

	steerInput() {

		const { keys } = this;
		const keyed = ( keys.has( 'KeyD' ) || keys.has( 'ArrowRight' ) ? 1 : 0 ) - ( keys.has( 'KeyA' ) || keys.has( 'ArrowLeft' ) ? 1 : 0 );
		// A touch screen's steering stick (City Drive's steer-stick.js), a share of -1..1, where no key's held.
		this.byStick = ! keyed && !! this.steerStick;
		return keyed || this.steerStick || 0;

	}

	// Space on the ground: a hop. With kart handling, steering at speed, it's a little hop into a drift.
	hop() {

		const steer = this.steerInput();
		if ( this.drift && steer !== 0 && this.speed > DRIFT_MIN ) {

			// (As short as on the Earth, wherever: it's a flick into the drift, not a jump.)
			// Up from the ground's own climb (the jump is off the slope, not straight up the world,
			// so a hop going up a hill doesn't drop into it).
			this.vy = Math.max( this.vy, 0 ) + DRIFT_HOP * this.gravity;
			this.driftHop = true;
			this.startDrift( steer );

		} else {

			this.vy = Math.max( this.vy, 0 ) + JUMP_SPEED * this.leap * this.springs;
			this.driftHop = false;

		}

		this.grounded = false;
		if ( this.launch && ! this.driftHop ) {

			this.enterAir();
			this.air.hop = 2 * JUMP_SPEED / GRAVITY;

		}

	}

	// Kart handling: sharp steering at low speed that eases off with speed, and drifts. Hold Space
	// while steering at speed and the kart slides round the turn nose-in for as long as it's held,
	// tighter steering into it and wider steering out; let go and it gets a boost that grows with
	// the drift's length.
	kartSteer( dt, steerInput ) {

		if ( this.realistic ) {

			this.realSteer( dt, steerInput );
			return;

		}

		const { feel } = this;
		if ( feel ) this.steer = windWheel( this.steer, steerInput, this.speed, dt, feel, this.byStick );
		else this.steer += ( steerInput - this.steer ) * Math.min( 1, dt * 10 );
		const space = this.keys.has( 'Space' );
		if ( ! this.drifting && space && steerInput !== 0 && ( this.grounded || this.driftHop ) && this.speed > DRIFT_MIN ) this.startDrift( steerInput );
		if ( this.drifting && ! space ) this.endDrift( true );
		else if ( this.drifting && this.speed < DRIFT_MIN * 0.6 ) this.endDrift( false );

		let yawRate;
		const { handling } = this;
		if ( this.drifting ) {

			yawRate = this.drifting * MathUtils.lerp( ...handling.driftYaw, ( this.steer * this.drifting + 1 ) / 2 );
			this.speed -= this.speed * 0.1 * dt;
			this.driftTime += dt;
			const level = DRIFT_LEVELS.filter( time => this.driftTime >= time ).length;
			if ( this.grounded && level > this.driftLevel ) {

				this.driftLevel = level;
				this.fx?.tier( level );

			}

		} else {

			// Full lock as a bicycle near standstill, capped at a rate that eases off with speed.
			const speed = Math.abs( this.speed );
			const lock = speed / this.wheelbase * Math.tan( handling.lock * MathUtils.DEG2RAD ) * MathUtils.RAD2DEG;
			const cap = MathUtils.lerp( ...handling.turn, MathUtils.clamp( speed / ( this.spec.topSpeed / KMH ), 0, 1 ) );
			const most = feel ? turnLimit( speed, cap, feel, MathUtils.clamp( handling.turn[ 0 ] / KART_YAW[ 0 ], 0.6, 1.3 ) ) : cap;
			yawRate = Math.sign( this.speed ) * this.steer * Math.min( lock, most );
			// Hands off the wheel, it straightens up along the street (never across a drift, a spin or a jump).
			if ( feel && this.help && this.streetWay && this.grounded && ! this.spin ) {

				this.handsOff = steerInput === 0 ? ( this.handsOff ?? 0 ) + dt : 0;
				if ( this.handsOff > feel.help.after[ 0 ] && this.speed >= feel.help.from ) {

					const off = this.streetWay( this.east, this.north, this.heading );
					if ( off !== null ) this.heading += straighten( off, this.speed, this.handsOff, dt, feel );

				}

			}

			// Tracks: turning on the spot, the way it would as it moves off (backing, as it backs).
			if ( handling.pivot ) yawRate += ( this.speed < 0 ? - 1 : 1 ) * this.steer * handling.pivot * MathUtils.clamp( 1 - speed / PIVOT_FADE, 0, 1 );

		}

		// (A drift's hop is a flick into it: it turns as on the ground.)
		this.heading += yawRate * ( this.grounded || this.driftHop ? 1 : 0.5 ) * dt;
		// On a far world's loose ground (drive-surface.js): less grip, and on wheels, a turn held long at
		// speed swings the tail out (slip.extra: it points that much further round than it travels).
		// A Space drift is its own slide: none of this while it lasts.
		// (gripOf: a road that's only slippery, wet or snowy: City Drive's weather. Less grip and a
		// looser tail, none of a far world's dust, tracks or spin-outs.)
		const surface = this.surfaceOf?.() ?? this.gripOf?.() ?? null;
		// Spun by a hit (spinOut): turned round as it goes, skating with less grip the faster it spins,
		// till the spin dies away.
		if ( this.spin ) {

			this.heading += this.spin * MathUtils.RAD2DEG * dt;
			const left = Math.abs( this.spin ) - HIT_SPIN.decay * dt;
			this.spin = left < 0.05 ? 0 : Math.sign( this.spin ) * left;

		}

		const grip = surfaceHandling( handling, surface ).grip * Math.max( 0.15, 1 - Math.abs( this.spin ) / 2 );
		const wheeled = ! this.floats && ! handling.pivot;
		// (The keys, not the smoothed steering, which only ever eases toward 0: a tap let go of isn't a turn held.)
		this.slip = this.drifting || ! wheeled || ! this.grounded ? { held: 0, extra: 0 } : oversteer( this.slip, { steer: steerInput, speedShare: Math.abs( this.speed ) / ( this.spec.topSpeed / KMH ), dt, surface } );
		// The way it travels follows the way it points: slowly while sliding, almost at once with grip.
		const slip = ( ( this.heading - this.slip.extra - this.course ) % 360 + 540 ) % 360 - 180;
		this.course += slip * Math.min( 1, dt * ( this.drifting ? handling.slip : grip ) );
		// How much it's sliding on its own (0 to 1), for its tracks and dust: by its oversteer, or by how
		// far wide of its nose it's travelling (35°, a drift's, is all of it).
		const wide = Math.abs( ( ( this.heading - this.course ) % 360 + 540 ) % 360 - 180 );
		this.sliding = surface && ! this.drifting ? Math.min( 1, Math.max( Math.abs( this.slip.extra ) / OVERSTEER.most, wide / 35 ) ) : 0;

	}

	// The hill under it (SLOPE): its pull back going up and on going down, along the way it points,
	// by the world's gravity (the same `fall` Real physics' Rapier world has); and how far past `top`
	// (m/s) going down lets it run, which thrust eases it back to, as it does after a boost. Not in
	// the air, nor at a standstill let go of.
	hill( dt, { throttle, brake, top } ) {

		this.downhill = 0;
		if ( ! this.slopes || ! this.grounded || this.air ) return;
		const grade = MathUtils.clamp( Math.sin( this.pitch ), - SLOPE.most, SLOPE.most );
		if ( ! throttle && ! brake && Math.abs( this.speed ) < SLOPE.hold ) return;
		const before = this.speed;
		this.speed -= this.fall * grade * SLOPE.pull * dt;
		// Going down nose first it may run past its top, up to `over` of it on the steepest; past that,
		// gravity adds nothing more (what's over it from a boost is the booster's, eased off by thrust).
		const most = top * ( 1 + SLOPE.over * Math.max( 0, - grade ) / SLOPE.most );
		if ( this.speed > 0 ) {

			this.downhill = most - top;
			if ( this.speed > most && this.speed > before ) this.speed = Math.max( before, most );

		} else if ( this.speed < - most && this.speed < before ) this.speed = Math.min( before, - most );

	}

	// Realistic driving's gas and brake: no harder than the tyres' grip either way, and rolling on
	// when let go of.
	realPedals( dt, { throttle, brake, boost, top } ) {

		const { spec } = this;
		const grip = REAL.grip * ( ( this.surfaceOf?.() ?? this.gripOf?.() )?.grip ?? 1 ) * GRAVITY * ( this.gravity ?? 1 );
		if ( throttle && this.speed >= - 0.5 ) {

			this.speed += Math.min( grip, spec.accel * ( boost ? 1.6 : 1 ) ) * Math.max( 0, 1 - ( this.speed / top ) ** 2 ) * dt;

		} else if ( brake ) {

			if ( this.speed > 0.5 ) this.speed -= Math.min( grip, spec.brake ) * dt;
			else this.speed = Math.max( this.speed - Math.min( grip, spec.accel ) * 0.6 * dt, - spec.reverse / KMH );

		} else if ( throttle ) {

			this.speed += Math.min( grip, spec.brake ) * dt;

		} else {

			const drag = ( REAL.roll + REAL.engine + REAL.air * this.speed * this.speed ) * this.handling.drag * dt;
			this.speed = Math.abs( this.speed ) <= drag ? 0 : this.speed - Math.sign( this.speed ) * drag;

		}

	}

	// Realistic driving's steering (REAL): no drifts, no hop; a turning circle, a limit to grip and a
	// handbrake.
	realSteer( dt, steerInput ) {

		const { handling } = this;
		if ( this.drifting ) this.endDrift( false );
		this.steer += ( steerInput - this.steer ) * Math.min( 1, dt * REAL.steer );
		const speed = Math.abs( this.speed );
		const surface = this.surfaceOf?.() ?? this.gripOf?.() ?? null;
		const g = GRAVITY * ( this.gravity ?? 1 );
		const grip = REAL.grip * ( surface?.grip ?? 1 ) * g;
		const handbrake = this.grounded && this.keys.has( 'Space' ) && speed > 1;
		const angle = handling.lock * MathUtils.DEG2RAD * this.steer / ( 1 + ( speed / REAL.fade ) ** 2 );
		let yaw = this.speed / this.wheelbase * Math.tan( angle );
		// The most the tyres hold across (a = v × yaw): past it, it runs wide.
		const most = speed > 0.5 ? grip / speed : Infinity;
		this.overGrip = Math.abs( yaw ) > most ? Math.min( 1, ( Math.abs( yaw ) / most - 1 ) * 2 ) : 0;
		yaw = MathUtils.clamp( yaw, - most, most );
		if ( handbrake ) {

			yaw *= REAL.handbrake;
			this.speed -= Math.sign( this.speed ) * Math.min( speed, grip * REAL.drag * dt );
			this.overGrip = Math.max( this.overGrip, Math.min( 1, speed / 8 ) );

		}

		let rate = yaw * MathUtils.RAD2DEG;
		// Tracks: turning on the spot, as with kart handling.
		if ( handling.pivot ) rate += ( this.speed < 0 ? - 1 : 1 ) * this.steer * handling.pivot * MathUtils.clamp( 1 - speed / PIVOT_FADE, 0, 1 );
		if ( this.grounded ) this.heading += rate * dt;
		if ( this.spin ) {

			this.heading += this.spin * MathUtils.RAD2DEG * dt;
			const left = Math.abs( this.spin ) - HIT_SPIN.decay * dt;
			this.spin = left < 0.05 ? 0 : Math.sign( this.spin ) * left;

		}

		this.slip = { held: 0, extra: 0 };
		const follow = ( handbrake ? REAL.slide : REAL.follow * ( surface?.grip ?? 1 ) ) * Math.max( 0.15, 1 - Math.abs( this.spin ) / 2 );
		const slip = ( ( this.heading - this.course ) % 360 + 540 ) % 360 - 180;
		this.course += slip * Math.min( 1, dt * follow );
		const wide = Math.abs( ( ( this.heading - this.course ) % 360 + 540 ) % 360 - 180 );
		this.sliding = surface ? Math.min( 1, Math.max( this.overGrip, wide / 35 ) ) : 0;

	}

	// Tyre tracks (drive-tracks.js) where the ground has a surface (the far worlds' dust), lasting as
	// long as it says, laid in what the effects are (which moves with the ground); none elsewhere.
	// Put down again on the same world (a pause, a new ride, R), the ones already laid stay, the next
	// starting afresh where it's put.
	// Where there's no surface but skids (the Earth), skid marks instead: drive-tracks.js's `skid`,
	// laid only while it slides (a drift, a spin, wheelspin), staying for good.
	setUpTracks() {

		// (In the arena, its own ground's: the ball hall's ice.)
		const dust = ( this.inArena ? this.arena.surface : null ) ?? this.surfaceOf?.() ?? null;
		const frame = dust ? null : this.skidsOf?.() ?? null;
		if ( frame !== null && this.skidFrame !== frame ) this.skidSurface = { trackLife: Infinity, skid: true };
		this.skidFrame = frame;
		const surface = dust ?? ( frame !== null ? this.skidSurface : null );
		const root = this.models.group.parent ?? this.models.group;
		if ( surface && this.tracks && this.tracksSurface === surface && this.tracksRoot === root ) {

			this.liftTracks();
			return;

		}

		this.tracks?.dispose();
		this.groove?.dispose();
		this.tracks = this.groove = null;
		this.tracksSurface = surface;
		if ( ! surface ) return;
		this.tracksRoot = root;
		this.tracks = createTyreTracks( this.tracksRoot, { life: surface.trackLife, colour: this.dust ?? 0x9a948a, detail: this.effects?.detail ?? 1, skid: !! surface.skid, fade: this.trackFade } );

	}

	// The next track starts afresh where the tyres come down, on hard ground and soft.
	liftTracks() {

		this.tracks?.lift();
		this.groove?.lift();

	}

	// None left of those laid (another city in the same scene).
	clearTracks() {

		this.tracks?.clear();
		this.groove?.clear();

	}

	// How hard (0..1) the tyres scrub in City Drive's handling (`feel`) besides a drift: stood on the
	// brakes at speed, and a fast corner held at all the tyres will take.
	cityScrub() {

		if ( ! this.feel || ! this.body || this.realistic ) return 0;
		const speed = Math.abs( this.speed );
		const { accel, lateral } = this.body;
		const braking = this.pedal < 0 && this.speed > 0 ? MathUtils.smoothstep( - accel / this.spec.brake, 0.7, 0.95 ) * MathUtils.smoothstep( speed, 7, 14 ) : 0;
		const cornering = MathUtils.smoothstep( Math.abs( lateral ) / ( this.feel.grip * GRAVITY ), 0.8, 1 ) * MathUtils.smoothstep( speed, 15, 24 );
		return Math.max( braking * 0.7, cornering * 0.45 );

	}

	// No slide on a far world's ground (drive-surface.js) carried over: put down, or changed ride.
	resetSurface() {

		this.slip = { held: 0, extra: 0 };
		this.sliding = 0;
		this.spin = 0;

	}

	// Space pressed again just after a drift, steering at speed on the ground: straight into the next
	// one (see DRIFT_CHAIN).
	chainable() {

		return ! this.drifting && this.grounded && ! this.air && this.steerInput() !== 0 && this.speed > DRIFT_MIN && this.clock - this.driftEnded <= DRIFT_CHAIN;

	}

	startDrift( direction ) {

		this.drifting = Math.sign( direction );
		this.driftTime = 0;
		this.driftLevel = 0;

	}

	// Out of the drift; let go of Space after a long enough one (`paid`) and it pays out its boost.
	endDrift( paid ) {

		if ( paid && this.driftLevel > 0 ) {

			const boost = DRIFT_BOOSTS[ this.driftLevel - 1 ];
			this.boost = { ...boost, left: boost.time };
			// A kick at once, then the push (see thrust).
			this.speed = Math.max( this.speed, Math.min( this.speed + boost.kick, this.spec.topSpeed / KMH * boost.speed ) );
			this.hud.flash( boost.name );
			this.fx?.turbo( this.driftLevel );
			this.jolt( JOLTS.turbo[ 0 ] * this.driftLevel, JOLTS.turbo[ 1 ] * this.driftLevel );

		}

		if ( this.drifting ) this.driftEnded = this.clock;
		this.drifting = 0;
		this.driftLevel = 0;

	}

	fireBooster() {

		if ( this.firing || this.gauge < BOOST_MIN ) return;
		this.firing = true;
		// Lit with a bang: a burst at the exhaust, the camera jolted and the nose kicked up.
		this.fx?.ignite();
		this.jolt( ...JOLTS.ignite );
		if ( this.body ) this.body.pitch.speed += BODY.kick * this.handling.squash;

	}

	// Whether a boost key (Shift or B, or the touch BOOST button, which presses B) is held.
	boostHeld() {

		return this.keys.has( 'KeyB' ) || this.keys.has( 'ShiftLeft' ) || this.keys.has( 'ShiftRight' );

	}

	// The booster in a plane's drop (plane.js's fall): lit again while a boost key is held, as
	// thrust() does, its gauge draining while it fires (run dry, it goes out until a key is pressed
	// again) and refilling while it doesn't. Returns { top, accel } (m/s, m/s²) while it fires,
	// for the fall to drive the car on by, else null.
	boostDrop( dt ) {

		if ( ! this.booster ) return null;
		this.rushLeft = Math.max( 0, ( this.rushLeft || 0 ) - dt );
		if ( ! this.firing && ! this.ranDry && this.gauge >= BOOST_MIN && this.boostHeld() ) this.fireBooster();
		if ( ! this.firing ) {

			this.gauge = Math.min( 1, this.gauge + dt / BOOST_RECHARGE * this.turbo );
			return null;

		}

		if ( this.rushLeft === 0 ) this.gauge = Math.max( 0, this.gauge - dt / ( BOOST_TIME * this.turbo ) );
		if ( this.gauge === 0 ) {

			this.firing = false;
			this.ranDry = true;
			this.fx?.cool( true );
			return null;

		}

		return { top: this.boostTop(), accel: BOOST_ACCEL };

	}

	// The booster as the plane's boost (plane.js, flying, not in a hoop run, which has its own tank):
	// B held (the touch BOOST button; Shift is DOWN as a plane) lights it, the same gauge as the
	// car's draining while it fires and refilling while it doesn't, tricks and pads topping it up as
	// ever. Returns whether it's firing this frame.
	boostPlane( dt ) {

		if ( ! this.booster ) return false;
		this.rushLeft = Math.max( 0, ( this.rushLeft || 0 ) - dt );
		const held = this.keys.has( 'KeyB' );
		if ( this.firing && ! held ) this.cutBooster();
		if ( ! this.firing && ! this.ranDry && this.gauge >= BOOST_MIN && held ) this.fireBooster();
		if ( ! this.firing ) {

			this.gauge = Math.min( 1, this.gauge + dt / BOOST_RECHARGE * this.turbo );
			return false;

		}

		if ( this.rushLeft === 0 ) this.gauge = Math.max( 0, this.gauge - dt / ( PLANE_BOOST_TIME * this.turbo ) );
		if ( this.gauge === 0 ) {

			this.firing = false;
			this.ranDry = true;
			this.fx?.cool( true );
			return false;

		}

		return true;

	}

	// Let go of the booster before it runs dry: the exhaust cools, and the gauge starts refilling.
	cutBooster() {

		if ( ! this.firing ) return;
		this.firing = false;
		this.fx?.cool();

	}

	// Boost from somewhere else (World Drive's boost pads): `share` of a full gauge, filling it at
	// most. Returns how much it took.
	addBoost( share ) {

		if ( ! this.booster || ! this.active ) return 0;
		const before = this.gauge;
		this.gauge = Math.min( 1, this.gauge + share );
		this.ranDry = false;
		this.hud.setBoost?.( this.gauge );
		this.hud.refuel?.( this.gauge - before );
		return this.gauge - before;

	}

	// The fastest the booster pushes it (m/s): BOOST_SPEED times the top speed, or RUSH_SPEED in a
	// boost rush.
	boostTop() {

		return this.spec.topSpeed / KMH * ( this.rushLeft > 0 ? RUSH_SPEED : BOOST_SPEED );

	}

	// A boost rush (World Drive's Discoveries): the gauge filled, and for `seconds` boosting doesn't
	// drain it and pushes on up to RUSH_SPEED times the top speed. Ends early if the car is put down
	// again.
	rush( seconds ) {

		if ( ! this.booster || ! this.active ) return;
		this.addBoost( 1 );
		this.rushLeft = Math.max( this.rushLeft || 0, seconds );

	}

	// Boosting at nearly the booster's top speed for a moment: supersonic, with a boom, until the
	// speed drops (see SUPERSONIC).
	checkSupersonic( dt ) {

		const top = this.spec.topSpeed / KMH * BOOST_SPEED;
		if ( ! this.supersonic ) {

			this.nearTop = this.firing && this.speed >= top * SUPERSONIC.near ? this.nearTop + dt : 0;
			if ( this.nearTop >= SUPERSONIC.after ) {

				this.supersonic = true;
				this.fx?.boom();
				this.jolt( ...JOLTS.boom );
				// (The shake dies away with stunts on, which is where it's used: see turnView.)
				if ( this.launch ) this.shake = Math.max( this.shake, SUPERSONIC.shake );
				// The HUD's tag glows in the ride's colour (its flame's, or its boost style's).
				this.hud.setSupersonic?.( true, this.fx?.tint );

			}

		} else if ( this.speed < top * SUPERSONIC.below ) {

			this.supersonic = false;
			this.nearTop = 0;
			this.hud.setSupersonic?.( false );

		}

		this.warp += ( ( this.supersonic ? 1 : 0 ) - this.warp ) * Math.min( 1, dt * SUPERSONIC.ease );

	}

	// The booster and drift boosts push past the top speed while they last; after them it comes
	// back down to the top speed.
	thrust( dt, top ) {

		// Held down, the booster lights as soon as there's enough in the gauge (pressed with too
		// little, a pad's top-up, held from before a resume), but not again after the hold ran it
		// dry, until it's pressed again (or a pad tops it up): no sputter of 15 % bursts.
		if ( this.booster && ! this.firing && ! this.ranDry && this.gauge >= BOOST_MIN && this.boostHeld() ) this.fireBooster();
		const base = this.spec.topSpeed / KMH;
		this.rushLeft = Math.max( 0, ( this.rushLeft || 0 ) - dt );
		if ( this.firing ) {

			if ( this.rushLeft === 0 ) this.gauge = Math.max( 0, this.gauge - dt / ( BOOST_TIME * this.turbo ) );
			if ( this.gauge === 0 ) {

				// Run dry: the flame coughs out, and the exhaust glows on and cools.
				this.firing = false;
				this.ranDry = true;
				this.fx?.cool( true );

			}
			const most = this.boostTop();
			if ( ! this.grounded ) this.pushAlongNose( BOOST_ACCEL * dt, most );
			else if ( this.speed < most ) this.speed = Math.min( this.speed + BOOST_ACCEL * dt, most );

		} else {

			this.gauge = Math.min( 1, this.gauge + dt / BOOST_RECHARGE * this.turbo );

		}

		if ( this.boost ) {

			if ( this.speed < base * this.boost.speed ) this.speed = Math.min( this.speed + DRIFT_BOOST_ACCEL * dt, base * this.boost.speed );
			this.boost.left -= dt;
			if ( this.boost.left <= 0 ) this.boost = null;

		} else if ( ! this.firing && this.speed > top + this.downhill && ( this.grounded || this.flying ) ) {

			const most = top + this.downhill;
			this.speed = Math.max( most, this.speed - ( this.speed - most ) * Math.min( 1, dt * 1.2 ) - dt );

		}

	}

	// The booster off the ground: `dv` (m/s) more the way the nose points, as it's turned (a jump's
	// spin or flip, flying's climb or a trick). Along the ground it may only bring the speed up to
	// `cap` (BOOST_SPEED times the top speed, as on the road: the most a challenge's legs allow), or
	// keep what's over that, and slow it pointing back; upward it adds up to BOOST_CLIMB m/s.
	// Flying (F) goes the way it heads, so only the push along that counts there.
	pushAlongNose( dv, cap ) {

		const nose = _nose.set( 0, 0, - 1 ).applyQuaternion( this.attitude( _attitude ) );
		// (The scene's -x is east and +z north: see move.)
		const east = - nose.x, north = nose.z;
		if ( this.flying ) {

			const rad = this.heading * MathUtils.DEG2RAD;
			const speed = this.speed + dv * ( east * Math.sin( rad ) + north * Math.cos( rad ) );
			this.speed = Math.abs( speed ) > cap && Math.abs( speed ) > Math.abs( this.speed ) ? Math.sign( speed ) * Math.max( cap, Math.abs( this.speed ) ) : speed;

		} else {

			const rad = this.course * MathUtils.DEG2RAD;
			let ve = Math.sin( rad ) * this.speed + east * dv;
			let vn = Math.cos( rad ) * this.speed + north * dv;
			const was = Math.abs( this.speed );
			const now = Math.hypot( ve, vn );
			if ( now > cap && now > was ) {

				ve *= Math.max( cap, was ) / now;
				vn *= Math.max( cap, was ) / now;

			}

			this.speed = Math.hypot( ve, vn );
			if ( this.speed > 1e-6 ) this.course = Math.atan2( ve, vn ) * MathUtils.RAD2DEG;

		}

		if ( nose.y < 0 || this.vy < BOOST_CLIMB ) this.vy = Math.min( this.vy + nose.y * dv, Math.max( this.vy, BOOST_CLIMB ) );

	}

	// F held: off the ground and up. Steering, gas and brake keep working in the air.
	takeOff() {

		this.flying = true;
		this.grounded = false;
		this.airTime = 0;
		this.driftHop = false;
		if ( this.drifting ) this.endDrift( false );
		this.hud.setFlying?.( true );
		if ( ! this.launch ) return;
		if ( ! this.air ) {

			this.enterAir( true );
			return;

		}

		// From a jump or a launch: it flies on as it's turned, heading the way its nose points (or
		// the way it's going, nose up or down), and rights itself from there (see flightSpin).
		const { air } = this;
		const middle = this.middle( _b );
		_z.set( 0, 0, - 1 ).applyQuaternion( air.q );
		if ( Math.hypot( _z.x, _z.z ) > 0.3 ) this.heading = ( Math.atan2( - _z.x, _z.z ) * MathUtils.RAD2DEG + 360 ) % 360;
		else this.heading = this.course;
		this.speed *= Math.cos( ( this.course - this.heading ) * MathUtils.DEG2RAD );
		this.course = this.heading;
		this.pitch = 0;
		this.roll = 0;
		const flown = _q.setFromEuler( _euler.set( 0, headingToYaw( this.heading ), 0, 'YXZ' ) );
		const at = localToEnu( middle.sub( _a.copy( this.centre ).applyQuaternion( flown ) ) );
		this.east = at.east;
		this.north = at.north;
		this.y = at.up;
		air.q.premultiply( flown.invert() );
		air.flight = true;
		air.flew = true;
		air.wall = null;

	}

	// Height while flying: climbing toward a hover with F held, gliding down without it, never
	// below the ground and never up through a roof or a bridge. Touching down is gentle, whatever
	// the speed. With no ground found under it (Google's tiles there still loading) it holds its
	// height instead of gliding down, so it can't sink through ground that arrives late.
	flyHeight( dt, shift, ground ) {

		this.altitude = ground === null ? null : Math.max( 0, this.y - ground );
		const glide = ground === null ? 0 : - FLY_GLIDE;
		const climb = shift ? FLY_CLIMB * MathUtils.clamp( 1 - ( this.altitude ?? 0 ) / FLY_CEILING, - 0.5, 1 ) : glide;
		this.vy += ( climb - this.vy ) * Math.min( 1, dt * 2.5 );
		if ( this.vy > 0 ) {

			enuToLocal( this.east, this.north, this.y + this.height / 2, _origin );
			if ( this.cast( _origin, UP, this.height / 2 + this.vy * dt + 0.2 ) ) this.vy = 0;

		}

		this.y += this.vy * dt;
		if ( ground !== null && this.y <= ground ) {

			this.y = ground;
			this.vy = Math.max( this.vy, 0 );
			if ( ! shift ) this.land();

		}

		this.pitch += ( MathUtils.clamp( this.vy / Math.max( 6, Math.abs( this.speed ) ), - 0.35, 0.35 ) - this.pitch ) * Math.min( 1, dt * 3 );

	}

	// Falling `height` m over the ground: gravity, or under the parachute (`chute`, a plane's drop,
	// plane.js: opened as it comes down through PARACHUTE.open), a slow, steady sink and its speed
	// across the ground easing off.
	fallStep( dt, height ) {

		const chute = this.chute;
		if ( chute && ! chute.open && this.vy < 0 && height <= Math.max( PARACHUTE.open, - this.vy * PARACHUTE.lead ) ) {

			chute.open = true;
			this.hud.flash( 'Parachute!' );
			this.showChute( true );

		}

		if ( chute?.open ) {

			chute.t += dt;
			this.vy += ( - chuteSink( this.gravity ) - this.vy ) * Math.min( 1, dt * PARACHUTE.settle );
			this.speed *= Math.exp( - PARACHUTE.drag * dt );

		} else if ( this.bailing ) {

			// Out of a plane (bailOut): falling as a drop does, up to a skydiver's speed, faster with
			// the booster lit (a dive); slowed to it again from faster.
			const terminal = dropTerminal( this.gravity, this.firing );
			if ( this.vy > - terminal ) this.vy = Math.max( - terminal, this.vy - dropPull( this.gravity ) * dt );
			else this.vy += ( - terminal - this.vy ) * Math.min( 1, dt * 2 );

		} else {

			this.vy -= this.fall * ( this.air?.wipeout ? this.air.tumble ? TUMBLE.fall : WIPE_FALL : 1 ) * dt;

		}

	}

	// Bailed out of a plane (plane.js's drop, its kit already gone): a car in the air, as out of a
	// jump, free to flip and spin on its own keys, its booster lit to dive. `vy`: the plane's climb
	// (only falling is kept); `ground`: the height last found under it (the scene's frame), where it's
	// put back if it falls off the world. Its speed across the ground is what the booster reaches at
	// most, so a bail-out at 3,500 km/h doesn't skim the car along.
	bailOut( { vy = 0, ground = null } = {} ) {

		this.bailing = true;
		this.grounded = false;
		this.flying = false;
		this.chute = null;
		// (A trick boost paid in the plane is dropped, as landing one drops it: plane.js's finish.)
		this.boost = null;
		this.vy = Math.min( vy, 0 );
		const most = this.spec.topSpeed / KMH * BOOST_SPEED;
		this.speed = MathUtils.clamp( this.speed, - most, most );
		this.course = this.heading;
		this.lastSafe = { east: this.east, north: this.north, y: ground ?? this.y };
		this.airTime = 0;
		this.hud.setPlane?.( false );
		this.onPlane?.( false );
		if ( this.launch ) this.enterAir();
		this.hud.flash( this.launch ? 'Bailed out! W/S flip · A/D spin · Boost to dive' : 'Bailed out! Boost to dive' );

	}

	// The parachute's canopy and lines, over the vehicle while it's open (made the first time).
	showChute( on ) {

		if ( ! on ) {

			this.chute = null;
			if ( this.chuteMesh ) this.chuteMesh.visible = false;
			return;

		}

		const radius = Math.max( PARACHUTE.least, this.width * PARACHUTE.size );
		if ( ! this.chuteMesh || this.chuteMesh.userData.radius !== radius ) {

			this.disposeChute();
			const group = new Group();
			group.userData.radius = radius;
			const canopy = new Mesh( new SphereGeometry( radius, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2.6 ), new MeshStandardMaterial( { color: 0xff5a36, roughness: 0.8, side: DoubleSide } ) );
			canopy.scale.y = 0.6;
			group.add( canopy );
			// Lines from round the canopy's rim down to the vehicle's roof (the group's origin is the canopy's middle).
			const rim = Math.sin( Math.PI / 2.6 ) * radius;
			const rimY = Math.cos( Math.PI / 2.6 ) * radius * 0.6;
			const drop = radius * 1.6;
			const points = [];
			for ( let i = 0; i < 8; i ++ ) {

				const a = i / 8 * Math.PI * 2;
				points.push( Math.cos( a ) * rim, rimY, Math.sin( a ) * rim, 0, - drop, 0 );

			}

			const lines = new LineSegments( new BufferGeometry().setAttribute( 'position', new Float32BufferAttribute( points, 3 ) ), new LineBasicMaterial( { color: 0xeeeeee } ) );
			group.add( lines );
			for ( const part of [ canopy, lines ] ) {

				part.userData.noCollide = true;
				part.renderOrder = PLACED_ORDER;

			}
			group.userData.drop = drop;
			( this.models.group.parent ?? this.models.group ).add( group );
			this.chuteMesh = group;

		}

		this.chuteMesh.visible = true;
		this.placeChute();

	}

	// Over the middle of the vehicle's roof, opening out over a moment and swaying a little.
	placeChute() {

		const mesh = this.chuteMesh;
		if ( ! mesh?.visible || ! this.chute ) return;
		const t = this.chute.t;
		this.middle( mesh.position );
		mesh.position.y += this.height / 2 + mesh.userData.drop;
		const open = MathUtils.clamp( t / 0.4, 0.1, 1 );
		mesh.scale.set( open, MathUtils.clamp( t / 0.25, 0.3, 1 ), open );
		mesh.rotation.set( Math.sin( t * 1.7 ) * 0.06, headingToYaw( this.heading ), Math.cos( t * 1.3 ) * 0.06 );

	}

	disposeChute() {

		if ( ! this.chuteMesh ) return;
		this.chuteMesh.removeFromParent();
		this.chuteMesh.traverse( part => {

			part.geometry?.dispose();
			part.material?.dispose();

		} );
		this.chuteMesh = null;

	}

	land() {

		this.flying = false;
		this.grounded = true;
		this.vy = 0;
		this.airTime = 0;
		this.hud.setFlying?.( false );
		if ( this.air ) this.landFlight();

	}

	// Down from flying with stunts on: the tricks done on the way pay out, unless a trick has it on
	// its roof or side, which is a wipeout as off a jump.
	landFlight() {

		const { air } = this;
		const q = this.attitude( new Quaternion() );
		if ( this.tilt( q ) <= this.handling.landTilt ) {

			const tricks = this.tricksOf( air );
			this.air = null;
			this.hud.setPending?.( null );
			this.landedAt = this.clock;
			this.payTricks( tricks );
			return;

		}

		const at = localToEnu( this.middle( _b ) );
		air.q.copy( q );
		air.flight = false;
		this.east = at.east;
		this.north = at.north;
		this.y = at.up - this.centre.y;
		this.grounded = false;
		this.wipeOut( this.groundAt( this.east, this.north, at.up + 0.3 ) ?? this.y );

	}

	// R: back on the ground a few metres ahead, upright and stopped, or if that's blocked or there's
	// no ground there, at a spot it drove through freely a moment ago.
	respawn() {

		const rad = this.heading * Math.PI / 180;
		const de = Math.sin( rad ), dn = Math.cos( rad );
		let spot = this.backOnRoad ? this.streetSpot() : null;
		if ( ! spot && ! this.wallAhead( de, dn, RESPAWN_AHEAD ) ) {

			const east = this.east + de * RESPAWN_AHEAD;
			const north = this.north + dn * RESPAWN_AHEAD;
			const ground = this.groundAt( east, north );
			if ( ground !== null && Math.abs( ground - this.y ) < 3 ) spot = { east, north, y: ground };

		}

		Object.assign( this, spot ?? this.lastGood );
		Object.assign( this, { speed: 0, vy: 0, steer: 0, pitch: 0, roll: 0, course: this.heading, grounded: true, airTime: 0, stuckTime: 0, driftHop: false, boost: null } );
		if ( this.air ) {

			// Out of whatever it was doing in the air.
			this.air = null;
			this.view = this.heading;
			this.hud.setPending?.( null );

		}

		// (On another street, facing along it: the view's there at once, not swung round to it.)
		if ( spot?.heading !== undefined ) {

			this.view = this.heading;
			this.lastBase = null;
			this.cameraCut = true;

		}

		// A bail: out of the combo too.
		if ( this.launch ) {

			this.mult = 1;
			this.showScore();

		}

		if ( this.flying ) this.land();
		if ( this.drifting ) this.endDrift( false );
		// No spin or slide carried over, and its tracks start afresh where it's put.
		this.resetSurface();
		this.liftTracks();
		this.recentGood = this.lastGood = { east: this.east, north: this.north, y: this.y };
		this.hud.flash( 'Back on the road' );

	}

	// The nearest street R can put it on: with ground near its own height (or any, fallen off it all),
	// and nothing solid where it would stand. Null if there's none.
	streetSpot() {

		for ( const at of this.backOnRoad( this.east, this.north, this.heading ) ) {

			const near = this.groundAt( at.east, at.north, this.y + 4 );
			const ground = near !== null && near > this.y - 12 ? near : this.groundAt( at.east, at.north, this.y + 60 );
			if ( ground === null ) continue;
			const rad = at.heading * Math.PI / 180;
			const reach = Math.max( this.length, this.width ) / 2 + 0.5;
			const free = [ [ Math.sin( rad ), Math.cos( rad ) ], [ Math.cos( rad ), - Math.sin( rad ) ] ].every( ( [ de, dn ] ) => {

				// (From one side through to the other, so it needn't start inside anything's middle.)
				enuToLocal( at.east - de * reach, at.north - dn * reach, ground + 0.9, _origin );
				const hit = this.cast( _origin, _dir.set( - de, 0, dn ), reach * 2 );
				return ! hit?.face || ! this.isWall( hit );

			} );
			if ( free ) return { ...at, y: ground };

		}

		return null;

	}

	// Ride mode's route: put back on its road, ( de, dn ) m from here, facing `heading`, still going
	// (a rider pushed back onto the road doesn't stop pedalling). False if there's no ground there.
	moveBy( de, dn, heading ) {

		const east = this.east + de, north = this.north + dn;
		const ground = this.groundAt( east, north ) ?? this.groundAt( east, north, this.y + SKIN_LOOK );
		if ( ground === null ) return false;
		Object.assign( this, { east, north, y: ground, heading, course: heading, view: heading, vy: 0, steer: 0, pitch: 0, roll: 0, grounded: true, airTime: 0, stuckTime: 0 } );
		if ( this.air ) this.air = null;
		this.resetSurface();
		this.liftTracks();
		this.recentGood = this.lastGood = { east, north, y: ground };
		return true;

	}

	// Pressing on without getting anywhere says how to get unstuck. Meanwhile, remember where it
	// moves freely, for R.
	checkStuck( dt, pressing, moved ) {

		if ( pressing && moved < STUCK_SPEED * dt && ! this.flying && ! this.air ) this.stuckTime += dt;
		else this.stuckTime = Math.min( 0, this.stuckTime + dt );
		if ( this.stuckTime >= STUCK_TIME ) {

			this.hud.flash( this.fly ? 'Stuck? Hold F to fly or press R' : 'Stuck? Press R' );
			// Again in a few seconds if it's still stuck.
			this.stuckTime = - 2;

		}

		this.goodTimer += dt;
		if ( this.grounded && Math.abs( this.speed ) > 1 && moved > 0.5 * dt && this.goodTimer >= 0.5 ) {

			this.goodTimer = 0;
			this.lastGood = this.recentGood;
			this.recentGood = { east: this.east, north: this.north, y: this.y };

		}

	}

	// --- water (the `water` option) ---

	// Under a vehicle that floats, on the ground, every WATER_EVERY s: whether it's on water, where
	// it throws up spray. To the Driver, water is ground like any other (in Google's mesh it's drawn
	// as ground), so every vehicle drives on it.
	lookForWater( dt ) {

		this.wetIn -= dt;
		if ( this.wetIn > 0 || ! this.grounded || this.flying || this.air ) return;
		this.wetIn = WATER_EVERY;
		this.onWater = this.water.look( this.east, this.north, this.y ).level !== null;

	}

	// World Drive's feel: the body pitching and rolling on its springs toward how it's speeding up or
	// slowing and how hard it's turning (on its wheels; elsewhere it settles back), and its rear
	// tyres spinning up as it's floored from a standstill (see BODY, SPIN).
	lean( dt, throttle ) {

		const { body } = this;
		const onWheels = this.grounded && ! this.air && ! this.flying;
		if ( dt > 0 ) {

			// How fast it's speeding up (m/s²) and how hard it's turning (m/s² across the way it goes),
			// eased, so a single jolt of a frame doesn't throw it about. Put somewhere else (back on its
			// wheels after R, say) it hasn't sped up or turned at all.
			const turn = ( ( this.course - body.lastCourse ) % 360 + 540 ) % 360 - 180;
			const moved = onWheels && Math.abs( this.speed - body.lastSpeed ) < BODY.jump && Math.abs( turn ) < 45;
			const accel = MathUtils.clamp( ( this.speed - body.lastSpeed ) / dt, - 40, 40 );
			const lateral = MathUtils.clamp( this.speed * turn * MathUtils.DEG2RAD / dt, - 40, 40 );
			const ease = Math.min( 1, dt * 10 );
			body.accel += ( ( moved ? accel : 0 ) - body.accel ) * ease;
			body.lateral += ( ( moved ? lateral : 0 ) - body.lateral ) * ease;

		}

		body.lastSpeed = this.speed;
		body.lastCourse = this.course;
		const soft = this.handling.squash;
		const pitch = MathUtils.clamp( body.accel * BODY.pitch * soft, - BODY.most, BODY.most );
		const roll = MathUtils.clamp( body.lateral * BODY.roll * soft * ( this.drifting ? BODY.drifting : 1 ), - BODY.most, BODY.most );
		spring( body.pitch, pitch, dt, BODY.stiffness, BODY.damping );
		spring( body.roll, roll, dt, BODY.stiffness, BODY.damping );

		// Floored from a standstill (the gas going down with it all but stopped): the rear tyres spin.
		if ( throttle && ! body.throttle && this.grounded && Math.abs( this.speed ) < 1 ) body.spinFrom = this.clock;
		body.throttle = throttle;
		const since = this.clock - body.spinFrom;
		if ( throttle && onWheels && ! this.drifting && this.speed < SPIN.until && since < SPIN.time ) this.wheelspin = 1 - since / SPIN.time;
		else this.wheelspin = Math.max( 0, this.wheelspin - dt * 4 );

	}

	// The camera jolted for effect: the view punched `fov` degrees wider and nodded up `nod` of the
	// vehicle's height, each springing back (see JOLT). Not when the app has turned that off.
	jolt( fov, nod ) {

		if ( ! this.motion ) return;
		this.jolts.fov.speed += fov * JOLT.gain;
		this.jolts.nod.speed += nod * JOLT.gain;

	}

	ringJolts( dt ) {

		const { fov, nod } = this.jolts;
		if ( fov.value || fov.speed ) spring( fov, 0, dt, JOLT.stiffness, JOLT.damping );
		if ( nod.value || nod.speed ) spring( nod, 0, dt, JOLT.stiffness, JOLT.damping );

	}

	// How much wider (degrees) the view is punched by a jolt just now: an app adds it to its field
	// of view, as it does `warp`.
	get punch() {

		return this.jolts?.fov.value ?? 0;

	}

	updateFx( dt ) {

		// Its size as it was, not as a squash has it this moment.
		const { scale } = this;
		const wheel = ( this.rear - this.length * 0.2 ) / scale;
		const track = this.width * 0.4 / scale;
		// How hard it's sliding on a far world's dust (on its own, or a Space drift), for its tracks and
		// the dust its tyres throw up; null where there's no dust to throw.
		const skids = !! this.tracksSurface?.skid;
		const under = skids ? this.tyreGround?.() ?? null : null;
		const soft = !! under?.soft;
		// (Gravel throws it up however straight it's driven.)
		const dusty = this.tracks && ! skids || under?.dust ? Math.max( this.sliding, this.drifting ? 1 : 0, this.rocky ?? 0 ) : null;
		// On the Earth's roads, how hard its tyres are scrubbing (0..1): a drift, a hit's spin, wheelspin.
		const scrub = skids ? Math.max( this.drifting ? 1 : 0, Math.min( 1, Math.abs( this.spin ) / 2 ), this.wheelspin ?? 0, this.realistic ? this.overGrip ?? 0 : 0, this.cityScrub(), this.arenaScrub ) : 0;
		// (Heard too: the tyres' squeal, World Drive's engine-sound.js.)
		this.scrub = this.grounded && ! this.inArena && ! this.flying && ! this.air && ! this.floats && ! soft && ! under?.none ? scrub : 0;
		this.shadow?.update( this );
		if ( this.tracks ) {

			// Pressed into the dust behind its rear wheels while they're on it (not a hovercraft's skirt);
			// on the Earth, rubber left only while they scrub, but pressed into soft ground too.
			if ( this.grounded && ! this.flying && ! this.air && ! this.floats && this.entry?.pivot && ! under?.none && ( ! skids || soft || ( scrub > SKID_FROM && Math.abs( this.speed ) > 1 ) ) ) {

				const { pivot } = this.entry;
				const root = this.tracksRoot;
				root.updateMatrixWorld();
				// A two-wheeler (its spec's `bike`) has one rear wheel, in the middle: one track.
				const bike = !! this.spec?.bike;
				const side = bike ? 0 : track;
				const left = root.worldToLocal( pivot.localToWorld( _trackL.set( - side, 0, wheel ) ) );
				const right = bike ? null : root.worldToLocal( pivot.localToWorld( _trackR.set( side, 0, wheel ) ) );
				const up = root.worldToLocal( pivot.localToWorld( _trackU.set( - side, 1, wheel ) ) ).sub( left ).normalize();
				if ( soft ) this.groove ??= createTyreTracks( root, { life: Infinity, colour: this.dust ?? 0x9a948a, detail: this.effects?.detail ?? 1, lift: 0.05, fade: this.trackFade, grounds: skids } );
				( soft ? this.groove : this.tracks ).add( left, right, up, bike ? 0.15 : Math.max( 0.15, this.width * 0.11 ), skids ? scrub : dusty, under?.ground );
				// (Off one and onto the other: the next strip there starts afresh.)
				( soft ? this.tracks : this.groove )?.lift();

			} else this.liftTracks();
			this.tracks.update( dt );

		}

		if ( ! this.fx ) return;
		this.scraping = Math.max( 0, this.scraping - dt );
		this.fx.update( {
			pivot: this.entry.pivot,
			size: { width: this.width, height: this.height, length: this.length, rear: this.rear, scale },
			wheels: [ _a.set( - track, 0.05, wheel ), _b.set( track, 0.05, wheel ) ],
			velocity: _target.set( - Math.sin( this.course * Math.PI / 180 ) * this.speed, this.vy, Math.cos( this.course * Math.PI / 180 ) * this.speed ),
			// As a plane, no exhaust: a trick boost paid in the air waits for the wheels (plane.js).
			flame: this.aircraft?.on && ! this.aircraft.dropping ? 0 : this.firing || this.arenaBoost ? 1 : this.boost ? 0.55 : 0,
			// A trail (World Drive's Garage) shows behind it boosting or flying.
			trail: this.firing || this.arenaBoost || this.boost || this.flying || this.aircraft?.on ? 1 : 0,
			drifting: !! this.drifting && this.grounded,
			level: this.driftLevel,
			scrape: this.scraping > 0 ? this.scrapeAt : null,
			// Ink is left on the road only on its wheels; supersonic, streaks of air go past it.
			grounded: this.grounded && ! this.flying && ! this.air,
			supersonic: this.supersonic,
			// Two streams of light off its back corners in a jump (not a drift's little hop, nor flying,
			// nor rolling over after one).
			jumping: ! this.grounded && ! this.flying && ! this.aircraft?.on && ! this.driftHop && ! this.machine && ! this.air?.tumble,
			// A hovercraft on water throws up spray as it goes.
			water: this.floats && this.onWater && this.grounded && ! this.flying ? { level: this.y, spray: MathUtils.clamp( Math.abs( this.speed ) / 25, 0, 1 ) } : null,
			// Floored from a standstill, smoke off the rear tyres (not a hovercraft's, on its skirt).
			burnout: this.floats ? 0 : this.wheelspin,
			dusty,
			dustColour: under?.dust ?? null,
			loose: this.rocky ?? 0,
			dt,
		} );

	}

	// Drive on at this frame's speed, up to anything solid in the way at bumper height, and stop
	// there (or, with crash: 'launch', bounce off it).
	move( dt ) {

		// On a world so small that a car would go round it in orbit (Bennu's at 72 km/h in the game's
		// gravity), no faster on the ground or in a jump than its `most` (m/s: main.js), boosts and all,
		// or the ground falls away under it faster than it falls and it flies off. Not the plane, which
		// has its own top (planeTop).
		if ( this.most && ! this.flying && Math.abs( this.speed ) > this.most ) this.speed = Math.sign( this.speed ) * this.most;
		const rad = this.course * Math.PI / 180;
		const ownE = Math.sin( rad ) * this.speed;
		const ownN = Math.cos( rad ) * this.speed;
		let ve = ownE;
		let vn = ownN;
		// Live weather's wind (World Drive, weather.js: null but on the Earth with its effects on, never in
		// a challenge's run) pushes it along while it's off the ground: a jump by AIR_DRIFT of it, the
		// plane by PLANE_DRIFT. Only this step's way: its speed, course and turns are its own. Against a
		// wall the wind only holds it there: the hit is its own speed's. (Counted in, a bounce sent it
		// off at its own speed, the wind pushed it back next frame, and every hit after the first in a
		// jump throws it up a little more: it climbed the wall and hung in the sky.)
		if ( this.wind && ! this.grounded ) {

			const share = this.flying ? PLANE_DRIFT : AIR_DRIFT;
			ve += this.wind.east * share;
			vn += this.wind.north * share;

		}

		// A real tropical storm's gale (World Drive, weather.js: null but inside one, with Weather effects
		// on, never in a challenge's run) pushes it sideways on the road too: GALE_PUSH of the wind across
		// its way, at most GALE_PUSH_MOST m/s, and only as it gets going (a car stood still isn't blown
		// down the road). Its speed and course are its own, so it steers back.
		if ( this.gale && this.grounded && ! this.flying ) {

			const across = this.gale.east * Math.cos( rad ) - this.gale.north * Math.sin( rad );
			const push = Math.max( - GALE_PUSH_MOST, Math.min( GALE_PUSH_MOST, across * GALE_PUSH ) ) * Math.min( 1, Math.abs( this.speed ) / 8 );
			ve += Math.cos( rad ) * push;
			vn -= Math.sin( rad ) * push;

		}

		const v = Math.hypot( ve, vn );
		if ( v * dt < 1e-6 ) return;

		let wall = this.wallAhead( ve / v, vn / v, v * dt );
		// (An app may have it go through what's there: City Drive's wrecking ram opens a hole in it, and
		// what's behind is met in its turn.)
		for ( let i = 0; wall && i < 3 && this.goesThrough?.( ownE, ownN, wall ); i ++ ) wall = this.wallAhead( ve / v, vn / v, v * dt );
		const travel = wall ? wall.travel : v * dt;
		this.east += ve / v * travel;
		this.north += vn / v * travel;
		if ( ! wall || ! this.crash( ownE, ownN, wall ) ) return;
		// Sliding, it goes what's left of the step along the wall (as far as that's clear). Left out, a
		// ride steered into the wall met it again each step before it had moved, and hung there at speed.
		const into = ownE * wall.east + ownN * wall.north;
		const te = ownE - wall.east * into;
		const tn = ownN - wall.north * into;
		const along = Math.hypot( te, tn );
		const left = ( v * dt - travel ) * along / Math.hypot( ownE, ownN );
		if ( ! ( left > 1e-6 ) ) return;
		const next = this.wallAhead( te / along, tn / along, left );
		this.east += te / along * ( next ? next.travel : left );
		this.north += tn / along * ( next ? next.travel : left );

	}

	// The nearest wall in the way of going `distance` metres east and north by ( de, dn ), as seen by
	// rows of rays at the bumper heights from the middle and both sides of the leading end: how far
	// the vehicle can go before touching it, and its normal (east, north) facing back at the vehicle.
	// The ground and ramps aren't walls, and nor is the side of a rib on a corrugated wall: a wall is
	// only one that is there looking straight at it from where the ray started.
	//
	// In the air with stunts on, turned any way about the middle of its box, the rays start under
	// that middle, in rows up the height the box takes as it's turned, and reach as far as the box
	// does that way and across it.
	wallAhead( de, dn, distance ) {

		let reach, side, rows;
		if ( this.air && ! this.air.flight ) {

			const { q } = this.air;
			reach = this.extent( _a.set( - de, 0, dn ), q );
			side = this.extent( _a.set( - dn, 0, - de ), q );
			const middle = this.centre.y;
			const up = this.extent( UP, q ) * 0.6;
			rows = [ ...new Set( [ Math.max( this.bumpers[ 0 ], middle - up ), middle, middle + up ] ) ];

		} else if ( this.air?.flight ) {

			// Flying with stunts on, it's tipped by its climb or dive, or by a trick, about where it
			// stands: they reach as far as its box does that way, turned as it is. (Gliding nose down
			// into a wall, the top of the kart went 0.3 m into it.)
			const q = this.attitude( _attitude );
			_a.set( - de, 0, dn );
			reach = this.extent( _a, q ) + _c.copy( this.centre ).applyQuaternion( q ).dot( _a );
			side = this.extent( _a.set( - dn, 0, - de ), q );
			rows = this.bumpers;

		} else {

			const rad = this.heading * Math.PI / 180;
			const along = de * Math.sin( rad ) + dn * Math.cos( rad );
			reach = ( along >= 0 ? this.front : this.rear ) * Math.abs( along ) + this.width / 2 * Math.sqrt( Math.max( 0, 1 - along * along ) );
			// Just inside its sides, so a wall it drives alongside doesn't stop it; with stunts, right
			// at them, so a glancing blow finds the corner (a wall alongside is only scraped).
			side = Math.max( 0, this.width / 2 - ( this.launch ? 0 : 0.1 ) );
			rows = this.bumpers;

		}

		_dir.set( - de, 0, dn );
		let wall = null;
		for ( const up of rows ) for ( const right of [ 0, - side, side ] ) {

			enuToLocal( this.east + dn * right, this.north - de * right, this.y + up, _origin );
			const hit = this.cast( _origin, _dir, distance + reach );
			if ( ! hit?.face ) continue;
			if ( ! this.isWall( hit ) ) continue;
			const travel = Math.max( 0, hit.distance - reach );
			if ( wall && travel >= wall.travel ) continue;
			const length = Math.hypot( _normal.x, _normal.z );
			const facing = - _normal.x * de + _normal.z * dn > 0 ? - 1 : 1;
			const east = - _normal.x / length * facing;
			const north = _normal.z / length * facing;
			_back.set( east, 0, - north );
			const ahead = this.cast( _origin, _back, hit.distance + 1 );
			if ( ! ahead?.face || Math.abs( _normal.copy( ahead.face.normal ).transformDirection( ahead.object.matrixWorld ).dot( _back ) ) < 0.7 ) continue;
			wall = { travel, east, north };

		}

		return wall;

	}

	// Hit a wall at ( ve, vn ) m/s east and north: the vehicle stops against it, where it is,
	// facing as it was. Backing away (or steering along it) drives off again. A drift or a drift
	// boost ends there too. (True if it slid along it instead.)
	crash( ve, vn, wall ) {

		const into = - ( ve * wall.east + vn * wall.north );
		if ( into <= 0 ) return;
		// (An app may want to hear of it: City Drive marks the wall and the car.)
		this.onWall?.( into, wall );
		// (A far world's spin is the ground's: none carried into the sky.)
		if ( this.flying ) this.spin = 0;
		// On a far world's loose ground, with stunts on: skated off it, spinning, whatever the walls do.
		if ( this.launch && ! this.flying && ! ( this.air && ! this.air.flight ) && this.surfaceOf?.() ) {

			this.spinOut( ve, vn, wall, into );
			return;

		}

		if ( this.launch && this.walls !== 'slide' ) {

			this.bounce( ve, vn, wall, into );
			return;

		}

		if ( this.launch && this.slide( ve, vn, wall, into ) ) return true;

		this.speed = 0;
		this.course = this.heading;
		this.boost = null;
		if ( this.drifting ) this.endDrift( false );
		if ( into > CRASH_FLASH ) {

			// Felt as well as said: squashed against it and the view shaken (for the view, only with
			// the camera's effects on), a little less than a stunt's hit.
			this.squashBy( into * SQUASH.hit * 0.6, 'hit' );
			this.shake = Math.max( this.shake, Math.min( 0.3, into * SHAKE * 0.5 ) * this.handling.shake );
			this.hud.flash( 'Crash!', 'crash' );

		}

	}

	// walls: 'slide'. Hit a wall at ( ve, vn ) m/s east and north, `into` of that into it: met at less
	// than SLIDE_STOP° it turns along it and slides on, a little slower, in sparks; in the air it's
	// turned along it and drops. True if it slid; false (more square on, on the ground) to stop
	// against it as crash: 'stop' does.
	slide( ve, vn, wall, into ) {

		const speed = Math.hypot( ve, vn );
		const angle = Math.asin( MathUtils.clamp( into / speed, 0, 1 ) );
		const inAir = !! this.air && ! this.air.flight;
		if ( angle > SLIDE_STOP * MathUtils.DEG2RAD && ! inAir && ! this.flying ) return false;
		const te = ve + wall.east * into;
		const tn = vn + wall.north * into;
		const along = Math.hypot( te, tn );
		if ( this.drifting ) this.endDrift( false );
		const keep = along > 0 ? Math.max( 0, along - SLIDE_LOSS * into ) / along : 0;
		// Turned to follow the wall, so it carries on beside it rather than grinding into it.
		if ( ! inAir && along > 0.1 ) this.heading += Math.sign( vn * te - ve * tn ) * angle * MathUtils.RAD2DEG;
		this.setVelocity( te * keep + wall.east * Math.min( into, 2 ) * 0.1, tn * keep + wall.north * Math.min( into, 2 ) * 0.1 );
		const contact = this.contact( wall );
		this.scraping = 0.15;
		this.scrapeAt.at.copy( contact.point );
		this.scrapeAt.normal.set( - wall.east, 0, wall.north );
		this.scrapeAt.speed = along;
		if ( this.motion ) this.shake = Math.max( this.shake, ( 0.02 + 0.003 * into ) * this.handling.shake );
		return true;

	}

	// On a far world's loose ground (drive-surface.js), hit something at ( ve, vn ) m/s east and north,
	// `into` of that into it: a nudge stops against it as anywhere, so pressing on never jitters;
	// harder, it skates back off it along the ground (as bounce's knock, but not thrown up, and
	// travelling the way it was knocked, not the way it points) and spins, by how hard and how far
	// off its middle it was hit. A hit of BOUNCE_SCORE m/s or more scores a wall bounce, as one in the
	// air does.
	spinOut( ve, vn, wall, into ) {

		if ( into < BUMP_MIN ) {

			this.speed = 0;
			this.course = this.heading;
			return;

		}

		if ( this.drifting ) this.endDrift( false );
		const te = ve + wall.east * into;
		const tn = vn + wall.north * into;
		let be = te * TANGENT_KEEP + wall.east * into * RESTITUTION;
		let bn = tn * TANGENT_KEEP + wall.north * into * RESTITUTION;
		const across = Math.hypot( be, bn );
		if ( across > BOUNCE_MAX ) {

			be *= BOUNCE_MAX / across;
			bn *= BOUNCE_MAX / across;

		}

		// How far off its middle, across its nose, it was hit (−1 its left, 1 its right: its right is
		// the scene's ( −cos, 0, −sin ) of its heading, east being −x).
		const contact = this.contact( wall );
		const rad = this.heading * Math.PI / 180;
		const offCentre = MathUtils.clamp( ( - contact.lever.x * Math.cos( rad ) - contact.lever.z * Math.sin( rad ) ) / this.half.x, - 1, 1 );
		this.spin = MathUtils.clamp( this.spin + spinFromHit( into, offCentre ), - HIT_SPIN.most, HIT_SPIN.most );
		this.impact( into, contact.point, wall );
		// A wall bounce scored, but not again within SPIN_PAY s: no farming points off a boulder.
		if ( into >= BOUNCE_SCORE && ! ( this.clock - ( this.spinPaid ?? - Infinity ) < SPIN_PAY ) ) {

			this.spinPaid = this.clock;
			this.payTricks( [ { name: 'Wall bounce', points: POINTS.bounce } ] );

		}

		// No boost out of it (a trick's would drive it back into what it hit).
		this.boost = null;
		// Knocked back off it, still facing it (as bounce's knock), so it backs away as it spins rather
		// than its grip swinging the way it travels round to its nose and back into it.
		this.speed = be * Math.sin( rad ) + bn * Math.cos( rad );
		this.course = this.heading;

	}

	// --- stunts (crash: 'launch') ---

	// Hit a wall at ( ve, vn ) m/s east and north, `into` of that into it: a glancing blow scrapes
	// along it, a nudge stops against it, and anything harder bounces off it and, from the ground,
	// throws the vehicle into the air, spinning. Flying, it bounces off and flies on.
	bounce( ve, vn, wall, into ) {

		const angle = Math.asin( MathUtils.clamp( into / Math.hypot( ve, vn ), 0, 1 ) );
		const te = ve + wall.east * into;
		const tn = vn + wall.north * into;
		const along = Math.hypot( te, tn );
		const inAir = !! this.air && ! this.air.flight;
		// Turned toward the wall's line, by more the more glancing the blow (all but square on).
		const turn = Math.sign( vn * te - ve * tn ) * angle * Math.cos( angle ) ** 2 * MathUtils.RAD2DEG;
		const contact = this.contact( wall );
		if ( this.drifting ) this.endDrift( false );

		if ( angle < SCRAPE_ANGLE * MathUtils.DEG2RAD ) {

			// Scraping along: a little slower, nudged off it so it doesn't grind, and in sparks.
			const keep = along > 0 ? Math.max( 0, along - SCRAPE_LOSS * into ) / along : 0;
			if ( ! inAir && along > 0.1 ) this.heading += turn;
			this.setVelocity( te * keep + wall.east * into * 0.1, tn * keep + wall.north * into * 0.1 );
			this.scraping = 0.15;
			this.scrapeAt.at.copy( contact.point );
			this.scrapeAt.normal.set( - wall.east, 0, wall.north );
			// How fast it grinds along it, for its sparks (drive-fx.js), and a rumble in the view.
			this.scrapeAt.speed = along;
			if ( this.motion ) this.shake = Math.max( this.shake, ( 0.02 + 0.002 * along ) * this.handling.shake );
			return;

		}

		this.boost = null;
		if ( into < BUMP_MIN ) {

			// Only a nudge: it stops against it as with crash: 'stop', so pressing on never jitters.
			// In the air it drops off it.
			if ( inAir ) this.setVelocity( te * TANGENT_KEEP + wall.east * into * 0.3, tn * TANGENT_KEEP + wall.north * into * 0.3 );
			else {

				this.speed = 0;
				this.course = this.heading;

			}

			return;

		}

		let be = te * TANGENT_KEEP + wall.east * into * RESTITUTION;
		let bn = tn * TANGENT_KEEP + wall.north * into * RESTITUTION;
		const across = Math.hypot( be, bn );
		if ( across > BOUNCE_MAX ) {

			be *= BOUNCE_MAX / across;
			bn *= BOUNCE_MAX / across;

		}

		this.impact( into, contact.point, wall );
		if ( this.flying ) {

			if ( along > 0.1 ) this.heading += turn;
			this.setVelocity( be, bn );
			return;

		}

		if ( ! inAir && into < LAUNCH_MIN ) {

			// A knock: back off it along the ground, still facing it (so it reverses away from it,
			// rather than a drift's slide turning it back into the wall).
			const rad = this.heading * Math.PI / 180;
			this.speed = be * Math.sin( rad ) + bn * Math.cos( rad );
			this.course = this.heading;
			return;

		}

		// The first hit since it left the ground throws it up as from the ground: on Google's mesh it
		// has often just come off a kerb or a bump when it meets a wall, and a building at 100 km/h
		// only added 0.5 m. Hits after that in the same jump add less, so it can't climb a wall in
		// bounces. Never faster up than LAUNCH.max: climbing a steep lump into a wall, it would have
		// kept the lump's 24 m/s.
		const first = ! inAir || ! this.air.wall;
		if ( ! inAir ) this.enterAir();
		const { air } = this;
		if ( into >= BOUNCE_SCORE ) air.hits ++;
		air.wall = { east: wall.east, north: wall.north, until: this.clock + WALL_GUARD };
		const { launch } = this.handling;
		const hop = Math.min( LAUNCH.max, LAUNCH.base + LAUNCH.gain * into ) * launch * this.leap;
		this.vy = first ? Math.max( Math.min( this.vy, LAUNCH.max * launch * this.leap ), hop ) : this.vy + hop * 0.3;
		this.setVelocity( be, bn );
		this.kick( contact, wall, into, first ? 1 : 0.5 );

	}

	// Travel at ( ve, vn ) m/s east and north: in the air (not flying) any way at all, and on the
	// ground with kart handling any way a drift allows (a scrape stays within that); otherwise along
	// the way it points, losing what's sideways.
	setVelocity( ve, vn ) {

		if ( this.air && ! this.air.flight || this.drift && ! this.flying ) {

			this.speed = Math.hypot( ve, vn );
			if ( this.speed > 1e-6 ) this.course = Math.atan2( ve, vn ) * MathUtils.RAD2DEG;

		} else {

			const rad = this.heading * Math.PI / 180;
			this.speed = ve * Math.sin( rad ) + vn * Math.cos( rad );
			this.course = this.heading;

		}

	}

	// Where its box meets a wall facing ( wall.east, wall.north ): the corner, edge or (square on)
	// face middle farthest toward it, as a point in the scene, and as `lever`, from the box's middle.
	contact( wall ) {

		const q = this.attitude( _attitude );
		const toward = _n.set( wall.east, 0, - wall.north );
		const lever = new Vector3();
		for ( const [ axis, half ] of [ [ _x.set( 1, 0, 0 ), this.half.x ], [ _y.set( 0, 1, 0 ), this.half.y ], [ _z.set( 0, 0, 1 ), this.half.z ] ] ) {

			axis.applyQuaternion( q );
			lever.addScaledVector( axis, half * MathUtils.clamp( axis.dot( toward ) / 0.15, - 1, 1 ) );

		}

		return { lever, point: this.middle( new Vector3() ).add( lever ) };

	}

	// Set it spinning from a hit at `contact` on a wall facing ( wall.east, wall.north ), `into` m/s
	// into it, `share` as hard as from the ground: about the upright by the push at that corner, as a
	// box its size would (less: see YAW_KICK), nose up off a hit on its nose (over backwards, as the
	// launch throws it up), and over sideways off one on its side.
	kick( contact, wall, into, share ) {

		const { q, spin } = this.air;
		const normal = _n.set( - wall.east, 0, wall.north );
		const { lever } = contact;
		const length = this.half.z * 2;
		const width = this.half.x * 2;
		const { kick } = this.handling;
		const yaw = YAW_KICK * kick * into * ( 1 + RESTITUTION ) * ( lever.z * normal.x - lever.x * normal.z ) / ( ( length * length + width * width ) / 12 );
		_axis.set( 0, MathUtils.clamp( yaw, - SPIN_MAX, SPIN_MAX ), 0 ).applyQuaternion( _q.copy( q ).invert() );
		spin.addScaledVector( _axis, share );
		const nose = _z.set( 0, 0, 1 ).applyQuaternion( q ).dot( normal );
		const flank = - _x.set( 1, 0, 0 ).applyQuaternion( q ).dot( normal );
		spin.x += MathUtils.clamp( PITCH_KICK * kick * into * nose, - SPIN_MAX, SPIN_MAX ) * share;
		spin.z += MathUtils.clamp( ROLL_KICK * kick * into * flank, - SPIN_MAX, SPIN_MAX ) * share;
		spin.clampScalar( - SPIN_MAX, SPIN_MAX );

	}

	// How a hit looks and feels: the model squashed, sparks and bits flying off where it hit, the
	// camera shaken and kicked (pulled in and dipped, as a blow does), and a word for it, bigger in
	// its own way the harder it was. The hardest (WHAM!) hold their sparks still for a moment (not
	// for a visitor asking for less motion, nor with the camera's effects off): drive-fx.js's time,
	// never the drive's.
	impact( into, point, wall ) {

		const power = MathUtils.clamp( into / 30, 0, 1 );
		this.squashBy( into * SQUASH.hit, 'hit' );
		this.shake = Math.max( this.shake, Math.min( SHAKE_MAX * this.handling.shake, into * SHAKE * this.handling.shake ) );
		// Where it met the wall, for the ring round it and the bits knocked off; the flash from the
		// top of where it hit, so the chase camera sees it over the vehicle.
		_contact.copy( point );
		point.y = Math.max( point.y, this.middle( _c ).y + this.half.y * 0.6 );
		// The ground under where it hit, for the bits and sparks to land on: looked for down from just
		// over where it met the wall, so a hit in the air finds the ground under it, not a roof it left.
		const ground = this.fx ? this.groundAt( this.east, this.north, localToEnu( _contact ).up + 0.3 ) : null;
		this.fx?.burst( point, _n.set( - wall.east, 0, wall.north ), power, _contact, ground );
		const [ [ fov, nod ], [ fovMore, nodMore ] ] = HIT_JOLT;
		this.jolt( fov + fovMore * power, nod + nodMore * power );
		const tier = WORDS.findIndex( ( [ least ] ) => into >= least );
		if ( tier === 0 && this.motion && ! this.effects?.calm ) this.fx?.hitch( HIT_HITCH );
		this.hud.pop?.( WORDS[ tier ][ 1 ], power, WORDS[ tier ][ 2 ] );

	}

	// Off the ground with stunts on (thrown by a hit, off a ramp or a crest, or a hop): free to turn
	// any way about the middle of its box, which carries on from where it was. In the air east,
	// north and y are under that middle. `flight`: taking off with F, where it flies as it does
	// without stunts and a trick turns it only for a moment (see flightSpin).
	enterAir( flight = false ) {

		const q = new Quaternion().setFromEuler( _euler.set( this.pitch, headingToYaw( this.heading ), this.roll, 'YXZ' ) );
		if ( ! flight ) {

			const at = localToEnu( enuToLocal( this.east, this.north, this.y, _c ).add( _a.copy( this.centre ).applyQuaternion( q ) ) );
			this.east = at.east;
			this.north = at.north;
			this.y = at.up - this.centre.y;

		}

		this.air = {
			// How it's turned (flying: by a trick, on top of how it flies), how fast it's spinning about
			// its own axes (rad/s) and how far it has turned about each since it left the ground.
			// `steered`: which axes a key turned it about (see turn).
			q: flight ? new Quaternion() : q, spin: new Vector3(), turned: new Vector3(), steered: { x: false, y: false, z: false },
			since: this.clock, time: 0, hits: 0, flight, flew: flight, wipeout: false, righting: null, wall: null, pending: '',
		};
		this.grounded = false;

	}

	// A key that counts in the air: held, and pressed since a moment before it left the ground.
	airKey( code ) {

		return this.keys.has( code ) && ( this.pressedAt.get( code ) ?? - Infinity ) >= this.air.since - KEY_GRACE;

	}

	// What the keys ask of it in the air, each -1 to 1 about its own axes: yaw (+ to the left), pitch
	// (+ nose up) and roll (+ over to the left). Flying, A/D and W/S fly it unless Space is held, and
	// it doesn't spin: turning round in the air is flying, not a trick.
	airInput() {

		const key = code => this.airKey( code );
		const lr = ( key( 'KeyD' ) || key( 'ArrowRight' ) ? 1 : 0 ) - ( key( 'KeyA' ) || key( 'ArrowLeft' ) ? 1 : 0 );
		const fb = ( key( 'KeyW' ) || key( 'ArrowUp' ) ? 1 : 0 ) - ( key( 'KeyS' ) || key( 'ArrowDown' ) ? 1 : 0 );
		const qe = ( key( 'KeyE' ) ? 1 : 0 ) - ( key( 'KeyQ' ) ? 1 : 0 );
		const space = key( 'Space' );
		const roll = - ( qe || ( space ? lr : 0 ) );
		if ( this.flying ) return { yaw: 0, pitch: space ? - fb : 0, roll };
		return { yaw: space ? 0 : - lr, pitch: - fb, roll };

	}

	// Spin `air.q` for dt at `air.spin`, which heads for what the keys ask (`input`) or slows: by
	// `damp` (1/s), or quickly (AIR_STOP) about an axis a key was turning it about, and count the
	// turn in `air.turned`, which the tricks are read from.
	turn( dt, input, damp ) {

		const { q, spin, turned, steered } = this.air;
		for ( const [ axis, name ] of [ [ 'x', 'pitch' ], [ 'y', 'yaw' ], [ 'z', 'roll' ] ] ) {

			const want = input?.[ name ] ?? 0;
			if ( want ) {

				spin[ axis ] += MathUtils.clamp( want * AIR_RATE[ name ] * this.trickRate - spin[ axis ], - AIR_ACCEL * dt, AIR_ACCEL * dt );
				steered[ axis ] = true;

			} else {

				spin[ axis ] *= Math.exp( - ( steered[ axis ] ? Math.max( damp, AIR_STOP ) : damp ) * dt );
				if ( Math.abs( spin[ axis ] ) < 0.2 ) steered[ axis ] = false;

			}

		}

		const angle = spin.length() * dt;
		if ( angle > 1e-9 ) q.multiply( _q.setFromAxisAngle( _axis.copy( spin ).normalize(), angle ) ).normalize();
		turned.addScaledVector( spin, dt );

	}

	// In the air, not flying: spinning as it was set off and as the keys turn it (none in a wipeout).
	// Left alone and not far from upright, it steadies and eases toward the way it's flying, as a
	// plain jump does. Its heading is the way its nose points.
	airSpin( dt ) {

		const { air } = this;
		if ( air.righting ) return;
		// Under the parachute it hangs: no more tricks, and it swings back upright to land.
		const hanging = !! this.chute?.open;
		const input = air.wipeout || hanging ? null : this.airInput();
		this.turn( dt, input, hanging ? AIR_STOP : AIR_DAMP );
		const { q, spin } = air;
		if ( hanging ) {

			_euler.setFromQuaternion( q, 'YXZ' );
			q.slerp( _q.setFromEuler( _euler.set( 0, _euler.y, 0, 'YXZ' ) ), 1 - Math.exp( - PARACHUTE.right * dt ) );

		}
		const idle = input && ! input.yaw && ! input.pitch && ! input.roll;
		if ( idle && air.time > 0.15 && this.tilt( q ) < ASSIST_TILT ) {

			// Coming down, it steadies for the landing.
			if ( this.vy < 0 ) {

				const steady = Math.exp( - STEADY * dt );
				spin.x *= steady;
				spin.z *= steady;

			}

			_euler.setFromQuaternion( q, 'YXZ' );
			const along = this.speed * Math.cos( ( this.course - yawToHeading( _euler.y ) ) * MathUtils.DEG2RAD );
			const pitch = MathUtils.clamp( Math.atan2( this.vy, Math.abs( along ) + 3 ), - 0.5, 0.5 ) * ( along < 0 ? - 1 : 1 );
			q.slerp( _q.setFromEuler( _euler.set( pitch, _euler.y, 0, 'YXZ' ) ), 1 - Math.exp( - ASSIST * dt ) );

		}

		_euler.setFromQuaternion( q, 'YXZ' );
		this.heading = yawToHeading( _euler.y );
		this.showPending();
		if ( ! this.hinted && air.time > 0.5 && ! air.wipeout ) {

			this.hinted = true;
			this.hud.flash( AIR_HINT );

		}

	}

	// A plane's trick (plane.js's trick: `input` from its own keys), on top of how it flies, as
	// flightSpin turns one: turned at the car's rates, and with no roll or loop asked for, righted at
	// FLIGHT_RIGHTING times `righting`.
	planeSpin( dt, input, righting = 1 ) {

		this.turn( dt, input, FLIGHT_DAMP );
		if ( ! input.pitch && ! input.roll ) this.air.q.slerp( LEVEL, 1 - Math.exp( - FLIGHT_RIGHTING * righting * dt ) );

	}

	// How fast (rad/s) a plane's loop turns its nose at most: the car's flip rate, slower for a big
	// vehicle (trickRate). A loop's size is its speed over this (plane.js).
	get loopRate() {

		return AIR_RATE.pitch * this.trickRate;

	}

	// Tricks while flying: Space with W/S flips and Q/E (or Space with A/D) rolls; let go and it
	// rights itself.
	flightSpin( dt ) {

		const input = this.airInput();
		this.turn( dt, input, FLIGHT_DAMP );
		if ( ! input.pitch && ! input.roll ) this.air.q.slerp( LEVEL, 1 - Math.exp( - FLIGHT_RIGHTING * dt ) );
		this.showPending();

	}

	// Up and down in the air, not flying: gravity, the underside of a bridge or a roof overhead, and
	// coming down, on its wheels, in a wipeout, or rolling back onto them after one.
	airStep( dt ) {

		const { air } = this;
		air.time += dt;
		this.airTime += dt;
		const middle = this.y + this.centre.y;
		// The ground under its middle, looked for from just over it (before it moves, so it can't
		// drop through a roof), never a bridge or a roof overhead. Over it by as much again as a
		// steep slope (56°) climbs in this frame's travel: flying into a hill, its middle had already
		// gone under the hillside by the time it looked, the ray found nothing (the map's ground is a
		// skin, seen only from above) and it fell through the world. Should it still find nothing,
		// it looks again from over the top of its box, for a hillside it has gone into.
		const climb = Math.abs( this.speed ) * dt * Math.max( 1.5, this.steepClimb );
		let ground = this.groundAt( this.east, this.north, middle + 0.3 + climb );
		if ( ground === null ) ground = this.groundAt( this.east, this.north, middle + this.extent( UP, air.q ) + 1 + climb );
		// And should it still find nothing, it's under the ground's skin (a hill steeper than it looked
		// for, met in one step: on Phobos it fell through the world for half a minute): looked for from
		// well over it (SKIN_LOOK), as on the ground, and put on top of what's found there.
		if ( ground === null ) {

			const over = this.groundAt( this.east, this.north, middle + SKIN_LOOK );
			if ( over !== null && over > middle - this.extent( UP, air.q ) ) ground = over;

		}
		// In a wipeout, sliding along on its roof or side close over the ground: dust and sparks off it.
		if ( air.wipeout && this.fx && ground !== null && Math.abs( this.speed ) > 2 && middle - this.extent( UP, air.q ) - ground < 0.4 ) this.fx.wipe( enuToLocal( this.east, this.north, ground, _c ) );
		if ( air.righting ) {

			this.rightStep( dt, ground );
			return;

		}

		this.fallStep( dt, ground === null ? Infinity : middle - ground );
		const reach = this.extent( UP, air.q );
		if ( this.vy > 0 ) {

			enuToLocal( this.east, this.north, middle, _origin );
			if ( this.cast( _origin, UP, reach + this.vy * dt + 0.05 ) ) this.vy *= - 0.3;

		}

		this.y += this.vy * dt;
		if ( ground === null ) {

			// Off the edge of the world: put it back where it last stood.
			if ( this.y < this.lastSafe.y - this.fallReset ) {

				Object.assign( this, this.lastSafe, { speed: 0, vy: 0, pitch: 0, roll: 0, grounded: true, airTime: 0 } );
				this.air = null;
				this.hud.setPending?.( null );

			}

			return;

		}

		// Down only coming down: thrown up off something low, the top of that thing can be under its
		// middle and over its wheels for a moment, and it isn't landing on it. Unless the ground is
		// over its middle: a hill rising faster than it climbs, which it lands on.
		const buried = ground > this.y + this.centre.y;
		if ( ! buried && ( this.vy > 0 || this.y + this.centre.y - reach > ground ) ) return;
		this.y = ground + reach - this.centre.y;
		if ( air.wipeout ) { if ( ! this.tumbleOn( ground ) ) this.startRighting(); }
		else if ( this.tilt( air.q ) <= this.handling.landTilt ) this.touchDown( ground );
		else this.wipeOut( ground );

	}

	// Down on its wheels: it goes the way it points, losing what was sideways, bounces on its
	// suspension, settles onto the ground's tilt (see update) and banks its tricks.
	touchDown( ground ) {

		const { air } = this;
		const { q } = air;
		const at = localToEnu( this.middle( _b ).sub( _a.copy( this.centre ).applyQuaternion( q ) ) );
		_euler.setFromQuaternion( q, 'YXZ' );
		this.east = at.east;
		this.north = at.north;
		this.y = ground;
		this.heading = yawToHeading( _euler.y );
		this.pitch = _euler.x;
		this.roll = _euler.z;
		// Its speed along the slope it lands on: coming down onto a downhill run it carries the fall
		// on as speed, as a skier does; onto an uphill one it loses some. (On the ground `speed` is
		// across the ground, climbing at speed × slope, so it's the velocity's share along the slope,
		// measured across the ground. Still rising, it never gains from that: that's the jump's own
		// push, not a fall.) Only the speed into the slope is the landing's thump.
		const slope = this.slopeAlong( this.course );
		const across = ( this.speed + this.vy * slope ) / ( 1 + slope * slope );
		const impact = Math.min( 0, ( this.vy - this.speed * slope ) / Math.sqrt( 1 + slope * slope ) );
		// (And never past what the booster reaches, the fastest anything goes: challenge-rules.js's
		// FASTEST.)
		const most = Math.max( Math.abs( this.speed ), this.spec.topSpeed / KMH * BOOST_SPEED );
		this.speed = this.vy >= 0 && Math.abs( across ) > Math.abs( this.speed ) ? this.speed : MathUtils.clamp( across, - most, most );
		// Down at an angle to the way it was going: it loses what was sideways, unless Space (drift) is
		// held, when it powerslides on, sideways, into a drift (see POWERSLIDE).
		const slip = ( ( this.heading - this.course ) % 360 + 540 ) % 360 - 180;
		const powerslide = this.drift && this.keys.has( 'Space' ) && Math.abs( slip ) >= POWERSLIDE.min && Math.abs( slip ) <= POWERSLIDE.max && this.speed > DRIFT_MIN;
		if ( powerslide ) {

			this.speed *= POWERSLIDE.keep;
			this.startDrift( this.steerInput() || Math.sign( slip ) );
			this.hud.flash( 'Powerslide!' );

		} else {

			this.speed *= Math.cos( slip * MathUtils.DEG2RAD );
			this.course = this.heading;

		}

		if ( impact < - 12 * this.leap ) this.speed *= 0.8;
		this.squashBy( - impact * SQUASH.land, 'land' );
		// Dust thrown up as it comes down, and coming down hard, a nod of the view (by the speed into
		// the slope it lands on).
		if ( impact < - LAND_HARD ) {

			const power = MathUtils.clamp( - impact / 15, 0, 1 );
			this.fx?.dust( enuToLocal( this.east, this.north, ground, _c ), power, this.width );
			this.jolt( 0, LAND_NOD * power );

		} else if ( impact < - LAND_SOFT && this.fx ) {

			// A puff off each rear tyre: back from its middle to its rear axle.
			const rad = this.heading * Math.PI / 180;
			const rear = _n.set( Math.sin( rad ), 0, - Math.cos( rad ) ).multiplyScalar( this.half.z * 0.7 );
			this.fx.dust( enuToLocal( this.east, this.north, ground, _c ), 0.15, this.width, true, rear );

		}
		if ( ! air.flew ) this.bestAir = Math.max( this.bestAir, air.time );
		const tricks = this.tricksOf( air );
		const fall = - impact;
		this.vy = 0;
		this.airTime = 0;
		this.grounded = true;
		this.air = null;
		this.landedAt = this.clock;
		this.hud.setPending?.( null );
		this.payTricks( tricks );
		// Soft suspension bounces it back up off a hard landing: a little hop, not a jump of its own
		// (as a drift's hop isn't), so it lands again without tricks or a wipeout.
		const { rebound } = this.handling;
		if ( rebound > 0 && fall > 5 * this.leap ) {

			this.vy = Math.min( fall * rebound, 4 * this.leap );
			this.grounded = false;
			this.driftHop = true;

		}

	}

	// Down on its roof or side: a wipeout. It tumbles for a moment, losing the tricks it was doing and
	// the combo, then rolls back onto its wheels (see startRighting).
	wipeOut( ground ) {

		const { air } = this;
		const lost = this.tricksOf( air );
		const hard = Math.max( 0, - this.vy );
		air.wipeout = true;
		this.showChute( false );
		this.y = Math.max( this.y, ground + this.extent( UP, air.q ) - this.centre.y );
		if ( ! air.flew ) this.bestAir = Math.max( this.bestAir, air.time );
		this.vy = MathUtils.clamp( hard * 0.3, WIPE_HOP * 0.6 * this.leap, WIPE_HOP * this.leap );
		this.speed *= WIPE_KEEP;
		air.spin.multiplyScalar( 0.5 );
		this.squashBy( Math.max( 2, hard * SQUASH.land ), 'land' );
		this.shake = Math.max( this.shake, Math.min( SHAKE_MAX * this.handling.shake, hard * SHAKE * this.handling.shake ) );
		const power = MathUtils.clamp( hard / 15, 0.3, 1 );
		const fast = Math.abs( this.speed ) / WIPE_KEEP;
		if ( this.tumbles && fast + hard > TUMBLE.least ) {

			this.speed *= TUMBLE.keep / WIPE_KEEP;
			this.vy = MathUtils.clamp( hard * TUMBLE.lift, ...TUMBLE.hop ) * this.leap;
			air.tumble = { left: Math.min( TUMBLE.most, Math.round( ( fast + hard * 0.5 ) / TUMBLE.each ) ), heading: this.course + ( this.speed < 0 ? 180 : 0 ) };
			this.rollAlong();

		}

		this.onWipeout?.( power, ground );
		// Slammed down on the ground: dust and sparks skidding off the way it slides.
		const rad = this.course * Math.PI / 180;
		const slide = _n.set( - Math.sin( rad ), 0, Math.cos( rad ) ).multiplyScalar( Math.sign( this.speed ) || 1 );
		this.fx?.slam( enuToLocal( this.east, this.north, ground, _c ), power, this.width, slide );
		this.hud.pop?.( 'WIPEOUT!', power, 'wipeout' );
		if ( lost.length || this.mult > 1 ) this.hud.tricks?.( { lines: lost.map( trick => trick.name ), mult: this.mult, lost: true } );
		this.mult = 1;
		this.lastTrick = - Infinity;
		this.showScore();
		this.hud.setPending?.( null );

	}

	// Sent rolling (City Drive: blown up, or knocked out of the sky), from the ground or the air, going
	// up at `vy` m/s: a wipeout from the start, so nothing it does on the way pays, and its keys are
	// off till it's back on its wheels.
	sendTumbling( { vy, bounces = 2, spin = null } ) {

		if ( this.drifting ) this.endDrift( false );
		this.boost = null;
		const { heading } = this;
		if ( ! this.air || this.air.flight ) this.enterAir();
		const { air } = this;
		air.wipeout = true;
		air.righting = null;
		air.tumble = { left: bounces, heading };
		this.vy = vy;
		if ( spin ) air.spin.copy( spin );
		else this.rollAlong();
		this.hud.setPending?.( null );

	}

	// Turning the way a thing rolling along the ground does, whichever way up it is, a little unevenly.
	rollAlong() {

		const { q, spin } = this.air, rad = this.course * Math.PI / 180, way = Math.sign( this.speed ) || 1;
		const rate = MathUtils.clamp( Math.abs( this.speed ) / this.half.y * 0.45, 2.5, TUMBLE.spin ) * this.trickRate;
		// (Up, across the way it's going: ( −sin, 0, cos ) in the scene.)
		_axis.set( Math.cos( rad ) * way, ( Math.random() - 0.5 ) * 0.5, Math.sin( rad ) * way ).multiplyScalar( rate ).applyQuaternion( _q.copy( q ).invert() );
		spin.lerp( _axis, 0.75 );

	}

	// Down on the ground in a tumble: up again and over, if it's still going. False if that's it.
	tumbleOn( ground ) {

		const { tumble } = this.air, hard = Math.max( 0, - this.vy ), fast = Math.abs( this.speed );
		if ( ! tumble || tumble.left <= 0 || fast < 3 && hard < 6 ) return false;
		tumble.left --;
		this.vy = MathUtils.clamp( hard * TUMBLE.lift, ...TUMBLE.hop ) * this.leap;
		this.speed *= TUMBLE.bounce;
		this.rollAlong();
		const power = MathUtils.clamp( ( hard + fast * 0.3 ) / 18, 0.2, 1 ), rad = this.course * Math.PI / 180;
		this.squashBy( Math.max( 2, hard * SQUASH.land ), 'land' );
		this.shake = Math.max( this.shake, Math.min( SHAKE_MAX, hard * SHAKE ) * this.handling.shake );
		this.fx?.slam( enuToLocal( this.east, this.north, ground, _c ), power, this.width, _n.set( - Math.sin( rad ), 0, Math.cos( rad ) ).multiplyScalar( Math.sign( this.speed ) || 1 ) );
		this.onTumble?.( power, ground );
		return true;

	}

	// After a wipeout's tumble: back onto its wheels where it lies, facing the way its nose points
	// across the ground (nose up or down, the way it would face once tipped back).
	startRighting() {

		const { air } = this;
		const nose = _z.set( 0, 0, - 1 ).applyQuaternion( air.q );
		const facing = Math.hypot( nose.x, nose.z ) > 0.3 ? nose : _y.set( 0, 1, 0 ).applyQuaternion( air.q ).multiplyScalar( nose.y < 0 ? 1 : - 1 );
		// (Rolled over and over, it's the way it was going before: nobody could follow which way that left it.)
		const heading = ( ( air.tumble?.heading ?? Math.atan2( - facing.x, facing.z ) * MathUtils.RAD2DEG ) + 720 ) % 360;
		air.righting = { from: air.q.clone(), to: new Quaternion().setFromEuler( _euler.set( 0, headingToYaw( heading ), 0, 'YXZ' ) ), t: 0, heading };
		air.spin.set( 0, 0, 0 );
		this.vy = 0;

	}

	// Rolling back onto its wheels, as high as its box needs as it turns, with a little lift.
	rightStep( dt, ground ) {

		const { air } = this;
		const righting = air.righting;
		righting.t = Math.min( 1, righting.t + dt / RIGHT_TIME );
		const t = righting.t;
		air.q.slerpQuaternions( righting.from, righting.to, t * t * ( 3 - 2 * t ) );
		this.speed *= Math.exp( - 4 * dt );
		if ( ground !== null ) this.y = ground + this.extent( UP, air.q ) - this.centre.y + Math.sin( Math.PI * t ) * 0.15 * this.half.y;
		if ( t < 1 ) return;
		const at = localToEnu( this.middle( _b ).sub( _a.copy( this.centre ).applyQuaternion( air.q ) ) );
		this.east = at.east;
		this.north = at.north;
		this.y = ground ?? at.up;
		this.heading = righting.heading;
		this.pitch = 0;
		this.roll = 0;
		this.speed *= Math.cos( ( this.course - this.heading ) * MathUtils.DEG2RAD );
		this.course = this.heading;
		this.vy = 0;
		this.airTime = 0;
		this.grounded = true;
		// (Off a tumble it drops back onto its springs, and rocks on them.)
		if ( this.air.tumble && this.body ) this.body.roll.speed += ( Math.random() < 0.5 ? - 1 : 1 ) * 1.5;
		this.air = null;
		this.landedAt = this.clock;
		this.squashBy( 1.2, 'land' );
		// Back on its wheels: a puff of dust round them.
		this.fx?.settle( enuToLocal( this.east, this.north, this.y, _c ), this.width );

	}

	// In the air, a corner turning toward the wall it bounced off could swing into it: for a moment
	// after (WALL_GUARD), keep the box clear of that wall.
	keepClear() {

		const { wall, q } = this.air;
		if ( ! wall || this.clock > wall.until ) return;
		const toward = _n.set( wall.east, 0, - wall.north );
		const reach = this.extent( toward, q );
		const middle = this.y + this.centre.y;
		let push = 0;
		for ( const up of [ middle, Math.max( this.y + this.bumpers[ 0 ], middle - this.extent( UP, q ) * 0.6 ) ] ) {

			enuToLocal( this.east, this.north, up, _origin );
			const hit = this.cast( _origin, toward, reach + 0.3 );
			if ( ! hit?.face ) continue;
			if ( ! this.isWall( hit ) ) continue;
			push = Math.max( push, reach + 0.02 - hit.distance );

		}

		if ( push <= 0 ) return;
		this.east += wall.east * push;
		this.north += wall.north * push;
		// And nothing left of its speed into the wall.
		const rad = this.course * Math.PI / 180;
		const ve = Math.sin( rad ) * this.speed;
		const vn = Math.cos( rad ) * this.speed;
		const into = - ( ve * wall.east + vn * wall.north );
		if ( into > 0 ) this.setVelocity( ve + wall.east * into, vn + wall.north * into );

	}

	// The tricks in a jump so far: [ { name, points, pending } ], `pending` being how it reads while
	// still in the air.
	tricksOf( air ) {

		const { turned } = air;
		const degrees = angle => Math.abs( angle ) * MathUtils.RAD2DEG;
		const tricks = [];
		// Turns are worth less in low gravity, by as much as the jumps there last longer (leap): there's
		// that much more time in each for turning. Not flying, which lasts as long anywhere. (To the
		// nearest 10, as every score is.)
		const share = air.flew ? 1 : this.leap;
		const turn = points => Math.max( 10, Math.round( points * share / 10 ) * 10 );
		const halves = Math.floor( ( degrees( turned.y ) + SPIN_TOL ) / 180 );
		if ( halves > 0 ) tricks.push( { name: `${ halves * 180 } Spin!`, points: turn( POINTS.spin * halves ) } );
		const flips = Math.floor( ( degrees( turned.x ) + FLIP_TOL ) / 360 );
		const flip = turned.x > 0 ? 'Backflip' : 'Frontflip';
		if ( flips > 0 ) tricks.push( { name: flips > 1 ? `${ flip } ×${ flips }` : `${ flip }!`, points: turn( POINTS.flip * flips ) } );
		const rolls = Math.floor( ( degrees( turned.z ) + FLIP_TOL ) / 360 );
		if ( rolls > 0 ) tricks.push( { name: rolls > 1 ? `Barrel roll ×${ rolls }` : 'Barrel roll!', points: turn( POINTS.roll * rolls ) } );
		if ( air.hits > 0 && ! air.flew ) tricks.push( { name: air.hits > 1 ? `Wall bounce ×${ air.hits }` : 'Wall bounce', points: POINTS.bounce * air.hits } );
		// In low gravity it's counted as the time the same jump would have taken on the Earth (see
		// leap), so the Moon's long, slow jumps don't score more than the Earth's.
		const earthAir = air.time * this.leap - ( air.hop ?? 0 );
		if ( earthAir >= BIG_AIR && ! air.flew ) tricks.push( { name: `Big air ${ air.time.toFixed( 1 ) } s`, points: Math.round( earthAir * POINTS.air ), pending: 'Big air' } );
		return tricks;

	}

	// What it's done in the air so far, for the HUD, when that changes.
	showPending() {

		const lines = this.tricksOf( this.air ).map( trick => trick.pending ?? trick.name );
		const text = lines.join( '\n' );
		if ( text === this.air.pending ) return;
		this.air.pending = text;
		this.hud.setPending?.( lines.length ? lines : null );

	}

	// Bank a jump's tricks: their points (more for a combo) times the combo multiplier, which then
	// goes up a step for each; a top-up for the booster and a burst of speed.
	// (`boost` false, for things knocked over rather than tricks landed: no burst of speed out of
	// it, a little in the booster, and one step up the multiplier however many there were.)
	payTricks( tricks, { boost = true } = {} ) {

		if ( tricks.length === 0 ) return;
		const combo = tricks.length > 1;
		// Shown as these points times the multiplier ("+1,310 ×2"), which is what's added: shown
		// already multiplied, "+2,620 ×2" read as if it were still to be doubled.
		const points = Math.round( tricks.reduce( ( sum, trick ) => sum + trick.points, 0 ) * ( combo ? COMBO_BONUS : 1 ) / 10 ) * 10;
		this.hud.tricks?.( { lines: tricks.map( trick => trick.name ), points, mult: this.mult, combo } );
		const gained = points * this.mult;
		this.score += gained;
		if ( gained > ( this.bestJump?.points ?? 0 ) ) this.bestJump = { lines: tricks.map( trick => trick.name ), points: gained };
		this.mult = Math.min( MULT_MAX, this.mult + ( boost ? tricks.length : 1 ) );
		this.lastTrick = this.clock;
		const newBest = this.score > this.best;
		if ( newBest ) {

			this.best = this.score;
			saveBest( this.best );

		}

		this.showScore();
		this.onScore?.( this.runSoFar( newBest ) );
		this.gauge = Math.min( 1, this.gauge + ( boost ? TRICK_GAUGE * tricks.length : TRICK_GAUGE * 0.25 ) );
		// The burst only going forward: landed backwards off a wall, it would drive it straight back
		// into the wall, and round again.
		if ( this.speed <= 1 || ! boost ) return;
		const time = Math.min( TRICK_BOOST.max, TRICK_BOOST.time + TRICK_BOOST.each * tricks.length );
		this.boost = { time, speed: TRICK_BOOST.speed, name: 'Trick boost', left: time };

	}

	showScore() {

		this.hud.setScore?.( { score: this.score, mult: this.mult, best: this.best } );

	}

	// The run so far, for onScore: { score, best, newBest (this score is a new best), tricks (the
	// best jump's, as "Backflip! + 360 Spin!"), runSeconds (driven, pauses left out), airTime (the
	// longest, s) }.
	runSoFar( newBest = false ) {

		return {
			score: this.score,
			best: this.best,
			newBest,
			tricks: this.bestJump?.lines.join( ' + ' ) ?? '',
			runSeconds: Math.max( 1, Math.ceil( this.clock - this.runStart ) ),
			airTime: Math.round( Math.max( this.runAir, this.bestAir ) * 10 ) / 10,
		};

	}

	// How it's turned: in the air its own attitude; on the ground or flying, as it stands, and
	// flying, turned by a trick on top of that.
	attitude( target ) {

		if ( this.air && ! this.air.flight ) return target.copy( this.air.q );
		target.setFromEuler( _euler.set( this.pitch, headingToYaw( this.heading ), this.roll, 'YXZ' ) );
		if ( this.air ) target.multiply( this.air.q );
		return target;

	}

	// The middle of its box, in the scene.
	middle( target ) {

		if ( this.air && ! this.air.flight ) return enuToLocal( this.east, this.north, this.y + this.centre.y, target );
		_q.setFromEuler( _euler.set( this.pitch, headingToYaw( this.heading ), this.roll, 'YXZ' ) );
		return enuToLocal( this.east, this.north, this.y, target ).add( _a.copy( this.centre ).applyQuaternion( _q ) );

	}

	// How far its box reaches from its middle along `dir` (a unit vector in the scene), turned by `q`.
	extent( dir, q ) {

		_x.set( 1, 0, 0 ).applyQuaternion( q );
		_y.set( 0, 1, 0 ).applyQuaternion( q );
		_z.set( 0, 0, 1 ).applyQuaternion( q );
		return this.half.x * Math.abs( _x.dot( dir ) ) + this.half.y * Math.abs( _y.dot( dir ) ) + this.half.z * Math.abs( _z.dot( dir ) );

	}

	// How far (°) `q` has it from upright.
	tilt( q ) {

		return Math.acos( MathUtils.clamp( _y.set( 0, 1, 0 ).applyQuaternion( q ).y, - 1, 1 ) ) * MathUtils.RAD2DEG;

	}

	// The squash: `speed` (1/s) squashing it along its length (`along` 'hit') or top to bottom
	// ('land'), which springs back (see springSquash).
	squashBy( speed, along ) {

		this.squash.speed -= speed * this.handling.squash;
		this.squash.along = along;

	}

	springSquash( dt ) {

		const { squash } = this;
		if ( squash.value === 0 && squash.speed === 0 ) return;
		const most = Math.min( 0.4, SQUASH.max * this.handling.squash );
		// In small steps, so the stiff spring stays steady at a low frame rate.
		for ( let left = dt; left > 1e-6; left -= 1 / 120 ) {

			const step = Math.min( left, 1 / 120 );
			squash.speed -= ( SQUASH.stiffness * squash.value + SQUASH.damping * squash.speed ) * step;
			squash.value = MathUtils.clamp( squash.value + squash.speed * step, - most, most );

		}

		if ( Math.abs( squash.value ) < 1e-3 && Math.abs( squash.speed ) < 0.05 ) squash.value = squash.speed = 0;
		// Squashed one way, it bulges the others.
		const { scale } = this;
		const s = squash.value;
		if ( squash.along === 'land' ) this.entry.pivot.scale.set( scale * ( 1 - s * 0.45 ), scale * ( 1 + s ), scale * ( 1 - s * 0.45 ) );
		else this.entry.pivot.scale.set( scale * ( 1 - s * 0.5 ), scale * ( 1 - s * 0.5 ), scale * ( 1 + s ) );

	}

	// The way the chase camera looks: after the vehicle's heading, eased so that a spin or a bounce
	// doesn't whip it round, and slowly for a moment after landing. In the air it barely turns, and
	// only toward the line it's flying along, either way along it, so flying back off a wall doesn't
	// swing it round.
	turnView( dt ) {

		let target = this.heading;
		let rate = this.clock - this.landedAt < 1 ? 3 : 12;
		if ( this.air && ! this.air.flight ) {

			rate = 0.8;
			target = this.speed > 4 ? this.course : this.view;
			if ( Math.cos( ( target - this.view ) * MathUtils.DEG2RAD ) < 0 ) target += 180;

		}

		else if ( this.feel ) {

			// A little into the turn, to see round the corner, and in a slide partly the way it's really going.
			const { turn, lead, slide } = this.feel.camera;
			const quick = MathUtils.clamp( this.speed / 12, 0, 1 );
			rate = Math.min( rate, turn );
			target = this.heading + this.steer * lead * quick + wrap( this.course - this.heading ) * ( this.speed > 4 ? slide : 0 );

		}

		const turn = ( ( target - this.view ) % 360 + 540 ) % 360 - 180;
		this.view += MathUtils.clamp( turn * ( this.feel ? ease( rate, dt ) : Math.min( 1, dt * rate ) ), - VIEW_TURN * dt, VIEW_TURN * dt );
		this.shake *= Math.exp( - SHAKE_DECAY * dt );

	}

	placeCamera( dt ) {

		// With stunts on, the way it looks is eased round after the vehicle (see turnView); and
		// turned further by a free look (lookBy), round it for the chase camera, as a turn of the head
		// from the seat or the bonnet (`ahead` the vehicle's own way, `forward` the way it looks).
		this.easeLook( dt );
		// (With `feel`, X held on the ground looks straight back.)
		const behind = this.feel && this.keys.has( 'KeyX' ) && ! this.aircraft?.on && ! this.air;
		if ( behind !== !! this.lookingBack ) {

			this.lookingBack = behind;
			this.cameraCut = true;

		}

		const look = behind ? { yaw: 180, pitch: 0 } : this.look;
		const base = enuToLocal( this.east, this.north, this.y, _origin );
		// The ball cam: from behind the vehicle, looking past it at what it's keeping in view.
		const focus = this.cameraMode === 'chase' && this.focusOn && ! this.aircraft?.on ? this.focus?.() ?? null : null;
		const way = focus ? this.turnToFocus( dt, base, focus ) : this.launch ? this.view : this.heading;
		if ( ! focus ) this.focusView = null;
		const rad = ( way + look.yaw ) * MathUtils.DEG2RAD;
		const forward = _dir.set( - Math.sin( rad ), 0, Math.cos( rad ) );
		const ahead = _ahead.set( - Math.sin( way * MathUtils.DEG2RAD ), 0, Math.cos( way * MathUtils.DEG2RAD ) );
		const tilt = Math.tan( look.pitch * MathUtils.DEG2RAD );
		const { cab } = this;
		// The height the cameras frame: the vehicle's, or where its box is mostly boom or mast (a
		// crane), its cab's, so they show the carrier and the way ahead rather than the boom.
		const height = cab ? cab.up / 0.8 : this.height;
		const inCab = this.cameraMode === 'hood' && !! cab;
		this.showCab( inCab );
		// Where the chase camera last followed it from (see below); not while it's in another view.
		if ( this.cameraMode !== 'chase' ) this.lastBase = null;
		if ( inCab ) {

			// At the driver's eyes, turned and tilted with the vehicle, looking down the road ahead.
			const { pivot } = this.entry;
			pivot.localToWorld( this.camera.position.copy( this.cabEye ) );
			const turn = look.yaw * MathUtils.DEG2RAD;
			pivot.localToWorld( _look.set( 10 * Math.sin( turn ), - 1.4 + 10 * tilt, - 10 * Math.cos( turn ) ).divideScalar( pivot.scale.x ).add( this.cabEye ) );

		} else if ( this.cameraMode === 'hood' ) {

			_target.copy( base ).addScaledVector( ahead, this.length * 0.15 ).setY( base.y + height * 0.8 );
			this.camera.position.copy( _target );
			this.pullInFront( _eye.copy( base ).setY( base.y + height * 0.8 ), this.camera.position );
			_look.copy( this.camera.position ).addScaledVector( forward, 8 );
			_look.y += height * - 0.2 + 8 * tilt;

		} else {

			// Never inside a building, a container or the vehicle itself: the camera heads for a spot
			// behind and above the vehicle's box (a crane's boom and all), in front of whatever is
			// behind it, and on the way there it keeps out of both. A small vehicle has it nearer.
			// As a plane, further back and up the faster it goes, to see where it's heading.
			// (And a vehicle that asks for a wider view, its entry's `pull`: the Mars colony's truck, to
			// see the base round it.)
			const pull = ( this.aircraft?.on ? 1 + this.aircraft.deploy * ( 0.7 + Math.min( 1.3, Math.abs( this.speed ) / 150 ) ) : 1 ) * ( this.entry?.pull ?? 1 );
			// (Framed as for the vehicle at its model's size: one driven smaller than that, see
			// fit, looks smaller, the camera not coming in after it.)
			const framed = this.length / this.fit;
			const reach = Math.min( 5, 1.5 + framed );
			const lift = Math.min( 2.5, 0.6 + framed * 0.4 ) * this.chaseZoom * this.lens * pull;
			const back = this.rear + ( framed * 0.3 + reach ) * this.chaseZoom * this.lens * pull * ( 1 + this.reversing( dt ) );
			if ( this.feel ) this.floatBase( dt, base );
			const rise = this.feel ? this.viewSlope * this.feel.camera.tilt * Math.cos( look.yaw * MathUtils.DEG2RAD ) : 0;
			// A free look up or down swings it round below or above, as far out (no lower than
			// just off the ground under the vehicle), and looks that much higher or lower past it.
			const swing = - look.pitch * MathUtils.DEG2RAD;
			_target.copy( base ).addScaledVector( forward, - back * Math.cos( swing ) ).setY( Math.max( base.y + 0.4, base.y + height + lift * ( 1 + ( this.backing ?? 0 ) ) + back * ( Math.sin( swing ) - rise ) ) );
			_eye.copy( base ).setY( base.y + height * 0.8 );
			this.clearView( _eye, _target, base, lift );
			// It moves with the vehicle and eases round after it as it turns, so it doesn't fall
			// behind at speed. Thrown into the air with stunts on, it only eases up and down after it,
			// more slowly (AIR_CAMERA, AIR_LAG), so the throw is seen: moved up with it, the camera
			// kept the vehicle still on screen and only the scenery behind it dropped away.
			const thrown = !! this.air && ! this.air.flight;
			if ( this.lastBase ) {

				_a.subVectors( base, this.lastBase );
				if ( thrown ) _a.y = 0;
				this.camera.position.add( _a );

			}

			this.lastBase = ( this.lastBase ?? new Vector3() ).copy( base );
			const was = this.camera.position.y;
			if ( this.cameraCut ) this.camera.position.copy( _target );
			else this.camera.position.lerp( _target, 1 - Math.exp( - dt * 6 ) );
			this.cameraCut = false;
			if ( thrown ) this.camera.position.y = MathUtils.clamp( was + ( _target.y - was ) * ( 1 - Math.exp( - dt * AIR_CAMERA ) ), _target.y - AIR_LAG, _target.y + AIR_LAG );
			this.keepOut( _eye, this.camera.position );
			_look.copy( base ).addScaledVector( forward, 8 ).setY( base.y + height * 0.6 + 8 * rise + ( look.pitch > 0 ? 8 * tilt : 0 ) );
			// The ball cam: most of the way to the ball, so it's in the middle of the view with the
			// vehicle below it (eased in and out as it's turned on and off).
			this.focusMix = MathUtils.lerp( this.focusMix ?? 0, focus ? 1 : 0, 1 - Math.exp( - dt * 5 ) );
			if ( focus ) this.focusAt = ( this.focusAt ?? new Vector3() ).copy( focus );
			if ( this.focusMix > 0.01 && this.focusAt ) {

				// (Never looking up more than FOCUS_UP, nor so far up that the vehicle drops out of the
				// bottom of the view: a ball high overhead is followed up to there.)
				_b.copy( this.focusAt ).lerp( _eye, 0.25 );
				const { position } = this.camera;
				const across = Math.hypot( _b.x - position.x, _b.z - position.z );
				const down = Math.atan2( base.y - position.y, Math.max( 1, Math.hypot( base.x - position.x, base.z - position.z ) ) ) * MathUtils.RAD2DEG;
				const up = Math.min( FOCUS_UP, down + this.camera.fov / 2 - FOCUS_ROOM );
				_b.y = Math.min( _b.y, position.y + Math.max( 1, across ) * Math.tan( up * MathUtils.DEG2RAD ) );
				_look.lerp( _b, this.focusMix );

			}

		}

		// Shaken by a hit: the view, not the camera, so the shake never puts it inside a wall. Jolted
		// (the booster lighting, a mini-turbo, the sonic boom), it nods up for a moment.
		if ( this.motion && this.shake > 0.01 ) {

			_look.x += Math.sin( this.clock * 47 ) * this.shake;
			_look.y += Math.sin( this.clock * 61 + 1 ) * this.shake * 0.7;
			_look.z += Math.sin( this.clock * 53 + 2 ) * this.shake;

		}

		// On the road, a faint buzz through the view that grows with speed (felt, not seen as a shake).
		if ( this.motion && this.grounded && ! this.flying && ! this.air && ! this.aircraft?.on ) {

			const share = Math.min( 1.3, Math.abs( this.speed ) / ( this.spec.topSpeed / KMH ) );
			const buzz = ROAD_BUZZ * share * share;
			if ( buzz > 1e-4 ) _look.y += ( Math.sin( this.clock * 31 ) + 0.6 * Math.sin( this.clock * 19 + 2 ) ) * buzz;

		}

		// Over gravel (`rocky`, 0 to 1: City Drive), the view rattles with it.
		if ( this.motion && this.rocky > 0.01 && this.grounded && ! this.flying && ! this.air ) {

			const r = GRAVEL_SHAKE * this.rocky;
			_look.x += ( Math.sin( this.clock * 37 ) + 0.6 * Math.sin( this.clock * 23 + 1 ) ) * r * 0.5;
			_look.y += ( Math.sin( this.clock * 43 + 2 ) + 0.6 * Math.sin( this.clock * 29 ) ) * r;

		}

		// Rushing along at full boost (`buffet`, 0 to 1, as screen-fx.js sets it), the air buffets the
		// view: slow and slight, never a rattle.
		if ( this.motion && this.buffet > 0.01 ) {

			const b = BUFFET * this.buffet;
			_look.x += ( Math.sin( this.clock * 13.1 ) + 0.5 * Math.sin( this.clock * 29.7 + 1 ) ) * b;
			_look.y += ( Math.sin( this.clock * 11.3 + 2 ) + 0.5 * Math.sin( this.clock * 23.9 ) ) * b * 0.8;

		}

		if ( this.jolts.nod.value ) _look.y += this.jolts.nod.value * height;
		this.camera.lookAt( _look );
		// Keep the walk controller's view direction in step for when we get out.
		this.controls.yaw = headingToYaw( this.heading );
		this.controls.pitch = 0;

	}

	// With `feel`: how far (0 up) the chase view is drawn back for going backwards, eased in and out.
	reversing( dt ) {

		if ( ! this.feel ) return this.backing = 0;
		const wanted = this.speed < - 1 ? this.feel.camera.reverse : 0;
		return this.backing = ( this.backing ?? 0 ) + ( wanted - ( this.backing ?? 0 ) ) * ease( 3, dt );

	}

	// With `feel`: the chase view follows a height of its own (`base`.y), which glides over a kerb or a
	// bump rather than jumping up it, and the slope of the street, looking up the hill or down it. On a
	// steady climb it goes up with the car, no lower. Off the ground, or more than `jump` m out, it
	// follows as it did.
	floatBase( dt, base ) {

		const { height, slope, jump } = this.feel.camera;
		const onWheels = this.grounded && ! this.air && ! this.flying && ! this.aircraft?.on;
		const fresh = ! this.lastBase || this.viewY === undefined;
		this.viewSlope = fresh ? 0 : this.viewSlope + ( ( onWheels ? Math.tan( MathUtils.clamp( this.pitch, - 0.4, 0.4 ) ) : 0 ) - this.viewSlope ) * ease( slope, dt );
		if ( fresh ) this.viewY = base.y;
		else {

			if ( onWheels ) this.viewY += this.speed * this.viewSlope * dt;
			this.viewY += ( base.y - this.viewY ) * ease( onWheels ? height : 14, dt );
			this.viewY = MathUtils.clamp( this.viewY, base.y - jump, base.y + jump );

		}

		base.y = this.viewY;

	}

	// The ball cam's way to look (degrees, as the heading): toward `focus` from `base` along the
	// ground, eased round so it doesn't whip about; straight over the vehicle (within a few metres
	// along the ground), the way it was.
	turnToFocus( dt, base, focus ) {

		const dx = focus.x - base.x;
		const dz = focus.z - base.z;
		const start = this.focusView ?? this.view ?? this.heading;
		if ( Math.hypot( dx, dz ) < 4 ) return ( this.focusView = start );
		const target = Math.atan2( - dx, dz ) * MathUtils.RAD2DEG;
		const turn = ( ( target - start ) % 360 + 540 ) % 360 - 180;
		this.focusView = start + turn * Math.min( 1, dt * 7 );
		return this.focusView;

	}

	// Bring the chase camera's `target` in front of anything solid between it and `eye` (a point
	// in the vehicle), but no nearer than just outside the vehicle's own box. With no room for it
	// behind the vehicle (backed up to a wall), it goes up over the vehicle instead.
	clearView( eye, target, base, lift ) {

		_toCamera.subVectors( target, eye );
		const distance = _toCamera.length();
		_toCamera.divideScalar( distance );
		const out = this.leaveOwnBox( eye, _toCamera, distance );
		const hit = this.cast( eye, _toCamera, Math.max( distance, out ) + CAMERA_CLEARANCE );
		const free = hit ? hit.distance - CAMERA_CLEARANCE : Infinity;
		if ( free >= out + ROOM ) {

			target.copy( eye ).addScaledVector( _toCamera, Math.min( Math.max( distance, out ), free ) );
			return;

		}

		target.copy( base ).setY( base.y + this.height + Math.max( lift, 1.5 ) );
		this.keepOut( eye, target );

	}

	// Keep `point` (the camera) outside the vehicle's own box, moving it out along the line from
	// `eye` (a point in the vehicle), and in front of anything solid along that line, but not back
	// inside the box for it.
	keepOut( eye, point ) {

		_toCamera.subVectors( point, eye );
		const distance = _toCamera.length();
		if ( distance < 1e-3 ) return;
		_toCamera.divideScalar( distance );
		const out = this.leaveOwnBox( eye, _toCamera, distance );
		const far = Math.max( distance, out );
		const hit = this.cast( eye, _toCamera, far + CAMERA_CLEARANCE );
		point.copy( eye ).addScaledVector( _toCamera, hit ? Math.max( out, Math.min( far, hit.distance - CAMERA_CLEARANCE ) ) : far );

	}

	// How far along `dir` from `origin` the line leaves the vehicle's box grown by OWN_CLEARANCE;
	// 0 if `origin` is outside it already.
	leaveOwnBox( origin, dir, distance ) {

		const { pivot } = this.entry;
		const scale = pivot.scale.x;
		pivot.worldToLocal( _a.copy( origin ) );
		pivot.worldToLocal( _b.copy( origin ).addScaledVector( dir, distance ) ).sub( _a );
		const grow = OWN_CLEARANCE / scale;
		const { min, max } = this.ownBox;
		let leave = Infinity;
		for ( const axis of [ 'x', 'y', 'z' ] ) {

			const lo = min[ axis ] - grow;
			const hi = max[ axis ] + grow;
			if ( _a[ axis ] < lo || _a[ axis ] > hi ) return 0;
			const d = _b[ axis ];
			if ( d > 1e-9 ) leave = Math.min( leave, ( hi - _a[ axis ] ) / d );
			else if ( d < - 1e-9 ) leave = Math.min( leave, ( lo - _a[ axis ] ) / d );

		}

		return leave === Infinity ? 0 : leave * distance;

	}

	// The driver's-seat view hides the driver's own head and the glass, and starts just past a cab
	// shell whose windows aren't see-through (cabNear, see measureCab).
	showCab( on ) {

		if ( on === this.cabShown ) return;
		this.cabShown = on;
		for ( const object of this.cabHidden ) object.visible = ! on;
		this.camera.near = on && this.cabNear ? this.cabNear : this.near;
		this.camera.updateProjectionMatrix();

	}

	// Where the driver's-seat view should start: just past the windscreen if the driver would see
	// the inside of it (a cab with painted-on windows), found by looking out a little above
	// straight ahead, where a see-through windscreen (hidden in this view) lets the eye out. Null
	// for a cab that has one, so its dashboard stays in view.
	measureCab() {

		const { pivot } = this.entry;
		pivot.localToWorld( _eye.copy( this.cabEye ) );
		pivot.localToWorld( _look.set( 0, 0.9, - 10 ).divideScalar( pivot.scale.x ).add( this.cabEye ) ).sub( _eye ).normalize();
		this.raycaster.set( _eye, _look );
		this.raycaster.far = CAB_SHELL;
		const hit = this.raycaster.intersectObject( pivot, true )
			.find( h => h.object.isMesh && ! this.cabHidden.some( hidden => isInside( h.object, hidden ) ) );
		return hit ? hit.distance + CAB_MARGIN : null;

	}

	// Move `point` toward `from` (on the vehicle) to just in front of anything solid between them.
	pullInFront( from, point ) {

		_toCamera.subVectors( point, from );
		const distance = _toCamera.length();
		if ( distance < 1e-3 ) return;
		_toCamera.divideScalar( distance );
		const hit = this.cast( from, _toCamera, distance + CAMERA_CLEARANCE );
		if ( hit ) point.copy( from ).addScaledVector( _toCamera, Math.max( 0, hit.distance - CAMERA_CLEARANCE ) );

	}

	// How far (m) under where it last stood it's put back there, with no ground found under it (see
	// FALL_RESET).
	get fallReset() {

		return Math.min( FALL_RESET / this.gravity, FALL_MOST );

	}

	// Whether `hit` (a cast's) is a wall: a face steeper than wallNormal allows to drive up. (A far
	// world's ground's skirts never are: walk.js's blocks leaves them out of every cast.) Leaves its
	// normal, in the scene's frame, in _normal.
	isWall( hit ) {

		_normal.copy( hit.face.normal ).transformDirection( hit.object.matrixWorld );
		return Math.abs( _normal.y ) < ( this.wallNormal ?? 0.5 );

	}

	// How much a step's travel can climb on the steepest ground driven up here, as a share of it: 0
	// with the usual walls (steeper than 60°: the look-ups' own allowances, 45° on the ground and 56°
	// in the air, are kept), else that slope's tangent (Phobos's 75°: 3.7).
	get steepClimb() {

		const most = this.wallNormal ?? 0.5;
		return most >= 0.5 ? 0 : Math.sqrt( 1 - most * most ) / most;

	}

	// How fast (m/s²) it falls in the air: the world's gravity, as much of it as the ride's tuning
	// says (handling.gravity: the floatier rides less).
	get fall() {

		return GRAVITY * this.gravity * this.handling.gravity;

	}

	// What a hop, a hit's throw, a crest's climb, a wipeout's tumble and a bounce on soft springs are
	// multiplied by in low gravity: the square root of it, so each goes as high as on the Earth and
	// stays up longer (on the Moon 2.5 times as long). Thrown as hard as on the Earth they'd go six
	// times as high, for six times as long: a hit's throw 52 m up and a hop 8.6 s in the air. What a
	// landing's speed is measured against (a hard one losing speed, soft springs bouncing) is too, as
	// what goes up that much slower comes down that much slower.
	get leap() {

		return Math.sqrt( this.gravity );

	}

	// How steeply the ground climbs (rise over run) the way `heading` points, across the vehicle's
	// length about where it is; 0 where it can't tell.
	slopeAlong( heading ) {

		const rad = heading * Math.PI / 180;
		const d = Math.max( 1, this.wheelbase / 2 );
		const from = this.y + 2 + d;
		const ahead = this.groundAt( this.east + Math.sin( rad ) * d, this.north + Math.cos( rad ) * d, from );
		const behind = this.groundAt( this.east - Math.sin( rad ) * d, this.north - Math.cos( rad ) * d, from );
		return ahead === null || behind === null ? 0 : MathUtils.clamp( ( ahead - behind ) / ( 2 * d ), - 1.5, 1.5 );

	}

	// The ground's height under ( east, north ), looked for down from `from` (m up). An app with
	// places under the ground says how high to look from there (lookFrom, City Drive's below.js): from
	// over a low roof the street on top of it would be found, and the ride put up there.
	groundAt( east, north, from = this.y + 4 ) {

		enuToLocal( east, north, this.lookFrom ? this.lookFrom( east, north, from, this ) : from, _origin );
		const hit = this.cast( _origin, DOWN, REACH_DOWN / this.gravity );
		return hit ? hit.point.y : null;

	}

	// Whether there's room to stand `distance` m out from its middle along ( de, dn ): no wall in
	// the way at the knees or the head, nor within a walker's reach past that (ground sloping up
	// that way doesn't count, as it doesn't stop it driving).
	roomTo( de, dn, distance ) {

		_dir.set( - de, 0, dn );
		return [ 0.5, 1.6 ].every( up => {

			const hit = this.cast( enuToLocal( this.east, this.north, this.y + up, _origin ), _dir, distance + PLAYER.radius );
			return ! hit?.face || Math.abs( _normal.copy( hit.face.normal ).transformDirection( hit.object.matrixWorld ).y ) >= 0.5;

		} );

	}

	// Nearest solid hit, ignoring the vehicle itself.
	cast( origin, direction, far ) {

		this.raycaster.set( origin, direction );
		this.raycaster.far = far;
		const { pivot } = this.entry;
		return this.raycaster.intersectObjects( this.getColliders(), true )
			.find( hit => blocks( hit ) && ! isInside( hit.object, pivot ) ) ?? null;

	}

}

// A library item can also give its own tuning as "drive": { topSpeed, accel, brake, reverse }
// in library.json, which makes it drivable whatever its category. It can also give "cab":
// { ahead, right, up }, where the driver's eyes are in metres from the middle of its box at ground
// level, for the driver's-seat camera (and a crane, whose box is mostly boom or mast, for framing
// the chase camera on its carrier); and "pivot": { ahead }, the point it stands and turns on in
// metres ahead of that middle (see itemConfig and models.js). A vehicle built in code can bring
// "handling" too (see HANDLING), and an app can add "fx" to the spec it drives with, the look of
// the booster's flame and of a trail (see createDriveFx).
export function specFor( item ) {

	return { ...SPECS.default, ...SPECS[ item?.id ], ...item?.drive };

}

// The best stunt score, kept in this browser (where it can be).
function loadBest() {

	try {

		return Math.max( 0, Number( localStorage.getItem( BEST_KEY ) ) || 0 );

	} catch {

		return 0;

	}

}

function saveBest( score ) {

	try {

		localStorage.setItem( BEST_KEY, String( score ) );

	} catch {

		// Storage blocked (a private window): it's kept for this visit only.

	}

}

// `s` ({ value, speed }) on a spring toward `target`, of `stiffness` (1/s²) and `damping` (1/s): in
// small steps, so a stiff one stays steady at a low frame rate, and at rest once it's there.
function spring( s, target, dt, stiffness, damping ) {

	for ( let left = dt; left > 1e-6; left -= 1 / 120 ) {

		const step = Math.min( left, 1 / 120 );
		s.speed -= ( stiffness * ( s.value - target ) + damping * s.speed ) * step;
		s.value += s.speed * step;

	}

	if ( Math.abs( s.value - target ) < 1e-5 && Math.abs( s.speed ) < 1e-4 ) {

		s.value = target;
		s.speed = 0;

	}

}

function isInside( object, ancestor ) {

	for ( let o = object; o; o = o.parent ) if ( o === ancestor ) return true;
	return false;

}

// The speedometer and race readouts.
export function createDriveHud() {

	const root = document.getElementById( 'drive-hud' );
	const gauge = root.querySelector( '.gauge' );
	const keys = root.querySelector( '.keys' );
	const speed = root.querySelector( '.speed' );
	const unit = root.querySelector( '.unit' );
	const needle = root.querySelector( '.needle' );
	const arc = root.querySelector( '.arc-fill' );
	const name = root.querySelector( '.vehicle' );
	const stats = root.querySelector( '.stats' );
	const flash = root.querySelector( '.flash' );
	const MAX = 220;
	const ARC = 270;
	let flashTimer;
	let panel = null;

	return {

		// A machine with its own readouts (an excavator) shows its panel instead of the speedometer.
		show( vehicleName, machinePanel = null ) {

			name.textContent = vehicleName;
			panel?.remove();
			panel = machinePanel;
			if ( panel ) name.after( panel );
			for ( const element of [ gauge, stats, keys ] ) element.hidden = !! panel;
			root.hidden = false;
			document.body.classList.add( 'driving' );

		},

		hide() {

			root.hidden = true;
			panel?.remove();
			panel = null;
			document.body.classList.remove( 'driving' );

		},

		update( { kmh, reverse, top, bestAir, air, boost } ) {

			speed.textContent = Math.round( kmh );
			unit.textContent = reverse ? 'km/h  R' : 'km/h';
			const angle = Math.min( kmh, MAX ) / MAX * ARC - ARC / 2;
			needle.setAttribute( 'transform', `rotate(${ angle.toFixed( 1 ) } 60 60)` );
			arc.style.strokeDashoffset = String( 100 - Math.min( kmh, MAX ) / MAX * 100 );
			root.classList.toggle( 'boost', boost );
			stats.textContent = `top ${ Math.round( top ) } km/h · best jump ${ bestAir.toFixed( 1 ) } s${ air > 0.2 ? ` · air ${ air.toFixed( 1 ) } s` : '' }`;

		},

		flash( message ) {

			flash.textContent = message;
			flash.hidden = false;
			clearTimeout( flashTimer );
			flashTimer = setTimeout( () => flash.hidden = true, 1500 );

		},

	};

}
