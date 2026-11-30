// npm run test:drive-hoops: fresh hoop boards for the plane's new handling, in node over an in-memory
// D1 (every migration, as scripts/test-drive-worker.mjs's sqliteD1 makes it). Migration 0025 adds
// `handling` to challenges and retires the hoop challenges live when it's applied (replaced and
// final, as the owner's own replacing does), leaving the Earth's and those already over as they
// were; a challenge fixed from then on is written with its handling: 2 for a hoop run, 1 for the rest.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { handlingFor, insertQuery } from '../worker/drive/challenges.js';

const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
const files = readdirSync( migrations ).sort();
const HOOPS = files.find( file => file.startsWith( '0025' ) );

function database( upTo ) {

	const db = new DatabaseSync( ':memory:' );
	for ( const file of files ) {

		if ( upTo && file >= upTo ) break;
		db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) );

	}

	return db;

}

const row = ( db, values ) => db.prepare( 'INSERT INTO challenges ( period, world, kind, place, region, route, source, starts_at, ends_at, created_at, replaced_at, final_at ) VALUES ( ?, ?, ?, ?, \'\', \'{}\', \'rotation\', 0, 9e15, 0, ?, ? )' ).run( ...values ).lastInsertRowid;

describe( 'Fresh hoop boards', () => {

	test( 'migration 0025 retires the live hoop challenges, and leaves the rest', () => {

		assert.ok( HOOPS, 'migration 0025 exists' );
		const db = database( HOOPS );
		const live = row( db, [ 'month:2026-11', 'moon', 'hoops', 'Tycho', null, null ] );
		const earth = row( db, [ 'week:2026-W48', 'earth', 'sprint', 'Golden Gate', null, null ] );
		const over = row( db, [ 'month:2026-10', 'mars', 'hoops', 'Olympus Mons', null, 5 ] );
		// Ended a moment ago, in its grace, not yet finished: left to be finished as it was.
		const ending = db.prepare( 'INSERT INTO challenges ( period, world, kind, place, region, route, source, starts_at, ends_at, created_at ) VALUES ( \'day:2026-11-29\', \'ceres\', \'hoops\', \'Occator\', \'\', \'{}\', \'rotation\', 0, 1000, 0 )' ).run().lastInsertRowid;
		db.exec( readFileSync( new URL( HOOPS, migrations ), 'utf8' ) );
		const get = id => db.prepare( 'SELECT handling, replaced_at, final_at FROM challenges WHERE id = ?' ).get( id );
		const retired = get( live );
		// Replaced (so the live list fixes a new one), but finished as any other at its period's end
		// (the Worker's finishEnded: final ranks, placings, its ghosts let go).
		assert.ok( retired.replaced_at > 0 && retired.final_at === null, JSON.stringify( retired ) );
		assert.equal( retired.handling, 1 );
		assert.deepEqual( { ...get( earth ) }, { handling: 1, replaced_at: null, final_at: null } );
		assert.deepEqual( { ...get( over ) }, { handling: 1, replaced_at: null, final_at: 5 } );
		assert.deepEqual( { ...get( ending ) }, { handling: 1, replaced_at: null, final_at: null } );
		// A new one can be fixed for the same period and world (challenges_live counts live ones only).
		assert.doesNotThrow( () => row( db, [ 'month:2026-11', 'moon', 'hoops', 'Tycho', null, null ] ) );

	} );

	test( 'a hoop run is fixed with the new handling, anything else with the old', async () => {

		assert.equal( handlingFor( 'hoops' ), 2 );
		assert.equal( handlingFor( 'sprint' ), 1 );
		const db = database();
		const d1 = { prepare: sql => ( { bind: ( ...values ) => ( { run: async () => db.prepare( sql ).run( ...values ) } ) } ) };
		const base = { period: 'month:2026-12', world: 'moon', kind: 'hoops', place: 'Tycho', region: '', route: '{}', source: 'rotation', startsAt: 0, endsAt: 1, createdAt: 0 };
		await insertQuery( d1, base ).run();
		await insertQuery( d1, { ...base, world: 'earth', kind: 'sprint' } ).run();
		const handling = db.prepare( 'SELECT world, handling FROM challenges ORDER BY id' ).all().map( r => [ r.world, r.handling ] );
		assert.deepEqual( handling, [ [ 'moon', 2 ], [ 'earth', 1 ] ] );

	} );

} );
