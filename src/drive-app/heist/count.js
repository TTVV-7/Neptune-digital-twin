import { CITY_VISIT, readStored } from '../orrery-first.js';

// The heists' runs in the play stats (stats-protocol.js's `heist`): only for somebody who came from World
// Drive's main page, whose visit it is (it leaves its token in the tab, as it does for City Drive).
// Opened straight, a heist has no visit and counts nothing. Never in the way: it's fetched on its own.
let stats = null;
export function countRun( key ) {

	const visit = readStored( CITY_VISIT, globalThis.sessionStorage );
	if ( ! visit ) return;
	stats ??= import( '../stats.js' ).then( ( { createStats } ) => createStats( { visit } ) );
	stats.then( s => s.add( 'heist', key ) ).catch( () => {} );

}
