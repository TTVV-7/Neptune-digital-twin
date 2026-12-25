import { HttpError, isObject, json, readJson } from '../http.js';
import { ASKED, BLOCKS, CELL, CELLS, GAP, areaKey, isArea, isBlock, room } from '../../src/drive-app/city-streets.js';
import { pack, unpack } from '../../src/drive-app/city/uncover-rules.js';
import { PERIODS } from './boards.js';
import { boardKey, rankOf } from './deeds.js';
import { cleanPlace } from './names.js';
import { authenticate, credentials, database, takeTurn } from './players.js';
import { KEEP } from './scores.js';
import { setting } from './settings.js';
import { readVisit } from './visits.js';

// City Drive's streets driven (docs/world-drive.md, "The leaderboard"): how many metres of different
// street each player's driven, on boards for the whole world, for a town and for a neighbourhood
// (deeds.js serves them, as its kind 'streets').
//
// A piece of street counts once a player, ever: which ones they've driven is kept here (city_streets),
// so it's the same on every device, and comes back on a new one (drivenStreets). The page says what's
// been driven, how long it is and which area it's in, and it's kept believable as its other deeds are:
// a visit's token, bound to one player; a post every GAP s, going no further than could have been driven
// since the last (city-streets.js's room), nor than its pieces can be long; STREETS_PER_VISITOR_DAILY
// posts a day a visitor. What gets through anyway, the owner deletes.

const DAILY = 3000;

