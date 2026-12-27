import { Box3, Group, MathUtils, Quaternion, Vector3 } from 'three';
import { goldName } from './gold-name.js';
import { clone as cloneModel } from 'three/addons/utils/SkeletonUtils.js';
import { createDriveFx } from '../drive-fx.js';
import { specFor } from '../drive.js';
import { frontToYaw } from '../library.js';
import { FLAGS, INTERP_MS, STALE_MS, teleported } from './live-protocol.js';
import { createPlaneKit, FOLD, UNFOLD } from '../plane.js';
import { levelLine } from './levels.js';
import { applyLook, cleanLook, fxOf } from './paint.js';
import { rideFit } from './ride-sizes.js';
import { liftGlow } from './underglow.js';

// The others driving with you (live.js): each a ghost of their ride, in their look from the Garage
// (its underglow too, fading off the ground as yours does), drawn INTERP_MS behind the latest word of
// it so there's a position on either side of now to move between, with their boost, trail, drift
// sparks and spray, their name over it, a 📣 when they honk and their points when they land a
// trick. Ghosts are only to look at: they're in a group of their own, which nothing casts rays at
// (drive.js's colliders and camera, the ground, water and boost pad probes and the globe's
// picking all look at the tiles or the test pad), and none of their meshes can be hit anyway, so
// everyone drives through everyone.
//
// Their models are loaded as the Garage loads the turntable's (its builders, and models.js's loader
// with its decoders): a ride built in code is built for each, and a model from a file is read once
// and copied for each ghost in it (with skeletons of its own, for a skinned one), sharing its
// geometry and pictures until TEMPLATE_KEEP after the last goes. Each ghost has materials of its
// own, so it can turn see-through on its own. A new ride or paint is built once it has held for
// LOOK_HOLD, and no oftener than LOOK_GAP, and swapped in when it's ready: a driver going through
// colours in the Garage (or doing it on purpose, many times a second) costs the others one build.

// The most drawn at once (the nearest), and of them the nearest with their effects, within FX_RANGE.
const MAX_DRAWN = 12;
const FX_COUNT = 6;
const FX_RANGE = 300;
// Names show this close (m).
const TAG_RANGE = 400;
// Within this of your car or the camera (m), a ghost is see-through, so it never blocks the view.
const FADE_NEAR = 8;
const FADE_OPACITY = 0.35;
// Past the latest word of a car, it goes on at its speed for at most this long (s), turning as it
// was, then waits. The turn is only taken from two words at least TURN_GAP (s) apart, and goes on
// for no more than TURN_MOST (radians).
const EXTRAPOLATE = 0.5;
const TURN_GAP = 0.05;
const TURN_MOST = Math.PI / 2;
// How long (ms) a honk's 📣 and a trick's points show.
const HONK_SHOW = 1600;
const POP_SHOW = 2200;
// How fast (ms a second) the estimate of the room's clock may fall back, as the way here slows.
const CLOCK_DRIFT = 20;
// A new look is built once it has held this long (ms), at most once every LOOK_GAP for each car;
// a model read from a file is kept TEMPLATE_KEEP after the last car in it goes, for the next.
const LOOK_HOLD = 1000;
const LOOK_GAP = 5000;
const TEMPLATE_KEEP = 15000;

const _box = new Box3();
const _size = new Vector3();
const _centre = new Vector3();
const _earth = new Quaternion();
const _cam = new Vector3();
const _own = new Vector3();
const _v = new Vector3();
const _forward = new Vector3();
const _tag = new Vector3();
const _turn = new Quaternion();
const _half = new Quaternion();
const _axis = new Vector3();
const _chord = new Vector3();
const _hit = new Vector3();
const _away = new Vector3();
// A ghost's hits and hard landings aren't sent (its flags have no room left: see live-protocol.js),
// so they're seen in how its velocity changes: thrown back the way it came, faster than HIT_SPEED
// (m/s) along the ground, is a hit; coming down onto its wheels faster than LAND_SPEED, a hard
// landing. Each at most once every CRASH_EVERY s, so a jolt in what's heard of it isn't taken for
// a string of them.
const HIT_SPEED = 6;
const LAND_SPEED = 5;
const CRASH_EVERY = 0.4;
const _splash = new Vector3();
const noRay = () => {};

