// npm run test:drive-weather: World Drive's live weather, in node, no browser. The Worker's half
// (worker/drive/weather.js) over an in-memory D1 (every migration, as scripts/test-drive-worker.mjs's
// sqliteD1 makes it) with OpenWeather stubbed, so nothing is ever asked of it: cells, OpenWeather's
// codes, one lookup a cell shared for 15 minutes, the key kept on the server, the day's cap and each
// account's, counted before the call, a failed lookup remembered for 5 minutes, a new day, and only
// supporters and the owner answered. And the page's rules (src/drive-app/weather-rules.js): each
// weather's look, the chip, and the wind.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { cellOf, conditionOf, answerOf, weatherFor, getWeather, FRESH, FAILED } from '../worker/drive/weather.js';

const NOW = Date.UTC( 2026, 10, 30, 12 );
const MIN = 60e3;
const KEY = 'test-openweather-key';
const RAIN = { weather: [ { id: 501, description: 'moderate rain' } ], main: { temp: 11.2 }, wind: { speed: 12.5, deg: 270 }, clouds: { all: 90 }, visibility: 6000 };

// An in-memory D1 with every migration, as scripts/test-drive-worker.mjs's sqliteD1.
function sqliteD1() {

	const db = new DatabaseSync( ':memory:' );
	const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
	for ( const file of readdirSync( migrations ).sort() ) db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) );
	const row = values => values && { ...values };
	const statement = ( sql, values = [] ) => ( {
		sql, values,
		bind: ( ...bound ) => statement( sql, bound ),
		first: async () => row( db.prepare( sql ).get( ...values ) ) ?? null,
		all: async () => ( { results: db.prepare( sql ).all( ...values ).map( row ) } ),
		run: async () => ( { results: [], meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } } ),
	} );
	return { db, DB: { prepare: sql => statement( sql ), batch: async list => Promise.all( list.map( s => s.run() ) ) } };

}

// OpenWeather stubbed: each call recorded; answers `body` (or throws, or a status).
function owm( { body = RAIN, status = 200, throws = false } = {} ) {

	const calls = [];
	const fetch = async url => {

		calls.push( String( url ) );
		if ( throws ) throw new Error( 'down' );
		return new Response( typeof body === 'string' ? body : JSON.stringify( body ), { status } );

	};
	return { calls, fetch };

}

function setup( env = {} ) {

	const d1 = sqliteD1();
	return { d1, env: { DB: d1.DB, OPENWEATHER_API_KEY: KEY, ...env } };

}

