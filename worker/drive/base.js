// Your Moon base (docs/world-drive.md, "Your Moon base"; the rules are src/drive-app/base-rules.js,
// which the page shares): what the base's buildings have made, collecting it, and selling ice
// driven home. Every coin it pays is worked out here, from this Worker's clock: the buildings'
// buy times (coin_buys) and their collections (base_takes, migration 0031). The page only says what
// to collect; never how much.
//
// POST /api/base { id, secret }: the base's state ({ now, day, cap, today, producers }).
// POST /api/base/collect { id, secret, building }: a crop or helium building's harvest (paid at
// once), or a tank of ice picked up at its drill (on the car's roof till it's sold). 409 { reason:
// 'empty' | 'cap' | 'carrying' | 'missing' }.
// POST /api/base/sell { id, secret, building }: the tank from `building` sold at the garage. 409
// { reason: 'none' | 'early' | 'cap' }.
// Each answers the base's state after it, with what it did (got: { coins, units }).

import { HttpError, isObject, json, readJson } from '../http.js';
import { BASE_DAY_CAP, PRODUCERS, baseItem, clockAfter, dayOf, harvest, haulMs, producerOf, stockOf } from '../../src/drive-app/base-rules.js';
import { authenticate, credentials, database } from './players.js';
import { MINE, limitCoins } from './coins.js';

export async function postBase( { request, env, now } ) {

	const { db, id } = await asker( request, env );
	return json( await baseOf( db, id, now ) );

}

export async function collectBase( { request, env, now } ) {

	const { db, id, body } = await asker( request, env );
	const building = PRODUCERS.includes( body.building ) ? body.building : null;
	if ( ! building ) throw new HttpError( 400, 'Bad request' );
	const base = await baseOf( db, id, now );
	const producer = base.producers.find( one => one.id === building );
	if ( ! producer ) refuse( 'missing', 'Build it first', base );
	const left = Math.max( 0, base.cap - base.today );
	const day = dayOf( now );
	let units;
	let coins;
	let clock;
	if ( producer.drill ) {

		if ( producer.carrying ) refuse( 'carrying', 'You\'re carrying its tank already: drive it home', base );
		if ( producer.stock < 1 ) refuse( 'empty', 'No tank full yet', base );
		units = 1;
		coins = 0;
		clock = clockAfter( producer, producer.clock, now, 1 );

	} else {

		( { units, coins, clock } = harvest( producer, producer.clock, now, left ) );
		if ( ! units ) refuse( producer.stock >= 1 ? 'cap' : 'empty', producer.stock >= 1 ? 'The Moon market has bought all it will today' : 'Nothing to harvest yet', base );

	}

	// Written only if nobody collected from it since it was read (two at once take it once), and
	// only within the day's cap.
	const result = await db.prepare( `INSERT INTO base_takes ( player_id, building, at, took, units, coins, day, sold_at )
		SELECT p.id, ?2, ?3, ?4, ?5, ?6, ?7, ?8 FROM players p WHERE p.id = ?1
		AND COALESCE( ( SELECT MAX( t.id ) FROM base_takes t WHERE t.building = ?2 AND t.player_id IN ${ MINE( 'p' ) } ), 0 ) = ?9
		AND ( SELECT COALESCE( SUM( t.coins ), 0 ) FROM base_takes t WHERE t.day = ?7 AND t.player_id IN ${ MINE( 'p' ) } ) + ?6 <= ?10` )
		.bind( id, building, Math.round( clock ), now, units, coins, day, producer.drill ? null : now, producer.last, BASE_DAY_CAP ).run();
	if ( result.meta?.changes !== 1 ) refuse( 'busy', 'That was collected just now', await baseOf( db, id, now ) );
	return json( { ...await baseOf( db, id, now ), got: { building, units, coins } } );

}

export async function sellBase( { request, env, now } ) {

	const { db, id, body } = await asker( request, env );
	const item = baseItem( body.building );
	if ( item?.makes !== 'ice' ) throw new HttpError( 400, 'Bad request' );
	const base = await baseOf( db, id, now );
	const producer = base.producers.find( one => one.id === item.id );
	if ( ! producer?.carrying ) refuse( 'none', 'No tank on the car', base );
	if ( now - producer.carrying.took < haulMs( item.id ) ) refuse( 'early', 'That tank can\'t have got home that fast', base );
	const left = Math.max( 0, base.cap - base.today );
	if ( left <= 0 ) refuse( 'cap', 'The Moon market has bought all it will today', base );
	const coins = Math.min( producer.pays, left );
	const day = dayOf( now );
	const result = await db.prepare( `UPDATE base_takes SET sold_at = ?2, coins = ?3, day = ?4 WHERE id = ?1 AND sold_at IS NULL
		AND ( SELECT COALESCE( SUM( t.coins ), 0 ) FROM base_takes t, players p WHERE p.id = ?5 AND t.day = ?4 AND t.player_id IN ${ MINE( 'p' ) } ) + ?3 <= ?6` )
		.bind( producer.carrying.row, now, coins, day, id, BASE_DAY_CAP ).run();
	if ( result.meta?.changes !== 1 ) refuse( 'busy', 'That was sold just now', await baseOf( db, id, now ) );
	return json( { ...await baseOf( db, id, now ), got: { building: item.id, units: 1, coins } } );

}

// The base of player `id` at `now`: { now, day, cap, today (coins the base paid today), producers:
// [ { id, rate, hold, pays, drill, clock, stock, last (its latest row's id or 0), carrying: { row,
// took } or null } ] }.
export async function baseOf( db, id, now ) {

	const day = dayOf( now );
	const [ buys, takes, today ] = await db.batch( [
		db.prepare( `SELECT b.item, MIN( b.at ) AS at FROM coin_buys b, players p WHERE p.id = ?1 AND b.player_id IN ${ MINE( 'p' ) } GROUP BY b.item` ).bind( id ),
		db.prepare( `SELECT t.id, t.building, t.at, t.took, t.sold_at FROM base_takes t, players p WHERE p.id = ?1 AND t.player_id IN ${ MINE( 'p' ) }
			AND t.id IN ( SELECT MAX( u.id ) FROM base_takes u WHERE u.player_id IN ${ MINE( 'p' ) } GROUP BY u.building )` ).bind( id ),
		db.prepare( `SELECT COALESCE( SUM( t.coins ), 0 ) AS coins FROM base_takes t, players p WHERE p.id = ?1 AND t.day = ?2 AND t.player_id IN ${ MINE( 'p' ) }` ).bind( id, day ),
	] );
	const bought = new Map( buys.results.map( row => [ row.item, row.at ] ) );
	const owned = new Set( bought.keys() );
	const last = new Map( takes.results.map( row => [ row.building, row ] ) );
	const producers = [];
	for ( const building of PRODUCERS ) {

		const producer = producerOf( building, owned );
		if ( ! producer ) continue;
		const row = last.get( building );
		const clock = row ? row.at : bought.get( building );
		const carrying = row && producer.drill && row.sold_at == null ? { row: row.id, took: row.took } : null;
		producers.push( { ...producer, clock, stock: stockOf( producer, clock, now ), last: row?.id ?? 0, carrying } );

	}

	return { now, day, cap: BASE_DAY_CAP, today: today.results[ 0 ]?.coins ?? 0, producers };

}

async function asker( request, env ) {

	const db = database( env );
	const body = await readJson( request, 2048 );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );
	const { id, secret } = credentials( body );
	await limitCoins( env, id );
	await authenticate( db, id, secret );
	return { db, id, body };

}

function refuse( reason, message, base ) {

	throw new HttpError( 409, message, { reason, ...base } );

}
