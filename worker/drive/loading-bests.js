import { HttpError, isObject, json, readJson } from '../http.js';
import { LOADING_GAMES, loadingGame, runOk } from '../../src/drive-app/loading-games.js';
import { BOARD_CACHE, dateOf } from './boards.js';
import { PLAYER_ID, authenticate, credentials, database, takeTurn } from './players.js';
import { standingOf, xpOf } from './progress.js';
import { KEEP } from './scores.js';
import { setting } from './settings.js';
import { hasPass, supporterEmails } from './supporter.js';
import { readVisit } from './visits.js';

// The loading games' all-time boards (docs/world-drive.md, "The loading games"): each player's best at
// each of the little games City Drive shows while a city loads, under the same nickname and account as
// everything else.
//
// The page reports its own score, as the leaderboard's (scores.js), and it's kept believable the same
// ways: it comes with a visit's token (one that passed Turnstile), bound to one player; it's no more
// than anyone could tap in its time (loading-games.js's runOk); one a game every GAP a player, and
// LOADING_PER_VISITOR_DAILY a day a visitor. What gets through anyway, the owner deletes.
//
// (A run isn't checked against how long the visit has lasted: the game's being played before the
// visit's token is asked for, and a run from before the player had a name goes up once they have.)

export const GAP = 5000;
const DAILY = 300;
const TOP = 20;
const LIST_TOP = 5;

