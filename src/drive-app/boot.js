import './style.css';
import { getConfig, postVisit, robotCheck, send } from './api.js';
import * as screens from './screens.js';
import { EARTH_TRIED, EARTH_USED_UP, earthHad, earthUrl, orreryFirstFor, passHere, startTestOf, utcDay, writeStored } from './orrery-first.js';
import { seenPro } from './pro.js';
import { EARTH, FALLBACK, freeWorlds, OFF_EARTH, onWorld, spotWorld, WORLDS } from './worlds.js';
import { playLink } from './play-links.js';
import { askEarly } from './early.js';
import { lastPage } from './last-page.js';
import { addressAt } from './lost-3d.js';

// (Which loads open on the orrery, and the Earth's address from one: orrery-first.js's, kept apart from
// this script, which starts the page as it's imported, so the tests can load them in node.)
export { earthUrl, orreryFirstFor };

// World Drive's first script (docs/world-drive.md): the splash, the Worker's settings and the robot
// check, while the game itself (main.js: three.js, the tiles, the driving, nearly all of the page's
// code) comes down beside them rather than before them; then the visit (the globe's, free: no Maps
// key). So the splash and what World Drive is show at once, the robot check runs while the game
// loads, and the globe is up as soon as both are done and the visit's answered. The Earth's drive
// (the Maps key, one of the day's Earth drives) is asked for later, only when the page first drives
// on the Earth (earthVisit).

// Only the dev server has this (vite.drive.config.js): a key from the environment, for driving on
// Google's tiles without the Worker. The built site always asks the Worker.
const DEV_KEY = __DEV_MAPS_KEY__;
// What a failed download of the game's code says, in Chromium, Firefox and Safari, and Vite's own
// when a chunk's styles don't come: a connection's fault, unlike an error in the code itself.
const NOT_LOADED = /dynamically imported module|Importing a module script failed|Unable to preload|Failed to fetch/i;
// How long (ms) the visit waits, after the robot check, for a challenge link's answer, to know its
// world (it's asked for beside the check, so it's nearly always there by then); one slower than that
// opens its card when it comes, on the world the visit took (the Earth, for want of knowing).
const LINK_WAIT = 4000;

const $ = id => document.getElementById( id );
// The last page here was closed by the browser mid-drive (last-page.js), which has opened it again: with
// where it was pinned, as if by a link there. (A challenge's link opens its card, as it did.)
if ( lastPage.killed && lastPage.here && ! new URLSearchParams( location.search ).has( 'challenge' ) ) history.replaceState( history.state, '', addressAt( location.href, lastPage.here ) );
// Without WebGL 2 (which three.js needs) there's no game to load, nor a visit to spend on it.
const webgl = hasWebGL();
// Whether this load opens on the orrery to pick a world (orrery-first.js): a plain load does, a link
// to a place, a challenge or a party doesn't. Decided once, from the address as it came (the game
// takes things out of it as it uses them). A test's browser on the dev server is asked about only
// there: a built page never reads navigator.webdriver.
// The start test's half this load is in (orrery-first.js's startTestOf: half of plain loads open on
// the orrery, half on the Earth's globe), or null outside it or with the test off. Never a dev server test browser's.
const startTest = startTestOf( location.search, {
	path: location.pathname,
	skip: import.meta.env.DEV && navigator.webdriver === true,
} );
const orreryFirst = orreryFirstFor( location.search, {
	path: location.pathname,
	dev: import.meta.env.DEV,
	webdriver: import.meta.env.DEV && navigator.webdriver === true,
	seam: import.meta.env.DEV ? window.worldDriveOrreryTest ?? null : null,
	arm: startTest?.arm ?? null,
} );
const game = webgl ? import( './main.js' ) : null;
// Caught where it's waited for (start, visit); this only keeps a failed load from being reported twice.
game?.catch( () => {} );
// Then, while the robot check and the visit are still going, what this load opens on: the orrery's
// code, or the Earth's globe's first picture and its city lights (test-globe.js, daylight.js).
// (Not on the dev server, where the tests count what's fetched and when.)
if ( import.meta.env.PROD ) game?.then( () => {

	if ( orreryFirst ) return import( './orrery.js' );
	if ( opensOffEarth( location.search ) ) return;
	askEarly( '/earth/colour-2048.webp' );
	askEarly( '/earth/lights.webp', 'low' );

} ).catch( () => {} );

