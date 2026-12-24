// npm run test:city-top-board: what City Drive's board on the screen says to go for
// (src/drive-app/city/top-board.js).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chaseLine, nextUp } from '../src/drive-app/city/top-board.js';

const rows = [ [ 'Ann', 9000 ], [ 'Ben', 5000 ], [ 'Cy', 1000 ] ].map( ( [ name, score ], i ) => ( { rank: i + 1, name, score } ) );

test( 'someone new goes for the lowest on the board', () => {

	assert.deepEqual( nextUp( { rows, me: null }, 0 ), { name: 'Cy', more: 1001 } );
	assert.equal( chaseLine( { rows, me: null }, 400 ), '601 to pass Cy' );

} );

test( 'the run counts once it beats your best, and not before', () => {

	const board = { rows, me: rows[ 1 ] };
	assert.deepEqual( nextUp( board, 200 ), { name: 'Ann', more: 4001 } );
	assert.deepEqual( nextUp( board, 8000 ), { name: 'Ann', more: 1001 } );

} );

test( 'a tie is still to be passed', () => assert.deepEqual( nextUp( { rows, me: null }, 5000 ), { name: 'Ben', more: 1 } ) );

test( 'no one ahead, or no one at all', () => {

	assert.equal( chaseLine( { rows, me: rows[ 0 ] }, 0 ), 'You\'re in front' );
	assert.equal( chaseLine( { rows, me: null }, 9001 ), 'You\'re in front' );
	assert.equal( chaseLine( { rows: [], me: null }, 0 ), 'No scores yet. Be the first!' );

} );

test( 'off the end of the rows, the last of them is next', () => assert.deepEqual( nextUp( { rows, me: { rank: 40, name: 'Me', score: 300 } }, 0 ), { name: 'Cy', more: 701 } ) );
