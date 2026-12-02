// npm run test:trench-shoring: shoring for pipe trenches in Node, no browser. The members' sizes and
// the tables behind them (src/shoring-sizes.js): cylinder rows, hydraulic shore spacing by soil and
// depth, how much room each system's wall takes; the trench's new methods (src/trench-design.js),
// saved only when chosen, old trenches saved byte for byte, the width following the wall, dug
// vertical; trench boxes box by box, set back at bends, stepping down and with their spreaders over
// the pipe; and each system's plan along the run (src/trench-shoring.js): hydraulic shores at the
// spacing for the soil with their limits flagged, sheeting counted in sheets, slide rail bays, posts,
// step-downs and struts over the pipe, corner posts at bends, sheet piles with levels clear of the
// pipe, struts and corner piles, the members carrying the levels the checks use, and a linked end;
// and manhole pits (src/manhole-shoring.js): a manhole box stacked from the rim and invert, slide
// rail on corner or linear posts, sheet piles on a waler frame, a hydraulic brace, the openings where
// trenches come in, and the face a trench's shoring stops at, the same from both sides.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as S from '../src/shoring-sizes.js';
import * as T from '../src/trench-design.js';
import { cylinderRows as shoringRows } from '../src/shoring.js';
import * as M from '../src/manhole-design.js';
import { junctionFace, manholeShoring, trenchConnection } from '../src/manhole-shoring.js';
import { outlines, planExcavation } from '../src/excavation-design.js';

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
	// Switching to a box keeps the sheeting in the params while it's open (back to hydraulic, it's
	// there), but it's saved only with hydraulic shores.
	const boxed = T.normaliseTrench( { points, method: 'box', sheeting: 'finform' } );
	assert.equal( boxed.sheeting, 'finform' );
	assert.deepEqual( T.saveTrench( boxed ), { points, method: 'box' } );
	assert.deepEqual( round( { points, method: 'box', sheeting: 'none' } ), { points, method: 'box' } );
	assert.deepEqual( round( { points, sheeting: 'plywood' } ), { points } );
	assert.deepEqual( round( { points, method: 'slide-rail', sheeting: 'plywood' } ), { points, method: 'slide-rail' } );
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

// --- each system along the run (trench-shoring.js) ---------------------------------------------------

import { trenchShoring } from '../src/trench-shoring.js';
import { pileLength, suggestedLevels } from '../src/excavation-design.js';

// A trench's shoring plan: the floor `D` deep along a straight 30 m (or the given points), 8 in PVC.
function shoring( given, ground = 0, links = {} ) {

	const { params, geom } = geometry( given, ground );
	return { params, geom, plan: trenchShoring( geom, params, links ) };

}
const deep = D => ( { depthStart: D - 0.15, depthEnd: D - 0.15 } );
const ids = plan => plan.flags.map( f => f.id );
const flagOf = ( plan, id ) => plan.flags.find( f => f.id === id );

test( 'hydraulic: shores at the spacing for the soil, cylinders by depth', () => {

	const { plan } = shoring( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'hydraulic', soil: 'B', ...deep( 3 ) } );
	const shores = plan.members.filter( m => m.type === 'shore' );
	assert.equal( shores.length, 13 );
	assert.ok( near( shores[ 0 ].s, 0.6, 1e-9 ) && near( shores[ 12 ].s, 29.4, 1e-9 ) );
	assert.ok( near( shores[ 1 ].s - shores[ 0 ].s, 2.4, 1e-9 ) );
	for ( const shore of shores ) assert.equal( shore.rows.length, S.cylinderRows( 3 ).length );
	assert.deepEqual( plan.quantities.cylinders, { '2 in': 39 } );
	assert.equal( plan.quantities.rails.count, 26 );
	// Between the walls of the cut, 0.95 m: the rails 0.06 m in from each.
	assert.ok( near( shores[ 0 ].across, 0.95, 1e-9 ) );
	assert.match( plan.summary, /^13 shores 2\.40 m apart, 39 × 2 in cylinders on 26 rails \(3\.0 m\); about 860 kg of aluminium$/ );
	// Soil B at 4 m: 6.5 ft apart at most.
	const four = shoring( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'hydraulic', soil: 'B', ...deep( 4 ) } ).plan;
	assert.ok( four.quantities.spacing <= 1.98 + 1e-9 && four.quantities.spacing > 1.8 );

} );

test( 'hydraulic: the limits flagged', () => {

	const base = { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'hydraulic', soil: 'A', ...deep( 3 ) };
	assert.equal( flagOf( shoring( { ...base, width: 3 } ).plan, 'shore-wide' ).level, 'note' );
	assert.match( flagOf( shoring( { ...base, width: 3 } ).plan, 'shore-wide' ).text, /oversleeves/ );
	assert.match( flagOf( shoring( { ...base, width: 4 } ).plan, 'shore-wide' ).text, /3 in cylinders/ );
	assert.deepEqual( shoring( { ...base, width: 4 } ).plan.quantities.cylinders, { '3 in': 39 } );
	assert.equal( flagOf( shoring( { ...base, width: 5 } ).plan, 'shore-wide' ).level, 'stop' );
	assert.equal( flagOf( shoring( { ...base, ...deep( 6.5 ) } ).plan, 'shore-deep' ).level, 'stop' );
	assert.equal( flagOf( shoring( { ...base, soil: 'C' } ).plan, 'shore-soil' ).level, 'warn' );
	assert.equal( flagOf( shoring( { ...base, soil: 'wet' } ).plan, 'shore-soil' ).level, 'warn' );
	assert.ok( ! ids( shoring( base ).plan ).includes( 'shore-soil' ) );
	assert.ok( ids( shoring( { ...base, soil: 'B' } ).plan ).includes( 'shore-sheeting' ) );
	assert.ok( ! ids( shoring( { ...base, soil: 'B', sheeting: 'plywood' } ).plan ).includes( 'shore-sheeting' ) );
	// A 36 in RCP needs 0.15 + 1.118 + 0.15 = 1.42 m: past the lowest cylinder's 1.2 m.
	const rcp = flagOf( shoring( { ...base, material: 'rcp', size: 36 } ).plan, 'pipe-clear' );
	assert.equal( rcp.level, 'stop' );
	assert.match( rcp.text, /^The 36 in RCP needs 1\.42 m under the lowest cylinder, and hydraulic shores put it no more than 1\.2 m above the floor: a trench box or slide rail\./ );
	assert.ok( ! ids( shoring( base ).plan ).includes( 'pipe-clear' ) );
	// 18 in PVC (0.475 OD) needs 0.775 + 0.045: the lowest row raised a little, noted.
	const raised = shoring( { ...base, size: 18 } ).plan;
	assert.equal( flagOf( raised, 'pipe-clear' ).level, 'note' );
	assert.ok( near( raised.lowest.height, 0.15 + 0.475 + 0.15 + 0.045, 1e-6 ) );
	assert.ok( raised.lowest.height - raised.lowest.radius >= S.pipeNeed( { bedding: 0.15, height: 0.475 } ) - 1e-9 );

} );

