// node --test scripts/test-drive-coins.mjs: coins (src/drive-app/coins-rules.js, worker/drive/coins.js,
// docs/world-drive.md "Coins and your garage"): coins from XP, prices, buying once, never past the
// balance, an account's players together, and bonus Earth drives taken and given back. Over node's
// SQLite with the Worker's own migrations, as D1 would run them.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import { COIN_XP, DECOR, HOMES, homeOf, PETS, WEAR, petAge, DRIVE_PRICE, DRIVES_HELD, EARTH_DRIVE, HOME, HOME_PLACE, LOOKS, canBuy, coinsOf, itemOf, lookBought, lookItem, lookPrice } from '../src/drive-app/coins-rules.js';
import { buyWithCoins, giveBackCoinDrive, postCoins, stateOf, takeCoinDrive } from '../worker/drive/coins.js';
import { isLocked } from '../src/drive-app/paint.js';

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
function player( { db }, xp, account = null ) {

	made ++;
	const id = `CoinPlayer${ String( made ).padStart( 6, '0' ) }`;
	const secret = String( made % 10 ).repeat( 32 );
	db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at, xp, account_id ) VALUES ( ?, ?, ?, ?, 0, 0, ?, ? )' )
		.run( id, `Coin ${ made }`, `coin${ made }`, createHash( 'sha256' ).update( secret ).digest( 'hex' ), xp, account );
	return { id, secret };

}