describe( 'Worker weather', () => {

	test( 'cells', () => {

		assert.equal( cellOf( 51.51, - 0.13 ), '206,-1' );
		assert.equal( cellOf( - 33.9, 151.2 ), '-136,604' );

	} );

	test( 'conditions', () => {

		const is = ( id, kind, strength ) => assert.deepEqual( conditionOf( id ), strength ? { kind, strength } : { kind, strength: conditionOf( id ).strength }, String( id ) );
		is( 501, 'rain', 'moderate' );
		is( 502, 'rain', 'heavy' );
		is( 600, 'snow', 'light' );
		is( 602, 'snow', 'heavy' );
		is( 741, 'fog' );
		is( 211, 'storm' );
		is( 800, 'clear' );
		is( 804, 'clouds', 'heavy' );
		is( 999, 'clear', 'light' );

	} );

	test( 'answer', () => {

		assert.deepEqual( answerOf( RAIN ), { kind: 'rain', strength: 'moderate', temp: 11.2, text: 'moderate rain', wind: 12.5, windFrom: 270, cloud: 0.9, visibility: 6000 } );
		assert.equal( answerOf( { weather: [] } ), null );

	} );

	test( 'one lookup shared for 15 minutes', async () => {

		const { env } = setup();
		const o = owm();
		const a = await weatherFor( { env, now: NOW, account: 'alice', lat: 51.51, lon: - 0.13, fetch: o.fetch } );
		await weatherFor( { env, now: NOW + 14 * MIN, account: 'bob', lat: 51.52, lon: - 0.14, fetch: o.fetch } );
		assert.equal( o.calls.length, 1 );
		assert.equal( a.until, NOW + FRESH );
		assert.equal( FRESH, 15 * MIN );
		await weatherFor( { env, now: NOW + 16 * MIN, account: 'bob', lat: 51.52, lon: - 0.14, fetch: o.fetch } );
		assert.equal( o.calls.length, 2 );

	} );

	test( 'the key stays on the server', async () => {

		const { env } = setup();
		const o = owm();
		const a = await weatherFor( { env, now: NOW, account: 'alice', lat: 51.51, lon: - 0.13, fetch: o.fetch } );
		assert.match( o.calls[ 0 ], /\/data\/2\.5\/weather\?/ );
		assert.match( o.calls[ 0 ], /units=metric/ );
		assert.match( o.calls[ 0 ], new RegExp( `appid=${ KEY }` ) );
		assert.ok( ! JSON.stringify( a ).includes( KEY ) );

	} );

	test( 'no key: nothing, and OpenWeather never asked', async () => {

		const { env } = setup( { OPENWEATHER_API_KEY: '' } );
		const o = owm();
		assert.equal( await weatherFor( { env, now: NOW, account: 'alice', lat: 1, lon: 1, fetch: o.fetch } ), null );
		assert.equal( o.calls.length, 0 );

	} );

	test( 'the day\'s cap', async () => {

		const { env } = setup( { WEATHER_DAILY_CAP: '2' } );
		const o = owm();
		const got = [];
		for ( const lat of [ 1, 2, 3 ] ) got.push( await weatherFor( { env, now: NOW, account: `a${ lat }`, lat, lon: 1, fetch: o.fetch } ) );
		assert.ok( got[ 0 ] && got[ 1 ] );
		assert.equal( got[ 2 ], null );
		assert.equal( o.calls.length, 2 );

	} );

	test( 'cap reached: what\'s cached is still served', async () => {

		const { env } = setup( { WEATHER_DAILY_CAP: '1' } );
		const o = owm();
		await weatherFor( { env, now: NOW, account: 'a', lat: 1, lon: 1, fetch: o.fetch } );
		assert.equal( await weatherFor( { env, now: NOW + MIN, account: 'b', lat: 2, lon: 1, fetch: o.fetch } ), null );
		assert.ok( await weatherFor( { env, now: NOW + 2 * MIN, account: 'b', lat: 1, lon: 1, fetch: o.fetch } ) );
		assert.equal( o.calls.length, 1 );

	} );

	test( 'each account\'s cap', async () => {

		const { env } = setup( { WEATHER_PER_ACCOUNT: '1' } );
		const o = owm();
		assert.ok( await weatherFor( { env, now: NOW, account: 'a', lat: 1, lon: 1, fetch: o.fetch } ) );
		assert.equal( await weatherFor( { env, now: NOW, account: 'a', lat: 2, lon: 1, fetch: o.fetch } ), null );
		assert.ok( await weatherFor( { env, now: NOW, account: 'b', lat: 3, lon: 1, fetch: o.fetch } ) );

	} );

	test( 'counted before the call', async () => {

		const { env } = setup( { WEATHER_DAILY_CAP: '1' } );
		assert.equal( await weatherFor( { env, now: NOW, account: 'a', lat: 1, lon: 1, fetch: owm( { throws: true } ).fetch } ), null );
		const o = owm();
		assert.equal( await weatherFor( { env, now: NOW, account: 'a', lat: 5, lon: 1, fetch: o.fetch } ), null );
		assert.equal( o.calls.length, 0 );

	} );

	test( 'a bad answer is remembered as none for 5 minutes', async () => {

		const { env } = setup();
		const bad = owm( { status: 401, body: '{"cod":401}' } );
		assert.equal( await weatherFor( { env, now: NOW, account: 'a', lat: 1, lon: 1, fetch: bad.fetch } ), null );
		assert.equal( await weatherFor( { env, now: NOW + 4 * MIN, account: 'a', lat: 1, lon: 1, fetch: bad.fetch } ), null );
		assert.equal( bad.calls.length, 1 );
		assert.equal( FAILED, 5 * MIN );
		const garbage = owm( { body: 'not json' } );
		assert.equal( await weatherFor( { env, now: NOW + 6 * MIN, account: 'a', lat: 1, lon: 1, fetch: garbage.fetch } ), null );
		assert.equal( garbage.calls.length, 1 );

	} );

	test( 'a new day starts afresh', async () => {

		const { env, d1 } = setup( { WEATHER_DAILY_CAP: '1' } );
		const o = owm();
		await weatherFor( { env, now: NOW, account: 'a', lat: 1, lon: 1, fetch: o.fetch } );
		assert.equal( await weatherFor( { env, now: NOW, account: 'a', lat: 2, lon: 1, fetch: o.fetch } ), null );
		const tomorrow = NOW + 24 * 60 * MIN;
		assert.ok( await weatherFor( { env, now: tomorrow, account: 'a', lat: 3, lon: 1, fetch: o.fetch } ) );
		const days = d1.db.prepare( 'SELECT day FROM weather_days' ).all().map( r => r.day );
		assert.deepEqual( days, [ new Date( tomorrow ).toISOString().slice( 0, 10 ) ] );
		assert.equal( d1.db.prepare( 'SELECT COUNT(*) AS n FROM weather_accounts WHERE day != ?' ).get( days[ 0 ] ).n, 0 );

	} );

	test( 'a lookup the day\'s cap refuses doesn\'t use up the account\'s', async () => {

		const { env, d1 } = setup( { WEATHER_DAILY_CAP: '1' } );
		const o = owm();
		await weatherFor( { env, now: NOW, account: 'a', lat: 1, lon: 1, fetch: o.fetch } );
		assert.equal( await weatherFor( { env, now: NOW, account: 'b', lat: 2, lon: 1, fetch: o.fetch } ), null );
		assert.equal( d1.db.prepare( 'SELECT count FROM weather_accounts WHERE account = ?' ).get( 'b' )?.count ?? 0, 0 );

	} );

	test( 'old cells are let go on a new day', async () => {

		const { env, d1 } = setup();
		const o = owm();
		await weatherFor( { env, now: NOW, account: 'a', lat: 1, lon: 1, fetch: o.fetch } );
		await weatherFor( { env, now: NOW + 2 * 24 * 60 * MIN, account: 'a', lat: 40, lon: 1, fetch: o.fetch } );
		assert.deepEqual( d1.db.prepare( 'SELECT cell FROM weather_cells' ).all().map( r => r.cell ), [ cellOf( 40, 1 ) ] );

	} );

} );

