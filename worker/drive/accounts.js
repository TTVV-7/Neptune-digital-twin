import { verifyIdToken } from '../google.js';
import { HttpError, isObject, json, noContent, randomToken, readJson, sha256Hex } from '../http.js';
import { SESSION_SECONDS, profileFrom, sessionCookies, testCertsUrl } from '../sessions.js';
import { PERIODS, forgetBoards } from './boards.js';
import { authenticate, credentials, database, takeTurn } from './players.js';
import { mergeFriends } from './friends.js';
import { mergeStreets } from './streets.js';
import { NUMBERS, readTallies } from '../../src/drive-app/achievement-rules.js';
import { purchaseFor, supporterPass } from './supporter.js';
import { googleClientId } from './settings.js';
import { isAdmin } from './admin.js';

// World Drive's accounts (docs/world-drive.md): "Sign in with Google", or a username and a password
// (logins.js), for the Supporter Pass, so a pass bought once is yours in any browser, and for the
// player's level and times on every device. Driving and the leaderboard never need one. The
// page gets an ID token from Google's button and posts it here; it's checked as the construction
// app checks its own (google.js: Google's signature, our client id, not expired, a verified email),
// and the answer comes with a session cookie for 30 days, made and read as that app's (sessions.js)
// under a name of its own: HttpOnly, SameSite=Lax, and on https Secure with the __Host- prefix.
// Only the SHA-256 of the cookie's token is kept. Anyone with a Google account can sign in. A
// username's sign-in (logins.js) makes the same session, for the same account when both are
// linked: one account, one player, whichever way you signed in.

const cookies = sessionCookies( 'wd_session' );
// Sign-ins, and players linked, a visitor may make in a day (counted as the leaderboard's names
// are, limits.js). A Google token can be sent again for the hour it's good for, and each sign-in is
// a new session kept for 30 days, so this keeps a script from filling the database with them. An
// IPv6 visitor is counted by its /48, not its /64: a /48 (which a free tunnel broker hands out)
// holds 65,536 /64s, each of which would otherwise have 50 of its own. Sessions last a month, so
// nobody signing in for themselves comes near it (a whole school on one address included).
export const SIGN_INS_DAILY = 50;
const LINKS_DAILY = 20;
// Guest accounts (POST /api/guest) a visitor may make in a day, an IPv6 one by its /48 as above: a
// buyer needs one, so this only keeps a script from filling the database with them.
export const GUESTS_DAILY = 20;
// A guest account nothing was bought with is deleted once it's this many days old (as the next
// guest account is made), its session with it.
export const GUEST_DAYS = 7;

// POST /api/session { credential }: what /api/me says (now signed in), with the session cookie.
export async function signIn( { request, env, url, limits, now } ) {

	const clientId = googleClientId( env );
	if ( ! clientId ) throw new HttpError( 503, 'Sign-in isn\'t set up' );
	const db = database( env );
	const body = await readJson( request, 16 * 1024 );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );

	const claims = await verifyIdToken( body.credential, { clientId, certsUrl: testCertsUrl( env ) } );
	// Only a good token is counted.
	await takeTurn( limits, request, 'sign-in', now, SIGN_INS_DAILY, 48 );
	const { sub, email, name } = profileFrom( claims );
	const { id } = await db.prepare( `INSERT INTO accounts ( google_sub, email, name, created_at, last_login_at ) VALUES ( ?1, ?2, ?3, ?4, ?4 )
		ON CONFLICT ( google_sub ) DO UPDATE SET email = excluded.email, name = excluded.name, last_login_at = excluded.last_login_at
		RETURNING id` ).bind( sub, email, name, now ).first();
	return signedIn( { request, env, url, now }, id );

}

