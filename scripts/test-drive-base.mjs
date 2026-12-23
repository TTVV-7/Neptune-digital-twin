// node --test scripts/test-drive-base.mjs: your Moon base (src/drive-app/base-rules.js,
// worker/drive/base.js, docs/world-drive.md "Your Moon base"): buildings bought with coins, what
// they make by the Worker's clock, storage, no day's cap, ice driven home, and the coins the base
// pays counted in the balance. Over node's SQLite with the Worker's own migrations, as D1 runs them.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import { BASE, CRATERS, HOLD_HOURS, HOUR, LEVELS, LOG, MK_OF, PRODUCERS, STARTERS, firstClock, nextBuild, boostOf, levelOf, logDone, logProgress, mkOf, rankOf, worthOf, clockAfter, harvest, haulMs, metresHome, producerOf, stockOf } from '../src/drive-app/base-rules.js';
import { canBuy, itemOf } from '../src/drive-app/coins-rules.js';
import { buyWithCoins, stateOf } from '../worker/drive/coins.js';
import { claimLog, collectBase, postBase, sellBase } from '../worker/drive/base.js';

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
// Building `id`'s first store (a starter's comes full) taken at T0, as if it had been: what it
// makes from then on is what's tested.
const taken = ( base, me, id ) => base.db.prepare( 'INSERT INTO base_takes ( player_id, building, at, took, units, coins, day, sold_at ) VALUES ( ?, ?, ?, ?, 0, 0, \'2026-12-10\', ? )' ).run( me.id, id, T0, T0, T0 );
const buy = ( base, me, item, now = T0 ) => ask( buyWithCoins, base, { ...me, item }, now );
const collect = ( base, me, building, now ) => ask( collectBase, base, { ...me, building }, now );
const sell = ( base, me, building, now ) => ask( sellBase, base, { ...me, building }, now );
const claim = ( base, me, goal, now ) => ask( claimLog, base, { ...me, goal }, now );