boot();

async function boot() {

	if ( ! webgl ) return noWebGL();
	screens.splash( 'Warming up the engine...' );
	const config = await getConfig();
	// The Vite dev server on its own (or a built page with no Worker): a key from the environment, or
	// the test globe. A plain load there opens on the orrery as anywhere, the test globe hidden behind
	// it till the Earth's picked; not with a key, which is a developer driving Google's tiles.
	if ( ! config ) return start( orreryFirst && ! DEV_KEY
		? { key: null, worker: false, orreryFirst: true }
		: { key: DEV_KEY || null, worker: false } );
	// (Maps off: the test pad, a challenge link's card over it all the same.)
	splashAd( config.adsense );
	if ( ! config.mapsOn ) return screens.notice( 'resting', { onTestPad: () => start( { key: null, googleClientId: config.googleClientId, passwords: config.passwords === true, turnstileSiteKey: config.turnstileSiteKey, live: !! config.live, liveReason: config.liveReason, liveMoon: config.liveMoon ?? null, liveMoonReason: config.liveMoonReason ?? '', liveWorlds: config.liveWorlds ?? null, adsense: config.adsense ?? null, challengeLink: challengeLink() } ) } );
	visit( config );

}

// Google's ad on the splash, the first loading screen (ads.js, docs/world-drive.md "Ads"), with an
// AdSense publisher id in /api/config: asked for at once, beside the robot check and the game's code,
// and gone with the splash, so it never holds the start back. Not for a browser that has had the
// Supporter Pass (pro.js's seenPro: the Worker's word on the pass only comes once the game's here);
// one that gets it meanwhile takes it away. Shown, blocked or missed is counted by main.js.
function splashAd( adsense ) {

	if ( ! adsense || seenPro() ) return;
	// (So main.js knows to count it, and loads ads.js only then.)
	document.body.dataset.splashAd = 'asked';
	import( './ads.js' ).then( ads => {

		if ( ! $( 'splash' ).hidden ) ads.showAds( { ...adsense, root: $( 'splash' ), place: 'splash' } );

	}, err => console.warn( 'Ads didn\'t load', err?.message ) );

}

// A "challenge a friend" link (/c?challenge=<id>&vs=<handle>, or the same at /): what the Worker
// says of it, asked for once, as the page starts, beside the robot check: a promise of { link:
// { challenge, vs } as the address has them, answer: send's (its body { challenge, vs }) }, or of
// null for no link. Its world is the visit's (a Moon challenge's spends none of the day's Earth
// drives, as a link to the Moon doesn't), and the game opens it (main.js, challenges.js).
let linkAsked = null;
function challengeLink() {

	if ( linkAsked ) return linkAsked;
	const params = new URLSearchParams( location.search );
	const id = Number( params.get( 'challenge' ) );
	if ( ! Number.isSafeInteger( id ) || id < 1 ) return linkAsked = Promise.resolve( null );
	const vs = params.get( 'vs' );
	linkAsked = send( 'GET', `/api/challenges/link?challenge=${ id }${ vs ? `&vs=${ encodeURIComponent( vs ) }` : '' }` ).then( answer => ( { link: { challenge: id, vs }, answer } ) );
	return linkAsked;

}

// The link's answer (challengeLink's), or null if it hasn't come within LINK_WAIT (the Earth, then).
function linkWithin() {

	return Promise.race( [ challengeLink(), new Promise( resolve => setTimeout( () => resolve( null ), LINK_WAIT ) ) ] );

}

// The game, once its code is here (main.js's start, with the visit's key and settings).
async function start( options ) {

	let main;
	try {

		main = await game;

	} catch ( err ) {

		return loadFailed( err );

	}

	run( main, options );

}

