import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Points, PointsMaterial, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import './ball-roll.css';
import { ARENA, BALL, CAR, GOAL, LINE, blast, clearOf, depth, flipped, goalIn, headedFor, hit, inward, kickoff, landing, newCamera, newCar, newPads, stepBall, stepCamera, stepCar, stepPads, vec } from './ball-arena.js';
import { createBallFx, crowdSound, hitSound, wallSound } from './ball-fx.js';
import { createShavings, dressBall, dressPads, dressRival } from './ball-gear.js';
import { HALL, TEAMS, createBallHall } from './ball-hall.js';
import { ASSIST, MATCH, bump, clockOf, matchGoal, matchKickoff, newMatch, newRival, stepRival, tickMatch } from './ball-match.js';
import { BALL_WORLD, TRICKS, hitTricks, kickStep, latLonOf, localOf, newTally } from './ball-rules.js';
import { REPLAY, createReplay } from './ball-replay.js';
import { engineSoundOn, engineVolume } from './engine-sound.js';
import { placeOn } from './world-hardware.js';
import { WORLDS } from './worlds.js';

// The ball arena on Ceres (docs/world-drive.md, "The ball arena on Ceres"; ball-arena.js has its
// physics): a closed hall put down level on its own foundation just ahead of the car on every
// drop-in on Ceres, the car starting inside it at the kickoff. Inside, the car's driven by the
// arena's rules, not the Driver's (driver.arena, see updateArena in drive.js): its floor curves up
// into its walls and its walls into its ceiling, and the car drives on all of them, jumps, dodges
// and boosts; the ball and the car share its gravity. A goal in each end wall: the ball all the way
// in is a goal (a burst, a sound, GOAL! and a trick), and it's back to the kickoff. Out and in by
// the chip's buttons (Exit arena, Enter arena), never doors. Its camera stays inside the walls, the
// right way up whatever the car's on, and keeps the ball in view (the ball cam, Y or the chip's
// button; ball-arena.js's stepCamera). The ball's made in Blender
// (scripts/blender/ceres-ball.py, packed to rides/ceres-ball.glb). Nothing here talks to the
// Worker. The longest kick is kept in this browser.
//
// Inside, it's a match (ball-match.js; since 2026-12-21): you against a rival car that drives
// itself, three minutes, a countdown before each kickoff (the cars held), the score and the clock
// on the chip, the result and a rematch at the end. You score in the teal goal ahead, the rival
// (amber) in the amber one behind. The chip's Rival switch turns it off for free play, as it was
// (kept in this browser). Leaving the arena ends the match; coming in starts one.

export const BALL_FILE = 'rides/ceres-ball.glb';
const RIVAL_FILE = 'rides/ceres-rival.glb';
const KEY = 'world-drive.ball-longest';
const CAM_KEY = 'world-drive.ball-cam';
const RIVAL_KEY = 'world-drive.ball-rival';
// Where the car starts: this far behind the ball, facing it.
const KICKOFF_BACK = 40;
// Put down outside by Exit arena: this far out from a long side, facing away.
const OUT = Math.ceil( HALL.out ) + 8;
// How fast (1/s) the car's model turns after the car (a landing's snap onto its wheels eased).
const POSE_EASE = 24;
const _v = new Vector3();
const _w = new Vector3();
const _m = new Matrix4();
const _q = new Quaternion();
const _qp = new Quaternion();
const _x = new Vector3();
const _y = new Vector3();
const _z = new Vector3();

const loading = new Map();
function loadModel( file ) {

	if ( ! loading.has( file ) ) loading.set( file, new GLTFLoader().setMeshoptDecoder( MeshoptDecoder )
		.loadAsync( new URL( `/${ file }`, document.baseURI ).href )
		.then( gltf => {

			// (Not something a car's rays stand on.)
			gltf.scene.traverse( o => { o.raycast = () => {}; } );
			return gltf.scene;

		} )
		.catch( error => {

			loading.delete( file );
			throw error;

		} ) );
	return loading.get( file );

}

function saved() {

	try {

		return Number( localStorage.getItem( KEY ) ) || 0;

	} catch {

		return 0;

	}

}

function save( metres ) {

	try {

		localStorage.setItem( KEY, String( Math.round( metres ) ) );

	} catch {}

}

function camSaved() {

	try {

		return localStorage.getItem( CAM_KEY ) !== 'off';

	} catch {

		return true;

	}

}

function rivalSaved() {

	try {

		return localStorage.getItem( RIVAL_KEY ) !== 'off';

	} catch {

		return true;

	}

}

// The arena's frame (x right, y ahead, z up) in its group's (y up, -z ahead).
const toGroup = ( p, out = _v ) => out.set( p[ 0 ], p[ 2 ], - p[ 1 ] );
// (And back: a way in the group's frame, in the arena's.)
const fromGroup = v => [ v.x, - v.z, v.y ];

