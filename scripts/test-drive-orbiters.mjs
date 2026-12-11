// npm run test:drive-orbiters: the spacecraft round Mars and the Moon, the Worker's half
// (worker/drive/orbiters.js) in node: JPL Horizons's observer table (its real CSV shape, trimmed)
// read into places in the world's own frame, west longitudes (Mars) and east (the Moon), one lookup
// for every spacecraft shared while fresh, a spacecraft Horizons hasn't left out, none: 204.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { ORBITERS, ORBITERS_FRESH, getOrbiters, orbitOf, orbiterUrl } from '../worker/drive/orbiters.js';

const NOW = Date.UTC( 2026, 11, 11, 17, 0 );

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

const table = ( pole, rows ) => [
	'*******************************************************************************',
	'Ephemeris / API_USER Thu Dec 11 17:00:00 2026 Pasadena, USA      / Horizons',
	'*******************************************************************************',
	'Target body name: Mars (499)                      {source: mar099}',
	'Center body name: Mars Reconnaissance Orbiter (spacecraft) (-74) {source: mro_merged}',
	`Target pole/equ : IAU_MARS                         {${ pole }-longitude positive}`,
	'*******************************************************************************',
	' Date__(UT)__HR:MN, , , ObsSub-LON, ObsSub-LAT,            delta,     deldot,',
	'***************************************************************************',
	'$$SOE',
	...rows,
	'$$EOE',
	'*******************************************************************************',
].join( '\n' );
const ROWS = [
	' 2026-Dec-11 16:50, , ,  90.000000,   0.000000, 3.66900000E+03,  0.0123456,',
	' 2026-Dec-11 16:52, , ,  95.000000,  10.000000, 3.67000000E+03,  0.0123456,',
];

describe( 'Worker: spacecraft round Mars and the Moon', () => {

	test( "Horizons's table read into the world's frame: west longitudes turned east", () => {

		const west = orbitOf( table( 'West', ROWS ) );
		assert.equal( west.length, 2 );
		assert.equal( west[ 0 ][ 0 ], Date.UTC( 2026, 11, 11, 16, 50 ) );
		// 90° W is -90° E: on -y.
		assert.deepEqual( west[ 0 ].slice( 1 ), [ 0, - 3669, 0 ] );
		const east = orbitOf( table( 'East', ROWS ) );
		assert.deepEqual( east[ 0 ].slice( 1 ), [ 0, 3669, 0 ] );
		assert.ok( east[ 1 ][ 3 ] > 600 );
		assert.equal( orbitOf( 'No ephemeris for target "-999"' ), null );

	} );

	test( 'the ask: seen from the spacecraft, of the world', () => {

		const url = decodeURIComponent( orbiterUrl( '499', '-74', NOW ) );
		assert.match( url, /^https:\/\/ssd\.jpl\.nasa\.gov\/api\/horizons\.api\?format=text&COMMAND='499'&CENTER='500@-74'/ );
		assert.match( url, /START_TIME='2026-12-11 17:00'&STOP_TIME='2026-12-11 23:00'&STEP_SIZE='2 m'/ );

	} );

	test( "one lookup for every spacecraft, shared while fresh; one Horizons hasn't left out; none: 204", async () => {

		const calls = [];
		const fetch = async url => {

			calls.push( url );
			return decodeURIComponent( url ).includes( "'500@-62'" ) ? new Response( 'No ephemeris for target', { status: 200 } ) : new Response( table( 'West', ROWS ) );

		};
		const env = { DB: sqliteD1() };
		const context = ( query, now = NOW ) => ( { url: new URL( `https://worlddrive.app/api/orbiters?${ query }` ), env, now, request: new Request( 'https://worlddrive.app/api/orbiters' ) } );
		const res = await getOrbiters( context( 'world=mars' ), fetch );
		assert.equal( res.status, 200 );
		const body = await res.json();
		assert.deepEqual( body.orbiters.map( o => o.name ), ORBITERS.mars.craft.map( c => c[ 0 ] ).filter( name => name !== 'Hope' ) );
		assert.equal( calls.length, ORBITERS.mars.craft.length );
		await getOrbiters( context( 'world=mars', NOW + ORBITERS_FRESH - 1 ), fetch );
		assert.equal( calls.length, ORBITERS.mars.craft.length );
		assert.equal( ( await getOrbiters( context( 'world=venus' ), fetch ) ).status, 204 );
		const none = async () => new Response( 'down', { status: 503 } );
		assert.equal( ( await getOrbiters( { ...context( 'world=moon' ), env: { DB: sqliteD1() } }, none ) ).status, 204 );

	} );

} );
