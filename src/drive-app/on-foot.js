import { Box3, DataTexture, LinearFilter, MeshBasicMaterial, PlaneGeometry, RGBAFormat, CapsuleGeometry, DoubleSide, Group, Line3, Matrix4, MathUtils, Mesh, MeshStandardMaterial, Quaternion, Raycaster, Sphere, Vector3 } from 'three';
import { computeBoundsTree } from 'three-mesh-bvh';
import { blocks, isTyping } from '../walk.js';
import { headingToYaw } from '../geo.js';
import { loadArt } from './rides/art.js';
import { buildCharacter, buildPack, savedCharacter, wearOf } from './character.js';

// On foot (docs/world-drive.md, "On foot"): G (or GET OUT) while driving steps out of the ride, which
// stays parked where it was; walked back to, G (or GET IN) gets back in. Walking in the scene's own
// frame (x west, y up, z north: geo.js's enuToLocal), on whatever the ride drives on (main.js's
// grounds) and the parked ride too, in the world's gravity. Over the shoulder, or C for the eyes.
//
// Keys: W S forward and back, A D turn, Shift runs, Space jumps; held in the air, Space fires the
// jetpack (Shift with it a burst forward). Parkour: running at something waist-high vaults it;
// jumping at a wall grabs its top (a ledge up to about 2.5 m over the feet) and climbs onto it;
// jumping running beside a wall runs along it (Space kicks off it); Ctrl (or Q) running slides.
// R: back beside the ride. On a touch screen, a stick (pushed to its edge runs) and buttons.
// Walking scores nothing and earns nothing (levels and coins are driving's).

// m/s: walking, running, backing up; and how fast the feet turn the body (°/s).
const WALK = 1.5;
const RUN = 4.2;
const BACK = 1.2;
const TURN = 150;
// How fast (m/s²) it gets to the speed asked for: on the ground, in the air.
const ACCEL = 14;
const AIR_ACCEL = 3;
// A jump (m/s up), the same on every world: so it goes higher, for longer, where gravity is weaker.
const JUMP = 5;
// The tallest step walked up, how close it comes to a wall, and the heights (over the feet) its
// look-ahead for walls is at.
const STEP = 0.6;
const RADIUS = 0.35;
const KNEE = 0.7;
const CHEST = 1.35;
const LOW = 0.35;
// A surface whose normal points up more than this is ground to stand on; less, a wall.
const FLOOR = 0.6;
// Moves are taken in steps no longer than this (m), so a run can't skip through a thin wall.
const SUBSTEP = 0.25;
// Under where it last stood by this much (m, on the Earth: more where gravity is weaker), it's put
// back beside the ride.
const FALL_RESET = 200;
// Google's tiles come in coarse first and sharpen as they load, and the sharper ground can be a
// metre or more above the coarse (or a tile can drop out for a moment as its sharper one comes):
// fallen under the world like that (nothing under it for `void` m), it looks for the ground up to
// `rise` m above it and is put back on it.
const RESCUE = { void: 60, rise: 6 };
// The body as a capsule (three-mesh-bvh's shapecast against each mesh near it), from knee height to
// the top of the head, kept `RADIUS` off every wall: what two rays at the knee and the chest miss
// (a corner, a railing, a gap between two of Google's tiles, a lumpy wall) it still won't walk into.
const BODY = { low: STEP + 0.05, high: 1.75 };
// The jetpack: seconds of fuel (free, and with the Supporter Pass), refilled in `refill` s on the
// ground; its push (m/s² up, over the world's gravity's share of the Earth's), the fastest it climbs
// (m/s), and how high over the ground it can take you (m, on the Earth); Shift's burst forward (m/s²,
// to at most `fast` m/s), burning fuel twice as fast.
export const JET = { free: 6, pass: 15, refill: 4, push: 14, climb: 12, ceiling: 150, burst: 12, fast: 16 };
// Flying forward on it (Space held in the air with W, or the stick forward): tipped flat, m/s level
// and with Shift, how fast it gets there (m/s²), and how far over (rad) and how fast it tips.
const FLY = { speed: 20, fast: 30, accel: 12, pitch: 1.3, tip: 4 };
// Flips and rolls in the air (F, S+F, Q and E): how long one takes (s); where the body turns about
// (m over the feet: the hips).
const SPIN = { time: 0.6, roll: 0.5 };
const PIVOT = 0.95;
// Parkour: a vault's heights (m over the feet) and how long it takes (s); a ledge's heights it can
// grab (over the feet, in the air) and the climb's time; a wall run's longest (s), the gravity
// left on it, its least speed along the wall and a wall jump's push off it and up; a slide's time,
// its speed at the start (m/s) and how much of that it keeps a second.
const VAULT = { low: STEP, high: 1.3, time: 0.35, speed: 2.5 };
const LEDGE = { low: 0.6, high: 2.4, time: 0.6, reach: 0.7 };
const WALL_RUN = { time: 1.5, gravity: 0.25, speed: 5, off: 5.5, up: 5 };
const SLIDE = { time: 0.9, speed: 6.5, keep: 0.45, height: 0.9 };
// The camera: behind (m), over the head, and right of it (over the shoulder); its zoom's range.
const CAM = { back: 2.8, up: 0.45, right: 0.4, zoom: [ 0.5, 3 ], clear: 0.3 };
const EYE = 1.62;
const HEAD = 1.55;
// How near (m, past the ride's own size) GET IN shows.
const GET_IN = 2;

const DOWN = new Vector3( 0, - 1, 0 );
const UP = new Vector3( 0, 1, 0 );
const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();
const _dir = new Vector3();
const _move = new Vector3();
const _normal = new Vector3();
const _look = new Vector3();
const _side = new Vector3();
const _target = new Vector3();
const _q = new Quaternion();
const _segment = new Line3();
const _local = new Line3();
const _inverse = new Matrix4();
const _sphere = new Sphere();
const _box = new Box3();
const _tri = new Vector3();
const _cap = new Vector3();
const _push = new Vector3();

// Ambient contact remains in shade. Keep it separate from the sun's casters.
function footContact() {

	const size = 48;
	const pixels = new Uint8Array( size * size * 4 );
	for ( let i = 0; i < size * size; i ++ ) {

		const x = ( ( i % size ) + 0.5 ) / size * 2 - 1;
		const y = ( Math.floor( i / size ) + 0.5 ) / size * 2 - 1;
		const radius = x * x + y * y;
		pixels[ 4 * i + 3 ] = Math.round( 255 * Math.max( 0, 1 - radius ) ** 3 );

	}

	const map = new DataTexture( pixels, size, size, RGBAFormat );
	map.minFilter = map.magFilter = LinearFilter;
	map.needsUpdate = true;
	const material = new MeshBasicMaterial( { map, transparent: true, depthWrite: false, opacity: 0.32 } );
	const mesh = new Mesh( new PlaneGeometry( 1.24, 1.24 ).rotateX( - Math.PI / 2 ), material );
	mesh.visible = false;
	mesh.raycast = () => {};
	return mesh;

}

