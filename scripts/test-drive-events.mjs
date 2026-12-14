// npm run test:drive-events: World Drive's earthquakes, storms and wildfires on the Earth, in node, no
// browser. The Worker's half (worker/drive/earth-events.js) over an in-memory D1 (every migration) with
// the USGS, the National Hurricane Center and NASA FIRMS stubbed (their answers in their real shapes:
// the USGS's of 2026-12-11, the NHC's own sample, FIRMS's VIIRS CSV): trimmed to what the page takes,
// one lookup shared while fresh, one source failing leaving the other's, fires only with a key, the
// caps. And the page's rules (src/drive-app/events-rules.js): which quake's told of, how it's felt,
// a storm's name and category, the fires near the car, the chips' words.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { EVENTS_FRESH, FIRES_FRESH, compassWay, firesOf, firesUrl, getEvents, getFires, jmaStormsOf, quakesOf, stormsOf } from '../worker/drive/earth-events.js';
import { ago, feltReach, fireWords, firesNear, markedQuakes, quakeNear, quakePlace, quakeSize, quakeWords, shakeOf, smokeOf, stormName, stormNear, stormWords } from '../src/drive-app/events-rules.js';

const NOW = Date.UTC( 2026, 11, 11, 6, 30 );

function sqliteD1() {

	const db = new DatabaseSync( ':memory:' );
	const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
	for ( const file of readdirSync( migrations ).sort() ) db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) );
	const row = values => values && { ...values };
	const statement = ( sql, values = [] ) => ( {
		bind: ( ...bound ) => statement( sql, bound ),
		first: async () => row( db.prepare( sql ).get( ...values ) ) ?? null,
		all: async () => ( { results: db.prepare( sql ).all( ...values ).map( row ) } ),
		run: async () => ( { results: [], meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } } ),
	} );
	return { prepare: sql => statement( sql ) };

}

export const USGS = {
	type: 'FeatureCollection',
	metadata: { generated: NOW, title: 'USGS Magnitude 2.5+ Earthquakes, Past Day', count: 4 },
	features: [
		{ type: 'Feature', id: 'aka2026yltogv', properties: { mag: 5.2, place: '8 km NNW of Minto, Alaska', time: NOW - 20 * 60e3, type: 'earthquake', tsunami: 0 }, geometry: { type: 'Point', coordinates: [ - 149.418, 65.224, 5 ] } },
		{ type: 'Feature', id: 'hv75083397', properties: { mag: 2.66, place: '13 km SSE of Honaunau-Napoopoo, Hawaii', time: NOW - 80 * 60e3, type: 'earthquake', tsunami: 0 }, geometry: { type: 'Point', coordinates: [ - 155.8385, 19.3375, 15.86 ] } },
		{ type: 'Feature', id: 'us7000u5im', properties: { mag: 4.6, place: 'south of the Fiji Islands', time: NOW - 5 * 3600e3, type: 'earthquake', tsunami: 0 }, geometry: { type: 'Point', coordinates: [ 179.379, - 25.1, 540 ] } },
		{ type: 'Feature', id: 'blast1', properties: { mag: 2.9, place: 'quarry', time: NOW - 3600e3, type: 'quarry blast' }, geometry: { type: 'Point', coordinates: [ - 120, 40, 0 ] } },
	],
};

// The NHC's own sample answer (nhc.noaa.gov/productexamples/NHC_JSON_Sample.json), trimmed, and a
// hurricane.
export const NHC = {
	activeStorms: [
		{ id: 'al062023', binNumber: 'AT1', name: 'Gert', classification: 'TD', intensity: '25', pressure: '1008', latitude: '17.1N', longitude: '58.4W', latitudeNumeric: 17.1, longitudeNumeric: - 58.4, movementDir: 285, movementSpeed: 9, lastUpdate: '2023-08-22T03:00:00.000Z' },
		{ id: 'al052025', binNumber: 'AT5', name: 'Erin', classification: 'HU', intensity: '100', pressure: '955', latitudeNumeric: 25.8, longitudeNumeric: - 72.5, movementDir: 315, movementSpeed: 11 },
	],
};

