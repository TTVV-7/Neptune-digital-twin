// The Discovery cube (src/drive-app/finds-cube.js): every find with one is a real find, with all four
// paintings in drive/public; it grows with distance, within its sizes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CUBES, SIDES, sideUrl } from '../src/drive-app/finds-cube.js';
import { FINDS } from '../src/drive-app/finds-data.js';

test( 'each cube is a Discovery with all its sides painted', () => {

	assert.ok( CUBES.size > 0 );
	for ( const id of CUBES ) {

		assert.ok( FINDS.some( find => find.id === id ), `${ id } is not a find` );
		for ( let n = 1; n <= SIDES; n ++ ) assert.ok( existsSync( `drive/public${ sideUrl( id, n ) }` ), `${ id } side ${ n }` );

	}

} );
