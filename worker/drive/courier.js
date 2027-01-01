import { HttpError, isObject, json, readJson } from '../http.js';
import { courseOf, dayOf, runOk } from '../../src/drive-app/courier/rules.js';
import { PLAYER_ID, authenticate, credentials, database, takeTurn } from './players.js';
import { setting } from './settings.js';
import { readVisit } from './visits.js';

// The daily courier race's board (docs/world-drive.md, "The daily courier race"): each rider's best time of the
// day with the line they rode, which everyone else's page plays back. Under the same nickname and account as the
// other boards, and kept believable as they are: a visit's token bound to one player, a line that could have been
// ridden (rules.js's runOk), one post every GAP and COURIER_PER_VISITOR_DAILY a day a visitor.

export const GAP = 5000;
const DAILY = 100;
const TOP = 10;
const BOARD_CACHE = 20;	// s
const DAY = 86400000;
const KEEP_DAYS = 14;
// How long after midnight a ride of the day before still goes up.
const GRACE = 15 * 60000;

// POST /api/courier { id, secret, visit, day, ms, reds, line }: { rank, total, ms, isNewBest }.
export async function postCourierRun( { request, env, url, now, limits } ) {

	const db = database( env );
	const body = await readJson( request, 12000 );
	if ( ! isObject( body ) ) throw bad();
	const { id, secret } = credentials( body );
	const { day, ms, reds, line } = body;
	if ( day !== dayOf( now ) && day !== dayOf( now - GRACE ) ) throw bad();
	if ( ! runOk( courseOf( day ), { ms, reds, line } ) ) throw bad();

	const visit = await readVisit( env, body.visit, now );
	if ( ! visit ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	await authenticate( db, id, secret );
	const [ , bound, kept ] = await db.batch( [
		db.prepare( 'INSERT INTO visits ( id, player_id, expires_at ) VALUES ( ?, ?, ? ) ON CONFLICT ( id ) DO NOTHING' ).bind( visit.id, id, visit.expiresAt ),
		db.prepare( 'SELECT player_id FROM visits WHERE id = ?' ).bind( visit.id ),
		db.prepare( 'SELECT ms, posted_at FROM courier_runs WHERE day = ? AND player_id = ?' ).bind( day, id ),
	] );
	if ( bound.results[ 0 ]?.player_id !== id ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	const before = kept.results[ 0 ];
	if ( before && now - before.posted_at < GAP ) {

		const retryAfter = Math.max( 1, Math.ceil( ( before.posted_at + GAP - now ) / 1000 ) );
		throw new HttpError( 429, 'Too many scores. Try again in a moment', { retryAfter }, { 'Retry-After': String( retryAfter ) } );

	}

	await takeTurn( limits, request, 'courier', now, setting( env.COURIER_PER_VISITOR_DAILY, DAILY ) );

	const isNewBest = ! before || ms < before.ms;
	await db.batch( [
		db.prepare( `INSERT INTO courier_runs ( day, player_id, ms, reds, line, created_at, posted_at ) VALUES ( ?1, ?2, ?3, ?4, ?5, ?6, ?6 )
			ON CONFLICT ( day, player_id ) DO UPDATE SET posted_at = excluded.posted_at,
				reds = CASE WHEN excluded.ms < ms THEN excluded.reds ELSE reds END,
				line = CASE WHEN excluded.ms < ms THEN excluded.line ELSE line END,
				created_at = CASE WHEN excluded.ms < ms THEN excluded.created_at ELSE created_at END,
				ms = MIN( ms, excluded.ms )` ).bind( day, id, ms, reds, line, now ),
		db.prepare( 'DELETE FROM courier_runs WHERE day < ?' ).bind( dayOf( now - KEEP_DAYS * DAY ) ),
	] );
	if ( isNewBest ) await caches.default.delete( boardKey( url, day ) );
	const standing = await db.prepare( `SELECT c.ms, ${ RANK } AS rank, ( SELECT COUNT(*) FROM courier_runs WHERE day = c.day ) AS total FROM courier_runs c WHERE c.day = ? AND c.player_id = ?` ).bind( day, id ).first();
	return json( { rank: standing.rank, total: standing.total, ms: standing.ms, isNewBest } );

}

// GET /api/courier?day=&id=: { day, total, rows: [ { rank, name, ms, reds, line } ], me: { rank, ms } | null }.
export async function courierBoard( { env, url, now } ) {

	const db = database( env );
	const day = url.searchParams.get( 'day' ) ?? dayOf( now ), id = url.searchParams.get( 'id' );
	if ( ! /^\d{4}-\d{2}-\d{2}$/.test( day ) || ( id !== null && ! PLAYER_ID.test( id ) ) ) throw bad();
	const key = boardKey( url, day );
	const cached = await caches.default.match( key );
	let board;
	if ( cached ) board = await cached.json();
	else {

		const [ rows, count ] = await db.batch( [
			db.prepare( `SELECT p.name, c.ms, c.reds, c.line FROM courier_runs c JOIN players p ON p.id = c.player_id WHERE c.day = ? ORDER BY c.ms, c.created_at, c.player_id LIMIT ?` ).bind( day, TOP ),
			db.prepare( 'SELECT COUNT(*) AS total FROM courier_runs WHERE day = ?' ).bind( day ),
		] );
		board = { day, total: count.results[ 0 ].total, rows: rows.results.map( ( row, i ) => ( { rank: i + 1, ...row } ) ) };
		await caches.default.put( key, json( board, 200, { 'Cache-Control': `public, max-age=${ BOARD_CACHE }` } ) );

	}

	const me = id ? await db.prepare( `SELECT c.ms, ${ RANK } AS rank FROM courier_runs c WHERE c.day = ? AND c.player_id = ?` ).bind( day, id ).first() : null;
	return json( { ...board, me: me ? { rank: me.rank, ms: me.ms } : null } );

}

// A quicker time is ahead, or the same one set earlier.
const RANK = `( SELECT COUNT(*) FROM courier_runs o WHERE o.day = c.day AND ( o.ms < c.ms OR ( o.ms = c.ms
	AND ( o.created_at < c.created_at OR ( o.created_at = c.created_at AND o.player_id < c.player_id ) ) ) ) ) + 1`;

const boardKey = ( url, day ) => new Request( `${ url.origin }/api/courier/board?day=${ day }` );

function bad() {

	return new HttpError( 400, 'Bad request' );

}
