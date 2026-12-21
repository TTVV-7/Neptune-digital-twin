import { HttpError, base64url, isObject, json, jsonText, readJson } from '../http.js';
import { cellMiddle, cellOf, checkCell, metresOn } from '../../src/drive-app/dropin-cells.js';
import {
	GRACE, HOOP_PERIODS, HOOP_WORLDS, KINDS, periodKindsOn, KIND_NAMES, LINK_PATH, PERIODS, PERIOD_KINDS, RANK_MOST, WORLDS, bearingTo, checkPasses, destination, formatTime, kindFor, leastTime, makeRoute, nextPeriod, parsePeriod, periodIndex, periodOf,
	periodsAt, randomFrom, rankText, COURSE_PERIOD, COURSE_PRIZES, FLIGHT_COURSES, courseChallenge, courseKey, courseOf,
} from '../../src/drive-app/challenge-rules.js';
import { GHOST_TEXT, ghostFault } from '../../src/drive-app/ghost-rules.js';
import { checkLook } from '../../src/drive-app/live-protocol.js';
import { createGround } from '../../src/drive-app/body-height.js';
import { inFrame, levelFrame, levelled, pointOn } from '../../src/drive-app/level.js';
import { moonGround } from '../../src/drive-app/moon-height.js';
import { SPOTS } from '../../src/drive-app/places.js';
import { PLACES_ON } from '../../src/drive-app/world-places.js';
import { EARTH, MOON, OFF_EARTH, WORLDS as WORLD_DATA, isWorld, onWorld } from '../../src/drive-app/worlds.js';
import { PLACES } from '../../drive/site/places.js';
import { adminAccount } from './admin.js';
import { dateOf } from './boards.js';
import { VISITOR_PREFIX, nameCell, topPlaces, townsFor } from './dropins.js';
import { cleanPlace } from './names.js';
import { PLAYER_ID, authenticate, credentials, database, takeTurn } from './players.js';
import { standingOf, xpOf } from './progress.js';
import { VEHICLES } from './scores.js';
import { checkRide, finishedQuery, placingQuery } from './achievements.js';
import { addressOf, setting } from './settings.js';
import { hasPass, supporterEmails } from './supporter.js';
import { readVisit } from './visits.js';
import { countDaily } from './stats.js';
import { dayOf } from '../../src/drive-app/levels.js';

// Challenges (docs/world-drive.md, "Challenges"): each UTC day, week (from Monday, as the
// leaderboard's) and calendar month, one challenge on each world (src/drive-app/worlds.js: the
// Earth, the Moon, Mars, Vesta and Ceres), ten live at once (a weekly and a monthly on each; there were dailies too until 2026-11-22), each a place and a route the same for everyone
// (src/drive-app/challenge-rules.js lays it out), each with its own board of each player's best time.
//
// Picking them: by themselves, in a rotation round the featured places (the start spots, the
// places' pages, each other world's places) and the busy drop-in places the owner has approved
// (dropins.js: part 1's ranking can be pushed by anyone with many addresses, so nothing it ranks
// goes in without the owner's say). The order and each period's kind and route come from HMACs of
// the period's key with a key derived from the Worker's secret, so every Worker instance agrees and
// nobody can work out next week's from the code; and a period's place keeps clear of the places
// fixed in D1 for the periods live beside it and the one before (rotationPick), so that holds
// whatever changed since those were fixed. The owner can choose any period's challenge on any world
// by hand (the admin page, ADMIN_EMAILS only), and approve or unapprove busy places. A period's
// challenge is fixed in D1 the first time it's asked for, so nothing changing later (this code, the
// places, the approvals) changes a live one; the owner changing a live one starts a new board, the
// old one kept apart, after a warning (it changes what the times mean).
//
// Times: posted by the page as a run finishes, checked as scores are (scores.js): with a visit's
// token of the right kind (an Earth challenge needs an Earth visit; every other world's takes any),
// from a player of the leaderboard's (id and secret), for a live challenge only, no longer than the
// visit has lasted, every point passed in order (collectibles in any) and no leg quicker than the
// fastest the game goes allows (challenge-rules.js's checkPasses), one every TIME_GAP from a
// player, CHALLENGE_TIMES_PER_VISIT from a visit (what one robot check buys, from whatever
// addresses its token is sent from) and CHALLENGE_TIMES_PER_VISITOR_DAILY a day from a visitor
// (DriveLimits, by the day's salt, an IPv6 visitor by its /48; a player whose visitor has had the
// day's is then held till midnight by their own gap, so their tries after it write nothing and ask
// DriveLimits nothing). Only each player's best is kept. The owner's runs (an 'o' visit) are taken
// and answered, but kept off the boards: the owner knows each place and kind before it's live, and
// chooses them.
//
// What a look costs is bounded whoever asks (docs/world-drive.md, "What challenges cost"): a rank is
// found in its board's order kept in Cloudflare's cache (boardOrders), never counted row by row, so a
// player's own rows cost a few rows read however many players a script asks as; a finished board,
// which can't change, is kept a day; and the looks that miss the cache and read D1, and the times
// posted (each reads D1 before the gap can turn it away), are held to CHALLENGE_MISSES a minute from
// an address. A new best is put into its board's order kept (placeIn), not read afresh.
//
// Ghosts and links (part 2b): each time is posted with its run's ghost (src/drive-app/ghost-rules.js:
// the car's path from GO to the finish, sampled and packed small), checked with it (the ghost must
// go through each point at its pass time, take as long as the time, and never go faster between two
// samples than the game can) and kept with the best, replaced with it, in challenge_ghosts, till
// the challenge is finished, so the next run can race it; each challenge's ghosts held to
// CHALLENGE_GHOST_BUDGET characters in all (challenges.ghost_bytes), past which the slowest kept are
// let go to make room for a quicker new best's (or, none slower, it's kept without its ghost), so no
// script can fill D1 with them, nor keep a quicker driver's out. Each time has a handle, an HMAC of the
// challenge and the player under the derived key (handleOf), made as its first time is written and
// kept with it: what a "challenge a friend" link names it by, never the player's id. The link's own
// card (challengeLink, and linkPage: the page itself at /c, with a preview for chat apps) and a
// ghost by its run (challengeGhost) are kept in Cloudflare's cache as the boards are, and held to
// the same looks.
//
// Settings, none of which need setting: CHALLENGE_TIMES_PER_VISITOR_DAILY (TIMES_DAILY),
// CHALLENGE_TIMES_PER_VISIT (TIMES_PER_VISIT); CHALLENGE_LOOKS, the rate limiter binding for the
// lists, the boards and the times posted, and CHALLENGE_MISSES for the lists, boards and times
// posted that read D1, both by a keyed hash of the address (an IPv6 one by its /48) that changes each day (looks);
// ADMIN_LOOKS the admin page's (admin.js); CHALLENGE_GHOST_BUDGET (GHOST_BUDGET).

// One time every TIME_GAP ms from a player; a visitor's times a day; a visit's times.
export const TIME_GAP = 10 * 1000;
const TIMES_DAILY = 300;
const TIMES_PER_VISIT = 100;
// How much longer (s) a run may say it lasted than its visit has (for clocks and frames). (And
// GRACE, challenge-rules.js's: how long after a challenge's period ends a run finished in it is
// still taken.)
const SLACK = 30;
// The same run posted again within REPOST ms of its being taken is answered as it was (its answer
// was lost on the way: the page tries again a few times, seconds apart), from Cloudflare's cache
// where that answer is kept; later, it's a post like any other (the gap, the visitor's day), so a
// script can't have the same board read over and over for nothing.
export const REPOST = 5 * 60 * 1000;
// The boards: the top TOP, the list's top LIST_TOP for each challenge, and the finish screen's
// FINISH_TOP. Kept in Cloudflare's cache as the leaderboard's are: a live challenge's board, the
// list's tops and each player's own rows CHALLENGE_CACHE s (a new best clears them in the one of
// Cloudflare's places it's posted in; elsewhere they're at most that behind), so the ten live boards
// are read from D1 at most once a minute each in a place, whoever asks; a finished challenge's board
// FINISHED_CACHE s, as its times can't change (a name cleaned up on it shows within a day, or at
// once after a purge of the cache: the docs); and each board's order (boardOrders: the first
// RANK_MOST times, what a rank is found in) ORDER_KEPT s, a finished one's as long as its board.
const TOP = 20;
const LIST_TOP = 3;
const FINISH_TOP = 5;
const CHALLENGE_CACHE = 60;
const FINISHED_CACHE = 24 * 60 * 60;
const ORDER_KEPT = 10 * 60;
// The live challenges are kept in each Worker instance's memory this long (ms), so a list asks
// D1 for them at most once a minute; a challenge the owner replaces is seen everywhere within it (a
// time posted for the old one is checked against D1 itself).
const LIVE_KEPT = 60 * 1000;
// At most this many routes laid out and checked on their ground (every world's but the Earth's:
// below) in one request; the rest are left for the next. Each is about a millisecond or two of the
// Worker's CPU, but the first in a Worker instance just started is 5 to 10 (its code not yet
// compiled), and the Free plan gives a request 10: three is as many as the Moon alone ever needed
// at once (its month's, week's and day's starting together), while a new week or month needs eight
// on the four worlds, and a month starting on a Monday twelve (measured in Node with the Moon and
// Mars: six together 1.3 ms on average in a warm instance, 3 at the 99th percentile, but 8 to 20 in
// a cold one). So such a day's first ask gets the challenges fixed so far (the Earth's always all
// three: its routes aren't checked, and cost next to nothing), and the next asks fix the rest;
// nothing is kept as live till they're all there. It's one world's worth (checkedMost: the live
// periods' number), so a world's come together: two since the dailies went (2026-11-22), as three
// would fix Mars's month without its week.
const checkedMost = env => liveKinds( env ).length;

// The kinds of period with live challenges: CHALLENGE_PERIODS (a comma-separated list of day, week
// and month), or PERIOD_KINDS (a week's alone since 2026-12-17) without it or with nothing in it
// that's one.
export function liveKinds( env ) {

	const asked = String( env?.CHALLENGE_PERIODS ?? '' ).split( ',' ).map( kind => kind.trim().toLowerCase() );
	const kinds = PERIODS.filter( kind => asked.includes( kind ) );
	return kinds.length ? kinds : PERIOD_KINDS;

}

// The kinds of period a world of hoop runs has: the HOOP_PERIODS setting (a comma-separated list of
// day, week and month, as CHALLENGE_PERIODS), or HOOP_PERIODS' (none since 2026-12-17) without it.
export function hoopKinds( env ) {

	const asked = String( env?.HOOP_PERIODS ?? '' ).split( ',' ).map( kind => kind.trim().toLowerCase() );
	const kinds = PERIODS.filter( kind => asked.includes( kind ) );
	return kinds.length ? kinds : HOOP_PERIODS;

}

// The kinds of period live on `world` (liveKinds', a world of hoop runs hoopKinds' of them).
export function kindsOn( env, world ) {

	return periodKindsOn( world, liveKinds( env ), hoopKinds( env ) );

}
// The admin page's busy places (dropins.js's topPlaces over the last BUSY_DAYS), kept BUSY_KEPT ms.
const BUSY_DAYS = 30;
const BUSY_KEPT = 10 * 60 * 1000;
// A pick can be made for a period up to AHEAD days ahead; at most APPROVED places a world.
const AHEAD = 400;
const APPROVED = 100;
// The routes on a world made in the page (every one but the Earth) are checked on its own heights (body-
// height.js's ground, as the page's, from the site's /<world>/height.bin): each point (and a
// landmark's start) on ground sloping under SLOPE degrees across ±SLOPE_REACH m, so no gate is on a
// crater's wall; and each leg in its order (a sprint's, from the start through its gates; a
// landmark's, from the start to it), its heights every LEG_STEP m along the straight line, each
// stretch of LEG_REACH m rising or falling SLOPE degrees or more a fault, a point's counting
// POINT_FAULTS (a gate on a wall is worse than a wall on the way to it, which can be driven round or
// flown over). Craters smaller than DETAIL m are left out of the check (the car drives over them),
// which keeps a route's check to a few milliseconds. On a world with a level spheroid (Vesta, Ceres:
// level.js) a slope is measured from what's level there, that spheroid's surface, as the car drives
// it: not from the sphere its heights are over, which leans up to 12° from it on Vesta.
const SLOPE = 20;
const SLOPE_REACH = 15;
const DETAIL = 30;
const LEG_STEP = 25;
const LEG_REACH = 100;
const POINT_FAULTS = 10;
// Places within NEAR m of each other (or with the same name) are one place to the rotation's rules:
// an owner's pick or an approved place there counts as the featured one.
const NEAR = 1000;
const SEED_LABEL = 'world-drive challenges v1';
const SITE = 'https://worlddrive.app';
const RUN_ID = /^[A-Za-z0-9_-]{16,32}$/;
// A time's handle (handleOf): 12 bytes of an HMAC, as base64url.
export const HANDLE = /^[A-Za-z0-9_-]{16}$/;
// A time's body (bytes): its numbers and passes, the ghost's text and the ride's look.
const TIME_BODY = 2048 + GHOST_TEXT + 1024;
// A ghost, fetched by its run, is kept in Cloudflare's cache this long (s): a run's ghost never
// changes (a new best is a new run), and it's gone from D1 once its challenge is finished.
const GHOST_KEPT = 30 * 24 * 60 * 60;
// The most of its ghosts' text a challenge keeps (characters, which are bytes: base64url), counted
// in challenges.ghost_bytes as each is written and let go. A new best's that would go past it lets
// the slowest kept go, slowest first, till it fits (EVICT_LOOK of them looked at, at most): those
// are the longest and the least raced. Only when it would be the slowest kept is a new best kept
// without its ghost (nobody can race it, nor a link to it). So slow runs posted to fill it (a script
// posting the largest ghosts the rules take, about 64 KB a run of 6 min 49 s, 260 of them) are let
// go for each quicker best after them, and keep no quicker driver's ghost out. The ten live at
// once keep 240 MB at most of D1's 500 MB (the Free plan's for a database), whatever's posted: a fair
// ghost is about 4.8 KB of text a minute of run, so that's thousands of a daily's or hundreds of a
// monthly's few minutes. The owner can raise it on Workers Paid (10 GB a database).
const GHOST_BUDGET = 16 * 1024 * 1024;
const EVICT_LOOK = 64;
// A time is raced by newcomers by default (a board's row handing out its run) only if its ghost is
// kept and it's at least PLAUSIBLE times the least its route allows along its passes (leastTime: the
// crow's way at the game's top speed, boosted): one averaging more than half of that, made up (a
// straight line through buildings at 430 km/h) or flown that way, is on the board but not raced by
// default (docs/world-drive.md, "What it can't stop").
const PLAUSIBLE = 2;
const DAY = 24 * 60 * 60 * 1000;
const encoder = new TextEncoder();

