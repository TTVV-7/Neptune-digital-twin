import { storage } from './places.js';

// How much the view costs to draw, kept to what this computer can draw smoothly (2026-12-16, Tom:
// "the game has been getting laggier lately on the browser").
//
// Measured on a Mac mini (Apple M4, Chrome, a Retina screen at 2 pixels a point, an Earth drive by
// the Ferry Building): the world itself took the GPU about 11 ms a frame, and the glow with its
// contact shading (screen-fx.js, Dec 14 and 15) another 40, so the game ran at 29 frames a second.
// Most of that was the sheer number of pixels: 3840 x 1916 of them, each multisampled 4 times in
// the glow's buffers. Two things here:
//
// - Fixed: on a screen of 1.75 pixels a point or more, nothing is multisampled (`multisample`): the
//   pixels are already finer than an edge's steps show, and side by side the pictures can't be told
//   apart. The canvas is made without antialiasing there too (main.js). From 1.4, the glow takes 2
//   samples rather than 4.
// - Watched: while driving, walking or paused, the frame interval is watched (its mean over a
//   couple of seconds, less its slowest frames, so a tile's loading hitch doesn't count). Slower
//   than about 54 frames a second, the next step down LADDER is taken: first fewer pixels a point
//   (on a Retina screen 1.75, then 1.5, which hardly shows), then no contact shading, fewer pixels
//   again, no glow, and at the bottom 1 pixel a point. (The M4 settles on 1.5 without contact
//   shading: 60 fps.) Smooth for a while, a step back up is tried, and if that's slow again it's
//   left longer before the next try. Where the browser can time the GPU (Chrome's
//   EXT_disjoint_timer_query_webgl2), a step up is only tried when the GPU has plenty of room.
// - Held back: some browsers draw at most 30 frames a second however little there is to draw (Safari
//   in an iPhone's Low Power Mode, a phone saving its battery), which looks just like a GPU that's
//   too slow. So where the frames are as slow and as even at the bottom step as at the one it came
//   down from, fewer pixels weren't what it needed: it goes back up to that step, and from then on
//   only frames slower than that pace count as slow, until they come faster again.
//
// The step it settles on is kept in this browser, so the next visit starts there rather than
// stuttering for its first seconds. localStorage 'world-drive.quality' = 'high' turns the watching
// off (always the top step). Nor is a software GPU's (SwiftShader, llvmpipe: the test browsers) frame
// rate watched: the glow and the real sky are off there already, and the tests want what they set.
// The dev-only seam window.worldDriveQualityTest = { watch: true } watches it anyway.

const KEY = 'world-drive.quality';
const TEST = import.meta.env?.DEV ? globalThis.window?.worldDriveQualityTest ?? null : null;
// The frame interval (ms), averaged without its slowest 5 % (a tile's loading hitch), that's too slow
// (under ~54 fps: at 51 a 60 Hz screen shows every fifth frame twice, which judders), and good
// enough to try a step up.
const SLOW_MS = 18.5;
const GOOD_MS = 17.5;
const TRIM = 0.05;
// With the GPU timed, a slow frame rate is only taken for the GPU's if it's this busy (ms): else it's
// the page's own work (loading tiles, say), which fewer pixels wouldn't help.
const GPU_BUSY = 12;
// How long (s) each look at the frames is; ignored for this long after a step (the canvas resizing,
// shaders compiling); intervals over this (ms) aren't counted (a hitch, a hidden tab).
const WINDOW = 2;
const SETTLE = 1;
const HITCH_MS = 250;
// A pace the frames are held to: between these (ms), with EVEN of them within EVEN_BY of the middle
// one (a share). While held, slower than HELD_SLOW times the pace is slow, and under HELD_OVER times
// it, they're held no longer.
const HELD_MS = [ 22, 45 ];
const EVEN = 0.85;
const EVEN_BY = 0.12;
const HELD_SLOW = 1.15;
const HELD_OVER = 0.8;
// Smooth for this long (s) before a step up is tried, doubled each time that step was too slow.
const UP_AFTER = 12;
// With the GPU timed: a step up only while it takes under this share of a 60 Hz frame.
const GPU_ROOM = 0.5;
// From this many pixels a point, nothing is multisampled.
export const NO_MSAA_RATIO = 1.75;

