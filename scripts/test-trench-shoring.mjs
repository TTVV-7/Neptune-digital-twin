// npm run test:trench-shoring: shoring for pipe trenches in Node, no browser. The members' sizes and
// the tables behind them (src/shoring-sizes.js): cylinder rows, hydraulic shore spacing by soil and
// depth, how much room each system's wall takes; the trench's new methods (src/trench-design.js),
// saved only when chosen, old trenches saved byte for byte, the width following the wall, dug
// vertical; trench boxes box by box, set back at bends, stepping down and with their spreaders over
// the pipe; and each system's plan along the run (src/trench-shoring.js): hydraulic shores at the
// spacing for the soil with their limits flagged, sheeting counted in sheets, slide rail bays, posts,
// step-downs and struts over the pipe, corner posts at bends, sheet piles with levels clear of the
// pipe, struts and corner piles, the members carrying the levels the checks use, and a linked end.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as S from '../src/shoring-sizes.js';
import * as T from '../src/trench-design.js';
import { cylinderRows as shoringRows } from '../src/shoring.js';

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;

test( 'sizes: cylinderRows is the excavation\'s, and shoring.js still exports it', () => {

	assert.equal( S.cylinderRows( 1.65 ).length, 1 );
	assert.equal( S.cylinderRows( 2.4 ).length, 2 );
	assert.equal( S.cylinderRows( 3 ).length, 3 );
	assert.deepEqual( S.cylinderRows( 3 ), [ 0.45, 1.35, 2.25 ] );
	for ( const depth of [ 1, 1.65, 2.4, 3, 4.5, 6 ] ) assert.deepEqual( shoringRows( depth ), S.cylinderRows( depth ) );

} );

test( 'sizes: shore spacing by soil and depth, none tabulated in C', () => {

	assert.equal( S.shoreSpacing( 'A', 4 ), 2.44 );
	assert.equal( S.shoreSpacing( 'A', 5.5 ), 2.13 );
	assert.equal( S.shoreSpacing( 'B', 2 ), 2.44 );
	assert.equal( S.shoreSpacing( 'B', 4 ), 1.98 );
	assert.equal( S.shoreSpacing( 'B', 5 ), 1.68 );
	assert.equal( S.shoreSpacing( 'C', 3 ), null );
	assert.equal( S.shoreSpacing( 'wet', 3 ), null );

} );

test( 'sizes: wall room for each system', () => {

	assert.equal( S.wallRoom( 'box' ), 0.12 );
	assert.equal( S.wallRoom( 'hydraulic' ), 0.06 );
	assert.ok( near( S.wallRoom( 'hydraulic', 'plywood' ), 0.0886, 1e-9 ) );
	assert.ok( near( S.wallRoom( 'hydraulic', 'finform' ), 0.079, 1e-9 ) );
	assert.equal( S.wallRoom( 'slide-rail' ), 0.25 );
	assert.equal( S.wallRoom( 'sheet-piles' ), 0.19 );
	assert.equal( S.wallRoom( 'slope' ), 0 );
	assert.equal( S.wallRoom( 'bench' ), 0 );
	// The room the pipe needs over the floor: bedding, the pipe and 0.15 m.
	assert.ok( near( S.pipeNeed( { bedding: 0.15, height: 0.2134 } ), 0.5134, 1e-9 ) );

} );
