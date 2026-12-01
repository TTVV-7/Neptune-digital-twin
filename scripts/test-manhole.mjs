// npm run test:manhole: the manhole design (src/manhole-design.js) in Node, no browser. The types'
// sizes from the library; the levels (rim from the ground or a fixed level, invert, bottom, the pit's
// floor); the pit round it, dug like any pit (planExcavation); saved without the type's defaults and
// labelled by type; how far its wall is along a direction; which structure a trench end snaps to;
// its flags; and what its pit holds.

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
	// The pipe out above the invert (a drop on it): it ponds, whether the pipe in is higher still
	// or at the invert.
	const normal = M.normaliseManhole( {} );
	const at = M.manholeLevels( normal, 10 );
	const ponds = M.manholeFlags( normal, at, [ { name: 'In', invert: 8.2, crown: 8.41, out: false }, { name: 'Out', invert: 7.9, crown: 8.11, out: true } ], { pitDepth: 2.75 } );
	assert.deepEqual( ponds.map( f => [ f.id, f.level ] ), [ [ 'ponds-Out', 'warn' ] ] );
	assert.match( ponds[ 0 ].text, /^Out leaves at 7\.90, above the invert \(7\.60\), so it ponds 0\.3 m deep/ );
	const inAtInvert = M.manholeFlags( normal, at, [ { name: 'In', invert: 7.6, crown: 7.81, out: false }, { name: 'Out', invert: 7.9, crown: 8.11, out: true } ], { pitDepth: 2.75 } );
	assert.deepEqual( inAtInvert.map( f => f.id ), [ 'ponds-Out' ] );
	// The pipe out at the invert, the pipe in 0.6 m up: nothing to say.
	assert.deepEqual( M.manholeFlags( normal, at, [ { name: 'In', invert: 8.2, crown: 8.41, out: false }, { name: 'Out', invert: 7.6, crown: 7.81, out: true } ], { pitDepth: 2.75 } ), [] );
	// One pipe only, in or out, at the invert: nothing.
	assert.deepEqual( M.manholeFlags( normal, at, [ { name: 'Out', invert: 7.6, crown: 7.81, out: true } ], { pitDepth: 2.75 } ), [] );
	assert.deepEqual( M.manholeFlags( normal, M.manholeLevels( normal, 10 ), [], { pitDepth: 2.75 } ), [] );

} );