// app: bodyOf( id ), driver, root (#drive-ui), toast( text, ms ), stats, busy() (a challenge's run:
// no arena then).
export function createBallRoll( { bodyOf, driver, root, toast = () => {}, stats = null, busy = () => false, onBest = () => {} } ) {

	let world = null;
	let body = null;
	// The arena where it's been put: { lat, lon (its middle), heading (degrees: its ahead), floor
	// (its floor's height over the world's datum), low (the lowest ground under it) }, and what's
	// drawn of it ({ group, colliders }).
	let arena = null;
	let built = null;
	// The car inside (ball-arena.js' car), and whether it's in.
	let car = null;
	let inside = false;
	// The ball (ball-arena.js' ball).
	let ball = null;
	let cam = camSaved();
	// A goal just scored: { end, at (tally.time) } until the kickoff.
	let scored = null;
	let goals = 0;
	let burst = null;
	let tally = newTally( saved() );
	// What's drawn of the ball: { group, spinner, stand, shadow }.
	let drawn = null;
	// Its spin while it's off everything: the axis (the group's frame) and the rate (rad/s).
	const spin = { axis: new Vector3( 1, 0, 0 ), rate: 0 };
	// The camera, in the arena's frame (ball-arena.js's), and the car's model's turn as it's shown
	// (the arena's group's frame; null: as the car is).
	let view = newCamera();
	let shown = null;
	// A new place dropped into: the arena's put ahead of the car again.
	let fresh = true;
	let hint = true;
	// The match inside (ball-match.js; null: free play, or outside), the rival's car in it and
	// what's drawn of that ({ group, shadow, turn }), and whether there's a rival at all (the
	// chip's switch). `bannerOff`: when (tally.time) the banner's taken down; `counted`: the
	// countdown's number as it's up.
	// The boost pads on the floor (ball-arena.js's: each back a while after it's taken; all back
	// at a kickoff), and what's drawn of them.
	let pads = newPads();
	let padsDrawn = null;
	let match = null;
	let rival = null;
	let rivalDrawn = null;
	let rivalOn = rivalSaved();
	let bannerOff = null;
	let counted = null;
	// The matches won in a row (the rival's a little better after each); the hits' sparks, trail and
	// landing ring (ball-fx.js), where the ball comes down as last worked out, and when; whether the
	// car was boosting the frame before.
	let streak = 0;
	// When "SAVE!" or "On target!" was last said (the tally's clock).
	let said = - Infinity;
	let fx = null;
	let fall = null;
	let fallAt = - 1;
	let boosted = false;
	// The arena's walls the car hits outside it (main.js adds this to what the Driver raycasts).
	const colliders = new Group();
	colliders.name = 'ball-arena-colliders';
	const hud = makeHud( root, { cam: () => setCam( ! cam ), door: () => ( inside ? leave() : enter() ), help: () => hud.help( document.body.classList.contains( 'touch' ), rivalOn, true ), rival: () => setRival( ! rivalOn ) } );

	// The Driver hands the car to these while it's inside (see updateArena in drive.js).
	const hooks = {
		on: false,
		// (Its ice: the tyres leave cuts, not tracks in Ceres's dust.)
		surface: { trackLife: 25, skid: true },
		keys: [ 'KeyB', 'KeyQ', 'KeyE', 'KeyX' ],
		drive,
		camera: placeCamera,
		reset() {

			if ( ! inside ) return;
			// (Its tank as it was: R isn't a way to fill it.)
			const { tank } = car;
			car = startCar();
			car.tank = tank;
			hud.flash( 'Back to the kickoff spot' );

		},
	};
	// The light in the ball's seams: white at the kickoff, then whoever's touched it last's.
	const glow = GLOW.clone();
	const glowTo = GLOW.clone();
	let shavings = null;
	// Your goal, seen again before the kickoff (ball-replay.js): what's kept of the play, and the
	// frame of it showing (null: the play itself).
	const replay = createReplay();
	let again = null;
	let skipped = false;
	let crowd = null;
	driver.arena = hooks;
	driver.focusOn = false;

	function setCam( on ) {

		cam = on;
		try {

			localStorage.setItem( CAM_KEY, on ? 'on' : 'off' );

		} catch {}
		hud.flash( on ? 'Ball cam on' : 'Ball cam off' );

	}

	// The rival on (a match starts) or off (free play: the ball and the goals, no clock).
	function setRival( on ) {

		rivalOn = on;
		try {

			localStorage.setItem( RIVAL_KEY, on ? 'on' : 'off' );

		} catch {}
		if ( ! inside ) return;
		if ( on ) startMatch();
		else {

			endMatch();
			hud.flash( 'Free play: no rival' );

		}

	}

	// A new match: the score at nil, the ball and both cars on their spots, the countdown on.
	function startMatch() {

		match = newMatch( streak );
		rival = newRival();
		scored = null;
		endReplay();
		ball = kickoff( KICKOFF_BACK ).ball;
		tally.kick = null;
		if ( drawn ) drawn.group.visible = true;
		car = startCar();
		pads = newPads();
		counted = null;
		bannerOff = null;
		hud.goalDone();

	}

	function endMatch() {

		if ( ! match ) return;
		match = null;
		rival = null;
		counted = null;
		if ( ! scored ) {

			bannerOff = null;
			hud.goalDone();

		}

	}

	// The match's clock, a frame on (not through a goal's celebration), and what it brings.
	function runMatch( dt ) {

		if ( ! match || scored ) return;
		const what = tickMatch( match, dt );
		if ( match.phase === 'ready' ) {

			const n = Math.ceil( match.t );
			if ( n !== counted ) {

				counted = n;
				bannerOff = null;
				hud.banner( String( n ), match.you + match.rival ? 'Kickoff' : streak ? `${ streak } in a row: the rival's faster now` : 'Score in the teal goal ahead', GOAL_COLOURS[ 0 ] );
				beep( false );

			}

		}
		if ( what === 'go' ) {

			counted = null;
			hud.banner( 'GO!', '', GOAL_COLOURS[ 0 ] );
			bannerOff = tally.time + 0.7;
			beep( true );

		} else if ( what === 'extra' ) {

			hud.banner( 'LEVEL!', 'Next goal wins', 0xffffff );
			bannerOff = tally.time + 1.8;
			beep( true );

		} else if ( what === 'over' ) result();
		else if ( what === 'again' ) startMatch();

	}

	// The match is over: who won, up until the rematch; a win's paid (as a goal's points are).
	function result() {

		const won = match.winner === 'you';
		streak = won ? streak + 1 : 0;
		if ( won ) onBest( 'ball-streak', streak );
		hud.banner( won ? 'YOU WIN!' : 'RIVAL WINS', `${ match.you } – ${ match.rival }${ streak > 1 ? ` · ${ streak } in a row` : '' }${ won ? ` · +${ MATCH.win.toLocaleString( 'en' ) }` : '' } · rematch coming`, GOAL_COLOURS[ won ? 0 : 1 ] );
		bannerOff = tally.time + MATCH.over - 0.4;
		if ( won ) {

			goalSound( 1 );
			driver.payTricks?.( [ { name: TRICKS.goal, points: MATCH.win } ] );

		}

	}

	// Y: the ball cam on or off, inside.
	addEventListener( 'keydown', event => {

		if ( event.code !== 'KeyY' || event.repeat || event.ctrlKey || event.metaKey || event.altKey ) return;
		if ( /^(INPUT|TEXTAREA|SELECT)$/.test( event.target?.tagName ?? '' ) || event.target?.isContentEditable ) return;
		if ( ! inside ) return;
		setCam( ! cam );

	} );

	function setWorld( id ) {

		if ( id === world ) return;
		remove();
		crowd?.stop();
		crowd = null;
		world = id;
		fresh = true;

	}

	const radius = () => WORLDS[ BALL_WORLD ].radius;

	// The car's own size, for the ball (ball-arena.js' hit): a capsule along it.
	function carSize() {

		const length = driver.length ?? 4;
		const height = driver.height ?? 1.5;
		const width = driver.width ?? 2;
		const r = Math.min( 1.8, Math.max( 0.7, Math.max( height, width ) * 0.42 ) );
		return { middle: Math.max( r, height * 0.5 ), half: Math.max( 0.3, length / 2 - r ), radius: r };

	}

	function startCar() {

		const fresh = newCar( [ 0, - KICKOFF_BACK, 0 ], 0 );
		fresh.size = carSize();
		// (A third of a tank at every kickoff: the rest is on the floor, the pads.)
		fresh.tank = CAR.start;
		view = newCamera();
		shown = null;
		return fresh;

	}

	// Every frame: car { lat, lon, above } while driving on the world (else null).
	function update( dt, carAt, { paused = false } = {} ) {

		if ( paused ) {

			crowd?.stop();
			crowd = null;
			return;

		}
		dt = Math.min( dt, 0.1 );
		if ( world !== BALL_WORLD || ! carAt || busy() ) {

			if ( inside ) {

				// (A challenge's run, or out of the car: not in the arena any more.)
				inside = false;
				hooks.on = false;
				arenaButtons( false );
				endMatch();

			}
			hud.hide();
			return;

		}
		body = bodyOf( world );
		if ( ! body || body.heightAt( carAt.lat, carAt.lon ) == null ) return;
		if ( fresh || ! arena ) put( carAt );
		if ( ! built ) return;
		// Outside, the ball rolls on by itself (inside, drive steps it with the car).
		if ( ! inside ) {

			tally.time += dt;
			if ( ! scored ) stepBall( ball, dt );
			afterStep();

		}
		if ( bannerOff != null && tally.time > bannerOff ) {

			bannerOff = null;
			hud.goalDone();

		}
		if ( scored && tally.time - scored.at > ( scored.again ? replay.until : GOAL.reset ) ) restart();
		seeAgain();
		hear();
		burst?.step( dt );
		draw( dt );
		if ( inside ) hud.show( { inside, touches: tally.touches, longest: tally.longest, cam, goals, streak, fx: fx?.state ?? null, rival: rivalOn, match: match && { you: match.you, rival: match.rival, clock: clockOf( match ) } } );
		else {

			const { x, y } = arenaOf( carAt.lat, carAt.lon );
			const away = Math.max( 0, Math.hypot( Math.max( 0, Math.abs( x ) - ARENA.width / 2 - HALL.out ), Math.max( 0, Math.abs( y ) - ARENA.length / 2 - HALL.out ) ) );
			hud.show( { inside, away, goals } );

		}

	}

	// A frame inside, from the Driver: the car and the ball stepped together (with their meetings)
	// at 120 a second. Returns the car's pose for the Driver (in its pivot's parent's frame).
	function drive( dt, input ) {

		dt = Math.min( dt, 0.1 );
		if ( ! car || ! built ) return poseOf( startCar() );
		tally.time += dt;
		runMatch( dt );
		// (Through a countdown and a result, both cars are held: nothing pressed.)
		const held = !! match && match.phase !== 'play';
		const steps = Math.max( 1, Math.ceil( dt * 120 ) );
		const h = dt / steps;
		let best = null;
		let bestBefore = null;
		for ( let i = 0; i < steps; i ++ ) {

			stepCar( car, held ? {} : input, h );
			if ( rival ) {

				stepRival( rival, ball, scored ? { phase: 'ready' } : match, h );
				if ( bump( car, rival ) > 6 ) popSound( 1 );

			}
			if ( car.pop ) {

				popSound( car.pop );
				car.pop = 0;

			}
			const pad = stepPads( pads, car, h );
			if ( pad ) padSound( pad.big );
			if ( scored ) continue;
			stepBall( ball, h );
			const before = { p: ball.p, v: ball.v };
			// (Your aim's helped a little; in free play toward either goal.)
			const met = hit( ball, car, { assist: ASSIST, end: match ? 1 : 0 } );
			if ( met && met.speed > ( best?.speed ?? 0 ) ) {

				best = met;
				bestBefore = before;

			}
			const theirs = rival && hit( ball, rival );
			if ( theirs?.speed > 3 ) struck( theirs, false );

		}
		if ( ball.knock > 7 ) play( on => wallSound( on, ball.knock ) );
		ball.knock = 0;
		if ( best ) touched( best, bestBefore );
		if ( car.boosting && ! boosted ) driver.jolt?.( 1.6, 0 );
		boosted = car.boosting;
		if ( ! scored && ! held ) replay.keep( tally.time, { ball, car, rival } );
		afterStep( !! best && best.speed >= 1 );
		// (Skipped with a jump pressed afresh in it.)
		if ( ! input.jump ) skipped = false;
		else if ( again && ! skipped ) {

			restart();
			return poseOf( car );

		} else skipped = true;
		return poseOf( again?.car ?? car, dt );

	}

	// After a step: a goal, and a kick's length.
	function afterStep( hitNow = false ) {

		const end = scored || match?.phase === 'over' ? 0 : goalIn( ball );
		if ( end ) goal( end );
		const kicked = kickStep( tally, ballFlat(), hitNow );
		if ( kicked != null && kicked >= tally.longest && kicked > 20 ) {

			save( tally.longest );
			onBest( 'ball-kick', Math.round( tally.longest ) );
			// (Not over a save's or a shot's word, said this moment.)
			if ( tally.time - said > 1.5 ) hud.flash( `Longest kick: ${ Math.round( kicked ) } m!` );

		}

	}

	// (The ball as ball-rules' tally wants it.)
	const ballFlat = () => ( { x: ball.p[ 0 ], y: ball.p[ 1 ], z: ball.p[ 2 ], vx: ball.v[ 0 ], vy: ball.v[ 1 ], vz: ball.v[ 2 ], grounded: ball.grounded } );

	function touched( met, before ) {

		if ( met.speed > 2 ) struck( met, true );
		// A shot the ball will go in from by itself, or one stopped on its way into your own goal.
		const goes = match && met.speed > 2 ? headedFor( ball ) : 0;
		const word = ! match || met.speed <= 2 ? null : goes !== - 1 && headedFor( before ) === - 1 ? 'SAVE!' : goes === 1 && headedFor( before ) !== 1 ? 'On target!' : null;
		if ( word ) {

			hud.flash( word );
			said = tally.time;

		}
		const tricks = hitTricks( tally, met, ! car.grounded, ball.p[ 2 ] - BALL.radius );
		if ( ! tricks.length ) return;
		driver.payTricks?.( tricks );
		stats?.add?.( 'ball', tricks[ 0 ].name === 'Big kick' ? 'kick' : 'hit' );
		if ( ! word && tricks[ 0 ].points > 100 ) hud.flash( `${ tricks[ 0 ].name }! +${ tricks[ 0 ].points }` );

	}

	// A car on the ball: heard, seen, and (yours) felt: the view kicked, a phone buzzed.
	function struck( met, mine ) {

		if ( tally.time - ( struck.at?.[ mine ] ?? - 1 ) < 0.09 ) return;
		( struck.at ??= {} )[ mine ] = tally.time;
		glowTo.setHex( GOAL_COLOURS[ mine ? 0 : 1 ] ).multiplyScalar( 2.4 );
		fx?.hit( toGroup( met.at, new Vector3() ), met.speed, GOAL_COLOURS[ mine ? 0 : 1 ] );
		play( on => hitSound( on, met.speed, mine ) );
		if ( ! mine ) return;
		const power = Math.min( 1, met.speed / 45 );
		if ( power < 0.12 ) return;
		driver.jolt?.( - 1 - power * 3.5, 0 );
		if ( driver.motion && document.body.classList.contains( 'touch' ) ) navigator.vibrate?.( Math.round( 12 + power * 38 ) );

	}

	// The car's pose for the Driver: its pivot's place and turn in the pivot's parent's frame (its
	// model faces -Z, its right +X, its up +Y).
	function poseOf( it, dt = null ) {

		const { group } = built;
		group.updateMatrixWorld();
		// (As it's shown: flipping over in a dodge.)
		const { f, u, p } = flipped( it );
		const right = vec.cross( f, u );
		_m.makeBasis( toGroup( right, _x ), toGroup( u, _y ), toGroup( vec.scale( f, - 1 ), _z ) );
		_q.setFromRotationMatrix( _m );
		// (The model turns after the car, quickly: landing, it's eased onto its wheels, not snapped.)
		if ( shown && dt != null ) _q.copy( shown.slerp( _q, 1 - Math.exp( - dt * ( it.settle > 0 ? POSE_EASE * 0.4 : POSE_EASE ) ) ) );
		else shown = _q.clone();
		group.getWorldQuaternion( _qp );
		_q.premultiply( _qp );
		// (As it's turned now, none of it through the floor or a wall: moved in by what would be.)
		_m.makeRotationFromQuaternion( shown );
		const nose = fromGroup( _v.setFromMatrixColumn( _m, 2 ).negate() );
		const roof = fromGroup( _v.setFromMatrixColumn( _m, 1 ) );
		const position = group.localToWorld( toGroup( vec.add( p, clearOf( p, nose, roof, it.size ) ), new Vector3() ) );
		const parent = driver.entry?.pivot?.parent;
		if ( parent ) {

			parent.updateWorldMatrix( true, false );
			parent.worldToLocal( position );
			_q.premultiply( parent.getWorldQuaternion( _qp ).invert() );

		}
		return { position, quaternion: _q.clone(), speed: vec.dot( it.v, it.f ), vy: it.v[ 2 ], grounded: it.grounded, boosting: it.boosting, scrub: 0.18 + 0.82 * scrubOf( it ), tank: ( it.tank ?? CAR.tank ) / CAR.tank };

	}

	// The camera inside (ball-arena.js's stepCamera: behind the car on the line from the ball through
	// it with the ball cam, always the right way up, never out through the walls), put in the world.
	function placeCamera( dt, camera ) {

		if ( ! car || ! built ) return;
		const { eye, look, up: camUp } = again ? besideGoal( dt ) : stepCamera( view, car, cam && ball && ! scored ? ball.p : null, Math.min( dt, 0.1 ) );
		const { group } = built;
		group.updateMatrixWorld();
		const parent = camera.parent;
		camera.position.copy( group.localToWorld( toGroup( eye, _v ) ) );
		if ( parent ) parent.worldToLocal( camera.position );
		group.getWorldQuaternion( _q );
		camera.up.copy( toGroup( camUp, _w ) ).applyQuaternion( _q );
		if ( parent ) camera.up.applyQuaternion( parent.getWorldQuaternion( _qp ).invert() );
		const at = group.localToWorld( toGroup( look, _v ) );
		if ( parent ) parent.worldToLocal( at );
		camera.lookAt( at );

	}

	// The replay's camera: up in a corner by the goal it went in, on the side the ball came from,
	// turning after the ball.
	const beside = { look: null };
	function besideGoal( dt ) {

		const { end } = scored;
		const at = again.ball.p;
		beside.side ??= replay.at( REPLAY.after + 0.01 )?.ball.p[ 0 ] < 0 ? - 1 : 1;
		beside.look = beside.look ? vec.add( beside.look, vec.scale( vec.sub( at, beside.look ), 1 - Math.exp( - dt * 7 ) ) ) : [ ...at ];
		return { eye: [ beside.side * ( GOAL.width / 2 + 12 ), end * ( LINE - 44 ), 9 ], look: beside.look, up: [ 0, 0, 1 ] };

	}

	function camRoll() {

		const { camera } = driver;
		camera.updateMatrixWorld();
		_v.setFromMatrixColumn( camera.matrixWorld, 0 ).normalize();
		built.group.getWorldQuaternion( _q );
		_w.set( 0, 1, 0 ).applyQuaternion( _q );
		return Math.asin( Math.min( 1, Math.abs( _v.dot( _w ) ) ) ) * 180 / Math.PI;

	}

	// --- in and out ---

	// Into the arena, at the kickoff spot (the ball where it is).
	function enter() {

		if ( ! built || inside || busy() || ! driver.active ) return;
		if ( driver.aircraft?.on ) {

			hud.flash( 'Land first' );
			return;

		}
		inside = true;
		hooks.on = true;
		car = startCar();
		arenaButtons( true );
		if ( rivalOn ) startMatch();
		// The first time in: the controls, on a card.
		if ( hint ) {

			hint = false;
			hud.help( document.body.classList.contains( 'touch' ), rivalOn );

		}

	}

	// Out beside a long side (the right, or the left if there's no ground there), facing away.
	function leave() {

		if ( ! inside || ! car ) return;
		if ( scored ) restart();
		inside = false;
		hooks.on = false;
		arenaButtons( false );
		hud.helpDone();
		const turn = arena.heading * Math.PI / 180;
		for ( const side of [ 1, - 1 ] ) {

			const dx = side * ( ARENA.width / 2 + OUT ) - car.p[ 0 ];
			const dy = - car.p[ 1 ];
			const de = dx * Math.cos( turn ) + dy * Math.sin( turn );
			const dn = - dx * Math.sin( turn ) + dy * Math.cos( turn );
			if ( driver.moveBy?.( de, dn, ( arena.heading + side * 90 + 360 ) % 360 ) ) {

				driver.speed = 0;
				driver.leaveArena?.();
				driver.pose?.();
				hud.flash( 'Out of the arena' );
				endMatch();
				return;

			}

		}
		// (Nowhere to put it: back in.)
		inside = true;
		hooks.on = true;
		arenaButtons( true );

	}

	// The HUD's Space buttons read JUMP (on a touch screen HOP, on a computer DRIFT), and the BOOST
	// button's there.
	let slideButton = null;
	function arenaButtons( on ) {

		document.body.classList.toggle( 'ball-arena', on );
		// SLIDE, on a touch screen (X on a keyboard): held, the power slide. Ours, so made here the
		// first time; it holds X down like the HUD's own buttons hold their keys.
		const touch = document.querySelector( '.dhud-touch' );
		if ( on && touch && ! slideButton?.isConnected ) {

			slideButton = document.createElement( 'button' );
			slideButton.className = 'ball-slide';
			slideButton.textContent = 'SLIDE';
			const up = event => {

				if ( ! slideButton.classList.contains( 'down' ) ) return;
				slideButton.classList.remove( 'down' );
				driver.release( 'KeyX' );
				event.preventDefault();

			};
			slideButton.addEventListener( 'pointerdown', event => {

				event.preventDefault();
				try {

					slideButton.setPointerCapture( event.pointerId );

				} catch {}
				slideButton.classList.add( 'down' );
				driver.press( 'KeyX' );

			} );
			for ( const name of [ 'pointerup', 'pointercancel', 'lostpointercapture' ] ) slideButton.addEventListener( name, up );
			slideButton.addEventListener( 'contextmenu', event => event.preventDefault() );
			touch.append( slideButton );

		}
		if ( ! on && slideButton?.classList.contains( 'down' ) ) {

			slideButton.classList.remove( 'down' );
			driver.release( 'KeyX' );

		}
		for ( const [ selector, was ] of [ [ '.dhud-touch .drift', 'HOP' ], [ '.dhud-drift-hold', 'DRIFT ' ] ] ) {

			const button = document.querySelector( selector );
			if ( button?.firstChild?.nodeType === 3 ) button.firstChild.textContent = on ? ( was.endsWith( ' ' ) ? 'JUMP ' : 'JUMP' ) : was;

		}

	}

	// --- goals ---

	// The ball's all the way into the goal at `end`: it bursts, the goal's paid as a trick, and in
	// GOAL.reset s it's back to the kickoff.
	function goal( end ) {

		scored = { end, at: tally.time, again: false };
		// (In a match, the goal behind you is the rival's: nothing for it.)
		const by = match ? matchGoal( match, end ).by : 'you';
		if ( by === 'you' ) goals ++;
		tally.kick = null;
		const colour = end > 0 ? GOAL_COLOURS[ 0 ] : GOAL_COLOURS[ 1 ];
		const pace = Math.round( vec.length( ball.v ) * 3.6 );
		burst?.remove();
		burst = ballBurst( built.group, toGroup( ball.p, new Vector3() ), ball.p[ 2 ], colour );
		if ( drawn ) drawn.group.visible = false;
		goalSound( end );
		fx?.clear();
		// (The cars near it are thrown back.)
		if ( inside && car ) blast( car, ball.p );
		if ( rival ) blast( rival, ball.p );
		if ( inside ) driver.jolt?.( 5, 0 );
		const paid = `+${ GOAL.points.toLocaleString( 'en' ) }`;
		if ( by === 'you' ) {

			driver.payTricks?.( [ { name: TRICKS.goal, points: GOAL.points } ] );
			stats?.add?.( 'ball', 'goal' );

		}
		built.hall.cheer( end > 0 ? 0 : 1, 1, by === 'you' ? 'GOAL!' : 'RIVAL SCORES' );
		if ( match ) hud.banner( by === 'you' ? 'GOAL!' : 'RIVAL SCORES', `You ${ match.you } – ${ match.rival } Rival${ by === 'you' ? ` · ${ pace } km/h · ${ paid }` : '' }`, colour );
		else hud.banner( 'GOAL!', `${ goals === 1 ? '1 goal' : `${ goals } goals` } · ${ pace } km/h · ${ paid }`, colour );
		bannerOff = tally.time + 2.4;
		counted = null;
		// (Before the ball's stopped: it's seen going in again.)
		scored.again = by === 'you' && inside && !! driver.motion && replay.worth;
		ball.v = [ 0, 0, 0 ];

	}

	// The goal seen again: which frame of it, and the ball in once more at its end.
	function seeAgain() {

		if ( ! scored?.again ) {

			again = null;
			return;

		}
		const was = again;
		again = replay.at( tally.time - scored.at );
		if ( ! again ) return;
		if ( ! was ) {

			hud.banner( 'REPLAY', document.body.classList.contains( 'touch' ) ? 'JUMP to skip' : 'Space to skip', 0xffffff );
			hud.replaying( true );
			bannerOff = null;
			shown = null;
			fx?.clear();
			if ( drawn ) drawn.group.visible = true;

		}
		if ( again.done && ! was?.done ) {

			burst?.remove();
			burst = ballBurst( built.group, toGroup( again.ball.p, new Vector3() ), again.ball.p[ 2 ], GOAL_COLOURS[ scored.end > 0 ? 0 : 1 ] );
			built.hall.cheer( scored.end > 0 ? 0 : 1, 1 );
			if ( drawn ) drawn.group.visible = false;

		}

	}

	function endReplay() {

		again = null;
		Object.assign( beside, { look: null, side: null } );
		hud.replaying( false );
		replay.clear();

	}

	// The crowd, heard while the car's in (as loud as the ride's sounds are set, and off with them).
	function hear() {

		if ( ! inside || ! engineSoundOn() ) {

			crowd?.stop();
			crowd = null;
			return;

		}
		play( on => {

			crowd ??= crowdSound( on );
			crowd.heard( built.hall.loud, engineVolume() );

		} );

	}

	// The kickoff: the ball in the middle, dropped from a little way up, and the car (inside) back on
	// its spot.
	function restart() {

		scored = null;
		endReplay();
		ball = kickoff( KICKOFF_BACK ).ball;
		glowTo.copy( GLOW );
		pads = newPads();
		fx?.clear();
		if ( inside ) {

			car = startCar();

		}
		if ( drawn ) drawn.group.visible = true;
		if ( ! match ) {

			hud.flash( 'Kickoff!' );
			return;

		}
		rival = newRival();
		// (The goal that ended it, after time: the result now. Else a short countdown.)
		if ( match.phase === 'over' ) result();
		else matchKickoff( match );

	}

	// --- where it goes ---

	// A place (degrees) in the arena's frame (x, y m), roughly (along the ground).
	function arenaOf( lat, lon ) {

		const { x: e, y: n } = localOf( arena, radius(), lat, lon );
		const turn = arena.heading * Math.PI / 180;
		return { x: e * Math.cos( turn ) - n * Math.sin( turn ), y: e * Math.sin( turn ) + n * Math.cos( turn ) };

	}

	// And back: (x, y m) in its frame, to degrees.
	function latLonAt( x, y, around = arena ) {

		const turn = around.heading * Math.PI / 180;
		return latLonOf( around, radius(), x * Math.cos( turn ) + y * Math.sin( turn ), - x * Math.sin( turn ) + y * Math.cos( turn ) );

	}

	// Put down with its kickoff spot where the car is, ahead the way it faces, its floor level with
	// the highest ground under it; the car in it.
	function put( carAt ) {

		fresh = false;
		const heading = driver.heading ?? 0;
		const near = { lat: carAt.lat, lon: carAt.lon, heading };
		const [ lat, lon ] = latLonAt( 0, KICKOFF_BACK, near );
		const middle = { lat, lon, heading };
		let high = - Infinity;
		let low = Infinity;
		const reach = ARENA.length / 2 + HALL.out;
		const wide = ARENA.width / 2 + HALL.out;
		for ( let x = - wide; x <= wide + 0.1; x += wide / 9 ) {

			for ( let y = - reach; y <= reach + 0.1; y += reach / 10 ) {

				const ground = body.heightAt( ...latLonAt( x, y, middle ) );
				if ( ground == null ) continue;
				high = Math.max( high, ground );
				low = Math.min( low, ground );

			}

		}
		if ( ! Number.isFinite( high ) ) return;
		arena = { lat, lon, heading, floor: high + 0.3, low };
		ball = kickoff( KICKOFF_BACK ).ball;
		tally.kick = null;
		scored = null;
		goals = 0;
		build();
		inside = false;
		enter();

	}

	// --- drawing ---

	function build() {

		removeBuilt();
		const hall = arenaShape( arena.floor - arena.low + 4 );
		const { group } = hall;
		group.name = 'ball-arena';
		const lift = arena.floor - ( body.heightAt( arena.lat, arena.lon ) ?? arena.floor );
		placeOn( body, group, arena.lat, arena.lon, arena.heading, lift );
		body.group.add( group );
		// Outside, the car meets a box round all of it (its foundation too).
		const below = arena.floor - arena.low + 4;
		const shell = new Mesh( new BoxGeometry( ARENA.width + HALL.out * 2, ARENA.height + below, ARENA.length + HALL.out * 2 ), hiddenLook );
		shell.position.y = ( ARENA.height - below ) / 2;
		const walls = new Group();
		walls.add( shell );
		placeOn( body, walls, arena.lat, arena.lon, arena.heading, lift );
		colliders.add( walls );
		body.group.add( colliders );
		built = { group, walls, hall };
		buildBall();
		fx = createBallFx( group );
		padsDrawn = dressPads();
		group.add( padsDrawn.group );
		rivalDrawn = rivalShape();
		group.add( rivalDrawn.group );
		shavings = createShavings( sparkPicture() );
		group.add( shavings.points );

	}

	function removeBuilt() {

		if ( ! built ) return;
		built.hall.dispose();
		for ( const object of [ built.group, built.walls ] ) {

			object.removeFromParent();
			object.traverse( child => {

				child.geometry?.dispose();
				if ( child.isInstancedMesh ) child.dispose();
				if ( child.material && ! child.material.userData.shared ) {

					child.material.map?.dispose();
					child.material.alphaMap?.dispose();
					child.material.dispose();

				}

			} );

		}
		colliders.removeFromParent();
		built = null;
		drawn = null;
		fx = null;
		padsDrawn = null;
		shavings = null;
		rivalDrawn = null;

	}

	function buildBall() {

		const group = new Group();
		group.name = 'ceres-ball';
		const spinner = new Group();
		// A plain sphere until the Blender model's here.
		const stand = new Mesh( new SphereGeometry( BALL.radius, 32, 20 ), new MeshStandardMaterial( { color: 0xe7eef3, roughness: 0.45 } ) );
		stand.raycast = () => {};
		spinner.add( stand );
		group.add( spinner );
		built.group.add( group );
		drawn = { group, spinner, stand };
		loadModel( BALL_FILE ).then( scene => {

			if ( drawn?.group !== group ) return;
			stand.geometry.dispose();
			stand.material.dispose();
			spinner.remove( stand );
			const model = scene.clone();
			dressBall( model, glow );
			spinner.add( model );

		} ).catch( () => {} );

	}

	// How hard a car's tyres cut across the ice (0..1): how fast it goes sideways, on its wheels.
	function scrubOf( it ) {

		if ( ! it.grounded ) return 0;
		const across = Math.abs( vec.dot( it.v, vec.cross( it.f, it.u ) ) );
		return Math.min( 1, Math.max( 0, across - 1.5 ) / 9 );

	}

	// The ice they throw up doing it.
	function shave( it, dt ) {

		const scrub = scrubOf( it );
		if ( scrub > 0.12 ) shavings?.throwUp( toGroup( vec.sub( it.p, vec.scale( it.f, 1.4 ) ), new Vector3() ), toGroup( it.v, _v ), scrub, dt );

	}

	// A car as the ice's shade of it wants it.
	const shadeOf = it => ( { at: toGroup( it.p, new Vector3() ), way: toGroup( it.f, new Vector3() ), up: toGroup( it.u, new Vector3() ), half: it.size ? it.size.half + it.size.radius : 2.6 } );

	// The rival's car where it is, turned as it is (its model eased after it, as yours is).
	function drawRival( dt ) {

		if ( ! rivalDrawn ) return;
		const { group } = rivalDrawn;
		group.visible = inside && !! rival;
		if ( ! group.visible ) {

			rivalDrawn.turned = false;
			return;

		}
		const it = again?.rival ?? rival;
		const right = vec.cross( it.f, it.u );
		_m.makeBasis( toGroup( right, _x ), toGroup( it.u, _y ), toGroup( vec.scale( it.f, - 1 ), _z ) );
		_q.setFromRotationMatrix( _m );
		if ( rivalDrawn.turned ) group.quaternion.slerp( _q, 1 - Math.exp( - dt * POSE_EASE ) );
		else group.quaternion.copy( _q );
		rivalDrawn.turned = true;
		toGroup( vec.add( it.p, clearOf( it.p, it.f, it.u ) ), group.position );
		const pace = vec.dot( it.v, it.f );
		for ( const wheel of rivalDrawn.wheels ) wheel.spin.rotation.x -= pace / wheel.radius * dt;
		shave( it, dt );

	}

	function draw( dt ) {

		drawRival( dt );
		padsDrawn?.step( i => ! ( pads[ i ].wait > 0 ), tally.time, dt );
		if ( inside && car ) shave( again?.car ?? car, dt );
		shavings?.step( dt );
		glow.lerp( glowTo, 1 - Math.exp( - dt * 8 ) );
		if ( ! drawn || ! ball ) return;
		const { group, spinner } = drawn;
		// (In a replay, the ball as it was.)
		const it = again?.ball ?? ball;
		toGroup( it.p, group.position );
		// (The crowd's up on its feet for the last ten seconds, and when the ball's near a goal.)
		const last = match?.phase === 'play' && match.left < 10 ? 0.5 : 0;
		const close = ball && ! scored ? Math.max( 0, Math.abs( ball.p[ 1 ] ) - LINE * 0.72 ) / LINE : 0;
		built.hall.update( dt, {
			ball: ball && ( ! scored || ( again && ! again.done ) ) && drawn ? drawn.group.position : null,
			ballSize: BALL.radius,
			car: inside && car ? toGroup( ( again?.car ?? car ).p, _x ) : null,
			cars: [ inside && car ? shadeOf( again?.car ?? car ) : null, inside && rival ? shadeOf( again?.rival ?? rival ) : null ],
			match: match ? { you: match.you, rival: match.rival, clock: clockOf( match ) } : { you: goals, rival: null, clock: '', kick: Math.round( tally.longest ) },
			tense: Math.max( last, Math.min( 0.5, close * 1.6 ) ),
		} );
		// (Where it lands: worked out ten times a second, not every frame.)
		if ( ! inside || scored ) fall = null;
		else if ( tally.time - fallAt > 0.1 || tally.time < fallAt ) {

			fallAt = tally.time;
			fall = landing( ball );

		} else if ( fall ) fall.wait = Math.max( 0, fall.wait - dt );
		fx?.step( dt, inside && ( ! scored || ( again && ! again.done ) ) ? { at: group.position, speed: vec.length( it.v ) } : null, fall && { x: fall.x, z: - fall.y, wait: fall.wait }, driver.camera );
		// Rolling on whatever it's against (the floor, a wall, the ceiling): turned about the axis
		// across its way there; off everything, spinning on as it was.
		if ( depth( it.p ) < BALL.radius + 0.3 ) {

			const n = inward( it.p );
			const along = vec.sub( it.v, vec.scale( n, vec.dot( it.v, n ) ) );
			const speed = vec.length( along );
			if ( speed > 0.01 ) {

				toGroup( vec.unit( vec.cross( n, along ) ), spin.axis );
				spin.rate = speed / BALL.radius;

			} else spin.rate = 0;

		}
		if ( spin.rate > 0 ) spinner.quaternion.premultiply( _q.setFromAxisAngle( spin.axis, spin.rate * dt ) );

	}

	function remove() {

		if ( inside ) {

			inside = false;
			hooks.on = false;
			arenaButtons( false );

		}
		scored = null;
		endReplay();
		goals = 0;
		match = null;
		rival = null;
		bannerOff = null;
		burst?.remove();
		burst = null;
		removeBuilt();
		arena = null;
		ball = null;
		car = null;
		hud.hide();

	}

	return {
		setWorld,
		update,
		colliders,
		// (No other gravity for the Driver: inside, the arena's rules drive it.)
		gravity: () => null,
		setCam,
		setRival,
		// In and out (the chip's buttons; G inside, see main.js).
		enter,
		leave,
		inArena: () => inside,
		// Whether a place (degrees) is in the arena: finds.js leaves out a Discovery's beacon there.
		covers( lat, lon ) {

			if ( ! arena || world !== BALL_WORLD ) return false;
			const { x, y } = arenaOf( lat, lon );
			return Math.abs( x ) < ARENA.width / 2 + HALL.out + 5 && Math.abs( y ) < ARENA.length / 2 + HALL.out + 5;

		},
		// A drop-in somewhere new: the arena's put ahead of the car there.
		dropping() {

			fresh = true;

		},
		// The tests.
		get state() {

			return {
				ball: ball && { p: [ ...ball.p ], v: [ ...ball.v ] }, car: car && { p: [ ...car.p ], v: [ ...car.v ], u: [ ...car.u ], f: [ ...car.f ], grounded: car.grounded },
				arena: arena && { ...arena }, inside, built: !! built?.group.parent, model: !! drawn && ! drawn.stand.parent,
				touches: tally.touches, longest: tally.longest, cam, goals, scored: scored && { ...scored }, replaying: !! again,
				// (How far in from the arena's surface the car is: never below 0.)
				carDepth: car ? depth( car.p ) : null,
				pads: pads.map( pad => ( { x: pad.x, y: pad.y, big: pad.big, wait: pad.wait } ) ), helpUp: hud.helpUp,
				// The match (null: free play) and the rival's car.
				match: match && { ...match, clock: clockOf( match ) }, rivalOn,
				// The matches won in a row; whether the hits' sparks, the trail and the landing ring show.
				streak, fx: fx?.state ?? null,
				rival: rival && { p: [ ...rival.p ], v: [ ...rival.v ], shown: !! rivalDrawn?.group.visible },
				tank: car ? car.tank : null, sliding: !! car?.sliding, jumps: car ? car.jumps : null, dodge: car?.dodge ? { ...car.dodge } : null,
				shownUp: car ? flipped( car ).u : null,
				// The camera, in the arena's frame.
				view: { eye: [ ...view.eye ], look: [ ...view.look ], up: [ ...view.up ] },
				// How far (degrees) the real camera's rolled off level (the arena's): 0, always.
				camRoll: built && driver.camera ? camRoll() : null,
			};

		},
		// The tests: the ball and the car put somewhere in the arena (its frame), going some way.
		place( { ball: b, car: c, rival: r, match: m } = {} ) {

			if ( m && match ) Object.assign( match, m );
			if ( r && rival ) Object.assign( rival, { p: [ ...r.p ], v: [ ...( r.v ?? [ 0, 0, 0 ] ) ] } );

			if ( b && ball ) Object.assign( ball, { p: [ ...b.p ], v: [ ...( b.v ?? [ 0, 0, 0 ] ) ] } );
			if ( c && car ) {

				Object.assign( car, { p: [ ...c.p ], v: [ ...( c.v ?? [ 0, 0, 0 ] ) ], grounded: c.grounded ?? true } );
				if ( c.u ) car.u = [ ...c.u ];
				if ( c.f ) car.f = [ ...c.f ];
				if ( c.tank != null ) car.tank = c.tank;
				view = newCamera();
				shown = null;

			}

		},
	};

}