// A start that fails (WebGL there when looked for, but no context to be had after all) says so,
// rather than leaving a blank page.
function run( main, options ) {

	return main.start( { startTest, ...options } ).catch( err => {

		console.error( err );
		const detail = startError( err );
		// A context made already lost (getShaderPrecisionFormat's null in three.js's set-up): the
		// browser's stopped giving this page 3D, which a reload in the same tab doesn't mend.
		const lost = /getShaderPrecisionFormat|context lost|isContextLost/i.test( err?.message ?? '' );
		const message = lost
			? `${ main.LOST_3D ?? 'Your browser stopped World Drive\'s 3D graphics. Close this tab and open World Drive in a new one.' } (${ detail })`
			: /WebGL/i.test( err?.message ?? '' )
			? 'World Drive couldn\'t start in this browser. It needs 3D graphics (WebGL): try another browser, or turn on hardware acceleration in this one.'
			: `World Drive couldn't start. Try again in a moment. (${ detail })`;
		screens.notice( 'error', { message, onRetry: () => window.location.reload() } );

	} );

}

// What broke a start, in one short line (the error and where it was thrown), shown on the error
// notice and sent to the Worker's logs as a GET it answers 404 to (/api/start-error?e=...), so a
// start that fails on a phone can be read without the phone.
function startError( err ) {

	const where = String( err?.stack ?? '' ).split( '\n' ).map( line => line.trim() ).find( line => /\.js/.test( line ) ) ?? '';
	const detail = `${ err?.name ?? 'Error' }: ${ err?.message ?? err }${ where ? ` at ${ where.replace( /^at /, '' ) }` : '' }`.slice( 0, 300 );
	try {

		fetch( `/api/start-error?e=${ encodeURIComponent( detail ) }`, { keepalive: true } ).catch( () => {} );

	} catch {}
	return detail;

}

// The game's code didn't come (a dropped connection), or it broke as it ran (an older browser).
function loadFailed( err ) {

	console.error( err );
	const message = NOT_LOADED.test( err?.message ?? '' )
		? 'World Drive didn\'t finish loading. Check your connection and try again.'
		: 'World Drive couldn\'t start in this browser. Try another browser, or update this one.';
	screens.notice( 'error', { message, onRetry: () => window.location.reload() } );

}

// Once per page load: the robot check, then this visit: the globe's (globe: true), which costs
// nothing and is never limited, or a link's to another world, the same. Neither is one of the day's
// Earth drives: the page asks for that (earthVisit) only when it first drives on the Earth, a Drive
// here there, a Join or Go to a friend there, an Earth challenge's start, a link to an Earth place or
// challenge as much as anything else (they only fly the globe there, or open the challenge's card).
// So the Google session it pays for goes only to pages that drive on the Earth, where the globe it
// was spent on used to cost one a page. It's still only asked for once the game's code is here too
// (a download that fails, and each Try again after it, is asked nothing); the two come down side by
// side, and whichever fails first says so.
async function visit( config ) {

	screens.splash( 'Checking the road is clear...' );
	challengeLink();
	const checked = robotCheck( config.turnstileSiteKey, $( 'robot-check' ) ).then( token => ( { token } ), () => ( { robot: true } ) );
	const loaded = game.then( main => ( { main } ), err => ( { err } ) );
	const first = await Promise.race( [ checked, loaded ] );
	if ( first.robot ) return screens.notice( 'robot', { onRetry: () => visit( config ) } );
	if ( first.err ) return loadFailed( first.err );
	const [ { token, robot }, { main, err } ] = await Promise.all( [ checked, loaded ] );
	if ( robot ) return screens.notice( 'robot', { onRetry: () => visit( config ) } );
	if ( err ) return loadFailed( err );

	// A plain load opening on the orrery asks for a free visit (the Moon's, as the fallback world is,
	// but counted as the orrery's); a link to another world, that world's; anything else (a link to an
	// Earth place, an Earth challenge or a party, or ?worlds=0) the globe's, our own picture of the
	// Earth. None of them spends any of the day's Earth drives: the page asks for one (earthVisit) only
	// when it first drives on the Earth.
	const challenge = orreryFirst ? null : await linkWithin();
	const linkedWorld = orreryFirst ? null : opensOffEarth( location.search ) ?? offEarth( challenge?.answer.body?.challenge?.world );
	const outcome = await postVisit( token, orreryFirst ? { world: FALLBACK, start: 'orrery' } : linkedWorld ? { world: linkedWorld } : { globe: true } );
	// (The link's answer as it comes, if it hadn't within LINK_WAIT.)
	const settings = { googleClientId: config.googleClientId, passwords: config.passwords === true, turnstileSiteKey: config.turnstileSiteKey, live: !! config.live, liveReason: config.liveReason, liveMoon: config.liveMoon ?? null, liveMoonReason: config.liveMoonReason ?? '', liveWorlds: config.liveWorlds ?? null, adsense: config.adsense ?? null, challengeLink: challengeLink() };
	// (A Worker from before the globe's visit takes it for an Earth visit: the key now, as it was.)
	if ( outcome.bonus ) screens.toast( bonusWords( outcome.bonus ), 9000 );
	if ( outcome.coinDrive ) coinDriveTaken();
	if ( outcome.key ) return run( main, { key: outcome.key, left: outcome.left, visit: outcome.visit, ...settings } );
	// The orrery (a plain load, over nothing shown yet: main.js), the globe of the Earth, or a link's
	// other world: none of the day's Earth drives spent, and one asked for when the page drives on the
	// Earth. Picking the Earth anywhere turns the page to its globe, in place.
	if ( outcome.free ) {

		let game = null;
		const started = run( main, { key: null, visit: outcome.visit, ...settings, earthVisit: earthVisit( config, () => game ), opensOn: linkedWorld, orreryFirst } );
		started.then( handle => game = handle ?? null );
		return started;

	}

	if ( outcome.usedUp ) return usedUp( config, outcome, main, challengeLink() );
	if ( outcome.robot ) return screens.notice( 'robot', { onRetry: () => visit( config ) } );
	screens.notice( 'error', { message: outcome.error, onRetry: () => visit( config ) } );

}

