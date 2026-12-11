// npm run test:drive-storms: quakes and storms you can feel in World Drive (docs/world-drive.md,
// "Quakes and storms you can feel"): the rules (src/drive-app/events-rules.js: the rumble round a
// fresh quake, a storm's wind, weather and sea round the car), and the Worker's Storm chaser
// (worker/drive/storm-chase.js) over node's SQLite with the Worker's own migrations, as D1 runs them.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import {
	GALE_MOST, RUMBLE_FRESH, STORM_CHASE_COINS, STORM_SEA, WOBBLE_MOST, chaseWords, rumbleOf, stormField, stormHere, stormReach, stormSeaOf, stormWeather, tremorAt, wobbleAt,
} from '../src/drive-app/events-rules.js';
import { lookOf } from '../src/drive-app/weather-rules.js';
import { postStormChase } from '../worker/drive/storm-chase.js';
import { postCoins } from '../worker/drive/coins.js';

const NOW = Date.UTC( 2026, 8, 10, 12 );
// Hurricane Erin, a Cat 3 (100 kt) north of Hispaniola; a tropical storm in the Pacific.
const ERIN = [ 'al052026', 'Erin', 'HU', 22, - 70, 100, 300, 10, 960 ];
const GIL = [ 'ep072026', 'Gil', 'TS', 15, - 115, 45, 280, 12, 1000 ];
const north = km => 22 + km / 111.2;

describe( 'Quakes you can feel', () => {

	test( 'the rumble: bigger, nearer and fresher rumbles more; none after three hours or far off', () => {

		const quake = ( mag, minutes, lat = 64.8 ) => [ 'q', lat, - 147.6, 8, mag, NOW - minutes * 60e3, 'near Fairbanks', 0 ];
		const at = quakes => rumbleOf( quakes, 64.84, - 147.72, NOW );
		assert.ok( at( [ quake( 5.4, 1 ) ] ).strength > at( [ quake( 4.4, 1 ) ] ).strength );
		assert.ok( at( [ quake( 5.4, 1 ) ] ).strength > at( [ quake( 5.4, 90 ) ] ).strength );
		assert.ok( at( [ quake( 5.4, 1 ) ] ).strength > at( [ quake( 5.4, 1, 65.3 ) ] ).strength );
		assert.equal( at( [ quake( 5.4, RUMBLE_FRESH / 60 + 1 ) ] ), null );
		assert.equal( at( [ quake( 5.4, 1, 70 ) ] ), null );
		assert.equal( at( [ quake( 2.8, 1 ) ] ), null );
		// (The strongest of two.)
		assert.equal( at( [ quake( 4.4, 1 ), [ 'big', ...quake( 5.9, 5 ).slice( 1 ) ] ] ).quake[ 0 ], 'big' );
		assert.ok( at( [ quake( 7.5, 0 ) ] ).strength <= 1 );

	} );

	test( 'the tremor and the car rocking: never past WOBBLE_MOST, an aftershock rolling through now and then', () => {

		const levels = Array.from( { length: 400 }, ( _, i ) => tremorAt( i / 10 ) );
		assert.ok( Math.min( ...levels ) >= 0.25 - 1e-9 && Math.max( ...levels ) <= 1 );
		assert.ok( Math.max( ...levels ) > 0.95 );
		for ( let t = 0; t < 30; t += 0.07 ) {

			const { pitch, roll } = wobbleAt( 1, t );
			assert.ok( Math.abs( pitch ) <= WOBBLE_MOST && Math.abs( roll ) <= WOBBLE_MOST );

		}

		assert.deepEqual( wobbleAt( 0, 3 ), { pitch: 0, roll: 0 } );

	} );

} );

describe( 'Storms you can feel', () => {

	test( "a storm's wind: calm in the eye, strongest at the eyewall, none past its reach, anticlockwise in the north", () => {

		const eye = stormField( ERIN, north( 3 ), - 70 );
		const wall = stormField( ERIN, north( 40 ), - 70 );
		const out = stormField( ERIN, north( 150 ), - 70 );
		assert.ok( eye.speed < 3, eye.speed );
		assert.ok( Math.abs( wall.speed - 100 * 0.5144 ) < 1, wall.speed );
		assert.ok( out.speed < wall.speed && out.speed > 5 );
		assert.equal( stormField( ERIN, north( stormReach( 100 ) + 5 ), - 70 ), null );
		// North of its centre the air goes west (and a little in, south): it blows from the east-northeast.
		assert.ok( wall.east < - 40 && wall.north < 0 );
		assert.ok( wall.from > 50 && wall.from < 90, wall.from );
		// South of the equator, clockwise: south of its centre it goes west too.
		const south = stormField( [ 's', 'Test', 'HU', - 15, 120, 100 ], - 15 - 40 / 111.2, 120 );
		assert.ok( south.east < - 40 );
		// Stormiest at the eyewall; a tropical storm less than a hurricane.
		assert.equal( wall.strength, 1 );
		assert.ok( stormField( GIL, 15 + 40 / 111.2, - 115 ).strength < 0.7 );
		assert.equal( stormHere( [ ERIN, GIL ], north( 40 ), - 70 ).storm, ERIN );
		assert.equal( stormHere( [ ERIN, GIL ], 40, - 70 ), null );

	} );

	test( "a storm's weather, sea and chip: a thunderstorm at the eyewall, rain in its bands, the wind held to GALE_MOST", () => {

		const wall = stormWeather( stormHere( [ ERIN ], north( 40 ), - 70 ) );
		assert.equal( wall.kind, 'storm' );
		assert.equal( wall.wind, GALE_MOST );
		assert.equal( wall.text, 'Hurricane Erin (Cat 3)' );
		const look = lookOf( wall );
		assert.ok( look.flash && look.rain > 4000 );
		const bands = stormWeather( stormHere( [ ERIN ], north( 200 ), - 70 ) );
		assert.equal( bands.kind, 'rain' );
		assert.ok( lookOf( bands ).rain > 0 );
		assert.equal( stormWeather( null ), null );
		// The sea: big where it's stormiest, never past STORM_SEA.most, and a real sea that's higher kept.
		const sea = stormSeaOf( null, stormHere( [ ERIN ], north( 40 ), - 70 ) );
		assert.equal( sea.height, STORM_SEA.most );
		assert.ok( stormSeaOf( null, stormHere( [ ERIN ], north( 200 ), - 70 ) ).height < 6 );
		const real = { height: 1.2, period: 9, from: 90, swell: null, wind: null };
		assert.equal( stormSeaOf( real, null ), real );
		assert.equal( chaseWords( ERIN, 50 ), '🌀 Storm chaser! You drove into Hurricane Erin (Cat 3) · 🪙 +50' );

	} );

} );

