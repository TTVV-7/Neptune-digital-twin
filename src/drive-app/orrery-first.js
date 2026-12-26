import { EARTH_ONCE } from './earth-free.js';

// Which loads open on the orrery, and the address that goes to the Earth from one that did
// (docs/world-drive.md, "The orrery", "Opening it"). Plain functions and the two small things kept in
// the browser, with no imports, so the page's first script (boot.js), the orrery (orrery.js) and the
// tests (scripts/test-drive-orrery-first.mjs, in node) share them.
//
// A plain load opens on the orrery, the Sun's family, to pick a world from: the Earth isn't the one
// everyone drives first just because it's the one the page used to start on. Such a load spends none
// of the day's Earth drives (each costs a little in Google's 3D tiles): it asks the Worker for a free
// visit, and picking the Earth reloads the page at an Earth address (earthUrl), which asks for the
// Earth's visit then. So the Earth's visits count only people who chose the Earth.

// What, in the address, says the page was opened for something else than picking a world, so it goes
// there instead: a place (spot, at), a challenge (challenge, vs), a party to join, and the way back from
// paying for the Supporter Pass (supporter=thanks: they've just paid for Earth drives, and its toast
// mustn't land under a modal), the pass's own sheet asked for (pass: World Drive Build's links), and a
// mini game (play: play-links.js).
const NOT_FIRST = [ 'spot', 'at', 'challenge', 'vs', 'party', 'supporter', 'reset', 'pass', 'play' ];
// Whether a plain load opens on the orrery at all. It did from 2026-11-20 till 2026-11-22, when the
// owner had it open on the Earth's globe again, as it used to (a free visit: the globe's, which
// spends none of the day's Earth drives; one is asked for when it first drives on the Earth). The
// orrery is a tap away (the panel's Worlds), and ?worlds=1 still opens it. True opens on it again.
export const ORRERY_FIRST = false;
// The start test (2026-12-17, the owner's pick): while ORRERY_FIRST is off, half of the browsers that
// open a plain load get the orrery and half the Earth's globe, to see what each start does to Earth
// drives (each a Google 3D tiles session), play time and pass sales. Each browser keeps its half
// (START_ARM), so a returning player always gets the same start. Ended 2026-12-24 by the owner: every
// plain load opens on the Earth's globe again, whichever half its browser was in (or as ORRERY_FIRST
// says). True runs the test again.
export const START_TEST = false;
// The start test's two halves.
export const ARMS = [ 'globe', 'galaxy' ];
// What earthUrl takes out of the address before putting its own target in: a place's link (places.js's
// LINK_PARAMS) and a challenge's.
const TARGET_PARAMS = [ 'spot', 'at', 'name', 'region', 'heading', 'world', 'challenge', 'vs', 'play' ];
// A challenge link's own path (challenge-rules.js's LINK_PATH, /c), with or without more after it.
const CHALLENGE_PATH = /^\/c(\/|$)/;

// Whether a load opens on the orrery: `search`, the address's ?query, and `path` its path. Not for
// anything NOT_FIRST names, nor a challenge link's path, nor ?worlds=1 (which opens it all the same,
// over an Earth visit, as it always has: main.js) or ?worlds=0 (today's Earth, no orrery: the address
// every Earth reload goes to). On the dev server (`dev`) a test's browser (`webdriver`, which the page
// reads only there) gets the plain Earth load as before, so the tests written for it go on as they
// were, unless its seam (window.worldDriveOrreryTest) asks for this, { first: true }.
// `arm`: the start test's half this load is in (startTestOf's), if it's in the test: the galaxy half
// opens on the orrery with ORRERY_FIRST off.
export function orreryFirstFor( search = '', { path = '/', dev = false, webdriver = false, seam = null, arm = null } = {} ) {

	if ( ! plainLoad( search, path ) ) return false;
	// (A test's browser on the dev server: as its seam asks, whatever ORRERY_FIRST says, so the
	// orrery-first load stays tested for the day it's switched on again.)
	if ( dev && webdriver ) return seam?.first === true;
	return ORRERY_FIRST || ( START_TEST && arm === 'galaxy' );

}

// Whether `search` and `path` are a plain load's: one opened for picking a world, not a link to a
// place, a challenge or a party, nor ?worlds=0 or ?worlds=1. (A tagged link, ?ref=instagram, is plain.)
export function plainLoad( search = '', path = '/' ) {

	const params = new URLSearchParams( search );
	if ( NOT_FIRST.some( name => params.has( name ) ) ) return false;
	if ( CHALLENGE_PATH.test( path ) ) return false;
	const worlds = params.get( 'worlds' );
	return worlds !== '0' && worlds !== '1';

}

