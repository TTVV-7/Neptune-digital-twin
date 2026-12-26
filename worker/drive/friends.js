import { HttpError, isObject, json, readJson } from '../http.js';
import { parseRoom } from '../../src/drive-app/live-protocol.js';
import { cleanName, nameKey } from './names.js';
import { authenticate, credentials, database, takeTurn } from './players.js';
import { setting } from './settings.js';

// Friends (docs/world-drive.md, "Friends"): two leaderboard players who have both said yes, kept from one
// visit to the next, each told where the other's driving. Nobody else is: a player who's only been asked,
// or was turned down, is told nothing.
//
// Where a friend is comes in two parts. The room they're in (live.js's) is what their page last said as it
// asked for its own list, about once a minute: it costs a row of the database. Exactly where they are is
// asked of the room itself, which also knows whether they really are there, and only while someone has
// their list or map open (`where`): it costs the room a request, so it's held to WHERE_GAP and ROOMS_MOST.

// The most friends, those asked and not yet answered among them.
export const FRIENDS_MOST = 50;
const ROWS_MOST = 120;
// How many a visitor may ask or let go in a day (FRIENDS_PER_VISITOR_DAILY).
const DAILY = 60;
// A page says where it is every minute: with no word this long (ms), its driver has gone.
export const GONE_MS = 150000;
const WHERE_GAP = 5000;
const ROOMS_MOST = 10;

// The states of a row (migration 0041).
const ASKED = 0, FRIENDS = 1, DOWN = 2, TAKEN_BACK = 3;

// POST /api/friends { id, secret, room: the room this page is in or null, where: whether to say exactly }:
// { friends: [ { name, room, at? } ], asked: [ name ] (by them), sent: [ name ] (by you) }. room: null for
// one who isn't driving; at: the room's word of them ({ away, world, place, s }), when it was asked.
export async function listFriends( { request, env, now } ) {

	const db = database( env );
	const body = await bodyOf( request );
	const { id, secret } = credentials( body );
	const room = body.room ?? null;
	if ( room !== null && ! parseRoom( room ) ) throw bad();
	await authenticate( db, id, secret );
	const { results } = await db.prepare( `SELECT f.from_id = ?1 AS mine, f.state, p.id, p.name, r.room, r.at FROM friends f
		JOIN players p ON p.id = CASE WHEN f.from_id = ?1 THEN f.to_id ELSE f.from_id END
		LEFT JOIN friend_rooms r ON r.player_id = p.id
		WHERE f.from_id = ?1 OR f.to_id = ?1 ORDER BY f.state = 1 DESC, f.created_at DESC LIMIT ?2` ).bind( id, ROWS_MOST ).all();
	const theirs = results.filter( row => row.state === FRIENDS );
	const friends = theirs.map( row => ( { id: row.id, name: row.name, room: row.room && row.at > now - GONE_MS ? row.room : null, since: row.at } ) );
	if ( friends.length ) {

		// (One statement: said where this page is, and one ask for exactly where in every WHERE_GAP.)
		const said = await db.prepare( `INSERT INTO friend_rooms ( player_id, room, at, asked_at ) VALUES ( ?1, ?2, ?3, CASE WHEN ?4 THEN ?3 ELSE 0 END )
			ON CONFLICT ( player_id ) DO UPDATE SET room = excluded.room, at = excluded.at,
				asked_at = CASE WHEN ?4 AND asked_at <= ?3 - ?5 THEN ?3 ELSE asked_at END RETURNING asked_at` ).bind( id, room, now, body.where === true ? 1 : 0, WHERE_GAP ).first();
		if ( body.where === true && said?.asked_at === now ) await find( env, db, friends );

	}

	return json( {
		friends: friends.map( ( { name, room, at } ) => ( { name, room, ...at ? { at } : {} } ) ),
		asked: results.filter( row => row.state === ASKED && ! row.mine ).map( row => row.name ),
		// (Turned down, it still says asked.)
		sent: results.filter( row => ( row.state === ASKED || row.state === DOWN ) && row.mine ).map( row => row.name ),
	} );

}

// Exactly where those said to be in a room are, from the rooms, the latest heard of first. One the room
// hasn't got has left it since: not driving, till their page says otherwise.
async function find( env, db, friends ) {

	const rooms = new Map();
	for ( const friend of friends.filter( one => one.room ).sort( ( a, b ) => b.since - a.since ) ) {

		if ( ! rooms.has( friend.room ) && rooms.size >= ROOMS_MOST ) continue;
		rooms.set( friend.room, [ ...rooms.get( friend.room ) ?? [], friend ] );

	}

	const left = [];
	await Promise.all( [ ...rooms ].map( async ( [ room, those ] ) => {

		try {

			const found = await env.ROOMS.get( env.ROOMS.idFromName( room ) ).whereAre( those.map( one => one.id ) );
			for ( const friend of those ) {

				if ( found[ friend.id ] ) friend.at = found[ friend.id ];
				else {

					left.push( db.prepare( 'UPDATE friend_rooms SET room = NULL WHERE player_id = ? AND room = ? AND at = ?' ).bind( friend.id, room, friend.since ) );
					friend.room = null;

				}

			}

		} catch ( err ) {

			// (That room not answering: in it, as far as anyone knows.)
			console.error( 'Friends: room', err?.name, err?.message );

		}

	} ) );
	if ( left.length ) await db.batch( left );

}

