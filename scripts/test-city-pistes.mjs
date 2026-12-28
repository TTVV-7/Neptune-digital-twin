// Ski runs: node scripts/test-city-pistes.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { markersOf, outside, planPistes, skiing } from '../src/drive-app/city/pistes-plan.js';

const run = ( points, tags = {}, type = 2 ) => [ type, points, { class: 'downhill', source_tags: JSON.stringify( { 'piste:type': 'downhill', ...tags } ) } ];

test( 'runs by how hard they are, fields where the map has the outline, and wild ones left alone', () => {

	const { runs, fields } = planPistes( [
		run( [ [ 0, 0 ], [ 0, 100 ] ], { 'piste:difficulty': 'intermediate' } ), run( [ [ 0, 0 ], [ 0, 100 ] ], { 'piste:difficulty': 'freeride' } ), run( [ [ 0, 0 ], [ 0, 100 ] ], { gladed: 'yes' } ),
		run( [ [ 0, 0 ], [ 50, 0 ], [ 50, 50 ], [ 0, 0 ] ], { area: 'yes' } ), run( [ [ 0, 0 ], [ 50, 0 ], [ 50, 50 ] ], {}, 3 ), run( [ [ 0, 0 ], [ 0, 100 ] ], { highway: 'track' } ),
		[ 2, [ [ 0, 0 ], [ 9, 9 ] ], { class: 'nordic' } ],
	] );
	assert.equal( runs.length, 2 );
	assert.equal( runs[ 0 ].level, 2 );
	assert.ok( runs[ 1 ].wide < runs[ 0 ].wide );
	assert.equal( fields.length, 2 );

} );
test( 'markers stand at the edges of a run, both sides, none out on another', () => {

	const { runs } = planPistes( [ run( [ [ 0, 0 ], [ 0, 400 ] ], { 'piste:difficulty': 'advanced' } ), run( [ [ - 100, 200 ], [ 100, 200 ] ] ) ] ), marks = markersOf( runs );
	const all = Array.from( { length: marks.length / 4 }, ( _, i ) => marks.slice( i * 4, i * 4 + 4 ) ), first = all.filter( m => m[ 3 ] === 3 );
	assert.ok( first.length >= 8 );
	assert.ok( first.some( m => m[ 0 ] > 0 ) && first.some( m => m[ 0 ] < 0 ) );
	for ( const [ x, y ] of all ) assert.ok( Math.abs( x ) / 10 >= 16 && Math.abs( y / 10 - 200 ) >= 16, `${ x },${ y }` );

} );
test( 'lifts run in winter, on either half of the world', () => {

	assert.ok( skiing( 50, new Date( 2026, 0, 15 ) ) && ! skiing( 50, new Date( 2026, 6, 15 ) ) );
	assert.ok( skiing( - 45, new Date( 2026, 6, 15 ) ) && ! skiing( - 45, new Date( 2026, 0, 15 ) ) );

} );
test( 'a summer trail stops at a run\'s edge and starts again past it', () => {

	const on = x => x > 40 && x < 80, { kept, cut } = outside( [ 0, 0, 1000, 0, 1500, 0 ], on );
	assert.ok( cut );
	assert.equal( kept.length, 2 );
	assert.ok( kept[ 0 ][ 0 ] === 0 && kept[ 0 ].at( - 2 ) >= 350 && kept[ 0 ].at( - 2 ) <= 400, `${ kept[ 0 ] }` );
	assert.ok( kept[ 1 ][ 0 ] >= 800 && kept[ 1 ][ 0 ] <= 850 && kept[ 1 ].at( - 2 ) === 1500, `${ kept[ 1 ] }` );
	assert.deepEqual( outside( [ 0, 0, 300, 0 ], on ), { kept: [ [ 0, 0, 300, 0 ] ], cut: false } );

} );
