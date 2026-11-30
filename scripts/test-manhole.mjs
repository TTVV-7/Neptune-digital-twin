// npm run test:manhole: the manhole design (src/manhole-design.js) in Node, no browser. The types'
// sizes from the library; the levels (rim from the ground or a fixed level, invert, bottom, the pit's
// floor); the pit round it, dug like any pit (planExcavation); saved without the type's defaults and
// labelled by type; how far its wall is along a direction; which structure a trench end snaps to;
// and its flags.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as M from '../src/manhole-design.js';
import { outlines, planExcavation } from '../src/excavation-design.js';

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;

test( 'types: the library\'s sizes, outside = inside + 2 walls', () => {

	const manhole = M.structureSize( M.normaliseManhole( { type: 'manhole' } ) );
	// civil-pieces.js's manhole: 29 in outside radius.
	assert.ok( near( manhole.outside[ 0 ], 2 * 29 * 0.0254, 1e-9 ) );
	assert.ok( near( manhole.outside[ 0 ], 1.473, 0.001 ) && manhole.round );
	// utility-plant.js's vault: 8 × 12 ft inside, 8 in walls, so 9 ft 4 in × 13 ft 4 in outside.
	const vault = M.structureSize( M.normaliseManhole( { type: 'vault' } ) );
	assert.deepEqual( vault.outside.map( v => Math.round( v * 100 ) / 100 ), [ 2.84, 4.06 ] );
	// Rim to the bottom of the base: depth, sump and base.
	assert.ok( near( manhole.height, 2.6, 1e-9 ) );
	assert.ok( near( M.structureSize( M.normaliseManhole( { type: 'catch-basin' } ) ).height, 1.65, 1e-9 ) );
	assert.deepEqual( Object.values( M.TYPE_OPTIONS ), [ 'manhole', 'catch-basin', 'vault', 'handhole' ] );

} );

test( 'levels: rim from the ground or a level, invert, bottom, pit floor', () => {

	const mh = M.manholeLevels( M.normaliseManhole( { type: 'manhole' } ), 10 );
	assert.deepEqual( Object.fromEntries( Object.entries( mh ).map( ( [ k, v ] ) => [ k, Math.round( v * 1000 ) / 1000 ] ) ), { rim: 10, invert: 7.6, bottom: 7.4, pitFloor: 7.25, ground: 10 } );
	const cb = M.manholeLevels( M.normaliseManhole( { type: 'catch-basin' } ), 10 );
	assert.ok( near( cb.invert, 8.8, 1e-9 ) && near( cb.bottom, 8.35, 1e-9 ) );
	// A fixed rim: the ground no longer sets it, but is kept.
	const fixed = M.manholeLevels( M.normaliseManhole( { rimBy: 'level', rimLevel: 12 } ), 10 );
	assert.ok( near( fixed.rim, 12, 1e-9 ) && near( fixed.invert, 9.6, 1e-9 ) && fixed.ground === 10 );
	// Switched to a fixed level with none typed in yet: the ground.
	assert.equal( M.manholeLevels( M.normaliseManhole( { rimBy: 'level' } ), 10 ).rim, 10 );
	// A pipe coming in with a drop.
	assert.ok( near( M.connectionInvert( fixed, 0.3 ), 9.9, 1e-9 ) );
	assert.ok( near( M.connectionInvert( fixed, - 1 ), 9.6, 1e-9 ) );

} );

test( 'its pit: excavation params round the structure, dug like any pit', () => {

	const params = M.normaliseManhole( M.newManholeParams( 'manhole', 'MH1' ) );
	const pit = M.manholePit( params, 10 );
	assert.ok( near( pit.width, 2.673, 0.001 ) && near( pit.length, 2.673, 0.001 ) );
	assert.ok( near( pit.depth, 2.75, 1e-9 ) );
	assert.equal( pit.outline, 'floor' );
	const design = planExcavation( pit );
	assert.ok( near( design.geom.depth, 2.75, 1e-9 ) );
	const { width: w, length: l } = outlines( design.geom ).floorSize;
	assert.ok( near( w, 2.673, 0.001 ) && near( l, 2.673, 0.001 ), `${ w } × ${ l }` );
	// A fixed rim above the ground: the pit is dug from the ground, that much less deep.
	assert.ok( near( M.manholePit( { ...params, rimBy: 'level', rimLevel: 10.5 }, 10 ).depth, 2.25, 1e-9 ) );
	// Benched sides go to the pit.
	assert.equal( M.manholePit( { ...params, method: 'bench' }, 10 ).method, 'bench' );

} );