// The answer to a sign-in to the account `id` (Google's here, a username's in logins.js): what
// /api/me says, with a new session's cookie. A fresh session every time, replacing any this browser
// had, and expired ones are tidied away.
//
// A guest account this browser had (POST /api/guest: a pass bought here signed out) is folded into
// the account signed in to first: its purchases (and any subscription heard of for it) become that
// account's, and the guest account is deleted, its session with it. Only this browser's guest
// account, by its session, and never one signed in to itself.
export async function signedIn( { request, env, url, now }, id ) {

	const db = database( env );
	const token = randomToken( 32 );
	const old = cookies.read( request, url );
	const oldHash = old ? await sha256Hex( old ) : '';
	const guest = 'SELECT s.account_id FROM sessions s JOIN accounts g ON g.id = s.account_id WHERE s.token_hash = ?1 AND g.guest = 1 AND g.id <> ?2';
	await db.batch( [
		db.prepare( `UPDATE purchases SET account_id = ?2 WHERE account_id IN ( ${ guest } )` ).bind( oldHash, id ),
		db.prepare( `UPDATE subscriptions SET account_id = ?2 WHERE account_id IN ( ${ guest } )` ).bind( oldHash, id ),
		db.prepare( `DELETE FROM accounts WHERE id IN ( ${ guest } )` ).bind( oldHash, id ),
		db.prepare( 'DELETE FROM sessions WHERE expires_at <= ? OR token_hash = ?' ).bind( now, oldHash ),
		db.prepare( 'INSERT INTO sessions ( token_hash, account_id, created_at, expires_at ) VALUES ( ?, ?, ?, ? )' )
			.bind( await sha256Hex( token ), id, now, now + SESSION_SECONDS * 1000 ),
	] );
	return json( await meFor( env, await accountById( db, id ) ), 200, { 'Set-Cookie': cookies.write( url, token, SESSION_SECONDS ) } );

}

// The SHA-256 of this browser's session token, or null without one (logins.js keeps this session
// as it signs the account's others out).
export async function sessionHash( request, url ) {

	const token = cookies.read( request, url );
	return token ? await sha256Hex( token ) : null;

}

// The cookie that signs this browser out (with its session already deleted).
export function signedOutCookie( url ) {

	return cookies.write( url, '', 0 );

}

// DELETE /api/session { key? }: signed out, here (other browsers stay signed in). `key`: the secret
// this browser was handed for the account's player (accountPlayer), which goes with the session,
// so a shared computer doesn't go on driving as them.
export async function signOut( { request, env, url } ) {

	const token = cookies.read( request, url );
	if ( token && env.DB ) {

		const body = await readJson( request, 1024 ).catch( () => null );
		const key = isObject( body ) && typeof body.key === 'string' && body.key.length <= 64 ? await sha256Hex( body.key ) : null;
		const hash = await sha256Hex( token );
		await env.DB.batch( [
			...key ? [ env.DB.prepare( 'DELETE FROM player_keys WHERE secret_hash = ?1 AND account_id = ( SELECT account_id FROM sessions WHERE token_hash = ?2 )' ).bind( key, hash ) ] : [],
			env.DB.prepare( 'DELETE FROM sessions WHERE token_hash = ?' ).bind( hash ),
		] );

	}

	return noContent( { 'Set-Cookie': cookies.write( url, '', 0 ) } );

}

// What's read of an account wherever it's used: its id, its Google email and name ('' with no
// Google account linked), whether Google is linked, and its username (null without one).
const ACCOUNT = `SELECT accounts.id, accounts.email, accounts.name, accounts.google_sub NOT LIKE 'none:%' AS google, logins.username, accounts.contact_email,
	accounts.guest FROM accounts LEFT JOIN logins ON logins.account_id = accounts.id`;

// The signed-in account ({ id, email, name, google, username, guest }), or null: none without a
// session cookie or a database. (Without Google's sign-in set up a username's can still have made
// one.) A guest account (POST /api/guest) is no one signed in, so it's null too, unless `guests`:
// for what only a pass is asked of (/api/me, a visit, the weather), never for changing an account.
export async function currentAccount( { request, env, url, now }, { guests = false } = {} ) {

	if ( ! env.DB ) return null;
	const token = cookies.read( request, url );
	if ( ! token ) return null;
	return await env.DB.prepare( `${ ACCOUNT } JOIN sessions ON sessions.account_id = accounts.id
		WHERE sessions.token_hash = ? AND sessions.expires_at > ? ${ guests ? '' : 'AND accounts.guest = 0' }` ).bind( await sha256Hex( token ), now ).first();

}

