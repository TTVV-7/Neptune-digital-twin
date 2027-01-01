// npm run test:tides: real tides and sea ice, in node, no browser. The page's tide sums
// (src/drive-app/tide-rules.js) against NOAA's own published predictions for US stations, from the
// tiles' nearest point to each gauge (scripts/tides/out: NOAA's harmonic constants and tide tables,
// both saved by the one-off make-tides workflow); the tiles' format; the ice answers' reading
// (ice-rules.js) and the Worker's half (worker/drive/sea-feeds.js) over an in-memory D1 with NOAA's
// OPeNDAP server stubbed, and the samples it saved.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { CONSTITUENTS, PER, argumentsAt, nearestIn, readCoarse, readTile, tideAt, tideWords, tileOf, turnsAfter } from '../src/drive-app/tide-rules.js';
import { iceAt, iceGrid, iceWords } from '../src/drive-app/ice-rules.js';
import { getSeaIce, ICE_WAIT, iceAllOf, iceOf, latestIce } from '../worker/drive/sea-feeds.js';
import { Group, Mesh, MeshBasicMaterial, Raycaster, SphereGeometry, Vector3 } from 'three';
import { createSeaIce } from '../src/drive-app/seaice.js';

const OUT = new URL( './tides/out/', import.meta.url );
const TILES = new URL( '../drive/public/tides/', import.meta.url );
const read = name => JSON.parse( readFileSync( new URL( name, OUT ), 'utf8' ) );
const HOUR = 3600e3;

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

// NOAA's hourly predictions (MSL, metres): [ [ ms, height ] ].
function noaa( station ) {

	const body = read( `noaa-${ station }.json` );
	return body.predictions.map( p => [ Date.parse( p.t.replace( ' ', 'T' ) + 'Z' ), Number( p.v ) ] );

}

describe( 'the tide sums', () => {

	test( 'the constituents turn at their own speeds', () => {

		// M2 goes round once in 12.4206 h, K1 in 23.9345 h, S2 in exactly 12 h.
		const t0 = Date.UTC( 2026, 11, 14 );
		const turn = ( k, hours ) => ( ( argumentsAt( t0 + hours * HOUR )[ k ][ 0 ] - argumentsAt( t0 )[ k ][ 0 ] ) % 360 + 360 ) % 360;
		assert.ok( Math.abs( turn( 0, 12.4206012 ) ) < 0.05 || Math.abs( turn( 0, 12.4206012 ) - 360 ) < 0.05 );
		assert.ok( Math.abs( turn( 1, 12 ) ) < 1e-6 || Math.abs( turn( 1, 12 ) - 360 ) < 1e-6 );
		assert.ok( Math.abs( turn( 4, 23.9344697 ) ) < 0.05 || Math.abs( turn( 4, 23.9344697 ) - 360 ) < 0.05 );

	} );

	// Each gauge's nearest point in the (fitted) tiles.
	const harcons = existsSync( new URL( 'noaa-harcons.json', OUT ) ) ? read( 'noaa-harcons.json' ) : {};
	const pointAt = station => {

		const g = harcons[ station ];
		if ( ! g || ! existsSync( new URL( 'index.json', TILES ) ) ) return null;
		const name = tileOf( Number( g.lat ), Number( g.lng ) );
		if ( ! existsSync( new URL( `${ name }.bin`, TILES ) ) ) return null;
		const buffer = readFileSync( new URL( `${ name }.bin`, TILES ) );
		return nearestIn( readTile( name, buffer.buffer.slice( buffer.byteOffset, buffer.byteOffset + buffer.length ) ), Number( g.lat ), Number( g.lng ), 4 );

	};
	const stations = { seattle: '9447130', 'san-francisco': '9414290', boston: '8443970', anchorage: '9455920', honolulu: '1612340', 'cherry-point': '9449424', 'friday-harbor': '9449880', 'port-townsend': '9444900' };
	for ( const [ name, station ] of Object.entries( stations ) ) {

		const point = pointAt( station );
		test( `${ name }: the tiles follow NOAA's tide table`, { skip: ! point || ! existsSync( new URL( `noaa-${ station }.json`, OUT ) ) }, () => {

			const table = noaa( station );
			const ours = table.map( ( [ ms ] ) => tideAt( point, ms ) );
			const theirs = table.map( ( [ , v ] ) => v );
			const mean = theirs.reduce( ( a, b ) => a + b, 0 ) / theirs.length;
			const range = Math.max( ...theirs ) - Math.min( ...theirs );
			const rms = Math.sqrt( ours.reduce( ( sum, v, i ) => sum + ( v - ( theirs[ i ] - mean ) ) ** 2, 0 ) / ours.length );
			// (9 constituents to NOAA's 37, on a 1/8° grid fitted to the gauges: within a tenth of the
			// day's range.)
			console.log( `${ name }: range ${ range.toFixed( 2 ) } m, rms ${ rms.toFixed( 2 ) } m` );
			assert.ok( rms < Math.max( 0.15, range * 0.1 ), `${ name } rms ${ rms } over range ${ range }` );

		} );

	}

	test( 'turns are the highs and lows, about 6 h apart for a semidiurnal tide', () => {

		const point = CONSTITUENTS.map( ( c, k ) => k === 0 ? [ 1000, 0 ] : [ 0, 0 ] );
		const turns = turnsAfter( point, Date.UTC( 2026, 11, 14 ) );
		assert.ok( turns.length >= 3 );
		for ( let i = 1; i < turns.length; i ++ ) {

			assert.notEqual( turns[ i ].high, turns[ i - 1 ].high );
			assert.ok( Math.abs( ( turns[ i ].at - turns[ i - 1 ].at ) / HOUR - 6.21 ) < 0.1 );

		}

		for ( const t of turns ) assert.ok( Math.abs( Math.abs( t.height ) - 1 ) < 0.05 );

	} );

	test( 'the chip says it', () => {

		const words = tideWords( 1.84, true, { at: 0, high: true }, () => '3:12 PM' );
		assert.equal( words, 'Tide +1.8 m ↑ · high 3:12 PM' );
		assert.equal( tideWords( - 0.3, false, null, () => '' ), 'Tide −0.3 m ↓' );

	} );

} );

