import test from 'node:test';
import assert from 'node:assert/strict';
import { GOODS, millsAt, planTruckYards } from '../src/drive-app/city/truck-yards-plan.js';
import { truckYardShapes } from '../src/drive-app/city/truck-yards.js';

// What's kept in the open on the works' ground (truck-yards-plan.js, truck-yards.js).
const plan = ( rings, options ) => { const parts = planTruckYards( rings, { lie: () => 5, free: () => true, ...options } ); let part; do part = parts.next(); while ( ! part.done ); return part.value; };
const yard = [ 0, 0, 3000, 0, 3000, 2400, 0, 2400 ];

test( 'a yard gets rows of goods, all inside it and each to itself', () => {

	const list = plan( [ yard ] );
	assert.ok( list.length > 40, `${ list.length }` );
	for ( const { kind, at: [ e, n ], pile } of list ) { assert.ok( e > 0 && e < 300 && n > 0 && n < 240 ); assert.ok( pile >= 1 && pile <= ( GOODS[ kind ].pile ?? 1 ) ); }
	for ( const a of list ) for ( const b of list ) if ( a !== b && a.kind === b.kind ) assert.ok( Math.hypot( a.at[ 0 ] - b.at[ 0 ], a.at[ 1 ] - b.at[ 1 ] ) > GOODS[ a.kind ].apart - 0.05 );

} );

test( 'two pieces of the map over the same ground never put two things in one place', () => {

	const list = plan( [ yard, [ 0, 0, 3000, 0, 3000, 1200, 0, 1200 ] ] );
	for ( let i = 0; i < list.length; i ++ ) for ( let j = i + 1; j < list.length; j ++ ) assert.ok( Math.hypot( list[ i ].at[ 0 ] - list[ j ].at[ 0 ], list[ i ].at[ 1 ] - list[ j ].at[ 1 ] ) > 1.8 );

} );

test( 'nothing on a building, a street, a slope, the water or a small scrap of ground', () => {

	assert.ok( plan( [ yard ], { free: e => e > 150 } ).every( one => one.at[ 0 ] > 150 ) );
	assert.equal( plan( [ yard ], { lie: e => 5 + e * 0.5 } ).length, 0 );
	assert.equal( plan( [ yard ], { lie: () => 0 } ).length, 0 );
	assert.equal( plan( [ [ 0, 0, 300, 0, 300, 300, 0, 300 ] ] ).length, 0 );

} );

test( 'lumber where there are mills', () => {

	assert.ok( millsAt( 49.2, - 123 ) && millsAt( 62, 25 ) && ! millsAt( 34, - 118 ) && ! millsAt( 51.5, 0 ) );
	const big = [ 0, 0, 12000, 0, 12000, 9000, 0, 9000 ], lumber = ( lat, lon ) => { const list = plan( [ big ], { lat, lon } ); return list.filter( one => one.kind === 'lumber' ).length / list.length; };
	assert.ok( lumber( 49.2, - 123 ) > lumber( 34, - 118 ) );

} );

test( 'each thing has a plainer shape for further off, and neither is heavy', () => {

	for ( const [ kind, { triangles: [ near, far ] } ] of Object.entries( truckYardShapes() ) ) assert.ok( near < 1300 && far < 420 && far < near, `${ kind } ${ near } ${ far }` );

} );
