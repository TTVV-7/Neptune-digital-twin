// npm run test:solids: solids (src/solid-design.js) on Manifold: extrusions in plan and in
// elevation, a revolve, a sweep round a bend, booleans of parts where they were placed, filleted
// and chamfered corners, rounded edges, typed profiles, and reshaped (the P panel's "made by").

import assert from 'node:assert/strict';
import { test } from 'node:test';
import Module from 'manifold-3d';
import { edgesOf, figuresOf, meshOf, normaliseSolid, parsePath, parseProfile, reshapeSolid, saveSolid, SolidError, withSolid } from '../src/solid-design.js';

const wasm = await Module();
wasm.setup();
const figures = params => withSolid( wasm, params, figuresOf );
const close = ( a, b, tol, what ) => assert.ok( Math.abs( a - b ) <= tol, `${ what }: ${ a } is not ${ b }` );

test( 'extrude: in plan up from 0; in elevation stood up and through the middle', () => {

	const plan = figures( { profile: [ [ 0, 0 ], [ 2, 0 ], [ 2, 1 ], [ 0, 1 ] ], height: 0.5 } );
	close( plan.volume, 1, 1e-9, 'plan volume' );
	assert.deepEqual( [ plan.min, plan.max ], [ [ 0, 0, 0 ], [ 2, 1, 0.5 ] ] );
	const elevation = figures( { plane: 'elevation', profile: [ [ 0, 0 ], [ 2, 0 ], [ 2, 1 ], [ 0, 1 ] ], height: 0.5 } );
	close( elevation.volume, 1, 1e-9, 'elevation volume' );
	assert.deepEqual( [ elevation.min, elevation.max ], [ [ 0, - 0.25, 0 ], [ 2, 0.25, 1 ] ] );
	// Drawn clockwise: the same solid.
	close( figures( { profile: [ [ 0, 0 ], [ 0, 1 ], [ 2, 1 ], [ 2, 0 ] ], height: 0.5 } ).volume, 1, 1e-9, 'clockwise' );

} );

test( 'fillets and chamfers: inside and outside corners, exact for chamfers', () => {

	const L = [ [ 0, 0 ], [ 2, 0 ], [ 2, 1 ], [ 1, 1 ], [ 1, 2 ], [ 0, 2 ] ];
	const d = 0.2;
	// 5 outside corners lose d²/2 each, the inside one gains d²/2.
	close( figures( { profile: L, height: 1, corner: 'chamfer', cornerSize: d } ).volume, 3 - 5 * d * d / 2 + d * d / 2, 1e-9, 'chamfered' );
	const quarter = d * d * ( 1 - Math.PI / 4 );
	close( figures( { profile: L, height: 1, corner: 'fillet', cornerSize: d } ).volume, 3 - 4 * quarter, 0.002, 'filleted' );
	assert.throws( () => figures( { profile: [ [ 0, 0 ], [ 0.1, 0 ], [ 0.1, 0.1 ], [ 0, 0.1 ] ], corner: 'fillet', cornerSize: 1 } ), SolidError );

} );

test( 'rounded edges keep the overall size', () => {

	const f = figures( { profile: [ [ 0, 0 ], [ 2, 0 ], [ 2, 1 ], [ 0, 1 ] ], height: 0.5, roundEdges: 0.05 } );
	f.size.forEach( ( v, i ) => close( v, [ 2, 1, 0.5 ][ i ], 1e-6, `size ${ i }` ) );
	assert.ok( f.volume < 1 && f.volume > 0.98, String( f.volume ) );

} );

test( 'revolve: a ring; refused across its axis', () => {

	close( figures( { shape: 'revolve', profile: [ [ 0.5, 0 ], [ 0.6, 0 ], [ 0.6, 1 ], [ 0.5, 1 ] ] } ).volume, Math.PI * ( 0.36 - 0.25 ), 0.002, 'ring' );
	close( figures( { shape: 'revolve', angle: 90, profile: [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ] } ).volume, Math.PI / 4, 0.003, 'quarter' );
	assert.throws( () => figures( { shape: 'revolve', profile: [ [ - 1, 0 ], [ 1, 0 ], [ 1, 1 ], [ - 1, 1 ] ] } ), SolidError );

} );

