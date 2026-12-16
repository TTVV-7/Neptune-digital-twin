// npm run test:step-export: STEP files of solids (src/step-export.js): flat faces whole (a cut
// block's top one face with its hole), every face's loop closed, millimetres or inches, the survey
// grid's placing. (Read back by OpenCascade when written: a valid solid, its volume the same.)

import assert from 'node:assert/strict';
import { test } from 'node:test';
import Module from 'manifold-3d';
import { withSolid } from '../src/solid-design.js';
import { facesOf, stepOf } from '../src/step-export.js';

const wasm = await Module();
wasm.setup();
const box = { profile: [ [ 0, 0 ], [ 2, 0 ], [ 2, 1 ], [ 0, 1 ] ], height: 0.5 };
const cored = { shape: 'combine', op: 'subtract', parts: [ { params: { profile: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], height: 1 }, at: [ 0, 0, 0 ] }, { params: { shape: 'revolve', profile: [ [ 0, - 1 ], [ 0.25, - 1 ], [ 0.25, 2 ], [ 0, 2 ] ] }, at: [ 0, 0, 0 ] } ] };
const meshOf = params => withSolid( wasm, params, s => s.getMesh() );

test( 'a box: six faces of four corners each', () => {

	const faces = facesOf( meshOf( box ) );
	assert.equal( faces.length, 6 );
	for ( const face of faces ) assert.deepEqual( face.loops.map( l => l.length ), [ 4 ] );

} );

test( 'a cored block: its top one face, the hole an inner loop', () => {

	const faces = facesOf( meshOf( cored ) );
	const top = faces.find( f => f.normal[ 2 ] > 0.999 );
	assert.equal( top.loops.length, 2 );
	assert.equal( top.loops[ 0 ].length, 4, 'outer: the square' );
	assert.ok( top.loops[ 1 ].length >= 32, 'inner: the circle' );
	// 4 sides, top and bottom, and the bore's facets.
	assert.equal( faces.filter( f => Math.abs( f.normal[ 2 ] ) < 1e-6 ).length - 4, top.loops[ 1 ].length );

} );

test( 'the file: faceted B-reps in a product, in mm or inches, on the grid', () => {

	const text = stepOf( [ { name: 'Box', mesh: meshOf( box ) }, { name: 'Cored', mesh: meshOf( cored ) } ], { name: 'Test', date: '2026-12-15T00:00:00' } );
	assert.match( text, /^ISO-10303-21;\nHEADER;/ );
	assert.match( text, /FILE_SCHEMA\(\('AUTOMOTIVE_DESIGN/ );
	assert.equal( ( text.match( /=FACETED_BREP\(/g ) ?? [] ).length, 2 );
	assert.match( text, /FACETED_BREP_SHAPE_REPRESENTATION\('Test',\(#\d+,#\d+,#\d+\),#\d+\)/ );
	assert.match( text, /SI_UNIT\(\.MILLI\.,\.METRE\.\)/ );
	assert.match( text, /CARTESIAN_POINT\('',\(2000\.,1000\.,500\.\)\)/ );
	assert.ok( text.endsWith( 'END-ISO-10303-21;\n' ) );
	// Every reference is to an entity in the file.
	const ids = new Set( [ ...text.matchAll( /^#(\d+)=/gm ) ].map( m => m[ 1 ] ) );
	for ( const [ , id ] of text.matchAll( /#(\d+)(?!=)/g ) ) assert.ok( ids.has( id ), `#${ id }` );
	const inches = stepOf( [ { name: 'Box', mesh: meshOf( box ) } ], { units: 'in' } );
	assert.match( inches, /CONVERSION_BASED_UNIT\('INCH'/ );
	assert.match( inches, /CARTESIAN_POINT\('',\(78\.7401574803,39\.3700787402,19\.6850393701\)\)/ );
	const shifted = stepOf( [ { name: 'Box', mesh: meshOf( box ) } ], { at: ( x, y, z ) => [ x + 500000, y + 5000000, z ] } );
	assert.match( shifted, /CARTESIAN_POINT\('',\(500002000\.,5000001000\.,500\.\)\)/ );

} );