describe( 'Moon base', () => {

	test( 'the rules: prices, rates, storage, boosts, the craters', () => {

		assert.deepEqual( BASE.filter( item => ! item.mkOf ).map( item => item.price ), [ 250, 300, 400, 600, 700, 1000, 1500, 1500, 1500, 2000, 3000, 3500, 4000, 5000, 12000, 3000, 4000, 7500, 8000, 10000, 25000, 30000, 50000 ] );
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
		// A harvest takes all that's made; taking 2 of 6 would move the clock on by 2's worth.
		assert.deepEqual( harvest( house, 0, 2 * HOUR ), { units: 6, coins: 6, clock: 2 * HOUR } );
		assert.equal( clockAfter( house, 0, 2 * HOUR, 2 ), 2 / 3 * HOUR );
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

		assert.deepEqual( LEVELS.map( level => level.from ), [ 0, 5000, 15000, 35000, 75000, 250000 ] );
		assert.equal( levelOf( new Set() ).name, 'Outpost' );
		const early = new Set( [ 'base-greenhouse', 'base-drill-near', 'base-solar', 'base-dome' ] );
		assert.equal( worthOf( early ), 1550 );
		assert.equal( levelOf( early ).next.name, 'Colony' );
		assert.equal( canBuy( { coins: 99999, owned: early, drives: 0 }, 'base-habitat' ), 'level' );
		const colony = new Set( [ ...early, 'base-statue' ] );
		assert.equal( levelOf( colony ).name, 'Colony' );
		assert.equal( canBuy( { coins: 99999, owned: colony, drives: 0 }, 'base-habitat' ), 'buy' );
		assert.equal( canBuy( { coins: 99999, owned: colony, drives: 0 }, 'base-mass-driver' ), 'level' );
		// The habitat doubles what pets do in the greenhouse.
		assert.equal( producerOf( 'base-greenhouse', new Set( [ 'base-greenhouse', 'base-habitat', 'pet-pup' ] ) ).rate.toFixed( 2 ), '3.60' );
		// No building says it raises a day's cap: there's none.
		for ( const item of BASE ) assert.ok( ! item.cap && ! /a day$|more coins a day/.test( item.does ), item.id );
		// Owning every building reaches Spaceport; with every Mk upgrade too, the Moon capital.
		assert.equal( levelOf( new Set( BASE.filter( item => ! item.mkOf ).map( item => item.id ) ) ).name, 'Spaceport' );
		assert.equal( levelOf( new Set( BASE.map( item => item.id ) ) ).name, 'Moon capital' );
		assert.equal( canBuy( { coins: 999999, owned: new Set( BASE.filter( item => ! item.level || item.level < 5 ).map( item => item.id ) ), drives: 0 }, 'base-launch' ), 'buy' );
		// The robo-hauler: a tank from each crater drill a day, in coins.
		const hauler = producerOf( 'base-hauler', new Set( [ 'base-drill-near', 'base-drill-far', 'base-hauler' ] ) );
		assert.equal( hauler.rate, 90 / 24 );
		assert.equal( hauler.hold, 90 );
		assert.equal( hauler.drill, false );

	} );

	test( 'the Worker holds builds to the base\'s level, and answers no cap', async () => {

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
		assert.equal( body.cap, undefined );
		assert.ok( body.producers.some( one => one.id === 'base-hauler' ) );
		answer = await collect( base, me, 'base-hauler', T0 + 12 * HOUR );
		assert.equal( answer.status, 200 );
		assert.equal( answer.body.got.coins, 45 );

	} );

	test( 'Shackleton: a tank a day, sold after a flight home', async () => {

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
		taken( base, me, 'base-greenhouse' );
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

	test( 'the two starters come with one full store, once; the rest fill from empty', async () => {

		const base = d1();
		const me = player( base, 5 * 5000 );
		for ( const item of [ 'base-greenhouse', 'base-drill-near', 'base-solar', 'base-helium' ] ) await buy( base, me, item );
		let answer = await collect( base, me, 'base-greenhouse', T0 + 1000 );
		assert.equal( answer.status, 200 );
		assert.equal( answer.body.got.coins, 45 );
		assert.equal( ( await collect( base, me, 'base-greenhouse', T0 + 2000 ) ).body.reason, 'empty' );
		// The drill: its tanks, one after the other, each driven home; then no more.
		for ( const at of [ 1000, 200000 ] ) {

			assert.equal( ( await collect( base, me, 'base-drill-near', T0 + at ) ).status, 200 );
			assert.equal( ( await sell( base, me, 'base-drill-near', T0 + at + 120000 ) ).body.got.coins, 30 );

		}
		assert.equal( ( await collect( base, me, 'base-drill-near', T0 + 400000 ) ).body.reason, 'empty' );
		assert.equal( ( await collect( base, me, 'base-helium', T0 + 1000 ) ).body.reason, 'empty' );
		for ( const id of PRODUCERS ) assert.equal( firstClock( { id, hold: 6, rate: 3 }, T0 ), STARTERS.includes( id ) ? T0 - 2 * HOUR : T0 );

	} );

	test( 'the next build: something that makes coins first, then the best that can be bought', () => {

		assert.deepEqual( [ nextBuild( new Set(), 90 ).item.id, nextBuild( new Set(), 90 ).need ], [ 'base-greenhouse', 160 ] );
		assert.equal( nextBuild( new Set(), 450 ).item.id, 'base-greenhouse' );
		assert.deepEqual( [ nextBuild( new Set( [ 'base-greenhouse' ] ), 420 ).item.id, nextBuild( new Set( [ 'base-greenhouse' ] ), 420 ).need ], [ 'base-drill-near', 0 ] );
		assert.equal( nextBuild( new Set( [ 'base-greenhouse' ] ), 100 ).need, 200 );
		assert.equal( nextBuild( new Set( BASE.map( item => item.id ) ), 1e6 ), null );

	} );

	test( 'no day\'s cap: the base pays all it makes, past the old 300', async () => {

		const base = d1();
		const me = player( base, 5 * 10000 );
		for ( const item of [ 'base-greenhouse', 'base-dome', 'base-solar', 'base-solar-farm', 'base-helium' ] ) assert.equal( ( await buy( base, me, item ) ).status, 200, item );
		taken( base, me, 'base-greenhouse' );
		// 12 h: the greenhouse holds 108 (9 an hour), the harvester 144 (12 an hour).
		const noon = T0 + 12 * HOUR - 1;
		let answer = await collect( base, me, 'base-helium', noon );
		assert.equal( answer.body.got.coins, 143 );
		answer = await collect( base, me, 'base-greenhouse', noon );
		assert.equal( answer.body.got.coins, 107 );
		answer = await collect( base, me, 'base-helium', noon + 8 * HOUR );
		assert.equal( answer.body.got.coins, 96 );
		answer = await collect( base, me, 'base-greenhouse', noon + 11 * HOUR );
		assert.equal( answer.status, 200 );
		assert.equal( answer.body.got.coins, 99 );
		assert.equal( answer.body.today, 143 + 107 + 96 + 99 );
		assert.equal( answer.body.cap, undefined );
		// Still only what's made: again at once, nothing.
		assert.equal( ( await collect( base, me, 'base-greenhouse', noon + 11 * HOUR ) ).body.reason, 'empty' );

	} );

	test( 'ice: picked up at the drill, sold at the garage, never faster than a drive home', async () => {

		const base = d1();
		const me = player( base, 5 * 2000 );
		assert.equal( ( await buy( base, me, 'base-drill-near' ) ).status, 200 );
		taken( base, me, 'base-drill-near' );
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

	test( 'Mk upgrades: prices, what they need, what they make', () => {

		const mks = BASE.filter( item => item.mkOf );
		assert.equal( mks.length, 16 );
		assert.deepEqual( mks.filter( item => item.mkOf === 'base-greenhouse' ).map( item => item.price ), [ 500, 1250, 3000, 7500 ] );
		assert.deepEqual( mks.filter( item => item.mkOf === 'base-helium' ).map( item => item.price ), [ 3000, 7500, 18000, 45000 ] );
		for ( const item of mks ) assert.equal( itemOf( item.id ).kind, 'base', item.id );
		const house = new Set( [ 'base-greenhouse' ] );
		assert.equal( canBuy( { coins: 99999, owned: house, drives: 0 }, 'base-helium-mk2' ), 'needs' );
		assert.equal( canBuy( { coins: 99999, owned: house, drives: 0 }, 'base-greenhouse-mk2' ), 'buy' );
		// Mk III opens at Colony.
		const mk2 = new Set( [ ...house, 'base-greenhouse-mk2' ] );
		assert.equal( canBuy( { coins: 99999, owned: mk2, drives: 0 }, 'base-greenhouse-mk3' ), 'level' );
		assert.equal( mkOf( 'base-greenhouse', mk2 ), 2 );
		// +25% a Mk, and the store as much more; a drill's a tank more a Mk.
		assert.equal( producerOf( 'base-greenhouse', mk2 ).rate, 3.75 );
		assert.equal( producerOf( 'base-greenhouse', mk2 ).hold, 45 );
		const five = new Set( [ 'base-drill-far', 'base-drill-far-2', ...[ 2, 3, 4, 5 ].map( n => `base-drill-far-mk${ n }` ) ] );
		assert.equal( producerOf( 'base-drill-far', five ).rate, 2 / 3 );
		assert.equal( producerOf( 'base-drill-far', five ).hold, 8 );
		// A maxed base, collected once a day: under the price of an Earth drive (3,000) a day.
		const all = new Set( [ ...BASE.map( item => item.id ), 'pet-pup', 'pet-cat', 'pet-bot' ] );
		const day = [ 'base-greenhouse', 'base-helium', 'base-drill-near', 'base-drill-far', 'base-shackleton', 'base-hauler' ]
			.map( id => producerOf( id, all ) ).reduce( ( sum, one ) => sum + Math.min( one.hold, one.rate * 24 ) * one.pays, 0 );
		assert.ok( day < 3000, String( day ) );
		assert.deepEqual( MK_OF.map( of => mkOf( of, all ) ), [ 5, 5, 5, 5 ] );

	} );

	test( 'Mk upgrades over the Worker: bought in order, the producer makes more', async () => {

		const base = d1();
		const me = player( base, 5 * 5000 );
		assert.equal( ( await buy( base, me, 'base-greenhouse-mk2' ) ).body.reason, 'needs' );
		assert.equal( ( await buy( base, me, 'base-greenhouse' ) ).status, 200 );
		taken( base, me, 'base-greenhouse' );
		assert.equal( ( await buy( base, me, 'base-greenhouse-mk2' ) ).status, 200 );
		assert.equal( ( await buy( base, me, 'base-greenhouse-mk3' ) ).body.reason, 'level' );
		const answer = await ask( postBase, base, me, T0 + 4 * HOUR );
		assert.equal( answer.body.producers[ 0 ].rate, 3.75 );
		assert.equal( Math.floor( answer.body.producers[ 0 ].stock ), 15 );

	} );

	test( 'the base log: goals, progress, claims paid once, ranks', async () => {

		assert.equal( new Set( LOG.map( one => one.id ) ).size, LOG.length );
		assert.equal( rankOf( 0 ).name, 'Cadet' );
		assert.equal( rankOf( LOG.length ).name, 'Moon Admiral' );
		assert.deepEqual( logProgress( LOG[ 1 ], new Set(), { made: { 'base-greenhouse': 40 } } ), { have: 40, need: 100 } );
		const base = d1();
		const me = player( base, 5 * 2000 );
		assert.equal( ( await claim( base, me, 'log-first', T0 ) ).body.reason, 'early' );
		assert.equal( ( await buy( base, me, 'base-greenhouse' ) ).status, 200 );
		assert.equal( ( await buy( base, me, 'base-drill-near' ) ).status, 200 );
		let answer = await claim( base, me, 'log-first', T0 );
		assert.equal( answer.status, 200 );
		assert.equal( answer.body.got.coins, 50 );
		assert.deepEqual( answer.body.log.claimed, [ 'log-first' ] );
		assert.equal( ( await claim( base, me, 'log-first', T0 + 1 ) ).body.reason, 'claimed' );
		assert.equal( ( await claim( base, me, 'not-a-goal', T0 ) ).status, 400 );
		// Paid like the base's other coins: in the balance.
		assert.equal( ( await stateOf( base.DB, me.id ) ).base, 50 );
		// Potatoes count what's harvested; ice what's sold.
		await collect( base, me, 'base-greenhouse', T0 + 12 * HOUR );
		await collect( base, me, 'base-drill-near', T0 + 12 * HOUR );
		answer = await sell( base, me, 'base-drill-near', T0 + 12 * HOUR + 120000 );
		assert.equal( answer.body.log.made[ 'base-greenhouse' ], 36 );
		assert.equal( answer.body.log.ice, 1 );
		assert.equal( answer.body.log.made[ 'log:log-first' ], undefined );
		assert.ok( ! logDone( LOG[ 1 ], new Set( answer.body.owned ), answer.body.log ) );
		assert.equal( ( await claim( base, me, 'log-potato-1', T0 + 13 * HOUR ) ).body.reason, 'early' );
		// The claimed row doesn't stop the building being collected.
		assert.equal( ( await collect( base, me, 'base-greenhouse', T0 + 50 * HOUR ) ).status, 200 );

	} );

	test( 'answers carry what the page would ask for next (2026-12-18: buys felt slow, hit the limit)', async () => {

		const base = d1();
		const me = player( base, 5 * 1000 );
		// A base build's answer has the base after it: the greenhouse making from now.
		let answer = await buy( base, me, 'base-greenhouse' );
		assert.equal( answer.status, 200 );
		assert.deepEqual( answer.body.moonBase.producers.map( one => one.id ), [ 'base-greenhouse' ] );
		assert.equal( answer.body.coins, 1000 - 250 );
		taken( base, me, 'base-greenhouse' );
		// A look's doesn't, and a refused build has none (its coins only).
		assert.equal( ( await buy( base, me, 'base-dome' ) ).body.moonBase.owned.includes( 'base-dome' ), true );
		answer = await buy( base, me, 'base-dome' );
		assert.equal( answer.body.reason, 'owned' );
		assert.equal( answer.body.moonBase, undefined );
		// A collect's answer has the coins after it, so the page needn't ask for its balance.
		answer = await collect( base, me, 'base-greenhouse', T0 + 2 * HOUR );
		assert.equal( answer.status, 200 );
		assert.equal( answer.body.coins.base, 12 );
		assert.equal( answer.body.coins.coins, 1000 + 12 - 250 - 600 );
		// A wrong secret still reads nothing, the level check running beside it.
		assert.equal( ( await buy( base, { id: me.id, secret: 'x'.repeat( 32 ) }, 'base-road' ) ).status, 403 );

	} );

	test( 'coin asks have their own limiter, 60 a minute', async () => {

		const config = readFileSync( new URL( '../wrangler.drive.jsonc', import.meta.url ), 'utf8' );
		assert.match( config, /"name": "COIN_ASKS", "namespace_id": "\d+", "simple": \{ "limit": 60, "period": 60 \}/ );
		const ids = [ ...config.matchAll( /"namespace_id": "(\d+)"/g ) ].map( m => m[ 1 ] );
		assert.equal( new Set( ids ).size, ids.length, 'each limiter its own namespace' );
		const base = d1();
		const me = player( base, 5 * 1000 );
		const keys = [];
		const env = { DB: base.DB, COIN_ASKS: { limit: async ( { key } ) => ( keys.push( key ), { success: keys.length <= 1 } ) }, PROGRESS_POSTS: { limit: async () => assert.fail( 'not the progress reports\' limiter' ) } };
		const asked = async () => {

			try {

				const request = new Request( 'https://worlddrive.app/api/base', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( { ...me, building: 'base-greenhouse' } ) } );
				return ( await collectBase( { request, env, now: T0 } ) ).status;

			} catch ( err ) {

				return err.status;

			}

		};
		assert.equal( await asked(), 409 );
		assert.equal( await asked(), 429 );
		assert.deepEqual( keys, [ `coins:${ me.id }`, `coins:${ me.id }` ] );

	} );

	test( 'only what\'s bought makes anything, and only the player\'s own', async () => {

		const base = d1();
		const me = player( base, 5 * 100 );
		assert.equal( ( await collect( base, me, 'base-greenhouse', T0 + HOUR ) ).body.reason, 'missing' );
		assert.equal( ( await buy( base, me, 'base-greenhouse' ) ).body.reason, 'poor' );
		assert.equal( ( await collect( base, me, 'not-a-building', T0 ) ).status, 400 );
		assert.equal( ( await collect( base, { id: me.id, secret: 'x'.repeat( 32 ) }, 'base-greenhouse', T0 ) ).status, 403 );

	} );

} );
