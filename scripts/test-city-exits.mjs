import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destinationsOf, planExits } from '../src/drive-app/city/exits-plan.js';
import { signStyle } from '../src/drive-app/city/exit-signs.js';

// A highway driven east along y = 0 (two lanes' worth of its own carriageway), its exit at x = 0 going off to the right.
const road = ( line, p ) => [ 2, line, { subtype: 'road', ...p } ];
const main = road( [ [ - 300, 0 ], [ 0, 0 ], [ 300, 0 ] ], { id: 'main', class: 'motorway', destinations: JSON.stringify( [ { to_segment_id: 'ramp', labels: [ { type: 'unknown', value: 'Lonsdale Avenue' }, { type: 'route_ref', value: 'BC 99' } ] } ] ) } );
const ramp = road( [ [ 0, 0 ], [ 60, - 8 ], [ 120, - 30 ] ], { id: 'ramp', class: 'motorway', road_flags: '[{"values":["is_link"]}]' } );
const junction = [ 1, [ 0, 0 ], { class: 'motorway_junction', source_tags: '{"highway":"motorway_junction","ref":"18"}' } ];
const built = [ [ [ - 3000, 0, 3000, 0 ], 14, 'major' ] ];

test( 'what a slip road goes to is read off the map', () => {

	assert.deepEqual( destinationsOf( [ main ] ).get( 'ramp' ), { names: [ 'Lonsdale Avenue' ], routes: [ 'BC 99' ] } );

} );

test( 'a sign stands before the exit, on the outer verge, facing the traffic', () => {

	const [ sign, ...more ] = planExits( [ main, ramp ], [ junction ], built );
	assert.equal( more.length, 0 );
	const [ x, y, turn, foot, reach, ref, names, routes ] = sign;
	assert.equal( x, - 700 );	// 70 m back
	assert.equal( y, - 79 );	// to the right of eastbound traffic: south, clear of the 14 m road
	assert.equal( turn, 157 );	// driven east
	assert.equal( foot, null );
	assert.equal( reach, 79 );
	assert.deepEqual( [ ref, names, routes ], [ '18', [ 'Lonsdale Avenue' ], [ 'BC 99' ] ] );

} );

test( 'on the left where they drive on the left; high up where the road is', () => {

	assert.equal( planExits( [ main, ramp ], [ junction ], built, { hand: - 1 } )[ 0 ][ 1 ], 79 );
	const up = [ [ [ - 3000, 0, 3000, 0 ], 14, 'major', [ 80, 80 ] ] ];
	assert.equal( planExits( [ main, ramp ], [ junction ], up, { free: () => false } )[ 0 ][ 3 ], 80 );

} );

test( 'no sign for a way on, for a post in a building, or with nothing to say', () => {

	const on = road( [ [ - 120, - 30 ], [ - 60, - 8 ], [ 0, 0 ] ], { id: 'on', class: 'motorway', road_flags: '[{"values":["is_link"]}]' } );
	assert.deepEqual( planExits( [ main, on ], [ junction ], built ), [] );
	assert.deepEqual( planExits( [ main, ramp ], [ junction ], built, { free: () => false } ), [] );
	const bare = road( main[ 1 ], { id: 'main', class: 'motorway' } );
	assert.deepEqual( planExits( [ bare, ramp ], [ [ 1, [ 0, 0 ], { class: 'motorway_junction' } ] ], built ), [] );

} );

test( 'green boards in the Americas, blue in most of Europe', () => {

	assert.deepEqual( signStyle( [ 49.3, - 123.1 ] ), { colour: '#0d6b45', word: 'EXIT ' } );
	assert.equal( signStyle( [ 48.1, 11.5 ] ).colour, '#14569e' );
	assert.equal( signStyle( [ 51.5, - 0.1 ] ).word, 'J' );
	assert.equal( signStyle( [ 47.4, 8.5 ] ).colour, '#0d6b45' );

} );