// ---- the Worker ----

function d1( storms ) {

	const db = new DatabaseSync( ':memory:' );
	const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
	for ( const file of readdirSync( migrations ).sort() ) db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) );
	if ( storms ) db.prepare( "INSERT INTO feed_cells ( feed, cell, body, until ) VALUES ( 'events', 'all', ?, ? )" ).run( JSON.stringify( { quakes: [], storms, at: NOW } ), NOW + 300e3 );
	const statement = ( sql, values = [] ) => ( {
		bind: ( ...bound ) => statement( sql, bound ),
		first: async () => db.prepare( sql ).get( ...values ) ?? null,
		all: async () => ( { results: db.prepare( sql ).all( ...values ) } ),
		run: async () => ( { meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } } ),
	} );
	return { db, DB: { prepare: sql => statement( sql ), batch: async list => Promise.all( list.map( s => s.all() ) ) } };

}

let made = 0;
function player( { db }, { xp = 0, account = null } = {} ) {

	made ++;
	const id = `StormPlaye${ String( made ).padStart( 6, '0' ) }`;
	const secret = String( made % 10 ).repeat( 32 );
	db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at, xp, account_id ) VALUES ( ?, ?, ?, ?, 0, 0, ?, ? )' )
		.run( id, `Storm ${ made }`, `storm${ made }`, createHash( 'sha256' ).update( secret ).digest( 'hex' ), xp, account );
	return { id, secret };

}

const ask = async ( handler, base, body ) => {

	try {

		const request = new Request( 'https://worlddrive.app/api/storm-chase', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body ) } );
		const res = await handler( { request, env: { DB: base.DB }, now: NOW } );
		return { status: res.status, body: await res.json() };

	} catch ( err ) {

		return { status: err.status, body: { error: err.message, ...err.extra } };

	}

};

describe( 'Storm chaser on the Worker', () => {

	test( 'pays once a storm, counted in the coins; never for a storm not in the feed, or from far off', async () => {

		const base = d1( [ ERIN, GIL ] );
		const me = player( base, { xp: 500 } );
		const chase = ( storm, lat, lon = - 70 ) => ask( postStormChase, base, { ...me, storm, lat, lon } );
		const paid = await chase( 'al052026', north( 30 ) );
		assert.equal( paid.status, 200, JSON.stringify( paid.body ) );
		assert.equal( paid.body.got.coins, STORM_CHASE_COINS );
		assert.equal( paid.body.storms, STORM_CHASE_COINS );
		assert.equal( paid.body.coins, 100 + STORM_CHASE_COINS );
		assert.equal( ( await ask( postCoins, base, me ) ).body.coins, 100 + STORM_CHASE_COINS );
		const again = await chase( 'al052026', north( 30 ) );
		assert.deepEqual( [ again.status, again.body.reason, again.body.coins ], [ 409, 'chased', 100 + STORM_CHASE_COINS ] );
		assert.equal( ( await chase( 'al092026', north( 30 ) ) ).body.reason, 'gone' );
		assert.equal( ( await chase( 'ep072026', north( 30 ) ) ).body.reason, 'far' );
		assert.equal( ( await chase( 'ep072026', 15.2, - 115 ) ).body.got.coins, STORM_CHASE_COINS );
		assert.equal( ( await ask( postStormChase, base, { ...me, storm: 'al05 2026', lat: 22, lon: - 70 } ) ).status, 400 );
		assert.equal( ( await ask( postStormChase, base, { ...me, secret: '9'.repeat( 32 ), storm: 'al052026', lat: 22, lon: - 70 } ) ).status, 403 );
		// No events kept at all: gone.
		const empty = d1( null );
		const them = player( empty );
		assert.equal( ( await ask( postStormChase, empty, { ...them, storm: 'al052026', lat: 22, lon: - 70 } ) ).body.reason, 'gone' );

	} );

	test( "an account's players chase a storm once between them", async () => {

		const base = d1( [ ERIN ] );
		base.db.prepare( "INSERT INTO accounts ( id, google_sub, email, name, created_at, last_login_at ) VALUES ( 1, 'sub1', 'a@example.com', 'A', 0, 0 )" ).run();
		const one = player( base, { account: 1 } );
		const two = player( base, { account: 1 } );
		assert.equal( ( await ask( postStormChase, base, { ...one, storm: 'al052026', lat: 22, lon: - 70 } ) ).status, 200 );
		const second = await ask( postStormChase, base, { ...two, storm: 'al052026', lat: 22, lon: - 70 } );
		assert.deepEqual( [ second.status, second.body.reason, second.body.storms ], [ 409, 'chased', STORM_CHASE_COINS ] );

	} );

} );