// POST /api/streets { id, secret, visit, area: [ id, name ] | null, town: [ id, name ] | null, metres,
// blocks: { [ block ]: cells } }, the cells packed (uncover-rules.js), all in the one area: { metres (what
// counted), week, all, area: STANDING | null }, STANDING { n, rank }: the world's this week and all time,
// and the area's all time.
export async function postStreets( { request, env, url, now, limits } ) {

	const db = database( env );
	const body = await readJson( request, 16384 );
	if ( ! isObject( body ) ) throw bad();
	const { id, secret } = credentials( body );
	const area = placeOf( body.area ), town = placeOf( body.town );
	const { metres } = body;
	const asked = blocksOf( body.blocks );
	const many = asked.reduce( ( sum, [ , cells ] ) => sum + cells.size, 0 );
	if ( ! many || many > CELLS || ! Number.isFinite( metres ) || metres <= 0 || metres > many * CELL ) throw bad();

	const visit = await readVisit( env, body.visit, now );
	if ( ! visit ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	await authenticate( db, id, secret );
	const [ , bound, before, had ] = await db.batch( [
		db.prepare( 'INSERT INTO visits ( id, player_id, expires_at ) VALUES ( ?, ?, ? ) ON CONFLICT ( id ) DO NOTHING' ).bind( visit.id, id, visit.expiresAt ),
		db.prepare( 'SELECT player_id FROM visits WHERE id = ?' ).bind( visit.id ),
		db.prepare( 'SELECT streets_at FROM players WHERE id = ?' ).bind( id ),
		cellsOf( db, id, asked.map( one => one[ 0 ] ) ),
	] );
	if ( bound.results[ 0 ]?.player_id !== id ) throw new HttpError( 403, 'Forbidden', { reason: 'visit' } );
	const last = before.results[ 0 ]?.streets_at ?? 0;
	// Further than could have been driven: later, then, when there's been the time for it.
	const over = metres - room( ( now - ( last || visit.issuedAt ) ) / 1000 );
	if ( over > 0 ) throw wait( Math.min( 60, Math.max( GAP, Math.ceil( over / 120 ) ) ) );
	// Claimed in one statement, so of two at once only one gets in.
	const claim = await db.prepare( 'UPDATE players SET streets_at = ?1, last_seen_at = ?1 WHERE id = ?2 AND streets_at <= ?3 AND streets_at = ?4' ).bind( now, id, now - GAP * 1000, last ).run();
	if ( ! claim.meta.changes ) throw wait( GAP );
	await takeTurn( limits, request, 'streets', now, setting( env.STREETS_PER_VISITOR_DAILY, DAILY ) );

	const kept = new Map( had.results.map( row => [ row.block, unpack( row.cells ) ] ) );
	let fresh = 0;
	const rows = [];
	for ( const [ block, cells ] of asked ) {

		const all = kept.get( block ) ?? new Set(), was = all.size;
		for ( const cell of cells ) all.add( cell );
		fresh += all.size - was;
		if ( all.size > was ) rows.push( [ block, pack( all ) ] );

	}

	const n = Math.round( metres * fresh / many );
	const boards = [ '', ...new Set( [ area, town ].filter( Boolean ).map( one => areaKey( one.id ) ) ) ];
	const place = area?.name ?? town?.name ?? 'Somewhere';
	if ( n ) {

		await db.batch( [
			storeCells( db, id, rows ),
			...Object.values( PERIODS ).flatMap( period => boards.map( where => db.prepare( `INSERT INTO city_deeds ( kind, period, place_key, player_id, n, place, latest, updated_at ) VALUES ( 'streets', ?1, ?2, ?3, ?4, ?5, '', ?6 )
				ON CONFLICT ( kind, period, place_key, player_id ) DO UPDATE SET n = n + excluded.n, place = excluded.place, updated_at = excluded.updated_at` ).bind( period( now ), where, id, n, place, now ) ) ),
			db.prepare( 'DELETE FROM city_deeds WHERE period <> \'all\' AND updated_at < ?' ).bind( now - KEEP ),
		] );
		await Promise.all( Object.values( PERIODS ).flatMap( period => boards.map( where => caches.default.delete( boardKey( url, 'streets', period( now ), where ) ) ) ) );

	}

	const here = area ? areaKey( area.id ) : null;
	const { results } = await db.prepare( `SELECT b.period, b.place_key, b.n, ${ rankOf( 'b' ) } AS rank FROM city_deeds b WHERE b.player_id = ?1 AND b.kind = 'streets' AND ( b.place_key = '' AND b.period IN ( ?2, 'all' ) OR b.place_key = ?3 AND b.period = 'all' )` ).bind( id, PERIODS.week( now ), here ).all();
	const standing = ( period, where ) => {

		const row = results.find( one => one.period === period && one.place_key === where );
		return { n: row?.n ?? 0, rank: row?.rank ?? null };

	};
	return json( { metres: n, week: standing( PERIODS.week( now ), '' ), all: standing( PERIODS.all( now ), '' ), area: here ? standing( PERIODS.all( now ), here ) : null } );

}

// POST /api/streets/driven { id, secret, blocks: [ block ] }: { blocks: { [ block ]: cells } }, the ones
// of them the player's driven in, on whichever device.
export async function drivenStreets( { request, env, now, limits } ) {

	const db = database( env );
	const body = await readJson( request, 2048 );
	if ( ! isObject( body ) ) throw bad();
	const { id, secret } = credentials( body );
	const { blocks } = body;
	if ( ! Array.isArray( blocks ) || ! blocks.length || blocks.length > ASKED || ! blocks.every( isBlock ) ) throw bad();
	await authenticate( db, id, secret );
	await takeTurn( limits, request, 'streets-driven', now, setting( env.STREETS_PER_VISITOR_DAILY, DAILY ) );
	const { results } = await cellsOf( db, id, blocks ).all();
	return json( { blocks: Object.fromEntries( results.map( row => [ row.block, row.cells ] ) ) }, 200, { 'Cache-Control': 'no-store' } );

}

// Player `from`'s streets made player `to`'s too (accounts.js's mergePlayers): { statements, share }, share
// how much of `from`'s, 0 to 1, `to` hadn't driven.
export async function mergeStreets( db, from, to ) {

	const all = async id => new Map( ( await db.prepare( 'SELECT block, cells FROM city_streets WHERE player_id = ?' ).bind( id ).all() ).results.map( row => [ row.block, unpack( row.cells ) ] ) );
	const [ theirs, own ] = [ await all( from ), await all( to ) ];
	let count = 0, fresh = 0;
	const rows = [];
	for ( const [ block, cells ] of theirs ) {

		const both = own.get( block ) ?? new Set(), was = both.size;
		for ( const cell of cells ) both.add( cell );
		count += cells.size;
		fresh += both.size - was;
		rows.push( [ block, pack( both ) ] );

	}

	// (A few hundred blocks to a statement: one's text can only be so long.)
	const statements = [];
	for ( let i = 0; i < rows.length; i += 200 ) statements.push( storeCells( db, to, rows.slice( i, i + 200 ) ) );
	return { statements, share: count ? fresh / count : 0 };

}

const cellsOf = ( db, id, blocks ) => db.prepare( `SELECT block, cells FROM city_streets WHERE player_id = ? AND block IN ( ${ blocks.map( () => '?' ).join( ', ' ) } )` ).bind( id, ...blocks );

// rows: [ [ block, cells ] ], in one statement.
const storeCells = ( db, id, rows ) => db.prepare( `INSERT INTO city_streets ( player_id, block, cells ) SELECT ?1, json_extract( value, '$[0]' ), json_extract( value, '$[1]' ) FROM json_each( ?2 ) WHERE true
	ON CONFLICT ( player_id, block ) DO UPDATE SET cells = excluded.cells` ).bind( id, JSON.stringify( rows ) );

// An area or a town as posted, or null with none; its name as it can be shown.
function placeOf( value ) {

	if ( value === null || value === undefined ) return null;
	if ( ! Array.isArray( value ) || ! isArea( value[ 0 ] ) || typeof value[ 1 ] !== 'string' ) throw bad();
	return { id: value[ 0 ], name: cleanPlace( value[ 1 ] ) ?? 'Somewhere' };

}

// The posted blocks: [ [ block, Set of cells ] ].
function blocksOf( value ) {

	const entries = isObject( value ) ? Object.entries( value ) : [];
	if ( ! entries.length || entries.length > BLOCKS || ! entries.every( ( [ block, cells ] ) => isBlock( block ) && typeof cells === 'string' && /^[0-9a-z ]+$/.test( cells ) ) ) throw bad();
	return entries.map( ( [ block, cells ] ) => [ block, unpack( cells ) ] );

}

function wait( seconds ) {

	return new HttpError( 429, 'Try again in a moment', { retryAfter: seconds }, { 'Retry-After': String( seconds ) } );

}

function bad() {

	return new HttpError( 400, 'Bad request' );

}