test( 'sweep: a curb round a right-angle bend, mitred', () => {

	const f = figures( { shape: 'sweep', profile: [ [ - 0.1, 0 ], [ 0.1, 0 ], [ 0.1, 0.3 ], [ - 0.1, 0.3 ] ], path: [ [ 0, 0, 0 ], [ 5, 0, 0 ], [ 5, 5, 0 ] ] } );
	close( f.volume, 0.06 * 10, 1e-6, 'volume' );
	close( f.min[ 2 ], 0, 1e-9, 'on its path' );
	close( f.max[ 2 ], 0.3, 1e-6, 'up' );
	// A sloped path: the profile square to it, so the same volume per metre along it.
	close( figures( { shape: 'sweep', profile: [ [ - 0.5, 0 ], [ 0.5, 0 ], [ 0.5, 1 ], [ - 0.5, 1 ] ], path: [ [ 0, 0, 0 ], [ 3, 0, 4 ] ] } ).volume, 5, 1e-6, 'sloped' );

} );

test( 'combine: parts where they were placed, turned; subtract, union, intersect', () => {

	const block = { params: { profile: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], height: 1 }, at: [ 0, 0, 0 ] };
	const core = { params: { shape: 'revolve', profile: [ [ 0, - 1 ], [ 0.25, - 1 ], [ 0.25, 2 ], [ 0, 2 ] ] }, at: [ 0.5, 0, 0 ] };
	close( figures( { shape: 'combine', op: 'subtract', parts: [ block, core ] } ).volume, 4 - Math.PI * 0.0625, 0.002, 'cored' );
	close( figures( { shape: 'combine', op: 'intersect', parts: [ block, core ] } ).volume, Math.PI * 0.0625, 0.002, 'overlap' );
	close( figures( { shape: 'combine', op: 'union', parts: [ block, { ...block, at: [ 1, 0, 0 ] } ] } ).volume, 6, 1e-9, 'joined' );
	// Heading 90: its own right (u) runs south, its front (v) east.
	const turned = figures( { shape: 'combine', op: 'union', parts: [ { params: { profile: [ [ 0, 0 ], [ 2, 0 ], [ 2, 0.1 ], [ 0, 0.1 ] ], height: 1 }, at: [ 10, 0, 0 ], heading: 90 } ] } );
	turned.min.forEach( ( v, i ) => close( v, [ 10, - 2, 0 ][ i ], 1e-9, `min ${ i }` ) );
	turned.max.forEach( ( v, i ) => close( v, [ 10.1, 0, 1 ][ i ], 1e-9, `max ${ i }` ) );

} );

test( 'shown: positions as a pivot\'s children (x = u, y = up, z = -v); sharp edges to snap to', () => {

	const { positions, index } = withSolid( wasm, { profile: [ [ 0, 0 ], [ 2, 0 ], [ 2, 1 ], [ 0, 1 ] ], height: 0.5 }, meshOf );
	assert.equal( index.length, 36 );
	const ys = [], zs = [];
	for ( let i = 0; i < positions.length; i += 3 ) {

		ys.push( positions[ i + 1 ] );
		zs.push( positions[ i + 2 ] );

	}

	assert.deepEqual( [ Math.min( ...ys ), Math.max( ...ys ), Math.min( ...zs ), Math.max( ...zs ) + 0 ], [ 0, 0.5, - 1, 0 ] );
	assert.equal( withSolid( wasm, { profile: [ [ 0, 0 ], [ 2, 0 ], [ 2, 1 ], [ 0, 1 ] ], height: 0.5 }, edgesOf ).length, 12 );

} );

