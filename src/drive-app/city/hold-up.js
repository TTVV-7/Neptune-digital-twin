// Keeping City Drive on its feet: one part of a frame failing doesn't stop the rest, a page the phone's
// browser killed comes back where it was, and a place that won't open says so with a way on.

// Runs the frame's parts one at a time. A part that throws is left out of that frame, said once in the
// console and once to `told( name, error )`, and the picture's still drawn.
export function createGuard( told = () => {} ) {

	const failed = new Map();
	const guard = ( name, run ) => {

		try { return run(); } catch ( err ) {

			const times = ( failed.get( name ) ?? 0 ) + 1;
			failed.set( name, times );
			if ( times === 1 ) {

				console.error( `City Drive: ${ name } failed`, err?.stack ?? err );
				told( name, err );

			}

		}

	};
	guard.failed = failed;
	return guard;

}

// Where the ride is, kept every few seconds in the tab while driving and let go when the page is left the
// usual way. Still there as the page opens: the last one didn't leave, it was killed. An iPhone's Safari
// does that when a page takes too much memory, and opens it again by itself. (With nothing driven yet,
// `where` says only { waiting: the city's id }: opening a big one is when most memory's taken.)
const SPOT = 'world-drive.city-spot', KILLS = 'world-drive.city-killed';
// Older than this (ms), it's a tab come back to much later: from the start, as asked for.
const FRESH = 30 * 60000;
const parse = text => { try { return JSON.parse( text ); } catch { return null; } };

export function lastSpot( { storage, href, now = Date.now() } ) {

	let kept = null, kills = 0;
	try {

		kept = parse( storage.getItem( SPOT ) );
		kills = Number( storage.getItem( KILLS ) ) || 0;
		storage.removeItem( SPOT );
		// (One put out of sight and then let go of is the phone making room for another app, not a crash.)
		if ( kept && ! kept.hidden && now - kept.at < FRESH ) storage.setItem( KILLS, ++ kills );

	} catch { /* private mode */ }

	const same = !! kept && now - kept.at < FRESH && kept.href === href, waiting = kept?.here?.waiting;
	return { here: same && Number.isFinite( kept.here?.lat ) ? kept.here : null, waiting: same && waiting || null, killed: !! kept && ! kept.hidden && now - kept.at < FRESH, kills };

}

export function keepSpot( { storage, where, every = 4000, now = Date.now, page = window, doc = document } ) {

	const keep = () => {

		const here = where();
		try { if ( here ) storage.setItem( SPOT, JSON.stringify( { at: now(), href: page.location.href, hidden: doc.hidden, here } ) ); } catch { /* full, or private mode */ }

	};
	const timer = setInterval( () => { if ( ! doc.hidden ) keep(); }, every );
	doc.addEventListener( 'visibilitychange', keep );
	page.addEventListener( 'pagehide', () => { try { storage.removeItem( SPOT ); } catch { /* private mode */ } } );
	return () => clearInterval( timer );

}

// A place that didn't open: why, in plain words, with another go at it or somewhere else.
export function couldNotOpen( name, { again, elsewhere, doc = document } ) {

	doc.getElementById( 'no-place' )?.remove();
	const box = doc.createElement( 'div' );
	box.id = 'no-place';
	box.setAttribute( 'role', 'alertdialog' );
	box.setAttribute( 'aria-labelledby', 'no-place-title' );
	const card = doc.createElement( 'div' );
	const title = Object.assign( doc.createElement( 'b' ), { id: 'no-place-title', textContent: `${ name } didn't load` } );
	const why = Object.assign( doc.createElement( 'p' ), { textContent: globalThis.navigator?.onLine === false ? 'You seem to be offline. Try again once you\'re connected.' : 'Its map didn\'t arrive in full. That\'s usually a slow or busy connection, and a second go often works.' } );
	const button = ( text, run, className = '' ) => {

		const made = Object.assign( doc.createElement( 'button' ), { type: 'button', textContent: text, className } );
		made.addEventListener( 'click', () => { box.remove(); run(); } );
		return made;

	};
	const first = button( 'Try again', again, 'first' );
	card.append( title, why, first, button( 'Go somewhere else', elsewhere ) );
	box.append( card );
	doc.body.append( box );
	first.focus();
	return box;

}
