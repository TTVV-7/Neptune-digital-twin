// npm run test:drive-made-up: World Drive's made-up planes and boats (src/drive-app/made-up-rules.js),
// in node, no browser: the same for everyone at a time and place, moving on smoothly as time goes on,
// boats only ever on the sea map's all-sea squares (here sea.js's own map, drive/public/sea/mask.bin,
// read as sea.js reads it), and rows the live feeds' rules take as they take the live ones.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { madeUpBoats, madeUpPlanes, MADE_UP_AIRLINES } from '../src/drive-app/made-up-rules.js';
import { shipKind, shipNow } from '../src/drive-app/ships-rules.js';
import { airlineOf, planeKind, planeNow } from '../src/drive-app/feeds-rules.js';

// sea.js's map, read the way its waterAtNow does.
const bytes = new Uint8Array( readFileSync( new URL( '../drive/public/sea/mask.bin', import.meta.url ) ) );
let at = 0;
const read = () => {

	let n = 0;
	for ( let shift = 0; ; shift += 7 ) {

		const byte = bytes[ at ++ ];
		n += ( byte & 127 ) * 2 ** shift;
		if ( byte < 128 ) return n;

	}

};
const PER = read();
read();
const ROWS = 180 * PER, COLUMNS = 360 * PER;
const starts = new Uint32Array( ROWS );
for ( let row = 0; row < ROWS; row ++ ) {

	starts[ row ] = at;
	for ( let column = 0; column < COLUMNS; ) {

		const run = read();
		if ( run % 4 === 3 ) read();
		column += Math.floor( run / 4 );

	}

}

const kindAt = ( lat, lon ) => {

	const row = Math.min( ROWS - 1, Math.max( 0, Math.floor( ( 90 - lat ) * PER ) ) );
	const column = Math.floor( ( ( lon + 180 ) % 360 + 360 ) % 360 * PER ) % COLUMNS;
	at = starts[ row ];
	for ( let x = 0; ; ) {

		const run = read();
		const kind = run % 4;
		if ( kind === 3 ) read();
		x += Math.floor( run / 4 );
		if ( x > column ) return [ 'land', 'coast', 'sea', 'lake' ][ kind ];

	}

};

const T = 1797618000;
const PLACES = { vancouver: [ 49.29, - 123.14 ], sanFrancisco: [ 37.81, - 122.42 ], sydney: [ - 33.86, 151.21 ], kansas: [ 38.5, - 98 ] };
const M = 111320;
const apart = ( a, b ) => Math.hypot( ( a.lat - b.lat ) * M, ( a.lon - b.lon ) * M * Math.cos( a.lat * Math.PI / 180 ) );

describe( 'World Drive: made-up boats', () => {

	test( 'the same for everyone at the same time and place', () => {

		assert.deepEqual( madeUpBoats( ...PLACES.vancouver, T, kindAt ), madeUpBoats( ...PLACES.vancouver, T, kindAt ) );

	} );

	test( 'on the sea round Vancouver, San Francisco and Sydney, none in Kansas', () => {

		for ( const place of [ 'vancouver', 'sanFrancisco', 'sydney' ] ) {

			let count = 0;
			for ( let i = 0; i < 12; i ++ ) count += madeUpBoats( ...PLACES[ place ], T + i * 900, kindAt ).length;
			assert.ok( count / 12 >= 3, `${ place }: ${ count / 12 } boats` );

		}

		assert.equal( madeUpBoats( ...PLACES.kansas, T, kindAt ).length, 0 );

	} );

	test( 'only ever on all-sea squares, over a day', () => {

		for ( const place of [ 'vancouver', 'sanFrancisco', 'sydney' ] ) {

			for ( let i = 0; i < 48; i ++ ) {

				for ( const row of madeUpBoats( ...PLACES[ place ], T + i * 1800, kindAt ) ) assert.equal( kindAt( row[ 1 ], row[ 2 ] ), 'sea', `${ place } ${ row[ 6 ] }` );

			}

		}

	} );

	test( 'they sail on smoothly, as ships.js carries them between workings-out', () => {

		const before = madeUpBoats( ...PLACES.sanFrancisco, T, kindAt );
		const after = new Map( madeUpBoats( ...PLACES.sanFrancisco, T + 2, kindAt ).map( row => [ row[ 0 ], row ] ) );
		let moving = 0;
		for ( const row of before ) {

			const next = after.get( row[ 0 ] );
			if ( ! next ) continue;
			// Where ships.js would have carried it to in 2 s, and where it is then: the same, unless it
			// turned round at the end of its line (then within its 2 s' run).
			const carried = shipNow( row, 2 );
			const now = shipNow( next, 0 );
			assert.ok( apart( carried, now ) < Math.max( 0.5, carried.speed * 4 ), `${ row[ 6 ] } jumped ${ apart( carried, now ) } m` );
			if ( carried.speed > 0 ) moving ++;

		}

		assert.ok( moving > 0 );

	} );

	test( 'rows ships-rules.js takes: kinds, sizes, names', () => {

		const kinds = new Set();
		for ( let i = 0; i < 24; i ++ ) {

			for ( const row of madeUpBoats( ...PLACES.sanFrancisco, T + i * 3600, kindAt ) ) {

				assert.equal( row.length, 13 );
				assert.ok( row[ 0 ] >= 900000000 );
				assert.match( row[ 6 ], /^[A-Z][a-z]+ [A-Z][a-z]+$/ );
				const spec = shipKind( row );
				assert.ok( spec.length > 0 && spec.beam > 0 && spec.beam < spec.length );
				kinds.add( spec.kind );

			}

		}

		for ( const kind of [ 'sailing', 'pleasure', 'cargo' ] ) assert.ok( kinds.has( kind ), kind );

	} );

} );

describe( 'World Drive: made-up planes', () => {

	test( 'the same for everyone, a few in the sky anywhere', () => {

		assert.deepEqual( madeUpPlanes( ...PLACES.kansas, T ), madeUpPlanes( ...PLACES.kansas, T ) );
		for ( const place of Object.keys( PLACES ) ) {

			let count = 0;
			for ( let i = 0; i < 12; i ++ ) count += madeUpPlanes( ...PLACES[ place ], T + i * 900 ).length;
			assert.ok( count / 12 >= 3 && count / 12 <= 20, `${ place }: ${ count / 12 } planes` );

		}

	} );

	test( 'they fly on smoothly, as planes.js flies them between workings-out', () => {

		const before = madeUpPlanes( ...PLACES.vancouver, T );
		const after = new Map( madeUpPlanes( ...PLACES.vancouver, T + 5 ).map( row => [ row[ 0 ], row ] ) );
		let checked = 0;
		for ( const row of before ) {

			const next = after.get( row[ 0 ] );
			if ( ! next ) continue;
			assert.ok( apart( planeNow( row, 5 ), planeNow( next, 0 ) ) < 30 );
			checked ++;

		}

		assert.ok( checked > 0 );

	} );

	test( 'rows feeds-rules.js takes, none a real airline\'s', () => {

		for ( const airline of MADE_UP_AIRLINES ) assert.equal( airlineOf( `${ airline }123` ), null, airline );
		for ( const row of madeUpPlanes( ...PLACES.sydney, T ) ) {

			assert.equal( row.length, 13 );
			assert.ok( planeKind( row[ 3 ], row[ 2 ] ).length > 0 );
			assert.ok( row[ 6 ] >= 2500 && row[ 6 ] <= 41000 );

		}

	} );

} );
