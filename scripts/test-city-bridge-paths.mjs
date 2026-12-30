// City Drive: a bike lane beside a bridge is up on it, where the map only says so of the street (src/drive-app/city/bridge-paths.js).
//   node scripts/test-city-bridge-paths.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pathsOnBridges } from '../src/drive-app/city/bridge-paths.js';

// A motorway in a cutting 8 m deep, from 40 to 100 m east; a street's bridge over it, 12 m wide, in two pieces.
const cutting = x => x > 40 && x < 100 ? 2 : 10, bridges = [ { line: [ [ 35, 0 ], [ 70, 0 ] ], half: 6 }, { line: [ [ 70, 0 ], [ 105, 0 ] ], half: 6 } ];

test( 'a bike lane beside a bridge goes over it, end to end, and is on the ground before and after', () => {

	const found = pathsOnBridges( [ [ [ - 200, 9 ], [ 300, 9 ] ] ], bridges, cutting );
	assert.equal( found.length, 1 );
	assert.ok( Math.abs( found[ 0 ].from - 235 ) < 3 && Math.abs( found[ 0 ].to - 305 ) < 3, JSON.stringify( found ) );
	assert.equal( found[ 0 ].on, false );

} );

test( 'one drawn in the street itself is part of the street', () => assert.equal( pathsOnBridges( [ [ [ 0, 5 ], [ 150, 5 ] ] ], bridges, cutting )[ 0 ].on, true ) );

test( 'a path under a bridge stays under it', () => {

	assert.deepEqual( pathsOnBridges( [ [ [ 60, - 100 ], [ 60, 100 ] ] ], bridges, cutting ), [], 'across' );
	assert.deepEqual( pathsOnBridges( [ [ [ 70, - 60 ], [ 70, 8 ], [ 95, 8 ], [ 95, 60 ] ] ], bridges, cutting ), [], 'along it a while, down in the cutting' );
	const short = [ { line: [ [ 50, 0 ], [ 80, 0 ] ], half: 6 } ];
	assert.deepEqual( pathsOnBridges( [ [ [ 58, - 60 ], [ 58, 8 ], [ 72, 8 ], [ 72, 60 ] ] ], short, x => x > 50 && x < 80 ? 2 : 10 ), [], 'beside the middle of a short one' );

} );

test( 'on level land with nothing under the bridge it stays on the ground, and over a railway it does not', () => {

	const lane = [ [ [ - 50, 9 ], [ 200, 9 ] ] ];
	assert.deepEqual( pathsOnBridges( lane, bridges, () => 10 ), [] );
	assert.equal( pathsOnBridges( lane, bridges, () => 10, [ [ [ 71, - 300 ], [ 71, 300 ] ] ] ).length, 1 );

} );
