import { HttpError, isObject, json, readJson } from '../http.js';
import { checkCounts } from '../../src/drive-app/stats-protocol.js';
import { checkPlaces } from '../../src/drive-app/dropin-cells.js';
import { dayOf } from '../../src/drive-app/levels.js';
import { KEEP_DAYS, adminAccount, askedDays } from './admin.js';
import { recordPlaces } from './dropins.js';
import { database } from './players.js';
import { KEEP as KEEP_SCORES } from './scores.js';
import { DAY_PASS_MS, hasPass, supporterEmails } from './supporter.js';
import { readVisit } from './visits.js';
import { OFF_EARTH } from '../../src/drive-app/worlds.js';
import { EARTH_DRIVE, itemOf } from '../../src/drive-app/coins-rules.js';

// Play stats (docs/world-drive.md, "Play stats"): counts a day in D1's stats_daily, for the owner's
// admin page (drive/public/admin.html). The page counts what's played (src/drive-app/stats.js) and
// posts it every few minutes and as it goes out of sight; visits are counted here as /api/visit
// hands them out. Only counts: nothing of who (src/drive-app/stats-protocol.js), so no cookie and
// no consent banner. The admin page is also told what the leaderboard's and the Supporter Pass's own
// tables say of each day (FACTS) and how many there are now (TOTALS), counted as it asks, and the
// period's last few sales one by one (SALES: what was bought, when, and by which account, so a sale
// the owner sees come in can be told apart from the counts; never an email or a Stripe id).
//
// A post carries the places of the drop-ins it counts too (dropins.js): where people drop in, to
// about a kilometre, for the admin page's heat map, at no request of its own.
//
// Settings: ADMIN_EMAILS (a secret or var, comma-separated): the Google accounts that may see the
// stats, signed in on worlddrive.app (admin.js). STATS_POSTS: the rate limiter binding for each
// visit's posts; ADMIN_LOOKS the admin page's asks' (admin.js).

const DAY = 24 * 60 * 60 * 1000;

// SQL: what the purchase `u` was, as the admin page tells sales apart (a 99-cent day pass and a
// lifetime pass are not the same sale, and counted together they made the page's "passes paid" read
// as if someone had bought the pass for good): 'granted' (given by hand, whatever it gives), 'day'
// (the 24-hour pass), 'build' (Build Pro, a month's or for good), 'monthly' (the Supporter Pass as a
// subscription: no kind, a subscription), 'lifetime' (the pass for good, or a legacy one-time pass:
// no kind, no subscription, bought through Stripe, taken back since or not, so Recent sales says a
// refunded one was a lifetime pass), and 'other' for anything else (a kind a later version adds, or
// a status written by hand), so a new kind shows up as one rather than being counted as another.
const KIND = u => `CASE WHEN ${ u }.status = 'granted' THEN 'granted' WHEN ${ u }.pass = 'day' THEN 'day' WHEN ${ u }.pass = 'build' THEN 'build'
	WHEN ${ u }.pass IS NULL AND ${ u }.subscription IS NOT NULL THEN 'monthly'
	WHEN ${ u }.pass IS NULL AND ${ u }.status IN ( 'paid', 'refunded', 'disputed' ) THEN 'lifetime' ELSE 'other' END`;

// SQL: a purchase that's the Supporter Pass's (pass NULL, for good, or 'day'), not World Drive
// Build Pro's ('build') or a kind a later version adds.
const SUPPORTER_KINDS = '( pass IS NULL OR pass = \'day\' )';

// SQL: a stats_daily row that's the game's, not World Drive Build's (metrics named build_..., which
// the Build tab asks for itself: build-stats.js).
const GAME_METRICS = 'substr( metric, 1, 6 ) <> \'build_\'';

