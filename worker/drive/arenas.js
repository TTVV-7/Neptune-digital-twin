import { HttpError, isObject, json, readJson } from '../http.js';
import { ARENAS, ARENA_IDS, MAX_SECONDS, arenaOf, leastSeconds, mostPerSecond, trackOf } from '../../src/drive-app/arena-rules.js';
import { checkRide } from './achievements.js';
import { dateOf } from './boards.js';
import { PLAYER_ID, authenticate, credentials, database, takeTurn } from './players.js';
import { standingOf, xpOf } from './progress.js';
import { MAX_SCORE, RATE, VEHICLES } from './scores.js';
import { setting } from './settings.js';
import { hasPass, supporterEmails } from './supporter.js';
import { readVisit } from './visits.js';

// Planet courses (docs/world-drive.md, "Planet courses"; src/drive-app/arena-rules.js): the drift and
// jump courses on other worlds, scored on style, each with an all-time board of every player's best.
//
// The page reports its own score, as the leaderboard's (scores.js), so the Worker can't know it's
// honest; it makes cheating costly and keeps the boards believable the same ways:
// - a score comes with a visit token (a visit that passed Turnstile, in the last few hours), bound
//   to one player (the visits table, shared with scores.js: the first to post with it has it);
// - the run took no less than its track at the fastest the game goes (leastSeconds) and no more
//   than MAX_SECONDS, nor longer than the visit has lasted; it went through every gate; and its
//   score is no more than three times the most the course can give a second of it (mostPerSecond),
//   a whole number of tens, with a ride the game offers (a construction ride only with its
//   achievement);
// - one score every ARENA_GAP per player, ARENAS_PER_VISITOR_DAILY a day per visitor.
// What gets through anyway, the owner deletes (from arena_bests; arena_runs keeps every post). The
// owner's own runs are logged (arena_runs.owner) but never put on a board.

export const ARENA_GAP = 10 * 1000;
const ARENAS_DAILY = 300;
const SLACK = 30;
const TOP = 20;
const LIST_TOP = 3;

