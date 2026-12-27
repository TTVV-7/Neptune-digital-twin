import { HttpError, isObject, json, readJson } from '../http.js';
import { BASE } from '../../src/drive-app/base-rules.js';
import { MATCH_SECONDS, MINI_GAMES, miniGame } from '../../src/drive-app/mini-games.js';
import { dateOf } from './boards.js';
import { PLAYER_ID, authenticate, credentials, database, takeTurn } from './players.js';
import { standingOf, xpOf } from './progress.js';
import { KEEP } from './scores.js';
import { setting } from './settings.js';
import { hasPass, supporterEmails } from './supporter.js';
import { readVisit } from './visits.js';

// The mini games' all-time boards (docs/world-drive.md, "The mini games' boards"): a row an account
// (or a player not signed in).
//
// The Moon base, the Mars colony and the Discoveries are ranked by what the Worker already keeps, so
// there's nothing to post and the boards have everyone who has played. The Ceres ball and the 2D heists
// run in the page, so its wins in a row and longest kick, and the most got away with in one run of each
// heist, are posted, and kept with the loading games' bests (loading_bests, loading_runs; `seconds` is
// the heists' alone), believable the same ways: a visit's token, bound to one player, a limit on what's
// possible, one every GAP and a day's limit a visitor.

export const GAP = 5000;
const DAILY = 300;
const TOP = 20;
// How long a board's order is kept in Cloudflare's cache (s): working it out reads every row.
export const MINI_CACHE = 120;
const POSTED = new Set( MINI_GAMES.filter( game => game.most ).map( game => game.id ) );
// (A run no longer than this, s: nobody's away from the police all day.)
const LONGEST = 6 * 3600;

// The account a player's rows count for, as the colony's owner is written: 'a:…' or 'p:…'.
const OWNER = p => `CASE WHEN ${ p }.account_id IS NULL THEN 'p:' || ${ p }.id ELSE 'a:' || ${ p }.account_id END`;

// SQL for a game's [ { owner, score, at } ].
function source( game ) {

	if ( game === 'moon-base' ) {

		const items = BASE.map( item => `'${ item.id }'` ).join( ',' );
		return `SELECT ${ OWNER( 'p' ) } AS owner, SUM( b.coins ) AS score, MAX( b.at ) AS at FROM coin_buys b JOIN players p ON p.id = b.player_id WHERE b.item IN ( ${ items } ) GROUP BY 1`;

	}
	if ( game === 'mars-colony' ) return `SELECT owner, CAST( json_extract( state, '$.spent' ) AS INTEGER ) AS score, updated_at AS at FROM colonies WHERE json_valid( state )`;
	if ( game === 'finds' ) return `SELECT ${ OWNER( 'p' ) } AS owner, MAX( json_array_length( p.tallies, '$.finds' ) ) AS score, MAX( p.progress_at ) AS at FROM players p WHERE json_valid( p.tallies ) GROUP BY 1`;
	return `SELECT ${ OWNER( 'p' ) } AS owner, MAX( b.score ) AS score, MIN( b.created_at ) AS at FROM loading_bests b JOIN players p ON p.id = b.player_id WHERE b.game = '${ game }' GROUP BY 1`;

}

// Everyone on a game's board, best first (the same score: whoever got there first): [ [ owner,
// score, at ] ]. An owner with no player to name (deleted, or a colony left behind by signing in)
// isn't on it.
async function order( db, game ) {

	const { results } = await db.prepare( `SELECT s.owner, s.score, s.at FROM ( ${ source( game ) } ) s WHERE s.score > 0 AND (
			( substr( s.owner, 1, 2 ) = 'p:' AND EXISTS ( SELECT 1 FROM players q WHERE q.id = substr( s.owner, 3 ) AND q.account_id IS NULL ) )
			OR ( substr( s.owner, 1, 2 ) = 'a:' AND EXISTS ( SELECT 1 FROM players q WHERE q.account_id = CAST( substr( s.owner, 3 ) AS INTEGER ) ) ) )
		ORDER BY s.score DESC, s.at, s.owner` ).all();
	return results.map( row => [ row.owner, row.score, row.at ] );

}

// The name an owner goes by: their player with the most XP.
function named( db, owner, emails ) {

	const [ column, key ] = owner.startsWith( 'a:' ) ? [ 'account_id', Number( owner.slice( 2 ) ) ] : [ 'id', owner.slice( 2 ) ];
	return db.prepare( `SELECT p.name, p.title, ${ xpOf( 'p' ) } AS xp, ${ hasPass( 'p.account_id', '?1' ) } AS supporter
		FROM players p WHERE p.${ column } = ?2 ORDER BY p.xp DESC, p.created_at, p.id LIMIT 1` ).bind( emails, key );

}