// --- the arena's look ---

const hiddenLook = new MeshBasicMaterial( { visible: false } );
hiddenLook.userData.shared = true;

// A rounded box's surface (its middle `mid`, half its size `half`, its bends `r` round), in the
// arena's frame, about `step` m between its points: a box's, each point pulled onto the bends.
function roundedBox( mid, half, r, step ) {

	const n = half.map( h => Math.max( 2, Math.ceil( h * 2 / step ) ) );
	const box = new BoxGeometry( half[ 0 ] * 2, half[ 1 ] * 2, half[ 2 ] * 2, n[ 0 ], n[ 1 ], n[ 2 ] ).toNonIndexed();
	const at = box.attributes.position;
	for ( let i = 0; i < at.count; i ++ ) {

		const p = [ at.getX( i ), at.getY( i ), at.getZ( i ) ];
		const q = p.map( ( v, k ) => Math.max( - half[ k ] + r, Math.min( half[ k ] - r, v ) ) );
		const out = vec.unit( vec.sub( p, q ) );
		at.setXYZ( i, q[ 0 ] + out[ 0 ] * r + mid[ 0 ], q[ 1 ] + out[ 1 ] * r + mid[ 1 ], q[ 2 ] + out[ 2 ] * r + mid[ 2 ] );

	}
	box.deleteAttribute( 'uv' );
	return box;

}

