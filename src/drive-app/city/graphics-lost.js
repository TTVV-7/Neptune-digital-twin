// The 3D lost while driving: a phone out of graphics memory, or a long spell in the background.
// Says so over the frozen picture, with one button that opens the page again where you were, in the
// same ride and drawn a little lighter. The page hears of it as the window's `city-context-lost`
// event (the play stats count it).
//
// Lost while the page was out of sight, or as it's back, it opens again by itself (lost-3d.js), once.
//
// where(): { lat, lon, heading, east, north, place (a built place, not a listed city), city (its id),
// ride }, or null with nothing being driven. lost( away ): told of it, away with nobody looking.
// lighter(): called before the page opens again from the button.
// small: carryOn's.

import { startsAgain, JUST_BACK } from '../lost-3d.js';

export function watchGraphics( canvas, { where, lost = () => {}, lighter = () => {}, small = false } ) {

	let back = - Infinity;
	document.addEventListener( 'visibilitychange', () => { if ( ! document.hidden ) back = Date.now(); } );

	canvas.addEventListener( 'webglcontextlost', event => {

		event.preventDefault();
		console.warn( 'City Drive: the 3D graphics were lost' );
		window.dispatchEvent( new CustomEvent( 'city-context-lost' ) );
		const hidden = document.hidden;
		lost( hidden || Date.now() - back <= JUST_BACK );
		if ( document.getElementById( 'graphics-lost' ) ) return;
		let href = location.href;
		try { href = carryOn( new URL( location.href ), where(), { small } ); } catch { /* the page as it is */ }
		const again = () => location.assign( href );
		if ( startsAgain( { hidden, back } ) ) return hidden ? document.addEventListener( 'visibilitychange', again, { once: true } ) : again();
		const box = document.createElement( 'div' );
		box.id = 'graphics-lost';
		box.setAttribute( 'role', 'alertdialog' );
		box.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(6,10,16,0.72);';
		const card = document.createElement( 'div' );
		card.style.cssText = 'max-width:340px;padding:20px;border-radius:14px;background:rgba(10,16,26,0.96);border:1px solid rgba(255,255,255,0.14);text-align:center;font:15px/1.45 system-ui,sans-serif;color:#eef2f5;';
		const title = Object.assign( document.createElement( 'b' ), { textContent: 'The graphics stopped' } );
		title.style.cssText = 'display:block;margin-bottom:6px;font-size:18px;';
		const why = Object.assign( document.createElement( 'p' ), { textContent: 'Your browser ran low on memory. You can carry on from this spot, drawn a little lighter. If it happens again, close some other tabs.' } );
		why.style.cssText = 'margin:0 0 16px;color:#b9c6d2;';
		const go = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: 'Carry on' } );
		go.style.cssText = 'width:100%;min-height:48px;border:0;border-radius:10px;background:#ffd60a;color:#071018;font:700 16px system-ui,sans-serif;cursor:pointer;';
		go.addEventListener( 'click', () => { lighter(); again(); } );
		card.append( title, why, go );
		box.append( card );
		document.body.append( box );
		go.focus();

	} );

}

// The page's address, back at the spot. (A listed city is put down at the spot in its own metres. A
// built place is built round the spot, so driving on from its edge starts in its middle. `small`: a phone
// short of memory gets a place built round the spot, not the square it had: smaller after a kill.)
export function carryOn( url, here, { small = false } = {} ) {

	if ( ! here ) return url.href.replace( /^([a-z]+:\/\/[^/]+)\/(?=[?#]|$)/, '$1/city/' );
	// (City Drive's own page, whatever the address has become: anywhere else opens the globe.)
	url.pathname = '/city/';
	const heading = Math.round( ( ( here.heading % 360 ) + 360 ) % 360 );
	if ( here.ride ) url.searchParams.set( 'ride', here.ride );
	if ( here.place && here.inside && ! small ) {

		// (Still in the square it was built with: the same one again, quicker than another.)
		url.searchParams.set( 'at', `${ Math.round( here.east ) },${ Math.round( here.north ) },${ heading }` );
		url.searchParams.set( 'go', '1' );

	} else if ( here.place || small ) {

		if ( ! here.place ) { url.searchParams.delete( 'city' ); url.searchParams.set( 'name', here.name ?? 'Here' ); }
		url.searchParams.set( 'place', `${ here.lat.toFixed( 5 ) },${ here.lon.toFixed( 5 ) }` );
		url.searchParams.set( 'at', `0,0,${ heading }` );
		url.searchParams.set( 'go', '1' );

	} else {

		url.searchParams.set( 'city', here.city );
		url.searchParams.set( 'at', `${ Math.round( here.east ) },${ Math.round( here.north ) },${ heading }` );

	}

	return url.href;

}