// This browser's half of the start test (ARMS), picked at random the first time and kept (START_ARM).
// Without storage, a new pick each load: the test's counts still split about evenly.
export function startArm( storage = globalThis.localStorage, random = Math.random ) {

	const kept = readStored( START_ARM, storage );
	if ( ARMS.includes( kept ) ) return kept;
	const arm = random() < 0.5 ? 'globe' : 'galaxy';
	writeStored( START_ARM, arm, storage );
	return arm;

}

// What the start test counts on this page (main.js, stats.js), or null: { arm, first }, first when
// this page is the plain load the test was decided on (its visit counted once), else the Earth's
// reload that a galaxy half's page made when the Earth was picked (?worlds=0, the same tab), whose
// Earth drive and play are its half's too. Kept for the tab (START_TAB, sessionStorage), so the
// reload finds it; any other load (a link) is outside the test and clears it. Not on the dev server's
// test browsers (`skip`), nor with the test off.
export function startTestOf( search = '', { path = '/', skip = false, storage = globalThis.localStorage, tab = globalThis.sessionStorage, random = Math.random } = {} ) {

	if ( skip || ORRERY_FIRST || ! START_TEST ) return null;
	if ( plainLoad( search, path ) ) {

		const arm = startArm( storage, random );
		writeStored( START_TAB, arm, tab );
		return { arm, first: true };

	}

	const kept = readStored( START_TAB, tab );
	if ( ARMS.includes( kept ) && new URLSearchParams( search ).get( 'worlds' ) === '0' ) return { arm: kept, first: false };
	writeStored( START_TAB, null, tab );
	return null;

}

// The half of the start test this tab is in, for City Drive's page (its driving is the half's too), or
// null for one that came from outside the test.
export function startTabOf( tab = globalThis.sessionStorage ) {

	const arm = START_TEST && ! ORRERY_FIRST ? readStored( START_TAB, tab ) : null;
	return ARMS.includes( arm ) ? { arm, first: false } : null;

}

// The address that goes to the Earth from this page (`href`), as a path and query: one that asks for
// the Earth's visit as it loads, never the orrery again. `target`:
// - null: this page as it is, the Earth asked for again (a supporter's pass come: boot.js's usedUp),
// - {}: this page without its link (a place's, a challenge's), at / (the Earth button on a page opened
//   on another world's link: boot.js's toEarth),
// - { spot }: an Earth start spot's id, which the page flies to and pins (one picked on the orrery's
//   Earth sheet),
// - { at: { lat, lon, name, region, heading } }: any other place on the Earth, the same way (an Earth
//   driver picked in "who's driving"); with a spot too, as a fallback for an id that isn't one,
// - { challenge, vs }: a challenge's id (and a friend's handle, for their ghost), whose card opens there.
// Anything else in the address (?party=, ?pro=1) stays. ?worlds=0 is added only when nothing in it
// already keeps the orrery shut, so a link to a spot stays the link it would be anyway.
export function earthUrl( target = null, href = 'https://worlddrive.app/' ) {

	const url = new URL( href );
	url.searchParams.delete( 'worlds' );
	if ( target ) {

		url.pathname = '/';
		for ( const name of TARGET_PARAMS ) url.searchParams.delete( name );
		const { spot, at, challenge, vs } = target;
		if ( typeof spot === 'string' && spot ) url.searchParams.set( 'spot', spot );
		// (With a spot too, where it is as well: places.js's linkedPlace takes a spot it knows first,
		// and an id it doesn't know falls back to this rather than to nothing.)
		if ( at && Number.isFinite( at.lat ) && Number.isFinite( at.lon ) ) {

			url.searchParams.set( 'at', `${ +at.lat.toFixed( 6 ) },${ +at.lon.toFixed( 6 ) }` );
			if ( at.name ) url.searchParams.set( 'name', String( at.name ) );
			if ( at.region ) url.searchParams.set( 'region', String( at.region ) );
			if ( Number.isFinite( at.heading ) ) url.searchParams.set( 'heading', String( Math.round( at.heading ) ) );

		}

		if ( Number.isSafeInteger( Number( challenge ) ) && Number( challenge ) > 0 ) {

			url.searchParams.set( 'challenge', String( Number( challenge ) ) );
			if ( typeof vs === 'string' && vs ) url.searchParams.set( 'vs', vs );

		}

	}

	// (While the start test runs, every such address says so: its galaxy half's Earth reload must open
	// on the Earth, and be told from a plain load, startTestOf; the globe half's is the Earth's anyway.)
	if ( ( ORRERY_FIRST || START_TEST ) && plainLoad( url.search, url.pathname ) ) url.searchParams.set( 'worlds', '0' );
	return url.pathname + url.search;

}

