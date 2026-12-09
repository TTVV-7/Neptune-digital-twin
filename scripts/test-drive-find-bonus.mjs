// node --test scripts/test-drive-find-bonus.mjs: bonus Earth drives for Discoveries
// (worker/drive/find-bonus.js, docs/world-drive.md "What finding them earns"): which worlds are
// complete, one bonus a world taken once, given back, and nothing for the wrong secret or a damaged
// player. Over node's SQLite with the Worker's own migrations, as D1 would run them.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import { FINDS_ON } from '../src/drive-app/finds-data.js';
import { completedWorlds, giveBack, playerOf, takeBonus } from '../worker/drive/find-bonus.js';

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
	return { db, DB: { prepare: sql => statement( sql ) } };

}

function player( { db }, finds ) {

	const id = 'FinderPlayer0000';
	const secret = 'f'.repeat( 32 );
	db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at, tallies ) VALUES ( ?, ?, ?, ?, 0, 0, ? )' )
		.run( id, 'Finder', 'finder', createHash( 'sha256' ).update( secret ).digest( 'hex' ), JSON.stringify( { finds } ) );
	return { id, secret };

}

describe( 'bonus Earth drives for Discoveries', () => {

	test( 'a world is complete with every one of its finds', () => {

		assert.deepEqual( completedWorlds( [] ), [] );
		assert.deepEqual( completedWorlds( FINDS_ON.moon.slice( 1 ) ), [] );
		assert.deepEqual( completedWorlds( [ ...FINDS_ON.mars, ...FINDS_ON.moon, 'nonsense' ] ), [ 'moon', 'mars' ] );

	} );

	test( 'a visit\'s player is only taken in the shape players are made in', () => {

		assert.deepEqual( playerOf( { player: { id: 'FinderPlayer0000', secret: 'f'.repeat( 32 ) } } ), { id: 'FinderPlayer0000', secret: 'f'.repeat( 32 ) } );
		assert.equal( playerOf( {} ), null );
		assert.equal( playerOf( { player: 'x' } ), null );
		assert.equal( playerOf( { player: { id: 'short', secret: 'f'.repeat( 32 ) } } ), null );
		assert.equal( playerOf( { player: { id: 'FinderPlayer0000', secret: 'f' } } ), null );

	} );

	test( 'one bonus a complete world, once, and given back', async () => {

		const base = d1();
		const finder = player( base, [ ...FINDS_ON.moon, ...FINDS_ON.vesta, FINDS_ON.mars[ 0 ] ] );
		assert.equal( await takeBonus( base.DB, finder, 1000 ), 'moon' );
		assert.equal( await takeBonus( base.DB, finder, 2000 ), 'vesta' );
		assert.equal( await takeBonus( base.DB, finder, 3000 ), null, 'Mars isn\'t complete' );
		await giveBack( base.DB, finder, 'vesta' );
		assert.equal( await takeBonus( base.DB, finder, 4000 ), 'vesta' );
		assert.equal( await takeBonus( base.DB, finder, 5000 ), null );
		assert.equal( base.db.prepare( 'SELECT COUNT(*) AS n FROM find_bonus' ).get().n, 2 );

	} );

	test( 'nothing for the wrong secret, an unknown player, or a database without the table', async () => {

		const base = d1();
		const finder = player( base, FINDS_ON.moon );
		assert.equal( await takeBonus( base.DB, { ...finder, secret: 'g'.repeat( 32 ) }, 1000 ), null );
		assert.equal( await takeBonus( base.DB, { id: 'NobodyPlayer0000', secret: finder.secret }, 1000 ), null );
		base.db.exec( 'DROP TABLE find_bonus' );
		assert.equal( await takeBonus( base.DB, finder, 1000 ), null );

	} );

} );
