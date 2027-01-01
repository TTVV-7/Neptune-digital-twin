import { MathUtils } from 'three';
import { createLook } from '../look.js';
import { crowdSound } from '../crowd-sound.js';
import { createEngineSound, engineSoundOn, engineVolume, setEngineSoundOn, setEngineVolume } from '../engine-sound.js';
import { hornAudio, hornsOn, playHorn, setHornsOn } from '../horns.js';
import { createMusic } from '../music.js';
import { createSfx, setSfxOn, sfxOn } from '../sfx.js';
import { createOnFoot, dressOf, JET } from '../on-foot.js';
import { createBoostPads } from '../pads.js';
import { groundGlow, liftGlow } from '../underglow.js';
import { FLAGS } from '../live-protocol.js';
import { storage } from '../places.js';
import { isPro } from '../pro.js';
import { Ground } from '../spawn.js';
import { lookOf } from '../vehicles.js';
import { fillHudIcons } from '../hud-icons.js';
import { isTyping } from '../../walk.js';
import { createScreenFx } from '../screen-fx.js';
import { getLevel } from '../progress.js';
import { rideTuning } from '../ride-tuning.js';

// What the main game has around its driving, for City Drive: looking round by dragging the view, the
// engine and tyre sounds, the music, the horn (H), getting out to walk with the jetpack (G), the
// boost pads, the view widening with speed and
// smearing at full boost, the wheel's zoom, your level's upgrades, the underglow, and the switches for all of it in the
// menu. The parts are the main game's own files; its switches are kept under the same names, so
// what's picked there holds here and the other way about.

// The view's angle at speed, as the main game has it (main.js's SPEED_FOV): this much wider by the
// top of the range (km/h), and more in overdrive.
const SPEED_FOV = 7;
const SPEED_FOV_KMH = [ 40, 220 ];
const SUPERSONIC_FOV = 9;
// And running on foot: this much wider flat out, from a jog (m/s).
const RUN_FOV = 5;
const RUN_FOV_SPEED = [ 4, 6.5 ];
// The least time between honks (s), and the fastest you can step out at (m/s).
const HONK_GAP = 0.8;
const STEP_OUT_SPEED = 4;
// How close the camera sees on foot (m): it's nearer walls than a ride's is.
const FOOT_NEAR = 0.4;
// (The dev server makes no sound unless a test asks for it, as in the main game.)
const SOUND = import.meta.env.DEV ? !! window.worldDriveMusicTest : true;

const kept = ( key, otherwise = false ) => {

	const value = storage( () => localStorage.getItem( `world-drive.${ key }` ) );
	return value === 'on' ? true : value === 'off' ? false : otherwise;

};
const keep = ( key, on ) => storage( () => localStorage.setItem( `world-drive.${ key }`, on ? 'on' : 'off' ) );

