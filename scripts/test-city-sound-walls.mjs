// A motorway's sound walls (sound-walls-plan.js, sound-walls.js): node --test scripts/test-city-sound-walls.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { planSoundWalls, wallSort } from '../src/drive-app/city/sound-walls-plan.js';
import { soundWallParts, wallShapes } from '../src/drive-app/city/sound-walls.js';

// A motorway 600 m due north, 14 m wide, and houses every 18 m down its east side for the middle 400 m.
const road = ( more = {} ) => Object.assign( [ [ 0, - 3000, 0, 0, 0, 3000 ], 14, 'major', null, 1, 0, 0, 1 ], more ), homes = Array.from( { length: 23 }, ( _, i ) => [ 34, - 200 + i * 18 ] ), all = { share: 1 };

test( 'one runs between the road and the houses, in one piece, stepping down at its ends, and none where nobody lives', () => {

	const list = planSoundWalls( [ road() ], homes, all );
	assert.ok( list.length > 95 && list.length < 125, String( list.length ) );
	for ( const one of list ) { assert.ok( Math.abs( one.at[ 0 ] - 11.6 ) < 0.01 ); assert.equal( one.out, - 1 ); assert.ok( Math.abs( one.at[ 1 ] ) < 250 ); }
	for ( let i = 1; i < list.length; i ++ ) assert.ok( Math.abs( list[ i ].at[ 1 ] - list[ i - 1 ].at[ 1 ] - 4 ) < 0.01 );
	assert.ok( list[ 0 ].high < 2 && list.at( - 1 ).high < 2 && list[ 20 ].high > 3.5 );
	assert.deepEqual( planSoundWalls( [ road() ], [], all ), [] );
	assert.ok( planSoundWalls( [ road() ], homes, { share: 0 } ).length === 0 );

} );

test( 'not by a street, over a slip road, on water, in a building, in a tunnel or by a bridge high up', () => {

	const gap = planSoundWalls( [ road() ], homes, { ...all, street: ( x, y ) => Math.abs( y ) < 12 } );
	assert.ok( gap.length > 60 && gap.every( one => Math.abs( one.at[ 1 ] ) > 8 ) );
	assert.deepEqual( planSoundWalls( [ road( { 7: 2 } ) ], homes, all ), [] );
	assert.deepEqual( planSoundWalls( [ road( { 6: 1 } ) ], homes, all ), [] );
	assert.deepEqual( planSoundWalls( [ road( { 3: [ 90, 90, 90 ] } ) ], homes, all ), [] );
	assert.ok( planSoundWalls( [ road( { 3: [ 5, 5, 5 ] } ) ], homes, all ).length > 90 );
	assert.deepEqual( planSoundWalls( [ road() ], homes, { ...all, wet: () => true } ), [] );
	assert.deepEqual( planSoundWalls( [ road() ], homes, { ...all, open: () => false } ), [] );

} );

test( 'each country builds its own sort, light to draw and hard to drive into', () => {

	assert.deepEqual( [ [ 49.3, - 123 ], [ 52, 0 ], [ 50, 8 ], [ 35.6, 139.7 ], [ - 33.9, 151 ] ].map( at => wallSort( ...at ) ), [ 'concrete', 'timber', 'steel', 'steel', 'timber' ] );
	const list = planSoundWalls( [ road() ], homes, all );
	for ( const sort of [ 'concrete', 'timber', 'steel' ] ) {

		assert.ok( wallShapes( sort ).triangles[ 0 ] <= 100 );
		const parts = soundWallParts( list, ( x, y ) => 20 + y * 0.05, sort );
		let made; while ( ! ( made = parts.next() ).done );
		assert.equal( made.value.count, list.length );
		assert.ok( made.value.solid.children[ 0 ].geometry.attributes.position.count > list.length * 8 );

	}
	assert.equal( soundWallParts( [], () => 0 ).next().value, null );

} );