describe( 'GET /api/weather', () => {

	const ask = ( env, query, who, fetch ) => {

		const request = new Request( `https://worlddrive.app/api/weather?${ query }` );
		return getWeather( { request, url: new URL( request.url ), env, now: NOW }, who, fetch );

	};

	test( 'non-supporter gets 204, and OpenWeather isn\'t asked', async () => {

		const { env } = setup();
		const o = owm();
		const res = await ask( env, 'lat=51.5&lon=-0.1', async () => null, o.fetch );
		assert.equal( res.status, 204 );
		assert.equal( o.calls.length, 0 );

	} );

	test( 'a supporter or the owner gets the weather', async () => {

		const { env } = setup();
		const res = await ask( env, 'lat=51.5&lon=-0.1', async () => ( { id: 'alice' } ), owm().fetch );
		assert.equal( res.status, 200 );
		assert.equal( ( await res.json() ).kind, 'rain' );

	} );

	test( 'bad coordinates', async () => {

		const { env } = setup();
		for ( const query of [ 'lat=95&lon=0', 'lat=0&lon=200', 'lat=x&lon=0', 'lon=0' ] ) {

			const res = await ask( env, query, async () => ( { id: 'alice' } ), owm().fetch );
			assert.equal( res.status, 400, query );

		}

	} );

} );

const rules = await import( '../src/drive-app/weather-rules.js' );
const answer = ( over = {} ) => ( { kind: 'rain', strength: 'moderate', temp: 11.2, text: 'moderate rain', wind: 12.5, windFrom: 270, cloud: 0.9, visibility: 6000, ...over } );

