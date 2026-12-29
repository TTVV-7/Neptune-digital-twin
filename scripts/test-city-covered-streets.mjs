import test from 'node:test';
import assert from 'node:assert/strict';
import { coveredStreets } from '../src/drive-app/city/covered-streets.js';

const flat = () => 5, short = [ [ 0, 0 ], [ 14, 0 ] ], joined = [ [ [ - 80, 0 ], [ 0, 0 ] ], [ [ 14, 0 ], [ 90, 0 ] ] ];

test( 'a few metres of flat street under a walkway stay on the ground', () => {

	assert.deepEqual( coveredStreets( [ short ], joined, [], flat ), [ 0 ] );
	assert.deepEqual( coveredStreets( [ [ [ 0, 0 ], [ 4, 0 ] ] ], [ [ [ - 80, 0 ], [ 0, 0 ] ], [ [ 4, 0 ], [ 90, 0 ] ] ], [], flat ), [ 0 ] );
	// (The other side of the avenue beside it is no matter.)
	assert.deepEqual( coveredStreets( [ short ], [ ...joined, [ [ - 80, 9 ], [ 90, 9 ] ] ], [], flat ), [ 0 ] );

} );

test( 'one under a street, a railway or a hill is a tunnel, and so is a long one', () => {

	assert.deepEqual( coveredStreets( [ short ], [ ...joined, [ [ 7, - 50 ], [ 7, 50 ] ] ], [], flat ), [] );
	const sixty = [ [ 0, 0 ], [ 60, 0 ] ], led = [ [ [ - 80, 0 ], [ 0, 0 ] ], [ [ 60, 0 ], [ 90, 0 ] ] ];
	assert.deepEqual( coveredStreets( [ sixty ], [ ...led, [ [ 40, - 50 ], [ 45, 50 ] ] ], [], flat ), [] );
	assert.deepEqual( coveredStreets( [ sixty ], led, [], x => ( x > 10 && x < 50 ? 12 : 5 ) ), [] );
	assert.deepEqual( coveredStreets( [ sixty ], led, [], x => x * 0.1 ), [ 0 ] );
	assert.deepEqual( coveredStreets( [ [ [ 0, 0 ], [ 200, 0 ] ] ], [ led[ 0 ], [ [ 200, 0 ], [ 290, 0 ] ] ], [], flat ), [] );

} );

test( 'nor one that goes on in another tunnel, or begins in a cellar', () => {

	assert.deepEqual( coveredStreets( [ short ], joined, [ [ [ 14, 0 ], [ 60, 30 ] ] ], flat ), [] );
	assert.deepEqual( coveredStreets( [ short, [ [ 14, 0 ], [ 30, 0 ] ] ], [ joined[ 0 ], [ [ 30, 0 ], [ 90, 0 ] ] ], [], flat ), [] );
	assert.deepEqual( coveredStreets( [ short ], [ joined[ 0 ] ], [], flat ), [] );

} );

test( 'one the map puts a level down is left up only where nothing at all goes over it', () => {

	const low = () => true, over = [ [ [ 7, - 20 ], [ 7, 20 ] ] ], fifty = [ [ [ 0, 0 ], [ 50, 0 ] ] ], led = [ joined[ 0 ], [ [ 50, 0 ], [ 90, 0 ] ] ];
	assert.deepEqual( coveredStreets( [ short ], joined, [], flat, { low } ), [ 0 ] );
	assert.deepEqual( coveredStreets( [ short ], joined, [], flat, { low, paths: over } ), [] );
	assert.deepEqual( coveredStreets( [ short ], joined, [], flat, { paths: over } ), [ 0 ] );
	assert.deepEqual( coveredStreets( fifty, led, [], flat, { low } ), [] );
	assert.deepEqual( coveredStreets( fifty, led, [], flat ), [ 0 ] );

} );
