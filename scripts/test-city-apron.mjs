import test from 'node:test';
import assert from 'node:assert/strict';
import { apronSlabs, ashore } from '../src/drive-app/city/apron.js';

// Land west of east = 25, sea east of it: a point every 10 m, five each way.
const columns = 5, rows = 5, spacing = 10;
const at = ( r, c ) => r * columns + c;
const kinds = new Uint8Array( columns * rows ), heights = new Float32Array( columns * rows ).fill( 0.8 );
for ( let r = 0; r < rows; r ++ ) for ( let c = 3; c < columns; c ++ ) { kinds[ at( r, c ) ] = 1; heights[ at( r, c ) ] = - 4; }
const ground = { columns, rows, spacing, west: 0, north: 40, kinds, heights, kinds_names: [ 'land', 'sea', 'green', 'sand', 'lake' ] };
const port = [ [ 0, 0 ], [ 22, 0 ], [ 22, 40 ], [ 0, 40 ] ].map( ( [ x, y ] ) => ( { x, y } ) );

test( 'the concrete reaches the water and stops there', () => {

	const slabs = apronSlabs( port, ground );
	const all = slabs.flatMap( s => s.corners );
	const east = Math.max( ...all.map( c => c[ 0 ] ) );
	assert.ok( east > 22 && east < 30, `to the shore, ${ east }` );
	// (Level with the ground the whole way: nothing let down under it.)
	assert.ok( all.every( c => c[ 1 ] >= 0.78 ) );

} );

test( 'none where it should be left', () => {

	assert.equal( apronSlabs( port, ground, () => true ).length, 0 );

} );

test( 'a triangle is cut to what is on land', () => {

	const [ a, b, c ] = [ [ 0, 1, 0, - 1 ], [ 10, 1, 0, 1 ], [ 0, 1, 10, - 1 ] ];
	assert.equal( ashore( [ a, b, c ] ).length, 4 );
	assert.equal( ashore( [ b, b, b ] ).length, 0 );
	assert.ok( ashore( [ a, b, c ] ).every( p => p[ 0 ] <= 5 ) );

} );
