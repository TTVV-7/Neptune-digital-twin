import { APP } from './in-app.js';

// Talking to World Drive's Worker (worker/drive/): the settings, the visit that hands out the Maps
// key after a Turnstile check, the place search, the leaderboard, and signing in for the Supporter
// Pass.

// (vite.drive.config.js's preloads ask for this address early on worlddrive.app.)
const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const TURNSTILE_TIMEOUT = 45000;

// { turnstileSiteKey, mapsOn, googleClientId }, or null where there's no Worker (the Vite dev server
// on its own). googleClientId is '' when there's no signing in.
export async function getConfig() {

	try {

		// (The built page asks as it opens, before this script's here: vite.drive.config.js's preloads.)
		const early = globalThis.worldDriveConfig;
		globalThis.worldDriveConfig = null;
		const res = await ( early ?? fetch( '/api/config', { headers: { Accept: 'application/json' } } ) );
		if ( ! res.ok || ! /json/.test( res.headers.get( 'Content-Type' ) ?? '' ) ) return null;
		const config = await res.json();
		// (No ads in the app: in-app.js.)
		return APP && config ? { ...config, adsense: null } : config;

	} catch {

		return null;

	}

}

// Trades the robot check's token for a visit. For the Maps key, one of the day's drives on the
// Earth, it answers { key, left, visit } (visit: the token scores are posted with, see postScore),
// or { usedUp: true, retryAfter, reason, visit } over a daily cap (the Moon's still open: visit, if
// it came, is for that), { robot: true } when the check failed, or { error } for anything else;
// fromGlobe: true asks for it from a page that has its visit already (the orrery's, the globe's, or
// a link's to another world), so the Worker doesn't count it as a visit again. With another world's
// id ('moon', 'mars', 'vesta', 'ceres': the page opened on a link there), or globe: true (the page's
// own globe of the Earth, as it loads; with start 'city' or 'heist', City Drive's or a 2D heist's page), no drive is spent and there's no key: { free: true, world,
// visit } (the Worker says moon: true, as it always has, for every free world, and globe: true for
// the globe's). `start: 'orrery'` with a free world says this is a plain load opening on the orrery
// (boot.js), not a link to that world: the Worker counts it as such for the admin page's stats, and
// answers the same.
// This browser's player as leaderboard.js keeps it ({ id, secret }), or null.
function keptPlayer() {

	try {

		const saved = JSON.parse( localStorage.getItem( 'world-drive.player' ) );
		return typeof saved?.id === 'string' && typeof saved.secret === 'string' ? { id: saved.id, secret: saved.secret } : null;

	} catch {

		return null;

	}

}