describe( 'the tide tiles', { skip: ! existsSync( new URL( 'index.json', TILES ) ) }, () => {

	test( 'Vancouver has a fine tile, and its point there is a real tide', () => {

		const index = JSON.parse( readFileSync( new URL( 'index.json', TILES ), 'utf8' ) );
		assert.deepEqual( index.constituents, CONSTITUENTS );
		const name = tileOf( 49.29, - 123.15 );
		assert.ok( index.tiles.includes( name ) );
		const buffer = readFileSync( new URL( `${ name }.bin`, TILES ) );
		const tile = readTile( name, buffer.buffer.slice( buffer.byteOffset, buffer.byteOffset + buffer.length ) );
		assert.ok( tile.points.size > 0 && tile.points.size <= PER * PER );
		// English Bay: a mixed tide, M2 about 0.9 m and K1 about 0.85 m at Point Atkinson.
		const point = nearestIn( tile, 49.29, - 123.18 );
		assert.ok( point );
		const amp = k => Math.hypot( ...point[ k ] ) / 1000;
		assert.ok( amp( 0 ) > 0.6 && amp( 0 ) < 1.3, `M2 ${ amp( 0 ) }` );
		assert.ok( amp( 4 ) > 0.6 && amp( 4 ) < 1.1, `K1 ${ amp( 4 ) }` );

	} );

	test( 'the coarse grid has the open sea and not the middle of a continent', () => {

		const buffer = readFileSync( new URL( 'coarse.bin', TILES ) );
		const coarse = readCoarse( buffer.buffer.slice( buffer.byteOffset, buffer.byteOffset + buffer.length ) );
		assert.ok( coarse.point( 0, - 140 ) );
		assert.equal( coarse.point( 45, 90 ), null );

	} );

} );