// The world a link opens on, if it's one of the worlds made in the page (worlds.js): a spot's
// ?spot=moon-..., ?spot=vesta-... and so on, or ?at= with world=moon, world=vesta and so on, or a
// mini game's ?play=mars-tycoon (play-links.js)
// (places.js's linkedPlace); else null.
function opensOffEarth( search ) {

	const params = new URLSearchParams( search );
	return spotWorld( params.get( 'spot' ) ) ?? ( params.has( 'at' ) ? offEarth( params.get( 'world' ) ) : null ) ?? spotWorld( playLink( search )?.spot );

}

// `id` if it's one of the worlds made in the page, else null.
function offEarth( id ) {

	return OFF_EARTH.includes( id ) ? id : null;

}

// The Earth's drive for a page on the globe (main.js's earthVisit, called by its openEarth the first
// time the page drives on the Earth, and never again once it's had a key): the robot check again
// (Turnstile's tokens are good for one ask each; its widget, if it needs a click, in the drop-in's
// loading card, which is up meanwhile), then POST /api/visit as an Earth drive for a page already
// counted as a visit (fromGlobe). Resolves { key, left, visit }, or null with a word on why: over a
// cap, the used-up notice (usedUpNotice, as for a page opened over one), its button turning the globe
// to the Moon (game(): main.js's handle, once it has started); the check or the Worker failing, a
// toast, to try Drive here again. Over a cap, a Drive here again before the caps start afresh shows
// the notice again without asking (the Worker would only say the same). With signing in set up, the
// notice has the pitch ("Get the Supporter Pass": main.js's pitchPass, the pass's sheet) and a sign-in,
// as usedUp's does, over either cap: a supporter signing in there, or getting the pass, has it asked
// for again at the next Drive here, counted by their account (and past the cap for everyone). What the
// Worker says is kept for the orrery's Earth sheet too (EARTH_USED_UP: used up today, or got in).
function earthVisit( config, game ) {

	let refused = null;
	const accounts = !! ( config.googleClientId || config.passwords === true );
	const turnedAway = async outcome => {

		refused = { outcome, until: Date.now() + outcome.retryAfter * 1000 };
		const pitch = game()?.pitchPass;
		usedUpNotice( outcome, { world: FALLBACK, onMoon: () => game()?.setWorld( FALLBACK ), onCity: game()?.goCity, onPass: accounts && pitch ? () => pitch() : undefined, coins: coinsFor( game(), () => refused = null ) } );
		if ( ! accounts ) return;
		let supporter;
		try {

			// (Already here: it comes with the game's code.)
			supporter = await import( './supporter.js' );

		} catch ( err ) {

			console.error( err );
			return;

		}

		supporter.fillAccountArea( $( 'notice' ).querySelector( '.account' ) );
		// A supporter here already has had their 30 today; anyone else signing in with the pass (or
		// getting it) is a supporter whose drives are their account's: asked again at the next Drive here.
		const setUp = onPass => supporter.setUpSupporter( { worker: true, googleClientId: config.googleClientId, passwords: config.passwords === true, turnstileSiteKey: config.turnstileSiteKey, onPass } );
		if ( setUp( null )?.me?.supporter ) return;
		setUp( () => {

			refused = null;
			$( 'notice' ).hidden = true;
			screens.toast( 'You have the Supporter Pass: press Drive here for the real 3D Earth.', 8000 );

		} );

	};

	const ask = async () => {

		if ( refused && Date.now() < refused.until ) {

			turnedAway( refused.outcome );
			return null;

		}

		// (The tiles' connection, opened while the check runs: fetch's, which has one of its own.)
		if ( ! document.querySelector( 'link[ rel = preconnect ]' ) ) document.head.append( Object.assign( document.createElement( 'link' ), { rel: 'preconnect', href: 'https://tile.googleapis.com', crossOrigin: 'anonymous' } ) );
		let token;
		try {

			token = await robotCheck( config.turnstileSiteKey, $( 'loading' ).querySelector( '.robot-check' ) );

		} catch {

			screens.toast( 'The quick robot check didn\'t go through, so the 3D Earth didn\'t open. Try again (it can help to turn off a blocker for this site).', 9000 );
			return null;

		}

		const outcome = await postVisit( token, { fromGlobe: true } );
		if ( outcome.key ) {

			writeStored( EARTH_USED_UP, null );
			// (A free player's try, now had: `left` is null for the pass's and the owner's.)
			if ( outcome.left != null && ! outcome.bonus && ! outcome.coinDrive && outcome.left === 0 ) writeStored( EARTH_TRIED, earthHad() );
			if ( outcome.bonus ) screens.toast( bonusWords( outcome.bonus ), 9000 );
			if ( outcome.coinDrive ) coinDriveTaken();
			return outcome;

		}

		if ( outcome.usedUp ) {

			if ( outcome.reason === 'tried' ) writeStored( EARTH_TRIED, earthHad() );
			else writeStored( EARTH_USED_UP, utcDay() );
			turnedAway( outcome );
			return null;

		}

		screens.toast( outcome.robot ? 'The quick robot check didn\'t go through, so the 3D Earth didn\'t open. Try again.' : `${ outcome.error } Try the 3D Earth again.`, 9000 );
		return null;

	};
	// Whether the Worker has turned this page's Earth drive away for now (over a cap: main.js's
	// Surprise me goes to another world then).
	ask.refused = () => !! refused && Date.now() < refused.until;
	return ask;

}