import { JMA_SPECS, JMA_TARGETS } from './fixtures/jma-typhoon.mjs';

export const FIRMS = [
	'latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight',
	'34.21234,-118.45678,345.2,0.39,0.36,2026-12-11,0418,N20,VIIRS,h,2.0NRT,290.1,52.3,N',
	'34.25,-118.40,330.0,0.39,0.36,2026-12-11,0418,N20,VIIRS,n,2.0NRT,288.0,8.4,N',
	'34.30,-118.30,301.0,0.39,0.36,2026-12-11,0418,N20,VIIRS,l,2.0NRT,280.0,1.2,N',
].join( '\n' );

function stub( answers, { status = 200, throws = false } = {} ) {

	const calls = [];
	const fetch = async url => {

		calls.push( String( url ) );
		const body = typeof answers === 'function' ? answers( String( url ) ) : answers;
		if ( throws || body instanceof Error ) throw new Error( 'down' );
		return new Response( typeof body === 'string' ? body : JSON.stringify( body ), { status } );

	};
	return { calls, fetch };

}

const context = ( path, env, now = NOW ) => ( { url: new URL( `https://worlddrive.app${ path }` ), env, now, request: new Request( `https://worlddrive.app${ path }` ) } );
const jma = url => url.endsWith( 'targetTc.json' ) ? JMA_TARGETS : JMA_SPECS[ url.match( /TC\d{4}/ )?.[ 0 ] ] ?? new Error( 'none' );
const sources = url => url.includes( 'usgs' ) ? USGS : url.includes( 'nhc' ) ? NHC : url.includes( 'jma' ) ? jma( url ) : FIRMS;

