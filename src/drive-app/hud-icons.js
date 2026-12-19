// Vector icons for the HUD's buttons (Get out, Rocket, Build, the horn, the Mars colony's bar...),
// in place of their emoji. Made in Recraft as one matching set, 2026-12-18, cleaned to a single
// colour: drive/public/icons/hud/<id>.svg. Each is drawn as a CSS mask, so it takes the button's
// own text colour (the accent when Rocket pulses, dark on a yellow primary button).
//
// The markup keeps the emoji: <span class="hud-icon" data-hud-icon="walk">🚶</span>. Once the
// SVG has loaded, the emoji is swapped for it; if it can't load (offline, blocked, a new id with
// no file yet), the emoji stays, so a button is never left blank. Spans added later (on foot,
// the colony bar, a rebuilt Unload button) are picked up by a watcher on the page.

import './hud-icons.css';

export const HUD_ICONS = [ 'walk', 'car', 'rocket', 'build', 'horn', 'ore', 'help', 'orders', 'sell', 'grow', 'home', 'quarry', 'map', 'camera', 'reset', 'plane' ];
const KNOWN = new Set( HUD_ICONS );

export function hudIconUrl( id ) {

	return KNOWN.has( id ) ? `/icons/hud/${ id }.svg` : null;

}

const loaded = new Map(); // id -> Promise<boolean>

function load( id ) {

	if ( ! loaded.has( id ) ) {

		loaded.set( id, new Promise( resolve => {

			const img = new Image();
			img.onload = () => resolve( true );
			img.onerror = () => resolve( false );
			img.src = hudIconUrl( id );

		} ) );

	}

	return loaded.get( id );

}

// Swap one span's emoji for its icon, once the icon's there.
export function fillHudIcon( span ) {

	const id = span.dataset.hudIcon;
	if ( ! hudIconUrl( id ) || span.classList.contains( 'on' ) ) return;
	span.setAttribute( 'aria-hidden', 'true' );
	load( id ).then( ok => {

		if ( ! ok || span.dataset.hudIcon !== id ) return;
		span.style.setProperty( '--hud-icon', `url("${ hudIconUrl( id ) }")` );
		span.dataset.emoji = span.textContent;
		span.textContent = '';
		span.classList.add( 'on' );

	} );

}

export function fillHudIcons( root = document ) {

	if ( root.matches?.( '[data-hud-icon]' ) ) fillHudIcon( root );
	for ( const span of root.querySelectorAll?.( '[data-hud-icon]' ) ?? [] ) fillHudIcon( span );

}

// Fill what's on the page now, and whatever's added later.
export function watchHudIcons( root = document.body ) {

	fillHudIcons( root );
	new MutationObserver( records => {

		for ( const record of records ) for ( const node of record.addedNodes ) if ( node.nodeType === 1 ) fillHudIcons( node );

	} ).observe( root, { childList: true, subtree: true } );

}
