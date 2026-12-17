// The drop-in card's picture (docs/world-drive.md, "The loading screen"): a painting of where you're
// going, from drive/public/wait/, then the world's others as a slideshow (most pictures by ChatGPT
// through the Codex CLI, Dec 17: wait-<world>-N). On the Moon, Mars, Vesta, Ceres, Mercury, Venus, Phobos, Pluto, Charon, Enceladus, Deimos and Bennu it's that world's own
// (Enceladus's, Deimos's and Bennu's drawn from their data, not painted: scripts/make-enceladus-wait.mjs,
// make-small-worlds-art.mjs); on the
// Earth one of five, never the same as the last one this browser saw. Only the one shown is fetched.

export const WAIT_ART = {
	earth: [ 'coast', 'city', 'alps', 'desert', 'neon', 'earth-bridge', 'earth-forest', 'earth-snow', 'earth-island', 'earth-canyon', 'earth-rain' ],
	moon: [ 'moon', 'moon-1', 'moon-2', 'moon-3' ],
	mars: [ 'mars', 'mars-1', 'mars-2', 'mars-3' ],
	vesta: [ 'vesta', 'vesta-1', 'vesta-2' ],
	ceres: [ 'ceres', 'ceres-1', 'ceres-2', 'ceres-ball' ],
	mercury: [ 'mercury', 'mercury-1', 'mercury-2' ],
	venus: [ 'venus', 'venus-1', 'venus-2' ],
	phobos: [ 'phobos', 'phobos-1', 'phobos-2' ],
	pluto: [ 'pluto', 'pluto-1', 'pluto-2' ],
	charon: [ 'charon', 'charon-1', 'charon-2' ],
	enceladus: [ 'enceladus', 'enceladus-1', 'enceladus-2' ],
	deimos: [ 'deimos', 'deimos-1', 'deimos-2' ],
	bennu: [ 'bennu', 'bennu-1', 'bennu-2' ],
};

// The picture's id for a drop-in on `world`, not `last` where there's another to choose.
export function artFor( world, last = null, random = Math.random ) {

	const list = WAIT_ART[ world ] ?? WAIT_ART.earth;
	const choices = list.length > 1 ? list.filter( id => id !== last ) : list;
	return choices[ Math.floor( random() * choices.length ) ];

}

export const artUrl = id => `/wait/${ id }.webp`;

// The slideshow while the card is up (Tom, 2026-12-17: "might even do a slideshow for the loading
// screens"): `first`, then the world's others in order, round again. Only the one showing and the
// next are fetched.
export function slideshow( world, first ) {

	const list = WAIT_ART[ world ] ?? WAIT_ART.earth;
	const at = Math.max( 0, list.indexOf( first ) );
	return [ ...list.slice( at ), ...list.slice( 0, at ) ];

}

// How long each picture stays, in ms, before the next fades in.
export const SLIDE_MS = 6000;
