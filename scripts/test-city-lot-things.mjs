import test from 'node:test';
import assert from 'node:assert/strict';
import { carsIn, DEEP, STALL } from '../src/drive-app/city/car-parks.js';
import { planLotThings } from '../src/drive-app/city/lot-things-plan.js';
import { lotShapes, lotThingParts } from '../src/drive-app/city/lot-things.js';
import { SMASH } from '../src/drive-app/city/smash.js';
import { CITY_HITS } from '../src/drive-app/city-board.js';

// What stands in the car parks (lot-things-plan.js, lot-things.js). Six rows of twenty, driven into northwards, a building beyond the last.
const rows = Array.from( { length: 6 }, ( _, k ) => [ 0, k * 160, 0, 20 ] ).flat(), built = ( e, n ) => n > 88 && n < 120;
const plan = options => planLotThings( rows, { built, ...options } );

test( 'beds at both ends of each row, bays by the door, corrals only by a supermarket', () => {

	const { list, trees } = plan( { markets: [ [ 20, 90 ] ] } ), of = kind => list.filter( one => one.kind === kind );
	assert.ok( of( 'bed' ).length >= 12 ); assert.ok( trees.length > 4 && trees.length <= of( 'bed' ).length );
	assert.equal( of( 'access' ).length, 2 ); assert.ok( of( 'access' ).every( one => one.at[ 1 ] > 78 ) );
	assert.ok( of( 'corral' ).length > 1 );
	assert.equal( plan().list.filter( one => one.kind === 'corral' ).length, 0 );

} );

test( 'each has its stall to itself, and no car is put there', () => {

	const { list, on } = plan( { markets: [ [ 20, 90 ] ] } ), big = list.filter( one => one.kind !== 'stop' );
	for ( const a of big ) { assert.ok( on( ...a.at ) ); for ( const b of big ) if ( a !== b ) assert.ok( Math.hypot( a.at[ 0 ] - b.at[ 0 ], a.at[ 1 ] - b.at[ 1 ] ) > STALL - 0.05 ); }
	const cars = carsIn( rows, 150 ), left = cars.filter( ( [ e, n ] ) => ! on( e, n ) );
	assert.ok( left.length > cars.length * 0.5 && left.every( ( [ e, n ] ) => ! big.some( one => Math.abs( one.at[ 0 ] - e ) < STALL - 0.2 && Math.abs( one.at[ 1 ] - n ) < DEEP - 0.2 ) ) );

} );

test( 'none on grass, on what a business has out, or in a few places by a house; beds only where car parks have them', () => {

	assert.equal( plan( { soft: () => true } ).list.length, 0 );
	assert.equal( plan( { taken: () => true } ).list.length, 0 );
	assert.equal( planLotThings( [ 0, 0, 0, 4 ] ).list.length, 0 );
	assert.equal( plan( { wide: false } ).trees.length, 0 );

} );

test( 'each has two light shapes, and what can be knocked over scores', () => {

	for ( const [ kind, { triangles: [ near, far ] } ] of Object.entries( lotShapes() ) ) assert.ok( near < 900 && far < 180 && far < near, `${ kind } ${ near } ${ far }` );
	for ( const name of [ 'lot-corral', 'lot-donate' ] ) assert.ok( CITY_HITS.has( SMASH[ name ][ 0 ] ) );
	const parts = lotThingParts( plan().list, () => 4 ); let part; do part = parts.next(); while ( ! part.done );
	assert.ok( part.value.group.children.length >= 4 );

} );
