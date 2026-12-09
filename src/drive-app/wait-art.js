// The drop-in card's picture (docs/world-drive.md, "The loading screen"): a painting of where you're
// going, from drive/public/wait/. On the Moon, Mars, Vesta, Ceres, Mercury, Venus, Phobos, Pluto, Charon, Enceladus, Deimos and Bennu it's that world's own
// (Enceladus's, Deimos's and Bennu's drawn from their data, not painted: scripts/make-enceladus-wait.mjs,
// make-small-worlds-art.mjs); on the
// Earth one of five, never the same as the last one this browser saw. Only the one shown is fetched.

export const WAIT_ART = {
	earth: [ 'coast', 'city', 'alps', 'desert', 'neon' ],
	moon: [ 'moon' ],
	mars: [ 'mars' ],
	vesta: [ 'vesta' ],
	ceres: [ 'ceres' ],
	mercury: [ 'mercury' ],
	venus: [ 'venus' ],
	phobos: [ 'phobos' ],
	pluto: [ 'pluto' ],
	charon: [ 'charon' ],
	enceladus: [ 'enceladus' ],
	deimos: [ 'deimos' ],
	bennu: [ 'bennu' ],
};

// The picture's id for a drop-in on `world`, not `last` where there's another to choose.
export function artFor( world, last = null, random = Math.random ) {

	const list = WAIT_ART[ world ] ?? WAIT_ART.earth;
	const choices = list.length > 1 ? list.filter( id => id !== last ) : list;
	return choices[ Math.floor( random() * choices.length ) ];

}

export const artUrl = id => `/wait/${ id }.webp`;