// scene: what the figure goes in; camera; canvas (dragged to look); root: where its buttons go
// (#drive-ui); getColliders(): what's walked on and into (main.js's grounds); gravity(): the world's,
// as a share of the Earth's; fuel(): the jetpack's seconds (JET.free or JET.pass); onGetIn(): G by
// the ride; onPause(): Esc or the pause button; onMove( kind ): a move made ('jet', 'vault', 'ledge',
// 'wall', 'slide'); toast( text ).
export function createOnFoot( { scene, camera, canvas, root, getColliders, gravity = () => 1, fuel = () => JET.free, onGetIn, onPause, onMove = () => {}, toast = () => {} } ) {

	const raycaster = new Raycaster();
	const keys = new Set();
	const pos = new Vector3();
	const vel = new Vector3();
	const last = new Vector3();
	const camAt = new Vector3();
	let haveCam = false;
	let heading = 0;
	let grounded = false;
	let groundY = 0;
	let lastGround = 0;
	let entry = null;
	let carSize = 2;
	let phase = 0;
	let cameraMode = 'chase';
	let zoom = 1;
	const look = { yaw: 0, pitch: - 8, held: false, idle: 0 };
	let fuelLeft = JET.free;
	let jetOn = 0;
	let jumpHeld = 0;
	let airTime = 0;
	// Parkour moves under way: { kind, t, ... } or null.
	let move = null;
	let wallCooldown = 0;
	// One wall run a jump (a wall jump earns another), so it can't climb a wall in hops.
	let wallUsed = false;
	let near = false;
	let paused = false;
	// Flying flat (0 upright to 1 flat out), the flip or roll under way ({ kind: 'flip', 'back' or
	// 'roll', t, side } or null), and the clock for the flames' colours and the cape.
	let fly = 0;
	let spin = null;
	let clock = 0;
	let dressed = {};
	const stick = { x: 0, y: 0 };
	const touchKeys = new Set();

	// The figure: the Blender driver on its feet (character.js's buildCharacter, dressed as the
	// Garage's "You" tab has it) once it's loaded, a plain capsule till then (or if it can't be had);
	// a jetpack on its back, flames under it. All of it on `body`, which tips about the hips for flying
	// and flips.
	const holder = new Group();
	holder.visible = false;
	scene.add( holder );
	const contact = footContact();
	const surface = new Vector3();
	const sampledAt = new Vector3( Infinity, Infinity, Infinity );
	scene.add( contact );
	const tilt = new Group();
	tilt.position.y = PIVOT;
	tilt.rotation.order = 'YXZ';
	holder.add( tilt );
	const body = new Group();
	body.position.y = - PIVOT;
	tilt.add( body );
	let figure = null;
	let fallback = null;
	let size = 1;
	const pack = buildPack();
	body.add( pack.group );

	function dress( look ) {

		dressed = look;
		const wear = wearOf( savedCharacter(), look );
		pack.dress( wear );
		// As tall as the Garage's You tab has it: the figure, its jetpack and the camera's eyes.
		// (The body it walks and climbs with stays a 1.75 m adult's, so every course plays the same.)
		size = wear.scale ?? 1;
		body.scale.setScalar( size );
		if ( figure ) body.remove( figure.group );
		figure = null;
		if ( ! fallback ) {

			fallback = new Mesh( new CapsuleGeometry( 0.28, 1.1, 4, 12 ), new MeshStandardMaterial( { color: 0xdddddd } ) );
			fallback.position.y = 0.83;
			fallback.castShadow = true;

		}

		fallback.material.color.setHex( wear.suit ?? 0xdddddd );
		body.add( fallback );
		loadArt( 'figure' ).then( art => {

			if ( ! art || ! holder.parent || dressed !== look ) return;
			try {

				figure = buildCharacter( art, wear );
				body.remove( fallback );
				body.add( figure.group );

			} catch ( err ) {

				console.warn( 'Couldn\'t stand the figure up', err );

			}

		} );

	}

	// --- its buttons and words ---

	const ui = document.createElement( 'div' );
	ui.className = 'walk-ui';
	ui.hidden = true;
	ui.innerHTML = `
		<div class="walk-fuel" aria-label="Jetpack fuel"><i></i><span>Jetpack</span></div>
		<p class="walk-trick" aria-live="polite"></p>
		<button type="button" class="walk-get-in" hidden>🚗 <span>Get in</span> <kbd>G</kbd></button>
		<p class="walk-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump, hold in the air for the jetpack · <kbd>W</kbd> with it flies forward · <kbd>F</kbd> flip (<kbd>S</kbd>+<kbd>F</kbd> backflip), <kbd>Q</kbd> <kbd>E</kbd> roll · <kbd>Ctrl</kbd> slide · <kbd>R</kbd> back to your ride · <kbd>C</kbd> camera</p>
		<div class="walk-stick"><div class="walk-stick-knob"></div></div>
		<div class="walk-buttons">
			<button type="button" class="walk-cam" data-key="cam">CAM</button>
			<button type="button" class="walk-back" data-key="KeyR">RIDE</button>
			<button type="button" class="walk-slide" data-key="ControlLeft">SLIDE</button>
			<button type="button" class="walk-flip" data-key="KeyF">FLIP</button>
			<button type="button" class="walk-jump" data-key="Space">JUMP</button>
		</div>`;
	root.append( ui );
	const fuelBar = ui.querySelector( '.walk-fuel i' );
	const getIn = ui.querySelector( '.walk-get-in' );
	getIn.addEventListener( 'click', () => near && onGetIn?.() );
	for ( const button of ui.querySelectorAll( '.walk-buttons button' ) ) {

		const code = button.dataset.key;
		const down = e => {

			e.preventDefault();
			button.setPointerCapture?.( e.pointerId );
			button.classList.add( 'down' );
			if ( code === 'cam' ) toggleCamera();
			else press( code, true );

		};
		const up = () => {

			button.classList.remove( 'down' );
			if ( code !== 'cam' ) touchKeys.delete( code );

		};
		button.addEventListener( 'pointerdown', down );
		button.addEventListener( 'pointerup', up );
		button.addEventListener( 'pointercancel', up );

	}

	// The stick: dragged from its middle, up walks forward (to its edge runs), sideways turns.
	const stickEl = ui.querySelector( '.walk-stick' );
	const knob = stickEl.firstElementChild;
	let stickId = null;
	const moveStick = e => {

		const r = stickEl.getBoundingClientRect();
		const half = r.width / 2;
		let x = ( e.clientX - r.left - half ) / half;
		let y = - ( e.clientY - r.top - half ) / half;
		const l = Math.hypot( x, y );
		if ( l > 1 ) {

			x /= l;
			y /= l;

		}

		stick.x = x;
		stick.y = y;
		knob.style.transform = `translate( ${ x * 50 }%, ${ - y * 50 }% )`;

	};
	stickEl.addEventListener( 'pointerdown', e => {

		e.preventDefault();
		stickId = e.pointerId;
		stickEl.setPointerCapture( e.pointerId );
		moveStick( e );

	} );
	stickEl.addEventListener( 'pointermove', e => e.pointerId === stickId && moveStick( e ) );
	const letGo = e => {

		if ( e.pointerId !== stickId ) return;
		stickId = null;
		stick.x = stick.y = 0;
		knob.style.transform = '';

	};
	stickEl.addEventListener( 'pointerup', letGo );
	stickEl.addEventListener( 'pointercancel', letGo );

	// Dragging the view looks round (a swipe on a phone); the wheel moves the camera in and out.
	let dragging = null;
	canvas.addEventListener( 'pointerdown', e => {

		if ( ! api.active || paused ) return;
		dragging = { id: e.pointerId, x: e.clientX, y: e.clientY };
		look.held = true;

	} );
	window.addEventListener( 'pointermove', e => {

		if ( ! dragging || e.pointerId !== dragging.id ) return;
		look.yaw = MathUtils.euclideanModulo( look.yaw - ( e.clientX - dragging.x ) * 0.3 + 180, 360 ) - 180;
		look.pitch = MathUtils.clamp( look.pitch - ( e.clientY - dragging.y ) * 0.25, - 60, 40 );
		dragging.x = e.clientX;
		dragging.y = e.clientY;

	} );
	const endDrag = e => {

		if ( ! dragging || e.pointerId !== dragging.id ) return;
		dragging = null;
		look.held = false;
		look.idle = 0;

	};
	window.addEventListener( 'pointerup', endDrag );
	window.addEventListener( 'pointercancel', endDrag );
	canvas.addEventListener( 'wheel', e => {

		if ( ! api.active ) return;
		e.preventDefault();
		zoom = MathUtils.clamp( zoom * Math.pow( 1.15, MathUtils.clamp( e.deltaY / 100, - 3, 3 ) ), ...CAM.zoom );

	}, { passive: false } );

	// --- keys ---

	const KEYS = [ 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'KeyQ', 'KeyE', 'KeyF', 'KeyR', 'KeyG', 'KeyC', 'Escape' ];
	window.addEventListener( 'keydown', e => {

		if ( ! api.active || paused || isTyping( e ) || e.metaKey || e.altKey ) return;
		// (Ctrl on its own slides; with another key it's the browser's.)
		if ( e.ctrlKey && ! e.code.startsWith( 'Control' ) ) return;
		if ( ! KEYS.includes( e.code ) ) return;
		e.preventDefault();
		e.stopImmediatePropagation();
		if ( e.repeat ) return;
		if ( e.code === 'Escape' ) onPause?.();
		else if ( e.code === 'KeyC' ) toggleCamera();
		else if ( e.code === 'KeyG' ) {

			if ( near ) onGetIn?.();
			else toast( 'Walk back to your ride to get in (R takes you to it)', 2500 );

		} else press( e.code, false );

	}, true );
	window.addEventListener( 'keyup', e => keys.delete( e.code ), true );
	window.addEventListener( 'blur', () => {

		keys.clear();
		touchKeys.clear();

	} );

	function press( code, touch ) {

		( touch ? touchKeys : keys ).add( code );
		if ( code === 'Space' ) jump();
		else if ( code === 'KeyR' ) backToRide();
		else if ( code === 'ControlLeft' || code === 'ControlRight' ) slide();
		else if ( code === 'KeyQ' ) grounded ? slide() : flip( 'roll', - 1 );
		else if ( code === 'KeyE' ) flip( 'roll', 1 );
		else if ( code === 'KeyF' ) flip( held( 'KeyS', 'ArrowDown' ) || stick.y < - 0.5 ? 'back' : 'flip' );

	}

	const held = ( ...codes ) => codes.some( c => keys.has( c ) || touchKeys.has( c ) );

	function toggleCamera() {

		cameraMode = cameraMode === 'chase' ? 'eyes' : 'chase';
		haveCam = false;

	}

	// --- casting ---

	function colliders() {

		const list = [ ...getColliders() ];
		if ( entry?.pivot ) list.push( entry.pivot );
		return list;

	}

	function cast( origin, dir, far ) {

		raycaster.set( origin, dir );
		raycaster.far = far;
		return raycaster.intersectObjects( colliders(), true ).find( blocks ) ?? null;

	}

	// The hit's face's normal, in the scene's frame, in `target`.
	function normalOf( hit, target ) {

		if ( ! hit.face ) return target.set( 0, 1, 0 );
		return target.copy( hit.face.normal ).transformDirection( hit.object.matrixWorld );

	}

	// The ground under ( x, z ), looked for down from `from` (a height), at most `far` down.
	function groundAt( x, z, from, far ) {

		const hit = cast( _a.set( x, from, z ), DOWN, far );
		if ( ! hit ) return null;
		normalOf( hit, _normal );
		// Reuse only the floor under the feet, never a vault target ahead.
		if ( x === pos.x && z === pos.z ) {

			sampledAt.copy( hit.point );
			surface.copy( _normal );

		}
		return { y: hit.point.y, flat: _normal.y >= FLOOR };

	}

	// A wall `ahead` (a level direction) within `far` of the body at `height` over the feet: its hit,
	// with its normal (level) in `normal`, or null.
	function wallAt( height, ahead, far, normal = _normal ) {

		const hit = cast( _b.copy( pos ).addScaledVector( UP, height ), ahead, far );
		if ( ! hit ) return null;
		normalOf( hit, normal );
		if ( Math.abs( normal.y ) >= FLOOR ) return null;
		normal.y = 0;
		if ( normal.lengthSq() < 1e-6 ) return null;
		normal.normalize();
		return hit;

	}

	const forwardOf = ( deg, target ) => target.set( - Math.sin( deg * MathUtils.DEG2RAD ), 0, Math.cos( deg * MathUtils.DEG2RAD ) );

	// --- moves ---

	function jump() {

		jumpHeld = 0;
		if ( move?.kind === 'wall' ) {

			// Off the wall: away from it and up, turned a little away.
			vel.addScaledVector( move.normal, WALL_RUN.off );
			vel.y = WALL_RUN.up;
			heading += move.side * 25;
			move = null;
			wallCooldown = 0.4;
			wallUsed = false;
			return;

		}

		if ( move ) return;
		if ( ! grounded ) return;
		// A low wall just ahead: over it.
		if ( vault() ) return;
		vel.y = JUMP;
		grounded = false;
		airTime = 0;

	}

	// A flip (or a backflip, or a roll to `side`) in the air: not on the ground, a wall or mid-climb.
	const TRICK_WORDS = { flip: 'Front flip!', back: 'Backflip!', roll: 'Barrel roll!' };
	let trickShown = 0;
	function flip( kind, side = 1 ) {

		if ( grounded || move || spin ) return;
		spin = { kind, t: 0, side };
		onMove( kind === 'roll' ? 'roll' : 'flip' );

	}

	function showTrick( text ) {

		const el = ui.querySelector( '.walk-trick' );
		el.textContent = text;
		el.classList.remove( 'on' );
		void el.offsetWidth;
		el.classList.add( 'on' );
		trickShown = 1;

	}

	function slide() {

		if ( ! grounded || move ) return;
		const speed = Math.hypot( vel.x, vel.z );
		if ( speed < 2.5 ) return;
		move = { kind: 'slide', t: 0, speed: Math.max( speed, SLIDE.speed ) };
		onMove( 'slide' );

	}

	// Something waist-high just ahead (its top between a step and VAULT.high over the feet, with room
	// over it): up onto it and on, as a vault. Whether it did.
	function vault() {

		forwardOf( heading, _dir );
		const wall = wallAt( KNEE, _dir, RADIUS + 0.6, _c );
		if ( ! wall ) return false;
		if ( wallAt( VAULT.high + 0.4, _dir, RADIUS + 1.0 ) ) return false;
		const top = groundAt( wall.point.x + _dir.x * 0.3, wall.point.z + _dir.z * 0.3, pos.y + VAULT.high + 0.3, VAULT.high + 0.3 - VAULT.low );
		if ( ! top || ! top.flat || top.y - pos.y < VAULT.low || top.y - pos.y > VAULT.high ) return false;
		move = { kind: 'vault', t: 0, from: pos.y, to: top.y + 0.1, speed: Math.max( VAULT.speed, Math.hypot( vel.x, vel.z ) ) };
		grounded = false;
		onMove( 'vault' );
		return true;

	}

	// In the air at a wall with a top within reach and room on it: grabbed, and climbed onto.
	function ledge() {

		forwardOf( heading, _dir );
		const wall = wallAt( CHEST, _dir, RADIUS + LEDGE.reach, _c ) ?? wallAt( KNEE, _dir, RADIUS + LEDGE.reach, _c );
		if ( ! wall ) return false;
		const x = wall.point.x + _dir.x * 0.35;
		const z = wall.point.z + _dir.z * 0.35;
		const top = groundAt( x, z, pos.y + LEDGE.high + 0.4, LEDGE.high + 0.4 - LEDGE.low );
		if ( ! top || ! top.flat || top.y - pos.y < LEDGE.low || top.y - pos.y > LEDGE.high ) return false;
		// Room to stand there.
		if ( cast( _a.set( x, top.y + 0.05, z ), UP, 1.7 ) ) return false;
		move = { kind: 'ledge', t: 0, from: pos.clone(), to: new Vector3( x, top.y, z ) };
		vel.set( 0, 0, 0 );
		onMove( 'ledge' );
		return true;

	}

	// In the air, running, beside a wall it's going along: running on it.
	function wallRun() {

		const speed = Math.hypot( vel.x, vel.z );
		if ( speed < 3 || wallCooldown > 0 || wallUsed ) return false;
		forwardOf( heading, _dir );
		for ( const side of [ - 1, 1 ] ) {

			// Out to its side (side 1 one way, −1 the other).
			_a.set( _dir.z * side, 0, - _dir.x * side );
			const wall = wallAt( CHEST - 0.2, _a, RADIUS + 0.85, _c );
			if ( ! wall ) continue;
			// Going along it, not into it.
			_b.set( vel.x, 0, vel.z ).normalize();
			if ( Math.abs( _b.dot( _c ) ) > 0.5 ) continue;
			move = { kind: 'wall', t: 0, side, normal: _c.clone(), speed: Math.max( speed, WALL_RUN.speed ) };
			wallUsed = true;
			vel.y = Math.max( vel.y, 1.5 );
			onMove( 'wall' );
			return true;

		}

		return false;

	}

	function backToRide( quiet = false ) {

		if ( ! entry ) return;
		entry.pivot.getWorldPosition( _a );
		forwardOf( entry.state?.heading ?? 0, _dir );
		// Beside it, on its left (the driver's side).
		_b.set( _dir.z, 0, - _dir.x ).multiplyScalar( - ( carSize + 0.8 ) );
		pos.copy( _a ).add( _b );
		const g = groundAt( pos.x, pos.z, _a.y + 3, 50 );
		pos.y = g ? g.y : _a.y;
		vel.set( 0, 0, 0 );
		move = null;
		grounded = !! g;
		groundY = lastGround = pos.y;
		heading = entry.state?.heading ?? heading;
		haveCam = false;
		if ( ! quiet ) toast( 'Back beside your ride', 1500 );

	}

	// --- each frame ---

	function update( dt ) {

		if ( ! api.active ) return;
		if ( paused ) {

			placeCamera( dt );
			return;

		}

		const g = 9.81 * gravity();
		wallCooldown = Math.max( 0, wallCooldown - dt );
		const fwd = MathUtils.clamp( ( held( 'KeyW', 'ArrowUp' ) ? 1 : 0 ) - ( held( 'KeyS', 'ArrowDown' ) ? 1 : 0 ) + stick.y, - 1, 1 );
		const turnIn = MathUtils.clamp( ( held( 'KeyD', 'ArrowRight' ) ? 1 : 0 ) - ( held( 'KeyA', 'ArrowLeft' ) ? 1 : 0 ) + stick.x, - 1, 1 );
		const running = held( 'ShiftLeft', 'ShiftRight' ) || Math.hypot( stick.x, stick.y ) > 0.85;
		const space = held( 'Space' );
		if ( space ) jumpHeld += dt;

		// Turning (not in a vault, a climb or a slide; slowly on a wall).
		if ( ! move || move.kind === 'wall' ) heading += turnIn * TURN * dt * ( move ? 0.2 : 1 ) * ( grounded || move ? 1 : 0.6 + fly * 0.2 );
		heading = MathUtils.euclideanModulo( heading, 360 );
		forwardOf( heading, _dir );

		// Fuel back on the ground.
		const tank = fuel();
		if ( grounded ) fuelLeft = Math.min( tank, fuelLeft + tank / JET.refill * dt );
		fuelLeft = Math.min( fuelLeft, tank );
		jetOn = 0;

		if ( move?.kind === 'vault' ) {

			move.t += dt;
			const k = Math.min( 1, move.t / VAULT.time );
			pos.y = MathUtils.lerp( move.from, move.to, Math.sin( k * Math.PI / 2 ) );
			vel.set( _dir.x * move.speed, 0, _dir.z * move.speed );
			step( _move.copy( vel ).multiplyScalar( dt ), true );
			if ( k >= 1 ) {

				move = null;
				vel.y = 0;

			}

		} else if ( move?.kind === 'ledge' ) {

			move.t += dt;
			const k = Math.min( 1, move.t / LEDGE.time );
			// Up first, then over onto it.
			const up = Math.min( 1, k / 0.6 );
			const over = Math.max( 0, ( k - 0.5 ) / 0.5 );
			pos.set( MathUtils.lerp( move.from.x, move.to.x, over ), MathUtils.lerp( move.from.y, move.to.y + 0.05, Math.sin( up * Math.PI / 2 ) ), MathUtils.lerp( move.from.z, move.to.z, over ) );
			if ( k >= 1 ) {

				pos.y = move.to.y;
				groundY = lastGround = pos.y;
				move = null;
				land();

			}

		} else if ( move?.kind === 'wall' ) {

			move.t += dt;
			// Along the wall, at least its speed, a little gravity; off its end or out of time, down.
			_a.set( vel.x, 0, vel.z );
			_a.addScaledVector( move.normal, - _a.dot( move.normal ) );
			if ( _a.lengthSq() < 1e-4 ) _a.copy( _dir );
			_a.normalize().multiplyScalar( Math.max( move.speed, Math.hypot( vel.x, vel.z ) ) );
			vel.x = _a.x;
			vel.z = _a.z;
			vel.y -= g * WALL_RUN.gravity * dt;
			// Facing the way it runs.
			heading = MathUtils.euclideanModulo( Math.atan2( - vel.x, vel.z ) * MathUtils.RAD2DEG, 360 );
			const still = wallAt( CHEST - 0.2, _side.copy( move.normal ).negate(), RADIUS + 1.0 );
			step( _move.copy( vel ).multiplyScalar( dt ) );
			pos.y += vel.y * dt;
			if ( ! still || move.t > WALL_RUN.time || fwd <= 0 ) {

				move = null;
				wallCooldown = 0.3;

			}

			fall( dt, 0 );

		} else {

			let speed = Math.hypot( vel.x, vel.z );
			if ( move?.kind === 'slide' ) {

				move.t += dt;
				speed = move.speed * Math.pow( SLIDE.keep, move.t );
				vel.x = _dir.x * speed;
				vel.z = _dir.z * speed;
				// Ends in time, but not under something low.
				if ( move.t > SLIDE.time && ! cast( _a.copy( pos ).addScaledVector( UP, 0.3 ), UP, 1.5 ) ) move = null;
				if ( ! grounded ) move = null;

			} else {

				// Toward the speed asked for, along the way it faces.
				const want = fwd >= 0 ? fwd * ( running ? RUN : WALK ) : fwd * BACK;
				_a.set( _dir.x * want, 0, _dir.z * want );
				const accel = grounded ? ACCEL : AIR_ACCEL;
				_b.set( _a.x - vel.x, 0, _a.z - vel.z );
				const l = _b.length();
				const most = accel * dt;
				if ( l > most ) _b.multiplyScalar( most / l );
				// (In the air, no slowing down unless asked: a jump keeps its run. Flying, the jetpack
				// alone sets the speed, below.)
				const flyingNow = ! grounded && space && jumpHeld > 0.2 && fuelLeft > 0 && fwd > 0.3;
				if ( ( grounded || fwd !== 0 ) && ! flyingNow ) {

					vel.x += _b.x;
					vel.z += _b.z;

				}

			}

			// The jetpack: Space held in the air (past a jump's first moment), while there's fuel.
			if ( ! grounded && space && jumpHeld > 0.2 && fuelLeft > 0 ) {

				const above = pos.y - lastGround;
				const ceiling = JET.ceiling / Math.sqrt( Math.max( 0.05, gravity() ) );
				const room = MathUtils.clamp( ( ceiling - above ) / 15, 0, 1 );
				jetOn = 1;
				onMove( 'jet' );
				const burst = held( 'ShiftLeft', 'ShiftRight' ) || Math.hypot( stick.x, stick.y ) > 0.85;
				fuelLeft = Math.max( 0, fuelLeft - dt * ( burst ? 2 : 1 ) );
				if ( fwd > 0.3 ) {

					// Flying forward: flat out along the way it faces, holding its height (falling a little
					// off the top, as a climb does).
					onMove( 'fly' );
					const want = ( burst ? FLY.fast : FLY.speed ) * fwd;
					_b.set( _dir.x * want - vel.x, 0, _dir.z * want - vel.z );
					const l = _b.length();
					const most = FLY.accel * dt;
					if ( l > most ) _b.multiplyScalar( most / l );
					vel.x += _b.x;
					vel.z += _b.z;
					vel.y += ( ( room > 0 ? 0 : - 2 ) - vel.y ) * Math.min( 1, dt * 3 ) + g * dt;

				} else vel.y = Math.min( Math.max( vel.y, - 30 ) + ( JET.push * gravity() ** 0.5 * room + g ) * dt, JET.climb * room + ( 1 - room ) * vel.y );
				if ( burst && fwd <= 0.3 ) {

					vel.x += _dir.x * JET.burst * dt;
					vel.z += _dir.z * JET.burst * dt;
					const h = Math.hypot( vel.x, vel.z );
					if ( h > JET.fast ) {

						vel.x *= JET.fast / h;
						vel.z *= JET.fast / h;

					}

				}

			}

			// Running at something waist-high: over it.
			if ( grounded && ! move && fwd > 0 && Math.hypot( vel.x, vel.z ) > VAULT.speed && vault() ) {

				// (vault() started it.)

			} else {

				step( _move.set( vel.x, 0, vel.z ).multiplyScalar( dt ), false, move?.kind === 'slide' );
				keepOffWalls();
				fall( dt, g );
				keepOnGround();
				// In the air, going at a wall with its top in reach: grabbed. Beside one, running: on it.
				if ( ! grounded && ! move && ! jetOn && fwd > 0 ) ledge() || ( space && wallRun() ) || wallRun();

			}

		}

		// A long way down from where it last stood (off the edge of the world): back by the ride.
		if ( pos.y < lastGround - Math.min( FALL_RESET / gravity(), 1500 ) ) backToRide();

		// The stride.
		const ground = Math.hypot( vel.x, vel.z );
		const stride = Math.min( 0.55, 0.08 + ground * 0.13 );
		if ( grounded || move?.kind === 'wall' ) phase += ground * dt / ( 4 * stride ) * Math.PI * 2;
		airTime = grounded ? 0 : airTime + dt;

		// Tipping flat to fly, upright again after; a flip or roll going round, said when it's done.
		clock += dt;
		const flying = jetOn && fwd > 0.3 && ! grounded;
		fly += ( ( flying ? 1 : 0 ) - fly ) * Math.min( 1, dt * FLY.tip );
		if ( spin ) {

			spin.t += dt / ( spin.kind === 'roll' ? SPIN.roll : SPIN.time );
			if ( spin.t >= 1 ) {

				showTrick( TRICK_WORDS[ spin.kind ] );
				spin = null;

			}

		}

		trickShown = Math.max( 0, trickShown - dt );
		near = !! entry && entry.pivot.getWorldPosition( _a ).setY( pos.y ).distanceTo( pos ) < carSize + GET_IN;
		getIn.hidden = ! near;
		fuelBar.style.width = `${ 100 * fuelLeft / tank }%`;
		ui.querySelector( '.walk-fuel' ).classList.toggle( 'low', fuelLeft < tank * 0.25 );
		ui.querySelector( '.walk-fuel' ).classList.toggle( 'full', fuelLeft >= tank - 1e-3 );
		placeFigure( dt );
		placeCamera( dt );
		sound( dt );

	}

	// Moving by `move` (level), in sub-steps: into a wall it slides along it; the ground under it
	// stepped up onto (a step at most) and followed down (on the ground). `over`: a vault's, high
	// over what it's going over, so only its chest looks ahead. `low`: a slide's, only low down.
	function step( move, over = false, low = false ) {

		const length = move.length();
		if ( length < 1e-6 ) return;
		const n = Math.min( 8, Math.ceil( length / SUBSTEP ) );
		move.divideScalar( n );
		for ( let i = 0; i < n; i ++ ) {

			for ( const height of over ? [ CHEST ] : low ? [ LOW ] : [ KNEE, CHEST ] ) {

				const l = move.length();
				if ( l < 1e-6 ) break;
				_dir.copy( move ).divideScalar( l );
				const wall = wallAt( height, _dir, l + RADIUS );
				if ( ! wall ) continue;
				// Slid along it: the part of the move into it taken away (and of the velocity).
				const into = move.dot( _normal );
				if ( into < 0 ) {

					move.addScaledVector( _normal, - into );
					const vin = vel.x * _normal.x + vel.z * _normal.z;
					if ( vin < 0 ) {

						vel.x -= _normal.x * vin;
						vel.z -= _normal.z * vin;

					}

				}

				// Kept off it.
				const gap = wall.distance - RADIUS;
				if ( gap < 0 ) move.addScaledVector( _normal, Math.min( - gap, 0.05 ) );

			}

			last.copy( pos );
			pos.add( move );
			if ( grounded && ! over ) {

				// Following the ground: up a step, down a slope; off an edge, falling.
				const under = groundAt( pos.x, pos.z, pos.y + STEP + 0.05, STEP + 0.05 + 0.6 );
				if ( ! under ) grounded = false;
				else if ( ! under.flat && under.y > last.y + 0.05 ) pos.copy( last );
				else {

					pos.y = under.y;
					groundY = lastGround = under.y;

				}

			}

		}

	}

	// Up and down: gravity in the air (`g`), landing on what's under it, a ceiling over it.
	function fall( dt, g ) {

		if ( grounded ) {

			vel.y = 0;
			return;

		}

		vel.y -= g * dt;
		if ( vel.y > 0 && cast( _a.copy( pos ).addScaledVector( UP, 1.0 ), UP, 0.8 + vel.y * dt ) ) vel.y = 0;
		const dy = vel.y * dt;
		const under = groundAt( pos.x, pos.z, pos.y + 1.0, 1.0 + Math.max( 0, - dy ) + 0.05 );
		pos.y += dy;
		if ( under && vel.y <= 0 && pos.y <= under.y + 0.02 ) {

			pos.y = under.y;
			groundY = lastGround = under.y;
			land();

		}

	}

	// The body (BODY's capsule) pushed out of whatever it's in: level pushes only, so neither the
	// ground under it nor a ceiling moves it up or down. Each mesh near it gets three-mesh-bvh's
	// bounds tree the first time (raycast.js's lazy one, or here), so only its triangles near the body
	// are looked at.
	function keepOffWalls() {

		_segment.start.copy( pos ).addScaledVector( UP, BODY.low + RADIUS );
		_segment.end.copy( pos ).addScaledVector( UP, BODY.high - RADIUS );
		_sphere.center.copy( _segment.start ).add( _segment.end ).multiplyScalar( 0.5 );
		_sphere.radius = ( BODY.high - BODY.low ) / 2 + RADIUS;
		_push.set( 0, 0, 0 );
		for ( const root of getColliders() ) root.traverseVisible( object => {

			if ( ! object.isMesh || object.isInstancedMesh || object.isSkinnedMesh || ! object.geometry?.attributes.position ) return;
			const { geometry } = object;
			if ( geometry.boundingSphere === null ) geometry.computeBoundingSphere();
			const scale = object.matrixWorld.getMaxScaleOnAxis();
			if ( Math.abs( scale - 1 ) > 1e-3 ) return;
			const centre = _tri.copy( geometry.boundingSphere.center ).applyMatrix4( object.matrixWorld );
			if ( centre.distanceTo( _sphere.center ) > geometry.boundingSphere.radius + _sphere.radius ) return;
			if ( ! geometry.boundsTree ) computeBoundsTree.call( geometry );
			_inverse.copy( object.matrixWorld ).invert();
			_local.copy( _segment ).applyMatrix4( _inverse );
			_box.makeEmpty().expandByPoint( _local.start ).expandByPoint( _local.end ).expandByScalar( RADIUS );
			const twoSided = [ object.material ].flat().some( material => material?.side === DoubleSide );
			const before = _cap.copy( _local.start );
			const sx = before.x, sy = before.y, sz = before.z;
			geometry.boundsTree.shapecast( {

				intersectsBounds: box => box.intersectsBox( _box ),
				intersectsTriangle: triangle => {

					const distance = triangle.closestPointToSegment( _local, _tri, _a );
					if ( distance >= RADIUS || distance < 1e-6 ) return;
					// (Only what faces the body: a wall seen from behind is skipped.)
					triangle.getNormal( _b );
					_c.copy( _a ).sub( _tri );
					if ( _c.dot( _b ) < 0 && ! twoSided ) return;
					_c.normalize().multiplyScalar( RADIUS - distance );
					_local.start.add( _c );
					_local.end.add( _c );

				},

			} );
			// How far the segment moved, back in the scene's frame.
			_a.set( _local.start.x - sx, _local.start.y - sy, _local.start.z - sz ).transformDirection( object.matrixWorld ).multiplyScalar( Math.hypot( _local.start.x - sx, _local.start.y - sy, _local.start.z - sz ) );
			_push.add( _a );
			_segment.start.add( _a );
			_segment.end.add( _a );

		} );
		_push.y = 0;
		const l = _push.length();
		if ( l < 1e-4 ) return;
		// (Never more than a step at a time: anything bigger is a mesh it's well inside, not a wall.)
		if ( l > SUBSTEP ) _push.multiplyScalar( SUBSTEP / l );
		pos.add( _push );
		_push.normalize();
		const vin = vel.x * _push.x + vel.z * _push.z;
		if ( vin < 0 ) {

			vel.x -= _push.x * vin;
			vel.z -= _push.z * vin;

		}

	}

	// Under the world (see RESCUE): back up on the ground over it, if there's any; on the ground, it
	// checks the ground's still there (it may have sharpened to lower down, or dropped out).
	function keepOnGround() {

		if ( grounded ) {

			if ( ! groundAt( pos.x, pos.z, pos.y + STEP + 0.05, STEP + 0.05 + 0.3 ) ) grounded = false;
			return;

		}

		if ( vel.y > 0 || groundAt( pos.x, pos.z, pos.y + 0.5, RESCUE.void ) ) return;
		const over = groundAt( pos.x, pos.z, pos.y + RESCUE.rise, RESCUE.rise );
		if ( ! over ) return;
		pos.y = over.y;
		groundY = lastGround = over.y;
		land();

	}

	function land() {

		grounded = true;
		wallUsed = false;
		vel.y = 0;
		// Down before a flip's done: upright on its feet all the same.
		spin = null;
		if ( move?.kind === 'wall' ) move = null;

	}

	function placeFigure( dt ) {

		holder.position.copy( pos );
		holder.rotation.set( 0, headingToYaw( heading ), 0 );
		holder.visible = cameraMode === 'chase';
		contact.visible = holder.visible && grounded && surface.y >= FLOOR && sampledAt.distanceToSquared( pos ) < 0.01;
		if ( contact.visible ) {

			contact.position.copy( sampledAt ).addScaledVector( surface, 0.025 );
			contact.quaternion.setFromUnitVectors( UP, surface );

		}
		// Tipped forward flying (banked into a turn), and over in a flip or a roll.
		const turning = MathUtils.clamp( ( held( 'KeyD', 'ArrowRight' ) ? 1 : 0 ) - ( held( 'KeyA', 'ArrowLeft' ) ? 1 : 0 ) + stick.x, - 1, 1 );
		const k = spin ? spin.t * spin.t * ( 3 - 2 * spin.t ) : 0;
		const round = k * Math.PI * 2;
		tilt.rotation.set( - fly * FLY.pitch - ( spin?.kind === 'flip' ? round : 0 ) + ( spin?.kind === 'back' ? round : 0 ), 0, - turning * fly * 0.5 + ( spin?.kind === 'roll' ? - spin.side * round : 0 ) );
		const air = grounded || move?.kind === 'vault' ? 0 : Math.min( 1, airTime * 4 );
		const speed = Math.hypot( vel.x, vel.z );
		const tuck = spin && spin.kind !== 'roll' ? Math.sin( spin.t * Math.PI ) : 0;
		figure?.pose( {
			phase, speed: grounded || move?.kind === 'wall' ? speed : 0, air: move?.kind === 'wall' ? 0 : air * ( 1 - fly ), jet: jetOn,
			slide: move?.kind === 'slide' ? 1 : 0,
			climb: move?.kind === 'ledge' ? 1 - Math.min( 1, move.t / LEDGE.time ) : move?.kind === 'vault' ? 0.6 : 0,
			wall: move?.kind === 'wall' ? move.side : 0,
			fly, tuck, airSpeed: Math.hypot( vel.x, vel.y, vel.z ),
		}, dt );
		if ( fallback ) fallback.scale.y = move?.kind === 'slide' ? 0.55 : 1;
		pack.burn( jetOn > 0, clock );

	}

	function placeCamera( dt ) {

		// Swung back behind after a while of moving, unless being dragged.
		const moving = Math.hypot( vel.x, vel.z ) > 0.5;
		if ( ! look.held && moving ) {

			look.idle += dt;
			if ( look.idle > 1.5 ) look.yaw *= Math.exp( - dt * 2.5 );

		} else if ( ! moving ) look.idle = 0;
		const yaw = heading + look.yaw;
		forwardOf( yaw, _dir );
		const head = _target.copy( pos ).addScaledVector( UP, ( move?.kind === 'slide' ? SLIDE.height : HEAD ) * size );
		if ( cameraMode === 'eyes' ) {

			camera.position.copy( pos ).addScaledVector( UP, ( move?.kind === 'slide' ? SLIDE.height : EYE ) * size );
			const tilt = Math.tan( look.pitch * MathUtils.DEG2RAD + 0.14 );
			_look.copy( camera.position ).addScaledVector( _dir, 10 ).addScaledVector( UP, 10 * tilt );
			camera.lookAt( _look );
			haveCam = false;
			return;

		}

		const back = CAM.back * zoom * ( 1 + fly * 0.7 );
		const swing = - look.pitch * MathUtils.DEG2RAD;
		// Over the right shoulder.
		_c.set( - _dir.z, 0, _dir.x ).multiplyScalar( - CAM.right );
		_a.copy( head ).add( _c ).addScaledVector( _dir, - back * Math.cos( swing ) ).addScaledVector( UP, CAM.up + back * Math.sin( swing ) );
		_a.y = Math.max( _a.y, pos.y + 0.3 );
		// Smooth first, then test the actual sightline. Pull in immediately at a wall
		// and ease back out when clear, using the same single ray per frame.
		if ( ! haveCam ) camAt.copy( _a );
		else camAt.lerp( _a, 1 - Math.exp( - dt * 10 ) );
		_b.subVectors( camAt, head );
		const d = _b.length();
		if ( d > 1e-6 ) {

			_b.divideScalar( d );
			const hit = cast( head, _b, d + CAM.clear );
			if ( hit ) camAt.copy( head ).addScaledVector( _b, Math.max( 0, hit.distance - CAM.clear ) );

		}
		haveCam = true;
		camera.position.copy( camAt );
		_look.copy( head ).add( _c ).addScaledVector( _dir, 3 ).addScaledVector( UP, 0.1 + ( look.pitch > 0 ? 3 * Math.tan( look.pitch * MathUtils.DEG2RAD ) : 0 ) );
		camera.lookAt( _look );

	}

	// The jetpack's roar: noise, louder as it fires.
	let audio = null;
	function sound( dt ) {

		if ( ! jetOn && ! audio ) return;
		try {

			if ( ! audio ) {

				const ctx = new ( window.AudioContext || window.webkitAudioContext )();
				const buffer = ctx.createBuffer( 1, ctx.sampleRate, ctx.sampleRate );
				const data = buffer.getChannelData( 0 );
				for ( let i = 0; i < data.length; i ++ ) data[ i ] = Math.random() * 2 - 1;
				const noise = ctx.createBufferSource();
				noise.buffer = buffer;
				noise.loop = true;
				const filter = ctx.createBiquadFilter();
				filter.type = 'lowpass';
				filter.frequency.value = 900;
				const gain = ctx.createGain();
				gain.gain.value = 0;
				noise.connect( filter ).connect( gain ).connect( ctx.destination );
				noise.start();
				audio = { ctx, gain, filter };

			}

			const want = jetOn && api.active && ! paused ? 0.22 : 0;
			const now = audio.ctx.currentTime;
			audio.gain.gain.setTargetAtTime( want, now, 0.08 );
			audio.filter.frequency.setTargetAtTime( 700 + 500 * Math.random(), now, 0.05 );

		} catch {

			audio = { ctx: { currentTime: 0 }, gain: { gain: { setTargetAtTime() {} } }, filter: { frequency: { setTargetAtTime() {} } } };

		}

	}

	const api = {
		active: false,
		// The figure (and its jetpack), for its shadow (drive-sun-shadow.js); hidden when the camera's
		// its eyes.
		get figure() {

			return holder;

		},
		get position() {

			return pos;

		},
		get heading() {

			return heading;

		},
		get grounded() {

			return grounded;

		},
		get near() {

			return near;

		},
		get move() {

			return move?.kind ?? null;

		},
		get fuel() {

			return fuelLeft;

		},
		get velocity() {

			return vel;

		},
		get cameraMode() {

			return cameraMode;

		},
		get flying() {

			return fly;

		},
		get spin() {

			return spin?.kind ?? null;

		},
		// The Garage's "You" tab changed: dressed again as it now says.
		redress() {

			if ( api.active ) dress( dressed );

		},
		// Out of `ride` (its entry, parked), standing at `at` (the scene's frame: feet, or eyes with
		// `eyes`), facing `facing` (°), dressed as its driver was ({ suit, helmet, visor, cap }).
		start( { ride, at, facing, eyes = true, dressed = {} } ) {

			entry = ride;
			pos.copy( at );
			if ( eyes ) pos.y -= 1.7;
			heading = facing;
			vel.set( 0, 0, 0 );
			move = null;
			look.yaw = 0;
			look.pitch = - 8;
			paused = false;
			fuelLeft = fuel();
			jetOn = 0;
			fly = 0;
			spin = null;
			_box.setFromObject( ride.pivot );
			_box.getSize( _a );
			carSize = Math.max( 1, Math.hypot( _a.x, _a.z ) / 2 );
			// Onto the ground under where it stepped out.
			const g = groundAt( pos.x, pos.z, pos.y + 2, 30 );
			if ( g ) pos.y = g.y;
			grounded = !! g;
			groundY = lastGround = pos.y;
			haveCam = false;
			hideDriver( true );
			dress( dressed );
			holder.visible = true;
			ui.hidden = false;
			api.active = true;
			placeFigure( 0 );
			placeCamera( 0 );

		},
		stop() {

			if ( ! api.active ) return;
			api.active = false;
			paused = false;
			hideDriver( false );
			holder.visible = false;
			contact.visible = false;
			surface.set( 0, 0, 0 );
			ui.hidden = true;
			keys.clear();
			touchKeys.clear();
			jetOn = 0;
			sound( 0 );
			entry = null;

		},
		pause( on ) {

			paused = on;
			ui.hidden = on || ! api.active;
			keys.clear();
			touchKeys.clear();
			jetOn = 0;
			sound( 0 );

		},
		update,
		backToRide,
		// The scene's frame moved under it (main.js's shiftTo on a small world): `matrix` (turning and
		// moving only) carries where it is, which way it goes and faces, and its camera.
		transform( matrix ) {

			if ( ! api.active ) return;
			_q.setFromRotationMatrix( matrix );
			pos.applyMatrix4( matrix );
			vel.applyQuaternion( _q );
			camAt.applyMatrix4( matrix );
			if ( surface.lengthSq() > 0 ) {

				sampledAt.applyMatrix4( matrix );
				surface.applyQuaternion( _q );
				contact.position.applyMatrix4( matrix );
				contact.quaternion.premultiply( _q );

			}
			forwardOf( heading, _a ).applyQuaternion( _q );
			heading = MathUtils.euclideanModulo( Math.atan2( - _a.x, _a.z ) * MathUtils.RAD2DEG, 360 );
			if ( move?.normal ) move.normal.applyQuaternion( _q );
			if ( move?.from?.isVector3 ) move.from.applyMatrix4( matrix );
			if ( move?.to?.isVector3 ) move.to.applyMatrix4( matrix );
			groundY = lastGround = pos.y;

		},
	};

	// The ride's own driver, out of its seat while you walk (figure.js's driver bodies).
	function hideDriver( out ) {

		entry?.pivot.traverse( o => {

			if ( o.userData.figure || o.userData.dress ) o.visible = ! out;

		} );

	}

	return api;

}

// How the ride's driver is dressed (figure.js's driver(): its body's userData.figure), for walking
// out of it in the same suit.
export function dressOf( entry ) {

	let found = null;
	entry?.pivot.traverse( o => {

		if ( ! found && ( o.userData.dress || o.userData.figure ) ) found = o.userData.dress ?? o.userData.figure;

	} );
	return found ? { suit: found.suit, helmet: found.helmet, visor: found.visor, cap: found.cap } : {};

}
