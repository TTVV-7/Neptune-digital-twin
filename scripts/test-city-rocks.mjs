import assert from 'node:assert/strict';
import test from 'node:test';
import { planRocks, rockOf } from '../src/drive-app/city/rocks-plan.js';
import { rockParts, rockShapes } from '../src/drive-app/city/rocks.js';
import { seaDistance } from '../src/drive-app/city/shore.js';

const run = steps => { let r; while ( ! ( r = steps.next() ).done ); return r.value; };
// 600 m across: sea to the west, a park along the north of the shore, a town along the south of it, and bare rock in the east.
const names = [ 'land', 'sea', 'green', 'sand', 'lake', 'rock' ], columns = 61, rows = 61, spacing = 10;
const kinds = Uint8Array.from( { length: columns * rows }, ( _, i ) => { const c = i % columns, r = Math.floor( i / columns ); return c < 20 ? 1 : c > 50 ? 5 : r < 30 ? 2 : 0; } );
const ground = { kinds, kinds_names: names, columns, rows, spacing, west: - 300, north: 300, heights: Float32Array.from( kinds, k => k === 1 ? - 6 : 2 ) }, sea = seaDistance( ground );

test( 'boulders along the wild shore, none along the town, and ledges on bare rock', () => {

	const list = planRocks( ground, { sea, half: 300, lie: () => 1 } ), wet = list.filter( one => one.wet ), dry = list.filter( one => ! one.wet );
	assert.ok( wet.length > 25 && dry.length > 120, `${ wet.length } ${ dry.length }` );
	for ( const { at: [ x, y ] } of wet ) assert.ok( Math.abs( x + 105 ) < 12 && y > - 15, `${ x },${ y }` );
	for ( const { at: [ x ] } of dry ) assert.ok( x > 195 );
	assert.deepEqual( new Set( dry.map( one => one.kind ) ), new Set( [ 'ledge', 'boulder', 'stones' ] ) );
	assert.equal( planRocks( ground, { sea, free: () => false } ).length, 0 );
	assert.equal( planRocks( ground, { sea, half: 300, most: 50 } ).length, 50 );

} );

test( 'each country has its own stone', () => {

	assert.notEqual( rockOf( 49.33, - 123.26 )[ 0 ], rockOf( 21.3, - 157.8 )[ 0 ] );
	assert.ok( rockOf( 49.33, - 123.26 )[ 1 ] && ! rockOf( 36.1, - 112.1 )[ 1 ] );

} );

test( 'they are light, in few pieces, and the big ones are solid', () => {

	const shapes = rockShapes(), made = run( rockParts( planRocks( ground, { sea, half: 300, lie: () => 1 } ), rockOf( 49, - 123 ) ) );
	for ( const [ name, { triangles: [ near, far ] } ] of Object.entries( shapes ) ) assert.ok( near < 500 && far < 190, `${ name } ${ near } ${ far }` );
	assert.ok( made.group.children.length <= 8 && made.solid.children.length === 1 && ! made.solid.children[ 0 ].visible );
	assert.equal( run( rockParts( [], rockOf( 0, 0 ) ) ), null );

} );