describe( 'sea ice', () => {

	const grid = Array.from( { length: 180 }, ( _, r ) => r > 160 ? 'A'.repeat( 360 ) : '0'.repeat( 360 ) );

	test( 'the grid and the words', () => {

		assert.equal( iceGrid( { grid } ), grid );
		assert.equal( iceGrid( { grid: grid.slice( 1 ) } ), null );
		assert.equal( iceAt.square( grid, 85, 10 ), 1 );
		assert.equal( iceAt.square( grid, 49, - 123 ), 0 );
		assert.ok( iceAt.near( grid, 69.5, 0 ) );
		assert.ok( ! iceAt.near( grid, 60, 0 ) );
		assert.equal( iceWords( 0.97 ), '🧊 Pack ice · 97% frozen' );
		assert.equal( iceWords( 0.4 ), '🧊 Sea ice · 40% frozen' );
		assert.equal( iceWords( 0 ), '' );

	} );

	test( 'the ice round the vehicle fades out at the grid\'s edge', () => {

		const points = [ [ 64, 22, 0.8 ] ];
		assert.equal( iceAt.points( points, 64, 22 ), 0.8 );
		assert.equal( iceAt.points( points, 64.5, 22 ), 0 );
		const mid = iceAt.points( points, 64.18, 22 );
		assert.ok( mid > 0 && mid < 0.8 );

	} );

	const sample = name => existsSync( new URL( name, OUT ) ) ? readFileSync( new URL( name, OUT ), 'utf8' ) : null;

	test( 'NOAA\'s whole-Earth answer reads into the grid', { skip: ! sample( 'psl-icec-global.ascii' ) }, () => {

		const got = iceAllOf( sample( 'psl-icec-global.ascii' ) );
		assert.ok( got, 'read' );
		assert.equal( got.grid.length, 180 );
		assert.equal( new Date( got.at ).toISOString().slice( 0, 10 ), '2026-12-07' );
		// December: the Arctic Ocean's frozen, the tropics and Europe's open seas aren't.
		assert.ok( iceAt.square( got.grid, 85, 0 ) >= 0.7, `north pole ${ iceAt.square( got.grid, 85, 0 ) }` );
		assert.ok( iceAt.square( got.grid, - 70, - 40 ) > 0, 'Weddell Sea' );
		assert.equal( iceAt.square( got.grid, 0, - 140 ), 0 );
		assert.equal( iceAt.square( got.grid, 50, - 20 ), 0 );

	} );

	test( 'NOAA\'s answer round a cell reads into its points', { skip: ! sample( 'psl-icec-baltic.ascii' ) }, () => {

		const got = iceOf( sample( 'psl-icec-baltic.ascii' ) );
		assert.ok( got );
		assert.equal( new Date( got.at ).toISOString().slice( 0, 10 ), '2026-12-07' );
		// (Early December: the Gulf of Bothnia hadn't frozen yet.)
		assert.deepEqual( got.points, [] );

	} );

	test( 'the Worker answers once a cell, shares it, and 204s on failure', async () => {

		const env = { DB: sqliteD1() };
		const ascii = [
			'Dataset { } x;', '---------------------------------------------', 'icec.icec[1][2][2]',
			'[0][0], 0.62, -9.96921E36', '[0][1], -9.96921E36, 1.0', '',
			'icec.time[1]', '82890.0', '', 'icec.lat[2]', '64.125, 64.375', '', 'icec.lon[2]', '22.125, 22.375', '',
		].join( '\n' );
		const asked = [];
		const fetch = async url => {

			asked.push( url );
			assert.ok( url.startsWith( 'https://psl.noaa.gov/thredds/dodsC/Datasets/noaa.oisst.v2.highres/icec.day.mean.2026.nc' ) );
			if ( url.endsWith( '.dds' ) ) return new Response( 'Dataset {\n    Float64 time[time = 346];\n} x;', { status: 200 } );
			return new Response( ascii, { status: 200 } );

		};
		const ctx = ( lat, lon ) => ( { url: new URL( `https://worlddrive.app/api/seaice?lat=${ lat }&lon=${ lon }` ), env, now: Date.UTC( 2026, 11, 14 ), request: new Request( 'https://worlddrive.app/' ) } );
		const res = await getSeaIce( ctx( 64.2, 22.3 ), fetch );
		assert.equal( res.status, 200 );
		const answer = await res.json();
		assert.deepEqual( answer.points, [ [ 64.125, 22.125, 0.62 ], [ 64.375, 22.375, 1 ] ] );
		assert.equal( new Date( answer.at ).toISOString().slice( 0, 10 ), '2026-12-12' );
		assert.match( asked[ 1 ], /icec%5B345%5D%5B614:622%5D%5B86:94%5D$/ );
		await getSeaIce( ctx( 64.9, 22.9 ), fetch );
		assert.equal( asked.length, 2 );
		const down = await getSeaIce( ctx( 10.5, 10.5 ), async () => new Response( 'no', { status: 500 } ) );
		assert.equal( down.status, 204 );
		// (In the new year's first days, before its file is out, the year before's newest day.)
		const early = await latestIce( Date.UTC( 2027, 0, 1 ), async url => url.includes( '2027' ) ? new Response( '', { status: 404 } ) : new Response( 'time = 365', { status: 200 } ) );
		assert.deepEqual( early, { url: 'https://psl.noaa.gov/thredds/dodsC/Datasets/noaa.oisst.v2.highres/icec.day.mean.2026.nc', day: 364 } );

	} );

	test( 'the Worker gives up on a NOAA that hangs, and keeps that it did', async () => {

		const env = { DB: sqliteD1() };
		let asked = 0;
		// (Answers only by being given up on, as their server has for two minutes at a time.)
		const hung = ( url, { signal } = {} ) => new Promise( ( _, reject ) => {

			asked ++;
			signal?.addEventListener( 'abort', () => reject( signal.reason ) );

		} );
		const ctx = { url: new URL( 'https://worlddrive.app/api/seaice' ), env, now: Date.UTC( 2026, 11, 14 ), request: new Request( 'https://worlddrive.app/' ) };
		// (A waiting AbortSignal.timeout alone doesn't keep node going.)
		const awake = setInterval( () => {}, 1000 );
		let late;
		const res = await Promise.race( [ getSeaIce( ctx, hung ), new Promise( done => { late = setTimeout( done, ICE_WAIT + 5000, null ); } ) ] );
		clearTimeout( late );
		clearInterval( awake );
		assert.equal( res?.status, 204 );
		// The next to ask is told straight away: NOAA isn't asked again for a while.
		assert.equal( ( await getSeaIce( ctx, hung ) ).status, 204 );
		assert.equal( asked, 1 );

	} );

} );