describe( 'The page\'s weather rules', () => {

	test( 'heavy rain is darker, foggier and busier than light', () => {

		const light = rules.lookOf( answer( { strength: 'light' } ) );
		const heavy = rules.lookOf( answer( { strength: 'heavy' } ) );
		assert.ok( heavy.light < light.light );
		assert.ok( heavy.fog.far < light.fog.far );
		assert.ok( heavy.rain > light.rain );
		assert.ok( heavy.splash && light.splash );

	} );

	test( 'rain B: no drops on the screen in light rain, some in moderate, more in heavy', () => {

		assert.equal( rules.lookOf( answer( { strength: 'light' } ) ).drops, 0 );
		const moderate = rules.lookOf( answer() ).drops;
		assert.ok( moderate > 0 );
		assert.ok( rules.lookOf( answer( { strength: 'heavy' } ) ).drops > moderate );

	} );

	test( 'fog reaches further the higher the plane: as on the road near the ground, the ground below clear from up high (2026-12-12)', () => {

		const { near, far } = rules.lookOf( answer() ).fog;
		assert.deepEqual( rules.fogAtHeight( near, far, 2 ), { near, far } );
		assert.deepEqual( rules.fogAtHeight( near, far, rules.FOG_LIFT.from ), { near, far } );
		let last = far;
		for ( const altitude of [ 300, 600, 1500, 3000 ] ) {

			const up = rules.fogAtHeight( near, far, altitude );
			// The ground straight under it is inside the clear part (nearer than the fog starts).
			assert.ok( up.near > altitude, `${ altitude }: ${ JSON.stringify( up ) }` );
			assert.ok( up.far > last && up.near < up.far );
			last = up.far;

		}

		assert.deepEqual( rules.fogAtHeight( near, far, NaN ), { near, far } );

	} );

	test( 'fog never under 250 m', () => {

		for ( const kind of [ 'fog', 'rain', 'snow', 'storm', 'clouds', 'clear' ] ) for ( const strength of [ 'light', 'moderate', 'heavy' ] ) {

			const { fog } = rules.lookOf( answer( { kind, strength, visibility: 50 } ) );
			assert.ok( fog.far >= 250, `${ kind } ${ strength } ${ fog.far }` );
			assert.ok( fog.near >= 0 && fog.near < fog.far );

		}

	} );

	test( 'snow has flakes and no rain; clear has neither; a storm flashes', () => {

		const snow = rules.lookOf( answer( { kind: 'snow' } ) );
		assert.ok( snow.snow > 0 );
		assert.equal( snow.rain, 0 );
		assert.equal( snow.drops, 0 );
		const clear = rules.lookOf( answer( { kind: 'clear', cloud: 0.05 } ) );
		assert.equal( clear.rain + clear.snow + clear.drops, 0 );
		assert.equal( clear.flash, false );
		assert.equal( rules.lookOf( answer( { kind: 'storm' } ) ).flash, true );
		assert.equal( rules.lookOf( null ), null );

	} );

	test( 'the cloud cover follows OpenWeather\'s', () => {

		assert.ok( rules.lookOf( answer( { kind: 'clouds', cloud: 0.3 } ) ).clouds.cover < rules.lookOf( answer( { kind: 'clouds', cloud: 1 } ) ).clouds.cover );

	} );

	test( 'Google\'s map under the weather (2026-12-06): grey days darken and cool it, never a near grey fog; the dome keeps blue gaps; snow whitens', () => {

		const brightness = look => look.ground.tint.reduce( ( a, b ) => a + b ) / 3;
		const scattered = rules.lookOf( answer( { kind: 'clouds', cloud: 0.3 } ) );
		const overcast = rules.lookOf( answer( { kind: 'clouds', cloud: 1 } ) );
		const rain = rules.lookOf( answer( { strength: 'light' } ) );
		const heavy = rules.lookOf( answer( { strength: 'heavy' } ) );
		assert.ok( brightness( overcast ) < brightness( scattered ) );
		assert.ok( brightness( heavy ) < brightness( rain ) && brightness( rain ) < brightness( overcast ) );
		// Overcast's fog stays far out (it was 600 m to 4 km), and its dome never wholly covered.
		assert.ok( overcast.fog.near >= 1500, JSON.stringify( overcast.fog ) );
		assert.ok( overcast.clouds.cover <= 0.85 );
		// The shadows cover what the clouds do, and at least most of it when it's raining.
		assert.equal( scattered.ground.cover, 0.3 );
		assert.ok( rain.ground.cover >= 0.85 );
		assert.ok( scattered.ground.shadow > overcast.ground.shadow && overcast.ground.shadow > rain.ground.shadow );
		assert.equal( overcast.ground.white, 0 );
		assert.ok( rules.lookOf( answer( { kind: 'snow', strength: 'heavy' } ) ).ground.white > rules.lookOf( answer( { kind: 'snow', strength: 'light' } ) ).ground.white );

	} );

	test( 'the clouds\' shadows: none with no cloud, all of it under a full cover, about as much as the cover between; the car\'s sun follows them', () => {

		const share = cover => {

			let shaded = 0;
			for ( let i = 0; i < 4000; i ++ ) shaded += rules.shadowAt( ( i * 37 ) % 8000 - 4000, ( i * 91 ) % 8000 - 4000, cover ) > 0.5;
			return shaded / 4000;

		};
		assert.equal( share( 0 ), 0 );
		assert.equal( share( 1 ), 1 );
		const half = share( 0.5 );
		assert.ok( half > 0.2 && half < 0.8, half );
		assert.ok( share( 0.3 ) < half && half < share( 0.8 ) );
		// It drifts: the same spot, the clouds moved on.
		const spots = Array.from( { length: 50 }, ( _, i ) => [ i * 61, i * 23 ] );
		assert.ok( spots.some( ( [ x, z ] ) => Math.abs( rules.shadowAt( x, z, 0.5 ) - rules.shadowAt( x, z, 0.5, [ 900, 0 ] ) ) > 0.5 ) );
		assert.ok( rules.sunAt( 0, 0.6 ) > 1 && rules.sunAt( 1, 0.6 ) < 0.5 );
		assert.equal( rules.sunAt( 0.3, 0 ), 1 );

	} );

	test( 'the chip', () => {

		assert.equal( rules.chipOf( answer() ), '11°C · Moderate rain · 45 km/h wind' );
		assert.equal( rules.chipOf( answer( { kind: 'snow', text: 'snow', temp: - 2.6, wind: 3 } ) ), '−3°C · Snow' );
		assert.equal( rules.chipOf( null ), '' );

	} );

	test( 'the wind', () => {

		const west = rules.windOf( answer( { wind: 5, windFrom: 270 } ), 0 );
		assert.ok( Math.abs( west.east - 5 ) < 1e-9 && Math.abs( west.north ) < 1e-9, JSON.stringify( west ) );
		const north = rules.windOf( answer( { wind: 5, windFrom: 0 } ), 0 );
		assert.ok( Math.abs( north.north + 5 ) < 1e-9 && Math.abs( north.east ) < 1e-9 );
		const sizes = [];
		for ( let t = 0; t <= 20; t += 0.25 ) {

			const { east, north: n } = rules.windOf( answer( { wind: 15 } ), t );
			sizes.push( Math.hypot( east, n ) );

		}

		assert.ok( sizes.every( s => s >= 15 * 0.6 - 1e-9 && s <= 15 * 1.4 + 1e-9 ) );
		assert.ok( new Set( sizes.map( s => s.toFixed( 3 ) ) ).size > 5, 'gusts' );
		for ( const t of [ 0, 3, 7.5 ] ) assert.ok( Math.abs( Math.hypot( ...Object.values( rules.windOf( answer( { wind: 8 } ), t ) ) ) - 8 ) < 1e-9 );
		assert.equal( rules.windOf( null, 0 ), null );

	} );

	test( 'the page\'s cells are the Worker\'s', () => {

		for ( let i = 0; i < 50; i ++ ) {

			const lat = Math.random() * 180 - 90, lon = Math.random() * 360 - 180;
			assert.equal( rules.cellOf( lat, lon ), cellOf( lat, lon ) );

		}

	} );

} );

