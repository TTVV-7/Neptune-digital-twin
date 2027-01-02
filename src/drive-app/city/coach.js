import { storage } from '../places.js';

// The first minute of City Drive, taught one small hint at a time: hold W, steer, look round, boost,
// drift, and then what to do when something comes up (stuck, the police, in the air). Each hint
// watches the ride and goes as soon as you've done what it says; one you do without being told
// never shows. All the keys are in a card of their own, opened with ? (createKeysCard).
//
// Four parts: HINTS and KEYS are the words, for the keyboard, a touch screen and a gamepad;
// createLessons() says which hint shows when, from plain numbers, with no page and no clock of its
// own (scripts/test-city-coach.mjs runs it in Node); createSenses() reads those numbers off the
// Driver; and createCoach() puts it on the page.

// What's learnt, kept in this browser: { done: [ ids ], off }.
const KEY = 'world-drive.city-hints';
// Seconds: before the first hint of a drive, between one and the next, after one nobody took up,
// after something was over the view, and how long "Nice" stays.
const FIRST = 1.2;
const GAP = 2;
const GAP_IGNORED = 3;
const SETTLE = 0.5;
const TICK = 1;
// One of the hints for when something comes up counts as seen once it's been up this long (s).
const SEEN = 2.5;
// Stuck: pressing on for this long and not getting anywhere (s); on its roof; off the road.
const STUCK_FOR = 2.2;
const ROOF_FOR = 1.5;
const OFF_ROAD_FOR = 10;
// Off the ground this long is a jump worth a trick (s), standing still this long is a pause, and
// this much driving is enough to be shown the plane.
const JUMP_FOR = 0.6;
const STILL_FOR = 10;
const PLANE_AFTER = 120;
// Only what's needed to get going is told before this much driving (s): the goal's to be seen.
const SETTLED = 40;