// POST /api/guest: a guest account for this browser, to buy the pass with signed out (its id the
// checkout's client_reference_id, so the pass is on this browser as soon as it's paid), with a
// session cookie; answers /api/me's body (signedIn false, guest true). A browser with an account
// (a guest one or not) is answered with it, and nothing's made. Only while buying is set up; a
// visitor's GUESTS_DAILY are counted (429). Guest accounts nothing was bought with are deleted
// after GUEST_DAYS, here.
export async function guestCheckout( context ) {

	const { request, env, limits, now } = context;
	if ( ! env.DB || ! purchaseFor( env, null ).enabled ) throw new HttpError( 503, 'Buying isn\'t set up' );
	const holder = await currentAccount( context, { guests: true } );
	if ( holder ) return json( await meFor( env, holder, now ) );
	await takeTurn( limits, request, 'guest', now, GUESTS_DAILY, 48 );
	const db = database( env );
	const [ , made ] = await db.batch( [
		db.prepare( `DELETE FROM accounts WHERE guest = 1 AND created_at < ? AND NOT EXISTS ( SELECT 1 FROM purchases WHERE account_id = accounts.id )
			AND NOT EXISTS ( SELECT 1 FROM subscriptions WHERE account_id = accounts.id )` ).bind( now - GUEST_DAYS * 24 * 60 * 60 * 1000 ),
		db.prepare( 'INSERT INTO accounts ( google_sub, email, name, created_at, last_login_at, guest ) VALUES ( ?, \'\', \'\', ?, ?, 1 ) RETURNING id' )
			.bind( `none:guest:${ randomToken( 16 ) }`, now, now ),
	] );
	return signedIn( context, made.results[ 0 ].id );

}

// The account `id` as currentAccount reads it.
export async function accountById( db, id ) {

	return await db.prepare( `${ ACCOUNT } WHERE accounts.id = ?` ).bind( id ).first();

}

// GET /api/me: { signedIn, name?, email?, google?, username?, supporter, subscribed?, dayPassUntil?,
// purchase: { enabled, link?, price?, day?: { link, price }, manage?, clientReferenceId? } }.
// dayPassUntil: all the pass this account has is a day pass, ending then (ms). contactEmail: the
// email the account gave for its receipts (logins.js's setContactEmail; never checked, so only ever
// put on the checkout, never used to say whose a purchase is), or ''. subscribed: the pass is a running
// subscription's (manage: Stripe's portal, to cancel it or change the card). google: whether a Google account is linked (name and email
// are its, '' without one); username: the account's own username, or null (it's shown to its owner
// only, never on the boards).
//
// A guest account (POST /api/guest) is signed out: { signedIn: false, guest: true, supporter,
// subscribed?, dayPassUntil?, purchase } with its own clientReferenceId, so what's bought in this
// browser is its until someone signs in here.
export async function getMe( context ) {

	return json( await meFor( context.env, await currentAccount( context, { guests: true } ), context.now ) );

}

export async function meFor( env, account, now = Date.now() ) {

	if ( ! account ) return { signedIn: false, supporter: false, purchase: purchaseFor( env, null ) };
	const pass = await supporterPass( env, account, now );
	if ( account.guest ) {

		return {
			signedIn: false, guest: true, supporter: pass.supporter, ...( pass.subscribed ? { subscribed: true } : {} ),
			...( pass.dayPassUntil ? { dayPassUntil: pass.dayPassUntil } : {} ), purchase: purchaseFor( env, account ),
		};

	}

	return {
		signedIn: true, name: account.name, email: account.email, google: !! account.google, username: account.username ?? null, contactEmail: account.contact_email ?? '',
		supporter: pass.supporter, ...( pass.subscribed ? { subscribed: true } : {} ), ...( pass.dayPassUntil ? { dayPassUntil: pass.dayPassUntil } : {} ),
		purchase: purchaseFor( env, account ),
		// The owner's accounts (ADMIN_EMAILS) have everything the pass has, the pass's worlds among it.
		...( isAdmin( env, account ) ? { owner: true } : {} ),
	};

}

// POST /api/player/link { id, secret }, signed in: this browser's leaderboard player becomes the
// account's, so a supporter's ⭐ goes by its name on the boards (and follows the account: it's
// looked up as the boards are, never copied). It takes the player's secret, as renaming does, so
// only the browser that has the player can link it; linked again, it's the last account's.
export async function linkPlayer( context ) {

	const { request, env, url, limits, now } = context;
	const account = await currentAccount( context );
	if ( ! account ) throw new HttpError( 401, 'Sign in first' );
	const db = database( env );
	const body = await readJson( request, 1024 );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );
	const { id, secret } = credentials( body );
	const player = await authenticate( db, id, secret );
	// A key handed to a browser as its account signed in there is for driving as that account's
	// player, never for giving it to another account.
	if ( player.by_key && player.account_id !== account.id ) throw new HttpError( 403, 'Forbidden', { reason: 'player' } );
	await takeTurn( limits, request, 'link', now, LINKS_DAILY, 48 );
	await db.prepare( 'UPDATE players SET account_id = ? WHERE id = ?' ).bind( account.id, id ).run();
	// The ⭐ on today's, this week's and the all-time boards straight away (the boards of one place
	// catch up within half a minute).
	await forgetBoards( url, Object.values( PERIODS ).map( period => [ period( now ), '' ] ), id );
	return json( { id, name: player.name } );

}