test( 'hydraulic: sheeting counted in 1.22 × 2.44 sheets', () => {

	const { plan } = shoring( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'hydraulic', soil: 'B', sheeting: 'plywood', ...deep( 3 ) } );
	assert.equal( plan.quantities.sheets, Math.ceil( 2 * 30 * 3 / ( 4 * FT * 8 * FT ) ) );
	assert.equal( plan.quantities.sheets, 61 );
	assert.match( plan.summary, /, 61 plywood sheets; about 860 kg of aluminium and 1\.2 t of sheeting$/ );
	// Behind the rails: the shores' rails stand the sheeting's thickness further in.
	assert.ok( near( plan.members.find( m => m.type === 'shore' ).across, 1 - 2 * 0.0286, 1e-9 ) );
	const sheets = plan.members.filter( m => m.type === 'sheeting' );
	assert.ok( sheets.length > 0 && sheets.every( m => m.thick === 0.0286 ) );

} );

test( 'slide rail: bays, posts, step-downs and the struts over the pipe', () => {

	const { plan } = shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'slide-rail', ...deep( 3 ) } );
	const q = plan.quantities;
	assert.equal( q.bays, 5 );
	assert.deepEqual( q.posts, { line: 8, corner: 4, adjustable: 0 } );
	assert.equal( q.endPanels, 2 );
	assert.equal( q.struts, 4 );
	assert.deepEqual( boxStackOf( 3 ), [ 8, 4 ] );
	assert.deepEqual( q.panels, { '2.4 m': 10, '1.2 m': 10 } );
	assert.equal( plan.ends.start.kind, 'closed' );
	assert.match( plan.summary, /^5 bays: 8 line posts, 4 corner posts, 10 panels 2\.4 m \+ 10 × 1\.2 m, 2 end panel stacks, 4 roller struts; about \d+ t of steel$/ );
	// One row of struts 0.9 m under the rim, 2.1 m over the floor.
	assert.ok( near( plan.lowest.height, 2.1, 1e-9 ) );
	// On rising ground the later bays are stacked deeper, and noted.
	const rising = shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'slide-rail', invertBy: 'level', invertStart: - 2.85, invertEnd: - 2.85 }, s => s / 10 ).plan;
	const bays = rising.legs[ 0 ].bays;
	assert.ok( bays[ bays.length - 1 ].stack.length > bays[ 0 ].stack.length );
	assert.ok( ids( rising ).includes( 'rail-step' ) );
	// 5 m deep: two struts a pair, the lower just over the pipe.
	const five = shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'slide-rail', ...deep( 5 ) } ).plan;
	assert.equal( five.quantities.struts, 8 );
	assert.ok( near( five.lowest.height, S.pipeNeed( { bedding: 0.15, height: 0.2134 } ) + 0.11, 1e-9 ) );

} );

test( 'slide rail: corner posts at a 60° bend, flagged at 100°', () => {

	const bent = degrees => [ [ 0, 0 ], [ 20, 0 ], [ 20 + 20 * Math.cos( degrees * Math.PI / 180 ), 20 * Math.sin( degrees * Math.PI / 180 ) ] ];
	const sixty = shoring( { points: bent( 60 ), method: 'slide-rail', ...deep( 3 ) } ).plan;
	assert.equal( sixty.bends[ 0 ].kind, 'corner-post' );
	assert.equal( sixty.quantities.posts.adjustable, 1 );
	assert.equal( sixty.quantities.fillers, 2 );
	assert.ok( ! ids( sixty ).some( id => id.startsWith( 'rail-bend' ) ) );
	// The corner post stands on the outside of the bend (it turns left: on the right).
	const corner = sixty.members.find( m => m.type === 'post' && m.kind === 'adjustable' );
	assert.ok( corner.at[ 1 ] < 0, JSON.stringify( corner.at ) );
	// A right angle takes a standard corner post.
	assert.equal( shoring( { points: L, method: 'slide-rail', ...deep( 3 ) } ).plan.quantities.posts.corner, 5 );
	const sharp = shoring( { points: bent( 100 ), method: 'slide-rail', ...deep( 3 ) } ).plan;
	assert.equal( sharp.bends[ 0 ].kind, 'too-sharp' );
	assert.equal( flagOf( sharp, 'rail-bend-2' ).level, 'warn' );

} );

