// City Drive's boat: on the water the ride turns into one, and it stays one (hops, drifts, flying)
// until it's down on land.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createAfloat, inPond } from '../src/drive-app/city/afloat.js';

const WATER = { grounded: true, y: 0, ground: - 3 }, AIR = { grounded: false, y: 4, ground: - 3 };
const STREET = { grounded: true, y: 5, ground: 5 }, DOCK = { grounded: true, y: 0.78, ground: - 2 };
const run = ( float, at, seconds ) => {

	const turns = [];
	for ( let t = 0; t < seconds; t += 1 / 60 ) if ( float.update( 1 / 60, at ) ) turns.push( float.on );
	return turns;

};
const boat = () => {

	const float = createAfloat();
	assert.deepEqual( run( float, WATER, 1 ), [ true ] );
	return float;

};

test( 'a jump or a drift\'s hop off the water stays a boat, and says nothing on coming down', () => {

	const float = boat();
	for ( const long of [ 0.2, 0.5, 6 ] ) {

		assert.deepEqual( run( float, AIR, long ), [] );
		assert.ok( float.on );
		assert.deepEqual( run( float, WATER, 1 ), [] );

	}

} );

test( 'in the air over land it\'s still a boat; down on a street, a beach or a dock it\'s the ride again', () => {

	for ( const land of [ STREET, DOCK, { grounded: true, y: 0.42, ground: 0.8 } ] ) {

		const float = boat();
		assert.deepEqual( run( float, { ...AIR, y: 9, ground: 5 }, 3 ), [] );
		assert.deepEqual( run( float, land, 0.5 ), [ false ] );

	}

} );

test( 'nosing up the shore it doesn\'t flicker: a boat till it\'s well up it', () => {

	const float = boat();
	assert.deepEqual( run( float, { grounded: true, y: 0.42, ground: 0.8 }, 1 ), [] );
	assert.deepEqual( run( float, { grounded: true, y: 0.7, ground: 0.8 }, 1 ), [ false ] );

} );

test( 'bouncing along on land, it doesn\'t stay a boat for ever', () => {

	const float = boat(), turns = [];
	for ( let k = 0; k < 4; k ++ ) turns.push( ...run( float, STREET, 0.1 ), ...run( float, AIR, 0.4 ) );
	assert.deepEqual( turns, [ false ] );

} );

test( 'off a bridge or a pier it\'s the ride all the way down, and a boat once it\'s in the water', () => {

	const float = createAfloat();
	assert.deepEqual( run( float, { grounded: true, y: 40, ground: - 3 }, 2 ), [] );
	assert.deepEqual( run( float, AIR, 3 ), [] );
	assert.deepEqual( run( float, WATER, 1 ), [ true ] );

} );

test( 'underground isn\'t the water, however low', () => {

	const float = createAfloat();
	assert.deepEqual( run( float, { ...WATER, under: true }, 1 ), [] );

} );

test( 'a new ride starts as itself', () => {

	const float = boat();
	float.reset();
	assert.ok( ! float.on );

} );

test( 'on a flooded street it\'s a boat, through a hop too, till the water\'s gone', () => {

	const float = createAfloat(), flood = { grounded: true, y: 7, ground: 5, flooded: true };
	assert.deepEqual( run( float, flood, 1 ), [ true ] );
	assert.deepEqual( run( float, { ...flood, grounded: false, y: 9, flooded: false }, 2 ), [] );
	assert.deepEqual( run( float, flood, 1 ), [] );
	assert.deepEqual( run( float, STREET, 1 ), [ false ] );
	assert.deepEqual( run( float, { ...flood, under: true }, 1 ), [] );

} );

test( 'on a lake or a pond up in the hills it\'s a boat, and the ride again once it\'s off it', () => {

	const float = createAfloat(), pond = { grounded: true, y: 9.5, ground: 9.5, pond: true };
	assert.deepEqual( run( float, pond, 1 ), [ true ] );
	assert.deepEqual( run( float, { grounded: true, y: 9.6, ground: 9.6 }, 1 ), [ false ] );
	// (A bridge's deck over one is no water.)
	assert.deepEqual( run( float, { ...pond, y: 11 }, 1 ), [] );

} );

test( 'a ground\'s ponds are found by their outlines', () => {

	const columns = 9, rows = 9, kinds = new Uint8Array( columns * rows );
	for ( let r = 3; r <= 5; r ++ ) for ( let c = 3; c <= 5; c ++ ) kinds[ r * columns + c ] = 4;
	const ground = { columns, rows, spacing: 10, west: - 40, north: 40, kinds };
	assert.ok( inPond( ground, 0, 0 ) );
	assert.ok( inPond( ground, 12, - 8 ) );
	assert.ok( ! inPond( ground, 30, 0 ) );
	assert.ok( ! inPond( ground, 500, 0 ) );
	assert.ok( ! inPond( { ...ground, kinds: new Uint8Array( columns * rows ) }, 0, 0 ) );

} );
