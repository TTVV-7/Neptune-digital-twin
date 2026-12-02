// npm run test:markups: what a site markup is, in Node with no browser (markup-design.js): a
// note's, an arrow's and a dimension's params as kept, pins, what's saved (a dimension's offset
// and height flag only for a dimension), what a dimension measures and how its length is written.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dimensionLine, formatLength, markupName, measure, normalizeMarkup, offsetFrom, pointCount, saveMarkup, squareTo } from '../src/markup-design.js';

test( 'a note: one point, blue, its words, no dimension bits saved', () => {

	const note = normalizeMarkup( { type: 'note', points: [ [ 1.2344, 2.3456, 0.5 ] ], text: 'Hard hats' } );
	assert.deepEqual( note, { type: 'note', points: [ [ 1.234, 2.346, 0.5 ] ], colour: 'blue', text: 'Hard hats', offset: 0, vertical: false } );
	assert.deepEqual( saveMarkup( note ), { type: 'note', points: [ [ 1.234, 2.346, 0.5 ] ], colour: 'blue', text: 'Hard hats' } );
	assert.equal( measure( note ), null );
	assert.equal( markupName( note ), 'Note' );
	assert.equal( pointCount( 'note' ), 1 );

} );

test( 'an arrow: two points (one made up when missing), red, an offset given is dropped', () => {

	const arrow = normalizeMarkup( { type: 'arrow', points: [ [ 0, 0 ] ], offset: 3, vertical: true, colour: 'pink' } );
	assert.deepEqual( arrow.points, [ [ 0, 0, 0 ], [ 5, 0, 0 ] ] );
	assert.equal( arrow.colour, 'red' );
	assert.equal( arrow.offset, 0 );
	assert.equal( arrow.vertical, false );
	assert.deepEqual( Object.keys( saveMarkup( arrow ) ), [ 'type', 'points', 'colour', 'text' ] );
	assert.equal( markupName( arrow ), 'Arrow' );

} );

test( 'a dimension: on plan, or a height; its offset kept within reach', () => {

	const dim = normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 2 ] ], offset: 5000 } );
	assert.equal( dim.offset, 1000 );
	assert.equal( measure( dim ), 5 );
	assert.equal( formatLength( measure( dim ) ), '5.0 m' );
	assert.equal( markupName( dim ), 'Dimension' );
	const height = normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 2 ] ], vertical: true } );
	assert.equal( measure( height ), 2 );
	assert.equal( markupName( height ), 'Height' );
	assert.deepEqual( saveMarkup( dim ), { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 2 ] ], colour: 'white', text: '', offset: 1000, vertical: false } );

} );

test( 'pins: kept for points that have one, null for the rest, none when nothing is pinned', () => {

	const pinned = normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 1, 0, 0 ] ], attach: [ null, { item: 'c1', at: [ 0.12345, 1, 2 ] } ] } );
	assert.deepEqual( pinned.attach, [ null, { item: 'c1', at: [ 0.123, 1, 2 ] } ] );
	const none = normalizeMarkup( { type: 'note', points: [ [ 0, 0, 0 ] ], attach: [ { item: '', at: [ 0, 0, 0 ] } ] } );
	assert.equal( 'attach' in none, false );

} );

test( 'squareTo and offsetFrom', () => {

	assert.deepEqual( squareTo( { east: 0, north: 0 }, { east: 5, north: 1 } ), { east: 5, north: 0 } );
	assert.deepEqual( squareTo( { east: 0, north: 0 }, { east: 1, north: 5 } ), { east: 0, north: 5 } );
	assert.equal( offsetFrom( { east: 0, north: 0 }, { east: 10, north: 0 }, { east: 4, north: 3 } ), 3 );
	assert.equal( offsetFrom( { east: 0, north: 0 }, { east: 10, north: 0 }, { east: 4, north: - 2 } ), - 2 );

} );