test( 'sheet piles: levels clear the pipe, struts every 4.5 m', () => {

	const { plan } = shoring( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'sheet-piles', size: 24, ...deep( 6 ) } );
	assert.deepEqual( suggestedLevels( 6 ), [ 1.5, 3.75 ] );
	assert.deepEqual( plan.levels, [ 1.5, 3.75 ] );
	assert.equal( plan.quantities.struts, 2 * ( Math.ceil( ( 30 - 2 ) / 4.5 ) + 1 ) );
	assert.equal( plan.quantities.sheetLength, pileLength( 1, 6, 3 ) );
	assert.equal( plan.quantities.sheetLength, 10 );
	// A 2 m pipe needs 0.15 + 2 + 0.15 + 0.36 under the last level: spread again to 6 − 2.66.
	const big = shoring( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'sheet-piles', material: 'custom', od: 2, ...deep( 6 ) } ).plan;
	assert.deepEqual( big.levels, [ 1.5, 3.34 ] );
	assert.ok( ! ids( big ).includes( 'pipe-clear' ) );
	// 8 in PVC, 1.45 m wide: 50 sheets a wall and 3 across each end.
	const small = shoring( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'sheet-piles', ...deep( 6 ) } ).plan;
	assert.equal( small.quantities.sheets, 106 );
	assert.match( small.summary, /^106 sheets 10\.0 m long \(50 a wall, 3 across each end\), 4 corner piles, 2 levels: \d+ m of W360 waler, 16 struts; about \d+ t of steel$/ );
	assert.ok( ids( small ).includes( 'sheets-engineer' ) );

} );

test( 'sheet piles: corner piles standard at 90°, fabricated at 60°', () => {

	const right = shoring( { points: L, method: 'sheet-piles', ...deep( 3 ) } ).plan;
	// Two at the bend (inside and outside) and two at each closed end.
	assert.deepEqual( right.quantities.cornerPiles, { standard: 6, fabricated: 0 } );
	assert.equal( right.bends[ 0 ].kind, 'corner-pile' );
	const sixty = shoring( { points: [ [ 0, 0 ], [ 20, 0 ], [ 30, 17.32 ] ], method: 'sheet-piles', ...deep( 3 ) } ).plan;
	assert.deepEqual( sixty.quantities.cornerPiles, { standard: 4, fabricated: 2 } );
	assert.equal( sixty.bends[ 0 ].kind, 'fabricated' );
	// A strut on the bisector at each level.
	assert.ok( sixty.members.some( m => m.type === 'strut' && near( m.s, 20, 1e-9 ) ) );

} );

test( 'members carry the levels the checks use', () => {

	const lowestOf = plan => {

		const heights = plan.members.flatMap( m => m.type === 'shore' ? m.rows.map( y => y - m.floor ) : m.type === 'strut' ? [ m.y - m.floor ] : m.type === 'box' ? [ m.stack[ 0 ] * FT < 2 ? m.stack[ 0 ] * FT / 2 : m.spreaderAt ] : [] );
		return Math.min( ...heights );

	};
	for ( const method of T.SHORED ) {

		for ( const given of [ { size: 8 }, { material: 'hdpe', size: 24 } ] ) {

			const { plan } = shoring( { points: L, method, soil: 'A', ...given, ...deep( 4.5 ) } );
			assert.ok( near( plan.lowest.height, lowestOf( plan ), 1e-9 ), method );
			assert.ok( plan.lowest.height - plan.lowest.radius >= S.pipeNeed( { bedding: 0.15, height: T.outsideHeight( T.normaliseTrench( { points: L, ...given } ) ) } ) - 1e-9, method );

		}

	}

} );

test( 'a linked end: shoring stops at the face, the gap reported', () => {

	const links = { start: { face: 2.2, label: 'MH1', system: 'box' } };
	const first = plan => plan.members.filter( m => [ 'box', 'shore', 'panel', 'strut' ].includes( m.type ) ).reduce( ( least, m ) => Math.min( least, m.s0 ?? m.s ?? Infinity ), Infinity );
	const box = shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'box', ...deep( 3 ) }, 0, links ).plan;
	assert.equal( first( box ), 2.2 );
	assert.equal( box.ends.start.kind, 'manhole' );
	assert.equal( box.ends.start.gap, 0 );
	assert.equal( box.ends.end.kind, 'open' );
	const shores = shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'hydraulic', soil: 'A', ...deep( 3 ) }, 0, links ).plan;
	assert.ok( near( shores.members.find( m => m.type === 'shore' ).s, 2.8, 1e-9 ) );
	assert.ok( near( shores.ends.start.gap, 0.6 - 0.045, 1e-9 ) );
	// Hydraulic shores stand open against the pit's face, the last one 0.6 m from it: a note.
	assert.equal( flagOf( shores, 'junction-gap-start' ).level, 'note' );
	assert.equal( flagOf( shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'hydraulic', soil: 'A', ...deep( 3 ) }, 0, { start: { face: 1.5, label: 'MH1' } } ).plan, 'junction-gap-start' ).level, 'note' );
	const rail = shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'slide-rail', ...deep( 3 ) }, 0, links ).plan;
	assert.equal( rail.legs[ 0 ].bays[ 0 ].s0, 2.2 );
	assert.equal( rail.quantities.endPanels, 1 );
	const sheets = shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'sheet-piles', ...deep( 3 ) }, 0, links ).plan;
	assert.equal( sheets.ends.start.kind, 'manhole' );
	assert.ok( ! sheets.members.some( m => m.type === 'sheets' && m.end === 'start' ) );
	assert.ok( sheets.members.some( m => m.type === 'sheets' && m.end === 'end' ) );
	assert.ok( near( sheets.members.find( m => m.type === 'sheets' && m.side === 1 ).line[ 0 ][ 0 ], 2.2, 1e-9 ) );

} );

test( 'sloped and stepped trenches have no shoring plan', () => {

	assert.equal( shoring( { points: L } ).plan.system, null );
	assert.deepEqual( shoring( { points: L, method: 'bench' } ).plan.members, [] );

} );

// --- manhole pits ------------------------------------------------------------------------------------

