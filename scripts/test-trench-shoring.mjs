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

// --- the trench's methods ----------------------------------------------------------------------------

// Trenches as they were saved before shoring came in: every key a save could have had, as literal JSON.
const OLD_TRENCHES = [
	'{"points":[[0,0],[40,0]]}',
	'{"points":[[-12.5,3.25],[0,0],[20,-4]],"slopeBy":"soil"}',
	'{"points":[[0,0],[30,0],[30,40]],"material":"rcp","size":36,"method":"box","slopeBy":"soil"}',
	'{"points":[[0,0],[25,5]],"method":"bench","soil":"B","slopeBy":"soil","benchHeight":1,"benchWidth":1.2}',
	'{"points":[[0,0],[40,0]],"invertBy":"level","invertStart":10.5,"invertEnd":10.1,"slopeBy":"soil"}',
	'{"points":[[0,0],[30,0]],"slopeBy":"soil","startManhole":"abc123","endManhole":"def456","startDrop":0.3,"endDrop":0.15}',
	'{"points":[[0,0],[30,0]],"carries":"duct","ductWidth":0.8,"ductHeight":0.6,"method":"box","soil":"A","slopeBy":"soil","spoil":"left"}',
	'{"points":[[0,0],[12,0],[18,6]],"material":"custom","od":0.75,"depthStart":2.5,"depthEnd":3.1,"bedding":0.2,"clearance":0.45,"width":1.8,"minCover":1.2,"slope":0.75}',
];

test( 'old trenches save byte for byte', () => {

	for ( const json of OLD_TRENCHES ) assert.equal( JSON.stringify( T.saveTrench( T.normaliseTrench( JSON.parse( json ) ) ) ), json );

} );

test( 'the new methods save only what they change', () => {

	const points = [ [ 0, 0 ], [ 30, 0 ] ];
	const round = given => T.saveTrench( T.normaliseTrench( given ) );
	assert.deepEqual( round( { points, method: 'hydraulic' } ), { points, method: 'hydraulic' } );
	assert.deepEqual( round( { points, method: 'hydraulic', sheeting: 'plywood' } ), { points, method: 'hydraulic', sheeting: 'plywood' } );
	assert.deepEqual( round( { points, method: 'slide-rail' } ), { points, method: 'slide-rail' } );
	assert.deepEqual( round( { points, method: 'sheet-piles' } ), { points, method: 'sheet-piles' } );
	assert.equal( T.normaliseTrench( { points, method: 'hydraulic', sheeting: 'junk' } ).sheeting, 'none' );
	assert.equal( T.normaliseTrench( { points, method: 'junk' } ).method, 'slope' );
	// Switching to a box keeps the sheeting (ignored), saved while it isn't 'none'.
	const boxed = T.normaliseTrench( { points, method: 'box', sheeting: 'finform' } );
	assert.equal( boxed.sheeting, 'finform' );
	assert.deepEqual( T.saveTrench( boxed ), { points, method: 'box', sheeting: 'finform' } );
	assert.deepEqual( round( { points, method: 'box', sheeting: 'none' } ), { points, method: 'box' } );
	// The sheeting comes after the method in the params, so old trenches' keys keep their order.
	const keys = Object.keys( T.normaliseTrench( { points } ) );
	assert.equal( keys.indexOf( 'sheeting' ), keys.indexOf( 'method' ) + 1 );
	assert.ok( T.isShored( { method: 'slide-rail' } ) && ! T.isShored( { method: 'bench' } ) );

} );

test( 'width follows the wall', () => {

	const width = given => T.trenchWidth( T.normaliseTrench( { points: [ [ 0, 0 ], [ 30, 0 ] ], ...given } ) );
	assert.equal( width( {} ), 0.85 );
	assert.equal( width( { method: 'box' } ), 1.1 );
	assert.equal( width( { method: 'hydraulic' } ), 0.95 );
	assert.equal( width( { method: 'hydraulic', sheeting: 'plywood' } ), 1 );
	assert.equal( width( { method: 'hydraulic', sheeting: 'finform' } ), 1 );
	assert.equal( width( { method: 'slide-rail' } ), 1.35 );
	// The larger of the clearance between the sheets and room for the pipe between the walers.
	assert.equal( width( { method: 'sheet-piles' } ), 1.45 );
	// A width set by hand stays as set.
	assert.equal( width( { method: 'slide-rail', width: 2 } ), 2 );

} );