describe( 'Worker: earthquakes, storms, wildfires', () => {

	test( "the USGS's quakes trimmed, biggest first, blasts left out", () => {

		const quakes = quakesOf( USGS );
		assert.deepEqual( quakes.map( q => q[ 0 ] ), [ 'aka2026yltogv', 'us7000u5im', 'hv75083397' ] );
		assert.deepEqual( quakes[ 0 ].slice( 1, 7 ), [ 65.224, - 149.418, 5, 5.2, NOW - 20 * 60e3, '8 km NNW of Minto, Alaska' ] );
		assert.equal( quakesOf( { nope: 1 } ), null );

	} );

	test( "the NHC's storms", () => {

		const storms = stormsOf( NHC );
		assert.deepEqual( storms[ 0 ], [ 'al062023', 'Gert', 'TD', 17.1, - 58.4, 25, 285, 9, 1008 ] );
		assert.equal( storms[ 1 ][ 5 ], 100 );
		assert.deepEqual( stormsOf( { activeStorms: [] } ), [] );

	} );

	test( "JMA's typhoons: from its kinds, winds (knots, or m/s) and way in Japanese", () => {

		const storms = jmaStormsOf( JMA_TARGETS.map( t => [ t, JMA_SPECS[ t.tropicalCyclone ] ] ) );
		assert.deepEqual( storms[ 0 ], [ 'TC2531', 'Fung-Wong', 'TY', 14.2, 128.5, 85, 292.5, 11, 950 ] );
		assert.deepEqual( storms[ 1 ], [ 'TC2532', '', 'TD', 9.1, 112.4, 29, 0, 0, 1004 ] );
		assert.equal( compassWay( '北北西' ), 337.5 );
		assert.equal( compassWay( 'SE' ), 135 );
		assert.equal( compassWay( '不定' ), null );
		// (A storm without its file, or with a place that doesn't read, is left out.)
		assert.deepEqual( jmaStormsOf( [ [ JMA_TARGETS[ 0 ], null ], [ JMA_TARGETS[ 1 ], [ { part: 'title' }, { advancedHours: 0, position: {} } ] ] ] ), [] );

	} );

	test( "FIRMS's hotspots: low confidence left out, strongest first, how long ago", () => {

		const { fires } = firesOf( [ FIRMS, '' ], NOW );
		assert.equal( fires.length, 2 );
		assert.deepEqual( fires[ 0 ], [ 34.2123, - 118.4568, 52.3, 2.2 ] );
		assert.equal( firesOf( [ 'Invalid MAP_KEY.' ], NOW ), null );
		assert.equal( firesUrl( 'k', 'VIIRS_SNPP_NRT', 34.2, - 118.4 ), 'https://firms.modaps.eosdis.nasa.gov/api/area/csv/k/VIIRS_SNPP_NRT/-119.5,33.5,-117.5,35.5/1' );

	} );

	test( 'events: both sources in one answer, shared while fresh', async () => {

		const env = { DB: sqliteD1() };
		const s = stub( sources );
		const res = await getEvents( context( '/api/events', env ), s.fetch );
		assert.equal( res.status, 200 );
		assert.match( res.headers.get( 'Cache-Control' ), /^public, max-age=300$/ );
		const body = await res.json();
		assert.equal( body.quakes.length, 3 );
		// (The NHC's two, then JMA's typhoon and depression.)
		assert.deepEqual( body.storms.map( storm => storm[ 0 ] ), [ 'al062023', 'al052025', 'TC2531', 'TC2532' ] );
		// (The USGS, the NHC, JMA's list and its two storms.)
		assert.equal( s.calls.length, 5 );
		await getEvents( context( '/api/events', env, NOW + EVENTS_FRESH - 1 ), s.fetch );
		assert.equal( s.calls.length, 5 );
		await getEvents( context( '/api/events', env, NOW + EVENTS_FRESH + 1 ), s.fetch );
		assert.equal( s.calls.length, 10 );

	} );

	test( "events: the NHC down leaves the USGS's; both down is none", async () => {

		const half = stub( url => url.includes( 'nhc' ) || url.includes( 'jma' ) ? new Error( 'down' ) : USGS );
		const body = await ( await getEvents( context( '/api/events', { DB: sqliteD1() } ), half.fetch ) ).json();
		assert.equal( body.quakes.length, 3 );
		assert.deepEqual( body.storms, [] );
		const none = stub( {}, { throws: true } );
		assert.equal( ( await getEvents( context( '/api/events', { DB: sqliteD1() } ), none.fetch ) ).status, 204 );

	} );

	test( 'fires: none without a key; with one, both satellites asked, a cell shared, the cap', async () => {

		const s = stub( sources );
		assert.equal( ( await getFires( context( '/api/fires?lat=34.2&lon=-118.4', { DB: sqliteD1() } ), s.fetch ) ).status, 204 );
		assert.equal( s.calls.length, 0 );
		const env = { DB: sqliteD1(), FIRMS_MAP_KEY: 'k', FIRES_DAILY_CAP: '1' };
		const res = await getFires( context( '/api/fires?lat=34.2&lon=-118.4', env ), s.fetch );
		assert.equal( res.status, 200 );
		assert.equal( ( await res.json() ).fires.length, 4 );
		assert.equal( s.calls.length, 2 );
		await getFires( context( '/api/fires?lat=34.9&lon=-118.9', env, NOW + FIRES_FRESH - 1 ), s.fetch );
		assert.equal( s.calls.length, 2 );
		assert.equal( ( await getFires( context( '/api/fires?lat=40&lon=-118.9', env ), s.fetch ) ).status, 204 );
		assert.equal( ( await getFires( context( '/api/fires?lat=x', env ), s.fetch ) ).status, 400 );

	} );

} );

