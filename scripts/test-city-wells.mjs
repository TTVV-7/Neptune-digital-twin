import test from 'node:test';
import assert from 'node:assert/strict';
import { JACK, oilOf, planWells, TANKS, wellTest } from '../src/drive-app/city/wells-plan.js';
import { HEAD, PIN, PIVOT, TAIL, wellParts, wellShapes } from '../src/drive-app/city/wells.js';

const box = ( x, y, w, h ) => [ [ x - w, y - h ], [ x + w, y - h ], [ x + w, y + h ], [ x - w, y + h ] ];
const done = parts => { let one; do one = parts.next(); while ( ! one.done ); return one.value; };

test( 'an oil field and a well\'s site are told from a refinery and a gas plant', () => {

	assert.equal( oilOf( { '@name': 'Kern River Oil Field' } ), 'field' );
	assert.equal( oilOf( { source_tags: '{"industrial":"wellsite","landuse":"industrial"}' } ), 'site' );
	assert.equal( oilOf( { source_tags: '{"industrial":"oil"}' } ), 'field' );
	assert.equal( oilOf( { '@name': 'Oilfield Refinery', source_tags: '{"industrial":"oil"}' } ), null );
	assert.equal( oilOf( { source_tags: '{"industrial":"wellsite","substance":"gas"}' } ), null );
	assert.equal( oilOf( { '@name': 'Port of Oakland' } ), null );

} );

test( 'a small site has one jack in its middle, a big one a row of them and its tanks, a field them all over', () => {

	const one = planWells( [ { ring: box( 50, 20, 25, 20 ), kind: 'site' } ] );
	assert.deepEqual( one.map( w => [ w[ 0 ], w[ 1 ], w[ 3 ] ] ), [ [ 500, 200, JACK ] ] );
	const row = planWells( [ { ring: box( 0, 0, 90, 45 ), kind: 'site' } ] );
	assert.equal( row.filter( w => w[ 3 ] === JACK ).length, 4 );
	assert.equal( row.filter( w => w[ 3 ] === TANKS ).length, 1 );
	assert.equal( new Set( row.filter( w => w[ 3 ] === JACK ).map( w => w[ 2 ] ) ).size, 1, 'all one way' );
	const field = planWells( [ { ring: box( 0, 0, 500, 500 ), kind: 'field' } ] );
	assert.ok( field.length > 60 && field.length < 130, `${ field.length }` );
	for ( const a of field ) for ( const b of field ) if ( a !== b ) assert.ok( Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) >= 318 );
	assert.ok( planWells( [ { ring: box( 0, 0, 500, 500 ), kind: 'field' } ], { free: x => x > 0 } ).every( w => w[ 0 ] > 0 ) );
	assert.ok( planWells( [ { ring: box( 0, 0, 5000, 5000 ), kind: 'field' } ] ).length <= 260 );

} );

test( 'they are drawn with something to stop a car, level, light, and never on a hillside', () => {

	const list = [ [ 0, 0, 0, JACK, 5 ], [ 600, 0, 100, TANKS, 7 ] ], { count, solid, group } = done( wellParts( list, () => 3 ) );
	assert.deepEqual( count, { jacks: 1, tanks: 1 } );
	assert.ok( solid.children[ 0 ].geometry.attributes.position.count > 0 && ! solid.children[ 0 ].visible );
	assert.ok( group.children.length <= 8 );
	assert.ok( done( wellParts( list, ( e, n ) => n * 0.5 ) ) === null );
	assert.ok( done( wellParts( [], () => 0 ) ) === null );
	for ( const { near, far } of Object.values( wellShapes() ) ) { assert.ok( near.userData.triangles < 620 && far.userData.triangles < near.userData.triangles, `${ near.userData.triangles }` ); }
	const on = wellTest( list );
	assert.ok( on( 3, 3 ) && on( 68, 3 ) && ! on( 30, 0 ) );

} );

test( 'every point of a jack knows what it does, and its arms stay as long all the way round', () => {

	const g = wellShapes().jack.near, moves = g.attributes.moves;
	assert.equal( moves.count, g.attributes.position.count );
	assert.deepEqual( [ ...new Set( Array.from( { length: moves.count }, ( _, i ) => moves.getX( i ) ) ) ].sort(), [ 0, 1, 2, 3, 4, 5 ] );
	// (As the shader has it: the pin goes round, the beam's tail follows it up and down.)
	const long = Array.from( { length: 24 }, ( _, k ) => { const a = k / 24 * Math.PI * 2, b = Math.asin( PIN * Math.sin( a ) / TAIL ), pin = [ 1.95 - PIN * Math.sin( a ), - 2.9 - PIN * Math.cos( a ) ], tail = [ PIVOT - 0.25 * Math.cos( b ) - TAIL * Math.sin( b ), - TAIL * Math.cos( b ) ]; return Math.hypot( pin[ 0 ] - tail[ 0 ], pin[ 1 ] - tail[ 1 ] ); } );
	assert.ok( Math.max( ...long ) - Math.min( ...long ) < 0.25, `${ Math.min( ...long ) } to ${ Math.max( ...long ) }` );
	assert.ok( HEAD * PIN / TAIL < 1.3 );

} );