test( 'notes: a bigger pipe out (match crowns), no fall across it, a drop over 0.6 m', () => {

	const params = M.normaliseManhole( {} );
	const levels = M.manholeLevels( params, 0 );
	const notes = connections => M.manholeFlags( params, levels, connections, { pitDepth: 2.75 } ).map( f => [ f.id, f.level ] );
	// 6 in in, 12 in out, both at -2.40: the crown out 0.15 m above the crown in.
	const flags = M.manholeFlags( params, levels, [ { name: 'In', invert: - 2.4, crown: - 2.4 + 0.168, out: false }, { name: 'Out', invert: - 2.4, crown: - 2.4 + 0.318, out: true } ], { pitDepth: 2.75 } );
	assert.deepEqual( flags.map( f => [ f.id, f.level, f.source ] ), [ [ 'crowns-Out', 'note', 'Tool check: levels' ] ] );
	assert.match( flags[ 0 ].text, /^Out leaves with its crown at -2\.08, above In's coming in \(-2\.23\): match crowns, with a drop of 0\.15 m on In\.$/ );
	// The same size in and out, both at the invert: no fall.
	const fall = M.manholeFlags( params, levels, [ { name: 'In', invert: - 2.4, crown: - 2.19, out: false }, { name: 'Out', invert: - 2.4, crown: - 2.19, out: true } ], { pitDepth: 2.75 } );
	assert.deepEqual( fall.map( f => [ f.id, f.level ] ), [ [ 'fall-Out', 'note' ] ] );
	assert.match( fall[ 0 ].text, /^No fall across it: Out leaves at -2\.40, and In comes in at -2\.40\. Keep about 30 mm, with a drop of 0\.03 m on In\.$/ );
	// 30 mm of fall: nothing. Crowns matched: nothing.
	assert.deepEqual( notes( [ { name: 'In', invert: - 2.37, crown: - 2.16, out: false }, { name: 'Out', invert: - 2.4, crown: - 2.19, out: true } ] ), [] );
	assert.deepEqual( notes( [ { name: 'In', invert: - 2.25, crown: - 2.082, out: false }, { name: 'Out', invert: - 2.4, crown: - 2.082, out: true } ] ), [] );
	// Coming in 0.7 m up: a drop pipe. 0.6 m: not yet.
	const drop = M.manholeFlags( params, levels, [ { name: 'In', invert: - 1.7, crown: - 1.49, out: false }, { name: 'Out', invert: - 2.4, crown: - 2.19, out: true } ], { pitDepth: 2.75 } );
	assert.deepEqual( drop.map( f => [ f.id, f.level, f.source ] ), [ [ 'drop-In', 'note', 'Tool check: drops' ] ] );
	assert.match( drop[ 0 ].text, /^In comes in 0\.7 m above the invert: over 0\.6 m, it needs a drop pipe/ );
	assert.deepEqual( notes( [ { name: 'In', invert: - 1.8, crown: - 1.59, out: false }, { name: 'Out', invert: - 2.4, crown: - 2.19, out: true } ] ), [] );

} );

test( 'what its pit holds: the structure below the ground, the bedding, the backfill and the surplus', () => {

	const params = M.normaliseManhole( {} );
	const levels = M.manholeLevels( params, 10 );
	const size = M.structureSize( params );
	const pit = M.manholePit( params, 10 );
	const v = M.manholeVolumes( params, levels, 30 );
	// Round, 1.473 m across, 2.6 m rim to the bottom of its base, all of it below the ground.
	assert.ok( near( v.structure, Math.PI / 4 * size.outside[ 0 ] ** 2 * 2.6, 1e-9 ) );
	assert.ok( near( v.bedding, pit.width * pit.length * 0.15, 1e-9 ) );
	assert.ok( near( v.backfill, 30 - v.structure - v.bedding, 1e-9 ) );
	assert.ok( near( v.surplus, ( v.structure + v.bedding ) * 1.25, 1e-9 ) );
	// A rim 0.5 m above the ground: only what's below the ground takes the place of backfill.
	const raised = M.normaliseManhole( { rimBy: 'level', rimLevel: 10.5 } );
	assert.ok( near( M.manholeVolumes( raised, M.manholeLevels( raised, 10 ), 30 ).structure, Math.PI / 4 * size.outside[ 0 ] ** 2 * 2.1, 1e-9 ) );
	// A vault: its box. Backfill never under 0.
	const vault = M.normaliseManhole( { type: 'vault' } );
	const box = M.structureSize( vault );
	const vv = M.manholeVolumes( vault, M.manholeLevels( vault, 0 ), 1 );
	assert.ok( near( vv.structure, box.outside[ 0 ] * box.outside[ 1 ] * box.height, 1e-9 ) );
	assert.equal( vv.backfill, 0 );

} );

// --- shored pits -------------------------------------------------------------------------------------

// Manholes as they were saved before pits could be shored: every key a save could have had, as literal
// JSON, one per type.
const OLD_MANHOLES = [
	'{"type":"manhole","label":"MH1","slopeBy":"soil"}',
	'{"type":"catch-basin","label":"CB1","method":"bench","slopeBy":"soil","benchHeight":1,"benchWidth":1.2}',
	'{"type":"vault","label":"VLT2","depth":2.8,"rimBy":"level","rimLevel":12.35,"slopeBy":"soil"}',
	'{"type":"handhole","label":"HH1","sump":0.2,"clearance":0.3,"soil":"B","slopeBy":"soil"}',
	'{"type":"manhole","label":"MH4","depth":3.6,"sump":0.4,"clearance":1,"method":"bench","soil":"A","slope":0.5}',
];

test( 'old manholes save byte for byte', () => {

	for ( const json of OLD_MANHOLES ) assert.equal( JSON.stringify( M.saveManhole( M.normaliseManhole( JSON.parse( json ) ) ) ), json );
	// The new keys only when they're set.
	assert.deepEqual( M.saveManhole( M.normaliseManhole( { type: 'manhole', method: 'slide-rail', railPosts: 'linear' } ) ), { type: 'manhole', method: 'slide-rail', railPosts: 'linear' } );
	assert.deepEqual( M.saveManhole( M.normaliseManhole( { type: 'manhole', method: 'hydraulic', sheeting: 'none' } ) ), { type: 'manhole', method: 'hydraulic', sheeting: 'none' } );
	assert.deepEqual( M.saveManhole( M.normaliseManhole( { type: 'manhole', method: 'wobbly', railPosts: 'x', sheeting: 'y' } ) ), { type: 'manhole' } );

} );

test( 'shored pits are sized for the wall', () => {

	// A 1200 mm manhole: 1.473 outside, 0.6 clearance each side, 2.673 of room.
	const pit = method => M.manholePit( M.normaliseManhole( { method } ), 0 );
	// A box rounds up to the sizes boxes come in: 6, 8, 10 ft.
	assert.deepEqual( M.boxInside( M.normaliseManhole( { method: 'box' } ) ), [ 3.048, 3.048 ] );
	assert.ok( near( pit( 'box' ).width, 3.288, 0.0005 ) );
	assert.ok( near( pit( 'slide-rail' ).width, 3.173, 0.0005 ) );
	assert.ok( near( pit( 'sheet-piles' ).width, 3.773, 0.0005 ) );
	assert.ok( near( pit( 'hydraulic' ).width, 2.930, 0.0005 ) );
	assert.ok( near( M.manholePit( M.normaliseManhole( { method: 'hydraulic', sheeting: 'none' } ), 0 ).width, 2.873, 0.0005 ) );
	// A vault's box: 2.846 + 1.2 = 4.046 -> 14 ft; 4.066 + 1.2 = 5.266 -> 18 ft, bigger than boxes come.
	const vault = M.boxInside( M.normaliseManhole( { type: 'vault', method: 'box' } ) );
	assert.ok( near( vault[ 0 ], 14 * 0.3048, 0.0005 ) );
	assert.ok( near( vault[ 1 ], 18 * 0.3048, 0.0005 ) );
	// The same depth, sloped or shored.
	assert.equal( pit( 'box' ).depth, pit( 'slope' ).depth );
	// The wall each side.
	assert.equal( M.pitWall( M.normaliseManhole( { method: 'slope' } ) ), 0 );
	assert.equal( M.pitWall( M.normaliseManhole( { method: 'slide-rail' } ) ), 0.25 );
	assert.ok( near( M.pitWall( M.normaliseManhole( { method: 'sheet-piles' } ) ), 0.55, 1e-9 ) );

} );

test( 'a shored pit is dug vertical and not flagged for it', () => {

	for ( const method of M.PIT_SHORED ) {

		const params = M.normaliseManhole( { method, depth: 3 } );
		const pit = M.manholePit( params, 0 );
		assert.equal( pit.method, 'slope' );
		assert.equal( pit.slope, 0 );
		const { floorSize } = outlines( planExcavation( pit ).geom );
		assert.ok( near( floorSize.width, pit.width, 0.01 ) );
		const flags = M.manholeFlags( params, M.manholeLevels( params, 0 ), [], { pitDepth: pit.depth, vertical: true } );
		assert.ok( ! flags.some( f => f.id === 'vertical' ) );

	}

	// Sloped at 0 it still is.
	const params = M.normaliseManhole( { slope: 0, depth: 3 } );
	assert.ok( M.manholeFlags( params, M.manholeLevels( params, 0 ), [], { pitDepth: 3.5, vertical: true } ).some( f => f.id === 'vertical' ) );
	// Old pits are the same object as before.
	assert.deepEqual( Object.keys( M.manholePit( M.normaliseManhole( {} ), 0 ) ), [ 'width', 'length', 'depth', 'outline', 'method', 'soil', 'slopeBy', 'slope', 'benchHeight', 'benchWidth', 'bracing' ] );

} );

test( 'pitReach: round and at an angle, to the pit\'s outline', () => {

	const mh = M.normaliseManhole( { method: 'box' } );
	// A round structure's pit is square: to the side straight out, further corner-ways.
	assert.ok( near( M.pitReach( mh, 0, [ 1, 0 ] ), 3.288 / 2, 0.0005 ) );
	assert.ok( near( M.pitReach( mh, 30, [ Math.cos( Math.PI / 6 ), - Math.sin( Math.PI / 6 ) ] ), 3.288 / 2, 0.0005 ) );
	assert.ok( near( M.pitReach( mh, 0, [ Math.SQRT1_2, Math.SQRT1_2 ] ), 3.288 / 2 / Math.SQRT1_2, 0.001 ) );
	const vault = M.normaliseManhole( { type: 'vault', method: 'slide-rail' } );
	const pit = M.manholePit( vault, 0 );
	assert.ok( near( M.pitReach( vault, 0, [ 0, 1 ] ), pit.length / 2, 1e-9 ) );
	assert.ok( near( M.pitReach( vault, 90, [ 0, 1 ] ), pit.width / 2, 1e-9 ) );

} );