// What the admin page is told of each day from the leaderboard's and the Supporter Pass's own tables,
// counted as it asks (nothing more is kept for it): [ metric, SQL giving day, key, n for the times
// from ?1 to before ?2 (ms) ], each grouped by the UTC day of created_at. Only counts: nobody's name,
// email or id leaves these (the sales one by one are SALES', which says what of them leaves).
const FACTS = [
	// New nicknames: the players made (and not since removed by the owner).
	[ 'players', `SELECT date( created_at / 1000, 'unixepoch' ) AS day, 'new' AS key, COUNT(*) AS n FROM players
		WHERE created_at >= ?1 AND created_at < ?2 GROUP BY day` ],
	// Scores that made a new best on a board: the scores log has only those, and only for KEEP_SCORES.
	[ 'scores', `SELECT date( created_at / 1000, 'unixepoch' ) AS day, 'new_best' AS key, COUNT(*) AS n FROM scores
		WHERE created_at >= ?1 AND created_at < ?2 GROUP BY day` ],
	// Accounts made: Google accounts signed in for the first time, and accounts made with a username
	// (not the guest accounts made to buy the pass signed out, accounts.js's guestCheckout).
	[ 'accounts', `SELECT date( created_at / 1000, 'unixepoch' ) AS day, 'new' AS key, COUNT(*) AS n FROM accounts
		WHERE created_at >= ?1 AND created_at < ?2 AND guest = 0 GROUP BY day` ],
	// Purchases recorded and not taken back, by what they were (KIND: 'day', 'monthly', 'lifetime',
	// 'build', 'granted' or 'other'), and their money by currency, in its smallest unit (cents): a
	// refund or a chargeback takes a purchase out of all of them. revenue is what the buyer paid, tax
	// included (Stripe collects the tax as the merchant of record, so it was never World Drive's);
	// tax is the tax in it, by currency, from the purchases Stripe said it of (recorded from
	// 0023_purchase_tax.sql on, so older ones have none): the page takes it off for the money
	// before tax. The Supporter Pass's only (SUPPORTER_KINDS): World Drive Build Pro's are in
	// purchases too, and have the admin page's Build tab of their own (build-stats.js).
	[ 'purchases', `SELECT date( created_at / 1000, 'unixepoch' ) AS day, ${ KIND( 'purchases' ) } AS key, COUNT(*) AS n FROM purchases
		WHERE refunded_at IS NULL AND ${ SUPPORTER_KINDS } AND created_at >= ?1 AND created_at < ?2 GROUP BY day, key` ],
	[ 'revenue', `SELECT date( created_at / 1000, 'unixepoch' ) AS day, currency AS key, SUM( amount ) AS n FROM purchases
		WHERE refunded_at IS NULL AND ${ SUPPORTER_KINDS } AND amount IS NOT NULL AND currency IS NOT NULL AND created_at >= ?1 AND created_at < ?2 GROUP BY day, currency` ],
	[ 'tax', `SELECT date( created_at / 1000, 'unixepoch' ) AS day, currency AS key, SUM( tax ) AS n FROM purchases
		WHERE refunded_at IS NULL AND ${ SUPPORTER_KINDS } AND amount IS NOT NULL AND tax IS NOT NULL AND currency IS NOT NULL AND created_at >= ?1 AND created_at < ?2 GROUP BY day, currency` ],
	// From the challenges' boards (challenge_times: each player's best on each board, kept since the
	// challenges began), for the admin page's "Leaderboard finishes" on the days before the Worker
	// counted each run (stats_daily's board_run and board_player, challenges.js's postTime): a
	// player's first finish on a board, by the board's kind (challenges.js's boardKind: a course's
	// key, else its world), and the players who finished something that day as far as the boards
	// show (a first finish or a new best: a run slower than their best leaves no mark). The owner's
	// runs are left out. Read through (no index on first_at), a few hundred rows.
	[ 'board_first', `SELECT date( t.first_at / 1000, 'unixepoch' ) AS day,
		CASE WHEN substr( c.period, 1, 7 ) = 'course:' THEN c.period ELSE c.world END AS key, COUNT(*) AS n
		FROM challenge_times t JOIN challenges c ON c.id = t.challenge_id WHERE t.owner = 0 AND t.first_at >= ?1 AND t.first_at < ?2 GROUP BY day, key` ],
	[ 'board_finisher', `SELECT day, 'all' AS key, COUNT( DISTINCT player_id ) AS n FROM (
		SELECT date( first_at / 1000, 'unixepoch' ) AS day, player_id FROM challenge_times WHERE owner = 0 AND first_at >= ?1 AND first_at < ?2
		UNION SELECT date( created_at / 1000, 'unixepoch' ) AS day, player_id FROM challenge_times WHERE owner = 0 AND created_at >= ?1 AND created_at < ?2
	) GROUP BY day` ],
];

