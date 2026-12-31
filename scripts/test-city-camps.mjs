import assert from 'node:assert/strict';
import test from 'node:test';
import { BARE, RV, TENT, planCamps } from '../src/drive-app/city/camps-plan.js';

const square = r => [ [ - r, - r ], [ r, - r ], [ r, r ], [ - r, r ] ], lane = [ [ - 900, 0, 900, 0 ], 4, 'minor' ];

test( 'pitches stand along a campground\'s lane, off it and out of each other\'s way, their front to it', () => {

	const list = planCamps( [ { ring: square( 80 ), name: 'Lakeside Campground' } ], [ lane ] );
	assert.ok( list.length > 16, `${ list.length }` );
	assert.ok( list.some( p => p[ 3 ] === RV ) && list.some( p => p[ 3 ] === TENT ) );
	for ( const [ x, y, h ] of list ) {

		assert.ok( Math.abs( y ) >= 60 && Math.abs( x ) < 800 );
		assert.ok( Math.cos( h / 100 ) * y < 0 );
		for ( const [ a, b ] of list ) assert.ok( a === x && b === y || Math.hypot( a - x, b - y ) > 60 );

	}

} );

test( 'an RV park has motorhomes, a camp that only paths go in to has tents, and a main road through has neither', () => {

	const parks = planCamps( [ { ring: square( 80 ), name: 'Sunny RV Resort' } ], [ lane ] );
	assert.ok( parks.filter( p => p[ 3 ] === RV ).length > parks.length * 0.7 );
	const walked = planCamps( [ { ring: square( 80 ) } ], [ [ lane[ 0 ], 2, 'path' ] ] );
	assert.ok( walked.length > 8 && walked.every( p => p[ 3 ] === TENT || p[ 3 ] === BARE ) );
	assert.equal( planCamps( [ { ring: square( 80 ) } ], [ [ lane[ 0 ], 8, 'major' ] ] ).length, 0 );

} );

test( 'none stands in the water, a house or past the edge', () => {

	const list = planCamps( [ { ring: square( 80 ) } ], [ lane ], { free: x => x > 0, half: 50 } );
	assert.ok( list.length && list.every( ( [ x ] ) => x > 0 && x <= 500 ) );

} );
