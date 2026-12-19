// Coins (docs/world-drive.md, "Coins and your garage"; the rules are src/drive-app/coins-rules.js,
// which the page shares): what a player has to spend and what they've bought with it, kept in D1
// with the player, so it goes wherever their nickname (and their account) does.
//
// Coins earned are never kept: they're the player's XP / COIN_XP, the XP their level shows (xpOf:
// their account's best player's), which the Worker already holds to what could have been driven
// (progress.js's caps). What's spent is table coin_buys (migration 0029), the account's players'
// together, so a balance is the one less the other. A buy is one statement that checks the balance
// and writes the row together, so two buys at once can't spend the same coins twice.
//
// POST /api/coins { id, secret }: { coins, earned, spent, base, storms, prizes, mars, owned: [ ids ], drives }
// (drives: bonus Earth drives bought and not yet taken; base: what the Moon base has paid, base.js;
// storms what storm chasing has, storm-chase.js; prizes the flying courses' weekly prizes won: all
// three of which earned includes; and mars, the Mars colony's spaceport launches, colony.js).
// POST /api/coins/buy { id, secret, item }: the same after buying it, or 409 { reason: 'poor' |
// 'owned' | 'full' }.
// A bonus Earth drive is taken by a visit over its address's cap (index.js's visit, as a find's
// bonus is: one bonus a day an address, the day's cap for everyone still counted), and given back
// if the caps turn the visit away all the same.

import { HttpError, isObject, json, readJson, sha256Hex } from '../http.js';
import { COIN_XP, DRIVES_HELD, EARTH_DRIVE, itemOf, once } from '../../src/drive-app/coins-rules.js';
import { baseBlock } from '../../src/drive-app/base-rules.js';
import { authenticate, credentials, database, secretOk } from './players.js';
import { xpOf } from './progress.js';
import { baseOf } from './base.js';

// SQL for the ids of the players whose buys are player row `p`'s: their own, and with an account,
// all of the account's.
const MINE = p => `( SELECT q.id FROM players q WHERE q.id = ${ p }.id OR ( ${ p }.account_id IS NOT NULL AND q.account_id = ${ p }.account_id ) )`;
const SPENT = p => `( SELECT COALESCE( SUM( b.coins ), 0 ) FROM coin_buys b WHERE b.player_id IN ${ MINE( p ) } )`;
// Coins earned: the XP's, what the Moon base has paid (base.js, base_takes), and storm chasing.
const FROM_BASE = p => `( SELECT COALESCE( SUM( t.coins ), 0 ) FROM base_takes t WHERE t.player_id IN ${ MINE( p ) } )`;
// And what storm chasing has paid (storm-chase.js, storm_chases).
const FROM_STORMS = p => `( SELECT COALESCE( SUM( c.coins ), 0 ) FROM storm_chases c WHERE c.player_id IN ${ MINE( p ) } )`;
// And the flying courses' weekly prizes (challenges.js's payCourses, course_prizes).
const FROM_PRIZES = p => `( SELECT COALESCE( SUM( z.coins ), 0 ) FROM course_prizes z WHERE z.player_id IN ${ MINE( p ) } )`;
// And the Mars colony's spaceport launches (colony.js's exportColony, colony_exports).
const FROM_COLONY = p => `( SELECT COALESCE( SUM( x.coins ), 0 ) FROM colony_exports x WHERE x.player_id IN ${ MINE( p ) } )`;
const EARNED = p => `( ( ${ xpOf( p ) } ) / ${ COIN_XP } + ${ FROM_BASE( p ) } + ${ FROM_STORMS( p ) } + ${ FROM_PRIZES( p ) } + ${ FROM_COLONY( p ) } )`;
export { MINE };

export async function postCoins( { request, env } ) {

	const db = database( env );
	const body = await readJson( request, 2048 );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );
	const { id, secret } = credentials( body );
	await limit( env, id );
	await authenticate( db, id, secret );
	return json( await stateOf( db, id ) );

}

