// City Drive's places ready ahead of time (src/drive-app/city/ready-spots.js): node --test, no network.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { loadCity } from '../src/drive-app/city/build.js';
import { loadExtras } from '../src/drive-app/city/extras.js';
import { loadFar } from '../src/drive-app/city/far.js';
import { loadTrees } from '../src/drive-app/city/props.js';
import { READY_SPOTS, loadReady, packPlace, readySpotAt, startNear, unpackPlace } from '../src/drive-app/city/ready-spots.js';
import { loadShops } from '../src/drive-app/city/shops.js';
import { loadCrossings, loadWalks } from '../src/drive-app/city/streets.js';
import { makeReadySpots } from './make-ready-spots.mjs';

const place = () => ( {
	counts: { buildings: 1 },
	city: {
		name: 'x', roads: [ [ [ 0, 0, 0, 1000 ], 8, 'minor' ], [ [ 3000, 0, 4000, 0 ], 8, 'minor' ], [ [ 2990, 0, 2990, 10 ], 2, 'path' ] ],
		starts: [ { name: 'x', at: [ 0, 50 ], heading: 0 } ],
		ground: { columns: 2, rows: 2, spacing: 10, heights: [ 1.23456, - 3, 0, 812.75 ], moved: [ 0, 0.5, 0, 0 ], kinds: Uint8Array.of( 0, 1, 2, 14 ) },
	},
} );
const answer = ( bytes, type = 'application/octet-stream' ) => async () => new Response( bytes, { headers: { 'Content-Type': type } } );
const [ spot ] = READY_SPOTS;

test( 'a place packs and reads back the same, its heights to 1/64 m', () => {

	const back = unpackPlace( packPlace( place(), 5 ).buffer );
	assert.equal( back.made, 5 );
	assert.deepEqual( back.city.roads, place().city.roads );
	assert.deepEqual( [ ...back.city.ground.kinds ], [ 0, 1, 2, 14 ] );
	[ ...back.city.ground.heights ].forEach( ( h, i ) => assert.ok( Math.abs( h - place().city.ground.heights[ i ] ) <= 1 / 128 ) );
	assert.throws( () => unpackPlace( packPlace( place() ).buffer.slice( 0, - 4 ) ) );

} );

test( 'a pick near a ready spot is driven in it, one further off isn\'t', () => {

	assert.equal( readySpotAt( spot.lat, spot.lon ).spot.id, spot.id );
	assert.equal( readySpotAt( spot.lat + 0.003, spot.lon ).spot.id, spot.id );
	assert.equal( readySpotAt( spot.lat + 0.005, spot.lon ), null );
	assert.equal( new Set( READY_SPOTS.map( s => s.id ) ).size, READY_SPOTS.length );

} );

test( 'a drive starts on the street nearest the pick, never a path', () => {

	assert.deepEqual( startNear( place().city, 299, 0 ), { at: [ 350, 0 ], heading: 90 } );

} );

test( 'a drive never starts on a street under a building, where it would land on the roof', () => {

	// (Monaco: a block over the nearest street's middle; the ride's put on the next one.)
	const block = ( x0, y0, x1, y1 ) => [ [ x0, y0, x1, y0, x1, y1, x0, y1 ], 0, 90, '#fff', 0, 0 ];
	const covered = { ...place().city, buildings: [ block( 3300, - 100, 3700, 100 ) ] };
	assert.deepEqual( startNear( covered, 299, 0 ), { at: [ 0, 50 ], heading: 0 } );
	// A roof that only its nose or one side would be under counts; one beside the street doesn't.
	assert.deepEqual( startNear( { ...covered, buildings: [ block( 3520, - 100, 3700, 100 ) ] }, 299, 0 ).at, [ 0, 50 ] );
	assert.deepEqual( startNear( { ...covered, buildings: [ block( 3300, 6, 3700, 300 ) ] }, 299, 0 ).at, [ 0, 50 ] );
	assert.deepEqual( startNear( { ...covered, buildings: [ block( 3300, 40, 3700, 300 ) ] }, 299, 0 ).at, [ 350, 0 ] );
	// Every street under one: the nearest, rather than nowhere.
	assert.deepEqual( startNear( { ...covered, buildings: [ block( - 100, - 100, 4100, 1100 ) ] }, 299, 0 ).at, [ 350, 0 ] );

} );