// A manhole's shoring plan on level ground at 0 (or `high` at the pit's highest corner), with the
// trenches given coming in.
function pit( given, { high = 0, connections = [] } = {} ) {

	const params = M.normaliseManhole( given );
	const levels = M.manholeLevels( params, 0 );
	return { params, levels, plan: manholeShoring( params, { levels, groundHigh: high, connections } ) };

}
// A trench leaving the pit's middle along dir (in the structure's frame), its invert at the
// structure's, with its pipe.
const into = ( levels, given = {}, dir = [ 1, 0 ] ) => {

	const params = T.normaliseTrench( { points: [ [ 0, 0 ], [ 30, 0 ] ], ...given } );
	return { name: 'Trench 1', dir, width: T.trenchWidth( params ), method: params.method, od: T.outsideWidth( params ), height: T.outsideHeight( params ), invert: levels.invert, floor: levels.invert - params.bedding };

};

test( 'manhole box: sized to the structure, stacked from the rim and invert', () => {

	const { plan, levels } = pit( { method: 'box' } );
	// 2.4 to the invert, the base 0.2 and the bedding 0.15 under it.
	assert.ok( near( levels.pitFloor, - 2.75, 1e-9 ) );
	assert.ok( near( plan.depth, 2.75, 1e-9 ) );
	assert.deepEqual( plan.stack, [ 8, 4 ] );
	assert.deepEqual( plan.inside, [ 3.048, 3.048 ] );
	assert.deepEqual( plan.outline, [ 3.288, 3.288 ] );
	const panels = plan.members.filter( m => m.type === 'box-panel' );
	assert.equal( panels.length, 8 );
	assert.equal( plan.members.filter( m => m.type === 'box-pin' ).length, 4 );
	assert.equal( plan.quantities.size, '10 × 10 ft' );
	assert.deepEqual( plan.quantities.panels, { '2.4 m': 4, '1.2 m': 4 } );
	// Pinwheel: each panel the inside size and one panel more, its outer face on the cut line.
	for ( const m of panels ) assert.ok( near( Math.hypot( m.b[ 0 ] - m.a[ 0 ], m.b[ 1 ] - m.a[ 1 ] ), 3.048 + 0.12, 1e-9 ) );
	const front = panels.find( m => m.side === 1 );
	assert.ok( near( front.a[ 1 ], 3.288 / 2 - 0.06, 1e-9 ) );
	// The ground a metre higher at one corner: stacked for it.
	assert.deepEqual( pit( { method: 'box' }, { high: 1 } ).plan.stack, [ 8, 8 ] );
	// A fixed rim a metre over the ground: stacked to the rim, not the ground.
	assert.deepEqual( pit( { method: 'box', depth: 3.4, rimBy: 'level', rimLevel: 1 } ).plan.stack, [ 8, 8 ] );
	assert.deepEqual( pit( { method: 'box', depth: 3.4, rimBy: 'level', rimLevel: 0 } ).plan.stack, [ 8, 8 ] );
	assert.deepEqual( pit( { method: 'box', depth: 2.4, rimBy: 'level', rimLevel: 1 } ).plan.stack, [ 8, 4 ] );
	assert.match( plan.summary, /^10 × 10 ft inside, 8 \+ 4 ft high: 8 panels/ );
	assert.ok( ! plan.flags.some( f => f.id === 'mbox-big' ) );
	assert.equal( pit( { type: 'vault', method: 'box' } ).plan.flags.find( f => f.id === 'mbox-big' ).level, 'warn' );
	// Every flag names its source.
	for ( const f of plan.flags ) assert.ok( f.source );

} );

test( 'slide rail pit: corner posts when it fits, linear when it doesn\'t', () => {

	const mh = pit( { method: 'slide-rail' } ).plan;
	assert.equal( mh.railPosts, 'corner' );
	assert.equal( mh.members.filter( m => m.type === 'post' && m.kind === 'corner' ).length, 4 );
	assert.equal( mh.members.filter( m => m.type === 'strut' ).length, 0 );
	// Each side one stack of panels: 4 × ( 8 + 4 ft ).
	assert.deepEqual( mh.quantities.panels, { '2.4 m': 4, '1.2 m': 4 } );
	// A vault: 2.846 + 1.2 by 4.066 + 1.2 between the posts, over 4 m one way.
	const vault = pit( { type: 'vault', method: 'slide-rail' } ).plan;
	assert.equal( vault.railPosts, 'linear' );
	assert.ok( near( vault.outline[ 1 ], 4.064 + 1.2 + 0.5, 0.001 ) );
	// Posts along the long sides (2 and 4), struts across between them, end panels across 1 and 3.
	const posts = vault.members.filter( m => m.type === 'post' );
	assert.ok( posts.every( m => Math.abs( Math.abs( m.at[ 0 ] ) - ( vault.outline[ 0 ] / 2 - 0.125 ) ) < 0.03 ) );
	assert.equal( vault.members.filter( m => m.type === 'strut' ).length, posts.length / 2 );
	assert.equal( vault.quantities.endPanels, 2 );
	assert.ok( vault.members.some( m => m.type === 'panel' && m.end ) );
	// The vault won't go down between struts 2.6 m apart: flagged.
	assert.ok( vault.flags.some( f => f.id === 'rail-struts-in-way' ) );
	// Forced corner posts on the vault: flagged.
	assert.equal( pit( { type: 'vault', method: 'slide-rail', railPosts: 'corner' } ).plan.flags.find( f => f.id === 'rail-corner-long' ).level, 'warn' );
	// Forced linear on a manhole: no flag.
	assert.equal( pit( { method: 'slide-rail', railPosts: 'linear' } ).plan.railPosts, 'linear' );

} );

