import test from 'node:test';
import assert from 'node:assert/strict';
import { HEAP, LOADER, PLANT, planQuarries, quarryOf, quarryTest, ROOM, TRUCK } from '../src/drive-app/city/quarry-plan.js';
import { quarryParts, quarryShapes } from '../src/drive-app/city/quarry.js';

const box = ( x, y, w, h ) => [ [ x - w, y - h ], [ x + w, y - h ], [ x + w, y + h ], [ x - w, y + h ] ];
const done = parts => { let one; do one = parts.next(); while ( ! one.done ); return one.value; };
const of = ( list, what ) => list.filter( q => q[ 3 ] === what );

test( 'a quarry is told from other ground and from one long shut, and by what it digs', () => {

	assert.equal( quarryOf( { class: 'quarry' } ), 'stone' );
	assert.equal( quarryOf( { class: 'quarry', '@name': 'Allard Sand and Gravel' } ), 'sand' );
	assert.equal( quarryOf( { class: 'quarry', '@name': 'Waukesha Lime & Stone' } ), 'pale' );
	assert.equal( quarryOf( { class: 'quarry', source_tags: '{"resource":"basalt"}' } ), 'dark' );
	assert.equal( quarryOf( { class: 'quarry', source_tags: '{"resource":"peat"}' } ), null );
	assert.equal( quarryOf( { class: 'quarry', '@name': 'Old Mill Quarry (disused)' } ), null );
	assert.equal( quarryOf( { class: 'industrial', '@name': 'Gravel yard' } ), null );

} );

test( 'a pit has one plant on its levellest floor with heaps round it, and nothing on top of anything', () => {

	// (Level only in the east.)
	const list = planQuarries( [ { ring: box( 0, 0, 220, 180 ), kind: 'sand' } ], { lie: x => Math.max( 0, 40 - x ) * 0.6 } );
	assert.equal( of( list, PLANT ).length, 1 );
	assert.ok( of( list, PLANT )[ 0 ][ 0 ] > 400 );
	assert.ok( of( list, HEAP ).length >= 5 && of( list, HEAP ).length <= 11, `${ of( list, HEAP ).length }` );
	assert.ok( of( list, TRUCK ).length + of( list, LOADER ).length >= 1 );
	for ( const a of list ) for ( const b of list ) if ( a !== b && ( a[ 3 ] === PLANT || a[ 3 ] === HEAP ) ) assert.ok( Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) / 10 > ( a[ 3 ] === PLANT ? ROOM[ PLANT ] + 3 : 13 ) );
	assert.ok( list.every( q => q[ 5 ] === 1 ) );

} );

test( 'none on a steep hillside, a scrap of ground, a street or past the edge; a very big one has two', () => {

	assert.equal( planQuarries( [ { ring: box( 0, 0, 200, 200 ), kind: 'stone' } ], { lie: x => x * 0.4 } ).length, 0 );
	assert.equal( planQuarries( [ { ring: box( 0, 0, 40, 40 ), kind: 'stone' } ] ).length, 0 );
	assert.equal( planQuarries( [ { ring: box( 0, 0, 200, 200 ), kind: 'stone' } ], { free: () => false } ).length, 0 );
	assert.ok( planQuarries( [ { ring: box( 300, 0, 400, 400 ), kind: 'stone' } ], { half: 400 } ).every( q => q[ 0 ] < 4000 ) );
	assert.equal( of( planQuarries( [ { ring: box( 0, 0, 500, 500 ), kind: 'stone' } ] ), PLANT ).length, 2 );

} );

test( 'they are drawn with something to stop a car, and light', () => {

	const list = [ [ 0, 0, 30, PLANT, 5, 0 ], [ 600, 0, 0, HEAP, 7, 0 ], [ 600, 200, 0, TRUCK, 7, 0 ], [ 600, 400, 0, LOADER, 9, 0 ] ], { count, solid, group } = done( quarryParts( list, () => 3 ) );
	assert.deepEqual( count, { plants: 1, heaps: 1, trucks: 1, loaders: 1 } );
	assert.ok( solid.children[ 0 ].geometry.attributes.position.count > 0 && ! solid.children[ 0 ].visible );
	assert.ok( group.children.length <= 8 );
	assert.ok( done( quarryParts( list, e => e ) ) === null );
	assert.ok( done( quarryParts( [], () => 0 ) ) === null );
	for ( const [ kind, { near, far } ] of Object.entries( quarryShapes() ) ) { const most = kind === 'plant' ? 3200 : 700; assert.ok( near.userData.triangles < most && far.userData.triangles < near.userData.triangles, `${ kind } ${ near.userData.triangles } ${ far.userData.triangles }` ); assert.ok( near.attributes.position.array.every( Number.isFinite ) ); }
	const on = quarryTest( list );
	assert.ok( on( 20, 20 ) && on( 65, 3 ) && ! on( 60, 70 ) && quarryTest( null ) === null );

} );