test( 'typed profiles and paths; saved and loaded the same', () => {

	assert.deepEqual( parseProfile( '2 x 1', { shape: 'extrude' } ), [ [ - 1, - 0.5 ], [ 1, - 0.5 ], [ 1, 0.5 ], [ - 1, 0.5 ] ] );
	assert.deepEqual( parseProfile( '0.3 x 1', { shape: 'extrude', plane: 'elevation' } )[ 2 ], [ 0.15, 1 ] );
	assert.equal( parseProfile( '⌀0.6', { shape: 'extrude' } ).length, 48 );
	assert.deepEqual( parseProfile( '0, 0; 1, 0; 0, 1', {} ), [ [ 0, 0 ], [ 1, 0 ], [ 0, 1 ] ] );
	assert.equal( parseProfile( '0, 0; 1, 1', {} ), null );
	assert.equal( parseProfile( 'two by one', {} ), null );
	assert.deepEqual( parsePath( '0, 0; 5, 0, 1' ), [ [ 0, 0, 0 ], [ 5, 0, 1 ] ] );
	const params = { shape: 'combine', op: 'subtract', parts: [ { params: { profile: [ [ 0, 0 ], [ 1, 0 ], [ 0, 1 ] ], height: 2, corner: 'fillet', cornerSize: 0.01 }, at: [ 1, 2, 3 ], heading: 45 }, { params: { shape: 'sweep', profile: [ [ 0, 0 ], [ 1, 0 ], [ 0, 1 ] ], path: [ [ 0, 0, 0 ], [ 1, 1, 1 ] ] }, at: [ 0, 0, 0 ] } ] };
	assert.deepEqual( normaliseSolid( saveSolid( params ) ), normaliseSolid( params ) );
	assert.deepEqual( saveSolid( { profile: [ [ 0, 0 ], [ 1, 0 ], [ 0, 1 ] ] } ), { shape: 'extrude', profile: [ [ 0, 0 ], [ 1, 0 ], [ 0, 1 ] ], height: 1 } );

} );

test( 'reshaped (made by): the same box made another way, never broken', () => {

	const block = { profile: [ [ - 1, - 0.5 ], [ 1, - 0.5 ], [ 1, 0.5 ], [ - 1, 0.5 ] ], height: 1 };
	const box = figures( block );
	const as = shape => ( { ...block, ...reshapeSolid( block, shape, box ) } );
	const post = figures( as( 'revolve' ) );
	close( post.size[ 0 ], 2, 0.01, 'a post as wide as the block is long' );
	close( post.size[ 2 ], 1, 1e-9, 'as tall' );
	const bar = figures( as( 'sweep' ) );
	close( bar.volume, 2, 1e-9, 'a 1 x 1 bar swept 2 m' );
	assert.deepEqual( bar.size.map( v => Math.round( v * 1e6 ) / 1e6 ), [ 2, 1, 1 ] );
	const standing = figures( { ...block, ...reshapeSolid( block, 'extrude', box, 'elevation' ) } );
	close( standing.volume, 2, 1e-9, 'stood up, the same box' );
	assert.deepEqual( standing.size.map( v => Math.round( v * 1e6 ) / 1e6 ), [ 2, 1, 1 ] );
	// An L pushed up keeps its outline; from a revolve back to a block round it.
	const L = { profile: [ [ 0, 0 ], [ 2, 0 ], [ 2, 1 ], [ 1, 1 ], [ 1, 2 ], [ 0, 2 ] ], height: 1 };
	assert.deepEqual( reshapeSolid( L, 'extrude', figures( L ) ), { shape: 'extrude', plane: 'plan' } );
	const round = as( 'revolve' );
	close( figures( { ...round, ...reshapeSolid( round, 'extrude', post ) } ).volume, 2 * 2 * 1, 0.01, 'a block round the post' );
	assert.deepEqual( reshapeSolid( { shape: 'combine', parts: [] }, 'revolve', box ), {} );

} );
