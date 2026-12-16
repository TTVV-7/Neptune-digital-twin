// npm run test:units: lengths shown and typed in metric or imperial (src/units.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { feetInches, formatArea, formatLength, formatVolume, lengthKey, parseLength } from '../src/units.js';

const near = ( a, b ) => assert.ok( Math.abs( a - b ) < 1e-6, `${ a } is not ${ b }` );

test( 'feet and inches to a sixteenth', () => {

	assert.equal( feetInches( 3.81 ), '12\'-6"' );
	assert.equal( feetInches( 3.81 + 0.0127 ), '12\'-6 1/2"' );
	assert.equal( feetInches( 0.0015875 ), '0\'-1/16"' );
	assert.equal( feetInches( 0 ), '0\'-0"' );
	assert.equal( feetInches( - 0.3048 ), '-1\'-0"' );
	assert.equal( feetInches( 0.3048 * 12 - 0.0001 ), '12\'-0"' );

} );

test( 'formatted in either system', () => {

	assert.equal( formatLength( 3.5 ), '3.500 m' );
	assert.equal( formatLength( 3.5, 3, 'imperial' ), '11\'-5 13/16"' );
	assert.equal( formatArea( 10, 1, 'imperial' ), '107.6 ft²' );
	assert.equal( formatVolume( 0.764554857984, 2, 'imperial' ), '1.00 yd³' );

} );

test( 'typed: metric, imperial, mixed', () => {

	near( parseLength( '3.5' ), 3.5 );
	near( parseLength( '3,5' ), 3.5 );
	near( parseLength( '3500 mm' ), 3.5 );
	near( parseLength( '3,500 mm' ), 3.5 );
	near( parseLength( '35cm' ), 0.35 );
	near( parseLength( '-2 m' ), - 2 );
	near( parseLength( '12\'' ), 3.6576 );
	near( parseLength( '12\' 6"' ), 3.81 );
	near( parseLength( '12\'-6 1/2"' ), 3.8227 );
	near( parseLength( '12 ft 6 in' ), 3.81 );
	near( parseLength( '6"' ), 0.1524 );
	near( parseLength( '1/2"' ), 0.0127 );
	near( parseLength( '6-1/2 in' ), 0.1651 );
	near( parseLength( '12ft' ), 3.6576 );
	near( parseLength( '-1\'' ), - 0.3048 );
	// A bare number in imperial is feet.
	near( parseLength( '10', 'imperial' ), 3.048 );
	near( parseLength( '10 m', 'imperial' ), 10 );
	near( parseLength( '1/2', 'imperial' ), 0.1524 );
	assert.ok( Number.isNaN( parseLength( '' ) ) );
	assert.ok( Number.isNaN( parseLength( 'abc' ) ) );
	assert.ok( Number.isNaN( parseLength( '3 m 2' ) ) );

} );

test( 'keys a typed length takes', () => {

	for ( const key of [ '1', '.', '\'', '"', '/', ' ', '-' ] ) assert.ok( lengthKey( key ), key );
	assert.ok( ! lengthKey( 'f' ) );
	assert.ok( lengthKey( 'f', '12' ) );
	assert.ok( ! lengthKey( 'x', '12' ) );

} );
