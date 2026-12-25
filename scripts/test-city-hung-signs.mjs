import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { Group } from 'three';
import { BLADE, BOARD, LOW, SIGNED, signedNear, signsAlong, topsOf } from '../src/drive-app/city/hung-signs-plan.js';
import { buildHungSigns } from '../src/drive-app/city/hung-signs.js';
import { ASIA_SHEETS } from '../src/drive-app/city/asia-signs.js';

// Run with `npm run test:city-hung-signs`: the signs up the walls of Koreatown, Chinatown and Flushing (hung-signs-plan.js, hung-signs.js).

const KOREA = SIGNED.find( s => s.id === 'korea-way' ), HOME = KOREA.along[ 1 ];
// A street of our own, west to east past the origin, houses of 20 m along its north side and of 8 along its south, a gap in the north's.
const street = { ...KOREA, along: [ [ HOME[ 0 ], HOME[ 1 ] - 0.001 ], [ HOME[ 0 ], HOME[ 1 ] + 0.001 ] ] };
const buildings = [ [ [ - 900, 80, - 100, 80, - 100, 250, - 900, 250 ], 0, 200 ], [ [ 100, 80, 900, 80, 900, 250, 100, 250 ], 0, 200 ], [ [ - 900, - 80, 900, - 80, 900, - 250, - 900, - 250 ], 0, 80 ] ];
const topAt = topsOf( buildings ), built = ( e, n ) => topAt( e, n ) > 0;

test( 'how high the building at a spot is', () => {

	assert.equal( topAt( 50, 10 ), 20 );
	assert.equal( topAt( 0, - 10 ), 8 );
	assert.equal( topAt( 0, 0 ), 0 );
	assert.equal( topAt( 0, 10 ), 0, 'the gap' );

} );

test( 'signs are on walls, over heads, and no higher than their house', () => {

	const signs = signsAlong( street, HOME, 500, built, topAt );
	assert.ok( signs.length > 50, `${ signs.length } signs` );
	assert.ok( signs.some( s => s.board ) && signs.some( s => ! s.board ) );
	for ( const { board, e, n, up, out } of signs ) {

		assert.ok( Math.abs( Math.abs( n ) - 8 ) < 0.6, `off the wall: ${ n }` );
		assert.ok( Math.sign( out[ 1 ] ) === - Math.sign( n ), 'out over the street, not into the house' );
		assert.ok( up >= LOW );
		assert.ok( up + ( board ? BOARD : BLADE )[ 1 ] <= topAt( e, n - out[ 1 ] ), `${ up } m up a house of ${ topAt( e, n - out[ 1 ] ) }` );
		if ( n > 0 ) assert.ok( Math.abs( e ) > 9, 'in the gap' );

	}

	// (The same every time.)
	assert.deepEqual( signsAlong( street, HOME, 500, built, topAt ), signs );
	assert.ok( Math.max( ...signsAlong( street, HOME, 500, built, topAt, 2 ).map( s => s.up ) ) < LOW + 4 );
	assert.deepEqual( signsAlong( street, HOME, 500, () => false, topAt ), [] );

} );

test( 'only where they are, and every sheet is there to be drawn', () => {

	for ( const s of SIGNED ) {

		assert.ok( signedNear( s.along[ 0 ], 100 ).includes( s ) );
		assert.ok( ASIA_SHEETS.includes( s.sheet ) && existsSync( `drive/public/cities/kit/${ s.sheet }.webp` ) && existsSync( `drive/public/cities/kit/${ s.sheet }-small.webp` ) );
		assert.ok( s.stack + s.boards < 1 );

	}

	assert.deepEqual( signedNear( [ 37.55, 126.99 ], 1100 ), [] );
	const group = new Group(), squares = [];
	assert.deepEqual( buildHungSigns( { origin: [ 48.85, 2.35 ], buildings }, () => 0, group, squares, { built } ), {} );
	assert.equal( group.children.length, 0 );
	const { hungSigns } = buildHungSigns( { origin: HOME, buildings: buildings.map( b => b ) }, () => 3, group, squares, { built } );
	assert.ok( hungSigns > 0 && group.children.length === squares.length );
	for ( const { geometry } of group.children ) for ( const v of geometry.attributes.position.array ) assert.ok( Number.isFinite( v ) );

} );