// Its triangles sorted into the floor (flat, the bottom), the ramps (the bends up from it), and the
// walls and ceiling. (Where the hall and a goal's box meet, ball-hall.js cuts them, pixel by pixel.)
function sortTriangles( geometry, ramps, walls, floor = null, roof = walls ) {

	const at = geometry.attributes.position;
	for ( let i = 0; i < at.count; i += 3 ) {

		const tri = [ 0, 1, 2 ].map( k => [ at.getX( i + k ), at.getY( i + k ), at.getZ( i + k ) ] );
		const c = tri.reduce( ( s, p ) => vec.add( s, vec.scale( p, 1 / 3 ) ), [ 0, 0, 0 ] );
		const list = floor && Math.max( ...tri.map( p => p[ 2 ] ) ) < 0.01 ? floor : c[ 2 ] < ARENA.curve + 0.5 ? ramps : c[ 2 ] > ARENA.height - 0.5 ? roof : walls;
		for ( const p of tri ) list.push( ...p );

	}

}

// The arena, in its group's frame (y up, its floor's middle at 0, ahead -z), `below` m deep in the
// ground: its own surfaces, as ball-arena.js has them, dressed by ball-hall.js.
function arenaShape( below ) {

	const { width: W, length: L, height: H, curve: r } = ARENA;
	const bends = [];
	const walls = [];
	const goals = [];
	sortTriangles( roundedBox( [ 0, 0, H / 2 ], [ W / 2, L / 2, H / 2 ], r, 3.5 ), bends, walls, [] );
	for ( const end of [ 1, - 1 ] ) sortTriangles( roundedBox( [ 0, end * ( LINE + ( GOAL.deep - GOAL.over ) / 2 ), GOAL.high / 2 ], [ GOAL.width / 2, ( GOAL.deep + GOAL.over ) / 2, GOAL.high / 2 ], GOAL.curve, 1.5 ), goals, goals, [] );
	// (The arena's frame to the group's: x, z, -y.)
	const turned = list => {

		const out = new Float32Array( list.length );
		for ( let i = 0; i < list.length; i += 3 ) out.set( [ list[ i ], list[ i + 2 ], - list[ i + 1 ] ], i );
		return out;

	};
	return createBallHall( { surfaces: { bends: turned( bends ), walls: turned( walls ), goals: turned( goals ) }, below, phone: document.body.classList.contains( 'touch' ) } );

}

