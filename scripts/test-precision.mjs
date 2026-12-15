// npm run test:precision: the sums behind precise modelling (src/precision.js): a dragged item
// snapping corner to corner, flush to a side and lined up; typed moves and headings; a turn lining
// a side up; and Revit-style clearances to what's beside the selected item.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { candidatesFor } from '../src/snaps.js';
import { parseTyped } from '../src/lift.js';
import { alignHeading, axisOf, bearingOf, clearances, sidesNear, snapMove, splitCandidates, typedHeading, typedMove } from '../src/precision.js';

const box = ( name, e, n, w, l ) => ( { name, ref: name, corners: [ [ e - w / 2, n - l / 2 ], [ e + w / 2, n - l / 2 ], [ e + w / 2, n + l / 2 ], [ e - w / 2, n + l / 2 ] ], centre: [ e, n ] } );
const site = ( ...boxes ) => candidatesFor( { footprints: boxes } );
const split = ( c, mover ) => splitCandidates( c, new Set( [ mover ] ) );

test( 'a dragged item lands corner on corner when one is in reach', () => {

	const c = site( box( 'A', 0, 0, 2, 2 ), box( 'B', 10, 0, 4, 4 ) );
	const { own, others } = split( c, 'A' );
	// A's north-east corner (1, 1) dragged 6.9 east, 0.85 south: near B's south-west corner (8, -2)? no: near (7.9, 0.15).
	// Dragged 6.95 east and -2.95 north, A's north-east corner is at (7.95, -1.95): B's corner (8, -2).
	const { delta, snap } = snapMove( own, others, [ 6.95, - 2.95 ], 0.2 );
	assert.deepEqual( delta, [ 7, - 3 ] );
	assert.equal( snap.kind, 'end' );
	assert.equal( snap.of, 'B' );

} );

test( 'a corner wins over a middle, and nothing in reach leaves the drag as it is', () => {

	const c = site( box( 'A', 0, 0, 2, 2 ), box( 'B', 10, 0, 4, 4 ) );
	const { own, others } = split( c, 'A' );
	assert.deepEqual( snapMove( own, others, [ 3.3, 40 ], 0.2 ), { delta: [ 3.3, 40 ], snap: null } );
	// A's east middle (1, 0) to B's west middle (8, 0): 7 east.
	const r = snapMove( own, others, [ 7.1, 0.12 ], 0.2 );
	assert.deepEqual( r.delta, [ 7, 0 ] );
	assert.equal( r.snap.kind, 'mid' );

} );

test( 'a corner near another item’s side goes flush to it and slides along', () => {

	const c = site( box( 'A', 0, 0, 2, 2 ), box( 'B', 10, 0, 4, 20 ) );
	const { own, others } = split( c, 'A' );
	// A's east corners at e = 1; B's west side at e = 8. 6.93 east, 3.3 north: flush, still 3.3 north.
	const r = snapMove( own, others, [ 6.93, 3.3 ], 0.2 );
	assert.equal( r.snap.kind, 'nearest' );
	assert.deepEqual( r.delta, [ 7, 3.3 ] );

} );

test( 'far off, it lines up east-west or north-south with another’s corner', () => {

	const c = site( box( 'A', 0, 0, 2, 2 ), box( 'B', 30, 12, 4, 4 ) );
	const { own, others } = split( c, 'A' );
	// A's north side at n = 1 + 9.05 = 10.05, B's south corners at n = 10: lined up north.
	const r = snapMove( own, others, [ 4, 9.05 ], 0.2 );
	assert.equal( r.snap.kind, 'align' );
	assert.deepEqual( r.delta, [ 4, 9 ] );
	assert.equal( r.snap.guides.length, 1 );

} );

