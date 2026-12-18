// The drop-in card's picture (src/drive-app/wait-art.js): each world's own, and on the Earth never the last one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { artFor, artUrl, slideshow, WAIT_ART } from '../src/drive-app/wait-art.js';

test( 'each world has its picture, and every picture is in drive/public', () => {

	for ( const world of [ 'moon', 'mars', 'vesta', 'ceres' ] ) assert.ok( WAIT_ART[ world ].includes( artFor( world, world ) ), world );
	for ( const id of Object.values( WAIT_ART ).flat() ) assert.ok( existsSync( `drive/public${ artUrl( id ) }` ), id );

} );

test( 'the slideshow starts on the chosen picture and shows each of the world\'s once', () => {

	for ( const [ world, list ] of Object.entries( WAIT_ART ) ) for ( const first of list ) {

		const slides = slideshow( world, first );
		assert.equal( slides[ 0 ], first );
		assert.deepEqual( [ ...slides ].sort(), [ ...list ].sort() );

	}
	assert.deepEqual( slideshow( 'somewhere-new', 'city' ).sort(), [ ...WAIT_ART.earth ].sort() );

} );

test( 'on every world with more than one picture, never the same one twice running', () => {

	for ( const [ world, list ] of Object.entries( WAIT_ART ) ) if ( list.length > 1 ) for ( const last of list ) assert.notEqual( artFor( world, last ), last, world );

} );

test( 'on the Earth, never the same picture twice running', () => {

	for ( const last of WAIT_ART.earth ) for ( const r of [ 0, 0.5, 0.999 ] ) {

		const id = artFor( 'earth', last, () => r );
		assert.ok( WAIT_ART.earth.includes( id ) );
		assert.notEqual( id, last );

	}
	assert.ok( WAIT_ART.earth.includes( artFor( 'somewhere-new' ) ) );

} );

// The card's line saying the ground is real (screens.js's realLine): Google's 3D on the Earth, each
// other world's mission maps named from its credit, brackets left out.
test( 'the card says the ground is real data, naming each world\'s source', async () => {

	const { realLine } = await import( '../src/drive-app/screens.js' );
	const { WORLDS } = await import( '../src/drive-app/worlds.js' );
	assert.match( realLine( 'earth' ), /^Real data: .*Google's photorealistic 3D of the actual place\.$/ );
	assert.equal( realLine( 'moon' ), 'Real data: built from NASA LRO maps of the Moon\'s actual surface.' );
	assert.equal( realLine( 'mars' ), 'Real data: built from NASA MGS MOLA and Viking maps of Mars\'s actual surface.' );
	for ( const world of Object.keys( WORLDS ) ) {

		const line = realLine( world );
		assert.match( line, /^Real data: /, world );
		assert.doesNotMatch( line, /[()]|undefined/, world );
		if ( world !== 'earth' ) assert.match( line, /NASA|ESA/, world );

	}

} );
