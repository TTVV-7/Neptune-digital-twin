// Your Mars colony (docs/world-drive.md, "Your Mars colony"; the rules are
// src/drive-app/colony-rules.js, which the page shares): kept here, one row an account (migration
// 0035), run on to the moment it's asked by this Worker's clock, and every build, take-down and
// unload done here by the same rules. The page only asks.
//
// POST /api/colony { id, secret }: the colony now ({ now, colony }), made the first time.
// POST /api/colony/build { id, secret, kind, x, y }: a building placed. 409 { reason: 'grid' | 'hq'
// | 'taken' | 'ice' | 'cost' | 'kind' | 'busy' }.
// POST /api/colony/remove { id, secret, x, y }: one taken down, half its cost back ({ back }).
// POST /api/colony/unload { id, secret, rocks: [ rock ids, in the order smashed ] }: a haul of ore
// unloaded at the HQ ({ took, ore }). 409 { reason: 'bad' | 'fast' | 'full' | 'empty' | 'busy' }.
// POST /api/colony/sell { id, secret, res: 'steel' | 'water' | 'ore', n }: n of it sold to Earth for
// Mars dollars ({ got, sold }). 409 { reason: 'kind' | 'short' | 'busy' }.
// POST /api/colony/order { id, secret, order }: one of Earth's orders filled ({ got, order }). 409
// { reason: 'level' | 'gone' | 'done' | 'short' | 'busy' }.
// Each answers the colony after it.

import { HttpError, isObject, json, readJson } from '../http.js';
import { build, fill, newColony, readColony, remove, rockOf, sell, tidy, unload } from '../../src/drive-app/colony-rules.js';
import { authenticate, credentials, database } from './players.js';

export async function postColony( { request, env, now } ) {

	const { db, owner } = await asker( request, env );
	const { colony } = await load( db, owner, now, true );
	return json( { now, colony: tidy( colony, now ) } );

}

export async function buildColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.kind !== 'string' ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => build( colony, body.kind, body.x, body.y, now ) );

}

export async function removeColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	return act( db, owner, now, colony => remove( colony, body.x, body.y, now ) );

}

export async function unloadColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	const rocks = body.rocks;
	if ( ! Array.isArray( rocks ) || rocks.length > 40 || rocks.some( id => typeof id !== 'string' || ! rockOf( id ) ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => unload( colony, rocks, now ) );

}

export async function fillColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.order !== 'string' || body.order.length > 24 ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => fill( colony, body.order, now ) );

}

export async function sellColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.res !== 'string' || ! Number.isInteger( body.n ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => sell( colony, body.res, body.n, now ) );

}

async function act( db, owner, now, change ) {

	const { colony, rev } = await load( db, owner, now, true );
	const done = change( colony );
	if ( ! done.ok ) refuse( done.reason, done.colony, now );
	if ( ! await save( db, owner, done.colony, rev, now ) ) refuse( 'busy', ( await load( db, owner, now ) ).colony, now );
	const { colony: _, ok, ...got } = done;
	return json( { now, colony: tidy( done.colony, now ), ...got } );

}

// The colony of `owner` and its rev; a new one made (and kept, with `make`) the first time.
async function load( db, owner, now, make = false ) {

	const row = await db.prepare( 'SELECT state, rev FROM colonies WHERE owner = ?1' ).bind( owner ).first();
	let colony = null;
	if ( row ) {

		try {

			colony = readColony( JSON.parse( row.state ) );

		} catch {

			colony = null;

		}

	}

	if ( colony ) return { colony, rev: row.rev };
	colony = newColony( now );
	if ( make && ! row ) await db.prepare( 'INSERT INTO colonies ( owner, state, rev, updated_at ) VALUES ( ?1, ?2, 0, ?3 ) ON CONFLICT ( owner ) DO NOTHING' ).bind( owner, JSON.stringify( tidy( colony, now ) ), now ).run();
	return { colony, rev: row?.rev ?? 0 };

}

// Written only if nobody saved it since it was read.
async function save( db, owner, colony, rev, now ) {

	const result = await db.prepare( 'UPDATE colonies SET state = ?2, rev = rev + 1, updated_at = ?3 WHERE owner = ?1 AND rev = ?4' )
		.bind( owner, JSON.stringify( tidy( colony, now ) ), now, rev ).run();
	return result.meta?.changes === 1;

}

async function asker( request, env ) {

	const db = database( env );
	const body = await readJson( request, 2048 );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );
	const { id, secret } = credentials( body );
	if ( env.COLONY_ASKS && ! ( await env.COLONY_ASKS.limit( { key: `colony:${ id }` } ) ).success ) {

		throw new HttpError( 429, 'Too many asks. Try again in a minute', { retryAfter: 60 }, { 'Retry-After': '60' } );

	}

	const player = await authenticate( db, id, secret );
	return { db, body, owner: player.account_id ? `a:${ player.account_id }` : `p:${ player.id }` };

}

function refuse( reason, colony, now ) {

	throw new HttpError( 409, 'Not done', { reason, now, colony: tidy( colony, now ) } );

}