// POST /api/arena { id, secret, visit, course, score, seconds, gates, vehicle }: a run of a planet
// course finished. { best, rank, total, isNewBest }.
export async function postArena( { request, env, now, limits } ) {

	const db = database( env );
	const body = await readJson( request, 2048 );
	if ( ! isObject( body ) ) throw bad();
	const { id, secret } = credentials( body );
	const arena = arenaOf( body.course );
	if ( ! arena ) throw bad();
	const { score, seconds, gates, vehicle } = body;
	if ( ! Number.isSafeInteger( score ) || score < 10 || score > MAX_SCORE || score % 10 !== 0 ) throw bad();
	if ( typeof seconds !== 'number' || ! ( seconds >= leastSeconds( arena ) ) || seconds > MAX_SECONDS ) throw bad();
	if ( gates !== trackOf( arena ).gates.length ) throw bad();
	if ( typeof vehicle !== 'string' || ! VEHICLES.has( vehicle ) ) throw bad();
	if ( score > mostPerSecond( arena, RATE ) * seconds ) throw bad();

	const visit = await readVisit( env, body.visit, now );
	if ( ! visit ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	if ( seconds > ( now - visit.issuedAt ) / 1000 + SLACK ) throw bad();

	await authenticate( db, id, secret );
	const [ , bound ] = await db.batch( [
		db.prepare( 'INSERT INTO visits ( id, player_id, expires_at ) VALUES ( ?, ?, ? ) ON CONFLICT ( id ) DO NOTHING' ).bind( visit.id, id, visit.expiresAt ),
		db.prepare( 'SELECT player_id FROM visits WHERE id = ?' ).bind( visit.id ),
	] );
	if ( bound.results[ 0 ]?.player_id !== id ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );

	// One every ARENA_GAP: the player's last post, from the log.
	const last = await db.prepare( 'SELECT MAX( created_at ) AS at FROM arena_runs WHERE player_id = ?' ).bind( id ).first();
	if ( last?.at && now - last.at < ARENA_GAP ) {

		const retryAfter = Math.max( 1, Math.ceil( ( last.at + ARENA_GAP - now ) / 1000 ) );
		throw new HttpError( 429, 'Too many scores. Try again in a moment', { retryAfter }, { 'Retry-After': String( retryAfter ) } );

	}
	await takeTurn( limits, request, 'arena', now, setting( env.ARENAS_PER_VISITOR_DAILY, ARENAS_DAILY ) );
	await checkRide( db, id, vehicle );

	const rounded = Math.round( seconds * 100 ) / 100;
	// The owner's own runs (an 'o' visit) are logged but kept off the board, as the challenges' are:
	// answered with the rank the score would have.
	if ( visit.owner ) {

		await db.prepare( 'INSERT INTO arena_runs ( course, player_id, score, seconds, vehicle, visit, owner, created_at ) VALUES ( ?, ?, ?, ?, ?, ?, 1, ? )' ).bind( arena.id, id, score, rounded, vehicle, visit.id, now ).run();
		const would = await db.prepare( 'SELECT ( SELECT COUNT(*) FROM arena_bests WHERE course = ?1 AND score >= ?2 ) + 1 AS rank, ( SELECT COUNT(*) FROM arena_bests WHERE course = ?1 ) AS total' ).bind( arena.id, score ).first();
		return json( { best: score, rank: would?.rank ?? null, total: would?.total ?? 0, isNewBest: false, owner: true } );

	}
	const [ , written ] = await db.batch( [
		db.prepare( 'INSERT INTO arena_runs ( course, player_id, score, seconds, vehicle, visit, created_at ) VALUES ( ?, ?, ?, ?, ?, ?, ? )' ).bind( arena.id, id, score, rounded, vehicle, visit.id, now ),
		db.prepare( `INSERT INTO arena_bests ( course, player_id, score, seconds, vehicle, created_at ) VALUES ( ?, ?, ?, ?, ?, ? )
			ON CONFLICT ( course, player_id ) DO UPDATE SET score = excluded.score, seconds = excluded.seconds, vehicle = excluded.vehicle, created_at = excluded.created_at
			WHERE excluded.score > arena_bests.score` ).bind( arena.id, id, score, rounded, vehicle, now ),
	] );
	const standing = await db.prepare( `SELECT b.score, ( SELECT COUNT(*) FROM arena_bests o WHERE ${ ahead( 'o', 'b' ) } ) + 1 AS rank,
		( SELECT COUNT(*) FROM arena_bests WHERE course = b.course ) AS total FROM arena_bests b WHERE b.course = ? AND b.player_id = ?` ).bind( arena.id, id ).first();
	return json( { best: standing?.score ?? score, rank: standing?.rank ?? null, total: standing?.total ?? 0, isNewBest: written.meta.changes > 0 } );

}

// GET /api/arena?course=&id=: a course's board, { course, total, rows: [ ROW ], me: ROW | null }; with
// no course, every course's top LIST_TOP: { courses: [ { id, total, top: [ ROW ], me } ] }. ROW:
// { rank, name, score, seconds, vehicle, date, level, title, supporter? }.
export async function arenaBoard( { env, url, now } ) {

	const db = database( env );
	const params = url.searchParams;
	const course = params.get( 'course' );
	const id = params.get( 'id' );
	if ( id !== null && ! PLAYER_ID.test( id ) ) throw bad();
	if ( course !== null && ! ARENA_IDS.includes( course ) ) throw bad();
	const emails = supporterEmails( env, now );
	const ids = course ? [ course ] : ARENA_IDS;
	const most = course ? TOP : LIST_TOP;
	const queries = ids.flatMap( one => [
		db.prepare( `SELECT p.name, b.score, b.seconds, b.vehicle, b.created_at, ${ hasPass( 'p.account_id', '?3' ) } AS supporter, ${ xpOf( 'p' ) } AS xp, p.title
			FROM arena_bests b JOIN players p ON p.id = b.player_id WHERE b.course = ?1 ORDER BY b.score DESC, b.created_at, b.player_id LIMIT ?2` ).bind( one, most, emails ),
		db.prepare( 'SELECT COUNT(*) AS total FROM arena_bests WHERE course = ?' ).bind( one ),
		...id ? [ db.prepare( `SELECT p.name, b.score, b.seconds, b.vehicle, b.created_at, ( SELECT COUNT(*) FROM arena_bests o WHERE ${ ahead( 'o', 'b' ) } ) + 1 AS rank,
			${ hasPass( 'p.account_id', '?3' ) } AS supporter, ${ xpOf( 'p' ) } AS xp, p.title FROM arena_bests b JOIN players p ON p.id = b.player_id WHERE b.course = ?1 AND b.player_id = ?2` ).bind( one, id, emails ) ] : [],
	] );
	const results = await db.batch( queries );
	const per = id ? 3 : 2;
	const boards = ids.map( ( one, i ) => {

		const [ top, count, mine ] = results.slice( i * per, i * per + per );
		const me = mine?.results[ 0 ] ? { rank: mine.results[ 0 ].rank, ...entry( mine.results[ 0 ] ) } : null;
		return { id: one, total: Math.max( count.results[ 0 ].total, me?.rank ?? 0 ), top: top.results.map( ( row, k ) => ( { rank: k + 1, ...entry( row ) } ) ), me };

	} );
	if ( course ) {

		const [ board ] = boards;
		return json( { course, total: board.total, rows: board.top, me: board.me } );

	}
	return json( { courses: boards } );

}

function entry( row ) {

	return { name: row.name, score: row.score, seconds: row.seconds, vehicle: row.vehicle, date: dateOf( row.created_at ), ...standingOf( row.xp, row.title ), ...row.supporter ? { supporter: true } : {} };

}

// SQL for "row `o` is ahead of row `b` on b's course": a higher score, or the same one set earlier.
function ahead( o, b ) {

	return `${ o }.course = ${ b }.course AND ( ${ o }.score > ${ b }.score OR ( ${ o }.score = ${ b }.score
		AND ( ${ o }.created_at < ${ b }.created_at OR ( ${ o }.created_at = ${ b }.created_at AND ${ o }.player_id < ${ b }.player_id ) ) ) )`;

}

function bad() {

	return new HttpError( 400, 'Bad request' );

}

// (For the docs and the tests: the courses this serves.)
export const COURSES = ARENAS.map( arena => arena.id );
