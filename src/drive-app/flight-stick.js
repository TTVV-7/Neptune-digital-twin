// The plane's stick on a touch screen (docs/world-drive.md, "Plane mode"): a circle at the bottom
// left while flying, dragged left and right to bank and turn and up and down to climb and dive,
// more drag for more (driver.stick, { x, y } in −1..1, which plane.js reads alongside the keys); two
// quick flicks the same way a dash (plane.js's dashInput). While it shows, the HUD's steering and
// UP/DOWN buttons give way to it. And "Tilt to fly" (the pause menu's, kept in this browser, off at
// first): the phone's tilt read as the stick, ±TILT° past a DEAD° dead zone from where it was held
// when re-centred (iOS asks for leave to read it when it's switched on, so there it's off at each load).

import { DASH, createDashes } from '../plane-flight.js';

const STORAGE = 'world-drive.tilt';
// Degrees of tilt for the whole stick, past a dead zone of DEAD° (a hand's shake reads as none).
const TILT = 30;
const DEAD = 4;
const FLICK = DASH.flick;
// (The HUD's steering and the plane's UP and DOWN give way to it: style.css's .flight-stick-on.)

const read = () => {

	try {

		return localStorage.getItem( STORAGE );

	} catch {

		return null;

	}

};
const write = value => {

	try {

		localStorage.setItem( STORAGE, value );

	} catch {

		// (Kept for this visit only.)

	}

};
const clamp = v => Math.max( - 1, Math.min( 1, v ) );

// root: where the stick goes (#drive-ui); hud: the HUD's element (its touch buttons); driver; pause:
// the pause menu (its tilt switch and re-centre); isPlane(): flying the plane now.
export function createFlightStick( { root, hud, driver, pause, isPlane } ) {

	const stick = document.createElement( 'div' );
	stick.className = 'flight-stick';
	stick.hidden = true;
	stick.innerHTML = '<div class="flight-stick-knob"></div>';
	root.append( stick );
	const knob = stick.firstElementChild;
	let dragging = null;
	let dragged = { x: 0, y: 0 };
	// The flicks' double taps (plane-flight.js's, on the page's clock).
	const flicks = createDashes();

	const place = ( x, y ) => {

		dragged = { x, y };
		knob.style.transform = `translate( ${ x * 50 }%, ${ - y * 50 }% )`;

	};
	stick.addEventListener( 'pointerdown', event => {

		dragging = event.pointerId;
		// (It throws if the pointer's already gone: a touch ended as it began.)
		try {

			stick.setPointerCapture?.( event.pointerId );

		} catch {

			// Followed without it: the moves still come to the stick while the thumb's on it.

		}

		move( event );
		event.preventDefault();

	} );
	const move = event => {

		if ( event.pointerId !== dragging ) return;
		const box = stick.getBoundingClientRect();
		const r = box.width / 2;
		let x = ( event.clientX - box.left - r ) / r;
		let y = - ( event.clientY - box.top - r ) / r;
		const length = Math.hypot( x, y );
		if ( length > 1 ) {

			x /= length;
			y /= length;

		}

		// A flick past DASH.flick (from inside it), timed as it happens rather than as the next frame
		// finds the stick, so two quick ones are a dash however slow the frames are.
		const flick = ( now, before, plus, minus ) => {

			const dir = now >= FLICK && before < FLICK ? plus : now <= - FLICK && before > - FLICK ? minus : null;
			// Two the same way within DASH.window s of real time: a dash, handed to the plane.
			if ( dir && flicks.press( dir, performance.now() / 1000 ) ) ( driver.stickDashes ??= [] ).push( dir );

		};
		flick( x, dragged.x, 'right', 'left' );
		flick( y, dragged.y, 'up', 'down' );
		place( x, y );

	};
	stick.addEventListener( 'pointermove', move );
	const release = event => {

		if ( event.pointerId !== dragging ) return;
		dragging = null;
		place( 0, 0 );

	};
	stick.addEventListener( 'pointerup', release );
	stick.addEventListener( 'pointercancel', release );

	// Tilt.
	const tiltBox = pause.querySelector( '.tilt-toggle' );
	const centreButton = pause.querySelector( '.tilt-centre' );
	// (Where the browser must ask for the tilt, iOS, it may only from a tap: off at each load, until
	// switched on again.)
	const asks = typeof window.DeviceOrientationEvent?.requestPermission === 'function';
	let tilt = read() === 'on' && ! asks;
	let centre = null;
	let last = null;
	tiltBox.checked = tilt;
	// (The pause menu's buttons are laid out by its CSS, over `hidden`: shown and hidden by display.)
	const showCentre = on => {

		centreButton.hidden = ! on;
		centreButton.style.display = on ? '' : 'none';

	};
	showCentre( tilt );
	window.addEventListener( 'deviceorientation', event => {

		last = { beta: event.beta ?? 0, gamma: event.gamma ?? 0 };
		centre ??= last;

	} );
	tiltBox.addEventListener( 'change', async () => {

		tilt = tiltBox.checked;
		write( tilt ? 'on' : 'off' );
		showCentre( tilt );
		centre = null;
		// (iOS: only from a tap, and only once asked.)
		if ( tilt && typeof DeviceOrientationEvent?.requestPermission === 'function' ) {

			try {

				if ( await DeviceOrientationEvent.requestPermission() !== 'granted' ) throw new Error( 'refused' );

			} catch {

				tilt = false;
				tiltBox.checked = false;
				showCentre( false );
				write( 'off' );

			}

		}

	} );
	centreButton.addEventListener( 'click', () => centre = last );

	// Which way the phone's held: on its side, its beta and gamma swap.
	const tilted = () => {

		if ( ! last || ! centre ) return { x: 0, y: 0 };
		const angle = screen.orientation?.angle ?? window.orientation ?? 0;
		const side = angle === 90 ? 1 : angle === - 90 || angle === 270 ? - 1 : 0;
		const across = side ? ( last.beta - centre.beta ) * side : last.gamma - centre.gamma;
		const along = side ? - ( last.gamma - centre.gamma ) * side : - ( last.beta - centre.beta );
		const past = deg => Math.sign( deg ) * Math.max( 0, Math.abs( deg ) - DEAD ) / TILT;
		return { x: clamp( past( across ) ), y: clamp( past( along ) ) };

	};

	let shown = false;
	// Each frame: shown or not, and the stick (or the tilt) handed to the Driver.
	function update() {

		const show = document.body.classList.contains( 'touch' ) && isPlane();
		if ( show !== shown ) {

			shown = show;
			stick.hidden = ! show;
			// (By a class on the HUD and a rule, as the HUD shows and hides these itself as it turns
			// into a plane.)
			hud.querySelector( '.dhud' )?.classList.toggle( 'flight-stick-on', show );

			if ( ! show ) place( 0, 0 );

		}

		if ( ! isPlane() ) {

			driver.stick = null;
			return;

		}

		const t = tilt && ! dragging ? tilted() : null;
		driver.stick = t ?? ( show ? { ...dragged } : null );

	}

	return {
		update,
		get value() {

			return driver.stick;

		},
	};

}
