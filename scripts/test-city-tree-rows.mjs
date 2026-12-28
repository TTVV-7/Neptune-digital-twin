// Rows of trees: node scripts/test-city-tree-rows.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { kindOfRow, planRows } from '../src/drive-app/city/tree-rows-plan.js';

const row = ( points, tags = {} ) => [ 2, points, { class: 'tree_row', source_tags: JSON.stringify( tags ) } ];
const pairs = at => Array.from( { length: at.length / 2 }, ( _, i ) => [ at[ i * 2 ] / 10, at[ i * 2 + 1 ] / 10 ] );

test( 'a row has a tree at each end and the rest even between, round its bends', () => {

	const [ { at, kind, pick } ] = planRows( [ row( [ [ 0, 0 ], [ 40, 0 ], [ 40, 24 ] ] ) ] ), spots = pairs( at );
	assert.equal( kind, null );
	assert.ok( pick >= 0 && pick < 1 );
	assert.equal( spots.length, 9 );
	assert.deepEqual( spots[ 0 ], [ 0, 0 ] );
	assert.deepEqual( spots.at( - 1 ), [ 40, 24 ] );
	for ( let i = 1; i < spots.length; i ++ ) { const d = Math.hypot( spots[ i ][ 0 ] - spots[ i - 1 ][ 0 ], spots[ i ][ 1 ] - spots[ i - 1 ][ 1 ] ); assert.ok( d > 5.6 && d < 9, `${ d } m` ); }

} );
test( 'trees the map has one by one are not planted twice, nor a row two tiles both have', () => {

	const single = Array.from( { length: 6 }, ( _, i ) => [ i * 80, 5 ] ).flat();
	assert.equal( planRows( [ row( [ [ 0, 0 ], [ 40, 0 ] ] ) ], { single } ).length, 0 );
	assert.equal( planRows( [ row( [ [ 0, 0 ], [ 40, 0 ] ] ), row( [ [ 0, 0 ], [ 40, 0 ] ] ) ] ).length, 1 );

} );
test( 'none where nothing can stand, and nothing else the map has is a row', () => {

	assert.equal( pairs( planRows( [ row( [ [ 0, 0 ], [ 40, 0 ] ] ) ], { free: x => x < 20 } )[ 0 ].at ).length, 3 );
	assert.equal( planRows( [ [ 1, [ 0, 0 ], { class: 'tree' } ], [ 2, [ [ 0, 0 ], [ 40, 0 ] ], { class: 'cliff' } ] ] ).length, 0 );

} );
test( 'its kind is what the map says, and conifers stand close', () => {

	assert.equal( kindOfRow( JSON.stringify( { species: 'Platanus × hispanica' } ) ), 'plane' );
	assert.equal( kindOfRow( JSON.stringify( { genus: 'Populus' } ) ), 'aspen' );
	assert.equal( kindOfRow( JSON.stringify( { leaf_type: 'needleleaved' } ) ), 'spruce' );
	assert.equal( kindOfRow( JSON.stringify( { leaf_type: 'needleleaved' } ), { south: true } ), 'cypress' );
	assert.equal( kindOfRow( JSON.stringify( { leaf_type: 'broadleaved' } ), { cypresses: true } ), null );
	assert.equal( kindOfRow( '{}', { cypresses: true } ), 'cypress' );
	const close = pairs( planRows( [ row( [ [ 0, 0 ], [ 34, 0 ] ], { leaf_type: 'needleleaved' } ) ] )[ 0 ].at );
	assert.equal( close.length, 11 );

} );
