// A button pressed while another finger is already down: a thumb on GAS, a tap on your level. A
// browser makes a click only of the first finger on the screen, so without this every button in City
// Drive was dead while you were driving (Tom, 2026-12-26: "the account button doesnt seem to work
// on mobile").

// The pedals and the stick are held, not clicked: they have their own listeners.
const HELD = '.dhud-touch, .steer-stick';
// How soon after ours a click of the browser's own on the same button is taken for the same tap (ms).
const SAME_TAP = 700;

export function secondFingerTaps( root = document ) {

	const down = new Map(); // pointerId → the button it went down on
	let sent = null;
	const buttonAt = node => node?.closest?.( 'button' );

	root.addEventListener( 'pointerdown', event => {

		if ( event.pointerType !== 'touch' || event.isPrimary ) return;
		const button = buttonAt( event.target );
		if ( button && ! button.closest( HELD ) ) down.set( event.pointerId, button );

	}, true );

	root.addEventListener( 'pointerup', event => {

		const button = down.get( event.pointerId );
		if ( ! button ) return;
		down.delete( event.pointerId );
		// (Lifted somewhere else: not a tap.)
		const { left, right, top, bottom } = button.getBoundingClientRect();
		const over = buttonAt( root.elementFromPoint( event.clientX, event.clientY ) );
		const inside = event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
		if ( over !== button && ! inside ) return;
		button.click();
		sent = { button, at: event.timeStamp };

	}, true );

	root.addEventListener( 'pointercancel', event => down.delete( event.pointerId ), true );

	root.addEventListener( 'click', event => {

		if ( ! sent || ! event.isTrusted || buttonAt( event.target ) !== sent.button || event.timeStamp - sent.at > SAME_TAP ) return;
		sent = null;
		event.preventDefault();
		event.stopImmediatePropagation();

	}, true );

}
