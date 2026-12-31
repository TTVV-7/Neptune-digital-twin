// npm run test:city-crashes: what a plane meeting a wall does, and the moment of slow motion after a bad
// crash (the numbers of src/drive-app/city/crashes.js; how it looks is in test-city-crashes-ui.mjs).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CRASH, meets, paceAt } from '../src/drive-app/city/crashes.js';

test( 'square on and fast a plane crashes, at a slant it scrapes along, and slowly it only bonks', () => {

	assert.equal( meets( 0, 40, 40 ), 'crash' );
	assert.equal( meets( 30, 30, 30 ), 'crash' );
	assert.equal( meets( 30, 10, 10 ), 'slide' );
	assert.equal( meets( 0, CRASH.least - 1, CRASH.least - 1 ), 'bonk' );
	// (Square on but only just over: never a crash under the least into it.)
	assert.equal( meets( 6, 7.5, 7.5 ), 'slide' );
	assert.equal( meets( 0, 40, - 5 ), 'bonk' );

} );

test( 'the slow motion comes back up to speed, and is short', () => {

	assert.ok( paceAt( 0 ) < 0.5 );
	let last = 0, t = 0;
	for ( ; paceAt( t ) < 1; t += 0.01 ) { assert.ok( paceAt( t ) >= last ); last = paceAt( t ); }
	assert.ok( t < 1, `${ t } s` );
	assert.equal( paceAt( - 1 ), 1 );
	assert.equal( paceAt( Infinity ), 1 );

} );
