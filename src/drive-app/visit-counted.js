import { readStored, writeStored } from './orrery-first.js';

// What a visit has counted already, for City Drive's page (docs/world-drive.md, "Play stats"). City
// Drive is a page of its own, loaded again for each place, and a visit from the game has driven there
// too, perhaps: without this, one visit at three places would count as three that drove. Kept in the
// tab (sessionStorage) beside the visit's token (CITY_VISIT), and only good for that visit.
export const VISIT_COUNTED = 'world-drive.visit-counted';
// How often the seconds driven are written down (s).
const KEEP_EVERY = 5;

function read( tab ) {

	try {

		const kept = JSON.parse( readStored( VISIT_COUNTED, tab ) );
		return kept && typeof kept === 'object' && Array.isArray( kept.game ) && Array.isArray( kept.city ) ? kept : null;

	} catch {

		return null;

	}

}

// The game's page, off to City Drive: the funnel's steps `visit` has got to in the game.
export function leaveCounted( visit, game, tab = globalThis.sessionStorage ) {

	const kept = read( tab );
	const same = kept?.visit === visit ? kept : { city: [], driven: 0 };
	writeStored( VISIT_COUNTED, JSON.stringify( { visit, game, city: same.city, driven: same.driven } ), tab );

}

// City Drive's page: what its visit has counted there on this page and those before it. `token`: the
// visit's now (null till a page opened straight has its own).
export function countedHere( token, tab = globalThis.sessionStorage ) {

	const kept = read( tab ), now = token();
	const mine = now && kept?.visit === now ? kept : { game: [], city: [], driven: 0 };
	const game = new Set( mine.game ), city = new Set( mine.city );
	let driven = Number.isFinite( mine.driven ) ? mine.driven : 0;
	let written = driven;
	const keep = () => {

		written = driven;
		writeStored( VISIT_COUNTED, JSON.stringify( { visit: token(), game: [ ...game ], city: [ ...city ], driven: Math.round( driven ) } ), tab );

	};

	return {

		// Whether this is the visit's first `key` in City Drive (and from now on it isn't).
		first( key ) {

			if ( city.has( key ) ) return false;
			city.add( key );
			keep();
			return true;

		},
		// Whether the visit had got to the funnel's `step` in the game before it came here.
		inGame: step => game.has( step ),
		// The seconds the visit has driven in City Drive, and `dt` more of them.
		get driven() {

			return driven;

		},
		drove( dt ) {

			driven += dt;
			if ( driven - written >= KEEP_EVERY ) keep();

		},

	};

}