// A trench's geometry on ground given as a function of s (or a number: flat), as test-trench.mjs has it.
function geometry( given, ground = 0, links = {} ) {

	const params = T.normaliseTrench( given );
	const length = T.pathOf( params.points ).length;
	const at = typeof ground === 'function' ? ground : () => ground;
	const n = Math.ceil( length / T.GROUND_STEP ) + 1;
	const along = Float64Array.from( { length: n }, ( _, k ) => at( Math.min( length, k * T.GROUND_STEP ) ) );
	return { params, geom: T.trenchGeometry( params, { along, step: T.GROUND_STEP }, links ) };

}

test( 'shored trenches are dug vertical and not flagged for it', () => {

	for ( const method of T.SHORED ) {

		const { params, geom } = geometry( { points: [ [ 0, 0 ], [ 30, 0 ] ], method, depthStart: 2.85, depthEnd: 2.85 } );
		assert.equal( geom.profileAt( 3 ).profile, 'vertical', method );
		assert.ok( geom.shored );
		assert.ok( ! T.trenchFlags( params, geom ).some( f => f.id === 'vertical' ), method );

	}

	const { params, geom } = geometry( { points: [ [ 0, 0 ], [ 30, 0 ] ], slope: 0, depthStart: 2.85, depthEnd: 2.85 } );
	assert.ok( T.trenchFlags( params, geom ).some( f => f.id === 'vertical' && f.level === 'stop' ) );
	// Too narrow is measured between the system's walls.
	const narrow = geometry( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'slide-rail', width: 0.6 } );
	assert.match( T.trenchFlags( narrow.params, narrow.geom ).find( f => f.id === 'too-narrow' ).text, /^Too narrow: 0\.1 m between the posts/ );

} );

// --- trench boxes box by box -------------------------------------------------------------------------

const L = [ [ 0, 0 ], [ 30, 0 ], [ 30, 40 ] ];
const FT = 0.3048;

test( 'bends: setbacks from the width and the deflection', () => {

	const path = T.pathOf( L );
	const [ bend ] = T.bendsOf( path, 1.05 );
	assert.equal( bend.point, 2 );
	assert.equal( bend.s, 30 );
	assert.ok( near( bend.deflection, 90, 1e-9 ) );
	assert.ok( near( bend.setback, 0.525, 1e-9 ) );
	assert.ok( near( bend.open, 1.05, 1e-9 ) );
	// Turning left (north from east): the outside is on the right.
	assert.equal( bend.turn, 1 );
	assert.equal( bend.outside, 1 );
	const at = degrees => T.bendsOf( T.pathOf( [ [ 0, 0 ], [ 20, 0 ], [ 20 + 20 * Math.cos( degrees * Math.PI / 180 ), - 20 * Math.sin( degrees * Math.PI / 180 ) ] ] ), 1.05 )[ 0 ];
	assert.ok( near( at( 30 ).setback, 0.525 * Math.tan( 15 * Math.PI / 180 ), 1e-4 ) );
	assert.ok( near( at( 30 ).setback, 0.1407, 1e-4 ) );
	assert.equal( at( 30 ).turn, - 1 );
	assert.equal( at( 4 ).setback, 0 );

} );

test( 'boxes: no overlap round a bend', () => {

	const { geom } = geometry( { points: L, method: 'box', depthStart: 2.35, depthEnd: 2.35 } );
	const [ bend ] = T.bendsOf( geom.path, geom.width );
	const [ one, two ] = T.trenchBoxes( geom );
	// boxRun may run FIT (5 cm) over, centred: half of it each end.
	assert.ok( one.boxes[ one.boxes.length - 1 ].s1 <= 30 - bend.setback + 0.025 + 1e-9 );
	assert.ok( two.boxes[ 0 ].s0 >= 30 + bend.setback - 0.025 - 1e-9 );
	// The bend is flagged: deeper than 1.2 m and the outside open more than 0.3 m.
	const params = T.normaliseTrench( { points: L, method: 'box', depthStart: 2.35, depthEnd: 2.35 } );
	const flag = T.trenchFlags( params, geom ).find( f => f.id === 'box-bend-2' );
	assert.equal( flag.level, 'warn' );
	assert.match( flag.text, /^Bend at point 2 \(90°\): the boxes stop 0\.55 m short each side, leaving 1\.1 m of the outside wall bare/ );

} );

