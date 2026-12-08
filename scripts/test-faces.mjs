// node --test scripts/test-faces.mjs: faces of an outline or rectangle to push or pull, and
// snapping a drag along an arrow (src/faces.js).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nearestFace, outlineFaces, pushEdge, pushRect, rectFaces, snapAlong } from '../src/faces.js';

const SQUARE = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ];
const L = [ [ 0, 0 ], [ 3, 0 ], [ 3, 1 ], [ 1, 1 ], [ 1, 2 ], [ 0, 2 ] ];

test( 'faces point outward, whichever way round the outline goes', () => {

	assert.deepEqual( outlineFaces( SQUARE ).map( f => f.normal.map( v => Math.round( v ) + 0 ) ), [ [ 0, - 1 ], [ 1, 0 ], [ 0, 1 ], [ - 1, 0 ] ] );
	const clockwise = [ ...SQUARE ].reverse();
	assert.deepEqual( outlineFaces( clockwise ).map( f => f.normal.map( v => Math.round( v ) + 0 ) ), [ [ 0, 1 ], [ 1, 0 ], [ 0, - 1 ], [ - 1, 0 ] ] );
	assert.equal( nearestFace( outlineFaces( SQUARE ), [ 0.9, 0.1 ] ), 1 );
	assert.equal( rectFaces( 2, 4 )[ 2 ].mid[ 1 ], 2 );

} );

test( 'pushing an edge keeps its neighbours on their lines', () => {

	// The square's right side out 0.5 m: 2.5 m wide.
	assert.deepEqual( pushEdge( SQUARE, 1, 0.5 ), [ [ - 1, - 1 ], [ 1.5, - 1 ], [ 1.5, 1 ], [ - 1, 1 ] ] );
	// The L's inside edge (point 3 to 4, x = 1, facing +x) in 0.25 m: the notch narrower.
	assert.deepEqual( pushEdge( L, 3, 0.25 ), [ [ 0, 0 ], [ 3, 0 ], [ 3, 1 ], [ 1.25, 1 ], [ 1.25, 2 ], [ 0, 2 ] ] );
	// A slanted neighbour: the end slides along it.
	const wedge = [ [ 0, 0 ], [ 2, 0 ], [ 1, 1 ] ];
	const pushed = pushEdge( wedge, 0, - 0.5 );
	assert.deepEqual( pushed[ 0 ], [ 0.5, 0.5 ] );
	assert.deepEqual( pushed[ 1 ], [ 1.5, 0.5 ] );
	// What a point carries goes with it.
	assert.deepEqual( pushEdge( [ [ - 1, - 1, 0.2 ], [ 1, - 1, 0.3 ], [ 1, 1 ], [ - 1, 1 ] ], 0, 1 )[ 0 ], [ - 1, - 2, 0.2 ] );

} );

test( 'pushing a rectangle\'s face keeps the opposite one', () => {

	assert.deepEqual( pushRect( 2, 4, 1, 1 ), { width: 3, length: 4, shift: [ 0.5, 0 ] } );
	assert.deepEqual( pushRect( 2, 4, 3, 1 ), { width: 3, length: 4, shift: [ - 0.5, 0 ] } );
	assert.deepEqual( pushRect( 2, 4, 0, - 1 ), { width: 2, length: 3, shift: [ 0, 0.5 ] } );
	assert.equal( pushRect( 2, 4, 2, - 10 ).length, 0.1 );

} );

test( 'a drag snaps to the nearest candidate within the tolerance', () => {

	const around = [ { value: 10, name: 'P2' }, { value: 12.5, name: 'P3' } ];
	// Its far side (ref 9) onto P2's (10): a move of 1.
	assert.deepEqual( snapAlong( 0.95, [ 7, 9 ], around, 0.1 ), { metres: 1, name: 'P2' } );
	assert.equal( snapAlong( 0.7, [ 7, 9 ], around, 0.1 ), null );
	assert.deepEqual( snapAlong( 3.4, [ 7, 9 ], around, 0.2 ), { metres: 3.5, name: 'P3' } );

} );