// POST /api/friends/add { id, secret, name }: asks that player, or says yes to one who has asked.
// { name, friends: whether you are now }.
export async function addFriend( { request, env, limits, now } ) {

	const db = database( env );
	const body = await bodyOf( request );
	const { id, secret } = credentials( body );
	await authenticate( db, id, secret );
	await takeTurn( limits, request, 'friend', now, setting( env.FRIENDS_PER_VISITOR_DAILY, DAILY ) );
	const them = await playerNamed( db, body.name );
	if ( them.id === id ) throw new HttpError( 400, 'That\'s you' );
	// (Those already asked aren't counted twice: asking again changes nothing.)
	const { n } = await db.prepare( `SELECT COUNT(*) AS n FROM friends WHERE ( from_id = ?1 AND state IN ( ${ ASKED }, ${ FRIENDS }, ${ DOWN } ) AND to_id <> ?2 ) OR ( to_id = ?1 AND state = ${ FRIENDS } AND from_id <> ?2 )` ).bind( id, them.id ).first();
	if ( n >= FRIENDS_MOST ) throw new HttpError( 409, `That's ${ FRIENDS_MOST } friends, the most there can be` );
	const [ , , , are ] = await db.batch( [
		db.prepare( `DELETE FROM friends WHERE from_id = ?2 AND to_id = ?1 AND state = ${ TAKEN_BACK }` ).bind( id, them.id ),
		db.prepare( `UPDATE friends SET state = ${ FRIENDS } WHERE from_id = ?2 AND to_id = ?1` ).bind( id, them.id ),
		db.prepare( `INSERT INTO friends ( from_id, to_id, state, created_at ) SELECT ?1, ?2, ${ ASKED }, ?3 WHERE NOT EXISTS ( SELECT 1 FROM friends WHERE from_id = ?2 AND to_id = ?1 )
			ON CONFLICT ( from_id, to_id ) DO UPDATE SET state = CASE state WHEN ${ TAKEN_BACK } THEN ${ DOWN } ELSE state END` ).bind( id, them.id, now ),
		db.prepare( `SELECT 1 FROM friends WHERE state = ${ FRIENDS } AND ( ( from_id = ?1 AND to_id = ?2 ) OR ( from_id = ?2 AND to_id = ?1 ) )` ).bind( id, them.id ),
	] );
	return json( { name: them.name, friends: are.results.length > 0 } );

}

// POST /api/friends/remove { id, secret, name }: no longer friends, or their asking turned down, or yours
// taken back: { name }.
export async function removeFriend( { request, env, limits, now } ) {

	const db = database( env );
	const body = await bodyOf( request );
	const { id, secret } = credentials( body );
	await authenticate( db, id, secret );
	await takeTurn( limits, request, 'friend', now, setting( env.FRIENDS_PER_VISITOR_DAILY, DAILY ) );
	const them = await playerNamed( db, body.name );
	await db.batch( [
		// (Turned down stays kept, so asking over and over does nothing.)
		db.prepare( `UPDATE friends SET state = ${ TAKEN_BACK } WHERE from_id = ?1 AND to_id = ?2 AND state = ${ DOWN }` ).bind( id, them.id ),
		db.prepare( `DELETE FROM friends WHERE from_id = ?1 AND to_id = ?2 AND state IN ( ${ ASKED }, ${ FRIENDS } )` ).bind( id, them.id ),
		db.prepare( `DELETE FROM friends WHERE from_id = ?2 AND to_id = ?1 AND state = ${ FRIENDS }` ).bind( id, them.id ),
		db.prepare( `UPDATE friends SET state = ${ DOWN } WHERE from_id = ?2 AND to_id = ?1 AND state = ${ ASKED }` ).bind( id, them.id ),
	] );
	return json( { name: them.name } );

}

// The statements that give player `from`'s friends to player `to` (accounts.js's mergePlayers, before
// `from` is deleted and what's left of theirs with it).
export function mergeFriends( db, from, to ) {

	// Whether `to` and the other of row f (o) have a row already.
	const has = o => `EXISTS ( SELECT 1 FROM friends g WHERE ( g.from_id = ?2 AND g.to_id = ${ o } ) OR ( g.from_id = ${ o } AND g.to_id = ?2 ) )`;
	const friendOf = o => `EXISTS ( SELECT 1 FROM friends g WHERE g.state = ${ FRIENDS } AND ( ( g.from_id = ?1 AND g.to_id = ${ o } ) OR ( g.from_id = ${ o } AND g.to_id = ?1 ) ) )`;
	return [
		db.prepare( `UPDATE friends SET state = ${ FRIENDS } WHERE ( from_id = ?2 AND ${ friendOf( 'friends.to_id' ) } ) OR ( to_id = ?2 AND ${ friendOf( 'friends.from_id' ) } )` ).bind( from, to ),
		db.prepare( `INSERT INTO friends ( from_id, to_id, state, created_at ) SELECT ?2, f.to_id, f.state, f.created_at FROM friends f WHERE f.from_id = ?1 AND f.to_id <> ?2 AND NOT ${ has( 'f.to_id' ) }` ).bind( from, to ),
		db.prepare( `INSERT INTO friends ( from_id, to_id, state, created_at ) SELECT f.from_id, ?2, f.state, f.created_at FROM friends f WHERE f.to_id = ?1 AND f.from_id <> ?2 AND NOT ${ has( 'f.from_id' ) }` ).bind( from, to ),
	];

}

async function playerNamed( db, value ) {

	const name = cleanName( value );
	const player = name ? await db.prepare( 'SELECT id, name FROM players WHERE name_key = ?' ).bind( nameKey( name ) ).first() : null;
	if ( ! player ) throw new HttpError( 404, 'Nobody has that nickname' );
	return player;

}

async function bodyOf( request ) {

	const body = await readJson( request, 1024 );
	if ( ! isObject( body ) ) throw bad();
	return body;

}

const bad = () => new HttpError( 400, 'Bad request' );