// The goals' colours: the one ahead (where the car faced on dropping in) teal, the one behind amber.
const GOAL_COLOURS = TEAMS;
const GLOW = new Color( 0xcfeaff ).multiplyScalar( 1.6 );
// A goal's burst where the ball went in: a flash, a ring of light racing out along the ground,
// and sparks thrown out and falling. Our own: { step( dt ),
// remove() }; it removes itself when it's done.
// At `position` in `parent` (y up), `up` m over the floor.
function ballBurst( parent, position, up, colour ) {

	const group = new Group();
	group.name = 'ball-goal-burst';
	group.position.copy( position );
	parent.add( group );
	const flashLook = new MeshBasicMaterial( { color: 0xffffff, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false } );
	const flash = new Mesh( new SphereGeometry( 1, 24, 12 ), flashLook );
	const ringLook = new MeshBasicMaterial( { color: colour, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false, side: DoubleSide } );
	const ring = new Mesh( new TubeGeometry( new CatmullRomCurve3( Array.from( { length: 48 }, ( _, i ) => new Vector3( Math.cos( i / 48 * Math.PI * 2 ), 0, Math.sin( i / 48 * Math.PI * 2 ) ) ), true ), 96, 0.007, 4, true ), ringLook );
	ring.position.y = - up + 0.4;
	const SPARKS = 420;
	const where = new Float32Array( SPARKS * 3 );
	const speed = [];
	// (A shower of its colour, white and gold.)
	const tint = new Float32Array( SPARKS * 3 );
	const team = new Color( colour ).toArray();
	for ( let i = 0; i < SPARKS; i ++ ) {

		// Out every way, mostly up and outward.
		const a = Math.random() * Math.PI * 2;
		const rise = 0.15 + Math.random() * 0.85;
		const v = 14 + Math.random() * 34;
		tint.set( [ [ 1, 1, 1 ], [ 1, 0.8, 0.25 ], team, team ][ i % 4 ], i * 3 );
		speed.push( Math.cos( a ) * Math.sqrt( 1 - rise * rise ) * v, rise * v, Math.sin( a ) * Math.sqrt( 1 - rise * rise ) * v );

	}
	const sparkGeometry = new BufferGeometry();
	sparkGeometry.setAttribute( 'position', new BufferAttribute( where, 3 ) );
	sparkGeometry.setAttribute( 'color', new BufferAttribute( tint, 3 ) );
	const sparkLook = new PointsMaterial( { vertexColors: true, map: sparkPicture(), size: 1.1, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false } );
	const sparks = new Points( sparkGeometry, sparkLook );
	sparks.frustumCulled = false;
	group.add( flash, ring, sparks );
	group.traverse( o => { o.raycast = () => {}; } );
	let t = 0;
	const LAST = 2.6;
	const step = dt => {

		t += dt;
		const k = Math.min( 1, t / LAST );
		flash.scale.setScalar( 3 + Math.min( 1, t / 0.25 ) * 6 );
		flashLook.opacity = Math.max( 0, 1 - t / 0.35 );
		ring.scale.setScalar( 2 + ( 1 - ( 1 - Math.min( 1, t / 1.6 ) ) ** 2 ) * 70 );
		ringLook.opacity = 0.9 * ( 1 - Math.min( 1, t / 1.6 ) );
		for ( let i = 0; i < SPARKS; i ++ ) {

			where[ i * 3 ] = speed[ i * 3 ] * t;
			where[ i * 3 + 1 ] = speed[ i * 3 + 1 ] * t - 0.5 * 9 * t * t;
			where[ i * 3 + 2 ] = speed[ i * 3 + 2 ] * t;

		}
		sparkGeometry.attributes.position.needsUpdate = true;
		sparkLook.opacity = 1 - k;
		if ( t >= LAST ) remove();

	};
	let gone = false;
	const remove = () => {

		if ( gone ) return;
		gone = true;
		group.removeFromParent();
		group.traverse( o => {

			o.geometry?.dispose();
			o.material?.dispose();

		} );

	};
	return { step: dt => ! gone && step( dt ), remove };

}

