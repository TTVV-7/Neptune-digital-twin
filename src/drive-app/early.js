// Files asked for before the code that uses them is here: boot.js knows what the globe opens with
// while the game's still coming down (or the robot check's still running), and pictures.js takes
// what it asked for rather than asking again. (No three.js: this is in the page's first script.)

const asked = new Map();

// priority: 'low' for one that may wait for the rest.
export function askEarly( url, priority = 'auto' ) {

	if ( asked.has( url ) ) return;
	const answer = fetch( url, { priority } );
	// (A failure is whoever takes it's to see; nobody may.)
	answer.catch( () => {} );
	asked.set( url, answer );

}

// The answer asked for early, once, or the same asked for now.
export function takeEarly( url ) {

	const answer = asked.get( url );
	asked.delete( url );
	return answer ? answer.catch( () => fetch( url ) ) : fetch( url );

}
