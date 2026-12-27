// Keeping City Drive smooth: the time between frames is watched, and when they come too slowly the
// next thing down a list is given up (fewer pixels, no grass, less far...). main.js makes the list.
//
// With `up` it goes both ways: after a while of smooth driving the step above is tried, so one slow
// spell doesn't cost the rest of the visit, or the week the step is kept. (A phone starts a step below
// the sharpest, so a fast one gets a sharper picture and a warm one a lighter one.) A step up that
// turns out too slow is left longer before it's tried again, and where it settles is kept for the next
// visit.
//
// An iPhone in Low Power Mode runs every page at 30 frames a second whatever it draws, and some
// browsers do the same on a low battery. Frames 33 ms apart on the dot look like a slow phone, and
// stepping all the way down gave a blurry picture and not one frame more. So when they do, a few
// frames are left undrawn (the last picture stays up, for about a quarter of a second): still 33 ms
// apart with nothing to draw is the browser's own pace, and 30 is then what smooth means.

// Seconds of frames to a look; left alone after a step, and after a hitch (loading, a hidden tab).
const LOOK = 2.5;
const SETTLE = 2;
// A browser held to 30: its frames' middle interval (ms), and how much of them is this close to it.
const HALF_PACE = [ 31.5, 35.5 ], STEADY = 2.5, STEADY_SHARE = 0.8;
// Frames left undrawn to tell, and how long (s) the answer's kept.
const PROBE = 8, PROBE_KEPT = 60;
// Smooth for this long (s) before the step above is tried; doubled each time it's found too slow.
const UP_AFTER = 15;

// steps: from the top, { name, down(), up() } (up only where steps go back). start: how many are taken
// from the off. best: the lowest it may go back up to. fewest: the slowest that's smooth (frames a second).
// twoAtOnce: take two steps when far too slow.
// store: { get(), set( level ) }.
export function createQuality( { steps, start = 0, best = 0, up = false, twoAtOnce = ! up, fewest = 45, store = null, say = () => {} } ) {

	const saved = up ? Number.parseInt( store?.get() ?? '', 10 ) : NaN;
	const strikes = steps.map( () => 0 );
	let level = 0, settle = 4, good = 0, intervals = [], time = 0;
	let probing = 0, probed = [], heldTo30 = false, asked = - Infinity, clock = 0;

	const quality = {
		steps,
		off: false,
		// Whether this frame should be drawn (not while telling a slow phone from a slow pace).
		drawing: true,
		get level() { return level; },
		get heldTo30() { return heldTo30; },
		has: name => steps.findIndex( step => step.name === name ) < level,
		// Straight to a step (a first visit's start, a kept one).
		set( to ) {

			while ( level < Math.min( to, steps.length ) ) steps[ level ++ ].down();
			while ( up && level > Math.max( 0, to ) ) steps[ -- level ].up();
			intervals = [];
			time = good = 0;
			settle = SETTLE;

		},
		// Each frame: dt its interval (s), busy: not to be judged now (the city's loading, say).
		watch( dt, busy = false ) {

			if ( quality.off ) return;
			clock += dt;
			if ( probing ) return void probe( dt * 1000, busy );
			if ( busy || dt > 0.5 ) { settle = SETTLE; intervals = []; time = 0; return; }
			if ( ( settle -= dt ) > 0 ) return;
			intervals.push( dt * 1000 );
			time += dt;
			if ( time < LOOK ) return;
			const looked = intervals, fps = pace( looked );
			const span = time;
			intervals = [];
			time = 0;
			if ( heldTo30 && clock - asked > PROBE_KEPT ) heldTo30 = false;
			if ( fps >= ( heldTo30 ? 27 : fewest ) ) {

				good += span;
				if ( up && level > best && good >= UP_AFTER * 2 ** strikes[ level - 1 ] && fps >= ( heldTo30 ? 29 : 57 ) ) {

					steps[ -- level ].up();
					good = 0;
					settle = SETTLE;
					// (Slow again within its first look and it's a strike: see below.)
					quality.tried = level;
					store?.set( level );
					say( `${ fps.toFixed( 0 ) } frames a second, back up to step ${ level }` );

				} else if ( good >= LOOK * 2 ) quality.tried = null;
				return;

			}

			good = 0;
			if ( up && ! heldTo30 && clock - asked > PROBE_KEPT && onTheDot( looked ) ) {

				probing = PROBE + 2;
				probed = [];
				quality.drawing = false;
				return;

			}

			if ( level >= steps.length ) return;
			// (Far too slow, on a computer: two at once, and it's smooth the sooner.)
			const far = twoAtOnce && fps < fewest * 0.6 && level + 1 < steps.length;
			if ( quality.tried === level ) strikes[ level ] = Math.min( 5, strikes[ level ] + 1 );
			quality.tried = null;
			steps[ level ++ ].down();
			if ( far ) steps[ level ++ ].down();
			settle = SETTLE;
			store?.set( level );
			say( `${ fps.toFixed( 0 ) } frames a second, quality step ${ level }${ steps[ level - 1 ].name ? ` (${ steps[ level - 1 ].name })` : '' }` );

		},
	};

	function probe( ms, busy ) {

		// (The first interval still holds the last drawn frame.)
		if ( ! busy && probing <= PROBE ) probed.push( ms );
		if ( -- probing > 0 && ! busy ) return;
		probing = 0;
		quality.drawing = true;
		asked = clock;
		heldTo30 = ! busy && onTheDot( probed );
		settle = SETTLE;
		if ( ! heldTo30 ) return;
		say( 'the browser is held to 30 frames a second' );
		// (What was given up to a pace that isn't the picture's fault comes back.)
		quality.set( Math.max( best, Math.min( level, start ) ) );

	}

	quality.tried = null;
	quality.set( Math.max( best, Number.isFinite( saved ) ? Math.min( steps.length, saved ) : start ) );
	settle = 4;
	return quality;

}

// Frames a second, but for the odd long one: a wait for the next part of the city to be set out isn't what
// the picture costs, and nothing given up here would make it shorter.
function pace( intervals ) {

	const middle = [ ...intervals ].sort( ( a, b ) => a - b )[ intervals.length >> 1 ];
	const usual = intervals.filter( ms => ms <= Math.max( 100, middle * 3 ) );
	return usual.length * 1000 / usual.reduce( ( sum, ms ) => sum + ms, 0 );

}

// Whether frames came every 33 ms, on the dot.
function onTheDot( intervals ) {

	if ( intervals.length < 4 ) return false;
	const middle = [ ...intervals ].sort( ( a, b ) => a - b )[ intervals.length >> 1 ];
	return middle > HALF_PACE[ 0 ] && middle < HALF_PACE[ 1 ] && intervals.filter( ms => Math.abs( ms - middle ) < STEADY ).length >= intervals.length * STEADY_SHARE;

}
