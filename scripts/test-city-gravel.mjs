import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gravelRide, onGravel, roughness } from '../src/drive-app/city/gravel.js';
import { surfaceOf } from '../src/drive-app/city/street-section.js';

// A gravel road running east from the middle, 6 m wide, and a paved one running north (lines in dm).
const gravel = [ [ 0, 0, 1000, 0 ], 6, 'minor' ], paved = [ [ 0, 0, 0, 1000 ], 6, 'minor' ];
const lanes = { '0,0,1000,0': [ 3, 0, 0, 1 ] };

test( 'the car is on gravel only on a gravel road', () => {

	assert.equal( onGravel( [ gravel, paved ], lanes, 50, 2 ), true );
	assert.equal( onGravel( [ gravel, paved ], lanes, 50, 8 ), false );
	assert.equal( onGravel( [ gravel, paved ], lanes, 0, 50 ), false );
	assert.equal( onGravel( [ gravel, paved ], null, 50, 0 ), false );

} );

test( 'a bridge over it, or a path, is not gravel', () => {

	for ( const road of [ [ [ 0, 0, 1000, 0 ], 6, 'minor', [ 1 ] ], [ [ 0, 0, 1000, 0 ], 6, 'path' ] ] ) assert.equal( onGravel( [ road ], { ...lanes }, 50, 0 ), false );

} );

test( 'it bounces while rolling and settles when stopped', () => {

	const step = gravelRide();
	assert.equal( step( 1, 0, 1 / 60 ).rocky, 0 );
	assert.equal( step( 1, undefined, 1 / 60 ).rocky, 0 );
	let most = 0, felt;
	for ( let i = 0; i < 120; i ++ ) { felt = step( 1, 15, 1 / 60 ); most = Math.max( most, felt.lift ); }
	assert.ok( felt.rocky > 0.9 );
	assert.ok( most > 0.02 && most < 0.1, `lift ${ most }` );
	for ( let i = 0; i < 120; i ++ ) felt = step( 0, 15, 1 / 60 );
	assert.equal( felt.rocky, 0 );

} );

test( 'what counts as gravel on the map', () => {

	const said = value => ( { road_surface: JSON.stringify( [ { value } ] ), class: 'residential' } );
	for ( const value of [ 'gravel', 'dirt', 'unpaved', 'fine_gravel', 'compacted' ] ) assert.equal( surfaceOf( said( value ) ), 3, value );
	assert.equal( surfaceOf( { class: 'track' } ), 3 );
	assert.equal( surfaceOf( { class: 'residential' } ), 0 );
	assert.equal( surfaceOf( said( 'paved' ) ), 0 );

} );

test( 'all ground off the road is a bit rough, less than gravel', () => {

	for ( const kind of [ undefined, 'land', 'green', 'meadow', 'forest', 'sand', 'snow', 'bare', 'rock' ] ) {

		const { rough, grit } = roughness( kind );
		assert.ok( rough > 0.2 && rough < 1, `${ kind } ${ rough }` );
		assert.ok( grit >= 0 && grit < 1 );

	}

	assert.ok( roughness( 'green' ).rough < roughness( 'rock' ).rough );

} );