test( 'sheet piles: a waler frame per level, corner braces only 6 m and over', () => {

	const { plan } = pit( { method: 'sheet-piles' } );
	const levels = suggestedLevels( 2.75 );
	assert.deepEqual( plan.levels, levels );
	assert.equal( plan.members.filter( m => m.type === 'waler' ).length, 4 * levels.length );
	assert.equal( plan.members.filter( m => m.type === 'corner-pile' ).length, 4 );
	assert.equal( plan.members.filter( m => m.type === 'strut' ).length, 0 );
	assert.equal( plan.quantities.sheetLength, pileLength( 1, 2.75, 1.5 ) );
	// Sheets all round: the outline's perimeter in 0.6 m sheets.
	assert.equal( plan.quantities.sheets, 4 * Math.ceil( 3.773 / 0.6 ) );
	assert.ok( plan.flags.some( f => f.id === 'sheets-engineer' && f.source === 'WorkSafeBC 20.78' ) );
	// A deep vault with room round it, 6 m and more across: corner braces at each frame.
	const big = pit( { type: 'vault', method: 'sheet-piles', clearance: 1.6, depth: 5 } ).plan;
	assert.ok( Math.min( ...big.outline ) >= 6 );
	assert.equal( big.levels.length, 2 );
	assert.equal( big.members.filter( m => m.type === 'strut' && m.kind === 'brace' ).length, 4 * 2 );

} );

test( 'hydraulic brace: frames at the cylinder rows, flagged when too big', () => {

	const { plan } = pit( { method: 'hydraulic', soil: 'A' } );
	const rows = S.cylinderRows( 2.75 );
	assert.equal( plan.quantities.frames, rows.length );
	assert.equal( plan.members.filter( m => m.type === 'brace-waler' ).length, 4 * rows.length );
	// A cylinder across each corner, the middle left open for the structure.
	const cylinders = plan.members.filter( m => m.type === 'cylinder' );
	assert.equal( cylinders.length, 4 * rows.length );
	const half = 1.473 / 2;
	for ( const c of cylinders ) assert.ok( Math.min( Math.abs( c.a[ 0 ] ), Math.abs( c.a[ 1 ] ), Math.abs( c.b[ 0 ] ), Math.abs( c.b[ 1 ] ) ) > half - 1e-9 || Math.max( Math.abs( c.a[ 0 ] ), Math.abs( c.b[ 0 ] ) ) > half );
	assert.ok( plan.quantities.sheets > 0 );
	assert.ok( ! plan.flags.some( f => f.level === 'stop' ) );
	assert.ok( ! plan.flags.some( f => f.id === 'shore-soil' ) );
	assert.equal( pit( { type: 'vault', method: 'hydraulic' } ).plan.flags.find( f => f.id === 'brace-big' ).level, 'stop' );
	assert.equal( pit( { method: 'hydraulic', depth: 6.5 } ).plan.flags.find( f => f.id === 'shore-deep' ).level, 'stop' );
	assert.equal( pit( { method: 'hydraulic', sheeting: 'none' } ).plan.flags.find( f => f.id === 'brace-sheeting' ).level, 'warn' );
	assert.equal( pit( { method: 'hydraulic', soil: 'C' } ).plan.flags.find( f => f.id === 'shore-soil' ).level, 'warn' );

} );

test( 'openings: where the trench comes in, the pipe through a cut-out', () => {

	const box = pit( { method: 'box' } );
	const c = into( box.levels );
	const { plan } = pit( { method: 'box' }, { connections: [ c ] } );
	// Leaving due east (+u): side 2, centred on its line.
	const [ o ] = plan.sides[ 1 ].openings;
	assert.equal( o.kind, 'cut-out' );
	assert.ok( near( ( o.t0 + o.t1 ) / 2, 0, 1e-9 ) );
	assert.ok( near( o.width, 0.2134 + 0.3, 1e-9 ) );
	// From the panel's foot up over the pipe.
	assert.ok( near( o.bottom, box.levels.pitFloor, 1e-9 ) );
	assert.ok( near( o.top, box.levels.invert + 0.2134 + 0.15, 1e-9 ) );
	assert.equal( plan.quantities.cutOuts, 1 );
	const bottom = plan.members.find( m => m.type === 'box-panel' && m.side === 2 && m.cuts.length );
	assert.ok( near( bottom.cuts[ 0 ].to - bottom.cuts[ 0 ].from, 0.5134, 1e-9 ) );
	assert.ok( ! plan.flags.some( f => f.id.startsWith( 'cutout-big' ) ) );
	// A 36 in RCP: too big for a box panel's cut-out.
	const rcp = pit( { method: 'box' }, { connections: [ into( box.levels, { material: 'rcp', size: 36 } ) ] } ).plan;
	assert.equal( rcp.flags.find( f => f.id.startsWith( 'cutout-big' ) ).level, 'warn' );
	// Off north-west: side 4 or 1 as it leaves, wider by 1 / cos past 30°.
	const skew = pit( { method: 'box' }, { connections: [ into( box.levels, {}, [ - Math.cos( Math.PI / 5 ), Math.sin( Math.PI / 5 ) ] ) ] } ).plan;
	assert.equal( skew.sides[ 3 ].openings.length, 1 );
	assert.ok( skew.flags.some( f => f.id === 'skew-Trench 1' ) );
	// Into slide rail: an opening the trench's cut wide, a toe panel under it to the pit's floor.
	const rail = pit( { method: 'slide-rail' } );
	const r = pit( { method: 'slide-rail' }, { connections: [ into( rail.levels, { method: 'box' } ) ] } ).plan;
	const [ opening ] = r.sides[ 1 ].openings;
	assert.equal( opening.kind, 'opening' );
	assert.ok( near( opening.width, 1.1, 1e-9 ) );
	assert.ok( near( opening.toePanel, ( rail.levels.invert - 0.15 ) - rail.levels.pitFloor, 1e-9 ) );
	// Posts either side of it, the panels stopping at them.
	const posts = r.members.filter( m => m.type === 'post' && m.kind === 'line' );
	assert.equal( posts.length, 2 );
	assert.ok( posts.every( m => Math.abs( Math.abs( m.at[ 1 ] ) - ( 0.55 + 0.15 ) ) < 1e-9 ) );
	assert.equal( r.quantities.toePanels, 1 );
	// Into sheet piles from a sheet-piled trench: T-junction piles each side.
	const sp = pit( { method: 'sheet-piles' } );
	const t = pit( { method: 'sheet-piles' }, { connections: [ into( sp.levels, { method: 'sheet-piles' } ) ] } ).plan;
	assert.equal( t.members.filter( m => m.type === 'corner-pile' && m.kind === 'junction' ).length, 2 );
	// Into a brace: flagged.
	const hb = pit( { method: 'hydraulic' } );
	assert.ok( pit( { method: 'hydraulic' }, { connections: [ into( hb.levels ) ] } ).plan.flags.some( f => f.id === 'brace-opening' ) );

} );

