// A golf driving range (driving-range-plan.js, driving-range.js): node --test scripts/test-city-driving-range.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { planGolf } from '../src/drive-app/city/golf-plan.js';
import { planRanges, rangeSort } from '../src/drive-app/city/driving-range-plan.js';
import { drivingRangeParts, rangeShapes } from '../src/drive-app/city/driving-range.js';

// A hundred metres wide and two hundred and forty long, a street across its south end and another up its east side.
const ring = [ [ - 50, - 120 ], [ 50, - 120 ], [ 50, 120 ], [ - 50, 120 ] ], golf = planGolf( [ [ 3, ring, { class: 'driving_range' }, [] ] ], { half: 400 } );
const road = ( x, y, by ) => Math.abs( y + 150 ) < by + 4 || Math.abs( x - 78 ) < by + 4;

test( 'the map keeps its outline, and lays greens to aim at down its middle', () => {

	assert.equal( golf.ranges.length, 1 );
	assert.equal( golf.pins.length, 3 );
	assert.equal( golf.laid.length, 4 );
	assert.equal( planGolf( [ [ 3, ring.map( ( [ x, y ] ) => [ x / 4, y / 4 ] ), { class: 'driving_range' }, [] ] ], { half: 400 } ).ranges, undefined );

} );

test( 'played from the street end, its nets only where a ball could reach a road', () => {

	const [ one ] = planRanges( golf.ranges, { road } );
	assert.ok( Math.abs( one.heading ) < 0.01 );
	assert.ok( one.bays.length >= 25 && one.bays.every( b => b.at[ 1 ] < - 112 && b.at[ 1 ] > - 120 ) );
	assert.equal( one.huts, true );
	assert.ok( one.nets.length > 15 && one.nets.every( n => n.a[ 0 ] > 45 || n.a[ 1 ] < - 100 ), JSON.stringify( one.nets.map( n => n.a ) ) );
	assert.deepEqual( one.boards.map( b => b.n ), [ 1, 2, 3, 4, 5 ] );
	assert.ok( Math.abs( one.boards[ 1 ].at[ 1 ] - one.boards[ 0 ].at[ 1 ] - 45.72 ) < 0.01 );
	assert.ok( one.balls.length > 40 );

} );

test( 'nets all round in Japan, mats alone before a clubhouse the map has, and nothing in the road', () => {

	assert.equal( rangeSort( 35.6, 139.7 ), 'tower' );
	assert.equal( rangeSort( 49.2, - 123 ), 'open' );
	const [ tower ] = planRanges( golf.ranges, { sort: 'tower' } );
	assert.ok( tower.nets.length > 50 && tower.high > 20 );
	const [ housed ] = planRanges( golf.ranges, { built: ( x, y ) => y > 120 && y < 135 && Math.abs( x ) < 50 } );
	assert.equal( housed.huts, false );
	assert.ok( Math.abs( Math.abs( housed.heading ) - Math.PI ) < 0.01 );
	assert.deepEqual( planRanges( golf.ranges, { road: () => true } ), [] );

} );

test( 'drawn a part at a time, hard where it should be, and no shape is heavy', () => {

	const work = drivingRangeParts( planRanges( golf.ranges, { road } ), () => 3 );
	let step = work.next();
	while ( ! step.done ) step = work.next();
	assert.ok( step.value.count.bays > 20 && step.value.count.nets > 15 );
	assert.ok( step.value.solid.children[ 0 ].geometry.attributes.position.count > 500 );
	assert.ok( step.value.group.children.some( mesh => mesh.name === 'range nets' ) );
	for ( const kind of [ 'bays', 'pole', 'wire', 'board', 'balls', 'cart' ] ) { assert.ok( rangeShapes( kind ).triangles < 1200, kind + rangeShapes( kind ).triangles ); assert.ok( ! rangeShapes( kind ).near.attributes.position.array.some( Number.isNaN ) ); }

} );
