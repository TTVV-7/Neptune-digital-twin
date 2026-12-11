// Storm chaser (docs/world-drive.md, "Quakes and storms you can feel"; the rules are
// src/drive-app/events-rules.js, which the page shares): coins for driving into a real tropical
// storm's eyewall, once a storm for an account.
//
// POST /api/storm-chase { id, secret, storm, lat, lon }: the coins' state (coins.js's stateOf) after
// paying STORM_CHASE_COINS (SUPPORTER_XP times that with the pass, as XP's coins are), with got:
// { coins }. Paid only for a storm in the events' answer everyone's been given (earth-events.js's,
// kept in D1: nothing's looked up here) with the place the page says within STORM_CHASE_SLACK times
// STORM_CHASE km of its centre there, and only once a storm for the account's players together
// (table storm_chases, migration 0032). 409 { reason: 'gone' | 'far' | 'chased' } otherwise.

import { HttpError, isObject, json, readJson } from '../http.js';
import { STORM_CHASE, STORM_CHASE_COINS } from '../../src/drive-app/events-rules.js';
import { along } from '../../src/drive-app/sky-rules.js';
import { SUPPORTER_XP } from '../../src/drive-app/levels.js';
import { authenticate, credentials, database } from './players.js';
import { MINE, limitCoins, stateOf } from './coins.js';
import { hasPass, supporterEmails } from './supporter.js';

// The storm's centre moves between the NHC's advisories (every few hours) while the page and this
// share one answer, so this is only a little more forgiving than the page.
export const STORM_CHASE_SLACK = 1.5;

export async function postStormChase( { request, env, now } ) {

	const db = database( env );
	const body = await readJson( request, 2048 );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );
	const { id, secret } = credentials( body );
	const storm = typeof body.storm === 'string' && /^[a-z0-9]{1,12}$/i.test( body.storm ) ? body.storm : null;
	const lat = Number.isFinite( body.lat ) && Math.abs( body.lat ) <= 90 ? body.lat : null;
	const lon = Number.isFinite( body.lon ) && Math.abs( body.lon ) <= 180 ? body.lon : null;
	if ( ! storm || lat === null || lon === null ) throw new HttpError( 400, 'Bad request' );
	await limitCoins( env, id );
	await authenticate( db, id, secret );

	const kept = await db.prepare( "SELECT body FROM feed_cells WHERE feed = 'events' AND cell = 'all'" ).first();
	let storms = [];
	try {

		storms = JSON.parse( kept?.body ?? '{}' ).storms ?? [];

	} catch {

		storms = [];

	}

	const found = Array.isArray( storms ) ? storms.find( one => Array.isArray( one ) && one[ 0 ] === storm ) : null;
	if ( ! found ) refuse( 'gone', 'That storm has gone', await stateOf( db, id ) );
	if ( along( lat, lon, found[ 3 ], found[ 4 ] ).km > STORM_CHASE * STORM_CHASE_SLACK ) refuse( 'far', 'Drive into the storm first', await stateOf( db, id ) );

	const result = await db.prepare( `INSERT INTO storm_chases ( player_id, storm, coins, at )
		SELECT p.id, ?2, CASE WHEN ${ hasPass( 'p.account_id', '?4' ) } THEN ?5 ELSE ?3 END, ?6 FROM players p
		WHERE p.id = ?1 AND NOT EXISTS ( SELECT 1 FROM storm_chases c WHERE c.storm = ?2 AND c.player_id IN ${ MINE( 'p' ) } )
		ON CONFLICT DO NOTHING RETURNING coins` )
		.bind( id, storm, STORM_CHASE_COINS, supporterEmails( env, now ), Math.round( STORM_CHASE_COINS * SUPPORTER_XP ), now ).first();
	const state = await stateOf( db, id );
	if ( ! result ) refuse( 'chased', 'You chased that storm already', state );
	return json( { ...state, got: { coins: result.coins }, storm } );

}

function refuse( reason, message, state ) {

	throw new HttpError( 409, message, { reason, ...state } );

}
