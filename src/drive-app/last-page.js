import { countKill, keepSpot, lastSpot } from './city/hold-up.js';

// How the last page of the game in this tab ended (since 2026-12-25): closed by the browser, out of
// memory, or left the usual way. As City Drive does it (city/hold-up.js), under a name of its own, for
// the two pages can follow one another in a tab.

const NAME = 'game';
const store = () => {

	try {

		return globalThis.sessionStorage ?? null;

	} catch {

		return null;

	}

};

// Read once, as the page starts (reading it lets it go): { here, waiting, killed, kills }. here: where it
// was being driven; waiting: with nothing driven, what it was at ('globe', or a drop-in on the 'earth'
// or another 'world').
export const lastPage = lastSpot( { storage: store(), href: globalThis.location?.href, name: NAME } );

// Its 3D graphics lost while in use: the next page here goes lighter too.
export const graphicsLost = () => countKill( { storage: store(), name: NAME } );

export const keepPage = where => keepSpot( { storage: store(), where, name: NAME } );

// Where a page killed was, for the counts: 'earth', 'world' (any other) or 'globe'.
export const wasAt = ( { here, waiting } ) => here ? here.world && here.world !== 'earth' ? 'world' : 'earth' : [ 'earth', 'world' ].includes( waiting ) ? waiting : 'globe';