// The places the rotation goes round: the game's own featured places, by an id of their own (each
// other world's places by theirs, world-places.js: "moon-tycho", "mars-gale"), with no heading off
// the Earth (no road to follow: a route there goes any way).
const FEATURED = {
	earth: [
		...SPOTS.map( spot => ( { id: `spot:${ spot.id }`, name: spot.name, region: spot.region, lat: spot.lat, lon: spot.lon, heading: spot.heading } ) ),
		...PLACES.filter( place => place.at ).map( place => ( { id: `page:${ place.slug }`, name: place.name, region: place.region, lat: place.at.lat, lon: place.at.lon, heading: place.at.heading } ) ),
	],
	...Object.fromEntries( OFF_EARTH.map( world => [ world, ( PLACES_ON[ world ] ?? [] ).map( place => ( { id: place.id, name: place.name, region: place.region, lat: place.lat, lon: place.lon } ) ) ] ) ),
};
// Each world made in the page with heights (worlds.js: the Moon, Mars, Vesta, Ceres): its ground, as the page has
// it (body-height.js), handed its heights once per Worker instance (groundCheck); the Moon's is
// moon-height.js's own, the one Moon the Worker has.
export const GROUNDS = Object.fromEntries( OFF_EARTH.filter( world => WORLD_DATA[ world ].heights ).map( world => [ world, world === MOON ? moonGround : createGround( WORLD_DATA[ world ] ) ] ) );

// The derived key, made once per Worker instance; the live challenges ({ keys, at, rows }); the
// admin page's busy places ({ at, places: { earth, moon, mars } }); each world's heights being
// fetched, by world.
let seeding = null;
let live = null;
let busy = null;
const loading = {};
// The rotation's choices worked out in this instance (rotationPick), by period, world and places,
// and its rounds' orders (orderOf), by round.
const picked = new Map();
const orders = new Map();

// --- the routes ---

// GET /api/challenges?id=: the ten live challenges (the page puts the current world's first):
// { now, challenges: [ CHALLENGE + { total, top, race, me } ], more? }, more true when some aren't
// fixed yet (a period's first ask: checkedMost; the page asks again), top the LIST_TOP best ({ rank,
// name, ms, vehicle, level, title, supporter? }), race the quickest time with a ghost to race (as a
// row, with its run: what a newcomer races; raceQuery) or null, and me, with a player's id, their
// best and rank there ({ ms, rank } or null). CHALLENGE: { id, period, key, world, kind, place, region, route, startsAt,
// endsAt }. The first ask in a period fixes its challenges in D1.
export async function listChallenges( context ) {

	const { env, url } = context;
	const id = askedPlayer( url );
	const miss = await looks( context );
	const db = database( env );
	const rows = await liveChallenges( context );
	const ids = rows.map( row => row.id );
	const listed = listKey( url, ids );
	const cached = await caches.default.match( listed );
	let tops;
	if ( cached ) tops = await cached.json();
	else {

		await miss();
		const results = await db.batch( [
			...ids.map( challenge => topQuery( db, env, challenge, LIST_TOP ) ),
			...ids.map( challenge => raceQuery( db, env, challenge ) ),
			db.prepare( `SELECT id, drivers FROM challenges WHERE id IN ( ${ ids.map( () => '?' ).join( ', ' ) } )` ).bind( ...ids ),
		] );
		const drivers = new Map( results.at( - 1 ).results.map( row => [ row.id, row.drivers ] ) );
		const race = i => results[ ids.length + i ].results[ 0 ];
		tops = Object.fromEntries( ids.map( ( challenge, i ) => [ challenge, {
			total: drivers.get( challenge ) ?? 0, top: rowsOf( results[ i ].results ), race: race( i ) ? entryOf( race( i ) ) : null,
		} ] ) );
		await caches.default.put( listed, json( tops, 200, { 'Cache-Control': `public, max-age=${ CHALLENGE_CACHE }` } ) );

	}

	const mine = id ? await myStanding( context, db, ids, id, miss ) : {};
	// A flying course's week (its prize race): read afresh, its rows few.
	const weeks = {};
	for ( const row of rows.filter( r => periodKind( r.period ) === COURSE_PERIOD ) ) weeks[ row.id ] = await weekStanding( db, row.id, id, context.now, env ).catch( () => null );
	return json( {
		now: context.now,
		challenges: rows.map( row => ( { ...challengeOf( row ), ...tops[ row.id ], me: mine[ row.id ] ?? null, ...weeks[ row.id ] ? { week: weeks[ row.id ] } : {} } ) ),
		// (Some held back for the next ask: checkedMost.)
		...allThere( env, periodsAt( context.now, liveKinds( env ) ), rows ) ? {} : { more: true },
	}, 200, { 'X-Board-Cache': cached ? 'hit' : 'miss' } );

}

// GET /api/challenges/board?challenge=&id=: a challenge's board, live or past (a finished one's is
// kept as it ended): { challenge: CHALLENGE + { replacedAt, finalAt }, total, rows: [ the TOP best ],
// me } (me with a player's id: their { rank, name, ms, ... }, or null; the owner's own row says
// owner: true and the rank it would have). A rank past RANK_MOST is RANK_MOST + 1 (rankIn).
export async function challengeBoard( context ) {

	const { env, url } = context;
	const challenge = Number( url.searchParams.get( 'challenge' ) );
	if ( ! Number.isSafeInteger( challenge ) || challenge < 1 ) throw bad();
	const id = askedPlayer( url );
	const miss = await looks( context );
	const db = database( env );
	const key = boardKey( url, challenge );
	const cached = await caches.default.match( key );
	let board;
	if ( cached ) board = await cached.json();
	else {

		await miss();
		const [ found, top ] = await db.batch( [
			db.prepare( 'SELECT * FROM challenges WHERE id = ?' ).bind( challenge ),
			topQuery( db, env, challenge, TOP ),
		] );
		const row = found.results[ 0 ];
		if ( ! row ) throw new HttpError( 404, 'No such challenge' );
		board = { challenge: { ...challengeOf( row ), replacedAt: row.replaced_at, finalAt: row.final_at }, total: row.drivers, rows: rowsOf( top.results ) };
		// A finished one's times can't change: kept a day, so asking for past boards in turn reads each
		// once a day in a place, not once a minute.
		await caches.default.put( key, json( board, 200, { 'Cache-Control': `public, max-age=${ row.final_at === null ? CHALLENGE_CACHE : FINISHED_CACHE }` } ) );

	}

	const answer = { ...board };
	const headers = { 'X-Board-Cache': cached ? 'hit' : 'miss' };
	if ( id ) {

		// The player's own row, kept as a live board is (their new best clears it): one read of it by
		// its key, its rank where it's shown on the board, else its final place once the challenge is
		// over, else found in the board's order (rankIn), so it costs a row or two however far down
		// it is.
		const mine = boardKey( url, challenge, id );
		const kept = await caches.default.match( mine );
		headers[ 'X-Player-Cache' ] = kept ? 'hit' : 'miss';
		if ( kept ) return json( { ...answer, me: ( await kept.json() ).me }, 200, headers );
		await miss();
		const row = await db.prepare( `SELECT p.name, t.ms, t.vehicle, t.owner, t.created_at, t.final_rank, t.run_id, t.handle, ${ hasPass( 'p.account_id', '?3' ) } AS supporter, ${ xpOf( 'p' ) } AS xp, p.title
			FROM challenge_times t JOIN players p ON p.id = t.player_id WHERE t.challenge_id = ?1 AND t.player_id = ?2` ).bind( challenge, id, supporterEmails( env ) ).first();
		let rank = null;
		if ( row ) {

			const final = board.challenge.finalAt !== null;
			rank = ( row.owner ? null : board.rows.find( shown => shown.name === row.name && shown.ms === row.ms )?.rank )
				?? ( final && ! row.owner ? row.final_rank : null )
				?? rankIn( ( await boardOrders( context, db, [ challenge ], miss, final ? FINISHED_CACHE : ORDER_KEPT ) ).get( challenge ).order, row, id );

		}

		// (Its handle as kept with it, for a link to it from your own row.)
		answer.me = row ? { ...entryOf( { ...row, rank } ), handle: row.handle ?? null, ...( row.owner ? { owner: true } : {} ) } : null;
		await caches.default.put( mine, json( { me: answer.me }, 200, { 'Cache-Control': `public, max-age=${ CHALLENGE_CACHE }` } ) );

	}

	return json( answer, 200, headers );

}

// GET /api/challenges/link?challenge=&vs=: what a "challenge a friend" link shows ({ challenge:
// CHALLENGE + { replacedAt, finalAt }, vs }): the challenge, live or past, and the time its handle
// names (vs: { name, ms, vehicle, run, ghost (whether its ghost is kept), date, level, title,
// supporter?, rank? (its final place, once the challenge is over) }), or vs: null for a
// handle that names none (mistyped, or that player removed), so the page opens the challenge
// without a ghost. 404 for no such challenge. Nothing of who but the name and the time the board
// shows. Kept as a board is (linkData).
export async function challengeLink( context ) {

	const { url } = context;
	const { challenge, vs } = linkAsked( url );
	if ( ! challenge ) throw bad();
	const miss = await looks( context );
	const { data, cached } = await linkData( context, challenge, vs, miss );
	return json( data, 200, { 'X-Board-Cache': cached ? 'hit' : 'miss' } );

}

// GET /api/challenges/ghost?challenge=&run=: the ghost of a best on a challenge, by its run (a link's
// vs.run, the board's leader's run, your own me.run): { run, ms, passes, vehicle, look, ghost }
// (ghost: ghost-rules.js's text). 404 when that run isn't a best with a ghost kept (a better one has
// replaced it, the challenge is finished, or its ghosts were past CHALLENGE_GHOST_BUDGET). A run's ghost never changes (a new best is a new run), so it's
// kept in Cloudflare's cache by the run for GHOST_KEPT, whoever asks; one read of D1 (its one row)
// when it isn't, held to CHALLENGE_MISSES as the boards are.
export async function challengeGhost( context ) {

	const { env, url } = context;
	const challenge = Number( url.searchParams.get( 'challenge' ) );
	const run = url.searchParams.get( 'run' ) ?? '';
	if ( ! Number.isSafeInteger( challenge ) || challenge < 1 || ! RUN_ID.test( run ) ) throw bad();
	const miss = await looks( context );
	const key = ghostKey( url, challenge, run );
	const kept = await caches.default.match( key );
	if ( kept ) return jsonText( await kept.text(), 200, { 'X-Board-Cache': 'hit' } );
	await miss();
	const row = await database( env ).prepare( 'SELECT run_id, ms, passes, vehicle, look, ghost FROM challenge_ghosts WHERE challenge_id = ? AND run_id = ?' ).bind( challenge, run ).first();
	if ( ! row ) throw new HttpError( 404, 'No such ghost' );
	const text = JSON.stringify( { run: row.run_id, ms: row.ms, passes: JSON.parse( row.passes ), vehicle: row.vehicle, look: JSON.parse( row.look ), ghost: row.ghost } );
	await caches.default.put( key, jsonText( text, 200, { 'Cache-Control': `public, max-age=${ GHOST_KEPT }` } ) ).catch( err => console.error( 'Challenge caches', err?.name, err?.message ) );
	return jsonText( text, 200, { 'X-Board-Cache': 'miss' } );

}

// What a link asks for: { challenge: its id, or 0 if it isn't one; vs: a handle, or null }. A handle
// that can't be one (not HANDLE's form) is no handle: the link opens the challenge without a ghost.
function linkAsked( url ) {

	const challenge = Number( url.searchParams.get( 'challenge' ) );
	const vs = url.searchParams.get( 'vs' );
	return { challenge: Number.isSafeInteger( challenge ) && challenge > 0 ? challenge : 0, vs: vs !== null && HANDLE.test( vs ) ? vs : null };

}

// A link's answer (challengeLink's) for `challenge` and the handle `vs` (or null): { data, cached }.
// Kept in Cloudflare's cache as the board is (a live challenge's a minute, its player's new best
// clearing it there; a finished one's a day), so a link posted in a busy chat, its preview fetched by
// each app and its page opened by everyone in it, reads D1 once a minute at most in a place: the
// challenge's row and the time by its handle (one indexed look) with its player. `miss` (looks') is
// asked before D1 is.
async function linkData( context, challenge, vs, miss ) {

	const { env, url } = context;
	const key = linkKey( url, challenge, vs );
	const kept = await caches.default.match( key );
	if ( kept ) return { data: await kept.json(), cached: true };
	await miss();
	const db = database( env );
	const [ found, time ] = await db.batch( [
		db.prepare( 'SELECT * FROM challenges WHERE id = ?' ).bind( challenge ),
		db.prepare( `SELECT p.name, t.ms, t.vehicle, t.run_id, t.owner, t.created_at, t.final_rank, ${ hasPass( 'p.account_id', '?3' ) } AS supporter, ${ xpOf( 'p' ) } AS xp, p.title,
			t.ghost
			FROM challenge_times t JOIN players p ON p.id = t.player_id WHERE t.challenge_id = ?1 AND t.handle = ?2` ).bind( challenge, vs ?? '', supporterEmails( env ) ),
	] );
	const row = found.results[ 0 ];
	if ( ! row ) throw new HttpError( 404, 'No such challenge' );
	const them = vs ? time.results[ 0 ] : null;
	const final = row.final_at !== null;
	const data = {
		challenge: { ...challengeOf( row ), replacedAt: row.replaced_at, finalAt: row.final_at },
		// (Not whether it's the owner's: nothing of who but the name and the time.)
		vs: them ? { ...entryOf( { ...them, rank: final && ! them.owner ? them.final_rank : null } ), ghost: ! final && them.ghost > 0 } : null,
	};
	await caches.default.put( key, json( data, 200, { 'Cache-Control': `public, max-age=${ final ? FINISHED_CACHE : CHALLENGE_CACHE }` } ) ).catch( err => console.error( 'Challenge caches', err?.name, err?.message ) );
	return { data, cached: false };

}