export async function buyWithCoins( { request, env, now } ) {

	const db = database( env );
	const body = await readJson( request, 2048 );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );
	const { id, secret } = credentials( body );
	const item = itemOf( body.item );
	if ( ! item ) throw new HttpError( 400, 'Bad request' );
	await limit( env, id );
	// The player checked and, for a base build of a level, the base read, at once (one wait for D1,
	// not two; what's read is only used once the secret's right).
	const [ , before ] = await Promise.all( [
		authenticate( db, id, secret ),
		item.kind === 'base' && item.level ? stateOf( db, id ) : null,
	] );
	// Bought only if the balance covers it and, for what's had once, none of the account's players
	// has it (the index keeps each player to one row of it as well); a drive only while fewer than
	// DRIVES_HELD are waiting.
	// A build of a higher base level than the base has reached: refused (what's spent on the base only
	// grows, so reading it first is safe).
	if ( before ) {

		if ( baseBlock( new Set( before.owned ), item.id ) === 'level' ) throw new HttpError( 409, 'Your base isn\'t big enough for that yet', { reason: 'level', ...before } );

	}

	const needs = item.kind === 'base' && item.needs ? ` AND EXISTS ( SELECT 1 FROM coin_buys b WHERE b.item = '${ item.needs }' AND b.player_id IN ${ MINE( 'p' ) } )` : '';
	const which = once( item.id )
		? `NOT EXISTS ( SELECT 1 FROM coin_buys b WHERE b.item = ?2 AND b.player_id IN ${ MINE( 'p' ) } )`
		: `( SELECT COUNT(*) FROM coin_buys b WHERE b.item = ?2 AND b.used_at IS NULL AND b.player_id IN ${ MINE( 'p' ) } ) < ${ DRIVES_HELD }`;
	const result = await db.prepare( `INSERT INTO coin_buys ( player_id, item, coins, at )
		SELECT p.id, ?2, ?3, ?4 FROM players p WHERE p.id = ?1 AND ${ EARNED( 'p' ) } - ${ SPENT( 'p' ) } >= ?3 AND ${ which }${ needs }
		ON CONFLICT DO NOTHING` ).bind( id, item.id, item.price, now ).run();
	// The coins after, and for a base build the base too, so the page needn't ask for it again
	// (moonBase: `base` is already the coins the base has paid).
	const [ state, moonBase ] = await Promise.all( [ stateOf( db, id ), item.kind === 'base' && result.meta?.changes === 1 ? baseOf( db, id, now ) : null ] );
	if ( result.meta?.changes !== 1 ) {

		const reason = once( item.id ) && state.owned.includes( item.id ) ? 'owned' : item.id === EARTH_DRIVE && state.drives >= DRIVES_HELD ? 'full' : item.needs && ! state.owned.includes( item.needs ) ? 'needs' : 'poor';
		throw new HttpError( 409, reason === 'owned' ? 'You have that already' : reason === 'full' ? `You have ${ DRIVES_HELD } drives waiting already` : reason === 'needs' ? 'Build what it needs first' : 'Not enough coins', { reason, ...state } );

	}

	return json( { ...state, bought: item.id, ...moonBase ? { moonBase } : {} } );

}

// { coins, earned, spent, owned, drives } for player `id`.
export async function stateOf( db, id ) {

	const [ sums, rows ] = await db.batch( [
		db.prepare( `SELECT ${ EARNED( 'p' ) } AS earned, ${ SPENT( 'p' ) } AS spent, ${ FROM_BASE( 'p' ) } AS base, ${ FROM_STORMS( 'p' ) } AS storms, ${ FROM_PRIZES( 'p' ) } AS prizes, ${ FROM_COLONY( 'p' ) } AS mars FROM players p WHERE p.id = ?1` ).bind( id ),
		db.prepare( `SELECT b.item, COUNT(*) AS n, SUM( b.used_at IS NULL ) AS waiting FROM coin_buys b, players p WHERE p.id = ?1 AND b.player_id IN ${ MINE( 'p' ) } GROUP BY b.item` ).bind( id ),
	] );
	const { earned = 0, spent = 0, base = 0, storms = 0, prizes = 0, mars = 0 } = sums.results[ 0 ] ?? {};
	const owned = [];
	let drives = 0;
	for ( const row of rows.results ) {

		if ( row.item === EARTH_DRIVE ) drives = row.waiting ?? 0;
		else owned.push( row.item );

	}

	return { coins: Math.max( 0, earned - spent ), earned, spent, base, storms, prizes, mars, owned, drives };

}

// Takes one of `player`'s ({ id, secret }) bonus Earth drives bought with coins: the row's id, or
// null (no such player, the wrong secret, none waiting, or the table not there yet).
export async function takeCoinDrive( db, player, now ) {

	try {

		const row = await db.prepare( `UPDATE coin_buys SET used_at = ?3 WHERE id = (
			SELECT b.id FROM coin_buys b, players p WHERE p.id = ?1 AND ${ secretOk( 'p', '?2' ) } AND b.item = '${ EARTH_DRIVE }' AND b.used_at IS NULL AND b.player_id IN ${ MINE( 'p' ) } ORDER BY b.id LIMIT 1
		) AND used_at IS NULL RETURNING id` ).bind( player.id, await sha256Hex( player.secret ), now ).first();
		return row?.id ?? null;

	} catch ( err ) {

		console.error( 'Coin drive', err?.name, err?.message );
		return null;

	}

}

// Gives back a drive taken for a visit the caps then turned away.
export async function giveBackCoinDrive( db, row ) {

	try {

		await db.prepare( 'UPDATE coin_buys SET used_at = NULL WHERE id = ?1' ).bind( row ).run();

	} catch ( err ) {

		console.error( 'Coin drive back', err?.name, err?.message );

	}

}

export { limit as limitCoins };

// Coin asks have a limiter of their own, COIN_ASKS (by player; the progress reports' 10 a minute
// was too few for a few buys in a row on the Moon base, 2026-12-18), or the progress reports'
// where it isn't bound.
async function limit( env, id ) {

	const limiter = env.COIN_ASKS ?? env.PROGRESS_POSTS;
	if ( limiter && ! ( await limiter.limit( { key: `coins:${ id }` } ) ).success ) {

		throw new HttpError( 429, 'Too many asks. Try again in a minute', { retryAfter: 60 }, { 'Retry-After': '60' } );

	}

}
