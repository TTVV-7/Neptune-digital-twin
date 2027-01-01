// The ways in at the foot of office blocks and flats: node --test scripts/test-city-entries.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { doorsteps, entryKind, planEntries, SORTS, waysOf } from '../src/drive-app/city/entries-plan.js';
import { entryParts, entryShapes } from '../src/drive-app/city/entries.js';
import { groundsTest } from '../src/drive-app/city/grounds-plan.js';

const box = ( x, y, w, d, more ) => ( { ring: [ [ x, y ], [ x + w, y ], [ x + w, y + d ], [ x, y + d ] ], area: w * d, high: 40, style: 'glass_fins', ...more } );
const run = steps => { let step; while ( ! ( step = steps.next() ).done ); return step.value; };
// A street along n = 0, its edge 4 m either side.
const edge = ( e, n ) => Math.abs( n ) - 4, free = () => true;
const plan = ( buildings, more ) => run( planEntries( buildings, { region: 'vancouver', edge, free, ...more } ) );

test( 'offices, towers of flats and walk-ups each have their own, and houses, sheds and churches none', () => {

	assert.equal( entryKind( { style: 'glass_fins', high: 60, area: 900 }, 'vancouver' ), 'office' );
	assert.equal( entryKind( { style: 'point_tower', high: 60, area: 700 }, 'vancouver' ), 'flats' );
	assert.equal( entryKind( { style: 'stucco_apartments', high: 10, area: 700 }, 'vancouver' ), 'walk' );
	assert.equal( entryKind( { style: 'stucco_apartments', high: 10, area: 700 }, 'italy' ), null );
	for ( const style of [ 'house_siding', 'industrial', 'shed', 'heritage_stone', 'shopfront', '' ] ) assert.equal( entryKind( { style, high: 30, area: 700 }, 'vancouver' ), null, style );

} );

test( 'the way in faces the street, in the middle of its wall', () => {

	const [ one ] = plan( [ box( - 20, 10, 40, 25 ) ] );
	assert.deepEqual( one.at.map( Math.round ), [ 0, 10 ] );
	assert.deepEqual( one.out.map( v => Math.round( v ) + 0 ), [ 0, - 1 ] );
	assert.equal( one.room, 6 );
	assert.deepEqual( waysOf( [ one ] )[ 0 ].wide, SORTS.office.wide );

} );

test( 'it moves along for a shop, and there is none where shops take the whole wall, the ground is steep or the street too close', () => {

	const shop = ( e, n, margin ) => Math.abs( e ) < 3 + margin, [ one ] = plan( [ box( - 30, 10, 60, 25 ) ], { shop } );
	assert.ok( Math.abs( one.at[ 0 ] ) > 3 + SORTS.office.wide / 2 );
	assert.equal( plan( [ box( - 30, 10, 60, 25 ) ], { shop: () => true } ).length, 0 );
	assert.equal( plan( [ box( - 30, 10, 60, 25 ) ], { lie: e => e * 0.2 } ).length, 0 );
	assert.equal( plan( [ box( - 30, 6, 60, 25 ) ] ).length, 0 );
	assert.equal( plan( [ box( - 30, 10, 60, 25 ) ], { free: ( e, n ) => n < 8 } ).length, 0 );

} );

test( 'a tower and what it stands on have one between them, the tower', () => {

	const list = plan( [ box( - 20, 10, 40, 30, { high: 12, area: 1200 } ), box( - 10, 10.5, 20, 20, { style: 'point_tower' } ), null ] );
	assert.deepEqual( list.map( one => one.kind ), [ 'flats' ] );

} );

test( 'the doorstep and the path are kept clear', () => {

	const on = groundsTest( doorsteps( plan( [ box( - 20, 16, 40, 25 ) ] ) ) );
	assert.ok( on( 0, 15 ) && on( 5, 14 ) && on( 0, 7 ) );
	assert.ok( ! on( 5, 9 ) && ! on( 9, 15 ) );
	assert.equal( groundsTest( doorsteps( [] ) ), null );

} );

test( 'the shapes are light, and each place gets its glass, its shell and a path', () => {

	for ( const [ kind, { near, far } ] of Object.entries( entryShapes() ) ) { assert.ok( near.triangles < 1400, `${ kind } ${ near.triangles }` ); assert.ok( far.triangles < 260, `${ kind } ${ far.triangles }` ); }
	const made = run( entryParts( plan( [ box( - 20, 16, 40, 25 ), box( 60, 16, 40, 25, { style: 'point_tower' } ) ] ), () => 0 ) );
	assert.deepEqual( made.count, { office: 1, flats: 1, walk: 0 } );
	assert.equal( made.paving.length, 2 );
	made.update( { x: 0, y: 2, z: 0, distanceToSquared: () => 0 } );
	assert.ok( made.group.children.length >= 5 );
	assert.equal( run( entryParts( [], () => 0 ) ), null );

} );