// A bonus Earth drive bought with coins was just used for this one: coins.js hears it (an event, so
// this first chunk doesn't load the coins' rules).
function coinDriveTaken() {

	window.dispatchEvent( new Event( 'world-drive:coin-drive' ) );
	screens.toast( 'Bonus Earth drive: one of the drives you bought with coins.', 9000 );

}

// The toast for a bonus Earth drive (find-bonus.js): every Discovery on `world` found.
function bonusWords( world ) {

	const name = WORLDS[ world ]?.name ?? 'a world';
	return `Bonus Earth drive: you found every Discovery on ${ world === 'moon' ? 'the ' : '' }${ name }.`;

}

// The used-up notice (screens.js's 'used-up'), wherever today's Earth drives turn out to be used up:
// a page whose visit was turned away as it loaded (usedUp) and a Drive here on the Earth turned away
// (earthVisit). outcome: postVisit's { retryAfter, reason }; world: the free world its button names,
// onMoon what it does; onPass, with signing in set up, its "Get the Supporter Pass" (main.js's
// pitchPass: the pass's sheet).
// (A pass holder signed out is only asked to sign in again: no City Drive button pushing it off screen.)
function usedUpNotice( { retryAfter, reason }, { world, onMoon, onCity, onPass, coins = null } ) {

	// This browser was last signed in with the pass (supporter.js): signed out, it's counted as anyone
	// else's, so the notice asks them to sign in again (its account area has the sign-in) and doesn't
	// pitch a pass they've paid for already.
	const passName = onPass ? passHere() : null;
	screens.notice( 'used-up', { retryAfter, reason, world, onMoon, onCity: passName === null ? onCity : undefined, onPass: passName === null ? onPass : undefined, passName, coins } );

}