test( 'the face the trench stops at is the face the manhole plans', () => {

	for ( const method of M.PIT_SHORED ) {

		for ( const system of T.SHORED ) {

			const mh = M.normaliseManhole( { method } );
			const levels = M.manholeLevels( mh, 0 );
			// A trench from the manhole's middle due east, its invert the manhole's.
			const depth = - levels.invert;
			const { params, geom } = geometry( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: system, soil: 'A', depthStart: depth, depthEnd: depth } );
			// The trench's frame faces north, so its first leg runs east on the site.
			const link = junctionFace( mh, 0, [ 1, 0 ], 'MH1' );
			assert.ok( near( link.face, M.manholePit( mh, 0 ).width / 2, 1e-9 ) );
			assert.equal( link.system, method );
			const plan = trenchShoring( geom, params, { start: link } );
			// Its first box or bay starts at the face, its sheets too; its first shore SHORE_END in.
			const first = system === 'sheet-piles' ? plan.members.find( m => m.type === 'sheets' && m.side === 1 ).line[ 0 ][ 0 ] : plan.legs[ 0 ].bays[ 0 ].s0;
			assert.ok( near( first, link.face + ( system === 'hydraulic' ? 0.6 : 0 ), 1e-9 ), `${ method } ${ system }` );
			assert.equal( plan.ends.start.kind, 'manhole' );
			// The manhole's opening is centred on the trench's centreline, on the side it leaves through.
			const c = trenchConnection( { name: 'Trench 1', params, geom, end: 'start', siteDir: [ 1, 0 ], heading: 0 } );
			assert.ok( near( c.dir[ 0 ], 1, 1e-9 ) && near( c.dir[ 1 ], 0, 1e-9 ) );
			assert.ok( near( c.floor, levels.invert - 0.15, 1e-9 ) );
			const pitPlan = manholeShoring( mh, { levels, connections: [ c ] } );
			const [ o ] = pitPlan.sides[ 1 ].openings;
			assert.ok( near( ( o.t0 + o.t1 ) / 2, 0, 1e-9 ) );

		}

	}

	// A sloped pit: the trench's shoring stops at its floor's edge, system none.
	const sloped = junctionFace( M.normaliseManhole( {} ), 0, [ 0, 1 ], 'MH2' );
	assert.equal( sloped.system, null );
	assert.ok( near( sloped.face, ( 1.473 + 1.2 ) / 2, 0.001 ) );
	// Turned 90°, a vault's long way lies east.
	const vault = M.normaliseManhole( { type: 'vault', method: 'box' } );
	assert.ok( near( junctionFace( vault, 90, [ 1, 0 ], 'V' ).face, M.manholePit( vault, 0 ).length / 2, 1e-9 ) );
	// The shored pit is dug the size the plan lines.
	for ( const method of M.PIT_SHORED ) {

		const mh = M.normaliseManhole( { method } );
		const { floorSize } = outlines( planExcavation( M.manholePit( mh, 0 ) ).geom );
		assert.ok( near( floorSize.width, manholeShoring( mh, { levels: M.manholeLevels( mh, 0 ) } ).outline[ 0 ], 0.01 ) );

	}

} );

test( 'sloped and stepped pits have no shoring plan', () => {

	assert.equal( pit( {} ).plan.system, null );
	assert.deepEqual( pit( { method: 'bench' } ).plan.members, [] );

} );

// --- what a review found -----------------------------------------------------------------------------

