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
// (`name`: whose page it is, City Drive's or the game's: last-page.js.)
const spotKey = name => `world-drive.${ name }-spot`, killsKey = name => `world-drive.${ name }-killed`;
// Older than this (ms), it's a tab come back to much later: from the start, as asked for.
const FRESH = 30 * 60000;
const parse = text => { try { return JSON.parse( text ); } catch { return null; } };

export function lastSpot( { storage, href, now = Date.now(), name = 'city' } ) {

	const SPOT = spotKey( name ), KILLS = killsKey( name );
	let kept = null, kills = 0;
	try {

		kept = parse( storage.getItem( SPOT ) );
		kills = Number( storage.getItem( KILLS ) ) || 0;
		storage.removeItem( SPOT );
		// (One put out of sight and then let go of is the phone making room for another app, not a crash.)
		if ( kept && ! kept.hidden && now - kept.at < FRESH ) storage.setItem( KILLS, ++ kills );

	} catch { /* private mode */ }

	const same = !! kept && now - kept.at < FRESH && kept.href === href, waiting = kept?.here?.waiting;
	// (`lived`: about how long, in seconds, the page before had been open when it was last heard from.)
	const lived = Number.isFinite( kept?.at - kept?.since ) ? Math.max( 0, ( kept.at - kept.since ) / 1000 ) : null;
	return { here: same && Number.isFinite( kept.here?.lat ) ? kept.here : null, waiting: same && waiting || null, killed: !! kept && ! kept.hidden && now - kept.at < FRESH, kills, opening: !! waiting, lived };

}

// How far the page has got opening its place, noted as each step starts: a page closed in the middle of
// one has no chance to say. (Read once as the next page opens, and let go.)
const stageKey = name => `world-drive.${ name }-stage`;
export function keepStage( { storage, stage, name = 'city' } ) {

	try { storage.setItem( stageKey( name ), stage ); } catch { /* full, or private mode */ }

}

export function lastStage( { storage, name = 'city' } ) {

	try {

		const stage = storage.getItem( stageKey( name ) );
		storage.removeItem( stageKey( name ) );
		return stage;

	} catch { return null; }

}

// Crashed some other way (its 3D graphics lost): the next page here is to go as lightly as after a kill.
export function countKill( { storage, name = 'city' } ) {

	try { storage.setItem( killsKey( name ), ( Number( storage.getItem( killsKey( name ) ) ) || 0 ) + 1 ); } catch { /* private mode */ }

}

export function keepSpot( { storage, where, every = 4000, now = Date.now, page = window, doc = document, name = 'city' } ) {

	const SPOT = spotKey( name ), since = now();
	const keep = () => {

		const here = where();
		try { if ( here ) storage.setItem( SPOT, JSON.stringify( { at: now(), since, href: page.location.href, hidden: doc.hidden, here } ) ); } catch { /* full, or private mode */ }

	};
	const timer = setInterval( () => { if ( ! doc.hidden ) keep(); }, every );
	doc.addEventListener( 'visibilitychange', keep );
	page.addEventListener( 'pagehide', () => { try { storage.removeItem( SPOT ); } catch { /* private mode */ } } );
	return () => clearInterval( timer );

}

// Opening taking too long: `after` seconds with nothing heard while the page is in sight, and a bar says so and
// offers another go. The opening carries on behind it, and the bar goes by itself once something's heard.
export function watchWait( { again, told = () => {}, after = 40, every = 1000, doc = document } ) {

	let quiet = 0, timer = null, bar = null, said = false;
	const heard = () => { quiet = 0; bar?.remove(); bar = null; };
	const look = () => {

		// (Seconds counted by ticks, not the clock: a page held up by its own work isn't one that's stuck.)
		if ( doc.hidden || bar || ++ quiet < after ) return;
		if ( ! said ) told();
		said = true;
		bar = doc.createElement( 'div' );
		bar.id = 'slow-place';
		bar.setAttribute( 'role', 'status' );
		const button = Object.assign( doc.createElement( 'button' ), { type: 'button', textContent: 'Try again' } );
		button.addEventListener( 'click', again );
		bar.append( Object.assign( doc.createElement( 'span' ), { textContent: 'This is taking longer than it should.' } ), button );
		doc.body.append( bar );

	};
	const wait = {
		heard,
		start() { heard(); timer ??= setInterval( look, every ); },
		stop() { clearInterval( timer ); timer = null; heard(); },
	};
	wait.start();
	return wait;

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