export async function postVisit( token, { world = 'earth', start = null, globe = false, fromGlobe = false } = {} ) {

	let res;
	let body = {};
	try {

		const earth = world === 'earth' && ! globe;
		const asked = world !== 'earth' ? { token, world, ...( start ? { start } : {} ) } : globe ? { token, globe: true, ...( start ? { start } : {} ) } : fromGlobe ? { token, fromGlobe: true } : { token };
		// An Earth drive says who's driving, if this browser has a player: one who has found every
		// Discovery on a world has a bonus drive for it over the address's free one (find-bonus.js).
		const player = earth ? keptPlayer() : null;
		if ( player ) asked.player = player;
		res = await fetch( '/api/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( asked ) } );
		body = await res.json().catch( () => ( {} ) );

	} catch {

		return { error: 'Couldn\'t reach World Drive. Check your connection.' };

	}

	const visit = typeof body.visit === 'string' ? body.visit : null;
	if ( res.ok && typeof body.mapsKey === 'string' && body.mapsKey ) return { key: body.mapsKey, left: body.left, visit, ...typeof body.bonus === 'string' ? { bonus: body.bonus } : {}, ...body.coinDrive === true ? { coinDrive: true } : {} };
	if ( res.ok && ( body.free === true || body.moon === true ) ) return { free: true, world: typeof body.world === 'string' ? body.world : world, visit };
	if ( res.status === 429 ) return { usedUp: true, retryAfter: Number( body.retryAfter ) || 0, reason: body.reason, visit };
	if ( res.status === 403 ) return { robot: true };
	return { error: body.error ?? `World Drive answered ${ res.status }.` };

}

// Once per page load: a Turnstile token (invisible unless Turnstile wants a click, then its widget
// shows in `container`), to trade for the Maps key with postVisit. Rejects when the check failed or
// took too long. The deadline runs from the start, Turnstile's script included: a script that never
// comes (a request stalled by a proxy) times out too, rather than leaving the splash waiting.
let widget = null;
export function robotCheck( siteKey, container ) {

	return new Promise( ( resolve, reject ) => {

		let over = false;
		const timer = setTimeout( () => {

			over = true;
			// Still no script: the next try asks for it afresh.
			if ( ! loaded() ) forgetTurnstile();
			reject( new Error( 'The robot check took too long' ) );

		}, TURNSTILE_TIMEOUT );

		loadTurnstile().then( turnstile => {

			if ( over ) return;
			// Trying again: the last widget goes first.
			if ( widget !== null ) {

				try {

					turnstile.remove( widget );

				} catch {

					// Already gone.

				}

			}

			container.replaceChildren();
			try {

				widget = turnstile.render( container, {
					sitekey: siteKey,
					action: 'visit',
					// Out of sight unless Turnstile needs a click.
					appearance: 'interaction-only',
					callback: token => {

						clearTimeout( timer );
						resolve( token );

					},
					'error-callback': () => {

						clearTimeout( timer );
						reject( new Error( 'The robot check didn\'t work' ) );

					},
				} );

			} catch ( err ) {

				// A widget that can't be made (a bad site key, say) fails the check now, not at the deadline.
				clearTimeout( timer );
				reject( err );

			}

		}, err => {

			clearTimeout( timer );
			reject( err );

		} );

	} );

}

// Turnstile's script makes window.turnstile. (Checked for render: an element with the id
// "turnstile" would show up as window.turnstile too.)
const loaded = () => typeof window.turnstile?.render === 'function';

let turnstileLoading = null;
let turnstileScript = null;
function loadTurnstile() {

	turnstileLoading ??= new Promise( ( resolve, reject ) => {

		if ( loaded() ) return resolve( window.turnstile );
		const script = turnstileScript = document.createElement( 'script' );
		script.src = TURNSTILE_SCRIPT;
		script.async = true;
		script.onload = () => loaded() ? resolve( window.turnstile ) : reject( new Error( 'Turnstile didn\'t load' ) );
		script.onerror = () => {

			forgetTurnstile();
			reject( new Error( 'Turnstile didn\'t load' ) );

		};
		document.head.append( script );

	} );
	return turnstileLoading;

}

function forgetTurnstile() {

	turnstileLoading = null;
	turnstileScript?.remove();
	turnstileScript = null;

}

// { results: [ { name, lat, lon, type, house } ], provider, streetOnly } for a place or address
// (worker/drive/search.js). Throws with a message to show.
export async function searchPlaces( query ) {

	let res;
	try {

		res = await fetch( `/api/search?q=${ encodeURIComponent( query ) }`, { headers: { Accept: 'application/json' } } );

	} catch {

		throw new Error( 'Couldn\'t reach the search. Check your connection.' );

	}

	const body = /json/.test( res.headers.get( 'Content-Type' ) ?? '' ) ? await res.json().catch( () => null ) : null;
	if ( ! body ) throw new Error( 'Search isn\'t available here. Type a latitude and longitude, like 46.57, 8.42.' );
	if ( res.status === 429 ) throw new Error( 'Lots of people are searching. Try again in a moment.' );
	if ( res.status === 400 ) throw new Error( 'Type a place or an address: letters, numbers and simple punctuation.' );
	if ( ! res.ok || ! Array.isArray( body.results ) ) throw new Error( 'Search isn\'t answering. Try again soon.' );
	return body;

}

// --- the leaderboard (worker/drive/players.js, scores.js) ---
// None of these throw: each answers { ok, status, body, retryAfter }, status 0 when the Worker
// couldn't be reached, so a bad connection never gets in the way of driving.

// A new player, made with this visit's token (one visit, one player): body { id, secret, name }.
export function createPlayer( name, visit ) {

	return send( 'POST', '/api/player', { name, visit } );

}

// body { id, name }.
export function renamePlayer( { id, secret }, name ) {

	return send( 'POST', '/api/player/rename', { id, secret, name } );

}

// A run's score: { id, secret, visit, score, tricks, place, vehicle, airTime, runSeconds }. body
// { best, rank, isNewBest } for all time, and the same as `today` and `week`.
export function postScore( run ) {

	return send( 'POST', '/api/score', run );

}

// A board: period 'today', 'week' or 'all', place (or null for anywhere), id (or null) for the
// player's own row. body { total, rows: [ { rank, name, score, tricks, place, vehicle, date } ], me }.
export function getBoard( { period, place = null, world = null, id = null } ) {

	const query = new URLSearchParams( { period } );
	if ( place ) query.set( 'place', place );
	else if ( world ) query.set( 'world', world );
	if ( id ) query.set( 'id', id );
	return send( 'GET', `/api/leaderboard?${ query }` );

}

// --- planet courses (worker/drive/arenas.js) ---
// As the leaderboard's: none of these throw.

// A course's run: { id, secret, visit, course, score, seconds, gates, vehicle }. body { best, rank,
// total, isNewBest }.
export function postArena( run ) {

	return send( 'POST', '/api/arena', run );

}

// A course's board (body { course, total, rows, me }), or with no course every course's top three
// (body { courses: [ { id, total, top, me } ] }).
export function getArena( { course = null, id = null } = {} ) {

	const query = new URLSearchParams();
	if ( course ) query.set( 'course', course );
	if ( id ) query.set( 'id', id );
	return send( 'GET', `/api/arena${ query.size ? `?${ query }` : '' }` );

}

// --- the loading games' all-time boards (worker/drive/loading-bests.js) ---
// As the leaderboard's: none of these throw.

// A run: { id, secret, visit, game, score, seconds }. body { game, best, rank, total, isNewBest }.
export function postCourierRun( run ) {

	return send( 'POST', '/api/courier', run );

}

export function getCourierBoard( day, id = null ) {

	return send( 'GET', `/api/courier?${ new URLSearchParams( { day, ...( id ? { id } : {} ) } ) }` );

}

export function postLoadingBest( run ) {

	return send( 'POST', '/api/loading-best', run );

}

// Every game's top five and, with a player's id, where they are: body { games: { [ id ]: { total, top, me } } }.
export function getLoadingBoards( id = null ) {

	return send( 'GET', `/api/loading-best${ id ? `?${ new URLSearchParams( { id } ) }` : '' }` );

}

// One game's board: body { game, total, rows, me }.
export function getLoadingBoard( game, id = null ) {

	return send( 'GET', `/api/loading-best?${ new URLSearchParams( { game, ...id ? { id } : {} } ) }` );

}

// --- the mini games' all-time boards (worker/drive/mini-boards.js) ---

// A Ceres ball best, or a heist's: { id, secret, visit, game, score, seconds (a heist's) }. body { game, best, rank, total, isNewBest }.
export function postMiniBest( run ) {

	return send( 'POST', '/api/mini-board', run );

}

// One game's board: body { game, total, rows, me }.
export function getMiniBoard( game, id = null ) {

	return send( 'GET', `/api/mini-board?${ new URLSearchParams( { game, ...id ? { id } : {} } ) }` );

}

// --- City Drive's tasks and landmarks (worker/drive/deeds.js) ---
// As the leaderboard's: none of these throw.

// What's been done at a place: { id, secret, visit, place, tasks, landmarks: [ [ page number, name ] ] }.
// body { taken, tasks, landmarks }.
export function postDeeds( deeds ) {

	return send( 'POST', '/api/deeds', deeds );

}

// Streets driven (worker/drive/streets.js has the parts of a post). body { metres, week, all, area }.
export function postStreets( streets ) {

	return send( 'POST', '/api/streets', streets );

}

// Which of these blocks' streets the player's driven, on any device: body { blocks }.
export function getDriven( { id, secret }, blocks ) {

	return send( 'POST', '/api/streets/driven', { id, secret, blocks } );

}

// Their boards: kind 'tasks', 'landmarks' or 'streets', area an area's id for the streets', the rest as
// getBoard's. body { total, rows, me }.
export function getDeedsBoard( { kind, period, place = null, area = null, id = null } ) {

	return send( 'GET', `/api/deeds?${ new URLSearchParams( { kind, period, ...place ? { place } : {}, ...area ? { area } : {}, ...id ? { id } : {} } ) }` );

}

// --- friends (worker/drive/friends.js) ---
// As the leaderboard's: none of these throw.

// The player's friends, who has asked and whom they've asked, and where friends are: room: the room this
// page is in, or null; where: exactly where they are too. body { friends: [ { name, room, at? } ], asked, sent }.
export function getFriends( { id, secret }, { room = null, where = false } = {} ) {

	return send( 'POST', '/api/friends', { id, secret, room, where } );

}

// Ask the player of that nickname to be friends, or say yes to them: body { name, friends }.
export function addFriend( { id, secret }, name ) {

	return send( 'POST', '/api/friends/add', { id, secret, name } );

}

// No longer friends; or turn them down, or take the asking back.
export function removeFriend( { id, secret }, name ) {

	return send( 'POST', '/api/friends/remove', { id, secret, name } );

}

// --- levels (worker/drive/progress.js) ---
// As the leaderboard's: none of these throw.

// What was driven since the last report (levels.js's REPORT), with this visit's token: body { xp,
// level, gained, unlocked, supporter, title, accepted: { areas, spots }, daily?, earned, feats? }. keepalive: as
// the page goes away (pagehide), so the browser sends it all the same. feats: with an empty report,
// ask for every achievement the player has (the answer's feats, if the Worker has a turn for it).
export function postProgress( { id, secret }, visit, report, { keepalive = false, feats = false } = {} ) {

	return send( 'POST', '/api/progress', { id, secret, visit, report, ...feats ? { feats: true } : {} }, { keepalive } );

}

// Every Earth area and start spot this player has driven (Your map, my-map.js): body { places }.
export function getPlaces( { id, secret } ) {

	return send( 'POST', '/api/progress/places', { id, secret } );

}

// The title on this player's nametag (an id in levels.js's TITLES, '' for the newest): body
// { level, title }.
export function postTitle( { id, secret }, title ) {

	return send( 'POST', '/api/player/title', { id, secret, title } );

}

// --- achievements (worker/drive/achievements.js) ---
// As the leaderboard's: none of these throw.

// This player's achievements, with their account's: body { achievements: [ { id, at } ], counts:
// { km, moon, mars, vesta, ceres, looks, rides, streak, parties, challenges }, own and left (the
// player's own trusted counts, and what more of each today will take), rides: [ construction rides
// unlocked ] }.
export function postAchievements( { id, secret } ) {

	return send( 'POST', '/api/achievements', { id, secret } );

}

// --- the Supporter Pass (worker/drive/accounts.js, supporter.js) ---
// As the leaderboard's: none of these throw.

// body { signedIn, name, email, supporter, purchase: { enabled, link, price, clientReferenceId } }.
export function getMe() {

	return send( 'GET', '/api/me' );

}

// Signed in with the ID token from Google's button: body as getMe's, and this browser's session
// cookie set (HttpOnly: the page never sees it).
export function startSession( credential ) {

	return send( 'POST', '/api/session', { credential } );

}

// key: the secret this browser was handed for the account's player (accountPlayer), which goes too.
export function endSession( key = null ) {

	return send( 'DELETE', '/api/session', key ? { key } : {} );

}

// This browser's leaderboard player, made the signed-in account's (a supporter's have a ⭐).
export function linkPlayer( { id, secret } ) {

	return send( 'POST', '/api/player/link', { id, secret } );

}

// The signed-in account's player for this browser (worker/drive/accounts.js's accountPlayer): this
// browser's own (`player`, or null for none) linked to it, or the account's, handed over with a
// secret for this browser, this browser's own folded into it.
export function accountPlayer( player ) {

	return send( 'POST', '/api/player/mine', player ? { id: player.id, secret: player.secret } : {} );

}

// A request to the Worker that never throws: { ok, status, body, retryAfter }, status 0 when it
// couldn't be reached (the challenges' chunk, challenges.js, asks with it too).
export async function send( method, path, body, { keepalive = false } = {} ) {

	try {

		const res = await fetch( path, {
			method,
			headers: body ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
			body: body ? JSON.stringify( body ) : undefined,
			// navigator.sendBeacon can't say the body is JSON, which the Worker asks of every post.
			...( keepalive ? { keepalive: true } : {} ),
		} );
		// Done, with nothing to say (signing out).
		if ( res.status === 204 ) return { ok: true, status: 204, body: {}, retryAfter: 0 };
		const json = /json/.test( res.headers.get( 'Content-Type' ) ?? '' ) ? await res.json().catch( () => null ) : null;
		// Not the Worker answering (the Vite dev server on its own): as good as no connection.
		if ( ! json ) return { ok: false, status: 0, body: {}, retryAfter: 0 };
		return { ok: res.ok, status: res.status, body: json, retryAfter: Number( res.headers.get( 'Retry-After' ) ) || 0 };

	} catch {

		return { ok: false, status: 0, body: {}, retryAfter: 0 };

	}

}