let sparkMap = null;
// (A soft round dot, shared by every burst's sparks.)
function sparkPicture() {

	sparkMap ??= Object.assign( blobPicture(), { userData: { shared: true } } );
	return sparkMap;

}

// A jump's pop, made here (no file): a short knock dropping in pitch, the second one (and a
// dodge's) higher and with a click on it, so the two are heard apart. Our own.
// The rival's car (ball-gear.js's dressRival), once it's here: a plain amber wedge till then. Its
// wheels on its origin, its nose to -Z.
function rivalShape() {

	const group = new Group();
	group.name = 'ball-rival';
	const stand = new Mesh( new BoxGeometry( 2.3, 1, 5 ).translate( 0, 0.8, 0 ), new MeshStandardMaterial( { color: 0xff8410, roughness: 0.35, metalness: 0.45 } ) );
	stand.raycast = () => {};
	group.add( stand );
	group.visible = false;
	const shape = { group, wheels: [], turned: false, spun: 0 };
	loadModel( RIVAL_FILE ).then( scene => {

		if ( ! group.parent ) return;
		const { model, wheels } = dressRival( scene );
		stand.geometry.dispose();
		stand.material.dispose();
		group.remove( stand );
		group.add( model );
		shape.wheels = wheels;

	} ).catch( () => {} );
	return shape;

}