// What goes to the Earth for something picked on a page with the Earth a reload away (main.js's
// setWorld( EARTH, { at } ), passed on as onEarth( at )): a place (an Earth start spot, by its id;
// anything else by where it is) or a challenge ({ challenge, vs }, challenges.js), as earthUrl takes it;
// {} for nothing in particular.
export function earthTarget( picked ) {

	if ( ! picked || typeof picked !== 'object' ) return {};
	if ( picked.challenge != null ) return { challenge: picked.challenge, vs: picked.vs ?? null };
	// (A place on another world never comes here: only the Earth's are reloaded for.) A start spot
	// goes by its id; where it is goes too, should the id be some other kind of place's.
	const spot = typeof picked.id === 'string' && picked.id && ! picked.world ? picked.id : null;
	const at = Number.isFinite( picked.lat ) && Number.isFinite( picked.lon ) ? picked : null;
	return { ...( spot ? { spot } : {} ), ...( at ? { at } : {} ) };

}

// --- kept in the browser (each read and write in a try, the page working without them) ---

// The world last picked on the orrery (orrery.js writes it on each Drive): the next plain load's
// orrery opens with its sheet up and Drive in focus, so a returning player is one tap or Enter from
// where they were, with the whole Solar System still the first thing they see.
export const LAST_WORLD = 'world-drive.last-world';
// The UTC day an Earth visit was last turned away as used up (boot.js), cleared by any Earth visit that
// gets in: only for the orrery's Earth sheet to say it may be, since Drive there still reloads and the
// Worker decides (a supporter, or a cap that's changed, gets in).
export const EARTH_USED_UP = 'world-drive.earth-used-up';

// This browser has had its one free try of the real 3D Earth (the Worker decides, by its own cookie and
// the account: worker/drive/earth-try.js; this is only for the pin's card to say so).
// '1' for the one try ever; with a free drive a day (earth-free.js), the UTC day it was last had.
export const EARTH_TRIED = 'world-drive.earth-tried';
export const earthHad = () => EARTH_ONCE ? '1' : utcDay();
// Whether this browser has had its free one (today's, or its only one), or been told the day's are gone.
export function hadEarth() {

	return readStored( EARTH_TRIED ) === earthHad() || ! EARTH_ONCE && readStored( EARTH_USED_UP ) === utcDay();

}

// This visit's token, left in the tab (sessionStorage) on the way to City Drive, whose page has no
// robot check of its own: what it counts (stats.js) goes with it (city/main.js).
export const CITY_VISIT = 'world-drive.city-visit';
// And the party's code, for a tab in one (friends.js): City Drive carries on in it (city/others.js).
export const CITY_PARTY = 'world-drive.city-party';
// Whom City Drive's page is opened to find ({ name, at: ms }), to be put beside once it's built (others.js).
export const CITY_MEET = 'world-drive.city-meet';

// This browser was last signed in to an account with the Supporter Pass (supporter.js writes it,
// with the account's name, while one is signed in; another account signed in without it clears it).
// Signed out, the pass doesn't count here, so a page turned away from the Earth (boot.js) asks them
// to sign in again rather than pitching a pass they already have.
export const PASS_HERE = 'world-drive.pass-here';

// The start test's half this browser is in ('globe' or 'galaxy': startArm), and the half this tab's
// test page was in (sessionStorage: startTestOf). Neither says anything of who: a coin toss.
export const START_ARM = 'world-drive.start-arm';
export const START_TAB = 'world-drive.start-test';
// The start test's funnel steps already counted in this tab (sessionStorage, stats.js): a galaxy
// half's page and its Earth reload are one visit, so a minute driven on each isn't two.
export const START_STEPS = 'world-drive.start-steps';

// The name of the account with the pass this browser was last signed in to ('' if it had none), or null.
export function passHere( storage = globalThis.localStorage ) {

	const value = readStored( PASS_HERE, storage );
	return value === null ? null : value.slice( 0, 80 );

}

export const utcDay =( now = Date.now() ) => new Date( now ).toISOString().slice( 0, 10 );

export function readStored( key, storage = globalThis.localStorage ) {

	try {

		return storage?.getItem( key ) ?? null;

	} catch {

		return null;

	}

}

export function writeStored( key, value, storage = globalThis.localStorage ) {

	try {

		if ( value === null ) storage?.removeItem( key );
		else storage?.setItem( key, value );

	} catch {

		// Without storage (a private window, site data blocked), nothing's remembered; no worse.

	}

}

// Whether today's Earth drive looks used up here (EARTH_USED_UP is today's date).
export function usedUpToday( storage = globalThis.localStorage, now = Date.now() ) {

	return readStored( EARTH_USED_UP, storage ) === utcDay( now );

}