test( 'slide rail pit: an opening\'s posts held, and no stub of panel beside a corner post', () => {

	const base = pit( { method: 'slide-rail' } );
	// A 36 in RCP in a 2 m box trench into a 1200 manhole's corner-post pit: its posts would stand
	// within 0.3 m of the corner posts, so the opening runs out to them, a header waler over the pipe
	// carrying them.
	const wide = pit( { method: 'slide-rail' }, { connections: [ into( base.levels, { material: 'rcp', size: 36, method: 'box', width: 2 } ) ] } ).plan;
	assert.equal( wide.railPosts, 'corner' );
	assert.equal( wide.quantities.postCount.line, 0 );
	assert.ok( ! ids( wide ).includes( 'rail-short-panel' ) );
	const [ o ] = wide.sides[ 1 ].openings;
	assert.ok( o.toCorner );
	// Side 2 is all opening: nothing on it but the toe panel under the trench's floor.
	assert.deepEqual( wide.members.filter( m => m.type === 'panel' && m.side === 2 ).map( m => near( m.y1 - m.y0, o.toePanel, 1e-9 ) ), [ true ] );
	const headers = wide.members.filter( m => m.type === 'waler' && m.header );
	assert.equal( headers.length, 1 );
	assert.equal( headers[ 0 ].side, 2 );
	assert.ok( headers[ 0 ].ya - 0.1 > o.crown );
	assert.match( wide.summary, /1 header waler \(W360\)/ );
	assert.match( flagOf( wide, 'rail-opening-Trench 1' ).text, /run out to the corner post .*: a header waler along side 2 over the pipe carrying the corner posts/ );
	// A box trench 1.1 m wide: a post either side, held by the header.
	const narrow = pit( { method: 'slide-rail' }, { connections: [ into( base.levels, { method: 'box' } ) ] } ).plan;
	assert.equal( narrow.quantities.postCount.line, 2 );
	assert.equal( narrow.quantities.headers, 1 );
	assert.match( flagOf( narrow, 'rail-opening-Trench 1' ).text, /its posts held by a header waler along side 2/ );
	assert.ok( ! ids( narrow ).includes( 'rail-post-unbraced' ) );
	// Linear posts: the opening's posts strutted across to posts set opposite them.
	const linear = pit( { method: 'slide-rail', railPosts: 'linear' }, { connections: [ into( base.levels, { method: 'box' } ) ] } ).plan;
	const line = linear.members.filter( m => m.type === 'post' && m.kind === 'line' );
	assert.equal( line.length, 4 );
	const struts = linear.members.filter( m => m.type === 'strut' );
	for ( const post of line ) assert.ok( struts.some( m => near( m.a[ 1 ], post.at[ 1 ], 1e-9 ) && near( m.b[ 1 ], post.at[ 1 ], 1e-9 ) ), JSON.stringify( post.at ) );
	assert.equal( linear.quantities.headers, 0 );
	assert.ok( ! ids( linear ).includes( 'rail-post-unbraced' ) );
	// A vault on linear posts, a trench in through a long side: likewise.
	const v = pit( { type: 'vault', method: 'slide-rail' } );
	const vault = pit( { type: 'vault', method: 'slide-rail' }, { connections: [ into( v.levels, { method: 'box' } ) ] } ).plan;
	assert.ok( ! ids( vault ).includes( 'rail-post-unbraced' ) );
	assert.equal( vault.members.filter( m => m.type === 'strut' ).length, vault.members.filter( m => m.type === 'post' ).length / 2 );

} );

test( 'shored pits over 6 m: an engineer\'s design, a box within its maker\'s depth', () => {

	const box = pit( { method: 'box', depth: 8 } ).plan;
	assert.equal( box.stack.length, 4 );
	const over = flagOf( box, 'over-6m' );
	assert.equal( over.level, 'warn' );
	assert.match( over.text, /^8\.35 m deep, over 6 m: .*its maker tabulates it for/ );
	assert.equal( over.source, 'WorkSafeBC 20.78, 20.81(1)(f)' );
	// Between 6 m and slide rail's 7.5: warned too.
	const rail = pit( { method: 'slide-rail', depth: 6.5 } ).plan;
	assert.equal( flagOf( rail, 'over-6m' ).source, 'WorkSafeBC 20.78' );
	assert.ok( ! ids( rail ).includes( 'rail-deep' ) );
	assert.ok( ! ids( pit( { method: 'box' } ).plan ).includes( 'over-6m' ) );

} );

test( 'pits save their sheeting and posts only with the pits they go with', () => {

	const save = given => M.saveManhole( M.normaliseManhole( given ) );
	assert.deepEqual( save( { method: 'box', sheeting: 'none' } ), { type: 'manhole', method: 'box' } );
	assert.deepEqual( save( { sheeting: 'finform', railPosts: 'corner' } ), { type: 'manhole' } );
	assert.deepEqual( save( { method: 'hydraulic', sheeting: 'none', railPosts: 'linear' } ), { type: 'manhole', method: 'hydraulic', sheeting: 'none' } );
	assert.deepEqual( save( { method: 'slide-rail', sheeting: 'none', railPosts: 'linear' } ), { type: 'manhole', method: 'slide-rail', railPosts: 'linear' } );

} );

test( 'sheet piles: walers only where they clear the pipe, sheets sized along the run', () => {

	// 30 m falling from 7 m deep to 2 m: the lower level's walers stop where the trench gets too
	// shallow for them over the pipe, and the sheets get shorter with it.
	const { plan, params, geom } = shoring( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'sheet-piles', depthStart: 6.85, depthEnd: 1.85 } );
	const need = T.pipeRoom( params );
	assert.equal( plan.levels.length, 2 );
	for ( const m of plan.members.filter( m => m.type === 'waler' ) ) {

		for ( const [ [ s ], y ] of [ [ m.a, m.ya ], [ m.b, m.yb ] ] ) assert.ok( y - 0.36 - T.floorAt( geom.levels, params, s ) >= need - 0.2, `${ m.level } at ${ s }` );

	}

	const deeper = plan.members.filter( m => m.type === 'waler' && m.level === plan.levels[ 1 ] && m.side !== 0 );
	assert.ok( deeper.length && deeper.every( m => Math.max( m.a[ 0 ], m.b[ 0 ] ) < 15 ) );
	const lengths = Object.keys( plan.quantities.sheetsByLength ).map( Number );
	assert.ok( lengths.length > 1 );
	assert.equal( plan.quantities.sheetLength, Math.max( ...lengths ) );
	assert.match( plan.summary, /^\d+ sheets [\d.]+ to [\d.]+ m long/ );
	const walls = plan.members.filter( m => m.type === 'sheets' && m.side === 1 );
	assert.ok( walls[ 0 ].y0 < walls[ walls.length - 2 ].y0 );
	// The shored wall over the depth along it, not the deepest the whole way.
	assert.ok( near( plan.quantities.wall, 2 * 30 * ( 7 + 2 ) / 2, 1 ) );
	// The shallow end, where no level clears the pipe, a short cantilever: noted.
	assert.equal( flagOf( plan, 'sheets-cantilever' ).level, 'note' );

} );

