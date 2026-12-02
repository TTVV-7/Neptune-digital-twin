// npm run test:markups: what a site markup is, in Node with no browser (markup-design.js): a
// note's, an arrow's and a dimension's params as kept, pins, what's saved (a dimension's offset
// and height flag only for a dimension), what a dimension measures and how its length is written.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatLength, markupName, measure, normalizeMarkup, offsetFrom, pointCount, saveMarkup, squareTo } from '../src/markup-design.js';

test( 'a note: one point, blue, its words, no dimension bits saved', () => {

	const note = normalizeMarkup( { type: 'note', points: [ [ 1.234, 2.345, 0.5 ] ], text: 'Hard hats' } );
	assert.deepEqual( note, { type: 'note', points: [ [ 1.23, 2.35, 0.5 ] ], colour: 'blue', text: 'Hard hats', offset: 0, vertical: false } );
	assert.deepEqual( saveMarkup( note ), { type: 'note', points: [ [ 1.23, 2.35, 0.5 ] ], colour: 'blue', text: 'Hard hats' } );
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
