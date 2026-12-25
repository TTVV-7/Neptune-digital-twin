// Farms by what's grown (src/drive-app/city/farm-plan.js), and their shapes (farms.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Scene } from 'three';
import { FARMS, farmId, farmOf, rowsIn, turnOf } from '../src/drive-app/city/farm-plan.js';
import { createFarms } from '../src/drive-app/city/farms.js';

const use = ( cls, tags, subtype = 'agriculture' ) => ( { class: cls, subtype, ...tags && { source_tags: JSON.stringify( tags ) } } );

test( 'the map\'s words say which farm it is', () => {

	const is = ( p, id ) => assert.equal( FARMS[ farmOf( p ) ]?.id ?? null, id, JSON.stringify( p ) );
	is( use( 'vineyard', { crop: 'grape' } ), 'vineyard' );
	is( use( 'orchard' ), 'orchard' );
	is( use( 'orchard', { trees: 'olive_trees' } ), 'olives' );
	is( use( 'orchard', { trees: 'apple_trees' } ), 'apples' );
	is( use( 'orchard', { crop: 'grass' } ), 'orchard' );
	is( use( 'farmland' ), 'field' );
	is( use( 'farmland', { crop: 'rice' } ), 'rice' );
	is( use( 'farmland', { crop: 'flower_bulbs' } ), 'flowers' );
	is( use( 'farmland', { crop: 'wheat;corn' } ), 'grain' );
	is( use( 'farmland', { produce: 'blueberry' } ), 'berries' );
	is( use( 'greenhouse_horticulture' ), 'greenhouses' );
	is( use( 'farmyard' ), 'farmyard' );
	is( use( 'meadow' ), 'pasture' );
	is( use( 'meadow', null, 'park' ), null );
	is( use( 'garden', null, 'horticulture' ), null );
	is( { class: 'vineyard', source_tags: 'not json' }, 'vineyard' );

} );

test( 'rows run along a field\'s longest sides, not where a tile cut it', () => {

	// A field leaning 30 degrees, long and thin.
	const a = Math.PI / 6, at = ( u, v ) => [ u * Math.cos( a ) - v * Math.sin( a ), u * Math.sin( a ) + v * Math.cos( a ) ];
	assert.equal( turnOf( [ at( 0, 0 ), at( 300, 0 ), at( 300, 60 ), at( 0, 60 ) ] ) * 2, 30 );
	assert.equal( turnOf( [ [ 0, 0 ], [ 500, 0 ], [ 500, 100 ], [ 40, 141 ] ] ), turnOf( [ [ 500, 100 ], [ 40, 141 ] ] ) );
	// (A square one, dead on the compass, has rows all the same.)
	assert.equal( turnOf( [ [ 0, 0 ], [ 200, 0 ], [ 200, 50 ], [ 0, 50 ] ] ), 0 );

} );

const ground = ( farm, turn = 7 ) => ( { columns: 41, rows: 41, spacing: 10, west: - 200, north: 200, farm: new Uint8Array( 1681 ).fill( farm ), farmTurn: new Uint8Array( 1681 ).fill( turn ), heights: new Float32Array( 1681 ) } );

test( 'boxes side by side share the rows out, none twice and none missed', () => {

	const g = ground( farmId( 'vineyard' ) );
	const whole = rowsIn( g, [ - 96, - 96, 96, 96 ] );
	const parts = [ [ - 96, - 96, 0, 0 ], [ 0, - 96, 96, 0 ], [ - 96, 0, 0, 96 ], [ 0, 0, 96, 96 ] ].flatMap( box => rowsIn( g, box ) );
	const name = list => list.map( r => `${ r.e.toFixed( 2 ) },${ r.n.toFixed( 2 ) }` ).sort();
	assert.ok( whole.length > 2000 );
	assert.deepEqual( name( parts ), name( whole ) );
	assert.equal( rowsIn( ground( 0 ), [ - 96, - 96, 96, 96 ] ).length, 0 );

} );

test( 'every kind has shapes, set out near the camera and let go of behind it', () => {

	for ( let id = 1; id < FARMS.length; id ++ ) {

		const scene = new Scene(), g = ground( id );
		const farms = createFarms( { scene, squares: () => [ { key: 'own', ground: g } ], heightIn: () => 0, clear: () => true } );
		for ( let i = 0; i < 40; i ++ ) farms.update( 0, 0 );
		assert.ok( farms.count > 0, FARMS[ id ].id );
		assert.equal( farms.at( 10, 10 ), id );
		farms.update( 5000, 5000 );
		assert.equal( farms.count, 0, FARMS[ id ].id );
		farms.dispose();
		assert.equal( scene.children.length, 0 );

	}

} );