// How many sales the admin page is shown one by one: the period's newest.
const SALES_SHOWN = 25;

// The period's last SALES_SHOWN Supporter Pass purchases (from ?1 to before ?2, ms; Build Pro's are
// the Build tab's), the newest first (the last
// recorded first of two at the same moment), taken back
// or not, for the admin page's Recent sales: when, what (KIND), what was paid and the tax in it,
// its status ('paid', 'refunded', 'disputed', 'granted'), its subscription's status as Stripe last
// told us (NULL with none), and whose: the account it's recorded to, or the one with the email it
// was paid with (as the pass finds its owner: supporter.js's ownPurchase), with that account's
// leaderboard nickname (its player last seen, if it has linked one). What leaves this for the page
// is that and no more (adminStats' sale): the account's id and public nickname, never the email
// paid with or the account's, and of the Stripe ids only the checkout's last few characters, enough
// to find the sale in Stripe's dashboard by.
const SALES = `SELECT x.*, ( SELECT name FROM players WHERE account_id = x.owner ORDER BY last_seen_at DESC LIMIT 1 ) AS nickname FROM (
	SELECT p.rowid AS seq, p.checkout_session, p.created_at, ${ KIND( 'p' ) } AS kind, p.amount, p.currency, p.tax, p.status, p.refunded_at,
		p.subscription IS NOT NULL AS subscribed, s.status AS subscription_status,
		COALESCE( p.account_id, ( SELECT MIN( a.id ) FROM accounts a WHERE a.email = p.email AND p.email <> '' ) ) AS owner
	FROM purchases p LEFT JOIN subscriptions s ON s.id = p.subscription
	WHERE p.created_at >= ?1 AND p.created_at < ?2 AND ( p.pass IS NULL OR p.pass = 'day' ) ORDER BY p.created_at DESC, p.rowid DESC LIMIT ${ SALES_SHOWN } ) x
	ORDER BY x.created_at DESC, x.seq DESC`;

// How many there are now: players, accounts (all of them, and by how they sign in: with Google only,
// with a username and password only, or both: logins.js), the accounts with the pass (hasPass:
// bought and not refunded, or in SUPPORTER_EMAILS), and Supporter Passes not taken back that nobody
// has signed in for yet (bought before signing in, or given by hand, to an email no account has; an
// account with no Google account has no email, '', which claims nothing). Counts only.
const TOTALS = `SELECT ( SELECT COUNT(*) FROM players ) AS players, ( SELECT COUNT(*) FROM accounts WHERE guest = 0 ) AS accounts,
	( SELECT COUNT(*) FROM accounts a WHERE a.google_sub NOT LIKE 'none:%' AND NOT EXISTS ( SELECT 1 FROM logins WHERE account_id = a.id ) ) AS google_only,
	( SELECT COUNT(*) FROM accounts a JOIN logins l ON l.account_id = a.id WHERE a.google_sub LIKE 'none:%' ) AS password_only,
	( SELECT COUNT(*) FROM accounts a JOIN logins l ON l.account_id = a.id WHERE a.google_sub NOT LIKE 'none:%' ) AS both_ways,
	( SELECT COUNT(*) FROM accounts x WHERE ${ hasPass( 'x.id', '?1' ) } ) AS supporters,
	( SELECT COUNT(*) FROM purchases p WHERE p.refunded_at IS NULL AND p.account_id IS NULL AND ( p.pass IS NULL OR p.pass = 'day' )
		AND NOT EXISTS ( SELECT 1 FROM accounts WHERE email = p.email AND email <> '' ) ) AS unclaimed`;