// POST /api/player/mine { id?, secret? }, signed in: the account's player for this browser, so it's
// the same player (nickname, level, achievements, scores) on every device the account signs in on.
// { player: { id, name, secret? } | null, merged? }.
//
// The account's player is its oldest (the first nickname picked). A browser that has it already is
// answered with it; one that doesn't is handed it with a secret of its own (player_keys: the
// player's own secret stays the browser's that made it, so that one carries on as it was). A player
// this browser has that isn't the account's (made here before signing in: a second nickname, "Tom
// 2") is folded into the account's and deleted (`merged`, see mergePlayers), unless it's another
// account's. With no player yet, the account takes this browser's (as /api/player/link does); with
// neither, null, and the page asks for a nickname as before, then calls here again.
export async function accountPlayer( context ) {

	const { request, env, url, limits, now } = context;
	const account = await currentAccount( context );
	if ( ! account ) throw new HttpError( 401, 'Sign in first' );
	const db = database( env );
	const body = await readJson( request, 1024 );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );
	// This browser's player: none sent, or one the Worker no longer has (deleted, or the wrong
	// secret), is none.
	let here = null;
	if ( body.id !== undefined || body.secret !== undefined ) {

		const { id, secret } = credentials( body );
		here = await authenticate( db, id, secret ).catch( err => {

			if ( err instanceof HttpError && err.status === 403 ) return null;
			throw err;

		} );

	}

	await takeTurn( limits, request, 'link', now, LINKS_DAILY, 48 );
	const main = await db.prepare( 'SELECT id, name FROM players WHERE account_id = ? ORDER BY created_at, id LIMIT 1' ).bind( account.id ).first();
	const boards = Object.values( PERIODS ).map( period => [ period( now ), '' ] );
	// Another account's player stays theirs (`foreign`): this browser drives as this account's, or
	// with none, picks a nickname. (A key left in a browser, signed in there before by someone who
	// didn't sign out, never moves their player to whoever signs in next.)
	const foreign = !! here && here.account_id !== null && here.account_id !== account.id;
	if ( ! main && foreign ) return json( { player: null, foreign: true } );
	if ( ! main || main.id === here?.id ) {

		// The account's first player, or its own: linked (the ⭐ by its name straight away).
		if ( ! here ) return json( { player: null } );
		if ( here.account_id !== account.id ) {

			await db.prepare( 'UPDATE players SET account_id = ? WHERE id = ?' ).bind( account.id, here.id ).run();
			await forgetBoards( url, boards, here.id );

		}

		return json( { player: { id: here.id, name: here.name } } );

	}

	// Another account's player stays theirs: this browser only moves on to this account's.
	const merged = !! here && ! foreign;
	if ( merged ) await mergePlayers( db, here.id, main.id );
	const secret = randomToken( 24 );
	await db.prepare( 'INSERT INTO player_keys ( secret_hash, player_id, account_id, created_at ) VALUES ( ?, ?, ?, ? )' ).bind( await sha256Hex( secret ), main.id, account.id, now ).run();
	await forgetBoards( url, boards, main.id );
	if ( merged ) await forgetBoards( url, boards, here.id );
	return json( { player: { id: main.id, name: main.name, secret }, merged, ...foreign ? { foreign: true } : {} } );

}