const request = body => new Request( 'https://worlddrive.app/api/coins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body ) } );
const ask = async ( handler, base, body ) => {

	try {

		const res = await handler( { request: request( body ), env: { DB: base.DB }, now: 1000 } );
		return { status: res.status, body: await res.json() };

	} catch ( err ) {

		return { status: err.status, body: { error: err.message, ...err.extra } };

	}

};

describe( 'coins', () => {

	test( 'coins come from XP, prices are Tom\'s', () => {

		assert.equal( COIN_XP, 5 );
		assert.equal( coinsOf( 0 ), 0 );
		assert.equal( coinsOf( 4 ), 0 );
		assert.equal( coinsOf( 1249 ), 249 );
		assert.equal( coinsOf( NaN ), 0 );
		assert.equal( DRIVE_PRICE, 3000 );
		for ( const item of DECOR ) assert.ok( item.price >= 50 && item.price <= 400, item.id );
		for ( const look of LOOKS ) assert.ok( look.price >= 100 && look.price <= 400 && look.price % 50 === 0, look.id );
		assert.equal( lookPrice( 1 ), 100 );
		assert.equal( lookPrice( 49 ), 400 );
		assert.ok( LOOKS.length > 10 );
		assert.equal( itemOf( 'nonsense' ), null );
		assert.equal( itemOf( EARTH_DRIVE ).price, 3000 );

	} );

	test( 'pets: the pup is free, the rest cost coins, and they grow up with your level', () => {

		assert.equal( itemOf( 'pet-pup' ).price, 0 );
		assert.equal( itemOf( 'pet-pup' ).kind, 'pet' );
		for ( const item of [ ...PETS, ...WEAR ] ) assert.ok( itemOf( item.id ) && item.price <= 400, item.id );
		assert.equal( petAge( 1 ).word, 'baby' );
		assert.deepEqual( petAge( 9 ).next, { level: 10, word: 'young' } );
		assert.equal( petAge( 10 ).word, 'young' );
		assert.equal( petAge( 30 ).word, 'grown' );
		assert.equal( petAge( 50 ).word, 'legend' );
		assert.equal( petAge( 50 ).next, null );
		assert.ok( petAge( 1 ).size < petAge( 25 ).size );

	} );

	test( 'garage upgrades: Tom\'s prices, and the dearest bought stands', () => {

		assert.deepEqual( HOMES.map( item => [ item.id, item.price ] ), [ [ 'home-garage', 600 ], [ 'home-hangar', 1500 ] ] );
		for ( const item of HOMES ) assert.equal( itemOf( item.id ).kind, 'home' );
		assert.equal( homeOf( new Set() ), null );
		assert.equal( homeOf( new Set( [ 'home-garage' ] ) ).id, 'home-garage' );
		assert.equal( homeOf( new Set( [ 'home-hangar', 'home-garage' ] ) ).id, 'home-hangar' );
		assert.equal( canBuy( { coins: 599, owned: new Set(), drives: 0 }, 'home-garage' ), 'poor' );
		assert.equal( canBuy( { coins: 1500, owned: new Set(), drives: 0 }, 'home-hangar' ), 'buy' );
		assert.equal( canBuy( { coins: 9000, owned: new Set( [ 'home-hangar' ] ), drives: 0 }, 'home-hangar' ), 'owned' );

	} );

	test( 'the home is on the Moon, the drop-in just south of the door', () => {

		assert.equal( HOME.world, 'moon' );
		assert.equal( HOME_PLACE.world, 'moon' );
		assert.ok( HOME_PLACE.lat < HOME.lat && HOME.lat - HOME_PLACE.lat < 0.01 );

	} );

	test( 'what can be bought', () => {

		const owned = new Set( [ 'decor-sign' ] );
		assert.equal( canBuy( { coins: 1000, owned, drives: 0 }, 'decor-sign' ), 'owned' );
		assert.equal( canBuy( { coins: 10, owned, drives: 0 }, 'decor-flag' ), 'poor' );
		assert.equal( canBuy( { coins: 100, owned, drives: 0 }, 'decor-flag' ), 'buy' );
		assert.equal( canBuy( { coins: 9999, owned, drives: DRIVES_HELD }, EARTH_DRIVE ), 'full' );
		assert.equal( canBuy( { coins: 9999, owned, drives: 0 }, 'x' ), 'unknown' );

	} );

	test( 'a level\'s look bought early is unlocked, a pass-only one never is', () => {

		const look = LOOKS[ LOOKS.length - 1 ];
		const vehicle = { id: 'pickup', paintable: true };
		const access = owned => ( { pro: false, level: 1, finds: {}, owned } );
		assert.equal( isLocked( vehicle, look.part, look.look, access( new Set() ) ), true );
		assert.equal( lookBought( new Set( [ look.id ] ), look.part, look.look ), true );
		assert.equal( isLocked( vehicle, look.part, look.look, access( new Set( [ look.id ] ) ) ), false );
		assert.equal( lookItem( 'rim', 'x' ), 'look:rim:x' );

	} );

	test( 'adopting the free pup needs no coins, once', async () => {

		const base = d1();
		const me = player( base, 0 );
		assert.equal( ( await ask( buyWithCoins, base, { ...me, item: 'pet-pup' } ) ).status, 200 );
		assert.equal( ( await ask( buyWithCoins, base, { ...me, item: 'pet-pup' } ) ).body.reason, 'owned' );
		assert.equal( ( await ask( buyWithCoins, base, { ...me, item: 'pet-cat' } ) ).body.reason, 'poor' );

	} );

	test( 'a balance, buying once, never past it', async () => {

		const base = d1();
		const me = player( base, 1500 );
		let answer = await ask( postCoins, base, me );
		assert.equal( answer.status, 200 );
		assert.deepEqual( answer.body, { coins: 300, earned: 300, spent: 0, base: 0, storms: 0, prizes: 0, mars: 0, owned: [], drives: 0 } );
		answer = await ask( buyWithCoins, base, { ...me, item: 'decor-flag' } );
		assert.equal( answer.status, 200 );
		assert.equal( answer.body.coins, 200 );
		assert.deepEqual( answer.body.owned, [ 'decor-flag' ] );
		answer = await ask( buyWithCoins, base, { ...me, item: 'decor-flag' } );
		assert.equal( answer.status, 409 );
		assert.equal( answer.body.reason, 'owned' );
		answer = await ask( buyWithCoins, base, { ...me, item: 'decor-gold' } );
		assert.equal( answer.status, 409 );
		assert.equal( answer.body.reason, 'poor' );
		answer = await ask( buyWithCoins, base, { ...me, item: 'nonsense' } );
		assert.equal( answer.status, 400 );
		answer = await ask( buyWithCoins, base, { ...me, secret: 'z'.repeat( 32 ), item: 'decor-sign' } );
		assert.equal( answer.status, 403 );
		assert.equal( ( await stateOf( base.DB, me.id ) ).coins, 200 );

	} );

	test( 'an account\'s players spend one balance, the best player\'s XP', async () => {

		const base = d1();
		base.db.prepare( 'INSERT INTO accounts ( id, google_sub, email, name, created_at, last_login_at ) VALUES ( 7, ?, ?, ?, 0, 0 )' ).run( 'sub', 'a@example.com', 'A' );
		const one = player( base, 2000, 7 );
		const two = player( base, 500, 7 );
		assert.equal( ( await stateOf( base.DB, two.id ) ).coins, 400 );
		assert.equal( ( await ask( buyWithCoins, base, { ...one, item: 'decor-dish' } ) ).status, 200 );
		const state = await stateOf( base.DB, two.id );
		assert.equal( state.coins, 200 );
		assert.deepEqual( state.owned, [ 'decor-dish' ] );
		assert.equal( ( await ask( buyWithCoins, base, { ...two, item: 'decor-dish' } ) ).body.reason, 'owned' );

	} );

	test( 'bonus Earth drives: held, taken, given back', async () => {

		const base = d1();
		const me = player( base, 60000 );
		for ( let i = 0; i < DRIVES_HELD; i ++ ) assert.equal( ( await ask( buyWithCoins, base, { ...me, item: EARTH_DRIVE } ) ).status, 200 );
		const full = await ask( buyWithCoins, base, { ...me, item: EARTH_DRIVE } );
		assert.equal( full.body.reason, 'full' );
		assert.equal( full.body.drives, DRIVES_HELD );
		const row = await takeCoinDrive( base.DB, me, 5000 );
		assert.ok( row );
		assert.equal( ( await stateOf( base.DB, me.id ) ).drives, DRIVES_HELD - 1 );
		await giveBackCoinDrive( base.DB, row );
		assert.equal( ( await stateOf( base.DB, me.id ) ).drives, DRIVES_HELD );
		assert.equal( await takeCoinDrive( base.DB, { ...me, secret: 'q'.repeat( 32 ) }, 6000 ), null );
		// Spent stays spent: a drive taken is still paid for.
		await takeCoinDrive( base.DB, me, 7000 );
		assert.equal( ( await stateOf( base.DB, me.id ) ).coins, 12000 - DRIVES_HELD * DRIVE_PRICE );

	} );

} );

describe( 'the page\'s balance (src/drive-app/coins.js)', () => {

	test( 'counts everything the Worker counts as earned: the Moon base, storms and course prizes', async () => {

		const stored = new Map();
		globalThis.localStorage = { getItem: key => stored.get( key ) ?? null, setItem: ( key, value ) => stored.set( key, String( value ) ), removeItem: key => stored.delete( key ) };
		const answer = { coins: 0, earned: 0, spent: 100, base: 40, storms: 50, prizes: 250, owned: [], drives: 0 };
		const realFetch = globalThis.fetch;
		globalThis.fetch = async () => new Response( JSON.stringify( answer ), { status: 200, headers: { 'Content-Type': 'application/json' } } );
		try {

			const page = await import( '../src/drive-app/coins.js' );
			assert.ok( await page.refreshCoins( { id: 'CoursePilot', secret: 's'.repeat( 32 ) } ) );
			const xp = 500 * COIN_XP;
			assert.equal( page.balance( xp, 'CoursePilot' ), coinsOf( xp ) + 40 + 50 + 250 - 100 );
			// Kept in the browser for the next load too.
			assert.equal( JSON.parse( stored.get( 'world-drive.coins' ) ).prizes, 250 );

		} finally {

			globalThis.fetch = realFetch;
			delete globalThis.localStorage;

		}

	} );

} );