// What players have bought with coins (coins.js's coin_buys, migration 0029: a row a buy, kept
// since coins came on 2026-12-10), for the admin page's "What coins buy". A buyer is an account (its
// players' buys together, as coins.js spends them), or a player with no account. From ?1 to before
// ?2 (ms), by item: buys, buyers, coins spent, and of the bonus Earth drives bought, how many a
// visit has taken since. Counts only: nobody's id or name leaves these.
const BUYER = 'COALESCE( \'a\' || p.account_id, \'p\' || p.id )';
const COIN_ITEMS = `SELECT b.item, COUNT(*) AS buys, COUNT( DISTINCT ${ BUYER } ) AS buyers, SUM( b.coins ) AS coins, SUM( b.used_at IS NOT NULL ) AS used
	FROM coin_buys b JOIN players p ON p.id = b.player_id WHERE b.at >= ?1 AND b.at < ?2 GROUP BY b.item`;
// Who bought which item in the period (?1 to before ?2), so the Worker can count each kind's buyers
// (a kind is coins-rules.js's, not the table's): read here and counted, never sent.
const COIN_PAIRS = `SELECT DISTINCT ${ BUYER } AS who, b.item FROM coin_buys b JOIN players p ON p.id = b.player_id WHERE b.at >= ?1 AND b.at < ?2`;
// The period's (?1 to before ?2) and the period before's (?3 to before ?1) buyers, buys and coins
// (a buyer of two items is one buyer), the bonus Earth drives a visit took in the period (used_at,
// bought when they were), and since coins came: buyers, coins, and the Earth drives and their buyers.
const COIN_SUMS = `SELECT
	( SELECT COUNT( DISTINCT ${ BUYER } ) FROM coin_buys b JOIN players p ON p.id = b.player_id WHERE b.at >= ?1 AND b.at < ?2 ) AS buyers,
	( SELECT COUNT( DISTINCT ${ BUYER } ) FROM coin_buys b JOIN players p ON p.id = b.player_id WHERE b.at >= ?3 AND b.at < ?1 ) AS buyers_before,
	( SELECT COUNT(*) FROM coin_buys WHERE at >= ?3 AND at < ?1 ) AS buys_before,
	( SELECT COALESCE( SUM( coins ), 0 ) FROM coin_buys WHERE at >= ?3 AND at < ?1 ) AS coins_before,
	( SELECT COUNT(*) FROM coin_buys WHERE item = '${ EARTH_DRIVE }' AND used_at >= ?1 AND used_at < ?2 ) AS taken,
	( SELECT COUNT( DISTINCT ${ BUYER } ) FROM coin_buys b JOIN players p ON p.id = b.player_id ) AS ever_buyers,
	( SELECT COALESCE( SUM( coins ), 0 ) FROM coin_buys ) AS ever_coins,
	( SELECT COUNT(*) FROM coin_buys WHERE item = '${ EARTH_DRIVE }' ) AS ever_drives,
	( SELECT COUNT( DISTINCT ${ BUYER } ) FROM coin_buys b JOIN players p ON p.id = b.player_id WHERE b.item = '${ EARTH_DRIVE }' ) AS ever_drive_buyers`;

// The different players (the owner's runs left out) who finished a run on a challenge's board from
// ?1 to before ?2 (ms), and from ?3 to before ?1 (the period before), as far as the boards show (a
// first finish or a new best: challenge_times keeps each player's best and their first finish), and
// ever: for the admin page's "Leaderboard finishes" (a day's unique players don't add up over days).
// With the planet courses' runs too (arena_runs, every run taken) where that table is (arenas: the
// migration that makes it applied), each player once however many boards.
const BOARD_SEEN = ( s, arenas ) => `SELECT player_id FROM challenge_times WHERE owner = 0 AND ( ( first_at >= ${ s[ 0 ] } AND first_at < ${ s[ 1 ] } ) OR ( created_at >= ${ s[ 0 ] } AND created_at < ${ s[ 1 ] } ) )${
	arenas ? ` UNION SELECT player_id FROM arena_runs WHERE owner = 0 AND created_at >= ${ s[ 0 ] } AND created_at < ${ s[ 1 ] }` : '' }`;
