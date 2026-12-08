// node --test scripts/test-join.mjs: existing structures joined into one solid (src/join-design.js).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joinOf, joinSolids, nextJoinLabel } from '../src/join-design.js';

const box = ( x0, y0, x1, y1, bottom, top ) => ( { points: [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ], bottom, top } );
const near = ( a, b, d = 1e-6 ) => assert.ok( Math.abs( a - b ) < d, `${ a } vs ${ b }` );

test( 'a beam on a footing: two bands, volume without the overlap, no seam down the flush side', () => {

	// A footing 4 x 2 x 0.6 and a beam 4 x 0.5 on it, flush with its west, north and east sides.
	const { bands, edges, volume } = joinSolids( [ box( 0, 0, 4, 2, 0, 0.6 ), box( 0, 1.5, 4, 2, 0.5, 1.3 ) ] );
	assert.equal( bands.length, 2 );
	near( bands[ 0 ].top, 0.6 );
	near( volume, 4 * 2 * 0.6 + 4 * 0.5 * 0.7 );
	// At 0.6 only the step (the footing's top that's open): no edge along y = 2 at that level.
	const atStep = edges.filter( ( [ a, b ] ) => Math.abs( a[ 2 ] - 0.6 ) < 1e-9 && Math.abs( b[ 2 ] - 0.6 ) < 1e-9 );
	assert.ok( atStep.length > 0 );
	assert.ok( ! atStep.some( ( [ a, b ] ) => Math.abs( a[ 1 ] - 2 ) < 1e-9 && Math.abs( b[ 1 ] - 2 ) < 1e-9 ), JSON.stringify( atStep ) );
	// The beam's bottom at 0.5 is inside the footing: no edge there.
	assert.ok( ! edges.some( ( [ a, b ] ) => Math.abs( a[ 2 ] - 0.5 ) < 1e-9 && Math.abs( b[ 2 ] - 0.5 ) < 1e-9 ) );

} );

test( 'pieces apart in a band stay apart; ones the same all the way up are one band', () => {

	const { bands, volume } = joinSolids( [ box( 0, 0, 6, 3, - 1.8, - 1.2 ), box( 0.5, 0.5, 1.5, 1.5, - 1.2, 0.7 ), box( 4, 0, 4.5, 3, - 1.2, - 0.45 ) ] );
	assert.equal( bands.length, 3 );
	assert.equal( bands[ 1 ].polygons.length, 2 );
	near( volume, 6 * 3 * 0.6 + 1 * 1.9 + 0.5 * 3 * 0.75 );
	const stacked = joinSolids( [ box( 0, 0, 1, 1, 0, 1 ), box( 0, 0, 1, 1, 1, 2 ) ] );
	assert.equal( stacked.bands.length, 1 );
	near( stacked.bands[ 0 ].top, 2 );
	assert.ok( ! stacked.edges.some( ( [ a, b ] ) => a[ 2 ] === 1 && b[ 2 ] === 1 ), 'no line where the two meet' );

} );

test( 'labels and names', () => {

	assert.equal( nextJoinLabel( [ 'J1', 'J3' ] ), 'J2' );
	assert.equal( joinOf( 'J1' ), 'J1' );
	assert.equal( joinOf( 'bad name' ), null );
	assert.equal( joinOf( 3 ), null );
	assert.deepEqual( joinSolids( [] ).bands, [] );

} );
