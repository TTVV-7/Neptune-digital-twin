import { HttpError, isObject, json, readJson } from '../http.js';
import { DEEDS, GAP, MOST, room } from '../../src/drive-app/city-deeds.js';
import { areaKey, isArea } from '../../src/drive-app/city-streets.js';
import { BOARD_CACHE, PERIODS, dateOf } from './boards.js';
import { CITY, cleanPlace, placeKey, worldOfPlace } from './names.js';
import { PLAYER_ID, authenticate, credentials, database, takeTurn } from './players.js';
import { standingOf, xpOf } from './progress.js';
import { KEEP } from './scores.js';
import { setting } from './settings.js';
import { hasPass, supporterEmails } from './supporter.js';
import { readVisit } from './visits.js';

// City Drive's task and landmark boards (docs/world-drive.md, "The leaderboard"; its board of streets
// driven is served here too, posted to in streets.js): how many of each a
// player's done today, this week and all time, everywhere and in each place, under the same nickname
// as their scores. A landmark counts once a player, ever.
//
// The page says what's been done, as it does a score (scores.js), and it's kept believable the same
// ways: a visit's token, bound to one player; a post every GAP s, taking no more than could have been
// done since the last (city-deeds.js's room: the rest is left for the page's next post); and
// DEEDS_PER_VISITOR_DAILY posts a day a visitor. What gets through anyway, the owner deletes.

const DAILY = 1000;
const TOP = 20;
const KINDS = [ 'tasks', 'landmarks' ];

