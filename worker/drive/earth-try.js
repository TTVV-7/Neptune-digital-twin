// The one free try of the real 3D Earth (Tom's pick, 2026-12-21: City Drive free for everyone, the
// real Earth one free drive a player, then the Supporter Pass; docs/world-drive.md, "What a visit
// costs, and how it's capped"). On with EARTH_ONCE
// (src/drive-app/earth-free.js, the one switch; EARTH_TRY_ONCE "on" or "off" goes over it); off,
// and a free player has PER_VISITOR_DAILY drives every day, as before.
//
// Who has had theirs: this browser's cookie, and the account's row (earth_tries, migration 0037) if
// signed in. Never the address: those are only counted a day at a time, and an address is often
// shared. So someone who clears their cookies can have another, but the day's caps by address
// (PER_VISITOR_DAILY) and for everyone (DAILY_VISITS) still hold: never more than a free drive a day.

import { EARTH_ONCE } from '../../src/drive-app/earth-free.js';
import { sessionCookies } from '../sessions.js';

const cookies = sessionCookies( 'wd_earth_try' );
// The cookie only says "had it", the same for everyone (in the shape sessionCookies reads).
const HAD = 'x'.repeat( 43 );
// As long as browsers keep one (400 days).
export const TRY_SECONDS = 400 * 24 * 60 * 60;

export function tryOnce( env ) {

	return env.EARTH_TRY_ONCE ? env.EARTH_TRY_ONCE === 'on' : EARTH_ONCE;

}

// Whether this browser, or `account` (null signed out), has had its free try.
export async function hadTry( { request, env, url }, account ) {

	if ( cookies.read( request, url ) ) return true;
	if ( ! account || ! env.DB ) return false;
	try {

		return !! await env.DB.prepare( 'SELECT 1 FROM earth_tries WHERE account_id = ?1' ).bind( account.id ).first();

	} catch ( err ) {

		// (The day's caps still hold.)
		console.error( 'Earth try', err?.name, err?.message );
		return false;

	}

}

// The free try just had: kept with `account`, and the header that keeps it in this browser.
export async function keepTry( { env, url, now }, account ) {

	if ( account && env.DB ) try {

		await env.DB.prepare( 'INSERT INTO earth_tries ( account_id, used_at ) VALUES ( ?1, ?2 ) ON CONFLICT DO NOTHING' ).bind( account.id, now ).run();

	} catch ( err ) {

		console.error( 'Earth try kept', err?.name, err?.message );

	}

	return { 'Set-Cookie': cookies.write( url, HAD, TRY_SECONDS ) };

}
