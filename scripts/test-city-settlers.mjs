import test from 'node:test';
import assert from 'node:assert/strict';
import { planSettlers, RIM, settlerOf } from '../src/drive-app/city/settlers-plan.js';
import { settlerParts, settlerShapes } from '../src/drive-app/city/settlers.js';

const ring = ( x, y, r, n = 12 ) => Array.from( { length: n }, ( _, i ) => [ x + Math.cos( i / n * Math.PI * 2 ) * r, y + Math.sin( i / n * Math.PI * 2 ) * r ] );
const box = ( x, y, l, s, a = 0 ) => [ [ - l, - s ], [ l, - s ], [ l, s ], [ - l, s ] ].map( ( [ u, v ] ) => [ x + u * Math.cos( a ) - v * Math.sin( a ), y + u * Math.sin( a ) + v * Math.cos( a ) ] );

test( 'a round water is a round tank, a long one a long tank, and a lagoon neither', () => {

	const round = settlerOf( ring( 100, 50, 20 ) );
	assert.deepEqual( round.slice( 0, 2 ), [ 1000, 500 ] );
	assert.ok( round.length === 3 && Math.abs( round[ 2 ] - 200 ) < 6 );
	const long = settlerOf( box( 10, 20, 40, 15, Math.PI / 2 ) );
	assert.deepEqual( long.slice( 0, 4 ), [ 100, 200, 400, 150 ] );
	assert.ok( Math.abs( Math.sin( long[ 4 ] / 100 ) ) < 0.02, 'its length runs north' );
	assert.equal( settlerOf( ring( 0, 0, 60 ) ), null );
	assert.equal( settlerOf( box( 0, 0, 120, 70 ) ), null );
	assert.equal( settlerOf( [ [ 0, 0 ], [ 50, 0 ], [ 50, 10 ], [ 10, 10 ], [ 10, 60 ], [ 0, 60 ] ] ), null, 'an L' );

} );

test( 'its rim is over the highest ground round it, its lanes fill it, and none stands on a hillside', () => {

	const plan = planSettlers( [ [ 0, 0, 200 ], [ 1000, 0, 400, 140, 0 ] ], { at: ( e, n ) => n * 0.02 + 3 } );
	assert.ok( Math.abs( plan.round[ 0 ].rim - ( 3.4 + RIM ) ) < 0.01 );
	assert.equal( plan.long[ 0 ].cells.length, 4 * 6 );
	assert.ok( plan.long[ 0 ].cells.every( c => Math.abs( c.at[ 0 ] - 100 ) < 14 && Math.abs( c.at[ 1 ] ) < 40 ) );
	assert.ok( plan.long[ 0 ].stirred );
	assert.equal( planSettlers( [ [ 0, 0, 200 ] ], { at: e => e * 0.3 } ).round.length, 0 );
	assert.equal( planSettlers( [ [ 0, 0, 200 ] ], { clear: () => false } ).round.length, 0 );

} );

test( 'they are drawn with water in them, and walls a car stops at that do not show', () => {

	const parts = settlerParts( planSettlers( [ [ 0, 0, 200 ], [ 1000, 0, 400, 140, 0 ] ] ) );
	let one; do one = parts.next(); while ( ! one.done );
	const { group, solid, count } = one.value;
	assert.deepEqual( count, { round: 1, long: 1 } );
	assert.ok( group.children.some( m => m.name === 'sewage works water' && m.geometry.attributes.position.count > 90 ) );
	assert.ok( solid.children.every( m => ! m.visible ) );
	assert.equal( settlerParts( { round: [], long: [] } ).next().value, null );
	for ( const [ kind, { triangles, far } ] of Object.entries( settlerShapes() ) ) assert.ok( triangles < 2600 && far.attributes.position.count / 3 < 1100, `${ kind } ${ triangles } ${ far.attributes.position.count / 3 }` );

} );