// GET /api/mini-board?game=&id=: { game, total, rows: [ { rank, name, score, date, level, title,
// supporter? } ], me: ROW | null }.
export async function miniBoard( { env, url, now } ) {

	const db = database( env );
	const game = url.searchParams.get( 'game' );
	const id = url.searchParams.get( 'id' );
	if ( ! miniGame( game ) || ( id !== null && ! PLAYER_ID.test( id ) ) ) throw bad();

	const key = orderKey( url, game );
	const cached = await caches.default.match( key );
	let all;
	if ( cached ) all = await cached.json();
	else {

		all = await order( db, game );
		await caches.default.put( key, json( all, 200, { 'Cache-Control': `public, max-age=${ MINI_CACHE }` } ) );

	}

	const mine = id ? await db.prepare( `SELECT ${ OWNER( 'p' ) } AS owner FROM players p WHERE p.id = ?` ).bind( id ).first() : null;
	const at = mine ? all.findIndex( row => row[ 0 ] === mine.owner ) : - 1;
	const shown = all.slice( 0, TOP ).map( ( row, i ) => i );
	if ( at >= TOP ) shown.push( at );
	const emails = supporterEmails( env, now );
	const names = shown.length ? await db.batch( shown.map( i => named( db, all[ i ][ 0 ], emails ) ) ) : [];
	const rows = shown.map( ( i, k ) => {

		const who = names[ k ].results[ 0 ];
		const [ , score, when ] = all[ i ];
		return who ? { rank: i + 1, name: who.name, score, date: when ? dateOf( when ) : null, ...standingOf( who.xp, who.title ), ...who.supporter ? { supporter: true } : {} } : null;

	} );
	const me = at < 0 ? null : rows[ shown.indexOf( at ) ];
	return json( { game, total: all.length, rows: rows.slice( 0, Math.min( TOP, all.length ) ).filter( Boolean ), me } );

}

// POST /api/mini-board { id, secret, visit, game, score, seconds }: a Ceres ball best, or a heist's
// (seconds: how long the run took). { game, best, rank, total, isNewBest }.
export async function postMini( { request, env, url, now, limits } ) {

	const db = database( env );
	const body = await readJson( request, 1024 );
	if ( ! isObject( body ) ) throw bad();
	const { id, secret } = credentials( body );
	const { game, score } = body;
	if ( ! POSTED.has( game ) || ! Number.isSafeInteger( score ) || score < 1 || score > miniGame( game ).most ) throw bad();
	const { possible } = miniGame( game );
	if ( possible && ! ( Number.isFinite( body.seconds ) && body.seconds > 0 && body.seconds <= LONGEST && score <= possible( body.seconds ) ) ) throw bad();
	const seconds = possible ? Math.round( body.seconds * 10 ) / 10 : 0;

	const visit = await readVisit( env, body.visit, now );
	if ( ! visit ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	// (A streak is this page's matches in a row: no more than the visit has had time for.)
	if ( game === 'ball-streak' && score > ( now - visit.issuedAt ) / 1000 / MATCH_SECONDS + 1 ) throw bad();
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

	await takeTurn( limits, request, 'mini', now, setting( env.MINI_PER_VISITOR_DAILY, DAILY ) );

	const [ logged ] = await db.batch( [
		db.prepare( `INSERT INTO loading_runs ( game, player_id, score, seconds, visit, created_at ) SELECT ?1, ?2, ?3, ?6, ?4, ?5
			WHERE NOT EXISTS ( SELECT 1 FROM loading_bests WHERE game = ?1 AND player_id = ?2 AND score >= ?3 )` ).bind( game, id, score, visit.id, now, seconds ),
		db.prepare( `INSERT INTO loading_bests ( game, player_id, score, seconds, created_at, posted_at ) VALUES ( ?1, ?2, ?3, ?5, ?4, ?4 )
			ON CONFLICT ( game, player_id ) DO UPDATE SET posted_at = excluded.posted_at,
				created_at = CASE WHEN excluded.score > score THEN excluded.created_at ELSE created_at END,
				seconds = CASE WHEN excluded.score > score THEN excluded.seconds ELSE seconds END,
				score = MAX( score, excluded.score )` ).bind( game, id, score, now, seconds ),
		db.prepare( 'DELETE FROM loading_runs WHERE created_at < ?' ).bind( now - KEEP ),
	] );
	const isNewBest = logged.meta.changes > 0;
	if ( isNewBest ) await caches.default.delete( orderKey( url, game ) );
	const all = await order( db, game );
	const mine = await db.prepare( `SELECT ${ OWNER( 'p' ) } AS owner FROM players p WHERE p.id = ?` ).bind( id ).first();
	const at = all.findIndex( row => row[ 0 ] === mine?.owner );
	return json( { game, best: at < 0 ? score : all[ at ][ 1 ], rank: at < 0 ? null : at + 1, total: all.length, isNewBest } );

}

function orderKey( url, game ) {

	return new Request( `${ url.origin }/api/mini-board/order?game=${ game }` );

}

function bad() {

	return new HttpError( 400, 'Bad request' );

}