describe( 'Sea ice on the globe', () => {

	test( 'its layer over the Earth\'s picture is never hit by a ray: the globe\'s controls, taps and heights find the Earth under it', () => {

		const R = 6371000;
		const earth = new Group();
		const testEarth = new Mesh( new SphereGeometry( 1, 64, 32 ), new MeshBasicMaterial() );
		testEarth.name = 'test-earth';
		testEarth.scale.setScalar( R );
		earth.add( testEarth );
		const ice = createSeaIce( { earth, testEarth, fetch: async () => ( { ok: false, status: 503 } ) } );
		earth.updateMatrixWorld( true );
		assert.ok( earth.getObjectByName( 'sea-ice' ), 'the layer is on the Earth' );
		// (Down from high over it, as a tap from the globe's view, or GlobeControls finding the ground
		// under the camera from above it, does.)
		const ray = new Raycaster( new Vector3( 0, R + 1e6, 0 ), new Vector3( 0, - 1, 0 ) );
		const hits = ray.intersectObject( earth, true );
		// (Names compared, not the meshes: a failure would print every vertex.)
		assert.deepEqual( [ ...new Set( hits.map( hit => hit.object.name ) ) ], [ 'test-earth' ] );
		assert.ok( Math.abs( hits[ 0 ].distance - 1e6 ) < 5, `${ hits[ 0 ].distance }` );
		ice.dispose?.();

	} );

} );
