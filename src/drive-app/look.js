// Free look while driving or flying (docs/world-drive.md, "Looking around"): a mouse dragged over
// the view, or a finger swiped across it on a touch screen, turns the view round the vehicle
// (driver.lookBy: right for right, up for up) without steering it. Let go, it swings back behind
// once you're moving again (drive.js's LOOK_HOLD, LOOK_BACK). Only a press on the view itself
// looks: the HUD's buttons and the plane's stick are elements of their own over it, each keeping
// its own finger (setPointerCapture), so a thumb on the stick and another swiping both work.

// Degrees a CSS pixel turns the view: a mouse drag, and a swipe (a phone's width is a turn or so).
const MOUSE = 0.3;
const TOUCH = 0.45;

// canvas: the view; driver; driving(): looking round is on (driving or flying, nothing over it).
export function createLook( { canvas, driver, driving } ) {

	let held = null;

	const letGo = event => {

		if ( ! held || event.pointerId !== held.id ) return;
		held = null;
		document.body.classList.remove( 'looking' );
		driver.holdLook( false );

	};
	canvas.addEventListener( 'pointerdown', event => {

		// One finger looks at a time; the mouse's left or right button.
		if ( held || ! driving() || ( event.pointerType === 'mouse' && event.button !== 0 && event.button !== 2 ) ) return;
		held = { id: event.pointerId, x: event.clientX, y: event.clientY, rate: event.pointerType === 'mouse' ? MOUSE : TOUCH };
		try {

			canvas.setPointerCapture?.( event.pointerId );

		} catch {

			// (Not a live pointer: followed without it.)

		}

		document.body.classList.add( 'looking' );
		driver.holdLook( true );

	} );
	canvas.addEventListener( 'pointermove', event => {

		if ( ! held || event.pointerId !== held.id ) return;
		if ( ! driving() ) return letGo( event );
		const dx = event.clientX - held.x;
		const dy = event.clientY - held.y;
		held.x = event.clientX;
		held.y = event.clientY;
		driver.lookBy( dx * held.rate, - dy * held.rate );

	} );
	for ( const type of [ 'pointerup', 'pointercancel', 'lostpointercapture' ] ) canvas.addEventListener( type, letGo );
	// A right-button drag looks too, so no menu over the view while driving.
	canvas.addEventListener( 'contextmenu', event => {

		if ( driving() ) event.preventDefault();

	} );

}