// The page itself for a link to a challenge (/c?challenge=&vs=: the path "challenge a friend" shares,
// and the only page the Worker runs for, run_worker_first in wrangler.drive.jsonc, so the home page
// and the rest stay files served free and without limit), with its own preview for chat apps: the
// link card's title and description (og: and twitter:) say whose time it is, where and which
// period, from the link's answer as the page gets it (linkData: kept in Cloudflare's cache, so a
// crawler costs no more than a look at it), each tag written whole with its words escaped here
// (escapeHtml). The page is index.html as it is at / (it reads the link from the address, and
// puts the address back to / once it's opened it). Anything that won't do (no such challenge, a
// look too many, D1 not answering, a link that isn't one) is the page as it is, with the game's own
// card: the page always opens.
export async function linkPage( context ) {

	const { request, env, url, now } = context;
	// The site's page, asked afresh (not as a browser's copy of it: the card is this link's).
	const page = await env.ASSETS.fetch( new Request( new URL( '/', url ).href, { method: 'GET', headers: { Accept: request.headers.get( 'Accept' ) ?? 'text/html' } } ) );
	const { challenge, vs } = linkAsked( url );
	if ( ! challenge || ! page.ok || ! /text\/html/.test( page.headers.get( 'Content-Type' ) ?? '' ) ) return page;
	let words;
	try {

		words = linkWords( ( await linkData( context, challenge, vs, await looks( context ) ) ).data, now );

	} catch ( err ) {

		if ( ! ( err instanceof HttpError ) ) console.error( 'Challenge link page', err?.name, err?.message );
		return page;

	}

	// Each tag written whole, its words escaped here (the HTMLRewriter's setAttribute escapes a
	// quote, not an ampersand).
	const set = ( attribute, name, value ) => ( { element: element => element.replace( `<meta ${ attribute }="${ name }" content="${ escapeHtml( value ) }" />`, { html: true } ) } );
	const shown = new HTMLRewriter()
		.on( 'meta[property="og:title"]', set( 'property', 'og:title', words.title ) )
		.on( 'meta[name="twitter:title"]', set( 'name', 'twitter:title', words.title ) )
		.on( 'meta[property="og:description"]', set( 'property', 'og:description', words.description ) )
		.on( 'meta[name="twitter:description"]', set( 'name', 'twitter:description', words.description ) )
		.on( 'meta[property="og:url"]', set( 'property', 'og:url', linkUrl( challenge, vs ) ) )
		.transform( page );
	const headers = new Headers( shown.headers );
	for ( const name of [ 'ETag', 'Last-Modified', 'Content-Length' ] ) headers.delete( name );
	// (Its card is this moment's: the time to beat, the time left.)
	headers.set( 'Cache-Control', 'no-store' );
	return new Response( shown.body, { status: 200, headers } );

}

// A link to `challenge` naming the time `vs` (or none), as "challenge a friend" shares it.
export function linkUrl( challenge, vs ) {

	return `${ SITE }${ LINK_PATH }?challenge=${ challenge }${ vs ? `&vs=${ vs }` : '' }`;

}

// A link's card for chat apps, from its answer (linkData's) at `now`: { title, description }, plain
// text (linkPage escapes it as it writes it into the page). "Beat Ann Racer's 0:21.40 on today's
// Furka Pass sprint" and "A daily checkpoint sprint at Furka Pass (Swiss Alps) in World Drive, on
// till the end of Monday 16 November (UTC). Drive it in your browser and race Ann Racer's ghost."
// (or "and beat it." when their ghost isn't kept); one that's over says so, with their time and
// place on its final board. When it ends, not how long is left: a chat app keeps a link's card as it
// first fetched it, and shows it as long as the chat is there (the page's own card counts down).
export function linkWords( { challenge, vs }, now ) {

	const { period, kind, place, region, world, route, endsAt, finalAt, replacedAt } = challenge;
	// ("on the Moon", "on Mars": worlds.js's words for each.)
	const on = world !== EARTH && isWorld( world ) ? ` ${ onWorld( world ) }` : '';
	const where = `${ place }${ on }`;
	const what = { sprint: 'sprint', collect: 'star hunt', landmark: `drive to ${ route.goal ?? place }`, hoops: 'hoop run' }[ kind ];
	const which = { day: 'today\'s', week: 'this week\'s', month: 'this month\'s' }[ period ];
	const named = { day: 'daily', week: 'weekly', month: 'monthly' }[ period ];
	const full = `${ KIND_NAMES[ kind ].toLowerCase() } at ${ place }${ region ? ` (${ region })` : '' }${ on }`;
	const over = finalAt !== null || replacedAt !== null || endsAt <= now;
	// A flying course (FLIGHT_COURSES): its board never ends.
	if ( period === COURSE_PERIOD && ! over ) {

		if ( ! vs ) return { title: `World Drive: the ${ place } flying course${ on }`, description: `A flying course of hoops at ${ place }${ region ? ` (${ region })` : '' }${ on } in World Drive, with an all-time board. Fly it in your browser, free.` };
		return {
			title: `Beat ${ vs.name }'s ${ formatTime( vs.ms ) } on the ${ where } flying course`,
			description: `A flying course of hoops at ${ place }${ region ? ` (${ region })` : '' }${ on } in World Drive, with an all-time board. Fly it in your browser and ${ vs.ghost ? `race ${ vs.name }'s ghost` : 'beat it' }.`,
		};

	}

	if ( over ) {

		return {
			title: vs ? `${ vs.name } finished in ${ formatTime( vs.ms ) } at ${ where }` : `The ${ named } challenge at ${ where } is over`,
			description: `The ${ named } ${ full } in World Drive has ended${ vs?.rank ? `, with ${ vs.name } #${ rankText( vs.rank ) } on its board` : '' }. Try today's challenges, free in your browser.`,
		};

	}

	const until = `on till the end of ${ lastDay( endsAt ) } (UTC)`;
	if ( ! vs ) return { title: `World Drive: ${ which } challenge at ${ where }`, description: `A ${ named } ${ full } in World Drive, ${ until }. Drive it in your browser, free.` };
	return {
		title: `Beat ${ vs.name }'s ${ formatTime( vs.ms ) } on ${ which } ${ kind === 'landmark' ? what : `${ where } ${ what }` }`,
		description: `A ${ named } ${ full } in World Drive, ${ until }. Drive it in your browser and ${ vs.ghost ? `race ${ vs.name }'s ghost` : 'beat it' }.`,
	};

}

// The last day (UTC) of a challenge ending at `endsAt` (its period's end, a midnight UTC): "Monday 16
// November".
function lastDay( endsAt ) {

	const day = new Date( endsAt - 1 );
	return `${ [ 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday' ][ day.getUTCDay() ] } ${ day.getUTCDate() } ${ day.toLocaleString( 'en', { month: 'long', timeZone: 'UTC' } ) }`;

}