test( 'loadReady answers the place, and null for none, an old one, a page in its place, or a broken one', async () => {

	const at = { lat: spot.lat, lon: spot.lon, name: 'Here' }, now = 1e12;
	const file = gzipSync( packPlace( place(), now ) );
	const made = await loadReady( at, { fetcher: answer( file ), now } );
	assert.equal( made.city.name, 'Here' );
	assert.equal( made.counts.ready, spot.id );
	assert.deepEqual( made.city.starts, [ { name: 'Here', at: [ 0, 50 ], heading: 0 } ] );
	// A link's own spot is counted from the place it asked for, which isn't the ready square's middle.
	const north = await loadReady( { ...at, lat: spot.lat + 0.001 }, { fetcher: answer( file ), now } );
	assert.deepEqual( [ made, north ].map( m => m.city.asked.map( Math.round ) ), [ [ 0, 0 ], [ 0, 111 ] ] );
	assert.equal( await loadReady( at, { fetcher: answer( file ), now: now + 46 * 86400000 } ), null );
	assert.equal( await loadReady( at, { fetcher: answer( file, 'text/html' ), now } ), null );
	assert.equal( await loadReady( at, { fetcher: answer( file.subarray( 0, 40 ) ), now } ), null );
	assert.equal( await loadReady( at, { fetcher: async () => new Response( '', { status: 404 } ), now } ), null );
	assert.equal( await loadReady( { ...at, lat: 0 }, { fetcher: () => assert.fail( 'asked' ), now } ), null );

} );

// A city's files are made again under the same names. The site lets them be kept, so what's asked is
// whether the kept one is still the one, or someone who's been there sees it as it was.
test( 'a place\'s files are never shown from an old copy without asking', async () => {

	const asked = [], fetcher = globalThis.fetch, answers = async ( url, { cache } = {} ) => { asked.push( [ String( url ), cache ] ); return new Response( '', { status: 404 } ); };
	globalThis.fetch = answers;
	try {

		await loadReady( { lat: spot.lat, lon: spot.lon, name: 'Here' } );
		for ( const load of [ loadExtras, loadShops, loadWalks, loadCrossings, loadFar, loadTrees ] ) await load( '/cities/vancouver.json' );
		await loadCity( '/cities/vancouver.json' ).catch( () => {} );

	} finally { globalThis.fetch = fetcher; }
	assert.equal( asked.length, 9 );
	for ( const [ url, cache ] of asked ) assert.equal( cache, 'no-cache', url );

} );

test( 'a place the builder was too slow for is made on its own after the rest, as long as there\'s time', async t => {

	t.mock.method( console, 'warn', () => {} );
	t.mock.method( console, 'log', () => {} );
	const folder = mkdtempSync( join( tmpdir(), 'ready-' ) ), spots = READY_SPOTS.slice( 0, 5 ), slow = new Set( spots.slice( 1, 3 ).map( spot => spot.id ) );
	t.after( () => rmSync( folder, { recursive: true } ) );
	let asked = [], going = 0;
	const put = takes => async spot => { asked.push( spot.id ); const together = going ++; await new Promise( done => setTimeout( done, takes( spot, together ) ) ); going --; return [ place(), null ]; };
	const first = await makeReadySpots( folder, spots, { put: put( spot => slow.has( spot.id ) ? 150 : 1 ), wait: 50, again: 1000, againAll: 2000 } );
	assert.deepEqual( first.missed, [] );
	assert.equal( first.made.length, 5 );
	assert.deepEqual( asked.slice( 5 ), [ ...slow ] );
	for ( const spot of spots ) assert.ok( existsSync( join( folder, `cities/ready/${ spot.id }.gz` ) ), spot.id );
	// With the time for that gone, the rest are left and named once each.
	const out = await makeReadySpots( folder, spots, { put: put( spot => slow.has( spot.id ) ? 300 : 1 ), wait: 20, again: 60, againAll: 50 } );
	assert.deepEqual( out.missed, [ ...slow ] );
	// The map down: none made, and none tried again.
	asked = [];
	const none = await makeReadySpots( folder, spots, { put: async spot => { asked.push( spot.id ); throw new Error( 'down' ); } } );
	assert.equal( none.made.length, 0 );
	assert.equal( asked.length, new Set( asked ).size );

} );
