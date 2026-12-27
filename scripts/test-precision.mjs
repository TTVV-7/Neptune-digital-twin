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

import { arrayPitch, linearArray, mirrorOwnPoints, mirrorPlacement, offsetOutline, polarTurns, reflectPoint, rotatePlacement, turnBetween } from '../src/precision.js';

test( 'rotate about a point, and the turn between two directions', () => {

	assert.deepEqual( rotatePlacement( { east: 10, north: 0, heading: 0 }, [ 0, 0 ], 90 ), { east: 0, north: - 10, heading: 90 } );
	assert.deepEqual( rotatePlacement( { east: 1, north: 1, heading: 350 }, [ 1, 1 ], 20 ), { east: 1, north: 1, heading: 10 } );
	assert.equal( turnBetween( [ 0, 0 ], [ 0, 5 ], [ 5, 0 ] ), 90 );
	assert.equal( turnBetween( [ 0, 0 ], [ 0, 5 ], [ - 5, 0 ] ), - 90 );

} );

test( 'mirror: a point, a placement and an outline', () => {

	assert.deepEqual( reflectPoint( [ 3, 1 ], [ 0, 0 ], [ 0, 10 ] ), [ - 3, 1 ] );
	// In a north-south line, something facing north-east faces north-west.
	assert.deepEqual( mirrorPlacement( { east: 4, north: 2, heading: 45 }, [ 0, 0 ], [ 0, 1 ] ), { east: - 4, north: 2, heading: 315 } );
	// In an east-west line, facing north-east becomes south-east.
	assert.deepEqual( mirrorPlacement( { east: 4, north: 2, heading: 45 }, [ 0, 0 ], [ 1, 0 ] ), { east: 4, north: - 2, heading: 135 } );
	assert.deepEqual( mirrorOwnPoints( [ [ 0, 0 ], [ 2, 0 ], [ 2, 1, 5 ] ] ), [ [ - 2, 1, 5 ], [ - 2, 0 ], [ 0, 0 ] ] );

} );

test( 'arrays: a row and round a centre', () => {

	assert.deepEqual( linearArray( 3, [ 2.5, 0 ] ), [ [ 2.5, 0 ], [ 5, 0 ], [ 7.5, 0 ] ] );
	assert.deepEqual( polarTurns( 4 ), [ 90, 180, 270 ] );
	assert.deepEqual( polarTurns( 3, 90 ), [ 45, 90 ] );
	assert.deepEqual( polarTurns( 1 ), [] );

} );

test( 'array spacing: the size along the row plus a small gap, on a neat figure', () => {

	const container = [ [ - 1.219, - 3.029 ], [ 1.219, - 3.029 ], [ 1.219, 3.029 ], [ - 1.219, 3.029 ] ];
	// 2.438 m across, a tenth of that clear, up to the next 50 mm; the same going west.
	assert.equal( arrayPitch( container, 90 ), 2.7 );
	assert.equal( arrayPitch( container, 270 ), 2.7 );
	// 6.058 m long: the gap is never more than 0.5 m.
	assert.equal( arrayPitch( container, 0 ), 6.6 );
	// On a slant, what it covers along the row.
	assert.equal( arrayPitch( [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ], 45 ), 1.6 );
	// Something small still gets 0.1 m; a neat figure isn't pushed up by rounding.
	assert.equal( arrayPitch( [ [ 0, 0 ], [ 0.02, 0 ] ], 90 ), 0.15 );
	assert.equal( arrayPitch( [ [ 0, 0 ], [ 2, 0 ] ], 90 ), 2.2 );
	// In whole inches for feet and inches: 2.6818 m is 105.6".
	assert.ok( Math.abs( arrayPitch( container, 90, 0.0254 ) - 106 * 0.0254 ) < 1e-9 );
	// No size that way (a note, a line across the row): none to go by.
	assert.equal( arrayPitch( [ [ 3, 3 ] ], 90 ), null );
	assert.equal( arrayPitch( [ [ 0, 0 ], [ 0, 5 ] ], 90 ), null );
	assert.equal( arrayPitch( [], 90 ), null );

} );