// Something heard: `sound( audio )`, with the page's one AudioContext (none: nothing).
function play( sound ) {

	try {

		audio ??= new AudioContext();
		if ( audio.state === 'suspended' ) audio.resume();
		sound( audio );

	} catch {}

}

// A pad taken: a quick rising chirp (a big one lower, longer and fuller).
function padSound( big ) {

	try {

		audio ??= new AudioContext();
		if ( audio.state === 'suspended' ) audio.resume();
		const now = audio.currentTime;
		const note = audio.createOscillator();
		const gain = audio.createGain();
		note.type = big ? 'sawtooth' : 'triangle';
		note.frequency.setValueAtTime( big ? 220 : 620, now );
		note.frequency.exponentialRampToValueAtTime( big ? 880 : 1240, now + ( big ? 0.32 : 0.09 ) );
		gain.gain.setValueAtTime( 0.0001, now );
		gain.gain.exponentialRampToValueAtTime( big ? 0.14 : 0.08, now + 0.015 );
		gain.gain.exponentialRampToValueAtTime( 0.001, now + ( big ? 0.4 : 0.12 ) );
		note.connect( gain ).connect( audio.destination );
		note.start( now );
		note.stop( now + 0.45 );

	} catch {}

}

// The countdown's tick (and, higher and longer, its go).
function beep( go ) {

	try {

		audio ??= new AudioContext();
		if ( audio.state === 'suspended' ) audio.resume();
		const now = audio.currentTime;
		const note = audio.createOscillator();
		const gain = audio.createGain();
		note.type = 'triangle';
		note.frequency.value = go ? 880 : 440;
		gain.gain.setValueAtTime( 0.0001, now );
		gain.gain.exponentialRampToValueAtTime( 0.16, now + 0.01 );
		gain.gain.exponentialRampToValueAtTime( 0.001, now + ( go ? 0.5 : 0.16 ) );
		note.connect( gain ).connect( audio.destination );
		note.start( now );
		note.stop( now + 0.55 );

	} catch {}

}

function popSound( which ) {

	try {

		audio ??= new AudioContext();
		if ( audio.state === 'suspended' ) audio.resume();
		const now = audio.currentTime;
		const out = audio.createGain();
		out.gain.value = 0.22;
		out.connect( audio.destination );
		const knock = audio.createOscillator();
		const gain = audio.createGain();
		knock.type = 'triangle';
		knock.frequency.setValueAtTime( which === 1 ? 210 : 330, now );
		knock.frequency.exponentialRampToValueAtTime( which === 1 ? 70 : 120, now + 0.14 );
		gain.gain.setValueAtTime( 1, now );
		gain.gain.exponentialRampToValueAtTime( 0.001, now + 0.18 );
		knock.connect( gain ).connect( out );
		knock.start( now );
		knock.stop( now + 0.2 );
		if ( which === 1 ) return;
		const click = audio.createOscillator();
		const clickGain = audio.createGain();
		click.type = 'square';
		click.frequency.setValueAtTime( which === 3 ? 520 : 780, now );
		clickGain.gain.setValueAtTime( 0.25, now );
		clickGain.gain.exponentialRampToValueAtTime( 0.001, now + 0.05 );
		click.connect( clickGain ).connect( out );
		click.start( now );
		click.stop( now + 0.06 );

	} catch {}

}

// A goal's sound, made here (no file): a deep thump, a rush of noise, and three rising bright notes
// (higher for the goal ahead). Our own.
let audio = null;
function goalSound( end ) {

	try {

		audio ??= new AudioContext();
		if ( audio.state === 'suspended' ) audio.resume();
		const now = audio.currentTime;
		const out = audio.createGain();
		out.gain.value = 0.35;
		out.connect( audio.destination );
		// The thump.
		const thump = audio.createOscillator();
		const thumpGain = audio.createGain();
		thump.frequency.setValueAtTime( 140, now );
		thump.frequency.exponentialRampToValueAtTime( 40, now + 0.4 );
		thumpGain.gain.setValueAtTime( 1, now );
		thumpGain.gain.exponentialRampToValueAtTime( 0.001, now + 0.5 );
		thump.connect( thumpGain ).connect( out );
		thump.start( now );
		thump.stop( now + 0.5 );
		// The rush.
		const noise = audio.createBuffer( 1, audio.sampleRate, audio.sampleRate );
		const data = noise.getChannelData( 0 );
		for ( let i = 0; i < data.length; i ++ ) data[ i ] = Math.random() * 2 - 1;
		const rush = audio.createBufferSource();
		rush.buffer = noise;
		const band = audio.createBiquadFilter();
		band.type = 'bandpass';
		band.frequency.setValueAtTime( 400, now );
		band.frequency.exponentialRampToValueAtTime( 3000, now + 0.8 );
		const rushGain = audio.createGain();
		rushGain.gain.setValueAtTime( 0.0001, now );
		rushGain.gain.exponentialRampToValueAtTime( 0.5, now + 0.15 );
		rushGain.gain.exponentialRampToValueAtTime( 0.001, now + 1 );
		rush.connect( band ).connect( rushGain ).connect( out );
		rush.start( now );
		rush.stop( now + 1 );
		// The notes.
		const root = end > 0 ? 523.25 : 440;
		[ 1, 1.25, 1.5, 2 ].forEach( ( ratio, i ) => {

			const at = now + 0.12 + i * 0.11;
			const note = audio.createOscillator();
			note.type = 'triangle';
			note.frequency.value = root * ratio;
			const g = audio.createGain();
			g.gain.setValueAtTime( 0.0001, at );
			g.gain.exponentialRampToValueAtTime( 0.35, at + 0.02 );
			g.gain.exponentialRampToValueAtTime( 0.001, at + ( i === 3 ? 1.2 : 0.4 ) );
			note.connect( g ).connect( out );
			note.start( at );
			note.stop( at + 1.3 );

		} );

	} catch {}

}

