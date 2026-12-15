// node --test scripts/test-drive-base.mjs: your Moon base (src/drive-app/base-rules.js,
// worker/drive/base.js, docs/world-drive.md "Your Moon base"): buildings bought with coins, what
// they make by the Worker's clock, storage, the day's cap, ice driven home, and the coins the base
// pays counted in the balance. Over node's SQLite with the Worker's own migrations, as D1 runs them.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import { BASE, BASE_DAY_CAP, CRATERS, HOLD_HOURS, HOUR, LEVELS, boostOf, capAdds, capOf, levelOf, worthOf, clockAfter, harvest, haulMs, metresHome, producerOf, stockOf } from '../src/drive-app/base-rules.js';
import { canBuy, itemOf } from '../src/drive-app/coins-rules.js';
import { buyWithCoins, stateOf } from '../worker/drive/coins.js';
import { collectBase, postBase, sellBase } from '../worker/drive/base.js';

function d1() {

	const db = new DatabaseSync( ':memory:' );
	const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
	for ( const file of readdirSync( migrations ).sort() ) db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) );
	const statement = ( sql, values = [] ) => ( {
		bind: ( ...bound ) => statement( sql, bound ),
		first: async () => db.prepare( sql ).get( ...values ) ?? null,
		all: async () => ( { results: db.prepare( sql ).all( ...values ) } ),
		run: async () => ( { meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } } ),
	} );
	return { db, DB: { prepare: sql => statement( sql ), batch: async list => Promise.all( list.map( s => s.all() ) ) } };

}

let made = 0;
function player( { db }, xp ) {

	made ++;
	const id = `BasePlayer${ String( made ).padStart( 6, '0' ) }`;
	const secret = String( made % 10 ).repeat( 32 );
	db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at, xp ) VALUES ( ?, ?, ?, ?, 0, 0, ? )' )
		.run( id, `Base ${ made }`, `base${ made }`, createHash( 'sha256' ).update( secret ).digest( 'hex' ), xp );
	return { id, secret };

}

// Just after midnight UTC, so the day's hours stay that day.
const T0 = Date.UTC( 2026, 11, 10, 0, 30 );
const ask = async ( handler, base, body, now ) => {

	try {

		const request = new Request( 'https://worlddrive.app/api/base', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body ) } );
		const res = await handler( { request, env: { DB: base.DB }, now } );
		return { status: res.status, body: await res.json() };

	} catch ( err ) {

		return { status: err.status, body: { error: err.message, ...err.extra } };

	}

};
const buy = ( base, me, item, now = T0 ) => ask( buyWithCoins, base, { ...me, item }, now );
const collect = ( base, me, building, now ) => ask( collectBase, base, { ...me, building }, now );
const sell = ( base, me, building, now ) => ask( sellBase, base, { ...me, building }, now );