describe( 'the page: quakes, storms, fires', () => {

	const quakes = quakesOf( USGS );
	const storms = stormsOf( NHC );

	test( 'how far a quake is felt, and when it shakes', () => {

		assert.ok( Math.abs( feltReach( 5 ) - 79 ) < 1 );
		assert.ok( shakeOf( 5.2, 10, 60 ) > 0.5 );
		assert.equal( shakeOf( 5.2, 10, 3600 ), 0 );
		assert.equal( shakeOf( 3, 50, 60 ), 0 );
		assert.equal( ago( NOW - 20 * 60e3, NOW ), '20 min ago' );
		assert.equal( ago( NOW - 5 * 3600e3, NOW ), '5 h ago' );

	} );

	test( "the quake told of near Fairbanks, and none in Vancouver", () => {

		const near = quakeNear( quakes, 64.84, - 147.72, NOW );
		assert.equal( near.quake[ 0 ], 'aka2026yltogv' );
		assert.equal( quakeWords( near, NOW ), '〰️ M5.2 earthquake 90 km to the NW · 20 min ago' );
		assert.equal( quakeNear( quakes, 49.28, - 123.12, NOW ), null );
		assert.equal( quakeNear( quakes, 64.84, - 147.72, NOW + 25 * 3600e3 ), null );

	} );

	test( 'storms: named with their category, told of within 1,000 km', () => {

		assert.equal( stormName( storms[ 0 ] ), 'Tropical Depression Gert' );
		assert.equal( stormName( storms[ 1 ] ), 'Hurricane Erin (Cat 3)' );
		const near = stormNear( storms, 25.0, - 77.3 );
		assert.equal( near.storm[ 1 ], 'Erin' );
		assert.equal( stormWords( near ), '🌀 Hurricane Erin (Cat 3) 490 km to the E · 185 km/h winds' );
		assert.equal( stormWords( stormNear( storms, 25.8, - 72.6 ) ), '🌀 Hurricane Erin (Cat 3) over you · 185 km/h winds' );
		assert.equal( stormNear( storms, 49.28, - 123.12 ), null );
		// JMA's typhoon and severe tropical storm.
		assert.equal( stormName( [ 'TC2531', 'Fung-Wong', 'TY', 14.2, 128.5, 85 ] ), 'Typhoon Fung-Wong (Cat 2)' );
		assert.equal( stormName( [ 'TC2533', 'Koto', 'SVS', 14.2, 128.5, 55 ] ), 'Severe Tropical Storm Koto' );

	} );

	test( 'fires near the car, their words and smoke', () => {

		const { fires } = firesOf( [ FIRMS ], NOW );
		const near = firesNear( fires, 34.2, - 118.5 );
		assert.equal( near.length, 2 );
		assert.equal( fireWords( near ), '🔥 2 wildfire hotspots within 60 km' );
		assert.equal( fireWords( near.slice( 0, 1 ) ), '🔥 Wildfire 4 km to the E' );
		assert.equal( fireWords( [] ), '' );
		assert.ok( smokeOf( 500 ).tall > 3000 && smokeOf( 2 ).tall < 1100 );

	} );

	test( "the globe's marks: magnitude 4.5 and up (5 on a phone), a day, biggest first; sized and named", () => {

		assert.deepEqual( markedQuakes( quakes, NOW ).map( q => q[ 0 ] ), [ 'aka2026yltogv', 'us7000u5im' ] );
		assert.deepEqual( markedQuakes( quakes, NOW, 5 ).map( q => q[ 0 ] ), [ 'aka2026yltogv' ] );
		assert.deepEqual( markedQuakes( [ [ 'a', 0, 0, 0, 4.6, NOW ], [ 'b', 0, 0, 0, 6.1, NOW ], [ 'c', 0, 0, 0, 4.4, NOW ] ], NOW ).map( q => q[ 0 ] ), [ 'b', 'a' ] );
		assert.equal( quakeSize( 4.5 ), 8 );
		assert.equal( quakeSize( 6 ), 19 );
		assert.equal( quakeSize( 9 ), 34 );
		assert.deepEqual( quakePlace( quakes[ 0 ] ), { lat: 65.224, lon: - 149.418, name: 'M5.2 earthquake, 8 km NNW of Minto, Alaska' } );

	} );

} );
