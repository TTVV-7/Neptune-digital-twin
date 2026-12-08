// Bonus Earth drives for Discoveries (docs/world-drive.md, "What finding them earns"): a player who
// has found every Discovery on a world has one extra Earth drive for it, once, taken when their
// address has had the day's free one. The finds are the player's own, as the Worker keeps them
// (players.tallies, achievements.js: the page's word, within its caps), and what's been taken is
// table find_bonus (migration 0028), a row a world. The day's cap for everyone still applies, and an
// address has at most one bonus drive a day (BONUS_A_DAY), so however the finds were come by, the
// Maps bill can't grow past what the caps allow.

import { FINDS_ON } from '../../src/drive-app/finds-data.js';
import { readTallies } from '../../src/drive-app/achievement-rules.js';
import { PLAYER_ID, secretOk } from './players.js';
import { sha256Hex } from '../http.js';

// The most bonus drives an address takes in a UTC day, over its free ones.
export const BONUS_A_DAY = 1;

// The worlds whose every Discovery is among `finds` (ids), in FINDS_ON's order.
export function completedWorlds( finds ) {

	const have = new Set( finds ?? [] );
	return Object.keys( FINDS_ON ).filter( world => FINDS_ON[ world ].length > 0 && FINDS_ON[ world ].every( id => have.has( id ) ) );

}

// A visit's `player` ({ id, secret }), if it's the shape players are made in, else null: a bonus is
// only ever looked for, never a reason to turn a visit away.
export function playerOf( body ) {

	const player = body?.player;
	if ( ! player || typeof player !== 'object' ) return null;
	const { id, secret } = player;
	if ( typeof id !== 'string' || ! PLAYER_ID.test( id ) || typeof secret !== 'string' || ! /^[A-Za-z0-9_-]{32}$/.test( secret ) ) return null;
	return { id, secret };

}

// Takes one of `player`'s bonus drives, if they have one not yet taken: the world it's for, or null
// (no such player, the wrong secret, no world complete, all taken, or the table not there yet).
export async function takeBonus( db, player, now ) {

	try {

		const row = await db.prepare( `SELECT p.id, p.tallies FROM players p WHERE p.id = ?1 AND ${ secretOk( 'p', '?2' ) }` ).bind( player.id, await sha256Hex( player.secret ) ).first();
		if ( ! row ) return null;
		const taken = new Set( ( await db.prepare( 'SELECT world FROM find_bonus WHERE player_id = ?1' ).bind( row.id ).all() ).results.map( r => r.world ) );
		for ( const world of completedWorlds( readTallies( row.tallies ).finds ) ) {

			if ( taken.has( world ) ) continue;
			const result = await db.prepare( 'INSERT INTO find_bonus ( player_id, world, used_at ) VALUES ( ?1, ?2, ?3 ) ON CONFLICT DO NOTHING' ).bind( row.id, world, now ).run();
			if ( result.meta?.changes === 1 ) return world;

		}

		return null;

	} catch ( err ) {

		console.error( 'Find bonus', err?.name, err?.message );
		return null;

	}

}

// Gives back a bonus taken for a visit the caps then turned away.
export async function giveBack( db, player, world ) {

	try {

		await db.prepare( 'DELETE FROM find_bonus WHERE player_id = ?1 AND world = ?2' ).bind( player.id, world ).run();

	} catch ( err ) {

		console.error( 'Find bonus back', err?.name, err?.message );

	}

}