test( 'saved without the type\'s defaults, and labels numbered by type', () => {

	assert.deepEqual( M.saveManhole( M.normaliseManhole( { type: 'catch-basin' } ) ), { type: 'catch-basin' } );
	assert.deepEqual( M.saveManhole( M.normaliseManhole( M.newManholeParams( 'manhole', 'MH3' ) ) ), { type: 'manhole', label: 'MH3', slopeBy: 'soil' } );
	// A catch basin's sump is its own default; a manhole's isn't 0.3.
	assert.deepEqual( M.saveManhole( M.normaliseManhole( { type: 'manhole', sump: 0.3, depth: 3.1 } ) ), { type: 'manhole', depth: 3.1, sump: 0.3 } );
	const every = { type: 'vault', label: 'VLT2', depth: 3, rimBy: 'level', rimLevel: 14.25, sump: 0.2, clearance: 0.9, method: 'bench', soil: 'B', slopeBy: 'soil', slope: 1.5, benchHeight: 1, benchWidth: 1 };
	assert.deepEqual( M.saveManhole( M.normaliseManhole( every ) ), every );
	// Clamped, and an unknown type is a manhole.
	assert.equal( M.normaliseManhole( { type: 'pit', depth: 50 } ).type, 'manhole' );
	assert.equal( M.normaliseManhole( { depth: 50 } ).depth, 12 );
	assert.equal( M.nextLabel( 'manhole', [] ), 'MH1' );
	assert.equal( M.nextLabel( 'manhole', [ 'MH1', 'MH4', 'CB7', '' ] ), 'MH5' );
	assert.equal( M.nextLabel( 'catch-basin', [ 'MH1', 'MH4', 'CB7' ] ), 'CB8' );
	assert.equal( M.nextLabel( 'vault', [ 'MH1' ] ), 'VLT1' );
	assert.equal( M.nextLabel( 'handhole', [] ), 'HH1' );

} );

test( 'reach: round, and a box at an angle', () => {

	const mh = M.normaliseManhole( {} );
	for ( const dir of [ [ 1, 0 ], [ 0, - 1 ], [ Math.SQRT1_2, Math.SQRT1_2 ] ] ) assert.ok( near( M.structureReach( mh, 30, dir ), 1.473 / 2, 0.001 ) );
	const vault = M.normaliseManhole( { type: 'vault' } );
	const [ w, l ] = M.structureSize( vault ).outside;
	// Facing north: east is across it, north along it.
	assert.ok( near( M.structureReach( vault, 0, [ 1, 0 ] ), w / 2, 1e-9 ) );
	assert.ok( near( M.structureReach( vault, 0, [ 0, 1 ] ), l / 2, 1e-9 ) );
	// Facing east: the other way round.
	assert.ok( near( M.structureReach( vault, 90, [ 1, 0 ] ), l / 2, 1e-9 ) );
	// Corner-ways: to the nearer side.
	const d = [ Math.SQRT1_2, Math.SQRT1_2 ];
	assert.ok( near( M.structureReach( vault, 0, d ), w / 2 / Math.SQRT1_2, 1e-9 ) );

} );

test( 'snapEnd: the nearest manhole within its reach, else none', () => {

	const list = [ { id: 'a', east: 0, north: 0, reach: 0.74 }, { id: 'b', east: 3, north: 0, reach: 0.74 } ];
	assert.equal( M.snapEnd( [ 0.5, 0.5 ], list ).id, 'a' );
	assert.equal( M.snapEnd( [ 1.6, 0 ], list ).id, 'b' );
	assert.equal( M.snapEnd( [ 0, 1.7 ], list ).id, 'a' );
	assert.equal( M.snapEnd( [ 0, 1.8 ], list ), null );
	assert.equal( M.snapEnd( [ 10, 10 ], [] ), null );

} );

test( 'flags: shallow for its type, a pipe above the rim or below the invert, none at it, a vertical pit', () => {

	const params = M.normaliseManhole( { depth: 1 } );
	const levels = M.manholeLevels( params, 10 );
	const flags = M.manholeFlags( params, levels, [ { name: 'Trench 1', invert: 9.05, crown: 10.2 }, { name: 'Trench 2', invert: 8.5, crown: 8.7 } ], { pitDepth: 1.35, vertical: true } );
	assert.deepEqual( flags.map( f => f.id ), [ 'shallow', 'above-Trench 1', 'below-Trench 2', 'vertical' ] );
	assert.match( flags[ 0 ].text, /^1 m to the invert, under the 1\.5 m/ );
	assert.deepEqual( M.manholeFlags( M.normaliseManhole( {} ), M.manholeLevels( M.normaliseManhole( {} ), 10 ), [ { name: 'T', invert: 7.6, crown: 7.81 } ], { pitDepth: 2.75 } ), [] );
	// Every pipe above the invert (a drop on the one out): it ponds. None joined: nothing to say.
	const normal = M.normaliseManhole( {} );
	const ponds = M.manholeFlags( normal, M.manholeLevels( normal, 10 ), [ { name: 'In', invert: 8.2, crown: 8.41 }, { name: 'Out', invert: 7.9, crown: 8.11 } ], { pitDepth: 2.75 } );
	assert.deepEqual( ponds.map( f => [ f.id, f.level ] ), [ [ 'ponds', 'warn' ] ] );
	assert.match( ponds[ 0 ].text, /^No pipe leaves at the invert \(7\.60\): the lowest is at 7\.90, so it ponds/ );
	assert.deepEqual( M.manholeFlags( normal, M.manholeLevels( normal, 10 ), [ { name: 'In', invert: 8.2, crown: 8.41 }, { name: 'Out', invert: 7.6, crown: 7.81 } ], { pitDepth: 2.75 } ), [] );
	assert.deepEqual( M.manholeFlags( normal, M.manholeLevels( normal, 10 ), [], { pitDepth: 2.75 } ), [] );

} );
