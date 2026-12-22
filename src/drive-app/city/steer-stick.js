// The steering stick on a touch screen: a circle at the bottom left, dragged left and right to
// steer by as much as it's dragged (driver.steerStick, -1..1, which drive.js's steerInput reads
// where no key is held), and, flying the plane, in every direction (driver.stick, as the main
// game's flight-stick.js hands it). While it shows, the HUD's two steering arrows give way to it.

// In the air the spins (drive.js's airInput) are asked for by keys, which the stick presses this far
// out, let go again a little nearer the middle.
const SPIN = 0.6, SPIN_LET_GO = 0.45;

// Less than this of the way out is no steering: a thumb at rest.
const DEAD = 0.14;

export function createSteerStick( { hud, driver, driving } ) {

	const stick = document.createElement( 'div' );
	stick.id = 'steer-stick';
	stick.hidden = true;
	stick.setAttribute( 'role', 'img' );
	stick.setAttribute( 'aria-label', 'Steering stick: drag left and right' );
	const knob = stick.appendChild( document.createElement( 'i' ) );
	document.body.append( stick );
	let dragging = null;
	let at = { x: 0, y: 0 };
	const place = ( x, y ) => {

		at = { x, y };
		knob.style.transform = `translate( ${ x * 58 }%, ${ - y * 58 }% )`;

	};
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

		place( x, y );

	};
	stick.addEventListener( 'pointerdown', event => {

		dragging = event.pointerId;
		stick.classList.add( 'held' );
		try {

			stick.setPointerCapture?.( event.pointerId );

		} catch {

			// (The pointer's gone already: followed without it.)

		}

		move( event );
		event.preventDefault();

	} );
	stick.addEventListener( 'pointermove', move );
	const release = event => {

		if ( event.pointerId !== dragging ) return;
		dragging = null;
		stick.classList.remove( 'held' );
		place( 0, 0 );

	};
	stick.addEventListener( 'pointerup', release );
	stick.addEventListener( 'pointercancel', release );
	stick.addEventListener( 'contextmenu', event => event.preventDefault() );

	// Spinning off a jump: the stick pushed out once it's in the air is A or D held, as the HUD's
	// arrows were. One still held from the corner before the jump isn't, till it's let back.
	let spinning = null;
	let fresh = false;
	function spin( airborne ) {

		const out = Math.abs( at.x );
		if ( ! airborne ) fresh = false;
		else if ( out < SPIN_LET_GO ) fresh = true;
		const key = ! airborne || ! fresh || out < ( spinning ? SPIN_LET_GO : SPIN ) ? null : at.x > 0 ? 'KeyD' : 'KeyA';
		if ( key === spinning ) return;
		if ( spinning ) driver.release( spinning );
		spinning = key;
		if ( key ) driver.press( key );

	}

	let shown = false;
	// Each frame: shown while driving on a touch screen, and the stick handed to the Driver.
	function update() {

		const root = hud.querySelector( '.dhud' );
		const show = !! root?.classList.contains( 'touch' ) && driving();
		if ( show !== shown ) {

			shown = show;
			stick.hidden = ! show;
			root?.classList.toggle( 'steer-stick-on', show );
			if ( ! show ) {

				dragging = null;
				stick.classList.remove( 'held' );
				place( 0, 0 );

			}

		}

		// Past the dead zone, from none at its edge to all at the rim.
		const x = Math.abs( at.x ) < DEAD ? 0 : Math.sign( at.x ) * ( Math.abs( at.x ) - DEAD ) / ( 1 - DEAD );
		driver.steerStick = show ? x : 0;
		spin( show && !! driver.air && ! driver.flying && ! driver.aircraft?.on );
		driver.stick = show && driver.aircraft?.on ? { ...at } : null;

	}

	return { update, element: stick };

}