const BOARD_PLAYERS = arenas => `SELECT ( SELECT COUNT( DISTINCT player_id ) FROM ( ${ BOARD_SEEN( [ '?1', '?2' ], arenas ) } ) ) AS players,
	( SELECT COUNT( DISTINCT player_id ) FROM ( ${ BOARD_SEEN( [ '?3', '?1' ], arenas ) } ) ) AS before,
	( SELECT COUNT( DISTINCT player_id ) FROM ( SELECT player_id FROM challenge_times WHERE owner = 0${ arenas ? ' UNION SELECT player_id FROM arena_runs WHERE owner = 0' : '' } ) ) AS ever`;

// The planet courses' runs a day (arena_runs logs every run taken: worker/drive/arenas.js), counted as
// FACTS are, only where that table is: each course's runs (key 'arena:<course>') and the players who
// ran one that day, for the admin page's "Leaderboard finishes".
const ARENA_FACTS = [
	[ 'arena_run', `SELECT date( created_at / 1000, 'unixepoch' ) AS day, 'arena:' || course AS key, COUNT(*) AS n FROM arena_runs
		WHERE owner = 0 AND created_at >= ?1 AND created_at < ?2 GROUP BY day, key` ],
	[ 'arena_player', `SELECT date( created_at / 1000, 'unixepoch' ) AS day, 'all' AS key, COUNT( DISTINCT player_id ) AS n FROM arena_runs
		WHERE owner = 0 AND created_at >= ?1 AND created_at < ?2 GROUP BY day` ],
];

// Adds [ [ metric, key, n ] ] to `day`'s counts: one upsert a row, in one go.
async function add( db, day, counts ) {

	if ( ! counts.length ) return;
	const upsert = db.prepare( 'INSERT INTO stats_daily ( day, metric, key, n ) VALUES ( ?, ?, ?, ? ) ON CONFLICT ( day, metric, key ) DO UPDATE SET n = n + excluded.n' );
	await db.batch( counts.map( ( [ metric, key, n ] ) => upsert.bind( day, metric, key, n ) ) );

}

// POST /api/stats { visit, counts: { 'metric:key': n }, places: [ cell ] }: what this visit played
// since its last post, and where its drop-ins in it were (dropin-cells.js's cells, each with its
// drop-in in counts; dropins.js). 204, whatever it counted: a page doesn't need to know. Only with
// the visit's token (so only from visits that passed the robot check), held to STATS_POSTS a minute
// for each visit.
export async function postStats( context ) {

	const { request, env, now } = context;
	const body = await readJson( request, 8192 );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );
	const counts = checkCounts( body.counts );
	if ( ! counts ) throw new HttpError( 400, 'Bad request' );
	const places = checkPlaces( body.places, counts );
	if ( ! places ) throw new HttpError( 400, 'Bad request' );
	const visit = await readVisit( env, body.visit, now );
	if ( ! visit ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	if ( env.STATS_POSTS && ! ( await env.STATS_POSTS.limit( { key: visit.id } ) ).success ) {

		throw new HttpError( 429, 'Too many. Try again in a minute', { retryAfter: 60 }, { 'Retry-After': '60' } );

	}

	await add( database( env ), dayOf( now ), counts );
	// (City Drive is the free Earth: its start of driving, counted in this post, carries its place.)
	const city = counts.reduce( ( sum, [ metric, key, n ] ) => metric === 'city' && ( key === 'driving' || key === 'again' ) ? sum + n : sum, 0 );
	await recordPlaces( context, visit, places, city );
	return new Response( null, { status: 204 } );

}

// The kinds of visit countVisit counts (metric 'visit_kind'): on the Earth ('earth', a supporter's
// 'earth_supporter'), the owner's, on a free world opened on a link to it ('moon_link',
// 'mars_link', 'vesta_link', 'ceres_link'), a plain load's, which opens on the orrery ('orrery'), a
// page opened on its own globe of the Earth (a link to an Earth place, challenge or party: 'globe'), City
// Drive opened straight ('city'), a 2D heist opened straight, once a score's to go up ('heist'),
// neither with any of the Earth's drives spent until it drives there (an 'earth' kind then, counted
// with `again`, not as another visit), and turned away by the day's cap for everyone or the
// visitor's own ('moon_daily_cap', 'moon_visitor_cap': from the globe it stays on the globe; a page
// from before, which asked as it loaded, opened on the Moon instead).
const VISIT_KINDS = new Set( [ 'earth', 'earth_supporter', 'earth_bonus', 'earth_coins', 'owner', ...OFF_EARTH.map( world => `${ world }_link` ), 'orrery', 'globe', 'city', 'heist', 'moon_daily_cap', 'moon_visitor_cap' ] );