test( 'typed moves: along the drag, square to an axis, or @east,north', () => {

	assert.deepEqual( typedMove( '3.5', [ 2, 0.1 ], parseTyped ), [ 3.5, 0 ] );
	assert.deepEqual( typedMove( '2500 mm', [ 0, - 4 ], parseTyped ), [ 0, - 2.5 ] );
	const diag = typedMove( '2', [ 1, 1 ], parseTyped );
	assert.ok( Math.abs( diag[ 0 ] - Math.SQRT2 ) < 1e-3 && Math.abs( diag[ 1 ] - Math.SQRT2 ) < 1e-3 );
	assert.deepEqual( typedMove( '@2,-1.5', [ 0, 0 ], parseTyped ), [ 2, - 1.5 ] );
	assert.deepEqual( typedMove( '@2;1,5', [ 0, 0 ], parseTyped ), [ 2, 1.5 ] );
	assert.equal( typedMove( '3', [ 0, 0 ], parseTyped ), null );
	assert.equal( typedMove( 'abc', [ 1, 0 ], parseTyped ), null );
	assert.deepEqual( axisOf( [ - 5, 0.3 ] ), [ - 1, 0 ] );

} );

test( 'typed headings: absolute, or turned by +/-', () => {

	assert.equal( typedHeading( '90', 10 ), 90 );
	assert.equal( typedHeading( '+15', 350 ), 5 );
	assert.equal( typedHeading( '-15', 10 ), 355 );
	assert.equal( typedHeading( '112,5°', 0 ), 112.5 );
	assert.ok( Number.isNaN( typedHeading( 'x', 0 ) ) );

} );

test( 'a turn snaps when a side comes square or parallel to one near it', () => {

	assert.equal( bearingOf( [ 0, 0 ], [ 0, 5 ] ), 0 );
	assert.equal( bearingOf( [ 0, 0 ], [ 5, 0 ] ), 90 );
	// Its sides at 0 and 90 when it faces 0; a wall near it runs at 32°.
	const others = [ { bearing: 32, of: 'wall' } ];
	assert.deepEqual( alignHeading( 30.5, 0, [ 0, 90 ], others, 2 ), { heading: 32, of: 'wall' } );
	// 122 is square to it too (every 90°).
	assert.equal( alignHeading( 121, 0, [ 0, 90 ], others, 2 ).heading, 122 );
	assert.equal( alignHeading( 45, 0, [ 0, 90 ], others, 2 ), null );
	const c = site( box( 'B', 10, 0, 4, 4 ) );
	assert.equal( sidesNear( c, [ 0, 0 ], 5 ).length, 0 );
	assert.equal( sidesNear( c, [ 0, 0 ], 9 ).length, 3 );
	assert.equal( sidesNear( c, [ 0, 0 ], 13 ).length, 4 );

} );

test( 'clearances: the nearest thing straight out from each side, along its own axes', () => {

	const c = site( box( 'A', 0, 0, 2, 2 ), box( 'East', 6, 0, 2, 2 ), box( 'North', 0.5, 10, 2, 2 ), box( 'Off', - 20, 30, 2, 2 ) );
	const { own, others } = split( c, 'A' );
	const found = clearances( own, others, 0, 30 );
	const by = Object.fromEntries( found.map( f => [ f.side, f ] ) );
	assert.equal( by.right.distance, 4 );
	assert.equal( by.right.of, 'East' );
	assert.deepEqual( by.right.from[ 0 ], 1 );
	assert.deepEqual( by.right.to[ 0 ], 5 );
	assert.equal( by.front.distance, 8 );
	assert.equal( by.front.of, 'North' );
	assert.equal( by.left, undefined );
	assert.equal( by.back, undefined );

} );

test( 'clearances inside a pit reach its walls; turned items measure along their own axes', () => {

	const pit = box( 'Pit', 0, 0, 20, 10 );
	const c = site( pit, box( 'A', 2, 1, 2, 2 ) );
	const { own, others } = split( c, 'A' );
	const by = Object.fromEntries( clearances( own, others, 0, 30 ).map( f => [ f.side, f.distance ] ) );
	assert.deepEqual( by, { right: 7, left: 11, front: 3, back: 5 } );
	// Turned 90°: its right is south.
	const turned = Object.fromEntries( clearances( own, others, 90, 30 ).map( f => [ f.side, f.distance ] ) );
	assert.deepEqual( turned, { right: 5, left: 3, front: 7, back: 11 } );

} );