// ride(): the ride's { entry, vehicle }; grounds(): what's driven and walked on; dry( east, north ):
// a street, not water; free(): nothing's open over the view; showMenu( paused ), hideMenu(),
// closeMap(): true if it was open; chased(): the police are after you; walker: the Driver's stand-in walk controller, told where you
// step out; solids: what's walked round (foot-solids.js); open, veils: on-foot.js's.
export function createMainGame( { renderer, scene, camera, canvas, driver, hud, walker, ride, grounds, dry, free, chased, showMenu, hideMenu, closeMap, resumeDrive, onPad = () => {}, onHonk = () => {}, echo = () => 0, crowd = () => null, rain = () => 0, solids = null, open = null, veils = null } ) {

	const root = document.getElementById( 'foot' );
	const settings = document.getElementById( 'settings' );
	const baseFov = camera.fov;
	const baseNear = camera.near;

	// --- looking round ---

	createLook( { canvas, driver, driving: () => driver.active && free() } );
	// The wheel brings the chase camera nearer or farther.
	canvas.addEventListener( 'wheel', e => {

		if ( ! driver.active || ! free() ) return;
		e.preventDefault();
		driver.zoomChase( MathUtils.clamp( e.deltaY / 100, - 3, 3 ) );

	}, { passive: false } );

	// --- words for a moment (the HUD's own are hidden on foot) ---

	const note = document.getElementById( 'note' );
	let noteTimer = 0;
	function toast( text, ms = 2500 ) {

		// (On a touch screen, R is the RIDE button.)
		note.textContent = document.body.classList.contains( 'touch' ) ? text.replace( 'R takes you', 'RIDE takes you' ) : text;
		note.hidden = false;
		clearTimeout( noteTimer );
		noteTimer = setTimeout( () => { note.hidden = true; }, ms );

	}

	// --- on foot ---

	let gettingOut = false;
	let stepOut = null;
	let walkPaused = false;
	walker.setPose = ( at, heading ) => { stepOut = { at: at.clone(), heading }; };
	const onFoot = createOnFoot( {
		scene, camera, canvas, root, getColliders: grounds,
		// (This page doesn't ask who's here: whether the pass was on the last time the game did.)
		fuel: () => isPro() || storage( () => localStorage.getItem( 'worldDrive.supporterSeen' ) ) === '1' ? JET.pass : JET.free,
		onGetIn() {

			leaveFoot();
			resumeDrive();

		},
		onPause() {

			if ( closeMap() ) return;
			walkPaused = true;
			onFoot.pause( true );
			showMenu( true );

		},
		toast,
		// Walked as a third-person game is, the camera its own (on-foot.js); City Drive's alone so far.
		follow: true,
		solids, open, veils,
		calm: () => !! lessMotion?.matches,
	} );
	fillHudIcons( root );

	function getOut() {

		if ( ! driver.active || ! ride().entry || ! free() ) return;
		if ( driver.aircraft?.on || driver.flying || ! driver.grounded ) return toast( 'Land first to get out' );
		if ( ! dry( driver.east, driver.north, 'foot' ) ) return toast( 'Get back to land to get out' );
		if ( Math.abs( driver.speed ) > STEP_OUT_SPEED ) return toast( 'Slow down to get out', 2000 );
		if ( chased() ) return toast( 'Lose the police first' );
		stepOut = null;
		gettingOut = true;
		driver.stop();
		gettingOut = false;

	}

	// The Driver has stopped (its onStop): true if that was getting out, and you're walking now.
	function stopped() {

		if ( ! gettingOut || ! stepOut ) return false;
		const { entry } = ride();
		walkPaused = false;
		onFoot.start( { ride: entry, at: stepOut.at, facing: stepOut.heading, dressed: dressOf( entry ) } );
		camera.near = FOOT_NEAR;
		camera.updateProjectionMatrix();
		return true;

	}

	// Off your feet: back in the ride, or a new one put down.
	function leaveFoot() {

		walkPaused = false;
		if ( ! onFoot.active ) return;
		onFoot.stop();
		camera.near = baseNear;
		camera.updateProjectionMatrix();

	}

	// The menu's Resume: on with the walk, if that's what was paused.
	function resumeWalk() {

		if ( ! walkPaused || ! onFoot.active ) return false;
		walkPaused = false;
		hideMenu();
		onFoot.pause( false );
		return true;

	}

	// --- the horn ---

	let honked = - Infinity;
	function honk() {

		const { vehicle } = ride();
		const now = performance.now();
		if ( ! driver.active || ! vehicle || now - honked < HONK_GAP * 1000 ) return;
		honked = now;
		api.honks ++;
		if ( hornsOn() ) playHorn( hornAudio(), lookOf( vehicle )?.horn );
		onHonk();

	}

	// --- its buttons and keys ---

	const bar = document.getElementById( 'side' );
	const button = name => bar.querySelector( `[data-do="${ name }"]` );
	const doing = { menu: pause, out: getOut, horn: honk };
	for ( const [ name, act ] of Object.entries( doing ) ) button( name ).addEventListener( 'click', e => {

		act();
		// (Not left focused, for Space to press again.)
		e.currentTarget.blur();

	} );

	function pause() {

		if ( driver.active ) driver.stop();
		else if ( onFoot.active && ! walkPaused ) {

			walkPaused = true;
			onFoot.pause( true );
			showMenu( true );

		}

	}

	window.addEventListener( 'keydown', e => {

		if ( e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping( e ) || ! driver.active ) return;
		if ( e.code === 'KeyG' ) getOut();
		else if ( e.code === 'KeyH' ) honk();

	} );

	// --- sounds, pads and the switches in the menu ---

	const music = createMusic( { enabled: SOUND } );
	const engine = createEngineSound( { enabled: SOUND } );
	// The recorded sounds (sfx.js): off with their own switch, and while nothing's being driven or walked.
	const sfx = createSfx( { heard: () => SOUND && sfxOn() && ( driver.active || !! onFoot?.active && ! walkPaused ) && ! document.hidden } );
	const pads = createBoostPads( { scene, driver, ground: new Ground( grounds ), water: { clear: ( east, north ) => dry( east, north ) }, onPad } );
	const lessMotion = window.matchMedia?.( '(prefers-reduced-motion: reduce)' );
	// The rush at full boost, overdrive's flash, the buffet and fewer sparks on a phone (screen-fx.js),
	// with the menu's Camera effects switch.
	const screenFx = createScreenFx( { renderer, driver, toggle: settings.querySelector( '[data-set="camera-fx"]' ), touch: () => document.body.classList.contains( 'touch' ), glows: false } );

	const apply = {
		tricks: on => { driver.walls = on ? 'bounce' : 'slide'; },
		realistic: on => { driver.realistic = on; },
		'steer-help': on => { driver.help = on; },
		physics: on => {

			const was = driver.physicsState;
			driver.setPhysics( on ).then( ready => {

				if ( ready && was !== 'ready' && driver.active ) hud.flash?.( 'Real physics on' );
				else if ( on && driver.physicsState === 'failed' ) toast( 'Real physics could not load' );

			} ).catch( () => {} );

		},
		pads: on => { pads.enabled = on; },
		engine: setEngineSoundOn,
		sfx: setSfxOn,
		horn: setHornsOn,
		music: on => music.setOn( on ),
	};
	const now = {
		tricks: kept( 'tricks' ), realistic: kept( 'realistic' ), physics: kept( 'physics' ), pads: pads.enabled,
		'steer-help': kept( 'steer-help', true ),
		engine: engineSoundOn(), sfx: sfxOn(), horn: hornsOn(), music: music.on,
	};
	for ( const [ key, on ] of Object.entries( now ) ) {

		const toggle = settings.querySelector( `[data-set="${ key }"]` );
		toggle.checked = on;
		toggle.addEventListener( 'change', () => {

			keep( key, toggle.checked );
			apply[ key ]( toggle.checked );

		} );

	}

	for ( const key of [ 'tricks', 'realistic', 'steer-help' ] ) apply[ key ]( now[ key ] );
	if ( now.physics ) apply.physics( true );
	for ( const [ name, value, set ] of [ [ 'engine', engineVolume(), setEngineVolume ], [ 'music', music.volume, v => music.setVolume( v ) ] ] ) {

		const level = settings.querySelector( `[data-level="${ name }"]` );
		level.value = Math.round( value * 100 );
		level.addEventListener( 'input', () => set( Number( level.value ) / 100 ) );

	}

	// --- each frame ---

	let mode = null;
	let shownHandbrake = null;
	let touch = null;
	function update( dt ) {

		// (The mouse back for the map, when it's opened over the walk.)
		if ( onFoot.active && ! free() ) onFoot.releaseMouse();
		if ( onFoot.active ) onFoot.update( dt );
		const { entry } = ride();
		const next = driver.active ? 'driving' : onFoot.active && ! walkPaused ? 'walking' : entry ? 'paused' : 'globe';
		if ( next !== mode ) {

			mode = next;
			api.touchUi?.mode( mode );
			document.body.dataset.mode = mode;
			music.update( { mode, world: 'earth' } );

		}

		// (The HUD says if it's a touch screen: its own look at it, changed by the first touch.)
		const touched = !! document.querySelector( '#hud .dhud.touch' );
		if ( touched !== touch ) {

			document.body.classList.toggle( 'touch', touch = touched );
			if ( touch ) api.touchUi?.dress();

		}

		if ( shownHandbrake !== driver.handbrake ) hud.setRealistic?.( shownHandbrake = driver.handbrake );
		// What your level (and the planet buff you wear) does to the ride, as on every world.
		driver.setTuning( rideTuning( getLevel(), dt ) );
		screenFx.update( dt, driver.active );
		engine.update( dt, driver, { heard: driver.active, air: 1, echo: echo() } );
		hearCrowd();
		sfx.warm();
		sfx.rain( rain() );
		pads.update( dt );
		if ( entry ) {

			const flags = ( driver.grounded ? FLAGS.grounded : 0 ) | ( driver.active ? 0 : FLAGS.paused );
			if ( driver.active && driver.entry === entry ) groundGlow( entry.pivot, driver, flags, dt );
			else liftGlow( entry.pivot, FLAGS.grounded | FLAGS.paused, dt );

		}

		widen( dt );

	}

	// The crowd in the arena (halls.js), as loud as the ride's sounds are set, and off with them.
	let people = null;
	function hearCrowd() {

		const { near = 0, loud = 0 } = crowd() ?? {}, on = SOUND && near > 0 && engineSoundOn() && ( driver.active || onFoot.active && ! walkPaused ) && ! document.hidden;
		if ( ! on ) { people?.stop(); people = null; return; }
		const audio = hornAudio();
		if ( audio?.state !== 'running' ) return;
		people ??= crowdSound( audio );
		people.heard( loud, engineVolume() * near );

	}

	// The view wider the faster it goes, eased in, with a jolt's punch on top at once.
	let fov = baseFov;
	function widen( dt ) {

		const moving = driver.active && driver.motion;
		const fast = moving ? MathUtils.smoothstep( Math.abs( driver.speed ) * 3.6, ...SPEED_FOV_KMH ) : 0;
		const { velocity } = onFoot;
		const running = onFoot.active && ! walkPaused && driver.motion && onFoot.sprinting ? MathUtils.smoothstep( Math.hypot( velocity.x, velocity.z ), ...RUN_FOV_SPEED ) : 0;
		const wanted = baseFov + SPEED_FOV * fast + ( moving ? SUPERSONIC_FOV * ( driver.warp ?? 0 ) : 0 ) + RUN_FOV * running;
		if ( Math.abs( fov - wanted ) > 0.01 ) fov += ( wanted - fov ) * ( 1 - Math.exp( - dt * 3 ) );
		const seen = fov + ( moving ? driver.punch ?? 0 : 0 );
		if ( Math.abs( camera.fov - seen ) < 1e-3 ) return;
		camera.fov = seen;
		camera.updateProjectionMatrix();

	}

	const api = {
		onFoot, pads, music, screenFx, sfx, honks: 0,
		getOut, leaveFoot, resumeWalk, stopped, update, pause, honk, toast,
		// A touch screen's tray and hints (touch-ui.js), once main.js has made them.
		touchUi: null,

		// A ride's been put down: its engine's sound, and no pads left from where it was.
		put( vehicle ) {

			engine.setVehicle( vehicle );
			pads.clear();

		},

		get walking() {

			return onFoot.active && ! walkPaused;

		},

		// Where you are, driving or on foot, or null in the menu: { east, north, y, heading, speed }.
		here() {

			if ( driver.active ) return driver;
			if ( ! onFoot.active || walkPaused ) return null;
			const { position, velocity, heading } = onFoot;
			return { east: - position.x, north: position.z, y: position.y, heading, speed: Math.hypot( velocity.x, velocity.z ) };

		},
	};
	return api;

}