// A visit handed out at `now`: counted for the day and its hour (UTC). again: an Earth drive asked
// for by a page that was counted as a visit already (its globe's or a link's), so only where it went
// is counted, not another visit. Never in the visit's way: a count that fails is only logged.
// country: Cloudflare's two letters for where the request came from (request.cf.country), counted
// once a visit as a tally for the day (metric 'country'): only the country, never the address or
// anything else of who, so it needs no cookie or consent either.
export async function countVisit( env, now, kind = '', { again = false, country = '' } = {} ) {

	try {

		if ( ! env.DB ) return;
		const hour = String( new Date( now ).getUTCHours() ).padStart( 2, '0' );
		const counts = again ? [] : [ [ 'visit', 'all', 1 ], [ 'visit_hour', hour, 1 ] ];
		if ( ! again ) counts.push( [ 'country', countryOf( country ), 1 ] );
		// Where the visit went (VISIT_KINDS): the Earth, or another world and why.
		if ( VISIT_KINDS.has( kind ) ) counts.push( [ 'visit_kind', kind, 1 ] );
		if ( ! counts.length ) return;
		await add( env.DB, dayOf( now ), counts );

	} catch ( err ) {

		console.error( 'Stats', err?.name, err?.message );

	}

}

// Cloudflare's country code as counted: two capital letters (or a letter and a digit, as its T1 for
// Tor), else 'XX', unknown.
export function countryOf( code ) {

	return typeof code === 'string' && /^[A-Z][A-Z0-9]$/.test( code ) ? code : 'XX';

}

// Adds [ [ metric, key, n ] ] to the UTC day of `now`'s counts (stats_daily), for counts the Worker
// makes itself (World Drive Build's: build.js). Never in the way of what it counts: a count that
// fails is only logged.
export async function countDaily( env, now, counts ) {

	try {

		if ( ! env.DB ) return;
		await add( env.DB, dayOf( now ), counts );

	} catch ( err ) {

		console.error( 'Stats', err?.name, err?.message );

	}

}

