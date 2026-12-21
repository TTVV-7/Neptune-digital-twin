// The steering stick on a touch screen: a circle at the bottom left, dragged left and right to
// steer by as much as it's dragged (driver.steerStick, -1..1, which drive.js's steerInput reads
// where no key is held), and, flying the plane, in every direction (driver.stick, as the main
// game's flight-stick.js hands it). While it shows, the HUD's two steering arrows give way to it.

// Less than this of the way out is no steering: a thumb at rest.
const DEAD = 0.14;

export function createSteerStick( { hud, driver, driving } ) {

	const stick = document.createElement( 'div' );
	stick.id = 'steer-stick';
	stick.hidden = true;
	stick.setAttribute( 'aria-label', 'Steering' );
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
		place( 0, 0 );

	};
	stick.addEventListener( 'pointerup', release );
	stick.addEventListener( 'pointercancel', release );
	stick.addEventListener( 'contextmenu', event => event.preventDefault() );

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
				place( 0, 0 );

			}

		}

		// Past the dead zone, from none at its edge to all at the rim.
		const x = Math.abs( at.x ) < DEAD ? 0 : Math.sign( at.x ) * ( Math.abs( at.x ) - DEAD ) / ( 1 - DEAD );
		driver.steerStick = show ? x : 0;
		driver.stick = show && driver.aircraft?.on ? { ...at } : null;

	}

	return { update, element: stick };

}
