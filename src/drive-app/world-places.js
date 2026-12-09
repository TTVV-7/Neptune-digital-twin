// The places of the worlds made in the page (worlds.js), each world's own (moon-places.js,
// mars-places.js, vesta-places.js, ceres-places.js, mercury-places.js, venus-places.js, phobos-places.js, pluto-places.js,
// charon-places.js, enceladus-places.js, deimos-places.js, bennu-places.js): its start spots on the globe's panel, and the
// places its search finds, all in the page, since no map service knows them. Plain data and small
// functions: the Worker names drop-ins and picks challenges' places from these too.

import { CERES_PLACES, CERES_SPOTS } from './ceres-places.js';
import { MARS_PLACES, MARS_SPOTS } from './mars-places.js';
import { MERCURY_PLACES, MERCURY_SPOTS } from './mercury-places.js';
import { VENUS_PLACES, VENUS_SPOTS } from './venus-places.js';
import { PHOBOS_PLACES, PHOBOS_SPOTS } from './phobos-places.js';
import { PLUTO_PLACES, PLUTO_SPOTS } from './pluto-places.js';
import { CHARON_PLACES, CHARON_SPOTS } from './charon-places.js';
import { ENCELADUS_PLACES, ENCELADUS_SPOTS } from './enceladus-places.js';
import { DEIMOS_PLACES, DEIMOS_SPOTS } from './deimos-places.js';
import { BENNU_PLACES, BENNU_SPOTS } from './bennu-places.js';
import { MOON_PLACES, MOON_SPOTS } from './moon-places.js';
import { VESTA_PLACES, VESTA_SPOTS } from './vesta-places.js';
import { searchIn } from './place-search.js';
import { spotWorld } from './worlds.js';

// Each world's start spots, and everything its search finds (the spots among them).
export const SPOTS_ON = { moon: MOON_SPOTS, mars: MARS_SPOTS, vesta: VESTA_SPOTS, ceres: CERES_SPOTS, mercury: MERCURY_SPOTS, venus: VENUS_SPOTS, phobos: PHOBOS_SPOTS, pluto: PLUTO_SPOTS, charon: CHARON_SPOTS, enceladus: ENCELADUS_SPOTS, deimos: DEIMOS_SPOTS, bennu: BENNU_SPOTS };
export const PLACES_ON = { moon: MOON_PLACES, mars: MARS_PLACES, vesta: VESTA_PLACES, ceres: CERES_PLACES, mercury: MERCURY_PLACES, venus: VENUS_PLACES, phobos: PHOBOS_PLACES, pluto: PLUTO_PLACES, charon: CHARON_PLACES, enceladus: ENCELADUS_PLACES, deimos: DEIMOS_PLACES, bennu: BENNU_PLACES };

// The places on `world` whose name (or other name) has every word of `text` in it, best first
// (place-search.js). At most `most`.
export function searchWorld( world, text, most = 8 ) {

	return PLACES_ON[ world ] ? searchIn( PLACES_ON[ world ], text, most ) : [];

}

// A place of a world made in the page by its id ("moon-tycho", "mars-curiosity"), or null.
export function worldSpot( id ) {

	const world = spotWorld( id );
	return world ? PLACES_ON[ world ].find( place => place.id === id ) ?? null : null;

}