// The hints. text: by what's played with, a {key} drawn as a key or a button; text.why has another
// opening for each reason. ready( s ): it's useful now; keep( s ): still useful while it's up;
// done( s ): being done, for `need` s in all. stay: s it's up at most (nobody likes a nag).
// urgent: it doesn't wait its turn. once: for when it comes up, not one of the lessons in order.
export const HINTS = [
	{
		id: 'go', need: 0.8, stay: Infinity,
		text: { keys: 'Hold {W} to drive', touch: 'Hold {GAS} to drive', pad: 'Hold {RT} to drive' },
		ready: s => ! s.gas && ! s.plane, keep: s => ! s.plane, done: s => s.gas && s.speed > 2,
	},
	{
		id: 'steer', need: 0.3, stay: 12,
		text: { keys: 'Steer with {A} and {D}', touch: 'Drag the round stick to steer', pad: 'Steer with the left stick' },
		ready: s => s.speed > 3 && ! s.plane, keep: s => s.speed > 1 && ! s.plane, done: s => s.steer > 0.3 && s.speed > 2,
	},
	{
		id: 'boost', need: 0.4, stay: 10,
		text: { keys: 'Hold {Shift} to boost', touch: 'Hold {BOOST} to go faster', pad: 'Hold {B} to boost' },
		ready: s => s.speed > 8 && s.gauge > 0.3 && s.air === 0 && ! s.plane, keep: s => s.speed > 4 && ! s.plane, done: s => s.boosting && ! s.plane,
	},
	{
		id: 'look', need: 0, stay: 10,
		text: { keys: 'Drag with the mouse to look around', touch: 'Swipe the view to look around', pad: 'Look around with the right stick' },
		// (Not in the first moments: there's something to smash.)
		ready: s => s.driven > SETTLED, keep: () => true, done: s => s.looked,
	},
	{
		id: 'drift', need: 0.3, stay: 14,
		text: { keys: 'Hold {Space} and steer to drift', touch: 'Hold {DRIFT} and steer to drift', pad: 'Hold {A} and steer to drift' },
		// (Realistic driving has a handbrake there, and no drift to be had.)
		ready: s => s.speed > 9 && s.air === 0 && ! s.plane && ! s.handbrake, keep: s => s.speed > 4 && ! s.plane && ! s.handbrake, done: s => s.drifting,
	},
	{
		id: 'stuck', once: true, urgent: true, need: 0, stay: 10,
		text: {
			keys: '{R} puts you back on the road', touch: 'The round arrow puts you back on the road', pad: '{X} puts you back on the road',
			why: { stuck: 'Stuck?', over: 'Upside down?', off: 'Lost the road?' },
		},
		why: s => s.over > ROOF_FOR ? 'over' : s.stuck > STUCK_FOR ? 'stuck' : 'off',
		ready: s => ! s.plane && ( s.stuck > STUCK_FOR || s.over > ROOF_FOR || s.off > OFF_ROAD_FOR ),
		keep: s => ! s.plane && ( s.stuck > 0 || s.over > 0 || s.off > 0 ), done: s => s.reset,
	},
	{
		id: 'police', once: true, urgent: true, stay: 7,
		text: { keys: 'Police! Drive fast and don\'t stop' },
		ready: s => s.police, keep: s => s.police,
	},
	{
		id: 'air', once: true, urgent: true, need: 0, stay: 6,
		text: { keys: 'In the air, press {W} or {S} to flip, {A} or {D} to spin', touch: 'In the air, press {GAS} or {BRAKE} to flip', pad: 'In the air, push the left stick to flip or spin' },
		ready: s => s.air > JUMP_FOR && ! s.plane, keep: s => ! s.plane, done: s => s.trick,
		// (What's pressed as it takes off isn't somebody who knows: only once they've been told.)
		told: true,
	},
	{
		id: 'still', once: true, need: 0, stay: 9,
		text: { keys: 'Press {G} to get out and walk', touch: 'Tap {Walk} to get out and walk', pad: 'Press {Y} to get out and walk' },
		ready: s => s.still > STILL_FOR && ! s.police, keep: s => s.still > 0, done: s => s.walking,
	},
	{
		id: 'runway', once: true, urgent: true, need: 0, stay: 12,
		text: { keys: 'A runway! {T} for wings, then hold {W}', touch: 'A runway! {✈} for wings, then hold {GAS}', pad: 'A runway! Right on the {D-pad} for wings, then hold {RT}' },
		ready: s => s.runway && s.air === 0 && ! s.police && ! s.plane, keep: s => s.runway && ! s.police, done: s => s.plane && s.runway,
	},
	{
		id: 'plane', once: true, need: 0, stay: 10,
		text: { keys: 'Press {T} to turn into a plane', touch: 'Tap {✈} to turn into a plane', pad: 'Press right on the {D-pad} to turn into a plane' },
		ready: s => s.driven > PLANE_AFTER && s.air === 0 && ! s.police && ! s.plane, keep: s => ! s.police, done: s => s.plane,
	},
];
const LESSONS = HINTS.filter( hint => ! hint.once );
const URGENT = HINTS.filter( hint => hint.urgent );
const LATER = HINTS.filter( hint => hint.once && ! hint.urgent );
const hintOf = id => HINTS.find( hint => hint.id === id );

export function hintText( id, input = 'keys', why = null ) {

	const { text } = hintOf( id );
	return [ text.why?.[ why ], text[ input ] ?? text.keys ].filter( Boolean ).join( ' ' );

}