// GET /api/admin/stats?days=30, for the last `days` UTC days, today's (so far) included (30 if
// unset, at most a year: admin.js's askedDays):
//   { from, to, rows: [ [ day, metric, key, n ] ],
//     previous: { from, to, rows: [ [ metric, key, n ] ] },
//     totals: { players, accounts, kinds: { google, password, both }, supporters, unclaimed },
//     sales: [ { at, kind, amount, currency, tax, status, refunded, subscription, until, running, account, nickname, ref } ],
//     coins: { items: [ { item, name, kind, buys, buyers, coins, used } ], kinds: [ { kind, buys, buyers, coins } ], buys, buyers, coins, taken,
//       before: { buys, buyers, coins }, ever: { buyers, coins, drives, driveBuyers } },
//     boards: { players, before, ever },
//     kept: { stats, scores } }
// rows: the page's and the visits' counts a day (stats_daily) and FACTS's, alike. previous: the same
// for the as many days before those, added up over them (what the page compares with: summed here,
// so a year's comparison is a few hundred rows, not tens of thousands). totals: TOTALS's, now.
// sales: SALES', the period's newest first (sale). coins: what was bought with coins (COIN_ITEMS,
// COIN_SUMS): each item with its name and kind (coins-rules.js's itemOf: 'drive', 'decor', 'home',
// 'pet', 'wear', 'look', 'base', or 'other' for one it no longer sells), the most bought first. kept:
// how many days back the counts and the scores log go. 401 without a signed-in account, 403 for one
// not in ADMIN_EMAILS, 429 past ADMIN_LOOKS a minute (admin.js). Rows older than KEEP_DAYS go as
// it's asked. Every query is bounded by the days asked for (stats_daily by its key, the scores log
// by its index on created_at, accounts by theirs (0022_build_admin.sql); players and purchases have
// none on it, and are read through, which for the owner's occasional look is a few thousand rows),
// but TOTALS, which counts the tables whole. The rows are the game's only: World Drive Build's
// counts (build_...) are the Build tab's (build-stats.js).
export async function adminStats( context ) {

	const { env, url, now } = context;
	await adminAccount( context );
	const db = database( env );
	const days = askedDays( url );
	const to = dayOf( now );
	const from = dayOf( now - ( days - 1 ) * DAY );
	const before = { from: dayOf( now - ( 2 * days - 1 ) * DAY ), to: dayOf( now - days * DAY ) };
	// The facts from the first moment of the previous period to the end of today, in ms.
	const start = Date.parse( `${ before.from }T00:00:00Z` );
	const end = Date.parse( `${ to }T00:00:00Z` ) + DAY;
	context.ctx?.waitUntil?.( db.prepare( 'DELETE FROM stats_daily WHERE day < ?' ).bind( dayOf( now - KEEP_DAYS * DAY ) ).run().catch( () => {} ) );
	const periodStart = Date.parse( `${ from }T00:00:00Z` );
	// Whether the planet courses' run log is there yet (its migration applied): asked first, as a
	// batch that names a table that isn't there fails whole.
	const arenas = !! await db.prepare( 'SELECT 1 FROM sqlite_master WHERE type = \'table\' AND name = \'arena_runs\'' ).first();
	const factsAsked = arenas ? [ ...FACTS, ...ARENA_FACTS ] : FACTS;
	const [ counts, earlier, firsts, totals, sold, coinItems, coinPairs, coinSums, boardPlayers, ...facts ] = await db.batch( [
		db.prepare( `SELECT day, metric, key, n FROM stats_daily WHERE day >= ? AND day <= ? AND ${ GAME_METRICS } ORDER BY day` ).bind( from, to ),
		db.prepare( `SELECT metric, key, SUM( n ) AS n FROM stats_daily WHERE day >= ? AND day <= ? AND ${ GAME_METRICS } GROUP BY metric, key` ).bind( before.from, before.to ),
		db.prepare( `SELECT metric, MIN( day ) AS first FROM stats_daily WHERE day >= ? AND day <= ? AND metric IN ( 'visit', 'funnel' ) GROUP BY metric` ).bind( before.from, before.to ),
		db.prepare( TOTALS ).bind( supporterEmails( env ) ),
		db.prepare( SALES ).bind( periodStart, end ),
		db.prepare( COIN_ITEMS ).bind( periodStart, end ),
		db.prepare( COIN_PAIRS ).bind( periodStart, end ),
		db.prepare( COIN_SUMS ).bind( periodStart, end, start ),
		db.prepare( BOARD_PLAYERS( arenas ) ).bind( periodStart, end, start ),
		...factsAsked.map( ( [ , sql ] ) => db.prepare( sql ).bind( start, end ) ),
	] );
	const rows = counts.results.map( r => [ r.day, r.metric, r.key, r.n ] );
	// The previous period's facts added up by metric and key, as its counts are.
	const previous = new Map( earlier.results.map( r => [ `${ r.metric }:${ r.key }`, [ r.metric, r.key, r.n ] ] ) );
	facts.forEach( ( { results }, i ) => {

		const metric = factsAsked[ i ][ 0 ];
		for ( const { day, key, n } of results ) {

			if ( day >= from ) rows.push( [ day, metric, key, n ] );
			else {

				const name = `${ metric }:${ key }`;
				if ( previous.has( name ) ) previous.get( name )[ 2 ] += n;
				else previous.set( name, [ metric, key, n ] );

			}

		}

	} );
	rows.sort( ( a, b ) => a[ 0 ] < b[ 0 ] ? - 1 : a[ 0 ] > b[ 0 ] ? 1 : 0 );
	const { players, accounts, google_only: google, password_only: password, both_ways: both, supporters, unclaimed } = totals.results[ 0 ];
	// The first day of the period before with each kind of count: the visits (and the counts begun
	// with them) and the funnel (and the counts begun with it). A figure is only fairly compared when
	// its counts cover that period from its first day.
	const first = { visit: null, funnel: null };
	for ( const r of firsts.results ) first[ r.metric ] = r.first;
	return json( {
		from, to, rows,
		previous: { ...before, first, rows: [ ...previous.values() ] },
		totals: { players, accounts, kinds: { google, password, both }, supporters, unclaimed },
		sales: sold.results.map( row => sale( row, now ) ),
		coins: coinsOf( coinItems.results, coinPairs.results, coinSums.results[ 0 ] ),
		boards: boardPlayers.results[ 0 ] ?? { players: 0, before: 0, ever: 0 },
		kept: { stats: KEEP_DAYS, scores: KEEP_SCORES / DAY },
	} );

}

