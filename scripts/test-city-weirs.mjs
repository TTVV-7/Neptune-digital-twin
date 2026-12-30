import assert from 'node:assert/strict';
import test from 'node:test';
import { pairs, planWeirs } from '../src/drive-app/city/weirs-plan.js';
import { buildWeirs, flowWeirs } from '../src/drive-app/city/weirs.js';

// A river 40 m wide running north, with a weir across it.
const wet = ( x, y ) => Math.abs( x ) <= 20, river = [ 2, [ [ 0, -300 ], [ 0, 300 ] ], { subtype: 'river' } ];
const weir = ( type, shape ) => [ type, shape, { subtype: 'water', class: 'weir' } ];
const plan = list => planWeirs( list, [ river ], { half: 500, wet } );

test( 'a line is cut to the river, and its water goes the way the river does', () => {

	for ( const line of [ [ [ -30, 0 ], [ 30, 0 ] ], [ [ 30, 0 ], [ -30, 0 ] ] ] ) {

		const { lines, areas } = plan( [ weir( 2, line ) ] );
		assert.equal( areas.length, 0 );
		assert.equal( lines.length, 1 );
		assert.ok( pairs( lines[ 0 ].line ).every( ( [ x ] ) => wet( x, 0 ) ) );
		assert.deepEqual( lines[ 0 ].way, [ 0, 1 ] );
		const [ sill, water ] = buildWeirs( { lines, areas } ).group.children;
		sill.geometry.computeBoundingBox();
		water.geometry.computeBoundingBox();
		assert.ok( sill.geometry.boundingBox.max.y < 0.4 && sill.geometry.boundingBox.min.y < 0 );
		// (North is +z: the white water lies down the river of the sill, and hardly up it.)
		assert.ok( water.geometry.boundingBox.max.z > 5 && water.geometry.boundingBox.min.z > -1.5, JSON.stringify( water.geometry.boundingBox ) );

	}

} );

test( 'a spot is run across to both banks; one by a drawn weir, on dry land or in a lake is left', () => {

	const { lines } = plan( [ weir( 1, [ 0, 100 ] ), weir( 1, [ 200, 0 ] ) ] );
	assert.equal( lines.length, 1 );
	const across = pairs( lines[ 0 ].line ).map( ( [ x ] ) => x );
	assert.ok( Math.min( ...across ) <= -18 && Math.max( ...across ) >= 18, String( across ) );
	assert.equal( plan( [ weir( 2, [ [ -30, 0 ], [ 30, 0 ] ] ), weir( 1, [ 0, 10 ] ) ] ).lines.length, 1 );
	assert.equal( planWeirs( [ weir( 1, [ 0, 0 ] ) ], [ river ], { half: 500, wet: () => true } ).lines.length, 0 );

} );

test( 'an apron is filled, its own outline not drawn again, and nothing where a landmark stands', () => {

	const ring = [ [ -20, -5 ], [ 20, -5 ], [ 20, 5 ], [ -20, 5 ] ];
	const { lines, areas } = plan( [ weir( 3, ring ), weir( 2, [ [ -19, 0 ], [ 19, 0 ] ] ), weir( 1, [ 0, 0 ] ) ] );
	assert.deepEqual( [ lines.length, areas.length ], [ 0, 1 ] );
	const [ stones, water ] = buildWeirs( { lines, areas } ).group.children;
	// (Stone over the whole of it, and white water below its foot, which is its north side: the river goes north.)
	water.geometry.computeBoundingBox();
	stones.geometry.computeBoundingBox();
	assert.ok( water.geometry.boundingBox.max.z > 10 && water.geometry.boundingBox.min.z >= -5, JSON.stringify( water.geometry.boundingBox ) );
	assert.equal( planWeirs( [ weir( 2, [ [ -30, 0 ], [ 30, 0 ] ] ) ], [ river ], { half: 500, wet, free: () => false } ).lines.length, 0 );

} );

test( 'a bank under a weir\'s end breaks it off there, and the foam runs with the clock', () => {

	const { lines } = plan( [ weir( 2, [ [ -30, 0 ], [ 30, 0 ] ] ) ] );
	const [ sill ] = buildWeirs( { lines, areas: [] }, { ground: x => x < 0 ? 2 : -3 } ).group.children;
	sill.geometry.computeBoundingBox();
	assert.ok( sill.geometry.boundingBox.max.x <= 0 );
	const water = buildWeirs( { lines, areas: [] } ).group.children[ 1 ].material.map;
	flowWeirs( 1 );
	const first = water.offset.y;
	flowWeirs( 2 );
	assert.notEqual( water.offset.y, first );

} );

test( 'a weir lying nearly along the river keeps its white water to one side, bends and all', () => {

	const line = [];
	for ( let y = -60; y <= 60; y += 2 ) line.push( ( y % 4 === 0 ? 1 : -1 ) * 0.4, y );
	const water = buildWeirs( { lines: [ { line: line.map( v => v * 10 ), way: [ 0, 1 ] } ], areas: [] } ).group.children[ 1 ];
	water.geometry.computeBoundingBox();
	const { min, max } = water.geometry.boundingBox;
	assert.ok( Math.min( max.x, -min.x ) < 2.5, `${ min.x } to ${ max.x }` );

} );