// Which hint shows. done: the ids learnt before; off: they were sent away; onSave( { done, off } ).
// update( dt, s ), each frame, with what createSenses() gives, returns null or
// { id, why, phase: 'show' | 'done' }.
export function createLessons( { done = [], off = false, onSave = () => {} } = {} ) {

	const learnt = new Set( done );
	// How long each has been done for, and been up for (s).
	let practised = {};
	let up = {};
	let current = null;
	let gap = FIRST;

	const save = () => onSave( { done: [ ...learnt ], off } );
	const finish = id => {

		learnt.add( id );
		save();

	};
	const open = hint => ! learnt.has( hint.id );
	const show = ( hint, s ) => {

		current = { id: hint.id, why: hint.why?.( s ) ?? null, phase: 'show', left: 0 };

	};

	function update( dt, s ) {

		if ( off ) return null;

		// What's been done, told to or not.
		for ( const hint of HINTS ) {

			if ( ! open( hint ) || ! hint.done || ! ( s.driving || s.walking ) ) continue;
			const showing = current?.id === hint.id;
			if ( hint.told && ! showing || ! hint.done( s ) ) continue;
			practised[ hint.id ] = ( practised[ hint.id ] ?? 0 ) + dt;
			if ( practised[ hint.id ] < hint.need ) continue;
			finish( hint.id );
			if ( showing ) Object.assign( current, { phase: 'done', left: TICK } );

		}

		// Something else is being said, or it isn't being driven: out of the way, and back after.
		if ( ! s.driving || ! s.free ) {

			if ( current?.phase === 'done' ) current = null;
			gap = Math.max( gap, SETTLE );
			return null;

		}

		if ( current?.phase === 'done' ) {

			current.left -= dt;
			if ( current.left <= 0 ) {

				current = null;
				gap = GAP;

			}

		} else if ( current ) {

			const hint = hintOf( current.id );
			if ( gap > 0 ) {

				// (Settling, after something was over the view.)
				gap -= dt;
				if ( gap > 0 ) return null;

			}

			up[ hint.id ] = ( up[ hint.id ] ?? 0 ) + dt;
			if ( up[ hint.id ] >= hint.stay ) {

				finish( hint.id );
				current = null;
				gap = GAP_IGNORED;

			} else if ( ! hint.keep( s ) ) {

				if ( hint.once && up[ hint.id ] >= SEEN ) finish( hint.id );
				current = null;
				gap = GAP;

			}

		}

		// One that can't wait takes the place of one that can.
		if ( ! current || ! hintOf( current.id ).urgent ) {

			const hint = URGENT.find( each => open( each ) && each.ready( s ) );
			if ( hint ) {

				show( hint, s );
				gap = 0;

			}

		}

		if ( ! current ) {

			gap -= dt;
			if ( gap <= 0 ) {

				// The lessons in their order, each waiting for the one before; meanwhile, what suits now.
				const lesson = LESSONS.find( open );
				const next = lesson?.ready( s ) ? lesson : learnt.has( 'go' ) ? LATER.find( hint => open( hint ) && hint.ready( s ) ) : null;
				if ( next ) show( next, s );

			}

		}

		return current ? { id: current.id, why: current.why, phase: current.phase } : null;

	}

	return {
		update,

		// Sent away with the ×: all of them, for good.
		dismiss() {

			off = true;
			current = null;
			save();

		},

		// All of them again, from the start (the menu's button).
		restart() {

			learnt.clear();
			practised = {};
			up = {};
			off = false;
			current = null;
			gap = FIRST;
			save();

		},

		get learnt() {

			return [ ...learnt ];

		},

		get off() {

			return off;

		},
	};

}