// POST /api/challenges/time { id, secret, visit, challenge, run, ms, passes, vehicle, look, ghost }:
// a run of a live challenge finished, ms its time and passes when each point was passed ([ [ index,
// ms ] ], in the order passed), look the ride's Garage look (checkLook's parts) and ghost the run
// itself (ghost-rules.js's text). { ms: the player's best, rank, total, isNewBest, top: [ the
// FINISH_TOP best ], run: the best's run, handle: what a link to it names it by } (rank among the
// players on the board; for the owner's runs, kept off it, the rank it would have, with owner:
// true). 400 for a run the game couldn't have driven (reason: 'ghost', with the fault, for a ghost
// that doesn't agree with it), 403 for a visit, a player or a challenge that won't do, 429 too
// often (reason: 'daily' once the visitor's day is used up, 'visit' once the visit's
// CHALLENGE_TIMES_PER_VISIT are). The same run posted again within REPOST of its being taken (its
// answer lost on the way, so the page tries again) is answered as it was taken, nothing more
// written or counted; a run's id that's another player's on the board, or a new best with the
// best's own run id (a run's ghost is kept by its id, and never changes), is a 400 (reason: 'run'),
// so a run's id names one time.
export async function postTime( context ) {

	const { request, env, limits, now, url } = context;
	const db = database( env );
	// A burst of posts from one address (a script), turned away before anything's read, as a burst of
	// looks is (CHALLENGE_LOOKS); and those that get as far as reading D1 (below) are held as the
	// looks that read it are.
	const miss = await looks( context );
	const body = await readJson( request, TIME_BODY );
	if ( ! isObject( body ) ) throw bad();
	const { id, secret } = credentials( body );
	const { challenge: challengeId, run, ms, passes, vehicle, ghost } = body;
	if ( ! Number.isSafeInteger( challengeId ) || challengeId < 1 || typeof run !== 'string' || ! RUN_ID.test( run ) ) throw bad();
	if ( typeof vehicle !== 'string' || ! VEHICLES.has( vehicle ) || ! Number.isSafeInteger( ms ) || ms <= 0 ) throw bad();
	if ( ! Array.isArray( passes ) || passes.length > 32 || typeof ghost !== 'string' || ghost.length > GHOST_TEXT ) throw bad();
	// The ride's look, as a room takes it (only the Garage's parts, each an id): drawn with its ghost.
	const look = body.look === undefined ? {} : checkLook( body.look );
	if ( ! look ) throw bad();

	const visit = await readVisit( env, body.visit, now );
	if ( ! visit ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	// Every post that gets this far reads D1 (the challenge, the player, the visit, the best, the gap)
	// before the gap, the visit's times or the visitor's day can turn it away, so it's one of the
	// address's CHALLENGE_MISSES (24 a minute, shared with its lists and boards that miss the cache),
	// asked before D1 is. A page posts once a run (and again only if its answer's lost), so it's
	// never near that; a script resending a good body over and over reads about ten rows each of
	// fifteen a minute.
	await miss();
	// The challenge itself, from D1 (one the owner has replaced in the last minute may still be in
	// some instance's list): live, or over a moment ago with the run begun before its end.
	const row = await db.prepare( 'SELECT * FROM challenges WHERE id = ?' ).bind( challengeId ).first();
	const open = row && row.replaced_at === null && row.final_at === null && now >= row.starts_at && ( now < row.ends_at || ( now < row.ends_at + GRACE && now - ms < row.ends_at ) );
	if ( ! open ) throw new HttpError( 403, 'That challenge is over', { reason: 'challenge' } );
	// An Earth challenge needs an Earth visit (one the Earth's caps let through, or the owner's): a
	// free world's visit costs nothing but a robot check. A free world's (worlds.js: every one but
	// the Earth) takes any; any other's (the Earth's, or a world that isn't one now) an Earth visit.
	if ( ! WORLD_DATA[ row.world ]?.free && ! visit.earth && ! visit.owner ) throw new HttpError( 403, 'Forbidden', { reason: 'world' } );
	const challenge = challengeOf( row );
	// No longer than the visit has lasted, and possible on the route.
	if ( ms / 1000 > ( now - visit.issuedAt ) / 1000 + SLACK || ! checkPasses( challenge, ms, passes ) ) throw bad();
	// And the run itself, its ghost, agreeing with that: through each point at its pass time, as long
	// as the time, and never faster between two of its samples than the game goes (ghost-rules.js).
	// What it can't stop is in the docs ("How cheating is limited").
	const fault = ghostFault( challenge, ms, passes, ghost );
	if ( fault ) throw new HttpError( 400, 'Bad request', { reason: 'ghost', fault } );

	const player = await authenticate( db, id, secret );
	// One visit, one player, as for scores.
	const [ , bound ] = await db.batch( [
		db.prepare( 'INSERT INTO visits ( id, player_id, expires_at ) VALUES ( ?, ?, ? ) ON CONFLICT ( id ) DO NOTHING' ).bind( visit.id, id, visit.expiresAt ),
		db.prepare( 'SELECT player_id, times FROM visits WHERE id = ?' ).bind( visit.id ),
	] );
	if ( bound.results[ 0 ]?.player_id !== id ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	// (With its ghost's size, which a new best's ghost takes the place of.)
	const was = await db.prepare( `SELECT t.ms, t.owner, t.run_id, t.created_at, t.handle, ( SELECT g.bytes FROM challenge_ghosts g WHERE g.challenge_id = t.challenge_id AND g.player_id = t.player_id ) AS ghost_bytes
		FROM challenge_times t WHERE t.challenge_id = ? AND t.player_id = ?` ).bind( challengeId, id ).first();
	// The run that's already the best, posted again soon after: its answer was lost on the way (a
	// phone losing its signal) and the page has tried again. Answered as it was taken, without the
	// gap (it's been taken; CHALLENGE_LOOKS holds a burst of them, above), from Cloudflare's cache,
	// where that answer was put as it was taken (or, in another of its places, the first time it's
	// asked for there), so posting it over and over reads nothing of the board. Later than REPOST
	// it's a post like any other, below (the gap and the visitor's day), and not a new best.
	if ( was?.run_id === run && was.ms === ms && now - was.created_at < REPOST ) {

		const key = answerKey( url, challengeId, id, run );
		const kept = await caches.default.match( key );
		if ( kept ) return json( await kept.json(), 200, { 'X-Time-Cache': 'hit' } );
		const answer = await answerTime( context, db, challengeId, id, true, miss );
		await keepAnswer( key, answer, was.created_at + REPOST - now );
		return json( answer, 200, { 'X-Time-Cache': 'miss' } );

	}

	// A new best is a new run: its ghost is kept, and cached, by its run's id, which never changes.
	if ( was?.run_id === run && ms < was.ms ) throw new HttpError( 400, 'Bad request', { reason: 'run' } );

	// One time every TIME_GAP from a player, and CHALLENGE_TIMES_PER_VISIT from a visit (whatever
	// addresses its token is sent from: each visit is a robot check, so that's all one buys), claimed
	// together in one transaction so two at once can't both get in: the gap with the visit's count
	// under its limit, then the count, only if the gap was just claimed (the visit is this player's
	// alone, and their gap lets one in at a time). A player held till midnight (their visitor's day
	// used up, below) is turned away here.
	const perVisit = setting( env.CHALLENGE_TIMES_PER_VISIT, TIMES_PER_VISIT );
	const [ gap ] = await db.batch( [
		db.prepare( `UPDATE players SET last_time_at = ?1, last_seen_at = ?1 WHERE id = ?2 AND last_time_at <= ?3
			AND EXISTS ( SELECT 1 FROM visits WHERE id = ?4 AND player_id = ?2 AND times < ?5 )` ).bind( now, id, now - TIME_GAP, visit.id, perVisit ),
		db.prepare( 'UPDATE visits SET times = times + 1 WHERE id = ?1 AND player_id = ?2 AND ( SELECT last_time_at FROM players WHERE id = ?2 ) = ?3' ).bind( visit.id, id, now ),
	] );
	if ( ! gap.meta.changes ) {

		if ( bound.results[ 0 ].times >= perVisit && player.last_time_at <= now - TIME_GAP ) {

			// The visit's times used up: a new visit (the page reloaded, a robot check) posts more.
			const retryAfter = Math.ceil( ( visit.expiresAt - now ) / 1000 );
			throw new HttpError( 429, 'That\'s all the times for this visit', { retryAfter, reason: 'visit' }, { 'Retry-After': String( retryAfter ) } );

		}

		const held = Math.ceil( ( player.last_time_at + TIME_GAP - now ) / 1000 );
		if ( held > TIME_GAP / 1000 ) throw new HttpError( 429, 'That\'s all for today. Try again tomorrow', { retryAfter: held, reason: 'daily' }, { 'Retry-After': String( held ) } );
		const retryAfter = Math.ceil( TIME_GAP / 1000 );
		throw new HttpError( 429, 'Too many times. Try again in a moment', { retryAfter }, { 'Retry-After': String( retryAfter ) } );

	}

	try {

		// The visitor by their /48 (dropins.js's VISITOR_PREFIX): one free tunnel broker's customer holds
		// 65,536 /64s, which would otherwise each be a visitor with a day of their own.
		await takeTurn( limits, request, 'time', now, setting( env.CHALLENGE_TIMES_PER_VISITOR_DAILY, TIMES_DAILY ), VISITOR_PREFIX );

	} catch ( err ) {

		// The visitor's day used up: this player's gap is set to run out at midnight UTC (when the
		// visitor's day starts again), so until then their tries stop at the gap above, before they
		// write anything or ask DriveLimits again. Each of a visitor's players costs one more try,
		// not one every TIME_GAP all day. (The visit's count gives back the try it took.)
		if ( err.status === 429 ) {

			await db.batch( [
				db.prepare( 'UPDATE players SET last_time_at = ? WHERE id = ?' ).bind( periodOf( 'day', now ).ends - TIME_GAP, id ),
				db.prepare( 'UPDATE visits SET times = MAX( 0, times - 1 ) WHERE id = ? AND player_id = ?' ).bind( visit.id, id ),
			] );

		}

		throw err;

	}

	// A construction ride only with the achievement that unlocks it (achievements.js): its ghost and
	// its row on the board show it to everyone. (Nothing read for any other ride.) Asked after the
	// gap and the visit's and visitor's counts, as a score's is, so a time refused for its ride costs
	// what any other does: one every TIME_GAP a player, CHALLENGE_TIMES_PER_VISITOR_DAILY an address,
	// not a loop of lookups as fast as CHALLENGE_MISSES lets a script post.
	await checkRide( db, id, vehicle );

	// The leaderboard's finishes a day, for the admin page's "Leaderboard finishes": every run taken
	// onto a board from here on (a new best or not), by its board's kind (boardKind), and the player
	// once a day, at their first run taken that UTC day (their last_time_at, as read before the gap
	// above moved it to now, on an earlier day). The owner's runs aren't counted. Never in the way of
	// the time: a count that fails is only logged (countDaily).
	if ( ! visit.owner ) {

		const firstToday = dayOf( player.last_time_at ?? 0 ) !== dayOf( now );
		await countDaily( env, now, [ [ 'board_run', boardKind( row ), 1 ], ...firstToday ? [ [ 'board_player', 'all', 1 ] ] : [] ] );

	}

	const owner = visit.owner ? 1 : 0;
	const isNewBest = ! was || ms < was.ms;
	// The time's handle: made as its first is written, and kept with it from then on (a better time
	// keeps it), so a link shared once goes on naming it whatever changes since (the Worker's secret).
	const handle = was?.handle ?? await handleOf( env, challengeId, id );
	if ( isNewBest ) {

		// Only a better time replaces the best; the owner's mark stays once it's there. A new player
		// on the board (not the owner) counts in its drivers. Both only while the challenge isn't yet
		// finished or replaced, checked in the same writes: it was open when its row was read above,
		// but its final places may have been written since (a post in the minute after its end, as
		// finishEnded runs), and a time written after them would be one its places don't count.
		let written;
		const budget = setting( env.CHALLENGE_GHOST_BUDGET, GHOST_BUDGET );
		const gone = await makeRoom( db, row, id, ms, ghost.length - ( was?.ghost_bytes ?? 0 ), budget );
		const least = leastTime( challenge, passes );
		try {

			// With its ghost, written only where the time was (the best now has this run), so the ghost
			// kept is always the best's, replaced with it: the best it replaced has its ghost let go, and
			// the slower ones makeRoom chose (if the challenge's ghosts are full), their room given back,
			// then this one's is written if the challenge's ghosts have room for it then
			// (CHALLENGE_GHOST_BUDGET) and counted. Past that the time is kept without one. One
			// transaction: all of it or none.
			//
			// Whether there's room is worked out once, as the time is written, into the time's own row
			// (its ghost: 0 none, 1 kept, 2 kept and PLAUSIBLE, one to race), and everything after it
			// goes by that, so the ghost is written exactly when the time says it's kept (the old best's
			// deleted first, so nothing's in its way). Every ghost
			// row is found by its key, the challenge and the player, so a post reads a row or two of
			// them however many a challenge keeps: the old best's by the player, and those let go (only
			// when makeRoom chose some, only while the challenge's ghosts are full) by theirs, each only
			// if still slower than this time (`+ms`: by its key, never by the index on the times, which
			// would read every slower ghost to find them).
			const mine = 'challenge_id = ?1 AND player_id = ?2';
			const taken = `EXISTS ( SELECT 1 FROM challenge_times WHERE ${ mine } AND run_id = ?3 )`;
			const keeps = `EXISTS ( SELECT 1 FROM challenge_times WHERE ${ mine } AND run_id = ?3 AND ghost > 0 )`;
			const others = 'challenge_id = ?1 AND player_id IN ( SELECT value FROM json_each( ?4 ) ) AND +ms > ?5';
			const room = `MAX( 0, c.ghost_bytes - COALESCE( ( SELECT bytes FROM challenge_ghosts WHERE challenge_id = ?1 AND player_id = ?2 ), 0 )
				- COALESCE( ( SELECT SUM( bytes ) FROM challenge_ghosts WHERE challenge_id = ?1 AND player_id IN ( SELECT value FROM json_each( ?13 ) ) AND +ms > ?3 ), 0 ) ) + ?11 <= ?12`;
			const evicted = JSON.stringify( gone );
			[ written ] = await db.batch( [
				db.prepare( `INSERT INTO challenge_times ( challenge_id, player_id, ms, passes, vehicle, run_id, visit, owner, created_at, first_at, handle, ghost )
					SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9, ?10, CASE WHEN ${ room } THEN 1 + ?14 ELSE 0 END
					FROM challenges c WHERE c.id = ?1 AND c.final_at IS NULL AND c.replaced_at IS NULL
					ON CONFLICT ( challenge_id, player_id ) DO UPDATE SET ms = excluded.ms, passes = excluded.passes, vehicle = excluded.vehicle, run_id = excluded.run_id,
					visit = excluded.visit, owner = MAX( challenge_times.owner, excluded.owner ), created_at = excluded.created_at, handle = COALESCE( challenge_times.handle, excluded.handle ),
					ghost = excluded.ghost
					WHERE excluded.ms < challenge_times.ms` )
					.bind( challengeId, id, ms, JSON.stringify( passes ), vehicle, run, visit.id, owner, now, handle, ghost.length, budget, evicted, ms >= PLAUSIBLE * least ? 1 : 0 ),
				// The slower ones let go to make room for it (only when makeRoom chose some, and it's kept):
				// their times say they've none now.
				...gone.length ? [ db.prepare( `UPDATE challenge_times SET ghost = 0 WHERE challenge_id = ?1 AND player_id IN ( SELECT player_id FROM challenge_ghosts WHERE ${ others } ) AND ${ keeps }` )
					.bind( challengeId, id, run, evicted, ms ) ] : [],
				// The challenge's count of drivers (a new player on the board, not the owner) and of its
				// ghosts' room, in one write: the old best's ghost's room given back, and those let go, and
				// this one's taken if it's kept.
				db.prepare( `UPDATE challenges SET drivers = drivers + ?6, ghost_bytes = MAX( 0, ghost_bytes - COALESCE( ( SELECT bytes FROM challenge_ghosts WHERE ${ mine } ), 0 )
					- CASE WHEN ${ keeps } THEN COALESCE( ( SELECT SUM( bytes ) FROM challenge_ghosts WHERE ${ others } ), 0 ) ELSE 0 END ) + CASE WHEN ${ keeps } THEN ?7 ELSE 0 END
					WHERE id = ?1 AND ${ taken } AND ( ?6 > 0 OR ${ keeps } OR EXISTS ( SELECT 1 FROM challenge_ghosts WHERE ${ mine } ) )` )
					.bind( challengeId, id, run, evicted, ms, was || owner ? 0 : 1, ghost.length ),
				// Then the old best's ghost, and those let go, deleted, and this one's written.
				db.prepare( `DELETE FROM challenge_ghosts WHERE ${ mine } AND ${ taken }` ).bind( challengeId, id, run ),
				...gone.length ? [ db.prepare( `DELETE FROM challenge_ghosts WHERE ${ others } AND ${ keeps }` ).bind( challengeId, id, run, evicted, ms ) ] : [],
				db.prepare( `INSERT INTO challenge_ghosts ( challenge_id, player_id, run_id, ms, passes, vehicle, look, ghost, bytes, least_ms, created_at ) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11
					WHERE ${ keeps }
					ON CONFLICT ( challenge_id, player_id ) DO NOTHING` )
					.bind( challengeId, id, run, ms, JSON.stringify( passes ), vehicle, JSON.stringify( look ), ghost, ghost.length, least, now ),
			] );

		} catch ( err ) {

			// Another player's run's id (challenge_times_run): the page makes each from 12 random bytes,
			// so it's been copied, perhaps from a link to that run. The batch is one transaction, so
			// nothing of it was written.
			if ( /UNIQUE constraint failed: challenge_times\.challenge_id, challenge_times\.run_id/.test( err?.message ) ) throw new HttpError( 400, 'Bad request', { reason: 'run' } );
			throw err;

		}

		if ( ! written.meta.changes ) throw new HttpError( 403, 'That challenge is over', { reason: 'challenge' } );
		// A player's first time on a challenge: the challenges-finished achievements their times have
		// reached now (achievements.js). Nothing going wrong in it turns the time's answer into an error.
		if ( ! was ) await finishedQuery( db, id, now ).run().catch( err => console.error( 'Achievements', err?.name, err?.message ) );
		// So the player, and anyone asking here, sees it straight away (in this one of Cloudflare's
		// places; elsewhere within CHALLENGE_CACHE s). Nothing going wrong in it turns the best that's
		// now kept into an error.
		await forgetTime( context, challengeId, id, handle ).catch( err => console.error( 'Challenge caches', err?.name, err?.message ) );

	}

	// A flying course's week (its prize race, COURSE_PRIZES): this run as the player's best of the
	// week it was posted in, if it is (whether or not it's their all-time best), while the course is
	// open. Nothing going wrong in it turns the time's answer into an error.
	const course = periodKind( row.period ) === COURSE_PERIOD;
	if ( course ) {

		await db.prepare( `INSERT INTO course_week_times ( challenge_id, week, player_id, ms, owner, created_at )
			SELECT ?1, ?2, ?3, ?4, ?5, ?6 FROM challenges c WHERE c.id = ?1 AND c.final_at IS NULL AND c.replaced_at IS NULL
			ON CONFLICT ( challenge_id, week, player_id ) DO UPDATE SET ms = excluded.ms, created_at = excluded.created_at, owner = MAX( course_week_times.owner, excluded.owner )
			WHERE excluded.ms < course_week_times.ms` ).bind( challengeId, periodOf( 'week', now ).key, id, ms, owner, now ).run()
			.catch( err => console.error( 'Course week', err?.name, err?.message ) );

	}

	const answer = { ...await answerTime( context, db, challengeId, id, isNewBest, miss ), ...course ? { week: await weekStanding( db, challengeId, id, now, env ).catch( () => null ) } : {} };
	// A new best's answer kept for the same run posted again (above).
	if ( isNewBest ) await keepAnswer( answerKey( url, challengeId, id, run ), answer, REPOST );
	return json( answer );

}

// The kind of board a challenge's row is, as the admin page's leaderboard finishes are kept by: a
// course's own key ('course:golden-gate', and any later course, whatever its world), else its world
// ('earth' for the Earth's gate drives, 'moon', 'mars' and so on for the other worlds' hoop runs).
export function boardKind( row ) {

	return periodKind( row.period ) === COURSE_PERIOD ? row.period : row.world;

}

// The players whose ghosts are let go on challenge `row` (its row, as read) to make room for a new
// best of `ms` by `player` whose ghost takes `more` characters more than their old one's: none while
// there's room; else the slowest kept, slower than `ms`, slowest first, till there would be (at
// most EVICT_LOOK of them, a read of as many rows, only while the challenge's ghosts are full). If
// even all those wouldn't make room, none: the new best is the one kept without its ghost. (Its
// count is as read; the writes check it again, so a post between can only mean this one's ghost
// isn't kept.)
async function makeRoom( db, row, player, ms, more, budget ) {

	let over = ( row.ghost_bytes ?? 0 ) + more - budget;
	if ( over <= 0 ) return [];
	const { results } = await db.prepare( `SELECT player_id, bytes FROM challenge_ghosts WHERE challenge_id = ? AND ms > ? AND player_id != ? ORDER BY ms DESC, created_at DESC LIMIT ${ EVICT_LOOK }` )
		.bind( row.id, ms, player ).all();
	const gone = [];
	for ( const kept of results ) {

		if ( over <= 0 ) break;
		gone.push( kept.player_id );
		over -= kept.bytes;

	}

	return over <= 0 ? gone : [];

}

// postTime's answer, for `player` on challenge `id`: their best, its rank, the board's count and
// top, and whether `isNewBest`. The rank is found in the board's order kept in Cloudflare's cache
// (boardOrders: read from D1 only when this place has none, which `miss` holds); a new best is put
// into it there (placeIn) and it's kept again for the rest of the time it was first kept for, so a
// new best reads its own row and the top five, not the board's thousand again, and the order kept
// is never more than ORDER_KEPT behind D1 (the bests posted in Cloudflare's other places).
async function answerTime( context, db, id, player, isNewBest, miss ) {

	const [ standing, top ] = await db.batch( [
		db.prepare( 'SELECT t.ms, t.owner, t.created_at, t.run_id, t.handle, c.drivers FROM challenge_times t JOIN challenges c ON c.id = t.challenge_id WHERE t.challenge_id = ? AND t.player_id = ?' ).bind( id, player ),
		topQuery( db, context.env, id, FINISH_TOP ),
	] );
	const mine = standing.results[ 0 ];
	const kept = ( await boardOrders( context, db, [ id ], miss ) ).get( id );
	let { order } = kept;
	if ( isNewBest && ! mine.owner ) {

		order = placeIn( order, mine, player );
		const left = ORDER_KEPT - Math.ceil( ( context.now - kept.at ) / 1000 );
		if ( left > 0 ) await keepOrder( context.url, id, order, left, kept.at );

	}

	return {
		ms: mine.ms, rank: rankIn( order, mine, player ), total: mine.drivers, isNewBest, top: rowsOf( top.results ),
		run: mine.run_id, handle: mine.handle,
		...( mine.owner ? { owner: true } : {} ),
	};

}

// A time's `answer` kept in Cloudflare's cache under `key` (answerKey) for `ms` more, for the same
// run posted again; nothing going wrong in it turns the time's answer into an error.
async function keepAnswer( key, answer, ms ) {

	const seconds = Math.ceil( ms / 1000 );
	if ( seconds > 0 ) await caches.default.put( key, json( answer, 200, { 'Cache-Control': `public, max-age=${ seconds }` } ) ).catch( err => console.error( 'Challenge caches', err?.name, err?.message ) );

}

// The cached rows a new best on challenge `id` by `player` changes: its board, the player's own row
// there and a link to their time (by its `handle`), at once (its order is kept, the new best put
// into it: answerTime); and the list's tops
// and the player's rows on the live ones, with their ids this instance knows (or, if it doesn't just
// now, in the background: finding them may mean fixing a new period's, which is no part of a
// time's answer). (The ghost of the run it replaces stays in the cache by that run as it was: no
// link or board names it now.)
async function forgetTime( context, id, player, handle ) {

	const { url, ctx } = context;
	const lists = rows => {

		const ids = rows.map( row => row.id );
		return [ listKey( url, ids ), mineKey( url, ids, player ) ];

	};
	const known = liveKnown( context.env, context.now );
	await Promise.all( [ boardKey( url, id ), boardKey( url, id, player ), linkKey( url, id, handle ), ...known ? lists( known ) : [] ].map( key => caches.default.delete( key ) ) );
	if ( ! known ) await later( ctx, liveChallenges( context ).then( rows => Promise.all( lists( rows ).map( key => caches.default.delete( key ) ) ) ), 'Challenge caches' );

}

// `work` left to finish after the answer has gone (ctx.waitUntil, as the visits' counts are), its
// failure logged, never the answer's; awaited where there's no ctx.
function later( ctx, work, what ) {

	const done = work.catch( err => console.error( what, err?.name, err?.message ) );
	if ( ctx?.waitUntil ) ctx.waitUntil( done );
	else return done;

}

// GET /api/admin/challenges, to an account in ADMIN_EMAILS (adminAccount: 401, 403, 429 past
// ADMIN_LOOKS): { now, current: [ CHALLENGE + { source, total, top } ], upcoming: [ { period, key,
// world, kind, place, region, lat, lon, source, startsAt } ], picks: [ the owner's picks for the
// live periods and every one after, however far ahead, soonest first: { period, world, kind, place,
// region, lat, lon, heading, startsAt } ], approved: [ { world, cell, name, region, lat, lon } ],
// featured: { earth: [ PLACE ], moon: [ PLACE ], mars: [ PLACE ] }, busy: { earth: [ part 1's top
// places that aren't featured ], moon: [...], mars: [...] } }, upcoming the next period of each
// kind on each world as it would be fixed (the owner's pick, or the rotation's, clear of what's
// fixed now).
export async function adminChallenges( context ) {

	await adminAccount( context );
	return adminAnswer( context );

}

// The admin page's answer (adminChallenges'), the account already checked.
async function adminAnswer( context ) {

	const { env, now } = context;
	const db = database( env );
	const rows = await liveChallenges( context );
	const ids = rows.map( row => row.id );
	const current = periodsAt( now, liveKinds( env ) );
	// The picks from each kind's live period on (keys of a kind sort as their periods do, and each
	// kind's are below '<kind>:9', 'week:9' and 'month:9'): ranges of challenge_picks' key.
	const [ picks, places, counts, ...tops ] = await db.batch( [
		db.prepare( `SELECT * FROM challenge_picks WHERE ${ current.map( ( period, i ) => `( period >= ?${ i + 1 } AND period < '${ period.kind }:9' )` ).join( ' OR ' ) } LIMIT 2000` )
			.bind( ...current.map( period => period.key ) ),
		db.prepare( 'SELECT * FROM challenge_places ORDER BY world, created_at' ),
		db.prepare( `SELECT id, drivers FROM challenges WHERE id IN ( ${ ids.map( () => '?' ).join( ', ' ) } )` ).bind( ...ids ),
		...ids.map( challenge => topQuery( db, env, challenge, LIST_TOP ) ),
	] );
	const drivers = new Map( counts.results.map( row => [ row.id, row.drivers ] ) );
	const approved = places.results;
	// The next of each as liveChallenges would fix them now: the longest first (the month, the week,
	// then the day), each clear of what's fixed and of those worked out before it here (a next week's
	// pick of yours that a Monday's day must keep clear of, as it will when they're fixed together).
	const upcoming = [];
	const fixed = [ ...rows ];
	for ( const period of [ ...current ].reverse().map( nextPeriod ) ) {

		for ( const world of onWorlds( env, period ) ) {

			const pick = picks.results.find( p => p.period === period.key && p.world === world );
			const chosen = pick ? pickedPlace( pick ) : await rotationPick( env, period, world, approved, fixed );
			const { name, region, lat, lon } = chosen.place;
			fixed.push( { period: period.key, world, place: name, starts_at: period.starts, ends_at: period.ends, pin: { name, lat, lon } } );
			upcoming.push( { period: period.kind, key: period.key, world, kind: chosen.kind, place: name, region, lat, lon, source: chosen.source, startsAt: period.starts } );

		}

	}

	upcoming.sort( ( a, b ) => PERIODS.indexOf( a.period ) - PERIODS.indexOf( b.period ) || WORLDS.indexOf( a.world ) - WORLDS.indexOf( b.world ) );

	return json( {
		now,
		current: rows.map( ( row, i ) => ( { ...challengeOf( row ), source: row.source, total: drivers.get( row.id ) ?? 0, top: rowsOf( tops[ i ].results ) } ) ),
		upcoming,
		picks: picks.results.map( pick => ( { pick, starts: parsePeriod( pick.period )?.starts ?? 0 } ) ).sort( ( a, b ) => a.starts - b.starts || PERIODS.indexOf( periodKind( a.pick.period ) ) - PERIODS.indexOf( periodKind( b.pick.period ) ) || WORLDS.indexOf( a.pick.world ) - WORLDS.indexOf( b.pick.world ) )
			.map( ( { pick, starts } ) => ( { period: pick.period, world: pick.world, kind: pick.kind, place: pick.place, region: pick.region, lat: pick.lat, lon: pick.lon, heading: pick.heading, startsAt: starts } ) ),
		approved: approved.map( place => ( { world: place.world, cell: `${ place.world }:${ place.cell_row }:${ place.cell_column }`, name: place.name, region: place.region, lat: place.lat, lon: place.lon } ) ),
		featured: Object.fromEntries( WORLDS.map( world => [ world, FEATURED[ world ].map( ( { id, name, region, lat, lon } ) => ( { id, name, region, lat, lon } ) ) ] ) ),
		busy: await busyPlaces( context, db ),
	} );

}

// POST /api/admin/challenges, to an account in ADMIN_EMAILS, from the admin page (the same-origin
// and JSON checks every change has, index.js):
//   { action: 'pick', period, world, kind, place: { featured: id } | { cell } | { name, region, lat,
//     lon, heading }, live }: that period's challenge on that world (today's, this week's or this
//     month's, or one ahead, up to AHEAD days), a featured place, an approved or busy drop-in place
//     (its cell) or coordinates and a name. The live one, once anyone has a time on it, only with
//     live: true (else 409 { reason: 'live', drivers }): it's replaced, its board kept apart.
//   { action: 'unpick', period, world, live }: back to the rotation's. A live one the rotation chose
//     stays as it is (it's the rotation's already, whatever the rotation would choose now that the
//     places or the code have changed); a live one of the owner's is replaced by the rotation's
//     choice, as for pick.
//   { action: 'approve', world, cell } and { action: 'unapprove', world, cell }: a busy drop-in
//     place in the rotation, or out of it.
// Answers as GET does, with what changed.
export async function adminChange( context ) {

	const { request, env, now } = context;
	await adminAccount( context );
	const db = database( env );
	const body = await readJson( request, 2048 );
	if ( ! isObject( body ) || ! WORLDS.includes( body.world ) ) throw bad();
	const { action, world } = body;
	if ( action === 'approve' || action === 'unapprove' ) {

		const cell = checkCell( body.cell );
		if ( ! cell || cell.world !== world ) throw bad();
		if ( action === 'unapprove' ) await db.prepare( 'DELETE FROM challenge_places WHERE world = ? AND cell_row = ? AND cell_column = ?' ).bind( world, cell.row, cell.column ).run();
		else {

			const { lat, lon } = cellMiddle( world, cell.row, cell.column );
			const named = nameCell( world, lat, lon, await townsFor( env, context.url ) );
			const added = await db.prepare( `INSERT INTO challenge_places ( world, cell_row, cell_column, name, region, lat, lon, created_at ) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8
				WHERE ( SELECT COUNT(*) FROM challenge_places WHERE world = ?1 ) < ?9 ON CONFLICT DO NOTHING` ).bind( world, cell.row, cell.column, named.name, named.region, lat, lon, now, APPROVED ).run();
			if ( ! added.meta.changes && ! await db.prepare( 'SELECT 1 FROM challenge_places WHERE world = ? AND cell_row = ? AND cell_column = ?' ).bind( world, cell.row, cell.column ).first() ) {

				throw new HttpError( 409, `At most ${ APPROVED } places a world`, { reason: 'full' } );

			}

		}

		return adminAnswer( context );

	}

	if ( action !== 'pick' && action !== 'unpick' ) throw bad();
	const period = parsePeriod( body.period );
	// (A day's is a period still, for the daily boards from before, but none is made by default.)
	if ( ! period || ! kindsOn( context.env, world ).includes( period.kind ) || period.ends <= now || period.starts > now + AHEAD * DAY ) throw bad();
	const pick = action === 'pick' ? await checkPick( context, db, body ) : null;
	const isLive = period.starts <= now;
	// The live one, and those live beside it and the one before (for the rotation's choice, clear of
	// them, if it's back to the rotation).
	const before = periodOf( period.kind, period.starts - 1 );
	const keys = [ ...periodsAt( now, liveKinds( context.env ) ).map( p => p.key ), before.key ];
	const around = isLive ? ( await db.prepare( `SELECT * FROM challenges WHERE period IN ( ${ marks( keys ) } ) AND world = ? AND replaced_at IS NULL` ).bind( ...keys, world ).all() ).results : [];
	const fixed = around.find( row => row.period === period.key ) ?? null;
	const writes = pick
		? [ db.prepare( `INSERT INTO challenge_picks ( period, world, kind, place, region, lat, lon, heading, created_at ) VALUES ( ?, ?, ?, ?, ?, ?, ?, ?, ? )
			ON CONFLICT ( period, world ) DO UPDATE SET kind = excluded.kind, place = excluded.place, region = excluded.region, lat = excluded.lat, lon = excluded.lon,
			heading = excluded.heading, created_at = excluded.created_at` ).bind( period.key, world, pick.kind, pick.name, pick.region, pick.lat, pick.lon, pick.heading ?? null, now ) ]
		: [ db.prepare( 'DELETE FROM challenge_picks WHERE period = ? AND world = ?' ).bind( period.key, world ) ];
	if ( fixed && ! pick && fixed.source === 'rotation' ) {

		// Back to the rotation on a live one the rotation chose: it's the rotation's already, so it
		// stays as it is, its board going on, whatever the rotation would choose now (an approval since
		// reshuffles its order). Only a pick for it, if there was one, goes.
		await db.batch( writes );
		return adminAnswer( context );

	}

	if ( fixed ) {

		// What it would be now: the pick, or the rotation's (clear of the others live and the one
		// before, as they're fixed).
		const approved = ( await db.prepare( 'SELECT * FROM challenge_places' ).all() ).results;
		const chosen = pick ? { place: pick, kind: pick.kind, source: 'owner' } : await rotationPick( env, period, world, approved, around );
		const made = await challengeFor( env, period, world, chosen, now );
		if ( made.kind === fixed.kind && made.place === fixed.place && made.region === fixed.region && made.route === fixed.route ) {

			// The same challenge as the live one (a pick of the place and kind it already is, or back to
			// the rotation on one of the owner's that the rotation would choose as it is): nothing to
			// replace, so its board goes on, with no warning; only whose it's said to be changes.
			await db.batch( [ ...writes, db.prepare( 'UPDATE challenges SET source = ? WHERE id = ?' ).bind( made.source, fixed.id ) ] );
			live = null;
			return adminAnswer( context );

		}

		if ( fixed.drivers > 0 && body.live !== true ) {

			throw new HttpError( 409, 'That challenge is live: changing it starts a new board', { reason: 'live', drivers: fixed.drivers } );

		}

		// The live one replaced: kept, with its board (finished now: its final places written), and
		// the new one fixed from the pick (or the rotation) as the period's first ask would.
		await db.batch( [
			...writes,
			db.prepare( 'UPDATE challenges SET replaced_at = ? WHERE id = ? AND replaced_at IS NULL' ).bind( now, fixed.id ),
			...finishQueries( db, fixed.id, now ),
			insertQuery( db, made ),
		] );
		live = null;

	} else await db.batch( writes );

	return adminAnswer( context );

}

// --- the live challenges ---

// The live challenges' rows (the day's, the week's and the month's on the Earth, then the Moon,
// Mars, Vesta and Ceres: WORLDS' order), fixed in D1 the first time each is asked for in its period (from the
// owner's pick, or the rotation's), kept LIVE_KEPT ms in this Worker instance. Those to fix are
// fixed a world at a time (WORLDS' order), each world's the longest first (the month, the week,
// then the day), each of the rotation's clear of those fixed already, those fixed here included,
// and of the periods before (read with the owner's picks): so whatever chose them, and whatever has
// changed since (the approved places, this code), the three live on a world are three places and
// none is the one before's. No more than checkedMost of them checked on their ground a request:
// past those, the rest of those checked (each world's in the same order, so its day's is never
// fixed before its week's) are left for the next ask, which fixes them as this one would have,
// while those that aren't checked (the Earth's) are fixed as ever; and this one answers with those
// fixed so far (kept as live only once every world's two are there, allThere; till then
// listChallenges' answer says `more`, and the page asks again for the rest, challenges.js). A
// world at a time, so a world's two come together: the Moon's are all fixed in a period's first
// ask, as they always were, and the other worlds' in the asks after (a month starting on a Monday,
// twelve to check, in four). Challenges whose period ended at least
// GRACE ago are given their final places as this goes (finishEnded), in the background: it's no
// part of the answer, so it can neither slow one nor turn one into an error.
export async function liveChallenges( context ) {

	const { env, now } = context;
	const known = liveKnown( env, now );
	if ( known ) return known;
	const periods = periodsAt( now, liveKinds( env ) );
	const keys = periods.map( period => period.key ).join( ',' );
	const db = database( env );
	// (The flying courses' rows with the periods': FLIGHT_COURSES, each fixed once and live for good.)
	const asked = [ ...periods.map( period => period.key ), ...coursesOn( env ).map( courseKey ) ];
	const select = () => db.prepare( `SELECT * FROM challenges WHERE period IN ( ${ marks( asked ) } ) AND replaced_at IS NULL` ).bind( ...asked ).all();
	let rows = ( await select() ).results.filter( row => liveRow( env, row ) );
	const courses = coursesOn( env ).filter( course => ! rows.some( row => row.period === courseKey( course ) ) );
	if ( courses.length ) {

		await db.batch( courses.map( course => insertQuery( db, courseChallenge( course, now ) ) ) );
		rows = ( await select() ).results.filter( row => liveRow( env, row ) );

	}

	const missing = periods.flatMap( period => onWorlds( env, period ).map( world => ( { period, world } ) ) ).filter( ( { period, world } ) => ! rows.some( row => row.period === period.key && row.world === world ) );
	if ( missing.length ) {

		const [ picks, places, before ] = await db.batch( [
			db.prepare( `SELECT * FROM challenge_picks WHERE period IN ( ${ marks( periods ) } )` ).bind( ...periods.map( period => period.key ) ),
			db.prepare( 'SELECT * FROM challenge_places' ),
			db.prepare( `SELECT * FROM challenges WHERE period IN ( ${ marks( periods ) } ) AND replaced_at IS NULL` ).bind( ...periods.map( period => periodOf( period.kind, period.starts - 1 ).key ) ),
		] );
		const fixed = [ ...rows, ...before.results ];
		const made = [];
		let checked = 0;
		missing.sort( ( a, b ) => WORLDS.indexOf( a.world ) - WORLDS.indexOf( b.world ) || PERIODS.indexOf( b.period.kind ) - PERIODS.indexOf( a.period.kind ) );
		for ( const { period, world } of missing ) {

			// (Once past the most, every checked one after is past it too: none of a world's is fixed
			// out of its order. The rotation keeps clear of its own world's alone, so the others' going
			// ahead changes nothing of it. Past the most, a world with ground isn't even looked at: its
			// heights aren't loaded for routes this ask won't lay out, as setting them is no free work.)
			if ( GROUNDS[ world ] && checked >= checkedMost( env ) ) continue;
			if ( await groundCheck( env, world ) ) checked ++;
			const pick = picks.results.find( p => p.period === period.key && p.world === world );
			const challenge = await challengeFor( env, period, world, pick ? pickedPlace( pick ) : await rotationPick( env, period, world, places.results, fixed ), now );
			made.push( challenge );
			fixed.push( { period: challenge.period, world, kind: challenge.kind, place: challenge.place, route: challenge.route, starts_at: challenge.startsAt, ends_at: challenge.endsAt } );

		}

		// (Two instances fixing the same period at once: the first one's row stays, and both read it.)
		if ( made.length ) await db.batch( made.map( challenge => insertQuery( db, challenge ) ) );
		rows = ( await select() ).results.filter( row => liveRow( env, row ) );

	}

	await later( context.ctx, finishEnded( db, now ), 'Finishing challenges' );
	await later( context.ctx, payCourses( db, rows, now ), 'Paying course prizes' );
	rows.sort( ( a, b ) => WORLDS.indexOf( a.world ) - WORLDS.indexOf( b.world ) || periodOrder( a.period ) - periodOrder( b.period ) );
	if ( allThere( env, periods, rows ) ) live = { keys, at: now, rows };
	return rows;

}

// Whether `rows` has every world's challenge for each of `periods` (by period and world: not a
// count, which a row of a world no longer in WORLDS would make up).
function allThere( env, periods, rows ) {

	return periods.every( period => onWorlds( env, period ).every( world => rows.some( row => row.period === period.key && row.world === world ) ) )
		&& coursesOn( env ).every( course => rows.some( row => row.period === courseKey( course ) ) );

}

// The worlds with a challenge for `period` (its kind one they have: kindsOn, a world of hoop runs a
// month's alone by default), and whether `row` is one of those (a week's fixed on the Moon before its
// weeks went is no longer live).
function onWorlds( env, period ) {

	return WORLDS.filter( world => kindsOn( env, world ).includes( period.kind ) );

}

function liveRow( env, row ) {

	if ( periodKind( row.period ) === COURSE_PERIOD ) return coursesOn( env ).includes( courseOf( row.period ) );
	return kindsOn( env, row.world ).includes( periodKind( row.period ) );

}

// The flying courses live (FLIGHT_COURSES): every one, or none with the FLIGHT_COURSES setting
// "off" (their rows and boards kept in D1, only no longer listed; a time for one still taken while
// its row is open, as for any challenge).
export function coursesOn( env ) {

	return String( env?.FLIGHT_COURSES ?? '' ).trim().toLowerCase() === 'off' ? [] : FLIGHT_COURSES;

}

// Where a period's challenges come in a world's list: the shortest period first, its flying courses
// after them all.
function periodOrder( key ) {

	const kind = periodKind( key );
	return kind === COURSE_PERIOD ? PERIODS.length : PERIODS.indexOf( kind );

}

// The live challenges' rows as this instance has them for `now`, or null when it hasn't (none
// yet, from another period, or older than LIVE_KEPT).
function liveKnown( env, now ) {

	const keys = periodsAt( now, liveKinds( env ) ).map( period => period.key ).join( ',' );
	return live?.keys === keys && now >= live.at && now - live.at < LIVE_KEPT ? live.rows : null;

}

// A challenge to fix for `period` on `world`, chosen as `chosen` ({ place, kind, source }): its row's
// values, with its route laid out from the period's own random numbers.
export async function challengeFor( env, period, world, { place, kind, source }, now ) {

	const random = randomFrom( await seed( env, `route:${ period.key }:${ world }:${ kind }:${ place.lat },${ place.lon }` ) );
	const route = makeRoute( { kind, size: period.kind, world, place }, random, await groundCheck( env, world ) );
	return { period: period.key, world, kind, place: place.name, region: place.region ?? '', route: JSON.stringify( route ), source, startsAt: period.starts, endsAt: period.ends, createdAt: now };

}

// The plane a challenge of `kind` is flown with (migration 0025): 2, the new handling, for a hoop run
// (src/plane-flight.js), whose boards started afresh with it; 1 for the rest.
export function handlingFor( kind ) {

	return kind === 'hoops' ? 2 : 1;

}

export function insertQuery( db, c ) {

	return db.prepare( `INSERT INTO challenges ( period, world, kind, place, region, route, source, starts_at, ends_at, created_at, handling ) VALUES ( ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? ) ON CONFLICT DO NOTHING` )
		.bind( c.period, c.world, c.kind, c.place, c.region, c.route, c.source, c.startsAt, c.endsAt, c.createdAt, handlingFor( c.kind ) );

}

// The rotation's choice for `period` on `world`: { place, kind, source: 'rotation' }. It goes round
// the places (the featured ones and `approved`, challenge_places' rows) in an order shuffled afresh
// each time round, by HMACs of the round and each place with the Worker's derived key, one a period
// (its own place, the next in the order): so every instance agrees, and each place comes about once
// a round. Two rules on top. The three live on a world are three places: a period never takes the
// place of a longer period it's in (a day its week's or its month's; a week the month it starts in
// or the one it ends in), nor of a period of another kind fixed live beside it. And no place comes
// twice in a row: a period never takes the period before's place. One whose own place is ruled out
// steps aside to the place half a round on in the order, or the first free one after that, never
// the next or the last in the order (the periods either side's own places).
//
// Those periods' places are as `fixed` has them (challenges' rows: what D1 has fixed, by whoever
// chose them and whatever the places were then), and as the rotation would choose them where it
// hasn't one (a period not yet fixed, or without `fixed`, as the rules' tests and its own working
// back ask). Every instance reads the same rows, so it still agrees. Without `fixed` it's kept in
// this instance, as working back asks for the same periods again and again.
export async function rotationPick( env, period, world, approved, fixed = null ) {

	const places = candidates( world, approved );
	if ( fixed ) return rotate( env, period, world, approved, places, fixed );
	// (Kept for this instance: a day's asks for its week's and month's, and the admin page for ten.)
	const key = `${ env.TURNSTILE_SECRET }:${ period.key }:${ world }:${ places.map( place => place.id ).join( ',' ) }`;
	if ( ! picked.has( key ) ) {

		if ( picked.size >= 256 ) picked.clear();
		picked.set( key, rotate( env, period, world, approved, places, [] ).catch( err => {

			picked.delete( key );
			throw err;

		} ) );

	}

	return picked.get( key );

}

// The period before's pick is only worked out where it could be this one's own place: at a round's
// start (a new order, whose first may be the last round's last), and where this one steps aside
// anyway. Anywhere else it's the order's last place, or a step aside, which is never to the next
// place in the order: neither is this one's. So working back goes on only through periods that each
// start a round or step aside, and as a round's own places are all different, only a few of a
// round's periods can step aside (those whose own place is one of the few the longer periods over
// them took): it always ends within a round, a few periods back at most.
//
// With `fixed`, the places fixed live beside it and the one before are always kept clear of: they
// may be anything (an owner's pick, a place since unapproved, a pick from a list since changed).
async function rotate( env, period, world, approved, places, fixed ) {

	const before = periodOf( period.kind, period.starts - 1 );
	const near = fixed.filter( row => row.world === world && row.period !== period.key && ( row.period === before.key
		|| ( periodKind( row.period ) !== period.kind && row.starts_at < period.ends && row.ends_at > period.starts ) ) );
	const shunned = near.map( pinOf );
	const known = new Set( near.map( row => row.period ) );
	const longer = period.kind === 'day' ? [ periodOf( 'week', period.starts ), periodOf( 'month', period.starts ) ]
		: period.kind === 'week' ? [ periodOf( 'month', period.starts ), periodOf( 'month', period.ends - 1 ) ] : [];
	for ( const over of longer ) if ( ! known.has( over.key ) ) shunned.push( ( await rotationPick( env, over, world, approved ) ).place );
	const avoided = place => shunned.some( other => samePlace( world, place, other ) );
	const count = places.length;
	const index = periodIndex( period );
	const round = Math.floor( index / count );
	const order = await orderOf( env, period.kind, world, round, places );
	let at = index % count;
	if ( index > 0 && ! known.has( before.key ) && ( at === 0 || avoided( order[ at ] ) ) ) shunned.push( ( await rotationPick( env, before, world, approved ) ).place );
	if ( avoided( order[ at ] ) ) {

		const half = Math.floor( count / 2 );
		for ( let k = 0; k < count; k ++ ) {

			const next = ( at + half + k ) % count;
			if ( ! avoided( order[ next ] ) && Math.abs( next - at ) > 1 ) {

				at = next;
				break;

			}

		}

	}

	const kind = kindFor( period.kind, randomFrom( await seed( env, `kind:${ period.key }:${ world }` ) )(), world );
	return { place: order[ at ], kind, source: 'rotation' };

}

// `places` in the order of `round` of `kind`'s periods on `world`: sorted by an HMAC of the round and
// each place's id. (Kept for this instance: a round's periods all ask for it.)
function orderOf( env, kind, world, round, places ) {

	const key = `${ env.TURNSTILE_SECRET }:${ kind }:${ world }:${ round }:${ places.map( place => place.id ).join( ',' ) }`;
	if ( ! orders.has( key ) ) {

		if ( orders.size >= 64 ) orders.clear();
		orders.set( key, Promise.all( places.map( place => seed( env, `order:${ kind }:${ world }:${ round }:${ place.id }` ).then( hex ) ) ).then( tags => places
			.map( ( place, i ) => [ tags[ i ], place ] ).sort( ( a, b ) => a[ 0 ] < b[ 0 ] ? - 1 : a[ 0 ] > b[ 0 ] ? 1 : 0 ).map( ( [ , place ] ) => place ) ).catch( err => {

			orders.delete( key );
			throw err;

		} ) );

	}

	return orders.get( key );

}

// Whether places `a` and `b` ({ id?, name, lat, lon }) on `world` are one to the rotation's rules:
// by their ids, where both are the rotation's own; else by their names, or pins within NEAR m.
function samePlace( world, a, b ) {

	if ( a.id !== undefined && b.id !== undefined ) return a.id === b.id;
	return a.name === b.name || metresOn( world, a.lat, a.lon, b.lat, b.lon ) < NEAR;

}

// A fixed challenge's place ({ name, lat, lon }): its name, and its pin, where a sprint and
// collectibles start and where a landmark's drive ends. (One the admin page has worked out but not
// fixed has its pin as it is.)
function pinOf( row ) {

	if ( row.pin ) return row.pin;
	const route = JSON.parse( row.route );
	const [ lat, lon ] = row.kind === 'landmark' ? route.points[ 0 ] : [ route.start.lat, route.start.lon ];
	return { name: row.place, lat, lon };

}

// The places the rotation goes round on `world`: the featured ones, then the approved drop-in places.
function candidates( world, approved ) {

	return [
		...FEATURED[ world ],
		...approved.filter( place => place.world === world ).map( place => ( { id: `cell:${ place.world }:${ place.cell_row }:${ place.cell_column }`, name: place.name, region: place.region, lat: place.lat, lon: place.lon } ) ),
	];

}

// An owner's pick (challenge_picks' row) as rotationPick's choice is.
function pickedPlace( pick ) {

	return { place: { name: pick.place, region: pick.region, lat: pick.lat, lon: pick.lon, ...( pick.heading === null ? {} : { heading: pick.heading } ) }, kind: pick.kind, source: 'owner' };

}

// What an admin's pick says: { kind, name, region, lat, lon, heading }, or a 400.
async function checkPick( context, db, body ) {

	const { world, kind, place } = body;
	if ( ! KINDS.includes( kind ) || ! isObject( place ) ) throw bad();
	// (A hoop run only where the plane's course is laid out: HOOP_WORLDS, whose SHAPES have one.)
	if ( kind === 'hoops' && ! HOOP_WORLDS.includes( world ) ) throw bad();
	if ( typeof place.featured === 'string' ) {

		const found = FEATURED[ world ].find( p => p.id === place.featured );
		if ( ! found ) throw bad();
		return { kind, name: found.name, region: found.region, lat: found.lat, lon: found.lon, heading: found.heading };

	}

	if ( typeof place.cell === 'string' ) {

		const cell = checkCell( place.cell );
		if ( ! cell || cell.world !== world ) throw bad();
		const { lat, lon } = cellMiddle( world, cell.row, cell.column );
		const approved = await db.prepare( 'SELECT name, region FROM challenge_places WHERE world = ? AND cell_row = ? AND cell_column = ?' ).bind( world, cell.row, cell.column ).first();
		const named = approved ?? nameCell( world, lat, lon, await townsFor( context.env, context.url ) );
		return { kind, name: named.name, region: named.region ?? '', lat, lon };

	}

	const name = cleanPlace( place.name );
	const region = place.region === undefined || place.region === '' ? '' : cleanPlace( place.region );
	const { lat, lon, heading } = place;
	if ( ! name || region === null || ! Number.isFinite( lat ) || ! Number.isFinite( lon ) || Math.abs( lat ) > 89.9 || Math.abs( lon ) > 180 ) throw bad();
	if ( heading !== undefined && heading !== null && ! ( Number.isFinite( heading ) && heading >= 0 && heading < 360 ) ) throw bad();
	return { kind, name, region, lat: round6( lat ), lon: round6( lon ), ...( Number.isFinite( heading ) ? { heading } : {} ) };

}

// Challenges over at least GRACE ago and not yet given their final places: their final_rank written
// into each player's time (1 the fastest, the owner's left out), and final_at. One indexed look
// (challenges_unfinished) when there are none.
// A SQL list's question marks, one for each of `list`.
function marks( list ) {

	return list.map( () => '?' ).join( ', ' );

}

async function finishEnded( db, now ) {

	const ended = ( await db.prepare( 'SELECT id FROM challenges WHERE final_at IS NULL AND ends_at <= ? LIMIT 12' ).bind( now - GRACE ).all() ).results;
	if ( ended.length ) await db.batch( ended.flatMap( row => finishQueries( db, row.id, now ) ) );

}

// --- a flying course's week ---

// The flying courses' weeks over (the last WEEKS_PAID, so one no list was asked for in is still
// paid), their prizes paid (COURSE_PRIZES): the top ten of each by its best times in it, the
// owner's left out, a row each in course_prizes. Written once (their key; a week already paid is
// left as it was): no time can be posted into a week that's over, so its order never changes after.
// Not before GRACE after the week's end, so a post in flight then is in it.
const WEEKS_PAID = 2;
async function payCourses( db, rows, now ) {

	const courses = rows.filter( row => periodKind( row.period ) === COURSE_PERIOD );
	if ( ! courses.length ) return;
	const weeks = [];
	let week = periodOf( 'week', now );
	for ( let i = 0; i < WEEKS_PAID; i ++ ) {

		week = periodOf( 'week', week.starts - 1 );
		if ( week.ends + GRACE <= now ) weeks.push( week );

	}

	const coins = `CASE place ${ COURSE_PRIZES.map( ( c, i ) => `WHEN ${ i + 1 } THEN ${ c }` ).join( ' ' ) } ELSE 0 END`;
	const queries = courses.flatMap( row => weeks.filter( w => w.ends > row.starts_at ).map( w => db.prepare( `INSERT INTO course_prizes ( challenge_id, week, player_id, rank, coins, ms, created_at )
		SELECT ?1, ?2, player_id, place, ${ coins }, ms, ?3 FROM (
			SELECT player_id, ms, ROW_NUMBER() OVER ( ORDER BY ms, created_at, player_id ) AS place FROM course_week_times WHERE challenge_id = ?1 AND week = ?2 AND owner = 0
		) WHERE place <= ?4 AND NOT EXISTS ( SELECT 1 FROM course_prizes WHERE challenge_id = ?1 AND week = ?2 )
		ON CONFLICT DO NOTHING` ).bind( row.id, w.key, now, COURSE_PRIZES.length ) ) );
	if ( queries.length ) await db.batch( queries );

}

// The week's race on course `id` at `now`: { key, endsAt, total, top (its first LIST_TOP, as a board's
// rows), prizes } and, for `player`, me ({ ms, rank } or null) and their last prize on it (won:
// { week, rank, coins } or null).
async function weekStanding( db, id, player, now, env = null ) {

	const week = periodOf( 'week', now );
	const [ top, total, mine, won ] = await db.batch( [
		db.prepare( `SELECT p.name, w.ms, w.created_at, ${ xpOf( 'p' ) } AS xp, p.title, ${ hasPass( 'p.account_id', '?3' ) } AS supporter FROM course_week_times w JOIN players p ON p.id = w.player_id
			WHERE w.challenge_id = ?1 AND w.week = ?2 AND w.owner = 0 ORDER BY w.ms, w.created_at, w.player_id LIMIT ${ LIST_TOP }` ).bind( id, week.key, supporterEmails( env ) ),
		db.prepare( 'SELECT COUNT(*) AS n FROM course_week_times WHERE challenge_id = ? AND week = ? AND owner = 0' ).bind( id, week.key ),
		db.prepare( `SELECT w.ms, w.owner, ( SELECT COUNT(*) FROM course_week_times o WHERE o.challenge_id = w.challenge_id AND o.week = w.week AND o.owner = 0
			AND ( o.ms < w.ms OR ( o.ms = w.ms AND ( o.created_at < w.created_at OR ( o.created_at = w.created_at AND o.player_id < w.player_id ) ) ) ) ) + 1 AS rank
			FROM course_week_times w WHERE w.challenge_id = ? AND w.week = ? AND w.player_id = ?` ).bind( id, week.key, player ?? '' ),
		db.prepare( 'SELECT week, rank, coins FROM course_prizes WHERE challenge_id = ? AND player_id = ? ORDER BY week DESC LIMIT 1' ).bind( id, player ?? '' ),
	] );
	const me = mine.results[ 0 ];
	return {
		key: week.key, endsAt: week.ends, total: total.results[ 0 ]?.n ?? 0, prizes: COURSE_PRIZES,
		top: top.results.map( ( row, i ) => entryOf( { ...row, vehicle: null, run_id: null }, i ) ),
		me: me ? { ms: me.ms, rank: me.rank, ...me.owner ? { owner: true } : {} } : null,
		won: won.results[ 0 ] ?? null,
	};

}

function finishQueries( db, id, now ) {

	return [
		db.prepare( `UPDATE challenge_times SET final_rank = ranked.place, ghost = 0 FROM (
			SELECT player_id, ROW_NUMBER() OVER ( ORDER BY ms, created_at, player_id ) AS place FROM challenge_times WHERE challenge_id = ?1 AND owner = 0
		) AS ranked WHERE challenge_times.challenge_id = ?1 AND challenge_times.player_id = ranked.player_id` ).bind( id ),
		// The placings those final places reach (achievements.js), from them alone.
		placingQuery( db, id, now ),
		db.prepare( 'UPDATE challenges SET final_at = ? WHERE id = ? AND final_at IS NULL' ).bind( now, id ),
		// Its ghosts: nothing races a finished challenge (a link to one shows its board instead).
		db.prepare( 'DELETE FROM challenge_ghosts WHERE challenge_id = ?' ).bind( id ),
		db.prepare( 'UPDATE challenges SET ghost_bytes = 0 WHERE id = ?' ).bind( id ),
	];

}

// --- boards ---

// The top `most` on challenge `id`'s board (the owner's runs left out), fastest first, with what a
// row shows, and whether it's one to race (raced: its ghost kept, its time PLAUSIBLE, as the time's
// own row says: rowsOf), so no ghost's row is read for it.
function topQuery( db, env, id, most ) {

	return db.prepare( `SELECT p.name, t.ms, t.vehicle, t.created_at, t.run_id, ${ hasPass( 'p.account_id', '?3' ) } AS supporter, ${ xpOf( 'p' ) } AS xp, p.title, t.ghost = 2 AS raced
		FROM challenge_times t JOIN players p ON p.id = t.player_id
		WHERE t.challenge_id = ?1 AND t.owner = 0 ORDER BY t.ms, t.created_at, t.player_id LIMIT ?2` ).bind( id, most, supporterEmails( env ) );

}

// The quickest time on challenge `id` with a ghost to race (its ghost kept, its time PLAUSIBLE; the
// owner's left out), as a board's row shows it with its run: what a newcomer races by default (the
// list's race), however many quicker times have no ghost kept or are made up. One row of the index
// that holds only those (challenge_times_raced), and its player's.
function raceQuery( db, env, id ) {

	return db.prepare( `SELECT p.name, t.ms, t.vehicle, t.created_at, t.run_id, ${ hasPass( 'p.account_id', '?2' ) } AS supporter, ${ xpOf( 'p' ) } AS xp, p.title
		FROM challenge_times t INDEXED BY challenge_times_raced JOIN players p ON p.id = t.player_id
		WHERE t.challenge_id = ?1 AND t.ghost = 2 AND t.owner = 0 ORDER BY t.ms, t.created_at, t.player_id LIMIT 1` ).bind( id, supporterEmails( env ) );

}

// A board's rows (topQuery's) as the page shows them (entryOf), the run handed out on the first
// one to race alone (raced: its ghost kept, its time no quicker than PLAUSIBLE allows): the ghost a
// newcomer races by default, and its row's Race. Every ghost handed out is a path someone could post
// again a little quicker (docs/world-drive.md, "What it can't stop"), so a board doesn't hand out
// twenty of them; and a time quicker than the game could plausibly be driven (a made-up one at the
// top) isn't the one every newcomer races.
function rowsOf( rows ) {

	const raced = rows.findIndex( row => row.raced );
	return rows.map( ( row, i ) => entryOf( { ...row, run_id: i === raced ? row.run_id : null }, i ) );

}

// The player's best and rank on each of the challenges `ids` ({ [ id ]: { ms, rank, owner? } }),
// kept as the boards are: their rows by their keys (ten at most), each rank found in its board's
// order (boardOrders), so a look costs the same few rows read however far down the boards they are,
// and however many players are asked as in turn.
async function myStanding( context, db, ids, player, miss ) {

	const key = mineKey( context.url, ids, player );
	const kept = await caches.default.match( key );
	if ( kept ) return kept.json();
	await miss();
	const rows = ( await db.prepare( `SELECT challenge_id, ms, owner, created_at, run_id, handle FROM challenge_times WHERE player_id = ? AND challenge_id IN ( ${ ids.map( () => '?' ).join( ', ' ) } )` )
		.bind( player, ...ids ).all() ).results;
	const orders = await boardOrders( context, db, rows.map( row => row.challenge_id ), miss );
	// With the best's run (its ghost, to race) and its handle as kept with it (a link to it, to share).
	const mine = Object.fromEntries( rows.map( row => [ row.challenge_id, {
		ms: row.ms, rank: rankIn( orders.get( row.challenge_id ).order, row, player ), run: row.run_id, handle: row.handle ?? null, ...( row.owner ? { owner: true } : {} ),
	} ] ) );
	await caches.default.put( key, json( mine, 200, { 'Cache-Control': `public, max-age=${ CHALLENGE_CACHE }` } ) );
	return mine;

}

// The order of each of the boards `ids`: its first RANK_MOST times as [ ms, created_at, player ],
// quickest first (the same time: who set it first), the owner's left out, as a Map by id of { order,
// at } (at: when it was read from D1). From Cloudflare's cache; those it hasn't, read from the
// board's index in one batch (as many rows as the board has, RANK_MOST at most: orderQuery) and kept
// `seconds`. So a board is read whole at most once each ORDER_KEPT in a place, whoever asks (a new
// best there is put into the order kept: answerTime), rather than a count of the rows ahead for each
// player looked at.
async function boardOrders( context, db, ids, miss, seconds = ORDER_KEPT ) {

	const { url, now } = context;
	const orders = new Map();
	const kept = await Promise.all( ids.map( id => caches.default.match( orderKey( url, id ) ) ) );
	for ( const [ i, res ] of kept.entries() ) if ( res ) orders.set( ids[ i ], await res.json() );
	const missing = ids.filter( id => ! orders.has( id ) );
	if ( ! missing.length ) return orders;
	await miss();
	const read = await db.batch( missing.map( id => orderQuery( db, id ) ) );
	await Promise.all( missing.map( ( id, i ) => {

		const order = orderFrom( read[ i ].results );
		orders.set( id, { order, at: now } );
		return keepOrder( url, id, order, seconds, now );

	} ) );
	return orders;

}

// A board's order from D1: its first RANK_MOST rows by the board's index (challenge_times_board, its
// key ending in the player's id), which covers the query, so it reads those rows and no more.
function orderQuery( db, id ) {

	return db.prepare( `SELECT ms, created_at, player_id FROM challenge_times WHERE challenge_id = ? AND owner = 0 ORDER BY ms, created_at, player_id LIMIT ${ RANK_MOST }` ).bind( id );

}

function orderFrom( rows ) {

	return rows.map( row => [ row.ms, row.created_at, row.player_id ] );

}

// Board `id`'s `order`, read from D1 `at`, kept in Cloudflare's cache for `seconds`; nothing going
// wrong in it turns an answer into an error.
function keepOrder( url, id, order, seconds, at ) {

	return caches.default.put( orderKey( url, id ), json( { order, at }, 200, { 'Cache-Control': `public, max-age=${ seconds }` } ) ).catch( err => console.error( 'Challenge caches', err?.name, err?.message ) );

}

// A board's `order` with `player`'s new best ({ ms, created_at }) in its place: their old one
// taken out, the new one put where it goes, and the RANK_MOST first kept (one past them stays out,
// as it would read from D1). A new order; the same if it's already there.
export function placeIn( order, { ms, created_at: at }, player ) {

	const rest = order.filter( entry => entry[ 2 ] !== player );
	const place = ahead( rest, ms, at, player );
	if ( place >= RANK_MOST ) return rest;
	rest.splice( place, 0, [ ms, at, player ] );
	return rest.slice( 0, RANK_MOST );

}

// How many times in a board's `order` are ahead of `player`'s time of `ms` set `at`: quicker, or
// the same set earlier, or at the same moment by a player whose id sorts first; found by halving.
function ahead( order, ms, at, player ) {

	let low = 0;
	let high = order.length;
	while ( low < high ) {

		const middle = ( low + high ) >> 1;
		const [ theirs, set, who ] = order[ middle ];
		if ( theirs < ms || ( theirs === ms && ( set < at || ( set === at && who < player ) ) ) ) low = middle + 1;
		else high = middle;

	}

	return low;

}

// The rank of `player`'s time ({ ms, created_at }) in a board's `order`: one more than the times
// ahead of it (quicker, or the same set earlier, or at the same moment by a player whose id sorts
// first), found by halving. Their own time in the order (as it was when it was read: only a better
// one has replaced it since, which is never ahead of it) isn't counted. An order of RANK_MOST times
// all ahead says RANK_MOST + 1 (the page's "1000+"). The owner's time (kept out of the order) gets
// the rank it would have.
export function rankIn( order, { ms, created_at: at }, player ) {

	const low = ahead( order, ms, at, player );
	const own = order.findIndex( entry => entry[ 2 ] === player );
	return Math.min( own >= 0 && own < low ? low - 1 : low, RANK_MOST ) + 1;

}

// A board's row (the `i`th of one) or a time as the page shows it: the name, the time, the ride,
// the day it was set, the player's level and title as they are now, supporter only for a supporter;
// and the run's id, which its ghost is fetched by (12 random bytes the page chose, which say
// nothing of who), only where it's raced: a board's one to race (rowsOf leaves the others' out), a
// player's own and a link's.
function entryOf( row, i ) {

	const shown = { name: row.name, ms: row.ms, vehicle: row.vehicle, date: dateOf( row.created_at ), ...standingOf( row.xp, row.title ), ...( row.run_id ? { run: row.run_id } : {} ) };
	if ( Number.isInteger( i ) ) shown.rank = i + 1;
	else if ( row.rank ) shown.rank = row.rank;
	return row.supporter ? { ...shown, supporter: true } : shown;

}

// A challenge's row as the page has it.
function challengeOf( row ) {

	return {
		id: row.id, period: periodKind( row.period ), key: row.period, world: row.world, kind: row.kind,
		place: row.place, region: row.region, route: JSON.parse( row.route ), startsAt: row.starts_at, endsAt: row.ends_at,
	};

}

function periodKind( key ) {

	return key.slice( 0, key.indexOf( ':' ) );

}

// Where the list's tops for the challenges `ids`, a board, and a player's own rows are kept in the
// cache.
function listKey( url, ids ) {

	return new Request( `${ url.origin }/api/challenges/list?ids=${ ids.join( ',' ) }` );

}

function mineKey( url, ids, player ) {

	return new Request( `${ url.origin }/api/challenges/list?ids=${ ids.join( ',' ) }&player=${ player }` );

}

function boardKey( url, challenge, player = '' ) {

	return new Request( `${ url.origin }/api/challenges/board?challenge=${ challenge }${ player ? `&player=${ player }` : '' }` );

}

// Where a board's order (boardOrders) is kept.
function orderKey( url, challenge ) {

	return new Request( `${ url.origin }/api/challenges/order?challenge=${ challenge }` );

}

// Where a link's answer (linkData) and a run's ghost (challengeGhost) are kept.
function linkKey( url, challenge, vs ) {

	return new Request( `${ url.origin }/api/challenges/link?challenge=${ challenge }${ vs ? `&vs=${ vs }` : '' }` );

}

function ghostKey( url, challenge, run ) {

	return new Request( `${ url.origin }/api/challenges/ghost?challenge=${ challenge }&run=${ run }` );

}

// The handle of `player`'s time on `challenge`: the first 12 bytes of an HMAC of both with the
// challenges' derived key (seed), as base64url. What a link names a time by: the same for that
// player's best on that challenge however often it's bettered, unmade by anyone without the
// Worker's secret, and nothing of who (the player's id is half of their credentials, and in a link
// would let anyone look them up on every board).
export async function handleOf( env, challenge, player ) {

	return base64url( ( await seed( env, `handle:${ challenge }:${ player }` ) ).slice( 0, 12 ) );

}

// Where a time's answer is kept for the same run posted again (postTime).
function answerKey( url, challenge, player, run ) {

	return new Request( `${ url.origin }/api/challenges/time?challenge=${ challenge }&player=${ player }&run=${ run }` );

}

// The player asked about (?id=), or null; a 400 if it isn't one.
function askedPlayer( url ) {

	const id = url.searchParams.get( 'id' );
	if ( id !== null && ! PLAYER_ID.test( id ) ) throw bad();
	return id;

}

// CHALLENGE_LOOKS (Cloudflare's rate limiter: no Durable Object request) for the lists, the boards
// and the times posted: a burst of them (a script) is turned away before it reads anything. Each
// address (an IPv6 one by its /48) is counted by lookKey, never as itself. Returns the request's
// miss(): CHALLENGE_MISSES asked, once, the first time a list or a board finds something it needs
// missing from Cloudflare's cache and is to read D1 (a board's rows, the list's tops, a player's
// own, a board's order), and a 429 past it; a page's own looks (the list as it opens, a board or
// two, the list again after a time) are a few a minute, and those the cache has cost nothing.
async function looks( { env, request, now } ) {

	const key = env.CHALLENGE_LOOKS || env.CHALLENGE_MISSES ? await lookKey( env, request, now ) : null;
	if ( env.CHALLENGE_LOOKS && ! ( await env.CHALLENGE_LOOKS.limit( { key } ) ).success ) throw tooMany();
	let asked = null;
	return () => asked ??= ( async () => {

		if ( env.CHALLENGE_MISSES && ! ( await env.CHALLENGE_MISSES.limit( { key } ) ).success ) throw tooMany();

	} )();

}

function tooMany() {

	return new HttpError( 429, 'Too many. Try again in a minute', { retryAfter: 60 }, { 'Retry-After': '60' } );

}

// The key CHALLENGE_LOOKS and CHALLENGE_MISSES count an address by: an HMAC of the day and the
// address with the challenges' derived key (seed), so no address is handed to the rate limiter as it
// is, and tomorrow's key for it is another (as DriveLimits counts by a hash with the day's salt,
// without asking it for the salt: that would be a Durable Object request a look). An IPv6 address by
// its /48 (dropins.js's VISITOR_PREFIX): a /48, which a free tunnel broker hands out, holds 65,536
// /64s, each of which would otherwise have limits of its own.
export async function lookKey( env, request, now ) {

	return hex( await seed( env, `look:${ dateOf( now ) }:${ addressOf( request, VISITOR_PREFIX ) }` ) ).slice( 0, 32 );

}

// --- the admin page's busy places ---

// Part 1's top places over the last BUSY_DAYS on each world that aren't featured ones (topPlaces), for
// the owner to choose from or approve, with each one's cell: kept BUSY_KEPT ms in this instance.
async function busyPlaces( context, db ) {

	const { env, url, now } = context;
	if ( busy && now >= busy.at && now - busy.at < BUSY_KEPT ) return busy.places;
	const from = dateOf( now - ( BUSY_DAYS - 1 ) * DAY );
	const to = dateOf( now );
	const towns = await townsFor( env, url );
	const places = {};
	for ( const world of WORLDS ) {

		const top = await topPlaces( db, { world, from, to, most: 25 }, towns );
		places[ world ] = top.filter( place => ! place.featured ).map( place => ( { name: place.name, region: place.region, lat: place.lat, lon: place.lon, n: place.n, days: place.days, cell: cellOf( world, place.lat, place.lon ) } ) );

	}

	busy = { at: now, places };
	return places;

}

// --- the ground of the worlds made in the page ---

// A check of a route's faults on `world` for makeRoute, on its own heights (GROUNDS', fetched from
// the site's files once per Worker instance), or null for a world without them (the Earth) or if
// they can't be had just now (the route is laid out unchecked, as the Earth's are).
async function groundCheck( env, world ) {

	const ground = GROUNDS[ world ];
	if ( ! ground ) return null;
	if ( ! ground.hasHeights() ) {

		loading[ world ] ??= ( async () => {

			try {

				const res = await env.ASSETS?.fetch( new Request( `${ SITE }${ WORLD_DATA[ world ].heights.url }` ) );
				if ( res?.ok ) ground.setHeights( new Int16Array( await res.arrayBuffer() ) );

			} catch ( err ) {

				console.error( `${ WORLD_DATA[ world ].name } heights`, err?.name, err?.message );

			}

		} )();
		await loading[ world ];
		loading[ world ] = null;

	}

	return ground.hasHeights() ? ( route, kind, enough ) => routeFaults( world, route, kind, enough ) : null;

}

// A route of `kind`'s faults on `world` (one of GROUNDS'): POINT_FAULTS for each of its points (and
// its start) on ground sloping SLOPE degrees or more, and one for each steep stretch along its legs
// in their order (legFaultsOn: a sprint's from the start through its gates, a landmark's from the
// start to it; collectibles are taken in any order, so theirs aren't known). The place itself (a
// sprint's or collectibles' start, a landmark's goal) is where it is, the same in every one laid
// out, so it isn't counted: no faults means nothing that could be better, and makeRoute stops
// there. Counting stops once it reaches `enough` (makeRoute's best so far: a route with as many is
// no better), so a try that's no better costs only as much of its legs as it takes to tell.
export function routeFaults( world, route, kind, enough = Infinity ) {

	const points = [ [ route.start.lat, route.start.lon ], ...route.points ];
	const own = kind === 'landmark' ? 1 : 0;
	let faults = points.filter( ( point, i ) => i !== own && steepOn( world, ...point ) ).length * POINT_FAULTS;
	// (Collectibles are taken in any order; a hoop run's plane flies over what's between its hoops.)
	if ( kind === 'collect' || kind === 'hoops' ) return faults;
	for ( let i = 1; i < points.length && faults < enough; i ++ ) faults += legFaultsOn( world, ...points[ i - 1 ], ...points[ i ], enough - faults );
	return faults;

}

// How many stretches of LEG_REACH m along the straight line from ( lat, lon ) to ( toLat, toLon ) on
// `world` rise or fall SLOPE degrees or more (a crater's wall, or a mountain's side, on the way):
// heights every LEG_STEP m, craters under DETAIL m left out, each steep stretch counted once (the
// next looked at from its end). Counted from the start, up to `enough` at most (the heights past
// where it got to aren't read). With `enough` 1 it's only whether there's any, which is the same
// looked for from either end: from the far one, where a landmark's own crater wall or mountainside
// is, so a leg that crosses one is told in a few reads.
export function legFaultsOn( world, lat, lon, toLat, toLon, enough = Infinity ) {

	const length = metresOn( world, lat, lon, toLat, toLon );
	const steps = Math.ceil( length / LEG_STEP );
	if ( steps < 1 || enough < 1 ) return 0;
	const bearing = bearingTo( world, lat, lon, toLat, toLon );
	const step = length / steps;
	const heights = [];
	const { heightAt } = GROUNDS[ world ];
	const height = i => heights[ i ] ??= heightAt( ...destination( world, lat, lon, bearing, i * step ), DETAIL );
	const across = Math.max( 1, Math.round( LEG_REACH / step ) );
	const most = Math.tan( SLOPE * Math.PI / 180 ) * across * step;
	// Whether the stretch from `i` to `j` (steps along) is steep: its rise against the way across (on
	// a world with a level spheroid, along and across what's level at `i`).
	const steep = levelled( world ) ? levelSteep( world, i => destination( world, lat, lon, bearing, i * step ), height ) : ( i, j ) => Math.abs( height( j ) - height( i ) ) >= most;
	if ( enough === 1 ) {

		for ( let i = steps - across; i >= 0; i -- ) if ( steep( i, i + across ) ) return 1;
		return 0;

	}

	let faults = 0;
	for ( let i = 0; i + across <= steps && faults < enough; i ++ ) {

		if ( ! steep( i, i + across ) ) continue;
		faults ++;
		i += across - 1;

	}

	return faults;

}

// Whether `world`'s ground at ( lat, lon ) slopes SLOPE degrees or more across ±SLOPE_REACH m
// (craters under DETAIL m left out).
export function steepOn( world, lat, lon ) {

	const { heightAt } = GROUNDS[ world ];
	const places = [ 0, 90, 180, 270 ].map( bearing => destination( world, lat, lon, bearing, SLOPE_REACH ) );
	const [ n, e, s, w ] = places.map( place => heightAt( ...place, DETAIL ) );
	if ( ! levelled( world ) ) return Math.hypot( n - s, e - w ) / ( 2 * SLOPE_REACH ) >= Math.tan( SLOPE * Math.PI / 180 );
	// Each in the level frame there (level.js): its rise north to south over how far apart they are
	// that way, and east to west the same.
	const frame = levelFrame( world, lat, lon, 0 );
	const [ pn, pe, ps, pw ] = places.map( ( place, i ) => inFrame( frame, pointOn( world, ...place, [ n, e, s, w ][ i ] ) ) );
	return Math.hypot( ( pn[ 2 ] - ps[ 2 ] ) / ( pn[ 1 ] - ps[ 1 ] ), ( pe[ 2 ] - pw[ 2 ] ) / ( pe[ 0 ] - pw[ 0 ] ) ) >= Math.tan( SLOPE * Math.PI / 180 );

}

// legFaultsOn's steepness on a world with a level spheroid: whether the stretch from step `i` to
// step `j` along a leg (`placeAt( i )` its [ lat, lon ], `height( i )` its height over the sphere)
// rises or falls SLOPE degrees or more from what's level at `i` (level.js's up there).
function levelSteep( world, placeAt, height ) {

	const tan = Math.tan( SLOPE * Math.PI / 180 );
	const [ places, points ] = [ [], [] ];
	const place = i => places[ i ] ??= placeAt( i );
	const point = i => points[ i ] ??= pointOn( world, ...place( i ), height( i ) );
	return ( i, j ) => {

		const { up } = levelFrame( world, ...place( i ) );
		const [ a, b ] = [ point( i ), point( j ) ];
		const d = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ];
		const rise = d[ 0 ] * up[ 0 ] + d[ 1 ] * up[ 1 ] + d[ 2 ] * up[ 2 ];
		const way = Math.hypot( d[ 0 ] - rise * up[ 0 ], d[ 1 ] - rise * up[ 1 ], d[ 2 ] - rise * up[ 2 ] );
		return Math.abs( rise ) >= tan * way;

	};

}

// The Moon's, as they were before Mars (the tests check the Moon's routes with them).
export function moonFaults( route, kind, enough = Infinity ) {

	return routeFaults( MOON, route, kind, enough );

}

export function legFaults( lat, lon, toLat, toLon, enough = Infinity ) {

	return legFaultsOn( MOON, lat, lon, toLat, toLon, enough );

}

export function moonSteep( lat, lon ) {

	return steepOn( MOON, lat, lon );

}

// --- the period's random numbers ---

// The HMAC-SHA256 of `text` with a key derived (HKDF) from TURNSTILE_SECRET with a label of its own:
// the same in every Worker instance, and not to be worked out without the secret.
async function seed( env, text ) {

	if ( typeof env.TURNSTILE_SECRET !== 'string' || ! env.TURNSTILE_SECRET ) throw new HttpError( 503, 'Not set up yet' );
	if ( seeding?.secret !== env.TURNSTILE_SECRET ) {

		const base = await crypto.subtle.importKey( 'raw', encoder.encode( env.TURNSTILE_SECRET ), 'HKDF', false, [ 'deriveKey' ] );
		const key = crypto.subtle.deriveKey( { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array( 0 ), info: encoder.encode( SEED_LABEL ) }, base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, [ 'sign' ] );
		seeding = { secret: env.TURNSTILE_SECRET, key };

	}

	return new Uint8Array( await crypto.subtle.sign( 'HMAC', await seeding.key, encoder.encode( text ) ) );

}

// seed's HMAC of `text`, as hex: for keys elsewhere that mustn't be worked out from what's kept
// without the Worker's secret (achievements.js's party marks).
export async function keyedHex( env, text ) {

	return hex( await seed( env, text ) );

}

function hex( bytes ) {

	return [ ...bytes ].map( b => b.toString( 16 ).padStart( 2, '0' ) ).join( '' );

}

// `text` as it can go in HTML, in an attribute's quotes or between tags.
export function escapeHtml( text ) {

	return String( text ).replace( /[&<>"']/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } )[ c ] );

}

function round6( degrees ) {

	return Math.round( degrees * 1e6 ) / 1e6;

}

function bad() {

	return new HttpError( 400, 'Bad request' );

}
