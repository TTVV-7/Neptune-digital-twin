import assert from 'node:assert/strict';
import test from 'node:test';
import { BAR, BOOM, BOOTH, HOOP, SWING, highOf, planCanopies, planGates } from '../src/drive-app/city/gates-plan.js';
import { buildGates } from '../src/drive-app/city/gates.js';

const lane = [ [ 0, -500, 0, 500 ], 5, 'service' ], street = [ [ 1000, -500, 1000, 500 ], 9, 'minor' ];
const roads = [ lane, street ], armEnd = ( [ , x, y, turn, long ] ) => [ x / 10 + Math.sin( turn / 100 ) * long / 10, y / 10 + Math.cos( turn / 100 ) * long / 10 ];

test( "a car park's boom gate stands at the lane's edge, its arm down across the whole of it", () => {

	for ( const hand of [ 1, -1 ] ) {

		const [ gate, ...more ] = planGates( [ [ 1, 0, 'lift_gate' ] ], roads, { hand } );
		assert.equal( more.length, 0 );
		assert.equal( gate[ 0 ], BOOM );
		assert.equal( gate[ 5 ], 0 );
		assert.ok( Math.sign( gate[ 1 ] ) === hand && Math.abs( gate[ 1 ] ) > 25 && Math.abs( gate[ 1 ] ) < 35, `the post's at ${ gate[ 1 ] / 10 } m` );
		const [ x, y ] = armEnd( gate );
		assert.ok( x * hand < - 2.3 && Math.abs( y ) < 0.2, `the arm ends at ${ x }, ${ y }` );

	}

} );

test( 'a street has one from either side, both up for the traffic', () => {

	const gates = planGates( [ [ 100, 10, 'lift_gate' ] ], roads );
	assert.equal( gates.length, 2 );
	assert.ok( gates.every( g => g[ 5 ] === 1 ) );
	assert.ok( gates[ 0 ][ 1 ] > 1045 && gates[ 1 ][ 1 ] < 955 );

} );

test( 'one for the way in and one for the way out share the lane, from either side', () => {

	for ( const line of [ [ 0, -500, 0, 500 ], [ 0, 500, 0, -500 ] ] ) {

		const gates = planGates( [ [ 0, 0, 'lift_gate' ], [ 0, 5, 'lift_gate' ], [ 0, 40, 'lift_gate' ] ], [ [ line, 5, 'service' ] ] );
		assert.equal( gates.length, 3 );
		assert.equal( Math.sign( gates[ 0 ][ 1 ] ), - Math.sign( gates[ 1 ][ 1 ] ) );
		assert.ok( gates[ 0 ][ 4 ] === 26 && gates[ 1 ][ 4 ] === 26 && gates[ 2 ][ 4 ] === 55 );

	}

} );

test( 'the same gate mapped twice is one, and one with no lane by it is none', () => {

	assert.equal( planGates( [ [ 0, 0, 'swing_gate' ], [ 1, 1, 'swing_gate' ], [ 40, 0, 'swing_gate' ], [ 0, 30, 'bollard' ] ], roads ).filter( g => g[ 0 ] === SWING ).length, 1 );

} );

test( "a toll booth's by the driver, or over the way where a house is", () => {

	const at = free => planGates( [ [ 0, 0, 'toll_booth' ] ], roads, { free } );
	assert.equal( at( () => true )[ 0 ][ 0 ], BOOTH );
	assert.ok( at( () => true )[ 0 ][ 1 ] < 0 );
	assert.ok( at( x => x > 0 )[ 0 ][ 1 ] > 0 );
	assert.equal( at( () => false ).length, 0 );

} );

test( 'they are drawn, each down arm at a bonnet\'s height and each raised one out of the way', () => {

	const { group, count } = buildGates( [ [ BOOM, 0, 0, 0, 50, 0 ], [ BOOM, 400, 0, 0, 50, 1 ], [ SWING, 800, 0, 157, 50, 0 ], [ BOOTH, 1200, 0, 0, 50, 1 ] ], () => 10 );
	assert.equal( count, 4 );
	const high = {};
	group.traverse( o => { if ( o.isInstancedMesh || o.isBatchedMesh ) { o.computeBoundingBox(); high[ `${ o.name }${ Object.keys( high ).length }` ] = o.boundingBox; } } );
	const boxes = Object.values( high );
	assert.ok( boxes.length >= 6, `${ boxes.length } sets` );
	assert.ok( Math.max( ...boxes.map( b => b.max.y ) ) > 15 && Math.min( ...boxes.map( b => b.min.y ) ) > 9 );
	assert.ok( boxes.some( b => b.min.y > 10.7 && b.max.y < 11.3 && b.max.z - b.min.z > 4.8 ), 'the arm that is down lies level' );

} );