// The used-up notice's coins (screens.js's coinPart) from `game` (main.js's noticeCoins), or null
// before the game has started. A bonus drive bought there is asked for as the page opened on the
// Earth (a fresh visit, which takes it); bought(): what was refused for now is forgotten first.
function coinsFor( game, bought = () => {} ) {

	const coins = game?.noticeCoins?.();
	if ( ! coins ) return null;
	return { ...coins, onDrive: () => {

		bought();
		location.assign( earthUrl( null, location.href ) );

	} };

}

// Today's Earth drives are used up (this visitor's free one, or everyone's for the day). The other
// worlds (the Moon, Mars, Vesta and Ceres) are ours to stream and cost nothing, so they're never
// limited: the game starts on the Moon at once, on the Moon's globe with the Earth closed (main.js's
// earthClosed; the others are a tap away), and a toast says why. Picking the Earth shows the used-up
// notice, with its countdown and a way back to the Moon. A supporter's drives (a day pass's too) are
// counted by their account, not this address (10 a day), and the day's cap for everyone doesn't
// turn them away, so with signing in set up that notice has a sign-in too, and the pitch: this is
// the moment someone wants more of the Earth, so the toast and the notice both offer "Get more Earth
// drives" (the pass's sheet: 24 hours, or for good). A supporter on a new browser, or back from
// paying (?supporter=thanks, supporter.js, or the tab they paid in closed), would otherwise be stuck
// on the Moon until tomorrow. Once the account here has the pass (signing in there, paying, or the
// page's own first word on it), the page reloads to ask for the visit again: once, so a supporter
// who has had their 10 stays on the Moon rather than reloading round and round.
// (supporter.js comes with the game's code, so it's waited for here.)
async function usedUp( config, outcome, main, link = null ) {

	const { retryAfter, reason } = outcome;
	// The notice's sign-in and the pitch: only with signing in set up (a pass is an account's).
	const accounts = !! ( config.googleClientId || config.passwords === true );
	const watch = accounts && ! askedAgain();
	let supporter = null;
	// (Not a plain reload, which would be a plain load, the orrery's: the same page at an Earth address.)
	const again = () => {

		markAskedAgain();
		location.assign( earthUrl( null, location.href ) );

	};
	const watchForPass = () => {

		if ( ! watch || ! supporter ) return;
		const handle = supporter.setUpSupporter( { worker: true, googleClientId: config.googleClientId, passwords: config.passwords === true, turnstileSiteKey: config.turnstileSiteKey, onPass: again } );
		// The pass already known here (it came after the visit was counted): at once.
		if ( handle?.me?.supporter ) again();

	};
	// (The game, once it has started: which world it's on names the notice's way back there.)
	let game = null;
	const earthClosed = () => {

		usedUpNotice( outcome, { world: game?.world ?? FALLBACK, onMoon: () => {}, onCity: game?.goCity, onPass: accounts && game?.pitchPass ? () => game.pitchPass() : undefined, coins: coinsFor( game ) } );
		if ( ! supporter ) return;
		watchForPass();
		supporter.fillAccountArea( $( 'notice' ).querySelector( '.account' ) );

	};
	const started = run( main, {
		key: null, visit: outcome.visit, googleClientId: config.googleClientId, passwords: config.passwords === true, turnstileSiteKey: config.turnstileSiteKey, live: !! config.live, liveReason: config.liveReason, liveMoon: config.liveMoon ?? null, liveMoonReason: config.liveMoonReason ?? '', liveWorlds: config.liveWorlds ?? null, adsense: config.adsense ?? null, challengeLink: link,
		earthClosed: { onEarth: earthClosed, usedUp: true },
	} );
	// Once the globe has turned to the Moon (it loads after the game starts), so it's read with the
	// Moon in view rather than running out over the splash; named by the world it's on by then (Mars,
	// say, picked before the Moon had loaded), and the others listed as free too.
	started.then( started => {

		game = started;
		if ( ! game ) return;
		onceOffEarth( game, () => {

			const here = game.world;
			const free = `so you're ${ onWorld( here ) }: free and unlimited, as ${ freeWorlds( here ) } are. The Earth opens again tomorrow.`;
			const more = accounts && game.pitchPass ? { label: 'Get more Earth drives', onClick: () => game.pitchPass() } : null;
			screens.toast( reason === 'daily' ? `Today's free Earth drives are all taken, ${ free }` : `You've had today's free Earth drive, ${ free }`, more ? 15000 : 10000, more );

		} );

	} );
	if ( ! accounts ) return;
	try {

		supporter = await import( './supporter.js' );

	} catch ( err ) {

		// The notice goes without its sign-in.
		console.error( err );
		return;

	}

	// After the game has set up the pass's sign-in itself (which clears onPass), so a supporter whose
	// account here has the pass (or gets it: back from paying) is sent back to the Earth.
	if ( await started ) watchForPass();

}