// POST /api/deeds { id, secret, visit, place, tasks, landmarks: [ [ page number, name ] ] }: { taken:
// { tasks, landmarks: [ page number ] }, tasks: STANDING, landmarks: STANDING }, STANDING { week: { n,
// rank }, all: { n, rank } } (rank null with none). taken.landmarks has the ones already counted too.
export async function postDeeds( { request, env, url, now, limits } ) {

	const db = database( env );
	const body = await readJson( request, 4096 );
	if ( ! isObject( body ) ) throw bad();
	const { id, secret } = credentials( body );
	const place = cleanPlace( body.place );
	const { tasks = 0, landmarks = [] } = body;
	// (City Drive's, and the real 3D Earth's.)
	if ( ! place || ! [ CITY, 'earth' ].includes( worldOfPlace( place ) ) ) throw bad();
	if ( ! Number.isSafeInteger( tasks ) || tasks < 0 || tasks > MOST.tasks ) throw bad();
	if ( ! Array.isArray( landmarks ) || landmarks.length > MOST.landmarks || ! landmarks.every( one => Array.isArray( one ) && Number.isSafeInteger( one[ 0 ] ) && one[ 0 ] > 0 && typeof one[ 1 ] === 'string' ) ) throw bad();
	if ( ! tasks && ! landmarks.length ) throw bad();

	const visit = await readVisit( env, body.visit, now );
	if ( ! visit ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	await authenticate( db, id, secret );
	const [ , bound, before ] = await db.batch( [
		db.prepare( 'INSERT INTO visits ( id, player_id, expires_at ) VALUES ( ?, ?, ? ) ON CONFLICT ( id ) DO NOTHING' ).bind( visit.id, id, visit.expiresAt ),
		db.prepare( 'SELECT player_id FROM visits WHERE id = ?' ).bind( visit.id ),
		db.prepare( 'SELECT deeds_at FROM players WHERE id = ?' ).bind( id ),
	] );
	if ( bound.results[ 0 ]?.player_id !== id ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	// Claimed in one statement, so of two at once only one gets in.
	const last = before.results[ 0 ]?.deeds_at ?? 0;
	const claim = await db.prepare( 'UPDATE players SET deeds_at = ?1, last_seen_at = ?1 WHERE id = ?2 AND deeds_at <= ?3 AND deeds_at = ?4' ).bind( now, id, now - GAP * 1000, last ).run();
	if ( ! claim.meta.changes ) throw new HttpError( 429, 'Try again in a moment', { retryAfter: GAP }, { 'Retry-After': String( GAP ) } );
	await takeTurn( limits, request, 'deeds', now, setting( env.DEEDS_PER_VISITOR_DAILY, DAILY ) );

	const most = room( ( now - ( last || visit.issuedAt ) ) / 1000 );
	const asked = [ ...new Map( landmarks ) ];
	const had = asked.length ? ( await db.prepare( `SELECT landmark FROM city_landmarks WHERE player_id = ? AND landmark IN ( ${ asked.map( () => '?' ).join( ', ' ) } )` ).bind( id, ...asked.map( one => one[ 0 ] ) ).all() ).results.map( row => row.landmark ) : [];
	const found = asked.filter( one => ! had.includes( one[ 0 ] ) ).slice( 0, most.landmarks ).map( ( [ landmark, name ] ) => [ landmark, cleanPlace( name ) ?? '' ] );
	const added = { tasks: Math.min( tasks, most.tasks ), landmarks: found.length };

	const key = placeKey( place );
	const add = ( kind, latest ) => added[ kind ] ? Object.values( PERIODS ).flatMap( period => [ '', key ].map( where => db.prepare( `INSERT INTO city_deeds ( kind, period, place_key, player_id, n, place, latest, updated_at ) VALUES ( ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 )
		ON CONFLICT ( kind, period, place_key, player_id ) DO UPDATE SET n = n + excluded.n, place = excluded.place, latest = excluded.latest, updated_at = excluded.updated_at` )
		.bind( kind, period( now ), where, id, added[ kind ], place, latest, now ) ) ) : [];
	await db.batch( [
		...found.map( ( [ landmark, name ] ) => db.prepare( 'INSERT INTO city_landmarks ( player_id, landmark, name, place, created_at ) VALUES ( ?, ?, ?, ?, ? ) ON CONFLICT DO NOTHING' ).bind( id, landmark, name, place, now ) ),
		...add( 'tasks', '' ),
		...add( 'landmarks', found.at( - 1 )?.[ 1 ] ?? '' ),
		db.prepare( 'DELETE FROM city_deeds WHERE period <> \'all\' AND updated_at < ?' ).bind( now - KEEP ),
	] );
	await Promise.all( KINDS.filter( kind => added[ kind ] ).flatMap( kind => Object.values( PERIODS ).flatMap( period => [ '', key ].map( where => caches.default.delete( boardKey( url, kind, period( now ), where ) ) ) ) ) );

	const { results } = await db.prepare( `SELECT b.kind, b.period, b.n, ${ rankOf( 'b' ) } AS rank FROM city_deeds b WHERE b.player_id = ? AND b.place_key = '' AND b.kind IN ( 'tasks', 'landmarks' ) AND b.period IN ( ?, ? )` ).bind( id, PERIODS.week( now ), PERIODS.all( now ) ).all();
	const standing = ( kind, period ) => {

		const row = results.find( one => one.kind === kind && one.period === PERIODS[ period ]( now ) );
		return { n: row?.n ?? 0, rank: row?.rank ?? null };

	};
	return json( {
		taken: { tasks: added.tasks, landmarks: [ ...had, ...found.map( one => one[ 0 ] ) ] },
		...Object.fromEntries( KINDS.map( kind => [ kind, { week: standing( kind, 'week' ), all: standing( kind, 'all' ) } ] ) ),
	} );

}

// GET /api/deeds?kind=tasks|landmarks|streets&period=today|week|all&place=&area=&id=: { kind, period, place, total,
// rows: [ ROW ], me: ROW | null }, ROW { rank, name, score (how many), place, latest, date, level,
// title, supporter? }. area: a neighbourhood's or a town's id, for the streets'. The board is kept in Cloudflare's cache for BOARD_CACHE s, as the
// leaderboard's; `me` (with an id) is always read.
export async function deedsBoard( { env, url, now } ) {

	const db = database( env );
	const { searchParams: params } = url;
	const kind = params.get( 'kind' ), name = params.get( 'period' ) ?? 'all', id = params.get( 'id' );
	if ( ! Object.hasOwn( DEEDS, kind ?? '' ) || ! Object.hasOwn( PERIODS, name ) ) throw bad();
	if ( id !== null && ! PLAYER_ID.test( id ) ) throw bad();
	const area = params.get( 'area' );
	if ( area !== null && ( kind !== 'streets' || ! isArea( area ) ) ) throw bad();
	const asked = params.get( 'place' );
	const place = asked ? cleanPlace( asked ) : null;
	if ( asked && ! place ) throw bad();

	const period = PERIODS[ name ]( now ), where = area !== null ? areaKey( area ) : place ? placeKey( place ) : '';
	const emails = supporterEmails( env, now );
	const shown = `p.name, b.n, b.place, b.latest, b.updated_at, ${ hasPass( 'p.account_id', '?1' ) } AS supporter, ${ xpOf( 'p' ) } AS xp, p.title`;
	const key = boardKey( url, kind, period, where );
	const cached = await caches.default.match( key );
	let board;
	if ( cached ) board = await cached.json();
	else {

		const [ top, count ] = await db.batch( [
			db.prepare( `SELECT ${ shown } FROM city_deeds b JOIN players p ON p.id = b.player_id WHERE b.kind = ?2 AND b.period = ?3 AND b.place_key = ?4 ORDER BY b.n DESC, b.updated_at, b.player_id LIMIT ?5` ).bind( emails, kind, period, where, TOP ),
			db.prepare( 'SELECT COUNT(*) AS total FROM city_deeds WHERE kind = ? AND period = ? AND place_key = ?' ).bind( kind, period, where ),
		] );
		board = { total: count.results[ 0 ].total, rows: top.results.map( ( row, i ) => ( { rank: i + 1, ...entry( row ) } ) ) };
		await caches.default.put( key, json( board, 200, { 'Cache-Control': `public, max-age=${ BOARD_CACHE }` } ) );

	}

	let me = null;
	if ( id ) {

		const row = await db.prepare( `SELECT ${ shown }, ${ rankOf( 'b' ) } AS rank FROM city_deeds b JOIN players p ON p.id = b.player_id WHERE b.player_id = ?2 AND b.kind = ?3 AND b.period = ?4 AND b.place_key = ?5` ).bind( emails, id, kind, period, where ).first();
		if ( row ) me = { rank: row.rank, ...entry( row ) };

	}

	// (The board may be a moment older than the row: never "#13 of 12".)
	return json( { kind, period: name, place, ...board, total: Math.max( board.total, me?.rank ?? 0 ), me } );

}

export function boardKey( url, kind, period, place ) {

	return new Request( `${ url.origin }/api/deeds/board?${ new URLSearchParams( { kind, period, place } ) }` );

}

function entry( row ) {

	return { name: row.name, score: row.n, place: row.place, latest: row.latest, date: dateOf( row.updated_at ), ...standingOf( row.xp, row.title ), ...row.supporter ? { supporter: true } : {} };

}

// SQL for row `b`'s place on its board: more is ahead, or as many, done sooner.
export function rankOf( b ) {

	return `( SELECT COUNT(*) FROM city_deeds o WHERE o.kind = ${ b }.kind AND o.period = ${ b }.period AND o.place_key = ${ b }.place_key AND ( o.n > ${ b }.n OR ( o.n = ${ b }.n
		AND ( o.updated_at < ${ b }.updated_at OR ( o.updated_at = ${ b }.updated_at AND o.player_id < ${ b }.player_id ) ) ) ) ) + 1`;

}

function bad() {

	return new HttpError( 400, 'Bad request' );

}