function blobPicture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const g = canvas.getContext( '2d' );
	const grad = g.createRadialGradient( 64, 64, 0, 64, 64, 64 );
	grad.addColorStop( 0, 'rgba( 255, 255, 255, 1 )' );
	grad.addColorStop( 1, 'rgba( 255, 255, 255, 0 )' );
	g.fillStyle = grad;
	g.fillRect( 0, 0, 128, 128 );
	return new CanvasTexture( canvas );

}
// --- the chip ---

// The chip: the arena's goals and touches, the ball cam's switch and Exit arena inside; outside on
// Ceres, how far the arena is and Enter arena. And the GOAL! banner.
function makeHud( root, on ) {

	const chip = document.createElement( 'div' );
	chip.className = 'ball-chip';
	chip.hidden = true;
	chip.setAttribute( 'role', 'status' );
	const banner = document.createElement( 'div' );
	banner.className = 'ball-goal';
	banner.setAttribute( 'role', 'status' );
	banner.hidden = true;
	root?.append( banner );
	const help = document.createElement( 'div' );
	help.className = 'ball-help';
	help.hidden = true;
	root?.append( help );
	let helpTimer = null;
	chip.innerHTML = '<span class="ball-dot"></span><span class="ball-text"></span><button type="button" class="ball-cam" title="Ball cam: the camera keeps the ball in view (Y)">Ball cam</button><button type="button" class="ball-rival" title="Rival: play a match against a car that drives itself, or turn it off for free play">Rival</button><button type="button" class="ball-door"></button><button type="button" class="ball-keys" title="Controls" aria-label="Controls">?</button><span class="ball-flash"></span>';
	root?.append( chip );
	const text = chip.querySelector( '.ball-text' );
	const camButton = chip.querySelector( '.ball-cam' );
	const doorButton = chip.querySelector( '.ball-door' );
	const rivalButton = chip.querySelector( '.ball-rival' );
	const narrow = matchMedia( '( max-width: 520px )' );
	for ( const [ button, act ] of [ [ camButton, on.cam ], [ doorButton, on.door ], [ rivalButton, on.rival ], [ chip.querySelector( '.ball-keys' ), on.help ] ] ) {

		button.addEventListener( 'click', event => {

			event.stopPropagation();
			button.blur();
			act();

		} );
		// (A touch on it isn't a touch on the drive's controls under it.)
		for ( const type of [ 'pointerdown', 'touchstart' ] ) button.addEventListener( type, event => event.stopPropagation(), { passive: true } );

	}
	const flash = chip.querySelector( '.ball-flash' );
	let shown = '';
	let timer = null;
	return {
		// Big words across the middle of the screen (GOAL!, the countdown, the result) in a colour,
		// with a smaller line under them.
		banner( big, small, colour ) {

			banner.innerHTML = '<b></b><span></span>';
			banner.firstChild.textContent = big;
			banner.lastChild.textContent = small;
			banner.lastChild.hidden = ! small;
			banner.classList.toggle( 'count', /^\d$/.test( big ) );
			banner.classList.toggle( 'long', big.length > 9 );
			banner.style.setProperty( '--goal', `#${ colour.toString( 16 ).padStart( 6, '0' ) }` );
			banner.hidden = false;
			banner.classList.remove( 'on' );
			void banner.offsetWidth;
			banner.classList.add( 'on' );

		},
		// A goal seen again: its words up at the top, small.
		replaying( on ) {

			banner.classList.toggle( 'replay', on );
			if ( on ) return;
			banner.hidden = true;

		},
		// (Taken down by the game's clock, as the burst is: on a slow frame both last as long.)
		goalDone() {

			banner.hidden = true;

		},
		// The controls on a card, the first time in: for a touch screen or a keyboard.
		// (`toggle`: the chip's ? button, which also takes it down, and leaves it up longer.)
		get helpUp() {

			return ! help.hidden;

		},
		help( touch, rival, toggle = false ) {

			if ( toggle && ! help.hidden ) {

				clearTimeout( helpTimer );
				help.hidden = true;
				return;

			}
			const rows = touch
				? [ [ '◀ ▶', 'steer' ], [ 'GAS', 'go' ], [ 'JUMP', 'jump (hold: higher)' ], [ 'JUMP again + ◀ ▶ or GAS', 'flip that way' ], [ 'BOOST', 'fill it on the glowing pads' ], [ 'SLIDE', 'power slide' ] ]
				: [ [ 'W A S D', 'drive' ], [ 'Space', 'jump (hold: higher)' ], [ 'Space again + W A S D', 'flip that way (A / D: a side dodge)' ], [ 'the other way in a flip', 'cancel it' ], [ 'Shift', 'boost; fill it on the glowing pads' ], [ 'Q / E', 'power slide on the ground, roll in the air' ], [ 'W S / A D in the air', 'tilt / turn' ], [ 'Y', 'ball cam' ], [ 'R', 'reset' ], [ 'G', 'exit' ], [ '?', 'this card' ] ];
			help.innerHTML = '<b></b><div></div>';
			help.firstChild.textContent = ! rival ? 'Ball arena: put the ball in a goal' : touch ? 'Score in the teal goal, beat the amber rival' : 'Ball match: score in the teal goal ahead, beat the amber rival';
			for ( const [ key, does ] of rows ) {

				const row = document.createElement( 'span' );
				// (Not a kbd: the page hides those on a touch screen.)
				row.innerHTML = '<i></i> ';
				row.firstChild.textContent = key;
				row.append( does );
				help.lastChild.append( row );

			}
			help.hidden = false;
			clearTimeout( helpTimer );
			helpTimer = setTimeout( () => ( help.hidden = true ), toggle ? 30000 : 12000 );

		},
		helpDone() {

			clearTimeout( helpTimer );
			help.hidden = true;

		},
		show( { inside, away = 0, touches = 0, longest = 0, cam = false, goals = 0, rival = false, match = null } ) {

			chip.hidden = false;
			chip.classList.toggle( 'outside', ! inside );
			camButton.hidden = ! inside;
			camButton.classList.toggle( 'on', cam );
			camButton.setAttribute( 'aria-pressed', String( cam ) );
			rivalButton.hidden = ! inside;
			rivalButton.classList.toggle( 'on', rival );
			rivalButton.setAttribute( 'aria-pressed', String( rival ) );
			const door = inside ? 'Exit arena' : 'Enter arena';
			if ( doorButton.textContent !== door ) doorButton.textContent = door;
			const far = away < 1000 ? `${ Math.round( away ) } m` : `${ ( away / 1000 ).toFixed( 1 ) } km`;
			const line = inside && match
				? ( narrow.matches ? `${ match.you }–${ match.rival } · ${ match.clock }` : `You ${ match.you } – ${ match.rival } Rival · ${ match.clock }` )
				: inside
				? `${ goals === 1 ? '1 goal' : `${ goals } goals` }${ touches ? ` · ${ touches } touch${ touches === 1 ? '' : 'es' }` : ' · drive into the ball!' }${ longest >= 20 ? ` · Longest kick ${ Math.round( longest ) } m` : '' }`
				: away < 2 ? 'Ball arena' : `Ball arena · ${ far } away`;
			if ( line === shown ) return;
			shown = line;
			text.textContent = line;

		},
		hide() {

			chip.hidden = true;
			banner.hidden = true;
			help.hidden = true;

		},
		flash( words ) {

			flash.textContent = words;
			flash.classList.remove( 'on' );
			void flash.offsetWidth;
			flash.classList.add( 'on' );
			clearTimeout( timer );
			timer = setTimeout( () => flash.classList.remove( 'on' ), 2200 );

		},
	};

}