// scene: where the ghosts go; earth: the tiles' (or test globe's) group, whose matrixWorld takes
// Earth-centred positions into the scene as it is now; frame(): the group for the world the game is
// on (earth, or off the Earth that world's group, whose matrixWorld takes positions in its own frame
// in, levelled and recentred as it is now): only the drivers on that world are drawn, through it, and
// only while live.js's rooms are that world's (none on a closed world, alone there); vehicles: loadVehicles()'; loader: the
// ModelManager's glTF loader (or models: ghostModels' own, shared with a challenge's ghost); live:
// live.js's; tags: the element their names go in; own(): your car's pivot, or null; effects: what
// drive-fx.js is asked for (the Driver's: fewer on a phone).
// City Drive's (city/others.js) also says: settle( ghost, dt ), putting ghost.scene where ghost.p is on
// its own ground, in place of the frame's matrix (which still turns it), or false for one not to be drawn; ready( pivot ), waited for
// before a model's first drawn (its shaders made); and how many are drawn, and with effects (fewer on a
// phone).
export function createGhosts( {
	scene, earth, frame = () => earth, camera, vehicles, loader, models = ghostModels( loader ), live, tags, own, effects = undefined,
	settle = null, ready = null, most = MAX_DRAWN, mostEffects = FX_COUNT,
} ) {

	const group = new Group();
	group.name = 'ghosts';
	scene.add( group );
	const byId = new Map( vehicles.map( vehicle => [ vehicle.id, vehicle ] ) );
	const ghosts = new Map();
	// Hidden from the list for this visit, by name (a pid is only one connection's).
	const hidden = new Set();
	// The room's clock less this page's (ms), as best as can be told: the largest difference seen,
	// which is when a message took least time to arrive.
	let offset = null;
	let offsetAt = 0;
	const { build } = models;
	const self = makeTag( { name: '', star: false } );
	self.root.classList.add( 'self' );

	live.on( 'welcome', ( { players } ) => {

		offset = null;
		for ( const p of players ) add( p );

	} );
	live.on( 'join', add );
	live.on( 'leave', ( { pid } ) => remove( pid ) );
	live.on( 'clear', () => {

		for ( const pid of [ ...ghosts.keys() ] ) remove( pid );
		offset = null;

	} );
	live.on( 'look', ( { pid, vehicle, look } ) => {

		const ghost = ghosts.get( pid );
		if ( ! ghost ) return;
		// A new ride, or a new paint job: a new model (its look is part of it), once it has held (see
		// update), in place of the one drawn now.
		ghost.vehicle = vehicle;
		ghost.look = look;
		ghost.failed = false;
		ghost.lookAt = performance.now();

	} );
	live.on( 'place', ( { pid, place } ) => {

		const ghost = ghosts.get( pid );
		if ( ! ghost ) return;
		ghost.place = place;
		ghost.away = false;
		ghost.snaps.length = 0;

	} );
	live.on( 'away', ( { pid } ) => {

		const ghost = ghosts.get( pid );
		if ( ! ghost ) return;
		ghost.away = true;
		ghost.snaps.length = 0;

	} );
	live.on( 'states', ( { at, states } ) => {

		const now = performance.now();
		const sample = at - now;
		offset = offset === null ? sample : Math.max( sample, offset - ( now - offsetAt ) * CLOCK_DRIFT / 1000 );
		offsetAt = now;
		// Each as of when the room heard it: the batch's time less how long the room had held it.
		for ( const { pid, s, age } of states ) push( ghosts.get( pid ), at - age - offset, s );

	} );
	live.on( 'trick', ( { pid, score } ) => {

		const ghost = ghosts.get( pid );
		if ( ghost?.drawn ) show( ghost.tag.pop, `+${ score.toLocaleString( 'en-CA' ) }`, POP_SHOW );

	} );
	live.on( 'honk', ( { pid } ) => {

		const ghost = ghosts.get( pid );
		if ( ghost?.drawn ) show( ghost.tag.honk, '📣', HONK_SHOW );

	} );

	function add( p ) {

		remove( p.pid );
		const ghost = {
			pid: p.pid, name: p.name, star: p.star, level: p.level ?? null, title: p.title ?? null, vehicle: p.vehicle, look: p.look, place: p.place, away: p.away,
			snaps: [], heard: performance.now(),
			// Where it's drawn: Earth-centred, and in the scene; its flags and velocity (Earth-centred).
			p: new Vector3(), q: new Quaternion(), v: new Vector3(), flags: 0, scene: new Vector3(), distance: Infinity,
			model: null, loading: null, failed: false, lookAt: 0, builtAt: - Infinity, builds: 0, fx: null, fxFlags: 0, faded: false, drawn: false,
			// How many of each burst its effects have set off (for the tests).
			bursts: { ignite: 0, cool: 0, tier: 0, turbo: 0, hit: 0, land: 0 },
			// Its velocity (in the scene) the frame before, and when it last hit something or landed
			// hard (s, this page's clock), for its crashes (see crash).
			lastV: new Vector3(), lastHit: - Infinity, lastLand: - Infinity,
			yaw: null, steer: 0, splashLevel: 0,
			tag: makeTag( p ),
		};
		ghosts.set( p.pid, ghost );
		if ( p.s && ! p.away ) push( ghost, performance.now(), p.s );

	}

	function remove( pid ) {

		const ghost = ghosts.get( pid );
		if ( ! ghost ) return;
		ghosts.delete( pid );
		ghost.loading = null;
		unload( ghost );
		ghost.tag.root.remove();

	}

	// A STATE heard of a car, as of `at` (this page's clock, ms).
	function push( ghost, at, s ) {

		if ( ! ghost ) return;
		ghost.heard = performance.now();
		const { snaps } = ghost;
		const last = snaps.at( - 1 );
		snaps.push( {
			at: last ? Math.max( at, last.at + 1 ) : at,
			p: new Vector3( s[ 0 ], s[ 1 ], s[ 2 ] ),
			q: new Quaternion( s[ 3 ], s[ 4 ], s[ 5 ], s[ 6 ] ).normalize(),
			v: new Vector3( s[ 7 ], s[ 8 ], s[ 9 ] ),
			flags: s[ 10 ],
		} );
		// Those the next sample would drop, dropped now: while it isn't drawn (hidden, this page on the
		// globe, a tab in the background) nothing samples it, and they'd pile up for hours.
		const from = performance.now() - INTERP_MS;
		while ( snaps.length > 2 && snaps[ 1 ].at <= from ) snaps.shift();
		ghost.away = false;

	}

	// Where the car was at `at`: between the two words either side of then, or past the newest, on a
	// little at its speed and turning as it was (see onFrom). A jump further than it could have gone (teleported) isn't
	// driven: it's there all at once. False with no word of it at all.
	function sample( ghost, at ) {

		const { snaps } = ghost;
		// The one before `at` is all that's needed of those older.
		while ( snaps.length > 2 && snaps[ 1 ].at <= at ) snaps.shift();
		if ( snaps.length === 0 ) return false;
		const a = snaps[ 0 ].at <= at || snaps.length === 1 ? snaps[ 0 ] : null;
		const b = snaps[ 1 ];
		if ( ! a ) {

			// Older than anything heard: the oldest.
			setFrom( ghost, snaps[ 0 ], 0 );

		} else if ( ! b || b.at <= at ) {

			const ahead = MathUtils.clamp( ( at - ( b ?? a ).at ) / 1000, 0, EXTRAPOLATE );
			if ( b && ! teleported( a, b ) ) onFrom( ghost, a, b, ahead );
			else setFrom( ghost, b ?? a, ahead );

		} else if ( teleported( a, b ) ) setFrom( ghost, a, 0 );
		else {

			const u = ( at - a.at ) / ( b.at - a.at );
			hermite( ghost.p, a, b, u );
			ghost.q.slerpQuaternions( a.q, b.q, u );
			ghost.v.lerpVectors( a.v, b.v, u );
			ghost.flags = a.flags;

		}

		return true;

	}

	// Where a car was `u` of the way from word `a` to word `b`: a cubic Hermite curve through both
	// positions, leaving the first and arriving at the second at their velocities (Earth-centred
	// m/s, over the time between them). Words come a fifth of a second apart, and a car turning in
	// that time doesn't go in a straight line from one to the next; this rounds the corner as it
	// did. In the form p0 + h01 (p1 - p0) + ..., so the Earth-centred millions of metres cancel
	// before anything is scaled.
	function hermite( target, a, b, u ) {

		const dt = ( b.at - a.at ) / 1000;
		const u2 = u * u;
		const u3 = u2 * u;
		target.subVectors( b.p, a.p ).multiplyScalar( 3 * u2 - 2 * u3 ).add( a.p )
			.addScaledVector( a.v, ( u3 - 2 * u2 + u ) * dt )
			.addScaledVector( b.v, ( u3 - u2 ) * dt );

	}

	function setFrom( ghost, snap, ahead ) {

		ghost.p.copy( snap.p ).addScaledVector( snap.v, ahead );
		ghost.q.copy( snap.q );
		ghost.v.copy( snap.v );
		ghost.flags = snap.flags;

	}

	// `ahead` s on from word `b`, turning as the car did from `a` to `b`: a word that's late (the
	// room holds a state back for up to one more from its car, see its flush) would otherwise leave
	// it going straight on, still facing the way it last did, while the car it stands for rounds a
	// bend. Along the arc: its velocity turned half as far, as the chord of a steady turn goes.
	function onFrom( ghost, a, b, ahead ) {

		setFrom( ghost, b, ahead );
		const dt = ( b.at - a.at ) / 1000;
		if ( ahead <= 0 || dt < TURN_GAP ) return;
		// The turn from a to b, in the Earth-centred frame, the short way round.
		_turn.copy( a.q ).invert().premultiply( b.q );
		if ( _turn.w < 0 ) _turn.set( - _turn.x, - _turn.y, - _turn.z, - _turn.w );
		const angle = 2 * Math.acos( Math.min( 1, _turn.w ) );
		if ( angle < 1e-4 ) return;
		_axis.set( _turn.x, _turn.y, _turn.z ).normalize();
		const on = Math.min( angle * ahead / dt, TURN_MOST );
		_turn.setFromAxisAngle( _axis, on );
		_half.setFromAxisAngle( _axis, on / 2 );
		ghost.q.premultiply( _turn );
		ghost.p.copy( b.p ).addScaledVector( _chord.copy( b.v ).applyQuaternion( _half ), ahead );
		ghost.v.applyQuaternion( _turn );

	}

	// --- models ---

	// The ride a ghost wants, and what its model is built from: the ride and its look, as one key.
	function vehicleOf( ghost ) {

		return byId.get( ghost.vehicle ) ?? byId.get( 'go-kart' ) ?? vehicles[ 0 ];

	}

	function keyOf( ghost ) {

		const vehicle = vehicleOf( ghost );
		const look = cleanLook( vehicle, ghost.look );
		// (Their horn is heard, not drawn: a new one is no new model.)
		delete look.horn;
		return `${ vehicle.id } ${ JSON.stringify( look ) }`;

	}

	// A model for the ride and look the ghost wants; the one it has (if any) is drawn until this is
	// ready, and only then let go of, so a file both are from is never read again for it.
	function load( ghost ) {

		const vehicle = vehicleOf( ghost );
		const key = keyOf( ghost );
		const job = build( vehicle, cleanLook( vehicle, ghost.look ) );
		ghost.loading = job;
		ghost.builds ++;
		if ( ghost.model ) ghost.builtAt = performance.now();
		job.then( async model => {

			if ( ghost.loading === job ) await ready?.( model.pivot );
			return model;

		} ).then( model => {

			if ( ghost.loading !== job || ghosts.get( ghost.pid ) !== ghost ) return dispose( model );
			ghost.loading = null;
			unload( ghost );
			model.key = key;
			ghost.model = model;
			ghost.faded = false;
			model.pivot.visible = false;
			group.add( model.pivot );

		}, err => {

			if ( ghost.loading !== job ) return;
			// Their ride didn't load here: the kart stands in for it.
			console.warn( `World Drive: ${ vehicle.name } didn't load for a car driving with you.`, err );
			ghost.loading = null;
			ghost.failed = true;

		} );

	}

	// What a ghost owns goes: its effects, its model's own geometry (a ride's built parts, decals),
	// materials and skeletons, and its hold on the file the model was read from.
	function unload( ghost ) {

		dropFx( ghost );
		if ( ghost.model ) dispose( ghost.model );
		ghost.model = null;
		ghost.drawn = false;

	}

	function dispose( model ) {

		model.kit?.dispose();
		model.kit = null;
		group.remove( model.pivot );
		models.dispose( model );

	}

	// --- effects ---

	function dropFx( ghost ) {

		ghost.fx?.dispose();
		ghost.fx = null;
		ghost.fxFlags = 0;

	}

	// One of a ghost's bursts set off (drive-fx.js's `name`, of drift level `level`), and counted.
	function burst( ghost, name, level ) {

		ghost.fx[ name ]( level );
		ghost.bursts[ name ] ++;

	}

	// A ghost's hit or hard landing, seen in how its velocity `_v` (in the scene) changed since the
	// frame before (see HIT_SPEED): a hit's burst at its front, over it, where it was going; or dust
	// as it comes down onto its wheels. `was`: its flags the frame before.
	function crash( ghost, was ) {

		const { lastV } = ghost;
		const { pivot, size } = ghost.model;
		const now = performance.now() / 1000;
		const before = lastV.x * lastV.x + lastV.z * lastV.z;
		if ( before > HIT_SPEED * HIT_SPEED && _v.x * lastV.x + _v.z * lastV.z < - 0.25 * before && now - ghost.lastHit > CRASH_EVERY ) {

			ghost.lastHit = now;
			const speed = Math.sqrt( before );
			_away.set( - lastV.x / speed, 0, - lastV.z / speed );
			_hit.copy( pivot.position ).addScaledVector( _away, - ( size.length ?? size.width ) / 2 );
			_hit.y += size.height * 0.9;
			ghost.fx.burst( _hit, _away, MathUtils.clamp( speed / 30, 0, 1 ), _hit, pivot.position.y );
			ghost.bursts.hit ++;

		}

		if ( was & FLAGS.air && ! ( ghost.flags & FLAGS.air ) && lastV.y < - LAND_SPEED && now - ghost.lastLand > CRASH_EVERY ) {

			ghost.lastLand = now;
			ghost.fx.dust( pivot.position, MathUtils.clamp( - lastV.y / 15, 0, 1 ), size.width );
			ghost.bursts.land ++;

		}

	}

	function updateFx( ghost, dt ) {

		const { model, flags } = ghost;
		const { pivot, size } = model;
		const fresh = ! ghost.fx;
		ghost.fx ??= createDriveFx( group, fxOf( cleanLook( model.vehicle, ghost.look ) ), { water: true, effects, gravity: effects?.gravity ?? 1, ...effects?.dust ? { dust: effects.dust } : {} } );
		const firing = flags & FLAGS.firing;
		const boosting = flags & FLAGS.boost;
		const speed = _v.length();
		// What it just did, as its flags changed (not what it was doing when it came in sight): lit
		// the booster or ran it dry, reached a drift's next charge level, or let go of the drift for
		// its mini-turbo.
		const was = fresh ? flags : ghost.fxFlags;
		const level = ( flags & FLAGS.levelMask ) >> FLAGS.levelShift;
		const wasLevel = ( was & FLAGS.levelMask ) >> FLAGS.levelShift;
		if ( firing && ! ( was & FLAGS.firing ) ) burst( ghost, 'ignite' );
		else if ( ! firing && was & FLAGS.firing ) burst( ghost, 'cool' );
		if ( flags & FLAGS.drift && level > wasLevel ) burst( ghost, 'tier', level );
		if ( was & FLAGS.drift && ! ( flags & FLAGS.drift ) && boosting && wasLevel > 0 ) burst( ghost, 'turbo', wasLevel );
		// The boom as it goes supersonic (before the update, which sets it off), and the splash as it
		// goes in.
		if ( flags & FLAGS.supersonic && ! ( ghost.fxFlags & FLAGS.supersonic ) ) ghost.fx.boom();
		// Its hits and hard landings, which it doesn't send (not as it comes in sight).
		if ( ! fresh ) crash( ghost, was );
		ghost.lastV.copy( _v );
		if ( flags & FLAGS.splash && ! ( ghost.fxFlags & FLAGS.splash ) ) {

			ghost.splashLevel = pivot.position.y;
			ghost.fx.splash( pivot.position, 0.6, Math.max( size.width, size.length * 0.6 ) );

		}

		ghost.fx.update( {
			pivot, size, wheels: model.wheels, velocity: _v,
			flame: firing ? 1 : boosting ? 0.55 : 0,
			trail: firing || boosting || flags & FLAGS.flying ? 1 : 0,
			drifting: !! ( flags & FLAGS.drift ),
			level: ( flags & FLAGS.levelMask ) >> FLAGS.levelShift,
			grounded: !! ( flags & FLAGS.grounded ),
			supersonic: !! ( flags & FLAGS.supersonic ),
			jumping: !! ( flags & FLAGS.air ) && ! ( flags & FLAGS.splash ),
			water: flags & FLAGS.splash ? { level: ghost.splashLevel, sinking: true } : flags & FLAGS.spray ? { level: pivot.position.y, spray: MathUtils.clamp( speed / 25, 0, 1 ) } : null,
			dt,
		} );
		ghost.fxFlags = flags;

	}

	// --- each frame ---

	function place( ghost, dt ) {

		const { pivot, animators } = ghost.model;
		pivot.position.copy( ghost.scene );
		pivot.quaternion.copy( _earth ).multiply( ghost.q );
		pivot.updateMatrixWorld( true );
		_v.copy( ghost.v ).applyQuaternion( _earth );
		liftGlow( pivot, ghost.flags, dt );
		const plane = planeOf( ghost, dt );
		if ( ! animators.length || dt <= 0 ) return;
		// Its wheels turn with its speed along the way it faces, and steer by how fast it's turning.
		_forward.set( 0, 0, - 1 ).applyQuaternion( pivot.quaternion );
		const speed = _v.dot( _forward );
		const yaw = Math.atan2( - _forward.x, _forward.z );
		const rate = ghost.yaw === null ? 0 : MathUtils.euclideanModulo( yaw - ghost.yaw + Math.PI, Math.PI * 2 ) - Math.PI;
		ghost.yaw = yaw;
		const steer = MathUtils.clamp( rate / dt * 2 / Math.max( 2, Math.abs( speed ) ), - 1, 1 ) * Math.sign( speed || 1 );
		ghost.steer += ( steer - ghost.steer ) * Math.min( 1, dt * 8 );
		const airborne = !! ( ghost.flags & FLAGS.air );
		// As a plane, its wheels (those that fold) spin as fans.
		for ( const animate of animators ) animate( { steer: plane ? 0 : ghost.steer, speed: plane ? 20 + speed * 0.2 : speed, dt, airborne: airborne || plane > 0, vy: _v.y, throttle: speed > 1, plane } );

	}

	// A car seen as a plane (FLAGS.plane): its wings unfold as the flag comes, at the pace the
	// driver's did (plane.js), and fold away as it goes, the kit made and let go of with them.
	// Returns how far out they are (0 to 1, eased as plane.js eases them).
	function planeOf( ghost, dt ) {

		const { model } = ghost;
		const want = ghost.flags & FLAGS.plane ? 1 : 0;
		model.plane ??= 0;
		if ( want > model.plane ) model.plane = Math.min( 1, model.plane + dt / UNFOLD );
		else if ( want < model.plane ) model.plane = Math.max( 0, model.plane - dt / FOLD );
		if ( model.plane > 0 && ! model.kit ) model.kit = createPlaneKit( { pivot: model.pivot, box: model.box, noRay } );
		if ( model.plane === 0 && model.kit ) {

			model.kit.dispose();
			model.kit = null;

		}

		const deploy = MathUtils.smootherstep( model.plane, 0, 1 );
		model.kit?.update( dt, deploy, MathUtils.clamp( _v.length() / 100, 0.3, 1 ) );
		return deploy;

	}

	// See-through near your car or the camera: their own materials, so it's only this ghost.
	function fade( ghost, near ) {

		if ( near === ghost.faded ) return;
		ghost.faded = near;
		models.fade( ghost.model, near );

	}

	function update( dt, shown ) {

		const now = performance.now();
		const at = now - INTERP_MS;
		const world = frame();
		const on = live.world ?? 'earth';
		// (On a world closed, or without driving with others, live.js's rooms are another's, if any:
		// nobody here is drawn.)
		if ( live.gameWorld !== undefined && live.gameWorld !== on ) shown = false;
		world.updateWorldMatrix( true, false );
		_earth.setFromRotationMatrix( world.matrixWorld );
		camera.getWorldPosition( _cam );
		const ownPivot = shown ? own() : null;
		ownPivot?.getWorldPosition( _own );

		const drawn = [];
		for ( const ghost of ghosts.values() ) {

			ghost.drawn = false;
			// (A driver on the other world is no car here: theirs is in its frame.)
			// (Nor is one on another sort of ground: Google's, or City Drive's own. See live.js's alike.)
			if ( ! shown || ghost.away || live.alike?.( ghost ) === false || ( live.players.get( ghost.pid )?.world ?? 'earth' ) !== on || hidden.has( ghost.name ) || ! sample( ghost, at ) ) continue;
			// No word for STALE_MS: gone, unless its driver paused (parked, it stays).
			if ( now - ghost.heard > STALE_MS && ! ( ghost.flags & FLAGS.paused ) ) continue;
			if ( ! settle ) ghost.scene.copy( ghost.p ).applyMatrix4( world.matrixWorld );
			else if ( settle( ghost, dt ) === false ) continue;
			ghost.distance = ghost.scene.distanceTo( _cam );
			drawn.push( ghost );

		}

		drawn.sort( ( a, b ) => a.distance - b.distance );
		drawn.length = Math.min( drawn.length, most );
		drawn.forEach( ( ghost, rank ) => {

			ghost.drawn = true;
			if ( ghost.failed && ghost.vehicle !== 'go-kart' ) {

				ghost.vehicle = 'go-kart';
				ghost.failed = false;

			}

			if ( ! ghost.model && ! ghost.loading && ! ghost.failed ) load( ghost );
			else if ( ghost.model && ! ghost.loading && ! ghost.failed && ghost.model.key !== keyOf( ghost ) && now - ghost.lookAt >= LOOK_HOLD && now - ghost.builtAt >= LOOK_GAP ) load( ghost );
			if ( ! ghost.model ) return;
			place( ghost, dt );
			const near = ghost.faded ? FADE_NEAR + 2 : FADE_NEAR;
			fade( ghost, ghost.distance < near || ( !! ownPivot && ghost.scene.distanceTo( _own ) < near ) );
			const effects = ghost.fx ? rank < mostEffects + 2 && ghost.distance < FX_RANGE * 1.1 : rank < mostEffects && ghost.distance < FX_RANGE;
			if ( effects ) updateFx( ghost, dt );
			else dropFx( ghost );

		} );

		for ( const ghost of ghosts.values() ) {

			if ( ghost.model ) ghost.model.pivot.visible = ghost.drawn;
			if ( ! ghost.drawn ) dropFx( ghost );
			const height = ghost.model ? ghost.model.size.height : 1.5;
			placeTag( ghost.tag, ghost.drawn && ghost.distance < TAG_RANGE ? ghost.scene : null, height );

		}

		// Your own honk's 📣, over your car.
		if ( ownPivot && ! self.honk.hidden ) {

			_box.setFromObject( ownPivot ).getSize( _size );
			placeTag( self, _own, _size.y );

		} else placeTag( self, null, 0 );

	}

	// --- names over them ---

	function makeTag( { name, star, level = null, title = null } ) {

		const root = document.createElement( 'div' );
		root.className = 'live-tag';
		root.hidden = true;
		const honk = Object.assign( document.createElement( 'span' ), { className: 'honk', hidden: true } );
		const pop = Object.assign( document.createElement( 'span' ), { className: 'pop', hidden: true } );
		const label = Object.assign( document.createElement( 'span' ), { className: 'label' } );
		// Names are other people's: only ever text.
		// A supporter's in gold (gold-name.js).
		label.append( goldName( name, !! star ) );
		root.append( honk, pop, label );
		// A player's level and title, small under the name ("Lv 12 · Drifter"); a guest has none.
		if ( level ) root.append( Object.assign( document.createElement( 'span' ), { className: 'level', textContent: levelLine( level, title ) } ) );
		tags.append( root );
		return { root, honk, pop, shown: false, timers: new Map() };

	}

	// Over `at` (in the scene) by `height`, on screen, or hidden (null, behind the camera, off the
	// edge).
	function placeTag( tag, at, height ) {

		let on = !! at;
		if ( on ) {

			_tag.copy( at );
			_tag.y += height + 0.4;
			_tag.applyMatrix4( camera.matrixWorldInverse );
			on = _tag.z < 0;
			if ( on ) {

				_tag.applyMatrix4( camera.projectionMatrix );
				on = Math.abs( _tag.x ) < 1.1 && Math.abs( _tag.y ) < 1.1;

			}

		}

		if ( on !== tag.shown ) {

			tag.shown = on;
			tag.root.hidden = ! on;

		}

		if ( on ) tag.root.style.transform = `translate( ${ ( ( _tag.x + 1 ) / 2 * window.innerWidth ).toFixed( 1 ) }px, ${ ( ( 1 - _tag.y ) / 2 * window.innerHeight ).toFixed( 1 ) }px )`;

	}

	// A 📣 or a trick's points over a car for a moment, starting its little rise again each time.
	function show( element, text, ms ) {

		element.textContent = text;
		element.hidden = false;
		element.classList.remove( 'go' );
		void element.offsetWidth;
		element.classList.add( 'go' );
		clearTimeout( element.timer );
		element.timer = setTimeout( () => element.hidden = true, ms );

	}

	// The scene moved by `matrix` (main.js's shiftTo, as a small world recentres on the car): what
	// ghosts keep in the scene's terms goes with it (their effects' smoke, sparks, trails and spray,
	// a splash's level, where they were drawn), and their last yaw is forgotten, so the turn isn't
	// taken for steering. Where they are (their words, in their world's own frame) isn't: it's drawn
	// through the frame's matrix as it is now, every frame.
	function transform( matrix ) {

		for ( const ghost of ghosts.values() ) {

			ghost.fx?.transform( matrix );
			ghost.yaw = null;
			ghost.scene.applyMatrix4( matrix );
			if ( ghost.model ) {

				const { position } = ghost.model.pivot;
				ghost.splashLevel = _splash.set( position.x, ghost.splashLevel, position.z ).applyMatrix4( matrix ).y;

			}

		}

	}

	return {
		group,
		update,
		transform,
		// Your honk, over your own car.
		honkSelf() {

			show( self.honk, '📣', HONK_SHOW );

		},
		// Hide a driver for this visit (by name, which outlasts a reconnect), or show them again.
		hide( name, on = true ) {

			if ( on ) hidden.add( name );
			else hidden.delete( name );

		},
		isHidden: name => hidden.has( name ),
		// How many models read from a file are kept, for the tests.
		get templates() {

			return models.templates;

		},
		// How far (m) a driver's ghost is from your car (or the camera, without one), or null if it
		// isn't drawn.
		distanceTo( pid ) {

			const ghost = ghosts.get( pid );
			if ( ! ghost?.drawn ) return null;
			const ownPivot = own();
			return ownPivot ? ghost.scene.distanceTo( ownPivot.getWorldPosition( _own ) ) : ghost.distance;

		},
		// For the tests and the console: each ghost as drawn.
		list() {

			return [ ...ghosts.values() ].map( ghost => ( {
				pid: ghost.pid, name: ghost.name, star: ghost.star, level: ghost.level, title: ghost.title, vehicle: ghost.model?.vehicle.id ?? null, wanted: ghost.vehicle,
				drawn: ghost.drawn, visible: !! ghost.model?.pivot.visible, away: ghost.away, paused: !! ( ghost.flags & FLAGS.paused ),
				flags: ghost.flags, faded: ghost.faded, fx: !! ghost.fx, bursts: { ...ghost.bursts }, builds: ghost.builds, snaps: ghost.snaps.length,
				position: ghost.model ? ghost.model.pivot.position.toArray() : null,
				quaternion: ghost.model ? ghost.model.pivot.quaternion.toArray() : null,
				// As a plane: how far out its wings are (0 to 1), and whether its kit is drawn.
				plane: ghost.model?.plane ?? 0, kit: !! ghost.model?.kit?.group.visible,
				tag: ghost.tag.root,
			} ) );

		},
		get size() {

			return ghosts.size;

		},
	};

}