describe( 'Review fixes (page)', () => {

	test( 'no asking above the clouds, and at most once a minute while moving', () => {

		const base = { on: true, asking: false, cell: '1,1', at: '1,2', now: 1e6, askAgain: 2e6, lastAsk: 0, altitude: 100 };
		assert.equal( rules.shouldAsk( base ), true, 'a new cell' );
		assert.equal( rules.shouldAsk( { ...base, altitude: 7000 } ), false, 'over the clouds' );
		assert.equal( rules.shouldAsk( { ...base, lastAsk: base.now - 30e3 } ), false, 'too soon' );
		assert.equal( rules.shouldAsk( { ...base, lastAsk: base.now - 61e3 } ), true );
		assert.equal( rules.shouldAsk( { ...base, at: '1,1' } ), false, 'same cell, not due' );
		assert.equal( rules.shouldAsk( { ...base, at: '1,1', now: 3e6 } ), true, 'due' );
		assert.equal( rules.shouldAsk( { ...base, asking: true } ), false );
		assert.equal( rules.shouldAsk( { ...base, on: false } ), false );
		assert.equal( rules.ASK_GAP, 60e3 );

	} );

	test( 'the sky is painted in the colours asked for (sRGB, not converted twice)', () => {

		// No clouds at the horizon (t = 1): the horizon colour, as written into the picture.
		const look = rules.lookOf( answer( { kind: 'clear', cloud: 0 } ) );
		const [ r, g, b ] = rules.skyRGB( look, 1, 0 );
		const want = look.sky[ 1 ];
		assert.deepEqual( [ r, g, b ].map( Math.round ), [ want >> 16 & 255, want >> 8 & 255, want & 255 ] );

	} );

} );