test( "a car park's height bar goes right across its lane, as high as the map says", () => {

	const tags = maxheight => ( { source_tags: JSON.stringify( { maxheight } ) } );
	assert.equal( highOf( tags( '2.3' ) ), 2.3 );
	assert.ok( Math.abs( highOf( tags( "6'10\"" ) ) - 2.083 ) < 0.01 );
	assert.equal( highOf( {} ), 0 );
	const [ bar, ...more ] = planGates( [ [ 0, 0, 'height_restrictor', 2.3 ] ], roads );
	assert.equal( more.length, 0 );
	assert.deepEqual( [ bar[ 0 ], bar[ 5 ], Math.sign( bar[ 1 ] ), Math.sign( armEnd( bar )[ 0 ] ) ], [ BAR, 23, 1, - 1 ] );

} );

test( 'a path has two hoops a bike must weave between, a street none', () => {

	const path = [ [ [ 0, -500, 0, 500 ], 2.4, 'path' ] ], hoops = planGates( [ [ 0, 0, 'cycle_barrier' ] ], path );
	assert.equal( hoops.length, 2 );
	assert.ok( hoops.every( h => h[ 0 ] === HOOP ) && Math.abs( hoops[ 0 ][ 2 ] - hoops[ 1 ][ 2 ] ) >= 15 && Math.sign( hoops[ 0 ][ 1 ] ) !== Math.sign( hoops[ 1 ][ 1 ] ) );
	assert.equal( planGates( [ [ 100, 0, 'cycle_barrier' ] ], roads ).length, 0 );
	assert.ok( buildGates( [ ...hoops, ...planGates( [ [ 0, 0, 'height_restrictor', 2.3 ] ], roads ) ], () => 0 ).group.children.length > 3 );

} );

test( 'no gate post stands out on the street next to its own', () => {

	// (Two mouths of one tunnel, half over each other: a post on the outside only.)
	const halves = [ [ [ 0, -500, 0, 500 ], 9, 'minor' ], [ [ 60, -500, 60, 500 ], 9, 'minor' ] ], posts = planGates( [ [ 0, 0, 'lift_gate' ], [ 6, 0.5, 'lift_gate' ] ], halves );
	assert.equal( posts.length, 2 );
	assert.deepEqual( posts.map( p => Math.round( p[ 1 ] / 10 ) ).sort( ( a, b ) => a - b ), [ -5, 11 ] );

} );

test( 'a row of booths has a canopy over it, two or a scattered few have none', () => {

	const row = Array.from( { length: 6 }, ( _, i ) => [ BOOTH, i * 52, i * 6, Math.round( Math.PI / 2 * 100 ), 40, 1 ] );
	const [ roof, ...more ] = planCanopies( [ ...row, [ BOOTH, 900, 900, 0, 40, 1 ], [ BOOTH, 905, 940, 0, 40, 1 ] ] );
	assert.equal( more.length, 0 );
	assert.equal( roof.booths.length, 6 );
	assert.ok( Math.abs( roof.long - 9 - 26.2 ) < 0.3 && Math.abs( roof.e - 13 ) < 0.01 );

} );

test( 'booths side by side stand between their lanes, one to a lane, though the streets as drawn leave no room', () => {

	const lanes = Array.from( { length: 5 }, ( _, i ) => [ [ i * 50, - 600, i * 50, 600 ], 6, 'minor' ] );
	const list = planGates( lanes.map( ( [ line ] ) => [ line[ 0 ] / 10, 0, 'border_control' ] ), lanes, { free: () => false } );
	assert.deepEqual( list.map( g => [ g[ 0 ], g[ 1 ], g[ 2 ], g[ 5 ] ] ), lanes.map( ( [ line ] ) => [ BOOTH, line[ 0 ] - 25, 0, 2 ] ) );
	assert.equal( planCanopies( list ).length, 1 );
	assert.equal( planCanopies( list.map( g => [ ...g, 1 ] ) ).length, 0 );

} );