describe( 'Moon base', () => {

	test( 'the rules: prices, rates, storage, boosts, the craters', () => {

		assert.equal( BASE_DAY_CAP, 300 );
		assert.deepEqual( BASE.map( item => item.price ), [ 250, 300, 400, 600, 700, 1000, 1500, 1500, 1500, 2000, 3000, 3500, 4000, 5000, 12000, 3000, 4000, 7500, 8000, 10000, 25000, 30000, 50000 ] );
		for ( const item of BASE ) assert.equal( itemOf( item.id ).kind, 'base', item.id );
		const owned = new Set( [ 'base-greenhouse' ] );
		const house = producerOf( 'base-greenhouse', owned );
		assert.equal( house.rate, 3 );
		assert.equal( house.hold, 3 * HOLD_HOURS );
		assert.equal( stockOf( house, 0, 2 * HOUR ), 6 );
		assert.equal( stockOf( house, 0, 100 * HOUR ), house.hold );
		assert.equal( producerOf( 'base-greenhouse', new Set( [ 'base-greenhouse', 'base-dome' ] ) ).rate, 6 );
		assert.equal( boostOf( new Set( [ 'base-solar' ] ) ), 1.25 );
		assert.equal( boostOf( new Set( [ 'base-solar', 'base-solar-farm' ] ) ), 1.5 );
		assert.equal( producerOf( 'base-greenhouse', new Set( [ 'base-greenhouse', 'pet-pup', 'pet-cat' ] ) ).rate.toFixed( 2 ), '3.60' );
		assert.equal( producerOf( 'base-helium', owned ), null );
		// What's over the cap waits: taking 2 of 6 moves the clock on by 2's worth.
		assert.deepEqual( harvest( house, 0, 2 * HOUR, 2 ), { units: 2, coins: 2, clock: 2 / 3 * HOUR } );
		// A full store's clock catches up first: a week away pays as a full store does.
		assert.equal( clockAfter( house, 0, 1000 * HOUR, 0 ), 1000 * HOUR - HOLD_HOURS * HOUR );
		// Craters are where they're said to be, and their tanks take time to drive home.
		assert.ok( Math.abs( metresHome( CRATERS.near ) - 1770 ) < 100 );
		assert.ok( Math.abs( metresHome( CRATERS.far ) - 6350 ) < 150 );
		assert.ok( haulMs( 'base-drill-near' ) > 10000 && haulMs( 'base-drill-far' ) > 45000 );
		// What needs something first can't be bought before it.
		assert.equal( canBuy( { coins: 9999, owned: new Set(), drives: 0 }, 'base-dome' ), 'needs' );
		assert.equal( canBuy( { coins: 9999, owned: new Set( [ 'base-greenhouse' ] ), drives: 0 }, 'base-dome' ), 'buy' );

	} );

	test( 'the late game: bigger stores, the refinery, Shackleton', () => {

		const all = new Set( BASE.map( item => item.id ) );
		// Bigger stores: 24 hours, 4 tanks; the refinery's 50% on the craters' ice, not Shackleton's.
		const house = producerOf( 'base-greenhouse', new Set( [ 'base-greenhouse', 'base-dome', 'base-ring' ] ) );
		assert.equal( house.hold, 6 * 24 );
		assert.equal( producerOf( 'base-helium', new Set( [ 'base-helium', 'base-helium-2' ] ) ).hold, 8 * 24 );
		assert.equal( producerOf( 'base-drill-near', new Set( [ 'base-drill-near', 'base-drill-near-2' ] ) ).hold, 4 );
		assert.equal( producerOf( 'base-drill-far', new Set( [ 'base-drill-far' ] ) ).hold, 2 );
		assert.equal( producerOf( 'base-drill-near', all ).pays, 45 );
		assert.equal( producerOf( 'base-drill-far', all ).pays, 90 );
		const pole = producerOf( 'base-shackleton', all );
		assert.deepEqual( [ pole.hold, pole.pays ], [ 1, 250 ] );
		assert.equal( stockOf( pole, 0, 16 * HOUR ).toFixed( 2 ), ( 16 * 1.5 / 24 ).toFixed( 2 ) );
		assert.equal( haulMs( 'base-shackleton' ), 90000 );
		assert.ok( metresHome( CRATERS.pole ) > 1500000 );
		// What needs what.
		assert.equal( canBuy( { coins: 99999, owned: new Set( [ 'base-drill-near' ] ), drives: 0 }, 'base-shackleton' ), 'needs' );
		assert.equal( canBuy( { coins: 99999, owned: new Set( [ 'base-drill-far' ] ), drives: 0 }, 'base-shackleton' ), 'buy' );
		assert.equal( canBuy( { coins: 99999, owned: new Set(), drives: 0 }, 'base-statue' ), 'buy' );

	} );

	test( 'the base grows: levels, the Colony\'s and the Settlement\'s builds', () => {

		assert.deepEqual( LEVELS.map( level => level.from ), [ 0, 5000, 15000, 35000, 75000 ] );
		assert.equal( levelOf( new Set() ).name, 'Outpost' );
		const early = new Set( [ 'base-greenhouse', 'base-drill-near', 'base-solar', 'base-dome' ] );
		assert.equal( worthOf( early ), 1550 );
		assert.equal( levelOf( early ).next.name, 'Colony' );
		assert.equal( canBuy( { coins: 99999, owned: early, drives: 0 }, 'base-habitat' ), 'level' );
		const colony = new Set( [ ...early, 'base-statue' ] );
		assert.equal( levelOf( colony ).name, 'Colony' );
		assert.equal( canBuy( { coins: 99999, owned: colony, drives: 0 }, 'base-habitat' ), 'buy' );
		assert.equal( canBuy( { coins: 99999, owned: colony, drives: 0 }, 'base-mass-driver' ), 'level' );
		// The habitat doubles what pets do in the greenhouse; the mass driver lifts the cap.
		assert.equal( producerOf( 'base-greenhouse', new Set( [ 'base-greenhouse', 'base-habitat', 'pet-pup' ] ) ).rate.toFixed( 2 ), '3.60' );
		// The day's cap grows with the base: 300, and 4% of each building's price (to 5), and 100
		// more for each cap builder.
		assert.equal( capOf( new Set() ), 300 );
		assert.equal( capOf( new Set( [ 'base-greenhouse' ] ) ), 310 );
		assert.equal( capOf( new Set( [ 'base-greenhouse', 'base-drill-near', 'base-drill-far', 'base-solar', 'base-helium' ] ) ), 425 );
		assert.equal( capOf( colony ), 300 + [ ...colony ].reduce( ( sum, id ) => sum + capAdds( id ), 0 ) );
		assert.equal( capAdds( 'base-statue' ), 480 );
		assert.equal( capAdds( 'base-mass-driver' ), 500 );
		assert.equal( capAdds( 'base-trade-port' ), 1300 );
		assert.equal( capAdds( 'base-launch' ), 2100 );
		assert.equal( capOf( new Set( BASE.map( item => item.id ) ) ), 7590 );
		// Each cap builder's words say what it adds.
		for ( const id of [ 'base-mass-driver', 'base-trade-port', 'base-launch' ] ) assert.ok( BASE.find( item => item.id === id ).does.includes( `${ capAdds( id ).toLocaleString( 'en-US' ) } more coins a day` ), id );
		// Owning everything reaches Spaceport.
		assert.equal( levelOf( new Set( BASE.map( item => item.id ) ) ).name, 'Spaceport' );
		assert.equal( canBuy( { coins: 999999, owned: new Set( BASE.filter( item => ! item.level || item.level < 5 ).map( item => item.id ) ), drives: 0 }, 'base-launch' ), 'buy' );
		// The robo-hauler: a tank from each crater drill a day, in coins.
		const hauler = producerOf( 'base-hauler', new Set( [ 'base-drill-near', 'base-drill-far', 'base-hauler' ] ) );
		assert.equal( hauler.rate, 90 / 24 );
		assert.equal( hauler.hold, 90 );
		assert.equal( hauler.drill, false );

	} );

	test( 'the Worker holds builds to the base\'s level, and the mass driver\'s cap', async () => {

		const base = d1();
		const me = player( base, 5 * 60000 );
		let answer = await buy( base, me, 'base-habitat' );
		assert.equal( answer.status, 409 );
		assert.equal( answer.body.reason, 'level' );
		for ( const item of [ 'base-greenhouse', 'base-drill-near', 'base-observatory', 'base-drill-far', 'base-dome', 'base-habitat' ] ) assert.equal( ( await buy( base, me, item ) ).status, 200, item );
		assert.equal( ( await buy( base, me, 'base-mass-driver' ) ).body.reason, 'level' );
		for ( const item of [ 'base-statue', 'base-mass-driver', 'base-hauler' ] ) assert.equal( ( await buy( base, me, item ) ).status, 200, item );
		const state = await postBase( { request: new Request( 'https://worlddrive.app/api/base', { method: 'POST', body: JSON.stringify( me ) } ), env: { DB: base.DB }, now: T0 + HOUR } );
		const body = await state.json();
		// 300, and greenhouse 10, East drill 10, observatory 140, Deep drill 30, big dome 25, habitat 160,
		// statue 480, mass driver 400 + 100, robo-hauler 300.
		assert.equal( body.cap, 1955 );
		assert.ok( body.producers.some( one => one.id === 'base-hauler' ) );
		answer = await collect( base, me, 'base-hauler', T0 + 12 * HOUR );
		assert.equal( answer.status, 200 );
		assert.equal( answer.body.got.coins, 45 );

	} );

	test( 'Shackleton: a tank a day, sold after a flight home, within the cap', async () => {

		const base = d1();
		const me = player( base, 5 * 20000 );
		for ( const item of [ 'base-drill-far', 'base-shackleton', 'base-refinery' ] ) assert.equal( ( await buy( base, me, item ) ).status, item === 'base-refinery' ? 409 : 200, item );
		assert.equal( ( await collect( base, me, 'base-shackleton', T0 + 12 * HOUR ) ).body.reason, 'empty' );
		assert.equal( ( await collect( base, me, 'base-shackleton', T0 + 24 * HOUR - 60000 ) ).body.reason, 'empty' );
		const later = T0 + 23 * HOUR + 59 * 60000 + 60001;
		assert.equal( ( await collect( base, me, 'base-shackleton', later ) ).status, 200 );
		assert.equal( ( await sell( base, me, 'base-shackleton', later + 30000 ) ).body.reason, 'early' );
		const answer = await sell( base, me, 'base-shackleton', later + 91000 );
		assert.equal( answer.status, 200 );
		assert.equal( answer.body.got.coins, 250 );

	} );

	test( 'a greenhouse makes coins by the Worker\'s clock, up to its store', async () => {

		const base = d1();
		const me = player( base, 5 * 1000 );
		assert.equal( ( await buy( base, me, 'base-greenhouse' ) ).status, 200 );
		assert.equal( ( await buy( base, me, 'base-dome' ) ).status, 200, 'the dome after the greenhouse' );
		let answer = await collect( base, me, 'base-greenhouse', T0 + 5 * 60 * 1000 );
		assert.equal( answer.status, 409 );
		assert.equal( answer.body.reason, 'empty' );
		answer = await collect( base, me, 'base-greenhouse', T0 + 2 * HOUR );
		assert.equal( answer.status, 200 );
		assert.deepEqual( answer.body.got, { building: 'base-greenhouse', units: 12, coins: 12 } );
		// Right after, nothing; the coins are in the balance.
		assert.equal( ( await collect( base, me, 'base-greenhouse', T0 + 2 * HOUR + 1000 ) ).body.reason, 'empty' );
		const state = await stateOf( base.DB, me.id );
		assert.equal( state.base, 12 );
		assert.equal( state.coins, 1000 + 12 - 250 - 600 );
		// Two days later: one full store (72), not 48 hours' worth.
		answer = await collect( base, me, 'base-greenhouse', T0 + 50 * HOUR );
		assert.equal( answer.body.got.coins, 72 );

	} );

	test( 'the day\'s cap holds; what\'s over waits for tomorrow', async () => {

		const base = d1();
		const me = player( base, 5 * 10000 );
		for ( const item of [ 'base-greenhouse', 'base-dome', 'base-solar', 'base-solar-farm', 'base-helium' ] ) assert.equal( ( await buy( base, me, item ) ).status, 200, item );
		// 12 h: the greenhouse holds 108 (9 an hour), the harvester 144 (12 an hour).
		const noon = T0 + 12 * HOUR - 1;
		let answer = await collect( base, me, 'base-helium', noon );
		assert.equal( answer.body.got.coins, 143 );
		answer = await collect( base, me, 'base-greenhouse', noon );
		assert.equal( answer.body.got.coins, 107 );
		// The cap is 300 + greenhouse 10, big dome 25, solar 15, solar farm 40, harvester 60: 450. Past
		// the old 300, still paid.
		const cap = 450;
		answer = await collect( base, me, 'base-helium', noon + 8 * HOUR );
		assert.equal( answer.body.cap, cap );
		assert.equal( answer.body.got.coins, 96 );
		answer = await collect( base, me, 'base-greenhouse', noon + 8 * HOUR );
		assert.equal( answer.body.got.coins, 72 );
		answer = await collect( base, me, 'base-helium', noon + 11 * HOUR );
		assert.equal( answer.body.got.coins, cap - 143 - 107 - 96 - 72 );
		answer = await collect( base, me, 'base-greenhouse', noon + 11 * HOUR );
		assert.equal( answer.status, 409 );
		assert.equal( answer.body.reason, 'cap' );
		assert.equal( answer.body.today, cap );
		// Tomorrow the greenhouse's store pays.
		answer = await collect( base, me, 'base-greenhouse', T0 + 24 * HOUR );
		assert.equal( answer.status, 200 );
		assert.ok( answer.body.got.coins > 30 );

	} );

	test( 'ice: picked up at the drill, sold at the garage, never faster than a drive home', async () => {

		const base = d1();
		const me = player( base, 5 * 2000 );
		assert.equal( ( await buy( base, me, 'base-drill-near' ) ).status, 200 );
		assert.equal( ( await collect( base, me, 'base-drill-near', T0 + HOUR ) ).body.reason, 'empty' );
		let answer = await collect( base, me, 'base-drill-near', T0 + 3 * HOUR );
		assert.equal( answer.status, 200 );
		assert.deepEqual( answer.body.got, { building: 'base-drill-near', units: 1, coins: 0 } );
		assert.ok( answer.body.producers.find( one => one.id === 'base-drill-near' ).carrying );
		// One tank at a time, and not sold the moment it's picked up.
		assert.equal( ( await collect( base, me, 'base-drill-near', T0 + 7 * HOUR ) ).body.reason, 'carrying' );
		assert.equal( ( await sell( base, me, 'base-drill-near', T0 + 3 * HOUR + 2000 ) ).body.reason, 'early' );
		answer = await sell( base, me, 'base-drill-near', T0 + 3 * HOUR + 120 * 1000 );
		assert.equal( answer.status, 200 );
		assert.equal( answer.body.got.coins, 30 );
		assert.equal( ( await sell( base, me, 'base-drill-near', T0 + 3 * HOUR + 130 * 1000 ) ).body.reason, 'none' );
		assert.equal( ( await stateOf( base.DB, me.id ) ).base, 30 );
		// The state shows the drill and today's coins.
		answer = await ask( postBase, base, me, T0 + 4 * HOUR );
		assert.equal( answer.body.today, 30 );
		assert.equal( answer.body.producers[ 0 ].id, 'base-drill-near' );

	} );

	test( 'only what\'s bought makes anything, and only the player\'s own', async () => {

		const base = d1();
		const me = player( base, 5 * 100 );
		assert.equal( ( await collect( base, me, 'base-greenhouse', T0 + HOUR ) ).body.reason, 'missing' );
		assert.equal( ( await buy( base, me, 'base-greenhouse' ) ).body.reason, 'poor' );
		assert.equal( ( await collect( base, me, 'not-a-building', T0 ) ).status, 400 );
		assert.equal( ( await collect( base, { id: me.id, secret: '0'.repeat( 32 ) }, 'base-greenhouse', T0 ) ).status, 403 );

	} );

} );