test( 'sheet piles: a cantilever where no level clears the pipe', () => {

	// 1.15 m deep with a 36 in RCP: no strut fits over it, and none is needed.
	const rcp = shoring( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'sheet-piles', material: 'rcp', size: 36, ...deep( 1.15 ) } ).plan;
	assert.deepEqual( rcp.levels, [] );
	assert.equal( rcp.lowest, null );
	assert.ok( ! rcp.flags.some( f => f.level === 'stop' ) );
	assert.equal( rcp.quantities.struts, 0 );
	assert.ok( ! rcp.members.some( m => m.type === 'waler' || m.type === 'strut' ) );
	assert.equal( rcp.quantities.sheetLength, pileLength( 1, 1.15, 1.5 * 1.15 ) );
	assert.match( rcp.summary, /, a cantilever: no walers or struts;/ );
	// 4.3 m with a 3 m pipe on 0.6 m of bedding: a cantilever still, warned past 4 m.
	const big = shoring( { points: [ [ 0, 0 ], [ 30, 0 ] ], method: 'sheet-piles', material: 'custom', od: 3, bedding: 0.6, depthStart: 3.7, depthEnd: 3.7 } ).plan;
	assert.deepEqual( big.levels, [] );
	assert.equal( flagOf( big, 'sheets-cantilever' ).level, 'warn' );
	assert.ok( ! ids( big ).includes( 'pipe-clear' ) );

} );

test( 'slide rail: the top strut set higher for a big pipe, nothing across a closed bay', () => {

	// 2 m deep with a 36 in RCP: the strut's carriage up from 0.9 m under the rim to clear it.
	const { plan, params } = shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'slide-rail', material: 'rcp', size: 36, ...deep( 2 ) } );
	assert.ok( ! plan.flags.some( f => f.level === 'stop' ) );
	assert.equal( flagOf( plan, 'pipe-clear' ).level, 'note' );
	assert.ok( plan.lowest.height - plan.lowest.radius >= T.pipeRoom( params ) - 1e-9 );
	for ( const m of plan.members.filter( m => m.type === 'strut' ) ) assert.ok( - m.y >= 0.45 - 1e-9 && - m.y < 0.9, String( m.y ) );
	// 1.6 m: even 0.45 m under the rim doesn't clear it.
	assert.equal( flagOf( shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'slide-rail', material: 'rcp', size: 36, ...deep( 1.6 ) } ).plan, 'pipe-clear' ).level, 'stop' );
	// One 3 m bay, closed both ends: no struts across, and nothing in the way of the pipe.
	const one = shoring( { points: [ [ 0, 0 ], [ 3, 0 ] ], method: 'slide-rail', ...deep( 3 ) } ).plan;
	assert.equal( one.quantities.struts, 0 );
	assert.equal( one.lowest, null );
	assert.doesNotMatch( one.summary, /strut/ );
	assert.ok( ! ids( one ).includes( 'pipe-clear' ) );

} );

test( 'a sloped pit: the trench\'s shoring stops at the foot of its slope, the gap worded for it', () => {

	const mh = M.normaliseManhole( {} );
	const levels = M.manholeLevels( mh, 0 );
	// The trench's floor 0.2 m over the pit's (the base under the invert; the bedding's under both):
	// its slope, 1 : 1 as a manhole's pit is cut unless set, runs out that much further.
	const floor = levels.invert - 0.15;
	assert.ok( near( floor - levels.pitFloor, 0.2, 1e-9 ) );
	const at = junctionFace( mh, 0, [ 1, 0 ], 'MH1', floor - levels.pitFloor );
	assert.equal( at.system, null );
	assert.equal( at.sides, 'sloped' );
	assert.ok( near( at.face, ( 1.473 + 1.2 ) / 2 + 0.2, 0.001 ) );
	assert.ok( near( junctionFace( M.normaliseManhole( { slopeBy: 'soil', soil: 'C' } ), 0, [ 1, 0 ], 'MH1', 0.2 ).face, ( 1.473 + 1.2 ) / 2 + 1.5 * 0.2, 0.001 ) );
	// Stepped, 2.75 m deep in three 0.92 m risers, benches 1.375 m wide: on the first bench 1 m up.
	const bench = M.normaliseManhole( { method: 'bench' } );
	const stepped = junctionFace( bench, 0, [ 1, 0 ], 'MH1', 1 );
	assert.equal( stepped.sides, 'stepped' );
	assert.ok( near( stepped.face - junctionFace( bench, 0, [ 1, 0 ], 'MH1' ).face, 1.5 * 2.75 / 3, 1e-9 ) );
	assert.ok( near( junctionFace( bench, 0, [ 1, 0 ], 'MH1', 0.5 ).face, junctionFace( bench, 0, [ 1, 0 ], 'MH1' ).face, 1e-9 ) );
	// The gap to it said as the pit's, not its shoring's.
	const shores = shoring( { points: [ [ 0, 0 ], [ 20, 0 ] ], method: 'hydraulic', soil: 'A', ...deep( 3 ) }, 0, { start: at } ).plan;
	assert.match( flagOf( shores, 'junction-gap-start' ).text, /and the foot of MH1's pit \(sloped\)\.$/ );

} );

test( 'a boxed trench joined to a manhole: the gap there said once', () => {

	// Joined at both ends: the boxes run from the start, any room left is at the end's manhole.
	const { params, geom } = geometry( { points: [ [ 0, 0 ], [ 21, 0 ] ], method: 'box', ...deep( 3 ) } );
	geom.faces = { start: 1.7, end: 1.7 };
	const plan = trenchShoring( geom, params, { start: { face: 1.7, label: 'MH1', system: 'box' }, end: { face: 1.7, label: 'MH2', system: 'box' } } );
	assert.ok( plan.ends.end.gap > 0.05 );
	assert.ok( ids( plan ).includes( 'junction-gap-end' ) );
	assert.ok( ! T.trenchFlags( params, geom ).some( f => f.id.startsWith( 'box-ends' ) ) );
	// Not joined: said as the boxes' open end.
	const free = geometry( { points: [ [ 0, 0 ], [ 21, 0 ] ], method: 'box', ...deep( 3 ) } );
	assert.ok( T.trenchFlags( free.params, free.geom ).some( f => f.id.startsWith( 'box-ends' ) ) );

} );
