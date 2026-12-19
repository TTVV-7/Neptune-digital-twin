// The Moon base's mark on the Moon's globe (Tom, 2026-12-11: "show the garage on the moon globe view"):
// a green house button where the home garage and base are, with the base's level, seen from any range
// as the Discoveries' pins are (finds.js), so the base is easy to spot and fly to. A click flies the
// globe there with the "Your Moon base" start spot's card, to drive from (moon-places.js).

import './base-pin.css';
import { Vector3 } from 'three';
import { CRATERS, HOME, baseItem, isDrill, levelOf } from './base-rules.js';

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
	put.camera = camera;
	pin.addEventListener( 'click', () => onPick() );
	root.append( pin );
	// The ice drills bought: a small 🧊 dot each over its crater (Tom, 2026-12-12: "they should just
	// be small icons"), with its name as a tooltip; a click flies there too.
	const drills = new Map();
	function drillDot( id ) {

		if ( drills.has( id ) ) return drills.get( id );
		const item = baseItem( id );
		const dot = document.createElement( 'span' );
		dot.className = 'base-pin-drill';
		dot.textContent = item?.icon ?? '🧊';
		dot.title = item?.name ?? 'Ice drill';
		dot.hidden = true;
		root.append( dot );
		drills.set( id, dot );
		return dot;

	}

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

			const globe = world === HOME.world && mode === 'globe' ? bodyOf( world ) : null;
			const has = globe ? owned() : new Set();
			const body = globe && ! covered() ? globe : null;
			let at = null;
			if ( body ) {

				name();
				at = put( pin, body, HOME );

			} else pin.hidden = true;

			// A drill under the base's own marker (zoomed out, they're on top of each other) is left out.
			for ( const [ id, dot ] of drills ) if ( ! has.has( id ) ) dot.hidden = true;
			for ( const id of has ) {

				const spot = isDrill( id ) ? CRATERS[ baseItem( id )?.crater ] : null;
				if ( ! spot ) continue;
				const dot = drillDot( id );
				const where = put( dot, globe, spot );
				if ( where && at && where.x > at.x - 26 && where.x < at.x - 17 + pin.offsetWidth + 8 && Math.abs( where.y - at.y ) < 26 ) dot.hidden = true;

			}

		},
	};

}

// Puts `element` over ( lat, lon ) on `body` as `camera` sees it ({ x, y } px), or hides it round the
// far side (null).
export function put( element, body, { lat, lon }, camera = put.camera ) {

	put.camera = camera;

	body.ellipsoid.getCartographicToPosition( lat * RAD, lon * RAD, body.heightAt( lat, lon ) ?? 0, _p );
	body.group.localToWorld( _p );
	put.camera.getWorldPosition( _s );
	body.group.getWorldPosition( _c );
	const facing = _d.copy( _p ).sub( _c ).dot( _u.copy( _s ).sub( _p ) ) > 0;
	_p.project( put.camera );
	const shown = facing && _p.z < 1 && Math.abs( _p.x ) <= 1 && Math.abs( _p.y ) <= 1;
	element.hidden = ! shown;
	if ( ! shown ) return null;
	const x = Math.round( ( _p.x + 1 ) / 2 * window.innerWidth );
	const y = Math.round( ( 1 - _p.y ) / 2 * window.innerHeight );
	element.style.transform = `translate( ${ x }px, ${ y }px )`;
	return { x, y };

}