// fn() once the game's globe is on another world (looked at a few times a second, for up to two
// minutes: a world that doesn't load says so itself).
function onceOffEarth( game, fn ) {

	const since = Date.now();
	const look = () => {

		if ( game.world !== EARTH ) return fn();
		if ( Date.now() - since < 120000 ) setTimeout( look, 250 );

	};
	look();

}

// Whether the page has already reloaded once to ask for the visit as a supporter's (see usedUp),
// this tab: kept for the tab's session, as the reload starts the page afresh.
const ASKED_AGAIN = 'world-drive-asked-as-supporter';

function askedAgain() {

	try {

		return sessionStorage.getItem( ASKED_AGAIN ) === String( new Date().toISOString().slice( 0, 10 ) );

	} catch {

		return false;

	}

}

function markAskedAgain() {

	try {

		sessionStorage.setItem( ASKED_AGAIN, String( new Date().toISOString().slice( 0, 10 ) ) );

	} catch {

		// Without storage, a supporter past their 30 could reload once more each time; no worse.

	}

}

// Whether this browser can draw the game: WebGL 2, which three.js needs. The context made to find
// out is let go of at once.
function hasWebGL() {

	// The built page has found out already (vite.drive.config.js's preloads).
	if ( typeof globalThis.worldDriveWebGL === 'boolean' ) return globalThis.worldDriveWebGL;

	try {

		const gl = document.createElement( 'canvas' ).getContext( 'webgl2' );
		gl?.getExtension( 'WEBGL_lose_context' )?.loseContext();
		return !! gl;

	} catch {

		return false;

	}

}

// No WebGL (turned off, blocked, or a crawler's renderer: Google's has none): no visit, and instead
// of the globe the panel's words about World Drive (drive/index.html's .site-info), with a line on
// why there's no globe. Only those words show on the panel (style.css, body.no-webgl).
function noWebGL() {

	screens.hideSplash();
	document.body.classList.add( 'no-webgl' );
	const ui = $( 'globe-ui' );
	const note = Object.assign( document.createElement( 'p' ), {
		className: 'no-webgl-note',
		textContent: 'World Drive needs 3D graphics (WebGL), which this browser has turned off or doesn\'t have, so there\'s no globe to drive from here. Try another browser, or turn on hardware acceleration in this one.',
	} );
	ui.querySelector( '.intro' ).after( note );
	ui.querySelector( '.about-open' ).addEventListener( 'click', () => $( 'about' ).showModal() );
	ui.hidden = false;

}