test( 'boxes: step-downs where the ground rises', () => {

	// Level invert 2 m down at the start; the ground flat for 20 m, then rising 2 m by 40 m.
	const ground = s => s <= 20 ? 0 : ( s - 20 ) / 10;
	const given = { points: [ [ 0, 0 ], [ 40, 0 ] ], method: 'box', invertBy: 'level', invertStart: - 2, invertEnd: - 2 };
	const { params, geom } = geometry( given, ground );
	const [ run ] = T.trenchBoxes( geom );
	const { boxes } = run;
	assert.ok( boxes.length >= 2 );
	const first = boxes[ 0 ], last = boxes[ boxes.length - 1 ];
	assert.deepEqual( first.stack, boxStackOf( 2.15 ) );
	assert.ok( last.stack.reduce( ( a, b ) => a + b, 0 ) > first.stack.reduce( ( a, b ) => a + b, 0 ) );
	for ( const box of boxes ) {

		const top = box.floor + box.stack.reduce( ( a, ft ) => a + ft * FT, 0 );
		let highest = - Infinity;
		for ( let s = box.s0; s <= box.s1 + 1e-9; s += 0.1 ) highest = Math.max( highest, ground( s ) );
		assert.ok( top >= highest + 0.3 - 0.01, `box at ${ box.s0 }: top ${ top }, ground ${ highest }` );

	}

	assert.match( T.trenchFlags( params, geom ).find( f => f.id === 'box-step-0' ).text, /^The trench steps down from 8 \+ 4 ft to 2 × 8 ft at 0\+0\d\d/ );

} );

// boxStack, as box-run.js lays it.
import { boxStack as boxStackOf } from '../src/box-run.js';

test( 'boxes: anchored at a linked end', () => {

	const { geom } = geometry( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'box' } );
	const [ run ] = T.trenchBoxes( geom, { start: 2.2, end: 0 } );
	assert.equal( run.boxes[ 0 ].s0, 2.2 );
	assert.equal( run.ends[ 0 ], 0 );
	assert.ok( near( run.ends[ 1 ], 20 - 2.2 - run.run, 1e-9 ) );
	// The same from the far end.
	const [ back ] = T.trenchBoxes( geom, { start: 0, end: 1.5 } );
	assert.ok( near( back.boxes[ back.boxes.length - 1 ].s1, 18.5, 1e-9 ) );

} );

test( 'boxes: spreaders raised for a big pipe, flagged past 2 m', () => {

	const big = geometry( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'box', material: 'rcp', size: 36 } );
	const [ run ] = T.trenchBoxes( big.geom );
	assert.ok( run.spreaderAt >= 0.15 + 1.1176 + 0.15 + 0.084 - 1e-3 );
	assert.ok( run.spreaderAt < 2 );
	const flags = T.trenchFlags( big.params, big.geom );
	assert.match( flags.find( f => f.id === 'box-spreaders' ).text, /^Spreaders 1\.5 m up, to clear the 36 in RCP: a high-clearance box\./ );
	// RCP's 8 ft lengths go between a 24 ft box's spreaders: no note.
	assert.ok( ! flags.some( f => f.id === 'pipe-length' ) );
	// 8 in PVC: 1.2 m, no note.
	assert.equal( T.trenchBoxes( geometry( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'box' } ).geom )[ 0 ].spreaderAt, 1.2 );
	const huge = geometry( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'box', material: 'custom', od: 2.6, depthStart: 4, depthEnd: 4 } );
	const stop = T.trenchFlags( huge.params, huge.geom ).find( f => f.id === 'box-spreaders' );
	assert.equal( stop.level, 'stop' );
	assert.match( stop.text, /^No box's spreaders clear a 2\.6 m pipe/ );
	// 14 ft PVC lengths are longer than the room between a 12 ft box's spreaders.
	const pvc = geometry( { points: [ [ 0, 0 ], [ 11, 0 ] ], method: 'box' } );
	assert.deepEqual( T.trenchBoxes( pvc.geom )[ 0 ].lengths, [ 24, 12 ] );
	assert.match( T.trenchFlags( pvc.params, pvc.geom ).find( f => f.id === 'pipe-length' ).text, /^4\.27 m PVC lengths are longer than the 2\.46 m between the spreaders of a 12 ft box: lower them at an angle, or use 24 ft boxes\./ );

} );