test( 'a linear dimension: only the east-west or north-south distance', () => {

	const east = normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 0 ] ], axis: 'east' } );
	assert.equal( east.axis, 'east' );
	assert.equal( measure( east ), 3 );
	assert.equal( measure( normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 0 ] ] } ) ), 5, 'aligned' );
	assert.equal( measure( normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ - 3, - 4, 0 ] ], axis: 'north' } ) ), 4 );
	assert.equal( 'axis' in normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 0 ] ], axis: 'up' } ), false, 'not an axis' );
	assert.equal( 'axis' in normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 1 ] ], axis: 'east', vertical: true } ), false, 'a height has none' );
	assert.equal( 'axis' in normalizeMarkup( { type: 'arrow', points: [ [ 0, 0, 0 ], [ 3, 4, 0 ] ], axis: 'east' } ), false, 'an arrow has none' );
	assert.equal( markupName( east ), 'Dimension' );

} );

test( 'arrow ends: kept for a dimension, dropped for the rest and for ticks', () => {

	assert.equal( normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 0 ] ], ends: 'arrows' } ).ends, 'arrows' );
	assert.equal( 'ends' in normalizeMarkup( { type: 'note', points: [ [ 0, 0, 0 ] ], ends: 'arrows' } ), false );
	assert.equal( 'ends' in normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 0 ] ], ends: 'ticks' } ), false );
	const saved = saveMarkup( normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 0 ] ], axis: 'north', ends: 'arrows', attach: [ { item: 'c1', at: [ 0, 0, 0 ] }, null ] } ) );
	assert.deepEqual( Object.keys( saved ), [ 'type', 'points', 'colour', 'text', 'offset', 'vertical', 'axis', 'ends', 'attach' ] );

} );

test( 'a dimension saved before linear dimensions saves byte for byte the same', () => {

	const old = [
		{ type: 'dimension', points: [ [ - 2.5, - 1, 0 ], [ 2.5, 1, 0.4 ] ], colour: 'white', text: '', offset: 1.5, vertical: false },
		{ type: 'dimension', points: [ [ 0, 0, 0 ], [ 0, 0, 2.59 ] ], colour: 'amber', text: '', offset: 0, vertical: true, attach: [ null, { item: 'k2', at: [ 0, 2.59, 0 ] } ] },
		{ type: 'note', points: [ [ 0, 0, 0 ] ], colour: 'red', text: 'Live services' },
	];
	for ( const params of old ) assert.equal( JSON.stringify( saveMarkup( normalizeMarkup( params ) ) ), JSON.stringify( params ) );

} );

test( 'formatLength: to a tenth of a metre, or the precision asked for', () => {

	assert.equal( formatLength( 24.567 ), '24.6 m' );
	assert.equal( formatLength( 24.567, 0.01 ), '24.57 m' );
	assert.equal( formatLength( 24.5674, 0.001 ), '24.567 m' );
	assert.equal( formatLength( 3, 0.01 ), '3.00 m' );

} );

test( 'dimensionLine: square off A -> B aligned, above or beside it linear, as DIMLINEAR picks', () => {

	const a = { east: 0, north: 0 }, b = { east: 8, north: 6 };
	// Square off the line (its normal is (-0.6, 0.8)), 5 m out: aligned, 5 m to the left.
	const square = dimensionLine( a, b, { east: 4 - 3, north: 3 + 4 } );
	assert.equal( square.axis, null );
	assert.ok( Math.abs( square.offset - 5 ) < 1e-9 );
	// Straight up from the middle (37° off square): east-west, its line 6 m north of the middle.
	assert.deepEqual( dimensionLine( a, b, { east: 4, north: 9 } ), { axis: 'east', offset: 6 } );
	// Off to the right: north-south, 7 m east of the middle.
	assert.deepEqual( dimensionLine( a, b, { east: 11, north: 2 } ), { axis: 'north', offset: 7 } );
	// A due-east pair dragged out to the side: nothing north-south to measure, so aligned.
	assert.equal( dimensionLine( a, { east: 10, north: 0 }, { east: 15, north: 1 } ).axis, null );

} );
