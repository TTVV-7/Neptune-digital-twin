// The drop-in card's picture (src/drive-app/wait-art.js): each world's own, and on the Earth never the last one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { artFor, artUrl, WAIT_ART } from '../src/drive-app/wait-art.js';

test( 'each world has its picture, and every picture is in drive/public', () => {

	for ( const world of [ 'moon', 'mars', 'vesta', 'ceres' ] ) assert.equal( artFor( world, world ), world );
	for ( const id of Object.values( WAIT_ART ).flat() ) assert.ok( existsSync( `drive/public${ artUrl( id ) }` ), id );

} );

test( 'on the Earth, never the same picture twice running', () => {

	for ( const last of WAIT_ART.earth ) for ( const r of [ 0, 0.5, 0.999 ] ) {

		const id = artFor( 'earth', last, () => r );
		assert.ok( WAIT_ART.earth.includes( id ) );
		assert.notEqual( id, last );

	}
	assert.ok( WAIT_ART.earth.includes( artFor( 'somewhere-new' ) ) );

} );