// The models ghosts are drawn with (the others' cars here, and a challenge's ghost: challenges.js),
// made with the ModelManager's glTF `loader`: { build( vehicle, look ), dispose( model ), fade( model,
// near ), templates } (templates: how many models read from a file are kept). A ride built in code is
// built for each, and a model from a file read once and copied for each (with skeletons of its own,
// for a skinned one), sharing its geometry and pictures until TEMPLATE_KEEP after the last goes. Each
// has materials of its own, so it can turn see-through on its own, and nothing in it can be hit.
export function ghostModels( loader ) {

	// Models read from a file, by address: { gltf, users }.
	const templates = new Map();

	// A ride's model for a ghost, as models.js would load it to drive: turned to face -Z and stood in
	// the middle of its footprint, then painted. { pivot, materials, templates, animators, size, wheels }.
	async function build( vehicle, look ) {

		const used = [];
		// (SkeletonUtils' clone: a skinned mesh copied as Object3D.clone copies it keeps the file's
		// skeleton, whose bones aren't in the copy, and so is drawn where those are, not with it.)
		const copyOf = async url => {

			used.push( url );
			return cloneModel( ( await template( url ) ).scene );

		};
		let content;
		try {

			if ( vehicle.build ) content = await vehicle.build();
			else if ( vehicle.load ) content = await vehicle.load( { loadAsync: async url => ( { scene: await copyOf( url ) } ) } );
			else content = await copyOf( new URL( `library/${ vehicle.item.file }`, document.baseURI ).href );

		} catch ( err ) {

			for ( const url of used ) release( url );
			throw err;

		}

		const fromFile = ! vehicle.build && ! vehicle.load;
		content.rotation.y = fromFile ? frontToYaw( vehicle.item.front ) : 0;
		content.updateMatrixWorld( true );
		_box.setFromObject( content ).getCenter( _centre );
		content.position.set( - _centre.x, - _box.min.y, - _centre.z );
		const pivot = new Group();
		pivot.name = `ghost ${ vehicle.name }`;
		pivot.add( content );
		pivot.scale.setScalar( ( fromFile ? vehicle.item.scale ?? 1 : 1 ) * rideFit( vehicle ) );
		applyLook( pivot, look, vehicle );

		// Materials of its own, made from those it was built or painted with, and nothing to hit.
		const materials = new Map();
		const animators = [];
		const own = material => {

			if ( ! materials.has( material ) ) {

				const copy = material.clone();
				copy.userData = { opacity: copy.opacity, transparent: copy.transparent, depthWrite: copy.depthWrite };
				materials.set( material, copy );
				// One made just for this copy of a ride (not shared between copies, nor the file's) is
				// done with.
				if ( ! material.userData.shared && ! material.userData.template ) material.dispose();

			}

			return materials.get( material );

		};
		pivot.traverse( o => {

			o.raycast = noRay;
			if ( o.userData.onDrive ) animators.push( o.userData.onDrive );
			if ( o.material ) o.material = Array.isArray( o.material ) ? o.material.map( own ) : own( o.material );

		} );

		// Its size as drive.js measures it, for its effects: standing at the origin, unturned.
		pivot.updateMatrixWorld( true );
		_box.setFromObject( pivot ).getSize( _size );
		const size = { width: _size.x, height: _size.y, length: _size.z, rear: _box.max.z, scale: pivot.scale.x };
		// The same box in the pivot's own frame, for a plane's kit (see planeOf).
		const box = _box.clone();
		box.min.divideScalar( pivot.scale.x );
		box.max.divideScalar( pivot.scale.x );
		const wheel = ( size.rear - size.length * 0.2 ) / size.scale;
		const track = size.width * 0.4 / size.scale;
		return {
			vehicle, pivot, materials: [ ...materials.values() ], templates: used, animators, size, box,
			wheels: [ new Vector3( - track, 0.05, wheel ), new Vector3( track, 0.05, wheel ) ],
			floats: !! specFor( vehicle.item ).floats,
		};

	}

	// A model from a file, read once for every ghost in it, until TEMPLATE_KEEP after the last of them
	// goes (a ride changed back to, or a reconnect, reads nothing again).
	function template( url ) {

		let entry = templates.get( url );
		clearTimeout( entry?.timer );
		if ( ! entry ) {

			entry = {
				users: 0,
				gltf: loader.loadAsync( url ).then( gltf => {

					gltf.scene.traverse( o => {

						if ( o.geometry ) o.geometry.userData.template = true;
						for ( const material of [ o.material ?? [] ].flat() ) material.userData.template = true;

					} );
					return gltf;

				} ),
			};
			templates.set( url, entry );
			entry.gltf.catch( () => templates.get( url ) === entry && templates.delete( url ) );

		}

		entry.users ++;
		return entry.gltf;

	}

	function release( url ) {

		const entry = templates.get( url );
		if ( ! entry || -- entry.users > 0 ) return;
		entry.timer = setTimeout( () => {

			if ( entry.users > 0 || templates.get( url ) !== entry ) return;
			templates.delete( url );
			free( entry );

		}, TEMPLATE_KEEP );

	}

	function free( entry ) {

		entry.gltf.then( gltf => gltf.scene.traverse( o => {

			o.geometry?.dispose();
			for ( const material of [ o.material ?? [] ].flat() ) {

				for ( const value of Object.values( material ) ) if ( value?.isTexture ) value.dispose();
				material.dispose();

			}

		} ) ).catch( () => {} );

	}

	// What a model owns goes: its own geometry (a ride's built parts, decals), materials and
	// skeletons, and its hold on the file it was read from. (Taken out of what it was in first.)
	function dispose( model ) {

		model.pivot.removeFromParent();
		model.pivot.traverse( o => {

			if ( o.geometry && ! o.geometry.userData.shared && ! o.geometry.userData.template ) o.geometry.dispose();
			// Its own (see build), with the bones' texture each has on the GPU.
			o.skeleton?.dispose();

		} );
		for ( const material of model.materials ) material.dispose();
		for ( const url of model.templates ) release( url );

	}

	// See-through (`near` your car or the camera) or not: its own materials, so it's only this one.
	function fade( model, near ) {

		for ( const material of model.materials ) {

			const { opacity, transparent, depthWrite } = material.userData;
			material.transparent = near || transparent;
			material.opacity = near ? opacity * FADE_OPACITY : opacity;
			material.depthWrite = near ? false : depthWrite;
			material.needsUpdate = true;

		}

	}

	return {
		build,
		dispose,
		fade,
		get templates() {

			return templates.size;

		},
	};

}
