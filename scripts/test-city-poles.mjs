import test from 'node:test';
import assert from 'node:assert/strict';
import { CONCRETE, STEEL, TIMBER, WOOD, planPoles, poleOf, throughPoles } from '../src/drive-app/city/poles-plan.js';
import { buildPoles } from '../src/drive-app/city/poles.js';
import { SMASH } from '../src/drive-app/city/smash.js';

const tags = t => ( { source_tags: JSON.stringify( t ) } ), pole = ( x, y, t = {}, c = 'power_pole' ) => [ 1, [ x, y ], { class: c, ...tags( t ) } ], line = ( ...q ) => [ 2, q, { class: 'minor_line' } ];
const listOf = plan => Array.from( { length: plan.poles.length / 4 }, ( _, i ) => plan.poles.slice( i * 4, i * 4 + 4 ) );

test( 'a pole is of what the map says, a street lamp is none', () => {

	assert.equal( poleOf( { class: 'power_pole', ...tags( { material: 'wood' } ) }, { crossed: true } ), TIMBER );
	assert.equal( poleOf( { class: 'power_pole', ...tags( { material: 'wood' } ) } ), WOOD );
	assert.equal( poleOf( { class: 'utility_pole', ...tags( { material: 'steel' } ) } ), STEEL );
	assert.equal( poleOf( { class: 'power_pole' } ), CONCRETE );
	assert.equal( poleOf( { class: 'utility_pole', ...tags( { utility: 'street_lighting' } ) } ), null );
	assert.equal( poleOf( { class: 'power_tower' } ), null );

} );

test( 'a line runs through the poles it passes, and ends at the last', () => {

	const poles = [ [ 0, 0 ], [ 40, 0.6 ], [ 80, 0 ] ];
	assert.deepEqual( throughPoles( [ [ - 30, 0 ], [ 0, 0.5 ], [ 80, 0 ], [ 95, 9 ] ], poles ), [ [ 0, 0 ], [ 40, 0.6 ], [ 80, 0 ] ] );

} );

test( 'wires go from each pole to the next, once; a pole in the road steps off it; one in a house is left out', () => {

	const plan = planPoles( [ pole( 0, 0 ), pole( 40, 0 ), pole( 80, 0 ), pole( 300, 300 ), pole( 0, 200 ), pole( 0, 240 ), line( [ - 20, 0 ], [ 0, 0 ], [ 80, 0 ] ) ], { crossed: true, free: ( x, y ) => ! ( x < 41 && x > 39 && y < 0.5 && y > - 3 ) && x < 250 } ), all = listOf( plan );
	assert.equal( all.length, 5 );
	const stepped = all.find( q => Math.abs( q[ 0 ] - 400 ) < 30 );
	assert.ok( stepped[ 1 ] !== 0 );
	const pairs = Array.from( { length: plan.spans.length / 2 }, ( _, i ) => [ plan.spans[ i * 2 ], plan.spans[ i * 2 + 1 ] ].sort().join() );
	assert.equal( pairs.length, 3 );
	assert.equal( new Set( pairs ).size, 3 );
	// (Its arms square to the wires, which run east.)
	assert.ok( Math.abs( Math.abs( Math.sin( all[ 0 ][ 2 ] / 100 ) ) - 1 ) < 0.02 );
	assert.equal( planPoles( [ line( [ 0, 0 ], [ 50, 0 ] ) ] ), null );

} );

test( 'poles and wires are drawn, each to be hit as a power pole', () => {

	const built = buildPoles( planPoles( [ pole( 0, 0 ), pole( 40, 0 ), pole( 80, 0 ) ], { crossed: true } ), () => 5 ), names = built.group.children.map( o => o.name );
	assert.equal( built.count, 3 );
	const wires = built.group.children.find( o => o.name === 'street wires' );
	wires.geometry.computeBoundingBox();
	assert.ok( wires.geometry.boundingBox.min.y > 10.5 && wires.geometry.boundingBox.max.y < 15, names.join() );
	assert.ok( SMASH.pole );
	built.update( { x: 5000, z: 0 } );
	assert.ok( ! wires.visible );

} );