// POST /api/loading-best { id, secret, visit, game, score, seconds }: { game, best, rank, total,
// isNewBest }.
export async function postLoadingBest( { request, env, url, now, limits } ) {

	const db = database( env );
	const body = await readJson( request, 1024 );
	if ( ! isObject( body ) ) throw bad();
	const { id, secret } = credentials( body );
	const { game, score, seconds } = body;
	if ( typeof game !== 'string' || ! runOk( { game, score, seconds } ) ) throw bad();

	const visit = await readVisit( env, body.visit, now );
	if ( ! visit ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	await authenticate( db, id, secret );
	const [ , bound, kept ] = await db.batch( [
		db.prepare( 'INSERT INTO visits ( id, player_id, expires_at ) VALUES ( ?, ?, ? ) ON CONFLICT ( id ) DO NOTHING' ).bind( visit.id, id, visit.expiresAt ),
		db.prepare( 'SELECT player_id FROM visits WHERE id = ?' ).bind( visit.id ),
		db.prepare( 'SELECT posted_at FROM loading_bests WHERE game = ? AND player_id = ?' ).bind( game, id ),
	] );
	if ( bound.results[ 0 ]?.player_id !== id ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	const last = kept.results[ 0 ]?.posted_at ?? 0;
	if ( now - last < GAP ) {

		const retryAfter = Math.max( 1, Math.ceil( ( last + GAP - now ) / 1000 ) );
		throw new HttpError( 429, 'Too many scores. Try again in a moment', { retryAfter }, { 'Retry-After': String( retryAfter ) } );

	}

	await takeTurn( limits, request, 'loading', now, setting( env.LOADING_PER_VISITOR_DAILY, DAILY ) );

	const rounded = Math.round( seconds * 10 ) / 10;
	const [ logged ] = await db.batch( [
		// (Logged first, as it's told from the best before it.)
		db.prepare( `INSERT INTO loading_runs ( game, player_id, score, seconds, visit, created_at ) SELECT ?1, ?2, ?3, ?4, ?5, ?6
			WHERE NOT EXISTS ( SELECT 1 FROM loading_bests WHERE game = ?1 AND player_id = ?2 AND score >= ?3 )` ).bind( game, id, score, rounded, visit.id, now ),
		db.prepare( `INSERT INTO loading_bests ( game, player_id, score, seconds, created_at, posted_at ) VALUES ( ?1, ?2, ?3, ?4, ?5, ?5 )
			ON CONFLICT ( game, player_id ) DO UPDATE SET posted_at = excluded.posted_at,
				seconds = CASE WHEN excluded.score > score THEN excluded.seconds ELSE seconds END,
				created_at = CASE WHEN excluded.score > score THEN excluded.created_at ELSE created_at END,
				score = MAX( score, excluded.score )` ).bind( game, id, score, rounded, now ),
		db.prepare( 'DELETE FROM loading_runs WHERE created_at < ?' ).bind( now - KEEP ),
	] );
	const isNewBest = logged.meta.changes > 0;
	if ( isNewBest ) await Promise.all( [ game, '' ].map( which => caches.default.delete( boardKey( url, which ) ) ) );
	const standing = await db.prepare( `SELECT b.score, ${ rankOf( 'b' ) } AS rank, ( SELECT COUNT(*) FROM loading_bests WHERE game = b.game ) AS total
		FROM loading_bests b WHERE b.game = ? AND b.player_id = ?` ).bind( game, id ).first();
	return json( { game, best: standing?.score ?? score, rank: standing?.rank ?? null, total: standing?.total ?? 0, isNewBest } );

}

// GET /api/loading-best?game=&id=: a game's board, { game, total, rows: [ ROW ], me: ROW | null }; with
// no game, the top LIST_TOP of each: { games: { [ id ]: { total, top: [ ROW ], me } } }. ROW: { rank,
// name, score, date, level, title, supporter? }. The boards are kept in Cloudflare's cache for
// BOARD_CACHE s, as the leaderboard's are; `me` (with an id) is always read.
export async function loadingBoard( { env, url, now } ) {

	const db = database( env );
	const game = url.searchParams.get( 'game' );
	const id = url.searchParams.get( 'id' );
	if ( id !== null && ! PLAYER_ID.test( id ) ) throw bad();
	if ( game !== null && ! loadingGame( game ) ) throw bad();
	const emails = supporterEmails( env, now );
	const shown = `p.name, b.game, b.score, b.created_at, ${ hasPass( 'p.account_id', '?1' ) } AS supporter, ${ xpOf( 'p' ) } AS xp, p.title`;
	const ids = game ? [ game ] : LOADING_GAMES.map( one => one.id );

	const key = boardKey( url, game ?? '' );
	const cached = await caches.default.match( key );
	let boards;
	if ( cached ) boards = await cached.json();
	else {

		const results = await db.batch( ids.flatMap( one => [
			db.prepare( `SELECT ${ shown } FROM loading_bests b JOIN players p ON p.id = b.player_id WHERE b.game = ?2 ORDER BY b.score DESC, b.created_at, b.player_id LIMIT ?3` ).bind( emails, one, game ? TOP : LIST_TOP ),
			db.prepare( 'SELECT COUNT(*) AS total FROM loading_bests WHERE game = ?' ).bind( one ),
		] ) );
		boards = Object.fromEntries( ids.map( ( one, i ) => [ one, { total: results[ i * 2 + 1 ].results[ 0 ].total, top: results[ i * 2 ].results.map( ( row, k ) => ( { rank: k + 1, ...entry( row ) } ) ) } ] ) );
		await caches.default.put( key, json( boards, 200, { 'Cache-Control': `public, max-age=${ BOARD_CACHE }` } ) );

	}

	for ( const one of ids ) boards[ one ].me = null;
	if ( id ) {

		const mine = await db.prepare( `SELECT ${ shown }, ${ rankOf( 'b' ) } AS rank FROM loading_bests b JOIN players p ON p.id = b.player_id WHERE b.player_id = ?2 ${ game ? 'AND b.game = ?3' : '' }` ).bind( emails, id, ...game ? [ game ] : [] ).all();
		for ( const row of mine.results ) if ( boards[ row.game ] ) {

			boards[ row.game ].me = { rank: row.rank, ...entry( row ) };
			// (The board may be a moment older: never "#13 of 12".)
			boards[ row.game ].total = Math.max( boards[ row.game ].total, row.rank );

		}

	}

	if ( game ) return json( { game, total: boards[ game ].total, rows: boards[ game ].top, me: boards[ game ].me } );
	return json( { games: boards } );

}

function boardKey( url, game ) {

	return new Request( `${ url.origin }/api/loading-best/board?game=${ game }` );

}

function entry( row ) {

	return { name: row.name, score: row.score, date: dateOf( row.created_at ), ...standingOf( row.xp, row.title ), ...row.supporter ? { supporter: true } : {} };

}

// SQL for row `b`'s place on its game's board: a higher score is ahead, or the same one set earlier.
function rankOf( b ) {

	return `( SELECT COUNT(*) FROM loading_bests o WHERE o.game = ${ b }.game AND ( o.score > ${ b }.score OR ( o.score = ${ b }.score
		AND ( o.created_at < ${ b }.created_at OR ( o.created_at = ${ b }.created_at AND o.player_id < ${ b }.player_id ) ) ) ) ) + 1`;

}

function bad() {

	return new HttpError( 400, 'Bad request' );

}
