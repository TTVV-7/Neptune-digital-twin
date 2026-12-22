import './rocket.css';
import {
	AdditiveBlending, AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry,
	CylinderGeometry, DirectionalLight, Group, IcosahedronGeometry, LineBasicMaterial, LineSegments, MathUtils, Mesh,
	MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Points, PointsMaterial, Scene, SphereGeometry, Sprite,
	SpriteMaterial, SRGBColorSpace, TextureLoader, TorusGeometry, Vector2, Vector3,
} from 'three';
import { ARRIVE, BELT, BOOSTER, LAUNCH, PLACES, RINGS, ROCKS, crossesBelt, destinations, distanceKm, kmText, speedText, tripSeconds } from './rocket-rules.js';
import { ORRERY_FILES } from './orrery-bodies.js';
import { WORLDS } from './worlds.js';
import { loadArt } from './rides/art.js';

// Rocket mode (docs/world-drive.md, "Rocket mode"): fly from one world to another. A lazy chunk of its
// own (main.js imports it the first time a rocket's asked for), with its styles (rocket.css); its
// only pictures are the orrery's own (/orrery/<world>.webp), so a flight fetches nothing new beyond
// the two worlds' small pictures.
//
// Two things here:
//
// openPicker( { from, pro, onPick, onClose } ) → { close() }
//   The "Launch to…" sheet: every other world, each with its trip's length, the Supporter Pass ones
//   locked without the pass (picking one is still a pick: main.js shows the pass).
//
// createFlight( { renderer, from, to, reducedMotion, touch, onArrive, onAbort } )
//   → { render( dt ), abort(), dispose(), phase, progress }
//   The flight, drawn by the page's own renderer into its canvas (main.js calls render( dt ) each
//   frame in place of its own drawing while it's on: no second WebGL context), with its HUD in a
//   layer of its own over the page. Three parts: the launch (LAUNCH s: the rocket lifts off the
//   world it left, which falls away), the trip (tripSeconds: the world it's going to grows ahead;
//   boost rings to steer through, the booster, and rocks in the asteroid belt) and the coming in
//   (ARRIVE s: that world fills the screen and the screen goes white). onArrive( { rings, seconds } )
//   once it's done; onAbort() if it's given up (✕ or Esc). Either way main.js disposes it.

// The scene's sizes (its own units). The rocket flies at z = 0 facing -z; the world it's going to
// sits ahead, from FAR out at the start to just over its radius at the end.
const PLANET = 60;
const FAR = 3200;
const STARS = 1400;
const STREAKS = 200;
const STREAK_DEPTH = 640;
// How far the rocket can be steered from the middle (across, on a wide screen; a narrower one's
// less, by its shape: spanFor), and how quickly.
const SPAN = new Vector2( 14, 8 );
const spanFor = ( aspect, out ) => out.set( MathUtils.clamp( aspect * 9, 5, SPAN.x ), SPAN.y );
const STEER = 46;
const DAMP = 5;
// How fast the scenery goes past (units/s) at the trip's plain speed.
const PACE = 150;
const SPAWN_Z = - 560;
// Where the camera watches the launch from.
const SIDE = new Vector3( 13, 1.5, 12 );
const STAND_IN = { earth: '#3b6ea8', moon: '#9b9b98', mars: '#b4643d', vesta: '#8e877b', ceres: '#6d6a67', mercury: '#9a8f86', venus: '#c98a4a', phobos: '#6e625a', pluto: '#c9a888', charon: '#8f8b86', enceladus: '#dfe7ee', deimos: '#8a7f74', bennu: '#4a4846' };

function el( tag, props = {}, ...children ) {

	const node = document.createElement( tag );
	for ( const [ key, value ] of Object.entries( props ) ) {

		if ( key === 'text' ) node.textContent = value;
		else if ( key === 'class' ) node.className = value;
		else node.setAttribute( key, value );

	}

	node.append( ...children.filter( Boolean ) );
	return node;

}

// --- the picker ---

