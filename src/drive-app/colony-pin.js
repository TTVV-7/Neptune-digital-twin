// The Mars colony's mark on the Mars globe (Tom, 2026-12-17: "can the tycoon game show on the mars
// world view"): an orange 🏗️ button over the colony by Jezero with its level, seen from any range as
// the Moon base's is (base-pin.js). A click drops in there and opens the overhead view.

import './base-pin.css';
import { put } from './base-pin.js';
import { COLONY, levelOf } from './colony-rules.js';

// camera: the globe's; bodyOf( id ): the world's body; colony(): the colony or null (none yet);
// onPick(): go there; covered(): the globe's own pin is on the colony, so this one steps aside.
export function createColonyPin( { root = document.body, camera, bodyOf, colony = () => null, onPick = () => {}, covered = () => false } ) {

	const pin = document.createElement( 'button' );
	pin.type = 'button';
	pin.className = 'base-pin colony-pin';
	pin.hidden = true;
	pin.innerHTML = '<span class="base-pin-dot" aria-hidden="true">🏗️</span><span class="base-pin-label"></span>';
	const label = pin.querySelector( '.base-pin-label' );
	pin.addEventListener( 'click', () => onPick() );
	root.append( pin );
	let world = null;
	let mode = 'globe';
	let named = '';

	function name() {

		const now = colony();
		const text = now ? `Your Mars colony · ${ levelOf( now ).name }` : 'Mars Tycoon: start a colony';
		if ( text === named ) return;
		named = text;
		label.textContent = text;
		pin.setAttribute( 'aria-label', `${ text }: go there` );

	}

	return {
		element: pin,
		setWorld( id ) { world = id; },
		setMode( next ) { mode = next; },
		// Every frame: over the colony while the Mars globe shows, hidden round the far side.
		update() {

			const body = world === COLONY.world && mode === 'globe' && ! covered() ? bodyOf( world ) : null;
			if ( ! body ) {

				pin.hidden = true;
				return;

			}
			name();
			put( pin, body, COLONY, camera );

		},
	};

}