// Player `from` folded into player `to` (the account's), then deleted, its nickname free again.
// `to` keeps its name, title, Garage and anything both have one of (an achievement keeps the
// earlier day it was earned; a best score on a board, the higher), and takes the rest of `from`'s:
// discoveries, achievements, best scores (the loading games' too), City Drive's tasks, landmarks and streets driven (the landmarks and streets, all of both), friends, scores, challenge times and their ghosts, and visits. Its
// XP is the higher of the two, never the sum (each player's caps are its own: added up, players
// made to be merged would pass them, as an account's players never add up, progress.js's xpOf);
// the same for the achievements' counts (the rides tried: all of both), and its streak whichever's
// day is later. All in one batch, so it's all or nothing.
export async function mergePlayers( db, from, to ) {

	const rows = await db.prepare( 'SELECT * FROM players WHERE id IN ( ?1, ?2 )' ).bind( from, to ).all();
	const a = rows.results.find( row => row.id === to );
	const b = rows.results.find( row => row.id === from );
	if ( ! a || ! b ) return;
	const later = ( b.streak_day ?? '' ) > ( a.streak_day ?? '' ) || ( b.streak_day === a.streak_day && b.streak > a.streak );
	const [ streakDay, streak ] = later ? [ b.streak_day, b.streak ] : [ a.streak_day, a.streak ];
	const tallies = mergeTallies( readTallies( a.tallies ), readTallies( b.tallies ) );
	// A challenge both have a time on keeps `to`'s; it has one driver fewer (if `from`'s counted:
	// the owner's don't), and its ghosts' bytes lose `from`'s ghost there.
	const both = 'SELECT t.challenge_id FROM challenge_times t WHERE t.player_id = ?1 AND EXISTS ( SELECT 1 FROM challenge_times u WHERE u.challenge_id = t.challenge_id AND u.player_id = ?2 )';
	const streets = await mergeStreets( db, from, to );
	await db.batch( [
		// A challenge time and its ghost are keyed together (challenge_ghosts' foreign key): both
		// change hands in this batch, checked as it ends.
		db.prepare( 'PRAGMA defer_foreign_keys = ON' ),
		db.prepare( `UPDATE players SET xp = MAX( xp, ?3 ), streak_day = ?4, streak = ?5, tallies = ?6, parties = MAX( parties, ?7 ),
			progress_at = MAX( progress_at, ?8 ), last_score_at = MAX( last_score_at, ?9 ), last_time_at = MAX( last_time_at, ?10 ), deeds_at = MAX( deeds_at, ?11 ), streets_at = MAX( streets_at, ?12 ) WHERE id = ?2` )
			.bind( from, to, b.xp, streakDay, streak, JSON.stringify( tallies ), b.parties, b.progress_at, b.last_score_at, b.last_time_at, b.deeds_at, b.streets_at ),
		// (A record keeps its legacy mark, migration 0026's, whichever player it came from.)
		db.prepare( `INSERT INTO best_scores ( player_id, period, place_key, score, tricks, place, vehicle, air_time, created_at, legacy )
			SELECT ?2, period, place_key, score, tricks, place, vehicle, air_time, created_at, legacy FROM best_scores WHERE player_id = ?1 AND true
			ON CONFLICT ( player_id, period, place_key ) DO UPDATE SET score = excluded.score, tricks = excluded.tricks, place = excluded.place,
				vehicle = excluded.vehicle, air_time = excluded.air_time, created_at = excluded.created_at, legacy = excluded.legacy WHERE excluded.score > best_scores.score` ).bind( from, to ),
		db.prepare( 'UPDATE scores SET player_id = ?2 WHERE player_id = ?1' ).bind( from, to ),
		// (The loading games' bests, the same way: loading-bests.js.)
		db.prepare( `INSERT INTO loading_bests ( game, player_id, score, seconds, created_at, posted_at )
			SELECT game, ?2, score, seconds, created_at, posted_at FROM loading_bests WHERE player_id = ?1 AND true
			ON CONFLICT ( game, player_id ) DO UPDATE SET score = excluded.score, seconds = excluded.seconds, created_at = excluded.created_at WHERE excluded.score > loading_bests.score` ).bind( from, to ),
		db.prepare( 'UPDATE loading_runs SET player_id = ?2 WHERE player_id = ?1' ).bind( from, to ),
		// (City Drive's boards, deeds.js: the more of each, and all time's landmarks counted again; of the
		// streets driven, the ones `to` hadn't are added: streets.js.)
		db.prepare( `INSERT INTO city_deeds ( kind, period, place_key, player_id, n, place, latest, updated_at )
			SELECT kind, period, place_key, ?2, n, place, latest, updated_at FROM city_deeds WHERE player_id = ?1 AND kind <> 'streets'
			ON CONFLICT ( kind, period, place_key, player_id ) DO UPDATE SET n = excluded.n, place = excluded.place, latest = excluded.latest, updated_at = excluded.updated_at WHERE excluded.n > city_deeds.n` ).bind( from, to ),
		db.prepare( `INSERT INTO city_deeds ( kind, period, place_key, player_id, n, place, latest, updated_at )
			SELECT kind, period, place_key, ?2, n, place, latest, updated_at FROM city_deeds WHERE player_id = ?1 AND kind = 'streets'
			ON CONFLICT ( kind, period, place_key, player_id ) DO UPDATE SET n = city_deeds.n + CAST( ROUND( excluded.n * ?3 ) AS INTEGER ), updated_at = MAX( city_deeds.updated_at, excluded.updated_at )` ).bind( from, to, streets.share ),
		...streets.statements,
		db.prepare( `INSERT INTO city_landmarks ( player_id, landmark, name, place, created_at ) SELECT ?2, landmark, name, place, created_at FROM city_landmarks WHERE player_id = ?1 AND true
			ON CONFLICT DO NOTHING` ).bind( from, to ),
		db.prepare( `UPDATE city_deeds SET n = ( SELECT COUNT(*) FROM city_landmarks WHERE player_id = ?1 ) WHERE player_id = ?1 AND kind = 'landmarks' AND period = 'all' AND place_key = ''` ).bind( to ),
		db.prepare( 'INSERT INTO discoveries ( player_id, place, created_at ) SELECT ?2, place, created_at FROM discoveries WHERE player_id = ?1 AND true ON CONFLICT DO NOTHING' ).bind( from, to ),
		db.prepare( `INSERT INTO achievements ( player_id, achievement, earned_at ) SELECT ?2, achievement, earned_at FROM achievements WHERE player_id = ?1 AND true
			ON CONFLICT ( player_id, achievement ) DO UPDATE SET earned_at = MIN( achievements.earned_at, excluded.earned_at )` ).bind( from, to ),
		db.prepare( `UPDATE challenges SET drivers = MAX( 0, drivers - ( SELECT 1 - t.owner FROM challenge_times t WHERE t.challenge_id = challenges.id AND t.player_id = ?1 ) ),
			ghost_bytes = MAX( 0, ghost_bytes - COALESCE( ( SELECT g.bytes FROM challenge_ghosts g WHERE g.challenge_id = challenges.id AND g.player_id = ?1 ), 0 ) )
			WHERE id IN ( ${ both } )` ).bind( from, to ),
		db.prepare( `DELETE FROM challenge_ghosts WHERE player_id = ?1 AND challenge_id IN ( ${ both } )` ).bind( from, to ),
		db.prepare( `DELETE FROM challenge_times WHERE player_id = ?1 AND challenge_id IN ( ${ both } )` ).bind( from, to ),
		db.prepare( 'UPDATE challenge_times SET player_id = ?2 WHERE player_id = ?1' ).bind( from, to ),
		db.prepare( 'UPDATE challenge_ghosts SET player_id = ?2 WHERE player_id = ?1' ).bind( from, to ),
		db.prepare( 'UPDATE visits SET player_id = ?2 WHERE player_id = ?1' ).bind( from, to ),
		...mergeFriends( db, from, to ),
		db.prepare( 'UPDATE players SET discoveries = ( SELECT COUNT( * ) FROM discoveries WHERE player_id = ?1 ) WHERE id = ?1' ).bind( to ),
		db.prepare( 'DELETE FROM players WHERE id = ?' ).bind( from ),
	] );

}

// Two players' achievement counts (readTallies') as one: the more of each (km and every count
// achievement-rules.js's NUMBERS has, every world's drives among them; the rides and the Discoveries,
// all of both), the longer streak, and the later run of days; today's counts are `a`'s (the player
// that stays).
export function mergeTallies( a, b ) {

	const run = b.runDay > a.runDay || ( b.runDay === a.runDay && b.run > a.run ) ? { run: b.run, runDay: b.runDay } : { run: a.run, runDay: a.runDay };
	const most = Object.fromEntries( [ 'km', ...NUMBERS ].map( field => [ field, Math.max( a[ field ], b[ field ] ) ] ) );
	return {
		...a, ...run, ...most,
		streak: Math.max( a.streak, b.streak ),
		rides: [ ...new Set( [ ...a.rides, ...b.rides ] ) ],
		finds: [ ...new Set( [ ...a.finds ?? [], ...b.finds ?? [] ] ) ],
	};

}