test( 'offset an outline out and in, mitred at its corners', () => {

	const square = [ [ 0, 0 ], [ 4, 0 ], [ 4, 4 ], [ 0, 4 ] ];
	assert.deepEqual( offsetOutline( square, 0.5 ), [ [ - 0.5, - 0.5 ], [ 4.5, - 0.5 ], [ 4.5, 4.5 ], [ - 0.5, 4.5 ] ] );
	// Either way round.
	assert.deepEqual( offsetOutline( [ ...square ].reverse(), 0.5 ), [ [ - 0.5, 4.5 ], [ 4.5, 4.5 ], [ 4.5, - 0.5 ], [ - 0.5, - 0.5 ] ] );
	assert.deepEqual( offsetOutline( square, - 1 ), [ [ 1, 1 ], [ 3, 1 ], [ 3, 3 ], [ 1, 3 ] ] );
	assert.equal( offsetOutline( square, - 3 ), null );
	// An L: the inside corner goes in by the same mitre.
	const l = offsetOutline( [ [ 0, 0 ], [ 4, 0 ], [ 4, 2 ], [ 2, 2 ], [ 2, 4 ], [ 0, 4 ] ], 0.25 );
	assert.deepEqual( l[ 3 ], [ 2.25, 2.25 ] );

} );

test( 'mirrorEdges: each edge goes with its mirror image', async () => {

	const { mirrorEdges, mirrorOwnPoints } = await import( '../src/precision.js' );
	const points = [ [ 0, 0 ], [ 4, 0 ], [ 4, 2 ], [ 0, 3 ] ];
	const edges = [ 'a', 'b', 'c', 'd' ]; // a: (0,0)-(4,0), b: (4,0)-(4,2), c: (4,2)-(0,3), d: (0,3)-(0,0)
	const mirrored = mirrorOwnPoints( points );
	const moved = mirrorEdges( edges );
	const key = ( p, q ) => [ p, q ].map( ( [ u, v ] ) => `${ Math.abs( u ) },${ v }` ).sort().join( '|' );
	const before = new Map( edges.map( ( e, i ) => [ e, key( points[ i ], points[ ( i + 1 ) % 4 ] ) ] ) );
	moved.forEach( ( e, i ) => assert.equal( key( mirrored[ i ], mirrored[ ( i + 1 ) % 4 ] ), before.get( e ) ) );

} );

test( 'keepMove: back to the kept distance, along its own side', async () => {

	const { keepMove, keptDistance, keptList } = await import( '../src/precision.js' );
	const box = ( e, n, w, l ) => {

		const c = [ [ e - w / 2, n - l / 2 ], [ e + w / 2, n - l / 2 ], [ e + w / 2, n + l / 2 ], [ e - w / 2, n + l / 2 ] ];
		return { points: [], segments: c.map( ( a, i ) => ( { a, b: c[ ( i + 1 ) % 4 ], ref: 'x' } ) ) };

	};
	const own = box( 0, 0, 2, 4 );
	// Its right side (east, facing north) at 1; the target's west side at 4: 3 m.
	assert.equal( keptDistance( own, box( 5, 0, 2, 2 ), 0, 'right' ), 3 );
	// Kept at 2.5: half a metre east.
	assert.deepEqual( keepMove( own, box( 5, 0, 2, 2 ), 0, { side: 'right', distance: 2.5 } ).map( v => Math.round( v * 1e6 ) / 1e6 ), [ 0.5, 0 ] );
	// Nothing out that way: null.
	assert.equal( keepMove( own, box( 0, 9, 2, 2 ), 0, { side: 'right', distance: 2.5 } ), null );
	// Its front, facing east (heading 90): the target east of it.
	assert.deepEqual( keepMove( own, box( 6, 0, 2, 2 ), 90, { side: 'front', distance: 1 } )?.map( v => Math.round( v * 1e6 ) / 1e6 ), [ 3, 0 ] );
	assert.deepEqual( keptList( [ { to: 'i1', side: 'left', distance: 2 }, { to: 'i2', side: 'left', distance: '3.25' }, { to: '', side: 'right', distance: 1 }, { to: 'i3', side: 'up', distance: 1 }, { to: 'i4', side: 'back', distance: 0 } ] ), [ { to: 'i2', side: 'left', distance: 3.25 } ] );

} );