// COIN_ITEMS', COIN_PAIRS' and COIN_SUMS' rows as the admin page is told them (adminStats' coins):
// kinds, each kind's buys, buyers (someone who bought two pets one) and coins, the most coins first.
function coinsOf( rows, pairs, sums ) {

	const items = rows.map( ( { item, buys, buyers, coins, used } ) => {

		const known = itemOf( item );
		return { item, name: known?.name ?? item, kind: known?.kind ?? 'other', buys, buyers, coins: coins ?? 0, used: used ?? 0 };

	} ).sort( ( a, b ) => b.buys - a.buys || b.coins - a.coins || ( a.item < b.item ? - 1 : 1 ) );
	const kindOf = item => itemOf( item )?.kind ?? 'other';
	const kinds = new Map();
	for ( const i of items ) {

		const k = kinds.get( i.kind ) ?? { kind: i.kind, buys: 0, buyers: new Set(), coins: 0 };
		k.buys += i.buys;
		k.coins += i.coins;
		kinds.set( i.kind, k );

	}
	for ( const { who, item } of pairs ) kinds.get( kindOf( item ) )?.buyers.add( who );
	return {
		items,
		kinds: [ ...kinds.values() ].map( k => ( { ...k, buyers: k.buyers.size } ) ).sort( ( a, b ) => b.coins - a.coins || b.buys - a.buys ),
		buys: items.reduce( ( n, i ) => n + i.buys, 0 ),
		buyers: sums.buyers,
		coins: items.reduce( ( n, i ) => n + i.coins, 0 ),
		taken: sums.taken,
		before: { buys: sums.buys_before, buyers: sums.buyers_before, coins: sums.coins_before },
		ever: { buyers: sums.ever_buyers, coins: sums.ever_coins, drives: sums.ever_drives, driveBuyers: sums.ever_drive_buyers },
	};

}

// A SALES row as the admin page is told it: at (ms), kind (KIND), amount and tax in currency's
// smallest unit (null when not known), status, refunded (taken back, by a refund or a chargeback
// the bank still has), subscription (its status as Stripe last told us, '' for one not heard of
// yet, which counts as running as it does for the pass, or null for a one-time purchase); for a
// day pass, until (ms) when its 24 hours end, and running, whether they still are at `now` (and it
// isn't taken back); account (its id, or null for a purchase nobody has signed in for yet) and
// nickname (its leaderboard name, or null); ref: the Stripe checkout's last 8 characters, to find
// it in Stripe's dashboard by ('' for one added by hand, whose id is whatever the owner wrote).
function sale( row, now ) {

	const refunded = row.refunded_at !== null;
	const until = row.kind === 'day' ? row.created_at + DAY_PASS_MS : null;
	return {
		at: row.created_at, kind: row.kind, amount: row.amount, currency: row.currency, tax: row.tax, status: row.status, refunded,
		subscription: row.subscribed ? row.subscription_status ?? '' : null,
		until, running: until !== null && ! refunded && until > now,
		account: row.owner ?? null, nickname: row.nickname ?? null,
		ref: /^cs_\w{8,}$/.test( row.checkout_session ) ? row.checkout_session.slice( - 8 ) : '',
	};

}