// The steps, top first: pixels a point at most, contact shading, the glow.
const LADDER = [
	{ ratio: 2, ao: true, glow: true },
	{ ratio: 1.75, ao: true, glow: true },
	{ ratio: 1.5, ao: true, glow: true },
	{ ratio: 1.5, ao: false, glow: true },
	{ ratio: 1.25, ao: false, glow: true },
	{ ratio: 1.25, ao: false, glow: false },
	{ ratio: 1, ao: false, glow: false },
];

// Whether a canvas at this many pixels a point needs multisampling.
export const multisample = ratio => ratio < NO_MSAA_RATIO;
// How many samples the glow's buffers take at this many pixels a point (`most` for a low one).
export const glowSamples = ( ratio, most ) => ratio >= NO_MSAA_RATIO ? 0 : ratio >= 1.4 ? Math.min( 2, most ) : most;

// renderer: the world's. top: its pixels a point at the top step (the screen's, capped). apply(step):
// sets the effects for a step ({ ao, glow }); the pixel ratio is set here. effects: whether there's any
// glow or contact shading here at all (none on a phone: screen-fx.js), so with none, a step that only
// turns one off isn't one.
export function createQuality( { renderer, top, apply = () => {}, effects = true } ) {

	// The steps for this screen: none finer than it, and none the same as the one above.
	const steps = [];
	for ( const step of effects ? LADDER : LADDER.map( step => ( { ...step, ao: false, glow: false } ) ) ) {

		const ratio = Math.min( step.ratio, top );
		const last = steps.at( - 1 );
		if ( last && last.ratio === ratio && last.ao === step.ao && last.glow === step.glow ) continue;
		steps.push( { ...step, ratio } );

	}

	const saved = storage( () => localStorage.getItem( KEY ) );
	const fixed = saved === 'high' || ( softwareGpu( renderer ) && ! TEST?.watch );
	let level = fixed ? 0 : Math.min( steps.length - 1, Math.max( 0, Number.parseInt( saved, 10 ) || 0 ) );
	// How many times each step was tried and found slow (a step up to it waits longer each time).
	const strikes = steps.map( () => 0 );
	const intervals = [];
	let windowTime = 0;
	let settle = SETTLE;
	let good = 0;
	// The step it was on when the frames turned slow; the pace (ms) they're held to, once found (see the
	// top); and for that, how many looks in a row at the bottom step found them slow and even, and how
	// many it takes: twice as many each time, so a frame rate just at the edge isn't tried over and over.
	let from = null;
	let held = null;
	let evenLooks = 0;
	let looksToHold = 1;
	// The GPU's time drawing the world, where the browser can say.
	const gpu = gpuTimer( renderer );
	set( level, false );

	function set( to, keep = true ) {

		level = to;
		const step = steps[ level ];
		if ( renderer.getPixelRatio() !== step.ratio ) renderer.setPixelRatio( step.ratio );
		apply( step );
		intervals.length = 0;
		windowTime = 0;
		settle = SETTLE;
		good = 0;
		gpu?.clear();
		if ( keep && ! fixed ) storage( () => localStorage.setItem( KEY, String( level ) ) );

	}

	// The mean, less the slowest TRIM of them.
	function typicalOf( list ) {

		const sorted = [ ...list ].sort( ( a, b ) => a - b );
		const kept = sorted.slice( 0, Math.max( 1, Math.ceil( sorted.length * ( 1 - TRIM ) ) ) );
		return kept.reduce( ( a, b ) => a + b, 0 ) / kept.length;

	}

	// The pace the frames come at (ms), if it's an even one, else null.
	function paceOf( list ) {

		const sorted = [ ...list ].sort( ( a, b ) => a - b );
		const middle = sorted[ Math.floor( sorted.length / 2 ) ];
		if ( middle < HELD_MS[ 0 ] || middle > HELD_MS[ 1 ] ) return null;
		return sorted.filter( ms => Math.abs( ms - middle ) <= middle * EVEN_BY ).length >= sorted.length * EVEN ? middle : null;

	}

	return {

		// Each frame: how long since the last (s), and whether the world's being drawn as you play
		// (driving, walking or paused, nothing over it).
		frame( dt, active ) {

			gpu?.poll();
			if ( fixed || ! active || document.hidden ) {

				intervals.length = 0;
				windowTime = 0;
				return;

			}

			if ( settle > 0 ) {

				settle -= dt;
				return;

			}

			if ( dt * 1000 < HITCH_MS ) intervals.push( dt * 1000 );
			windowTime += dt;
			if ( windowTime < WINDOW || intervals.length < 20 ) return;
			const typical = typicalOf( intervals );
			const pace = paceOf( intervals );
			intervals.length = 0;
			windowTime = 0;
			if ( held && typical < held * HELD_OVER ) {

				// Held no longer (this look was part one pace, part the other: judged from the next).
				held = null;
				return;

			}

			const gpuMs = gpu?.median();
			if ( typical > ( held ? held * HELD_SLOW : SLOW_MS ) && ( gpuMs == null || gpuMs > GPU_BUSY ) ) {

				if ( level < steps.length - 1 ) {

					from ??= level;
					evenLooks = 0;
					strikes[ level ] ++;
					set( level + 1 );
					return;

				}

				// At the bottom, no faster than it was: held to this pace, whatever's drawn. (A page that
				// opened at the bottom, kept there by a visit before, goes to the top.)
				if ( held ) return;
				evenLooks = pace === null ? 0 : evenLooks + 1;
				if ( evenLooks < looksToHold ) return;
				held = pace;
				evenLooks = 0;
				looksToHold *= 2;
				strikes.fill( 0 );
				set( from ?? 0 );
				from = null;
				return;

			}

			from = null;
			evenLooks = 0;
			good = typical < ( held ? held * ( GOOD_MS / SLOW_MS ) * HELD_SLOW : GOOD_MS ) ? good + WINDOW : 0;
			if ( level === 0 || good < UP_AFTER * 2 ** strikes[ level - 1 ] ) return;
			if ( gpuMs != null && gpuMs > GPU_ROOM * 1000 / 60 ) return;
			set( level - 1 );

		},

		// Around the world's drawing each frame (its GPU time, where it can be had).
		begin() {

			gpu?.begin();

		},

		end() {

			gpu?.end();

		},

		get level() {

			return level;

		},

		get step() {

			return steps[ level ];

		},

		// The pace (ms a frame) the browser holds the page to, once it's known to, else null.
		get held() {

			return held;

		},

		get steps() {

			return steps;

		},

		get watching() {

			return ! fixed;

		},

		// The tests, and trying a step by hand from the console.
		set level( to ) {

			set( Math.min( steps.length - 1, Math.max( 0, to | 0 ) ) );

		},

		get gpuMs() {

			return gpu?.median() ?? null;

		},

	};

}

