// The Moon base's mark on the Moon's globe (Tom, 2026-12-11: "show the garage on the moon globe view"):
// a green house button where the home garage and base are, with the base's level, seen from any range
// as the Discoveries' pins are (finds.js), so the base is easy to spot and fly to. A click flies the
// globe there with the "Your Moon base" start spot's card, to drive from (moon-places.js).

import './base-pin.css';
import { Vector3 } from 'three';
import { HOME, levelOf } from './base-rules.js';

const _p = new Vector3();
const _c = new Vector3();
const _s = new Vector3();
const _d = new Vector3();
const _u = new Vector3();
const RAD = Math.PI / 180;

// camera: the globe's; bodyOf( id ): the world's body ({ group, ellipsoid, heightAt }); owned(): the
// coin items bought; onPick(): fly to the base; covered(): the globe's own pin is on the base (its card
// says the rest), so this one steps aside.
export function createBasePin( { root = document.body, camera, bodyOf, owned = () => new Set(), onPick = () => {}, covered = () => false } ) {

	const pin = document.createElement( 'button' );
	pin.type = 'button';
	pin.className = 'base-pin';
	pin.hidden = true;
	pin.innerHTML = '<span class="base-pin-dot" aria-hidden="true">🏠</span><span class="base-pin-label"></span>';
	const label = pin.querySelector( '.base-pin-label' );
	pin.addEventListener( 'click', () => onPick() );
	root.append( pin );
	let world = null;
	let mode = 'globe';
	let named = '';

	function name() {

		const level = levelOf( owned() );
		const text = level.worth > 0 ? `Your Moon base · ${ level.name }` : 'Your Moon garage';
		if ( text !== named ) {

			named = text;
			label.textContent = text;
			pin.setAttribute( 'aria-label', `${ text }: fly there` );

		}

	}

	return {
		element: pin,
		setWorld( id ) {

			world = id;

		},
		setMode( next ) {

			mode = next;

		},
		// Every frame: placed over the base while the Moon's globe shows, hidden round the far side.
		update() {

			const body = world === HOME.world && mode === 'globe' && ! covered() ? bodyOf( world ) : null;
			if ( ! body ) {

				pin.hidden = true;
				return;

			}

			name();
			body.ellipsoid.getCartographicToPosition( HOME.lat * RAD, HOME.lon * RAD, body.heightAt( HOME.lat, HOME.lon ) ?? 0, _p );
			body.group.localToWorld( _p );
			camera.getWorldPosition( _s );
			body.group.getWorldPosition( _c );
			const facing = _d.copy( _p ).sub( _c ).dot( _u.copy( _s ).sub( _p ) ) > 0;
			_p.project( camera );
			const shown = facing && _p.z < 1 && Math.abs( _p.x ) <= 1 && Math.abs( _p.y ) <= 1;
			pin.hidden = ! shown;
			if ( shown ) pin.style.transform = `translate( ${ Math.round( ( _p.x + 1 ) / 2 * window.innerWidth ) }px, ${ Math.round( ( 1 - _p.y ) / 2 * window.innerHeight ) }px )`;

		},
	};

}
