// npm run test:measure: what the Measure tool reads out, in Node with no browser (measure.js): a
// distance on plan and on the slope with its bearing (degrees, and as a surveyor's quadrant
// bearing) and grade; a path's running total; an area and its perimeter, a shape whose sides cross
// refused as an outline's are (polygon-edit.js); the offset of a point from a line; and the lines
// the card shows, to a tenth or a hundredth of a metre.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaReading, distanceReading, offsetReading, pathReading, quadrantBearing, readingText } from '../src/measure.js';
import { ERRORS } from '../src/polygon-edit.js';

const near = ( a, b, within, message ) => assert.ok( Math.abs( a - b ) <= within, `${ message ?? '' } ${ a } is not within ${ within } of ${ b }` );

test( 'a distance: on plan and on the slope, its rise, bearing and grade', () => {

	const r = distanceReading( [ 0, 0, 0 ], [ 3, 4, 1 ] );
	assert.equal( r.type, 'distance' );
	assert.equal( r.plan, 5 );
	near( r.slope, Math.sqrt( 26 ), 1e-12 );
	assert.deepEqual( [ r.de, r.dn, r.dup ], [ 3, 4, 1 ] );
	near( r.bearing, 36.8699, 1e-4 );
	assert.equal( r.quadrant, 'N 36°52′ E' );
	near( r.grade, 20, 1e-12 );
	// On the ground, no heights: no rise or grade.
	const flat = distanceReading( [ 0, 0, null ], [ - 3, - 4, null ] );
	assert.equal( flat.dup, null );
	assert.equal( flat.grade, null );
	assert.equal( flat.slope, 5 );
	assert.equal( flat.quadrant, 'S 36°52′ W' );
	near( flat.bearing, 216.8699, 1e-4 );

} );

test( 'quadrant bearings: due north, east, south and west, and minutes rounding up', () => {

	assert.equal( quadrantBearing( 0 ), 'N 0°00′ E' );
	assert.equal( quadrantBearing( 90 ), 'N 90°00′ E' );
	assert.equal( quadrantBearing( 135 ), 'S 45°00′ E' );
	assert.equal( quadrantBearing( 270 ), 'N 90°00′ W' );
	assert.equal( quadrantBearing( 359.999 ), 'N 0°00′ W' );
	assert.equal( quadrantBearing( 29.9999 ), 'N 30°00′ E' );

} );

test( 'a path: each segment and the running total', () => {

	const r = pathReading( [ [ 0, 0 ], [ 3, 4 ], [ 3, 10 ] ] );
	assert.equal( r.type, 'path' );
	assert.deepEqual( r.segments, [ 5, 6 ] );
	assert.equal( r.total, 11 );
	assert.deepEqual( pathReading( [ [ 1, 1 ] ] ), { type: 'path', total: 0, segments: [] } );

} );

test( 'an area: a 10 x 4 rectangle, and a bow-tie refused', () => {

	const r = areaReading( [ [ 0, 0 ], [ 10, 0 ], [ 10, 4 ], [ 0, 4 ] ] );
	assert.equal( r.type, 'area' );
	assert.equal( r.area, 40 );
	assert.equal( r.perimeter, 28 );
	assert.equal( r.error, null );
	assert.equal( areaReading( [ [ 0, 0 ], [ 10, 4 ], [ 10, 0 ], [ 0, 4 ] ] ).error, ERRORS.cross );
	assert.equal( areaReading( [ [ 0, 0 ], [ 10, 4 ] ] ).error, ERRORS.few );

} );

test( 'an offset: how far a point is from a line, which side, the foot and how far along', () => {

	const r = offsetReading( [ 0, 0 ], [ 10, 0 ], [ 4, 3 ] );
	assert.equal( r.type, 'offset' );
	assert.equal( r.distance, 3 );
	assert.equal( r.side, 'left' );
	assert.deepEqual( r.foot, [ 4, 0 ] );
	assert.equal( r.along, 4 );
	assert.equal( r.length, 10 );
	assert.equal( offsetReading( [ 0, 0 ], [ 10, 0 ], [ 12, - 2 ] ).side, 'right' );
	assert.equal( offsetReading( [ 0, 0 ], [ 10, 0 ], [ 12, - 2 ] ).along, 12, 'past the end, along the line carried on' );

} );

test( 'the card\'s lines, to the precision asked for', () => {

	const distance = readingText( distanceReading( [ 0, 0, 0 ], [ 3, 4, 1 ] ) );
	assert.deepEqual( distance, [
		'Distance 5.0 m on plan',
		'Δ east 3.0 m · Δ north 4.0 m',
		'Bearing 36.9° (N 36°52′ E)',
		'Slope 5.1 m · Δ up 1.0 m',
		'Grade 20.0 %',
	] );
	assert.equal( readingText( distanceReading( [ 0, 0, 0 ], [ 3, 4, 1 ] ), 0.01 )[ 3 ], 'Slope 5.10 m · Δ up 1.00 m' );
	assert.deepEqual( readingText( distanceReading( [ 0, 0, null ], [ 3, 4, null ] ) ), [ 'Distance 5.0 m on plan', 'Δ east 3.0 m · Δ north 4.0 m', 'Bearing 36.9° (N 36°52′ E)' ] );
	assert.deepEqual( readingText( pathReading( [ [ 0, 0 ], [ 3, 4 ], [ 3, 10 ] ] ) ), [ 'Total 11.0 m on plan', '2 segments: 5.0 + 6.0 m' ] );
	assert.deepEqual( readingText( areaReading( [ [ 0, 0 ], [ 10, 0 ], [ 10, 4 ], [ 0, 4 ] ] ), 0.01 ), [ 'Area 40.00 m²', 'Perimeter 28.00 m' ] );
	assert.deepEqual( readingText( areaReading( [ [ 0, 0 ], [ 10, 4 ], [ 10, 0 ], [ 0, 4 ] ] ) ), [ ERRORS.cross ] );
	assert.deepEqual( readingText( offsetReading( [ 0, 0 ], [ 10, 0 ], [ 4, 3 ] ) ), [ 'Offset 3.0 m square to the line', 'Its foot 4.0 m from one end, 6.0 m from the other' ] );
	assert.deepEqual( readingText( offsetReading( [ 0, 0 ], [ 10, 0 ], [ 12, - 2 ] ) ), [ 'Offset 2.0 m square to the line', 'Its foot 2.0 m past one end' ] );

} );