// Whether the GPU is drawn in software (SwiftShader, llvmpipe).
function softwareGpu( renderer ) {

	try {

		const gl = renderer.getContext();
		const info = gl.getExtension?.( 'WEBGL_debug_renderer_info' );
		return /swiftshader|llvmpipe|softpipe|software/i.test( String( gl.getParameter( info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER ) ) );

	} catch {

		return false;

	}

}

// The GPU's time between begin() and end(), each frame, as the browser reports it a frame or two
// later; null where it can't (Safari, Firefox, phones).
function gpuTimer( renderer ) {

	let gl, ext;
	try {

		gl = renderer.getContext();
		ext = gl.getExtension( 'EXT_disjoint_timer_query_webgl2' );

	} catch {

		return null;

	}

	if ( ! ext || typeof gl.createQuery !== 'function' ) return null;
	const pending = [];
	const times = [];
	let open = null;
	return {

		begin() {

			if ( open || pending.length > 4 ) return;
			open = gl.createQuery();
			gl.beginQuery( ext.TIME_ELAPSED_EXT, open );

		},

		end() {

			if ( ! open ) return;
			gl.endQuery( ext.TIME_ELAPSED_EXT );
			pending.push( open );
			open = null;

		},

		poll() {

			while ( pending.length && gl.getQueryParameter( pending[ 0 ], gl.QUERY_RESULT_AVAILABLE ) ) {

				const query = pending.shift();
				if ( ! gl.getParameter( ext.GPU_DISJOINT_EXT ) ) {

					times.push( gl.getQueryParameter( query, gl.QUERY_RESULT ) / 1e6 );
					if ( times.length > 60 ) times.shift();

				}
				gl.deleteQuery( query );

			}

		},

		clear() {

			times.length = 0;

		},

		median() {

			if ( times.length < 10 ) return null;
			const sorted = [ ...times ].sort( ( a, b ) => a - b );
			return sorted[ Math.floor( sorted.length / 2 ) ];

		},

	};

}