// What the hints need to know, read off the Driver each frame: sense( dt, { free, walking, police,
// onRoad } ), with onRoad( east, north ) (true on a street, or where being off one is fine).
export function createSenses( driver ) {

	const time = { stuck: 0, over: 0, off: 0, still: 0, driven: 0, air: 0 };
	const presses = new Map();
	let at = null;
	const held = ( ...codes ) => codes.some( code => driver.keys.has( code ) );
	// Pressed since the last look: a tap can come and go between two frames. (The HUD's buttons and
	// a gamepad press keys through the Driver as well.)
	const pressed = ( ...codes ) => codes.map( code => {

		const when = driver.pressedAt?.get( code );
		const fresh = when !== presses.get( code );
		presses.set( code, when );
		return fresh && when !== undefined;

	} ).some( Boolean );
	const PRESSES = { reset: [ 'KeyR' ], trick: [ 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight' ] };
	for ( const codes of Object.values( PRESSES ) ) pressed( ...codes );

	return function sense( dt, { free = true, walking = false, police = false, onRoad = () => true } = {} ) {

		const driving = !! driver.active;
		const plane = !! driver.aircraft?.on;
		const speed = Math.abs( driver.speed );
		const gas = held( 'KeyW', 'ArrowUp' ) || ( driver.gasShare ?? 0 ) > 0.1;
		const brake = held( 'KeyS', 'ArrowDown' ) || ( driver.brakeShare ?? 0 ) > 0.1;
		const keyed = ( held( 'KeyD', 'ArrowRight' ) ? 1 : 0 ) - ( held( 'KeyA', 'ArrowLeft' ) ? 1 : 0 );
		const steer = Math.abs( keyed || driver.steerStick || 0 );
		const reset = pressed( ...PRESSES.reset ), tricked = pressed( ...PRESSES.trick );
		if ( driving && dt > 0 ) {

			const moving = at ? Math.hypot( driver.east - at.east, driver.north - at.north ) / dt : 0;
			at = { east: driver.east, north: driver.north };
			time.air = driver.grounded || plane ? 0 : time.air + dt;
			const down = time.air === 0 && ! plane;
			// Stuck by how far it gets, not by its speed, which a wall can leave it. Letting go of the
			// gas to read the hint doesn't get you out.
			if ( moving > 1 || ! down ) time.stuck = 0;
			else if ( ( gas || brake ) && moving < 0.3 ) time.stuck += dt;
			const q = driver.entry?.pivot?.quaternion;
			time.over = q && down && moving < 1 && 1 - 2 * ( q.x * q.x + q.z * q.z ) < 0.3 ? time.over + dt : 0;
			time.off = down && ! onRoad( driver.east, driver.north ) ? time.off + dt : 0;
			time.still = down && speed < 0.5 && ! gas && ! brake && ! steer && ! driver.look?.held ? time.still + dt : 0;
			if ( speed > 1 ) time.driven += dt;

		} else if ( ! driving ) {

			at = null;
			time.stuck = time.over = time.off = time.still = time.air = 0;

		}

		return {
			...time, driving, walking, free, plane, police, speed, gas, steer, reset,
			trick: tricked && time.air > 0,
			runway: driving && ( driver.grounded || plane ) && !! driver.airfield?.at( driver.east, driver.north, driver.heading )?.runway?.over,
			looked: Math.abs( driver.look?.yaw ?? 0 ) > 12 || Math.abs( driver.look?.pitch ?? 0 ) > 8,
			boosting: !! driver.firing, drifting: !! driver.drifting, handbrake: !! driver.handbrake, gauge: driver.gauge ?? 1,
		};

	};

}

// --- on the page ---

// What's being played with: said by the gamepad's module on the body, or else whether it's a touch
// screen.
export function inputNow() {

	const { body } = document;
	return body.dataset.input || ( body.classList.contains( 'touch' ) ? 'touch' : 'keys' );

}

// All the controls, for the card: [ keys, touch, pad, what it does ], null where there's none.
// (`handbrake`: with realistic driving on, Space's is the handbrake.)
export const KEYS = [
	[ 'Driving', [
		[ '{W} {S}', '{GAS} {BRAKE}', '{RT} {LT}', 'go, brake and reverse' ],
		[ '{A} {D}', '{Round stick}', '{Left stick}', 'steer' ],
		[ '{Shift}', '{BOOST}', '{B}', 'boost (hold)' ],
		[ '{Space}', '{DRIFT}', '{A}', 'drift (hold and steer), hop (tap)', 'handbrake' ],
		[ '{R}', '{↺}', '{X}', 'back on the road' ],
		[ '{Drag}', '{Swipe}', '{Right stick}', 'look around' ],
		[ '{X}', null, null, 'look behind (hold)' ],
		[ '{P}', '{Repair}', null, 'repair the car, once it\'s damaged' ],
	] ],
	[ 'In the air', [
		[ '{W} {S}', '{GAS} {BRAKE}', '{Left stick}', 'flip' ],
		[ '{A} {D}', null, '{Left stick}', 'spin' ],
		[ '{Q} {E}', null, '{LB} {RB}', 'roll' ],
	] ],
	[ 'Plane', [
		[ '{T}', '{✈}', '{D-pad right}', 'into a plane, and out again' ],
		[ '{Space} {Shift}', null, null, 'up, down' ],
		[ '{W} {S}', '{GAS} {BRAKE}', '{RT} {LT}', 'speed' ],
		[ '{A} {D}', '{Round stick}', '{Left stick}', 'turn (a stick climbs and dives too)' ],
		[ '{B}', '{BOOST}', '{B}', 'boost' ],
		[ '{Q} {E}', '{ROLL}', '{LB} {RB}', 'roll' ],
		[ '{Z} {X}', null, null, 'loop' ],
		[ '{Shift}', null, null, 'over a runway: down to land, let go for the last bit' ],
	] ],
	[ 'Submarine', [
		[ '{P}', '{Dive}', '{D-pad up}', 'dive, from the boat (in Vancouver\'s harbour), and back up' ],
		[ '{Space}', '{UP}', '{A}', 'rise' ],
		[ '{Shift}', '{DOWN}', '{B}', 'go down' ],
		[ '{W} {S}', '{GAS} {BRAKE}', '{RT} {LT}', 'ahead, astern' ],
		[ '{A} {D}', '{Round stick}', '{Left stick}', 'steer' ],
	] ],
	[ 'On foot', [
		[ '{G}', '{Walk}', '{Y}', 'get out, and back in' ],
		[ '{W} {A} {S} {D}', '{Round stick}', '{Left stick}', 'walk' ],
		[ '{Drag}', '{Swipe}', '{Right stick}', 'look around' ],
		[ '{Click}', null, null, 'look by moving the mouse (Esc stops)' ],
		[ '{Shift}', '{Stick to its edge}', '{RB}', 'run' ],
		[ '{Space}', '{JUMP}', '{A}', 'jump, hold for the jetpack' ],
		[ '{F}', '{FLIP}', '{X}', 'flip' ],
		[ '{Q}', '{SLIDE}', '{B}', 'slide, at a run' ],
		[ '{R}', '{RIDE}', '{LB}', 'back to your ride' ],
	] ],
	[ 'Other', [
		[ '{C}', '{CAM}', '{D-pad up}', 'camera' ],
		[ '{H}', '{Horn}', '{LB}', 'horn' ],
		[ '{M}', '{Small map}', '{View}', 'map: go anywhere' ],
		[ '{I}', '{Sights}', null, 'the sights round here, and the way to them' ],
		[ '{U}', '{Percent on the map}', null, 'the city from above, your streets lit' ],
		[ '{O}', '{Workshop}', null, 'the Workshop: build with what you smash' ],
		[ '{N}', '{Weather}', '{D-pad left}', 'weather' ],
		[ '{L}', '{Time}', '{D-pad down}', 'time of day' ],
		[ '{K}', '{Look}', null, 'how the city is drawn' ],
		[ '{Y}', '{Flood}', null, 'raise the water: a made-up flood' ],
		[ '{J}', '{Below}', null, 'the pipes under the street (Vancouver, Surrey)' ],
		[ '{?}', null, null, 'this list' ],
		[ '{Esc}', '{Menu}', '{Menu}', 'menu' ],
	] ],
];
const COLUMN = { keys: 0, touch: 1, pad: 2 };

// What an Xbox gamepad's buttons are called on the others (gamepad.js says which it is).
const PAD_NAMES = {
	playstation: { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', Menu: 'Options', View: 'Create' },
	switch: { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR', Menu: '+', View: '−' },
};
// On a phone, walking, the horn, the weather and the time can be in a drawer behind a "..." button,
// and the rest be icons: said so where they are.
const IN_TRAY = { Walk: '[data-do="out"]', Horn: '[data-do="horn"]', Weather: '#weather', Time: '#time', Look: '#look', Flood: '#flood', Below: '#below' };
function named( text, input ) {

	if ( input === 'keys' ) return text;
	const tray = input === 'touch' && document.getElementById( 'tray' );
	return text.replace( /\{(\w+)\}/g, ( all, name ) => {

		if ( input === 'pad' ) return `{${ PAD_NAMES[ document.body.dataset.pad ]?.[ name ] ?? name }}`;
		if ( tray && name === 'CAM' ) return '{Camera}';
		return tray && IN_TRAY[ name ] && tray.querySelector( IN_TRAY[ name ] ) ? `{•••} {${ name }}` : all;

	} );

}

// "Hold {W} to drive" into an element, its keys drawn as keys.
function write( element, text ) {

	element.replaceChildren( ...text.split( /[{}]/ ).map( ( part, i ) => i % 2 ? Object.assign( document.createElement( 'kbd' ), { textContent: part } ) : part ) );

}

const CSS = `
/* The hints and the keys card (coach.js). The HUD's long line of keys gives way to them. */
#hud .dhud-keys { display: none; }
#coach { position: fixed; left: 50%; bottom: 44px; translate: -50% 0; z-index: 5; display: flex; align-items: center; gap: 4px; box-sizing: border-box; width: max-content; max-width: min( 460px, calc( 100vw - 470px ) ); padding: 9px 8px 9px 18px; border-radius: 14px; background: rgba( 10, 14, 22, 0.8 ); box-shadow: 0 4px 18px rgba( 0, 0, 0, 0.3 ); color: #fff; font: 600 17px/1.35 system-ui, sans-serif; pointer-events: none; animation: coach-in 0.25s ease-out; }
#coach[hidden] { display: none; }
#coach p { margin: 0; text-align: center; text-wrap: balance; }
#coach.nice { padding-right: 18px; background: rgba( 22, 101, 60, 0.92 ); }
#coach.nice button { display: none; }
#coach button { flex: none; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: none; color: rgba( 255, 255, 255, 0.75 ); font: 400 20px/1 system-ui, sans-serif; cursor: pointer; pointer-events: auto; touch-action: manipulation; }
#coach button:hover { background: rgba( 255, 255, 255, 0.16 ); color: #fff; }
#coach kbd, #keys-card kbd, #keys-chip kbd { display: inline-block; min-width: 1.1em; padding: 0 6px; border-radius: 5px; background: rgba( 255, 255, 255, 0.2 ); font: inherit; font-weight: 800; text-align: center; white-space: nowrap; }
@keyframes coach-in { from { opacity: 0; transform: translateY( 8px ); } }
@media ( max-width: 760px ) { #coach { bottom: 210px; max-width: calc( 100vw - 32px ); } }
/* A touch screen's buttons have the bottom: near the top there, in what room there is (place). */
body.touch #coach { bottom: auto; top: 200px; max-width: min( 300px, calc( 100vw - 100px ) ); padding: 5px 4px 5px 14px; font-size: 15px; }
/* (No room for both on a phone: the goal's back when the hint's done.) */
body.touch:has( #coach:not( [hidden] ) ) #goal { visibility: hidden; }
body.touch #coach.nice { padding: 8px 14px; }
body.touch #coach button { width: 34px; height: 34px; }
#coach-said { position: fixed; width: 1px; height: 1px; overflow: hidden; clip-path: inset( 50% ); white-space: nowrap; }
#keys-chip { position: fixed; left: 16px; bottom: 40px; z-index: 5; display: none; padding: 7px 11px; border: 0; border-radius: 10px; background: rgba( 10, 14, 22, 0.6 ); font: 700 11px system-ui, sans-serif; letter-spacing: 0.06em; text-transform: uppercase; color: #fff; cursor: pointer; }
#keys-chip:hover { background: rgba( 10, 14, 22, 0.8 ); }
body[data-mode='driving']:not( .touch ) #keys-chip { display: block; }
#keys-card { position: fixed; inset: 0; z-index: 10; display: flex; padding: 12px; background: rgba( 6, 10, 16, 0.5 ); overflow: auto; cursor: pointer; }
#keys-card[hidden] { display: none; }
#keys-card .card { box-sizing: border-box; width: min( 780px, 100% ); margin: auto; padding: 18px 22px; border: 1px solid rgba( 255, 255, 255, 0.14 ); border-radius: 14px; background: #0a101a; color: #eef2f5; font: 14px/1.4 system-ui, sans-serif; outline: none; }
#keys-card header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
#keys-card h2 { margin: 0; font-size: 19px; }
#keys-card header button { padding: 7px 14px; border: 0; border-radius: 8px; background: #2c3b49; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
#keys-card .groups { columns: 3 220px; column-gap: 26px; }
#keys-card section { break-inside: avoid; margin-bottom: 16px; }
#keys-card h3 { margin: 0 0 5px; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; color: #ffd60a; }
#keys-card dl { display: grid; grid-template-columns: max-content 1fr; gap: 5px 10px; margin: 0; }
#keys-card dt { font-size: 12px; line-height: 20px; }
#keys-card dd { margin: 0; color: #cfdae2; }
#menu .keys button { margin: 0 6px 0 0; padding: 7px 12px; font: 600 13px system-ui, sans-serif; color: #eef2f5; background: #23384c; border: 1px solid #2c3b49; border-radius: 8px; }
@media ( prefers-reduced-motion: reduce ) { #coach { animation: none; } }
`;

const make = ( tag, props = {}, ...children ) => {

	const element = Object.assign( document.createElement( tag ), props );
	element.append( ...children );
	return element;

};

// The card with every key, opened with ?, the Keys chip or the menu's button; ?, Esc or a click
// closes it. Made before the Driver: the Driver pauses the drive on Esc, heard on the window as it
// goes down, and whoever listened there first hears it first, so the Esc that closes the card stops
// here. keyOpens(): ? opens it now (not in a plane, where Shift and / are for flying).
export function createKeysCard( { keyOpens = () => true, handbrake = () => false } = {} ) {

	document.head.append( make( 'style', { id: 'coach-style', textContent: CSS } ) );
	const title = make( 'h2', { id: 'keys-title' } );
	const groups = make( 'div', { className: 'groups' } );
	const card = make( 'div', { className: 'card', tabIndex: - 1 }, make( 'header', {}, title, make( 'button', { type: 'button', textContent: 'Close' } ) ), groups );
	const root = make( 'div', { id: 'keys-card', hidden: true }, card );
	card.setAttribute( 'role', 'dialog' );
	card.setAttribute( 'aria-labelledby', 'keys-title' );
	document.body.append( root );
	let before = null;

	function fill() {

		const input = inputNow(), column = COLUMN[ input ] ?? 0;
		title.textContent = input === 'keys' ? 'Keys' : input === 'pad' ? 'Controller' : 'Buttons';
		groups.replaceChildren( ...KEYS.map( ( [ name, rows ] ) => {

			const list = make( 'dl' );
			for ( const row of rows ) {

				if ( ! row[ column ] ) continue;
				const keys = make( 'dt' );
				write( keys, named( row[ column ], input ) );
				list.append( keys, make( 'dd', { textContent: row[ 4 ] && handbrake() ? row[ 4 ] : row[ 3 ] } ) );

			}

			return list.children.length ? make( 'section', {}, make( 'h3', { textContent: name } ), list ) : null;

		} ).filter( Boolean ) );

	}

	function toggle( open = root.hidden ) {

		if ( open === ! root.hidden ) return;
		root.hidden = ! open;
		if ( open ) {

			fill();
			before = document.activeElement;
			// (The card itself, not its button: Space still drifts.)
			card.focus( { preventScroll: true } );

		} else if ( before?.closest?.( '#menu' ) ) before.focus();
		else document.activeElement?.blur?.();

	}

	root.addEventListener( 'click', () => toggle( false ) );
	window.addEventListener( 'inputchange', () => root.hidden || fill() );
	window.addEventListener( 'keydown', event => {

		if ( event.ctrlKey || event.metaKey || event.altKey ) return;
		const open = ! root.hidden;
		const mark = event.key === '?' && ! event.repeat;
		if ( open ? ! mark && event.code !== 'Escape' : ! mark || ! keyOpens() || window.cityLoad?.active || document.querySelector( 'dialog[open]' ) || /^(INPUT|TEXTAREA|SELECT)$/.test( event.target?.tagName ) ) return;
		event.preventDefault();
		event.stopImmediatePropagation();
		toggle( ! open );

	}, true );

	return {
		toggle,

		get open() {

			return ! root.hidden;

		},
	};

}

// driver; card: createKeysCard's; walking(), police(): whether they're on; onRoad( east, north ).
// update() each frame.
export function createCoach( { driver, card, walking, police, onRoad, diving = () => false } ) {

	const $ = id => document.getElementById( id );
	const kept = storage( () => JSON.parse( localStorage.getItem( KEY ) ) );
	const lessons = createLessons( {
		done: Array.isArray( kept?.done ) ? kept.done : [], off: kept?.off === true,
		onSave: state => storage( () => localStorage.setItem( KEY, JSON.stringify( state ) ) ),
	} );
	const sense = createSenses( driver );

	const words = make( 'p' );
	const away = make( 'button', { type: 'button', textContent: '×', title: 'No more tips' } );
	away.setAttribute( 'aria-label', 'No more tips' );
	const box = make( 'div', { id: 'coach', hidden: true }, words, away );
	words.setAttribute( 'aria-hidden', 'true' );
	// Read out from an element that's always there: one that was hidden isn't always heard.
	const said = make( 'div', { id: 'coach-said' } );
	said.setAttribute( 'role', 'status' );
	said.setAttribute( 'aria-live', 'polite' );
	const chip = make( 'button', { type: 'button', id: 'keys-chip', title: 'All the keys (?)' }, 'Keys ', make( 'kbd', { textContent: '?' } ) );
	document.body.append( box, said, chip );

	away.addEventListener( 'click', () => {

		lessons.dismiss();
		box.hidden = true;
		// (Not left focused, for Space to press again.)
		away.blur();

	} );
	chip.addEventListener( 'click', () => card.toggle( true ) );
	$( 'keys-open' )?.addEventListener( 'click', () => card.toggle( true ) );
	$( 'tips-again' )?.addEventListener( 'click', event => {

		const button = event.currentTarget, says = button.textContent;
		lessons.restart();
		button.textContent = 'Tips are on';
		button.disabled = true;
		setTimeout( () => Object.assign( button, { textContent: says, disabled: false } ), 2500 );

	} );

	// Nothing else is over the view or being said: the menu, the map, a message.
	const flash = document.querySelector( '#hud .dhud-flash' );
	const free = () => ! card.open && $( 'menu' ).hidden && $( 'bigmap' ).hidden && $( 'note' ).hidden && ! document.querySelector( 'dialog[open], #best-card:not( [hidden] ), #toast:not( [hidden] )' ) && ( ! flash || flash.hidden ) && ! window.cityLoad?.active;

	// On a touch screen, the first place under the chips at the top that's clear of the buttons and
	// readouts, whatever their layout: in the middle if there's room, else off to a side.
	const TAKEN = '#chips button, #you, #ranks, #trip-way, #side button, #map, #damage, #repair, #wanted, #flood-card, #steer-stick, .dhud-touch button, .dhud-cluster, .dhud-tricks b';
	const MARGIN = 6;
	function place() {

		box.style.left = box.style.top = '';
		if ( ! document.body.classList.contains( 'touch' ) ) return;
		const taken = [ ...document.querySelectorAll( TAKEN ) ].map( element => element.getBoundingClientRect() ).filter( rect => rect.width );
		// (offsetWidth, not its rect: that's still moving as it comes in.)
		const { offsetWidth: width, offsetHeight: height } = box;
		const middle = ( innerWidth - width ) / 2;
		for ( let top = 12; top < innerHeight * 0.8 - height; top += 6 ) for ( let aside = 0; aside < middle; aside += 8 ) for ( const left of [ middle - aside, middle + aside ] ) {

			if ( taken.some( rect => left < rect.right + MARGIN && rect.left < left + width + MARGIN && top < rect.bottom + MARGIN && rect.top < top + height + MARGIN ) ) continue;
			box.style.left = `${ Math.round( left + width / 2 ) }px`;
			box.style.top = `${ top }px`;
			return;

		}

	}

	let shown = '';
	let last = performance.now();
	let look = 0;
	function update() {

		const now = performance.now();
		const dt = Math.min( 0.5, ( now - last ) / 1000 );
		last = now;
		const s = sense( dt, { free: free() && ! diving(), walking: walking(), police: police(), onRoad } );
		if ( card.open && ! s.driving && ! s.walking && $( 'menu' ).hidden ) card.toggle( false );
		const hint = lessons.update( dt, s );
		const input = inputNow();
		const next = hint ? `${ hint.id } ${ hint.phase } ${ hint.why } ${ input }` : '';
		if ( next !== shown ) {

			shown = next;
			box.hidden = ! hint;
			if ( ! hint ) return;
			const text = hint.phase === 'done' ? '✓ Nice' : named( hintText( hint.id, input, hint.why ), input );
			box.classList.toggle( 'nice', hint.phase === 'done' );
			box.dataset.hint = hint.id;
			write( words, text );
			said.textContent = text.replace( /[{}✓]/g, '' ).trim();
			// (Starting again for the next one; "Nice" stays where the hint was.)
			if ( hint.phase === 'show' ) place();
			look = now;

		} else if ( hint?.phase === 'show' && now - look > 500 ) {

			// (The stars of a chase, or a trick's name, can come up where it is; and a phone turns.)
			look = now;
			place();

		}

	}

	return { update, lessons };

}
