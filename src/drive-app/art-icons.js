// Painted icons for buildings, in place of their emoji where a list shows one (the Mars colony's
// build lists, the coin shop's Moon base items). Painted by ChatGPT through the Codex CLI,
// 2026-12-17; drive/public/icons/colony/<id>.webp and icons/base/<id>.webp, 128 × 128. A building
// without one, or a picture that fails to load, keeps its emoji.

import './art-icons.css';

const COLONY = new Set( [ 'hq', 'solar', 'drill', 'smelter', 'depot', 'digger', 'reactor', 'habitat', 'electrolyser', 'greenhouse', 'lab', 'silo', 'methane', 'hauler', 'spaceport', 'terraformer' ] );
const BASE = new Set( [ 'base-greenhouse', 'base-drill-near', 'base-solar', 'base-dome', 'base-drill-far', 'base-solar-farm', 'base-helium', 'base-drill-near-2', 'base-drill-far-2', 'base-ring', 'base-refinery', 'base-observatory', 'base-helium-2', 'base-shackleton', 'base-statue', 'base-road', 'base-habitat', 'base-hauler', 'base-lander', 'base-mass-driver', 'base-dome-city', 'base-trade-port', 'base-launch' ] );

export function iconUrl( id ) {

	if ( BASE.has( id ) ) return `/icons/base/${ id }.webp`;
	if ( COLONY.has( id ) ) return `/icons/colony/${ id }.webp`;
	return null;

}

// Fill an icon span with `id`'s picture, or its `emoji` where there's none.
export function fillIcon( span, id, emoji ) {

	const url = iconUrl( id );
	span.classList.toggle( 'art-icon', !! url );
	if ( ! url ) {

		span.textContent = emoji ?? '';
		return span;

	}
	const img = Object.assign( document.createElement( 'img' ), { src: url, alt: '', decoding: 'async', loading: 'lazy' } );
	img.addEventListener( 'error', () => {

		span.classList.remove( 'art-icon' );
		span.textContent = emoji ?? '';

	} );
	span.replaceChildren( img );
	return span;

}