export function openPicker( { from, pro = false, onPick, onClose } ) {

	// (The rocket's art, on its way while a world is picked.)
	loadArt( 'rocket' );

	const list = destinations( from, { pro } ).sort( ( a, b ) => a.km - b.km );
	const dialog = el( 'dialog', { class: 'rocket-pick', 'aria-labelledby': 'rocket-pick-title' },
		el( 'h2', { id: 'rocket-pick-title', text: '🚀 Launch to…' } ),
		el( 'p', { class: 'rocket-pick-lede', text: 'Steer through the rings to get there faster.' } ),
		el( 'div', { class: 'rocket-pick-list', role: 'list' }, ...list.map( world => el( 'button', {
			type: 'button',
			class: `rocket-pick-world${ world.locked ? ' locked' : '' }`,
			'data-world': world.id,
			role: 'listitem',
			'aria-label': `${ world.name }, about ${ world.seconds } seconds${ world.locked ? ', Supporter Pass' : '' }`,
		},
		el( 'img', { src: `${ ORRERY_FILES }${ world.id }.webp`, alt: '', width: '40', height: '40', loading: 'lazy', style: `background:${ STAND_IN[ world.id ] ?? '#777' }` } ),
		el( 'b', { text: world.name } ),
		el( 'small', { text: world.locked ? '🔒\u00a0Supporter Pass' : `${ kmText( world.km ) } · ~${ world.seconds } s` } ) ) ) ),
		el( 'button', { type: 'button', class: 'rocket-pick-cancel', text: 'Not now' } ),
	);
	let done = false;
	const close = ( picked = null ) => {

		if ( done ) return;
		done = true;
		if ( dialog.open ) dialog.close();
		dialog.remove();
		if ( picked ) onPick?.( picked );
		else onClose?.();

	};

	dialog.addEventListener( 'click', event => {

		const world = event.target.closest( '[data-world]' );
		if ( world ) close( world.dataset.world );
		else if ( event.target.closest( '.rocket-pick-cancel' ) || event.target === dialog ) close();

	} );
	dialog.addEventListener( 'cancel', event => {

		event.preventDefault();
		close();

	} );
	// (The game's keys aren't for here: an M or an L shouldn't reach main.js.)
	dialog.addEventListener( 'keydown', event => event.stopPropagation() );
	document.body.append( dialog );
	dialog.showModal();
	dialog.querySelector( '.rocket-pick-world:not( .locked )' )?.focus();
	return { close: () => close() };

}

// --- the flight ---

function glowTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const g = canvas.getContext( '2d' );
	const gradient = g.createRadialGradient( 64, 64, 0, 64, 64, 64 );
	gradient.addColorStop( 0, 'rgba(255,250,230,1)' );
	gradient.addColorStop( 0.18, 'rgba(255,226,140,0.9)' );
	gradient.addColorStop( 0.5, 'rgba(255,190,80,0.18)' );
	gradient.addColorStop( 1, 'rgba(255,170,60,0)' );
	g.fillStyle = gradient;
	g.fillRect( 0, 0, 128, 128 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

function makeRocket() {

	const rocket = new Group();
	const white = new MeshStandardMaterial( { color: 0xf2f2f0, roughness: 0.45, metalness: 0.2 } );
	const red = new MeshStandardMaterial( { color: 0xe0342b, roughness: 0.5, metalness: 0.1 } );
	const glass = new MeshStandardMaterial( { color: 0x6fc3ff, roughness: 0.15, metalness: 0.5, emissive: 0x15405e } );
	const body = new Mesh( new CylinderGeometry( 0.62, 0.72, 3.2, 20 ), white );
	const nose = new Mesh( new ConeGeometry( 0.62, 1.5, 20 ), red );
	nose.position.y = 2.35;
	const porthole = new Mesh( new SphereGeometry( 0.26, 16, 12 ), glass );
	porthole.position.set( 0, 0.7, 0.58 );
	porthole.scale.z = 0.5;
	rocket.add( body, nose, porthole );
	for ( let i = 0; i < 3; i ++ ) {

		const fin = new Mesh( new BoxGeometry( 0.1, 1.2, 0.9 ), red );
		const turn = i / 3 * Math.PI * 2;
		fin.position.set( Math.sin( turn ) * 0.85, - 1.2, Math.cos( turn ) * 0.85 );
		fin.rotation.y = turn;
		fin.userData.fin = true;
		rocket.add( fin );

	}

	const flame = new Mesh( new ConeGeometry( 0.5, 2.6, 14, 1, true ), new MeshBasicMaterial( { color: 0xffa040, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false } ) );
	flame.rotation.x = Math.PI;
	flame.position.y = - 2.9;
	const core = new Mesh( new ConeGeometry( 0.28, 1.6, 12, 1, true ), new MeshBasicMaterial( { color: 0xfff2c0, transparent: true, opacity: 0.95, blending: AdditiveBlending, depthWrite: false } ) );
	core.rotation.x = Math.PI;
	core.position.y = - 2.4;
	rocket.add( flame, core );
	rocket.userData = { flame, core };
	// Its Blender art (scripts/blender/rocket.py), once that's loaded, in place of what's drawn here:
	// the flame stays.
	loadArt( 'rocket' ).then( art => {

		if ( ! art ) return;
		for ( const part of [ body, nose, porthole, ...rocket.children.filter( c => c.userData.fin ) ] ) {

			part.removeFromParent();
			part.geometry.dispose();

		}

		rocket.add( art.clone() );

	} );
	return rocket;

}

// The flame under a car taking off from the ground (main.js's liftoff, before the flight): two
// cones pointing down its own -y, to go on its pivot; set( power ) each frame, dispose() after.
export function makeThruster( size = 1 ) {

	const group = new Group();
	const outer = new Mesh( new ConeGeometry( 0.7 * size, 3.4 * size, 14, 1, true ), new MeshBasicMaterial( { color: 0xffa040, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false } ) );
	const inner = new Mesh( new ConeGeometry( 0.35 * size, 2 * size, 12, 1, true ), new MeshBasicMaterial( { color: 0xfff2c0, transparent: true, opacity: 0.95, blending: AdditiveBlending, depthWrite: false } ) );
	for ( const [ cone, drop ] of [ [ outer, 1.7 ], [ inner, 1 ] ] ) {

		cone.rotation.x = Math.PI;
		cone.position.y = - drop * size;
		group.add( cone );

	}

	return {
		group,
		set( power ) {

			const flicker = 0.85 + Math.random() * 0.3;
			group.scale.set( 1, Math.max( 0.01, power * flicker ), 1 );

		},
		dispose() {

			group.removeFromParent();
			for ( const cone of [ outer, inner ] ) cone.geometry.dispose(), cone.material.dispose();

		},
	};

}

// (launched: the car has already taken off from the ground, main.js's liftoff: no launch here, the
// trip from the first frame, the screen fading in from white.)
export function createFlight( { renderer, from, to, reducedMotion = () => false, touch = false, launched = false, onArrive, onAbort } ) {

	const trip = tripSeconds( from, to );
	const km = distanceKm( from, to );
	const belt = crossesBelt( from, to );
	const fromAu = PLACES[ from ]?.au ?? 1;
	const toAu = PLACES[ to ]?.au ?? 1;

	// --- the scene ---

	const scene = new Scene();
	scene.background = new Color( 0x02030a );
	const size = renderer.getSize( new Vector2() );
	const camera = new PerspectiveCamera( 62, size.x / Math.max( 1, size.y ), 0.1, 9000 );
	const span = spanFor( camera.aspect, new Vector2() );
	const disposables = [];
	const keep = thing => ( disposables.push( thing ), thing );

	// The stars, far out all round.
	const starPositions = new Float32Array( STARS * 3 );
	for ( let i = 0; i < STARS; i ++ ) {

		const u = Math.random() * 2 - 1;
		const turn = Math.random() * Math.PI * 2;
		const r = Math.sqrt( 1 - u * u );
		starPositions.set( [ Math.cos( turn ) * r * 6000, u * 6000, Math.sin( turn ) * r * 6000 ], i * 3 );

	}

	const starGeometry = keep( new BufferGeometry() );
	starGeometry.setAttribute( 'position', new BufferAttribute( starPositions, 3 ) );
	scene.add( new Points( starGeometry, keep( new PointsMaterial( { color: 0xdfe6ff, size: 1.6, sizeAttenuation: false } ) ) ) );

	// The streaks going past: what makes it feel fast.
	const streakPositions = new Float32Array( STREAKS * 6 );
	const streaks = [];
	for ( let i = 0; i < STREAKS; i ++ ) streaks.push( { x: ( Math.random() - 0.5 ) * 160, y: ( Math.random() - 0.5 ) * 100, z: - Math.random() * STREAK_DEPTH } );
	const streakGeometry = keep( new BufferGeometry() );
	streakGeometry.setAttribute( 'position', new BufferAttribute( streakPositions, 3 ) );
	const streakMaterial = keep( new LineBasicMaterial( { color: 0xbfd4ff, transparent: true, opacity: 0, depthWrite: false } ) );
	const streakLines = new LineSegments( streakGeometry, streakMaterial );
	streakLines.frustumCulled = false;
	scene.add( streakLines );

	// The Sun, off to one side, and its light.
	const sunDirection = new Vector3( - 1, 0.45, - 1.1 ).normalize();
	const sun = new Sprite( keep( new SpriteMaterial( { map: keep( glowTexture() ), blending: AdditiveBlending, depthWrite: false, transparent: true } ) ) );
	const sunSize = 900 / Math.max( 0.35, Math.sqrt( ( fromAu + toAu ) / 2 ) );
	sun.scale.set( sunSize, sunSize, 1 );
	sun.position.copy( sunDirection ).multiplyScalar( 5000 );
	scene.add( sun );
	const light = new DirectionalLight( 0xffffff, 2.6 );
	light.position.copy( sunDirection ).multiplyScalar( 100 );
	scene.add( light, new AmbientLight( 0xffffff, 0.35 ) );

	// The two worlds, on the orrery's pictures.
	const loader = new TextureLoader();
	const sphere = keep( new SphereGeometry( PLANET, 64, 32 ) );
	function world( id ) {

		const material = keep( new MeshStandardMaterial( { color: STAND_IN[ id ] ?? '#888888', roughness: 1, metalness: 0 } ) );
		loader.load( `${ ORRERY_FILES }${ id }.webp`, texture => {

			if ( disposed ) return texture.dispose();
			texture.colorSpace = SRGBColorSpace;
			keep( texture );
			material.map = texture;
			material.color.set( 0xffffff );
			material.needsUpdate = true;

		}, undefined, () => {} );
		const mesh = new Mesh( sphere, material );
		scene.add( mesh );
		return mesh;

	}

	const leaving = world( from );
	const going = world( to );
	going.rotation.y = Math.random() * Math.PI * 2;

	const rocket = makeRocket();
	scene.add( rocket );
	rocket.traverse( node => {

		if ( node.isMesh ) keep( node.geometry ), keep( node.material );

	} );

	// The boost rings and the rocks, each a pool used over and over.
	const ringGeometry = keep( new TorusGeometry( RINGS.reach, 0.32, 10, 40 ) );
	const ringMaterial = keep( new MeshStandardMaterial( { color: 0xffc83a, emissive: 0xffa400, emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.6 } ) );
	const ringHitMaterial = keep( new MeshBasicMaterial( { color: 0x7dff9a, transparent: true, opacity: 0.8 } ) );
	const rings = [];
	const rockGeometry = keep( new IcosahedronGeometry( 1, 0 ) );
	const rockMaterial = keep( new MeshStandardMaterial( { color: 0x8a8174, roughness: 1, flatShading: true } ) );
	const rocks = [];

	// --- the HUD ---

	const hud = el( 'section', { class: `rocket-hud${ touch ? ' touch' : '' }`, 'aria-label': 'Rocket' } );
	const stage = el( 'div', { class: 'rocket-stage' } );
	const title = el( 'b', { class: 'rocket-route', text: `${ WORLDS[ from ]?.name ?? from } → ${ WORLDS[ to ]?.name ?? to }` } );
	const left = el( 'span', { class: 'rocket-left' } );
	const speed = el( 'span', { class: 'rocket-speed' } );
	const barFill = el( 'i' );
	const fuelFill = el( 'i' );
	const ringCount = el( 'span', { class: 'rocket-rings', text: 'Rings 0' } );
	const hint = el( 'p', { class: 'rocket-hint', role: 'status', text: 'Liftoff!' } );
	const abortButton = el( 'button', { type: 'button', class: 'rocket-abort', 'aria-label': 'Abort the flight', title: 'Abort (Esc)', text: '✕' } );
	const boostButton = el( 'button', { type: 'button', class: 'rocket-boost', text: 'BOOST', 'aria-label': 'Boost' } );
	const fade = el( 'div', { class: `rocket-fade${ launched ? ' on out' : '' }` } );
	if ( launched ) requestAnimationFrame( () => requestAnimationFrame( () => fade.classList.remove( 'on' ) ) );
	hud.append( stage,
		el( 'div', { class: 'rocket-top' }, title, left, speed ),
		el( 'div', { class: 'rocket-bar', 'aria-hidden': 'true' }, barFill ),
		el( 'div', { class: 'rocket-side' }, ringCount, el( 'div', { class: 'rocket-fuel', 'aria-hidden': 'true' }, fuelFill ) ),
		hint, abortButton, ...touch ? [ boostButton ] : [], fade );
	document.body.append( hud );
	document.body.dataset.rocket = 'on';

	// --- the controls ---

	const keys = new Set();
	const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
	let boostHeld = false;
	const onKey = event => {

		if ( event.ctrlKey || event.metaKey || event.altKey ) return;
		if ( event.type === 'keydown' && event.code === 'Escape' ) {

			event.preventDefault();
			abort();
			return;

		}

		if ( ! /^(Arrow|Key[WASDB]$|Space$|Shift)/.test( event.code ) ) return;
		event.preventDefault();
		if ( event.type === 'keydown' ) keys.add( event.code );
		else keys.delete( event.code );

	};

	const blur = () => {

		keys.clear();
		boostHeld = false;
		stick.id = null;

	};

	const onDown = event => {

		if ( stick.id !== null ) return;
		stick.id = event.pointerId;
		stick.x0 = event.clientX;
		stick.y0 = event.clientY;
		stick.x = stick.y = 0;
		stage.setPointerCapture?.( event.pointerId );

	};

	const onMove = event => {

		if ( event.pointerId !== stick.id ) return;
		stick.x = MathUtils.clamp( ( event.clientX - stick.x0 ) / 60, - 1, 1 );
		stick.y = MathUtils.clamp( ( stick.y0 - event.clientY ) / 60, - 1, 1 );

	};

	const onUp = event => {

		if ( event.pointerId !== stick.id ) return;
		stick.id = null;
		stick.x = stick.y = 0;

	};

	window.addEventListener( 'keydown', onKey, true );
	window.addEventListener( 'keyup', onKey, true );
	window.addEventListener( 'blur', blur );
	stage.addEventListener( 'pointerdown', onDown );
	stage.addEventListener( 'pointermove', onMove );
	stage.addEventListener( 'pointerup', onUp );
	stage.addEventListener( 'pointercancel', onUp );
	abortButton.addEventListener( 'click', () => abort() );
	boostButton.addEventListener( 'pointerdown', event => ( event.preventDefault(), boostHeld = true ) );
	for ( const type of [ 'pointerup', 'pointercancel', 'pointerleave' ] ) boostButton.addEventListener( type, () => ( boostHeld = false ) );

	// --- the flight's state ---

	let phase = launched ? 'trip' : 'launch';
	let time = 0;
	let progress = 0;
	let burst = 0;
	let slow = 1;
	let fuel = 1;
	let ringTimer = 0.6;
	let rockTimer = 0;
	let hits = 0;
	let shake = 0;
	let flown = 0;
	let disposed = false;
	let ended = false;
	let lastText = 0;
	let hintTimer = 0;
	let ringsHit = 0;
	let streak = 0;
	let beltSaid = false;
	const position = new Vector2();
	const velocity = new Vector2();
	let ringAt = new Vector2();
	const chase = new Vector3();
	const jolt = new Vector3();

	function say( text, seconds = 2.2 ) {

		hint.textContent = text;
		hint.classList.add( 'shown' );
		hintTimer = seconds;

	}

	function spawnRing() {

		// Each near the last, so they make a line to follow.
		ringAt = new Vector2( MathUtils.clamp( ringAt.x + ( Math.random() - 0.5 ) * 14, - span.x + 3, span.x - 3 ), MathUtils.clamp( ringAt.y + ( Math.random() - 0.5 ) * 9, - span.y + 2, span.y - 2 ) );
		let ring = rings.find( one => ! one.visible );
		if ( ! ring ) {

			ring = new Mesh( ringGeometry, ringMaterial );
			rings.push( ring );
			scene.add( ring );

		}

		ring.material = ringMaterial;
		ring.position.set( ringAt.x, ringAt.y, SPAWN_Z );
		ring.scale.setScalar( 1 );
		ring.userData.hit = false;
		ring.visible = true;

	}

	function spawnRock() {

		let rock = rocks.find( one => ! one.visible );
		if ( ! rock ) {

			rock = new Mesh( rockGeometry, rockMaterial );
			rocks.push( rock );
			scene.add( rock );

		}

		const scale = 0.8 + Math.random() * 2.2;
		rock.scale.set( scale, scale * ( 0.6 + Math.random() * 0.5 ), scale * ( 0.7 + Math.random() * 0.5 ) );
		rock.position.set( ( Math.random() - 0.5 ) * span.x * 2.4, ( Math.random() - 0.5 ) * span.y * 2.4, SPAWN_Z );
		rock.rotation.set( Math.random() * 6, Math.random() * 6, 0 );
		rock.userData.spin = ( Math.random() - 0.5 ) * 3;
		rock.userData.size = scale;
		rock.visible = true;

	}

	function inBelt() {

		if ( ! belt ) return false;
		const au = fromAu + ( toAu - fromAu ) * progress;
		return au > BELT[ 0 ] && au < BELT[ 1 ];

	}

	// --- each frame ---

	function step( dt ) {

		time += dt;
		const still = reducedMotion();

		// Steering, from the keys or the stick (none while launching).
		const steering = phase === 'trip';
		const sx = steering ? MathUtils.clamp( ( keys.has( 'ArrowRight' ) || keys.has( 'KeyD' ) ) - ( keys.has( 'ArrowLeft' ) || keys.has( 'KeyA' ) ) + stick.x, - 1, 1 ) : 0;
		const sy = steering ? MathUtils.clamp( ( keys.has( 'ArrowUp' ) || keys.has( 'KeyW' ) ) - ( keys.has( 'ArrowDown' ) || keys.has( 'KeyS' ) ) + stick.y, - 1, 1 ) : 0;
		velocity.x += ( sx * STEER - velocity.x * DAMP ) * dt;
		velocity.y += ( sy * STEER - velocity.y * DAMP ) * dt;
		position.addScaledVector( velocity, dt );
		position.x = MathUtils.clamp( position.x, - span.x, span.x );
		position.y = MathUtils.clamp( position.y, - span.y, span.y );

		// The booster.
		const firing = phase === 'trip' && fuel > 0.02 && ( boostHeld || keys.has( 'Space' ) || keys.has( 'ShiftLeft' ) || keys.has( 'ShiftRight' ) || keys.has( 'KeyB' ) );
		fuel = MathUtils.clamp( fuel + ( firing ? - BOOSTER.drain : BOOSTER.fill ) * dt, 0, 1 );
		burst = Math.max( 0, burst - RINGS.fade * dt );
		slow += ( 1 - slow ) * Math.min( 1, dt * 1.4 );
		const pace = ( 1 + burst * ( RINGS.burst - 1 ) + ( firing ? BOOSTER.speed - 1 : 0 ) ) * slow;

		// The parts of the flight.
		let launch = 1;
		if ( phase === 'launch' ) {

			launch = MathUtils.clamp( time / LAUNCH, 0, 1 );
			if ( time >= LAUNCH ) {

				phase = 'trip';
				time = 0;
				say( touch ? 'Drag to steer through the rings · hold BOOST' : 'Steer through the rings (WASD) · Shift boosts', 4 );

			}

		} else if ( phase === 'trip' ) {

			progress = Math.min( 1, progress + pace * dt / trip );
			flown += pace * dt;
			if ( progress >= 1 ) {

				phase = 'arrive';
				time = 0;
				say( `Coming in to ${ WORLDS[ to ]?.name ?? to }…`, ARRIVE + 1 );

			}

		} else if ( phase === 'arrive' && time >= ARRIVE && ! ended ) {

			ended = true;
			onArrive?.( { rings: ringsHit, seconds: Math.round( flown ) } );
			return;

		}

		const worldSpeed = PACE * ( phase === 'launch' ? launch * launch : phase === 'arrive' ? 1 - time / ARRIVE * 0.7 : pace );

		// The rings: met as each one crosses the rocket's plane.
		if ( phase === 'trip' && progress < 0.94 ) {

			ringTimer -= dt * pace;
			if ( ringTimer <= 0 ) {

				ringTimer += RINGS.every;
				spawnRing();

			}

			if ( inBelt() ) {

				rockTimer -= dt * pace;
				if ( rockTimer <= 0 ) {

					rockTimer += ROCKS.every;
					spawnRock();

				}

			}

		}

		for ( const ring of rings ) {

			if ( ! ring.visible ) continue;
			const z = ring.position.z;
			ring.position.z += worldSpeed * dt;
			ring.rotation.z += dt * 0.8;
			if ( ! ring.userData.hit && z < 0 && ring.position.z >= 0 ) {

				const dx = ring.position.x - position.x;
				const dy = ring.position.y - position.y;
				if ( dx * dx + dy * dy < ( RINGS.reach * 0.9 ) ** 2 ) {

					ring.userData.hit = true;
					ring.material = ringHitMaterial;
					ringsHit ++;
					streak ++;
					burst = 1;
					fuel = Math.min( 1, fuel + RINGS.fuel );
					ringCount.textContent = `Rings ${ ringsHit }`;
					ringCount.classList.remove( 'pop' );
					void ringCount.offsetWidth;
					ringCount.classList.add( 'pop' );
					if ( streak >= 3 && streak % 3 === 0 ) say( `${ streak } in a row!`, 1.4 );

				} else streak = 0;

			}

			if ( ring.userData.hit ) ring.scale.multiplyScalar( 1 + dt * 1.5 );
			if ( ring.position.z > 40 ) ring.visible = false;

		}

		for ( const rock of rocks ) {

			if ( ! rock.visible ) continue;
			const z = rock.position.z;
			rock.position.z += worldSpeed * dt;
			rock.rotation.x += rock.userData.spin * dt;
			rock.rotation.y += rock.userData.spin * 0.7 * dt;
			if ( z < 0 && rock.position.z >= 0 ) {

				const dx = rock.position.x - position.x;
				const dy = rock.position.y - position.y;
				const reach = ROCKS.reach * 0.5 + rock.userData.size;
				if ( dx * dx + dy * dy < reach * reach ) {

					hits ++;
					slow = ROCKS.slow;
					burst = 0;
					shake = still ? 0 : 0.5;
					streak = 0;
					say( 'Ouch! Dodge the rocks', 1.4 );

				}

			}

			if ( rock.position.z > 40 ) rock.visible = false;

		}

		if ( phase === 'trip' && inBelt() && ! beltSaid ) {

			beltSaid = true;
			say( 'The asteroid belt: dodge the rocks!', 2.5 );

		}

		// The streaks, longer the faster it goes.
		const length = 2 + worldSpeed * 0.06;
		for ( let i = 0; i < STREAKS; i ++ ) {

			const line = streaks[ i ];
			line.z += worldSpeed * dt;
			if ( line.z > 20 ) {

				line.z -= STREAK_DEPTH;
				line.x = ( Math.random() - 0.5 ) * 160;
				line.y = ( Math.random() - 0.5 ) * 100;

			}

			streakPositions.set( [ line.x, line.y, line.z, line.x, line.y, line.z - length ], i * 6 );

		}

		streakGeometry.attributes.position.needsUpdate = true;
		streakMaterial.opacity = MathUtils.clamp( worldSpeed / PACE, 0, 1.6 ) * 0.38;

		// The world left: under the rocket at liftoff, falling away and behind.
		const climb = launch * launch;
		leaving.visible = phase === 'launch' || ( phase === 'trip' && progress < 0.15 );
		if ( phase === 'launch' ) leaving.position.set( 0, - PLANET - 2.5 - climb * 260, climb * 120 );
		else leaving.position.z += worldSpeed * dt * 0.5;
		leaving.rotation.y += dt * 0.03;

		// The world ahead: growing, slowly at first and then fast.
		const remaining = 1 - progress;
		const near = phase === 'arrive' ? PLANET * MathUtils.lerp( 1.7, 1.08, MathUtils.smootherstep( time / ARRIVE, 0, 1 ) ) : PLANET * 1.7;
		going.position.set( 0, 0, - ( near + ( FAR - PLANET * 1.7 ) * remaining ** 2.2 ) );
		going.rotation.y += dt * 0.05;

		// The rocket: nose up at liftoff, tipping over to fly on; banking as it steers.
		const tip = phase === 'launch' ? MathUtils.smootherstep( launch, 0.25, 1 ) : 1;
		rocket.position.set( position.x, position.y + ( phase === 'launch' ? climb * 4 : 0 ), 0 );
		rocket.rotation.set( - Math.PI / 2 * tip + velocity.y * 0.015, 0, - velocity.x * 0.03, 'XZY' );
		const { flame, core } = rocket.userData;
		const flicker = still ? 1 : 0.85 + Math.random() * 0.3;
		const thrust = phase === 'launch' ? 1.1 : firing ? 1.6 : burst > 0 ? 1 + burst * 0.5 : 0.8;
		flame.scale.set( 1, thrust * flicker, 1 );
		core.scale.set( 1, thrust * flicker, 1 );
		flame.material.color.setHex( firing || burst > 0.3 ? 0x6fd2ff : 0xffa040 );

		// The camera: off to the side for the launch, then behind; shaking on a hit.
		shake = Math.max( 0, shake - dt );
		chase.set( position.x * 0.55, position.y * 0.55 + 2.6, 11 + ( firing ? 1.2 : 0 ) );
		camera.position.lerpVectors( SIDE, chase, tip );
		if ( shake > 0 ) camera.position.add( jolt.set( Math.random() - 0.5, Math.random() - 0.5, 0 ).multiplyScalar( shake ) );
		camera.lookAt( MathUtils.lerp( 0, position.x, tip ), MathUtils.lerp( 2 + climb * 4, position.y * 0.8, tip ), - 30 * tip );
		const fov = 62 + ( firing ? 8 : 0 ) + burst * 6;
		if ( Math.abs( camera.fov - fov ) > 0.05 ) {

			camera.fov += ( fov - camera.fov ) * Math.min( 1, dt * 4 );
			camera.updateProjectionMatrix();

		}

		// The HUD (its words a few times a second).
		barFill.style.transform = `scaleX(${ progress })`;
		fuelFill.style.transform = `scaleY(${ fuel })`;
		hud.classList.toggle( 'firing', firing );
		lastText -= dt;
		if ( lastText <= 0 ) {

			lastText = 0.2;
			left.textContent = `${ kmText( km * ( 1 - progress ) ) } to go`;
			speed.textContent = phase === 'launch' ? 'Liftoff' : speedText( km / trip * ( phase === 'trip' ? pace : 0.5 ) );

		}

		hintTimer -= dt;
		if ( hintTimer <= 0 ) hint.classList.remove( 'shown' );
		fade.classList.toggle( 'on', phase === 'arrive' && time > ARRIVE - 0.7 );

	}

	function render( dt = 0 ) {

		if ( disposed ) return;
		const now = renderer.getSize( size );
		if ( Math.abs( camera.aspect - now.x / Math.max( 1, now.y ) ) > 1e-3 ) {

			camera.aspect = now.x / Math.max( 1, now.y );
			camera.updateProjectionMatrix();
			spanFor( camera.aspect, span );

		}

		step( Math.min( dt, 0.05 ) );
		if ( disposed ) return;
		renderer.render( scene, camera );

	}

	function abort() {

		if ( ended || disposed ) return;
		ended = true;
		onAbort?.();

	}

	function dispose() {

		if ( disposed ) return;
		disposed = true;
		window.removeEventListener( 'keydown', onKey, true );
		window.removeEventListener( 'keyup', onKey, true );
		window.removeEventListener( 'blur', blur );
		for ( const thing of new Set( disposables ) ) thing.dispose?.();
		delete document.body.dataset.rocket;
		// (The white fades back out over what comes next: the drop-in on the world come to.)
		fade.classList.add( 'on', 'out' );
		hud.querySelectorAll( ':scope > :not( .rocket-fade )' ).forEach( node => node.remove() );
		requestAnimationFrame( () => fade.classList.remove( 'on' ) );
		setTimeout( () => hud.remove(), 900 );

	}

	// Taken off from the ground already: the world left just under, the trip's word at once.
	if ( launched ) {

		leaving.position.set( 0, - PLANET - 22, - 8 );
		say( touch ? 'Drag to steer through the rings · hold BOOST' : 'Steer through the rings (WASD) · Shift boosts', 4 );

	}

	return {
		render,
		abort,
		dispose,
		get phase() {

			return phase;

		},
		get progress() {

			return progress;

		},
		get rings() {

			return ringsHit;

		},
		// (For the tests: as if the rest of the trip were flown.)
		skip() {

			if ( phase === 'launch' ) {

				phase = 'trip';
				time = 0;

			}

			progress = Math.max( progress, 0.999 );

		},
	};

}
