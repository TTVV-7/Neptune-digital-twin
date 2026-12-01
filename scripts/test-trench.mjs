// npm run test:trench: the trench design (src/trench-design.js) in Node, no browser. Its params,
// saved without their defaults; pipe sizes and the width they make; the path (lengths, the nearest
// point, sides, past the ends) and where a path drawn on the site goes; the levels (depth below the
// ground, fixed levels, a grade typed in, linked ends), which way a joined pipe runs, the floor and
// the crown; then the cut surface against numerical integration (a level trench with vertical
// sides, sloped sides, benches), on grade with the cover along it, round a bend, trench boxes leg by
// leg, the flags, and the pieces the terrain digs it in. The profile drawing (src/trench-profile.js): its lines are the levels' own
// numbers, labelled, a run through manholes, and the shoring as bands with its lowest member.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from '../src/trench-design.js';
import { fitExaggeration, profileDrawing, profileRun } from '../src/trench-profile.js';
import { trenchShoring } from '../src/trench-shoring.js';
import { boxRun, boxStack } from '../src/box-run.js';
import { CELL, cutProfile, normaliseExcavation } from '../src/excavation-design.js';

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;

// A trench's geometry on ground given as a function of s (or a number: flat).
function geometry( given, ground = 0, links = {} ) {

	const params = T.normaliseTrench( given );
	const length = T.pathOf( params.points ).length;
	const at = typeof ground === 'function' ? ground : () => ground;
	const n = Math.ceil( length / T.GROUND_STEP ) + 1;
	const along = Float64Array.from( { length: n }, ( _, k ) => at( Math.min( length, k * T.GROUND_STEP ) ) );
	return { params, geom: T.trenchGeometry( params, { along, step: T.GROUND_STEP }, links ) };

}

const STRAIGHT = [ [ 0, 0 ], [ 40, 0 ] ];
const L = [ [ 0, 0 ], [ 30, 0 ], [ 30, 40 ] ];

test( 'params: defaults filled in, clamped, and saved without them', () => {

	const points = [ [ 0, 0 ], [ 12.5, 3.25 ], [ 20, - 4 ] ];
	assert.deepEqual( T.saveTrench( T.normaliseTrench( { points } ) ), { points } );
	// A new trench saves its points and the soil's slope.
	assert.deepEqual( T.saveTrench( T.normaliseTrench( T.newTrenchParams( points ) ) ), { points, slopeBy: 'soil' } );
	// Every key, round and round again.
	const every = {
		points,
		carries: 'duct',
		material: 'rcp',
		size: 24,
		od: 0.5,
		ductWidth: 0.8,
		ductHeight: 0.6,
		invertBy: 'level',
		depthStart: 2.5,
		depthEnd: 3,
		invertStart: 10,
		invertEnd: 9.6,
		bedding: 0.2,
		clearance: 0.45,
		width: 1.5,
		minCover: 1.2,
		method: 'bench',
		soil: 'B',
		slopeBy: 'soil',
		slope: 1.5,
		benchHeight: 1,
		benchWidth: 1.5,
		startManhole: 'iabc12345',
		endManhole: 'i00000001',
		startDrop: 0.3,
		endDrop: 0.5,
		spoil: 'left',
	};
	const saved = T.saveTrench( T.normaliseTrench( every ) );
	assert.deepEqual( saved, every );
	assert.deepEqual( T.saveTrench( T.normaliseTrench( saved ) ), every );
	// Sizes snap to the material's table, the nearer of two.
	assert.ok( [ 6, 8 ].includes( T.normaliseTrench( { points, size: 7 } ).size ) );
	assert.equal( T.normaliseTrench( { points, size: 9.2 } ).size, 10 );
	assert.equal( T.normaliseTrench( { points, material: 'hdpe' } ).size, 12 );
	// Clamped, and nonsense left at the defaults.
	const clamped = T.normaliseTrench( { points, bedding: 3, clearance: - 1, depthStart: 0, minCover: 'x', method: 'shore', carries: 'water', startManhole: 'no spaces!' } );
	assert.deepEqual( [ clamped.bedding, clamped.clearance, clamped.depthStart, clamped.minCover, clamped.method, clamped.carries, clamped.startManhole ], [ 0.6, 0, 0.3, 0.9, 'slope', 'pipe', '' ] );
	// The path: to the centimetre, repeats left out, 2 to 50 points.
	assert.deepEqual( T.normaliseTrench( { points: [ [ 0.004, 0 ], [ 0, 0 ], [ 5.126, 1 ] ] } ).points, [ [ 0, 0 ], [ 5.13, 1 ] ] );
	assert.equal( T.normaliseTrench( { points: [ [ 0, 0 ] ] } ), null );
	assert.equal( T.normaliseTrench( { points: [ [ 0, 0 ], [ 0, 0 ] ] } ), null );
	assert.equal( T.normaliseTrench( {} ), null );
	const many = Array.from( { length: 51 }, ( _, i ) => [ i, i % 2 ] );
	assert.equal( T.normaliseTrench( { points: many } ).points.length, 50 );

} );

test( 'sizes: OD from the table, width from the OD and clearance', () => {

	const points = STRAIGHT;
	const pvc8 = T.normaliseTrench( { points } );
	assert.equal( T.pipeOf( pvc8 ).od, 0.2134 );
	assert.equal( T.pipeOf( pvc8 ).label, '8 in PVC (213 mm OD)' );
	assert.equal( T.trenchWidth( pvc8 ), 0.85 );
	// A trench box's panels, 0.12 m each side.
	assert.equal( T.trenchWidth( T.normaliseTrench( { points, method: 'box' } ) ), 1.1 );
	const rcp36 = T.normaliseTrench( { points, material: 'rcp', size: 36 } );
	assert.ok( near( T.outsideHeight( rcp36 ), 44 * 0.0254, 1e-9 ), String( T.outsideHeight( rcp36 ) ) );
	assert.equal( T.pipeOf( rcp36 ).label, '36 in RCP (1118 mm OD)' );
	assert.equal( T.trenchWidth( T.normaliseTrench( { points, width: 1.2 } ) ), 1.2 );
	const duct = T.normaliseTrench( { points, carries: 'duct', ductWidth: 0.5, ductHeight: 0.4 } );
	assert.equal( T.trenchWidth( duct ), 1.1 );
	assert.equal( T.outsideHeight( duct ), 0.4 );
	assert.equal( T.pipeOf( duct ).label, 'duct bank 0.50 × 0.40 m' );
	assert.equal( T.pipeOf( T.normaliseTrench( { points, material: 'custom', od: 0.3 } ) ).label, '300 mm OD pipe' );
	// RCP's B wall: ID / 12 + 1 in.
	for ( const pipe of T.PIPES.rcp ) assert.ok( near( pipe.od, ( pipe.size + 2 * ( pipe.size / 12 + 1 ) ) * 0.0254, 1e-4 ) );

} );

test( 'the path: lengths, nearest point, sides and past the ends', () => {

	const path = T.pathOf( L );
	assert.equal( path.length, 70 );
	assert.deepEqual( path.legs.map( leg => [ leg.s0, leg.s1 ] ), [ [ 0, 30 ], [ 30, 70 ] ] );
	// Going east (+u), the right is -v: 2 m north of it is on the left.
	let at = T.nearestOnPath( path, 15, 2 );
	assert.deepEqual( [ at.s, at.d, at.side, at.past ], [ 15, 2, - 1, 0 ] );
	assert.equal( T.nearestOnPath( path, 15, - 2 ).side, 1 );
	// Past the end: 5 m on along the last leg, 5 m across it.
	at = T.nearestOnPath( path, 35, 45 );
	assert.deepEqual( [ at.s, at.d, at.past ], [ 70, 5, 5 ] );
	// And before the start.
	at = T.nearestOnPath( path, - 3, 1 );
	assert.deepEqual( [ at.s, at.d, at.past ], [ 0, 1, 3 ] );
	// Round the outside of the bend: the distance to the corner.
	at = T.nearestOnPath( path, 33, - 4 );
	assert.equal( at.s, 30 );
	assert.equal( at.d, 5 );
	assert.equal( at.past, 0 );
	assert.deepEqual( T.pointAt( path, 50 ), [ 30, 20 ] );
	assert.equal( T.chainage( 20 ), '0+020' );
	assert.equal( T.chainage( 1234.4 ), '1+234' );

} );

test( 'pathPlacement is handles.js\'s withPoints\' sum', () => {

	const world = [ [ 1003.2, 207.5 ], [ 1040.71, 215.33 ], [ 1052.2, 260.1 ], [ 1012, 290 ] ];
	for ( const heading of [ 0, 30, 245 ] ) {

		const { east, north, points } = T.pathPlacement( world, heading );
		const rad = heading * Math.PI / 180;
		const [ cos, sin ] = [ Math.cos( rad ), Math.sin( rad ) ];
		// handles.js withPoints: the origin, plus each point turned by the heading.
		const back = points.map( ( [ u, v ] ) => [ east + u * cos + v * sin, north - u * sin + v * cos ] );
		// Both rounded to the centimetre: at most half a centimetre each way, in the trench's frame.
		for ( const [ i, [ e, n ] ] of back.entries() ) assert.ok( Math.hypot( e - world[ i ][ 0 ], n - world[ i ][ 1 ] ) <= 0.005 * Math.SQRT2 + 1e-9, `heading ${ heading }, point ${ i }: ${ e }, ${ n }` );
		// The origin is the middle of the box round them.
		const us = points.map( p => p[ 0 ] ), vs = points.map( p => p[ 1 ] );
		assert.ok( near( Math.min( ...us ) + Math.max( ...us ), 0, 0.02 ) && near( Math.min( ...vs ) + Math.max( ...vs ), 0, 0.02 ) );

	}

} );

test( 'levels: depth below the ground, fixed levels, or the start and a grade', () => {

	const depth = T.normaliseTrench( { points: STRAIGHT } );
	let levels = T.trenchLevels( depth, { groundStart: 10, groundEnd: 9 } );
	assert.ok( near( levels.invertStart, 8.2, 1e-9 ) && near( levels.invertEnd, 7.2, 1e-9 ) );
	assert.ok( near( levels.grade, 2.5, 1e-9 ) );
	assert.deepEqual( levels.from, { start: 'depth', end: 'depth' } );

	const fixed = T.normaliseTrench( { points: STRAIGHT, invertBy: 'level', invertStart: 10, invertEnd: 9.6 } );
	levels = T.trenchLevels( fixed, { groundStart: 12, groundEnd: 12 } );
	assert.ok( near( levels.grade, 1, 1e-9 ) );
	assert.deepEqual( levels.from, { start: 'level', end: 'level' } );
	assert.deepEqual( T.gradePatch( 0.5, fixed, levels ), { invertEnd: 9.8 } );
	// Just switched to levels, none saved: from the depths.
	levels = T.trenchLevels( T.normaliseTrench( { points: STRAIGHT, invertBy: 'level' } ), { groundStart: 12, groundEnd: 11 } );
	assert.deepEqual( [ levels.invertStart, levels.invertEnd ], [ 10.2, 9.2 ] );
	// By depth, a grade moves the end's depth.
	levels = T.trenchLevels( depth, { groundStart: 10, groundEnd: 9 } );
	assert.deepEqual( T.gradePatch( 1, depth, levels ), { depthEnd: 1.2 } );

	// The end linked to a manhole at 9.0: the start moves instead.
	levels = T.trenchLevels( fixed, { groundStart: 12, groundEnd: 12, end: { invert: 9 } } );
	assert.deepEqual( levels.from, { start: 'level', end: 'manhole' } );
	assert.deepEqual( T.gradePatch( 2, fixed, levels ), { invertStart: 9.8 } );
	// Both linked: nothing to set.
	levels = T.trenchLevels( fixed, { groundStart: 12, groundEnd: 12, start: { invert: 10 }, end: { invert: 9 } } );
	assert.deepEqual( T.gradePatch( 2, fixed, levels ), {} );

} );

test( 'leavesAt: a pipe leaves the manhole at its start when it falls to its end, at its end when it rises', () => {

	assert.equal( T.leavesAt( 'start', 0.5 ), true );
	assert.equal( T.leavesAt( 'end', 0.5 ), false );
	assert.equal( T.leavesAt( 'start', - 3 ), false );
	assert.equal( T.leavesAt( 'end', - 3 ), true );
	// Flat: out at its start.
	assert.equal( T.leavesAt( 'start', 0 ), true );
	assert.equal( T.leavesAt( 'end', 0 ), false );

} );

test( 'floor and crown: invert less bedding, invert plus OD', () => {

	const params = T.normaliseTrench( { points: STRAIGHT, invertBy: 'level', invertStart: 10, invertEnd: 9.6 } );
	const levels = T.trenchLevels( params, { groundStart: 12, groundEnd: 12 } );
	assert.ok( near( T.invertAt( levels, 20 ), 9.8, 1e-9 ) );
	assert.ok( near( T.floorAt( levels, params, 20 ), 9.65, 1e-9 ) );
	assert.ok( near( T.crownAt( levels, params, 20 ), 10.0134, 1e-9 ) );

} );

// --- the cut ---------------------------------------------------------------------------------------

// The volume under the ground: trenchDepthAt summed over a grid `step` apart.
function gridVolume( geom, step = CELL ) {

	const b = T.trenchBounds( geom, { s0: 0, s1: geom.path.length } );
	let sum = 0;
	for ( let u = Math.floor( b.minU / step ) * step; u <= b.maxU; u += step ) {

		for ( let v = Math.floor( b.minV / step ) * step; v <= b.maxV; v += step ) {

			const d = T.trenchDepthAt( geom, u, v );
			if ( d > 0 ) sum += d;

		}

	}

	return sum * step * step;

}

test( 'a straight, level trench with vertical sides digs w × D × L', () => {

	const { params, geom } = geometry( { points: STRAIGHT, slopeBy: 'custom', slope: 0 } );
	assert.equal( geom.width, 0.85 );
	assert.ok( near( geom.depthAt( 20 ), 1.95, 1e-9 ) && near( geom.maxDepth, 1.95, 1e-9 ) );
	// On the centreline the full depth: the vertical faces are averaged over a cell, not eased across
	// two as a pit's are, which would take some of it there.
	assert.ok( near( T.trenchDepthAt( geom, 20, 0 ), 1.95, 1e-9 ), String( T.trenchDepthAt( geom, 20, 0 ) ) );
	assert.equal( T.trenchDepthAt( geom, 20, 0.425 + CELL ), - Infinity );
	const volume = gridVolume( geom );
	assert.ok( near( volume, 0.85 * 1.95 * 40, 0.01 * 66.3 ), String( volume ) );
	const v = T.trenchVolumes( geom, params );
	assert.ok( near( v.cut, 66.3, 0.663 ), String( v.cut ) );
	assert.ok( near( v.bedding, 5.1, 1e-9 ) );
	assert.ok( near( v.pipe, 1.4307, 0.001 ) );
	assert.ok( near( v.backfill, 59.77, 0.7 ) );
	assert.ok( near( v.loose, 82.9, 0.9 ) );
	assert.ok( near( v.surplus, ( 5.1 + 1.4307 ) * 1.25, 0.002 ) );
	// The level the terrain digs to: the ground less the depth.
	assert.ok( near( T.trenchSurfaceAt( geom, 20, 0.1 ), - T.trenchDepthAt( geom, 20, 0.1 ), 1e-12 ) );
	assert.equal( T.trenchSurfaceAt( geom, 20, 5 ), Infinity );

} );

test( 'joined to manholes: the bedding and pipe counted only where they\'re laid, wall to wall', () => {

	const { params, geom } = geometry( { points: STRAIGHT, slopeBy: 'custom', slope: 0 } );
	const whole = T.trenchVolumes( geom, params );
	// Each end stops at a 1200 mm manhole's wall, 0.7366 m from its middle.
	const reach = 1.4732 / 2;
	geom.trim = { start: reach, end: reach };
	const v = T.trenchVolumes( geom, params );
	const od = T.outsideHeight( params );
	assert.ok( near( v.pipe, Math.PI / 4 * od ** 2 * ( 40 - 2 * reach ), 1e-9 ), String( v.pipe ) );
	assert.ok( near( v.bedding, 0.85 * 0.15 * ( 40 - 2 * reach ), 1e-9 ), String( v.bedding ) );
	// The cut is the same; what's not laid is backfilled.
	assert.equal( v.cut, whole.cut );
	assert.ok( near( v.backfill, v.cut - v.bedding - v.pipe, 1e-9 ) && v.backfill > whole.backfill );
	assert.ok( near( v.surplus, ( v.bedding + v.pipe ) * T.SWELL, 1e-9 ) );
	// Shorter than its two structures: nothing laid.
	geom.trim = { start: 25, end: 25 };
	assert.deepEqual( [ T.trenchVolumes( geom, params ).pipe, T.trenchVolumes( geom, params ).bedding ], [ 0, 0 ] );

} );

test( 'sloped sides: the cross-section is w·D + slope·D² away from the ends', () => {

	const { geom } = geometry( { points: STRAIGHT, slopeBy: 'custom', slope: 1 } );
	let area = 0;
	for ( let v = - 4; v <= 4; v += 0.01 ) area += Math.max( 0, T.trenchDepthAt( geom, 20, v ) ) * 0.01;
	assert.ok( near( area, 0.85 * 1.95 + 1.95 ** 2, 0.005 * 5.46 ), String( area ) );
	// Past the square end, along the centreline, it rises 1 : 1.
	for ( const past of [ 0.5, 1, 1.5 ] ) assert.ok( near( T.trenchDepthAt( geom, 40 + past, 0 ), 1.95 - past, 1e-9 ), `${ past } past the end` );
	// The whole: the sections plus the ends' wedges, as a sloped pit's volume.
	const { params } = geometry( { points: STRAIGHT, slopeBy: 'custom', slope: 1 } );
	const v = T.trenchVolumes( geom, params );
	const pit = 0.85 * 40 * 1.95 + 1 * 1.95 ** 2 * ( 0.85 + 40 ) + 4 / 3 * 1.95 ** 3;
	assert.ok( near( v.cut, pit, 1e-6 ), `${ v.cut } against ${ pit }` );
	assert.ok( near( gridVolume( geom ), pit, 0.015 * pit ), String( gridVolume( geom ) ) );

} );

test( 'benches: steps from the profile for the depth there', () => {

	// The floor falls from 1.2 m deep to 3 m deep along the trench.
	const { geom } = geometry( { points: STRAIGHT, method: 'bench', invertBy: 'level', invertStart: - 1.05, invertEnd: - 2.85 } );
	for ( const [ s, D ] of [ [ 0, 1.2 ], [ 40, 3 ] ] ) {

		assert.ok( near( geom.depthAt( s ), D, 1e-9 ) );
		const expect = cutProfile( normaliseExcavation( { method: 'bench', depth: D, slopeBy: 'soil' } ) );
		assert.equal( geom.profileAt( D ).steps, expect.steps, `${ D } m` );
		assert.equal( geom.profileAt( D ).rise, expect.rise );

	}

	// At 3 m: three risers of 1 m, benches 1.5 m: the top of the cut 2 × 1.5 m beyond the floor's edge.
	const half = geom.width / 2;
	assert.ok( T.trenchDepthAt( geom, 39, - ( half + 3 + CELL ) ) === - Infinity || T.trenchDepthAt( geom, 39, - ( half + 3 + CELL ) ) <= 0 );
	assert.ok( near( T.trenchDepthAt( geom, 39, - ( half + 2 ) ), 1, 0.05 ), String( T.trenchDepthAt( geom, 39, - ( half + 2 ) ) ) );

} );

test( 'on grade: the floor falls with the inverts, cover follows the ground', () => {

	const ground = s => s <= 20 ? 11.8 : 11.8 + ( s - 20 ) * 0.1;
	const { params, geom } = geometry( { points: STRAIGHT, invertBy: 'level', invertStart: 10, invertEnd: 9.6 }, ground );
	assert.ok( near( geom.depthAt( 0 ), 11.8 - 9.85, 1e-6 ) );
	assert.ok( near( geom.depthAt( 40 ), 13.8 - 9.45, 1e-6 ) );
	assert.ok( near( geom.maxDepth, 4.35, 1e-6 ) );
	let cover = T.coverAlong( geom, params );
	assert.ok( near( cover.least, 11.8 - 10.2134, 1e-6 ) && cover.at === 0, JSON.stringify( cover ) );
	assert.deepEqual( cover.under, [] );
	cover = T.coverAlong( geom, { ...params, minCover: 2 } );
	assert.equal( cover.under.length, 1 );
	assert.equal( cover.under[ 0 ][ 0 ], 0 );
	assert.ok( near( cover.under[ 0 ][ 1 ], 20 + 0.2134 / 0.11, 0.01 ), JSON.stringify( cover.under ) );
	// The surface follows the floor: at the centreline, the floor level.
	assert.ok( near( T.trenchSurfaceAt( geom, 30, 0 ), T.floorAt( geom.levels, params, 30 ), 0.01 ) );

} );

test( 'a bent path: the inside of the bend is dug once, the outside rounds', () => {

	const { geom } = geometry( { points: L } );
	const half = geom.width / 2;
	// The floor round the inside of the bend is cut all over.
	for ( let u = 30 - half; u <= 30 + half; u += 0.05 ) for ( let v = - half; v <= half; v += 0.05 ) assert.notEqual( T.trenchDepthAt( geom, u, v ), - Infinity, `${ u }, ${ v }` );
	// Across the outside corner, going round it, the depth changes smoothly.
	let last = null;
	for ( let a = - 90; a <= 0; a += 1 ) {

		const r = half + 1;
		const d = T.trenchDepthAt( geom, 30 + r * Math.cos( a * Math.PI / 180 ), r * Math.sin( a * Math.PI / 180 ) );
		if ( last !== null ) assert.ok( Math.abs( d - last ) < 0.05, `at ${ a }°: ${ last } to ${ d }` );
		last = d;

	}

} );

test( 'trench boxes: boxRun per leg, stacked for that leg\'s deepest', () => {

	const { params, geom } = geometry( { points: L, method: 'box' } );
	assert.equal( geom.width, 1.1 );
	assert.equal( geom.profileAt( 1.95 ).profile, 'vertical' );
	const boxes = T.trenchBoxes( geom );
	assert.equal( boxes.length, 2 );
	// Each leg's run stops clear of the bend, set back ( width / 2 ) × tan( 45° ) = 0.55 m, so the
	// boxes don't clash on its inside (they were laid in the whole leg before shoring came in).
	const setback = T.bendsOf( geom.path, geom.width )[ 0 ].setback;
	assert.ok( near( setback, 0.55, 1e-9 ) );
	assert.deepEqual( boxes[ 0 ].lengths, boxRun( 30 - setback ) );
	assert.deepEqual( boxes[ 1 ].lengths, boxRun( 40 - setback ) );
	for ( const box of boxes ) {

		assert.deepEqual( box.stack, boxStack( 1.95 ) );
		assert.equal( box.across, 1.1 );

	}

	// Sloped or stepped: none.
	assert.deepEqual( T.trenchBoxes( geometry( { points: L } ).geom ), [] );
	// Boxed: no flag for its vertical sides.
	assert.ok( ! T.trenchFlags( params, geom ).some( f => f.id === 'vertical' ) );

} );

test( 'flags: vertical and deep, thin cover, too wide for a box, too narrow for the pipe', () => {

	const flags = ( given, ground = 0 ) => {

		const { params, geom } = geometry( given, ground );
		return T.trenchFlags( params, geom );

	};
	const vertical = flags( { points: STRAIGHT, slopeBy: 'custom', slope: 0 } ).filter( f => f.id === 'vertical' );
	assert.equal( vertical.length, 1 );
	assert.match( vertical[ 0 ].text, /^1\.95 m deep with vertical sides/ );
	assert.equal( vertical[ 0 ].level, 'stop' );
	// Sloped for the soil: none.
	assert.ok( ! flags( { points: STRAIGHT, slopeBy: 'soil' } ).some( f => f.level === 'stop' ) );
	const cover = flags( { points: STRAIGHT, depthStart: 0.8, depthEnd: 0.8 } ).filter( f => f.id === 'cover' );
	assert.equal( cover.length, 1 );
	assert.match( cover[ 0 ].text, /^Cover under 0\.9 m: 0\.59 m over the pipe at its least \(0\+000\), from 0\+000 to 0\+040/ );
	const wide = flags( { points: STRAIGHT, method: 'box', width: 5 } ).filter( f => f.id === 'box-wide' );
	assert.equal( wide.length, 1 );
	assert.match( wide[ 0 ].text, /4\.76 m between the panels/ );
	assert.equal( flags( { points: STRAIGHT, depthStart: 7, depthEnd: 7, method: 'box' } ).filter( f => f.id === 'over-6m' ).length, 1 );
	// A width set by hand narrower than the pipe: a stop; than the pipe and its clearance: a warning.
	// Worked out (0) or wide enough, none.
	const narrow = ( given, level ) => {

		const found = flags( { points: STRAIGHT, slopeBy: 'soil', ...given } ).filter( f => f.id === 'too-narrow' );
		assert.deepEqual( found.map( f => f.level ), level ? [ level ] : [], JSON.stringify( given ) );
		return found[ 0 ]?.text;

	};
	assert.match( narrow( { material: 'rcp', size: 36, width: 0.5 }, 'stop' ), /^Too narrow: 0\.5 m, and the pipe is 1\.12 m across/ );
	assert.match( narrow( { width: 0.5 }, 'warn' ), /^Narrow: 0\.14 m each side of the pipe, under the 0\.3 m clearance/ );
	narrow( { width: 0 } );
	narrow( { material: 'rcp', size: 36 } );
	narrow( { width: 0.85 } );
	narrow( { width: 0.5, clearance: 0 } );
	// In a trench box, between its panels; a duct bank by its width.
	assert.match( narrow( { method: 'box', width: 0.4 }, 'stop' ), /^Too narrow: 0\.16 m between the panels, and the pipe is 0\.21 m across/ );
	narrow( { method: 'box' } );
	assert.match( narrow( { carries: 'duct', ductWidth: 0.8, width: 1 }, 'warn' ), /0\.1 m each side of the duct bank/ );

} );

test( 'pieces: no longer than 50 m, covering the path', () => {

	const { geom } = geometry( { points: [ [ 0, 0 ], [ 80, 0 ], [ 80, 50 ] ] } );
	assert.equal( geom.path.length, 130 );
	assert.deepEqual( geom.pieces, [ { s0: 0, s1: 50 }, { s0: 50, s1: 100 }, { s0: 100, s1: 130 } ] );
	const whole = T.trenchBounds( geom, { s0: 0, s1: 130 } );
	const boxes = geom.pieces.map( piece => T.trenchBounds( geom, piece ) );
	for ( const b of boxes ) assert.ok( b.minU >= whole.minU && b.maxU <= whole.maxU && b.minV >= whole.minV && b.maxV <= whole.maxV );
	for ( let s = 0; s <= 130; s += 0.5 ) {

		const [ u, v ] = T.pointAt( geom.path, s );
		assert.ok( boxes.some( b => u >= b.minU && u <= b.maxU && v >= b.minV && v <= b.maxV ), `s = ${ s }` );

	}

	// Every point the trench cuts is in a piece's box.
	for ( let u = - 15; u <= 95; u += 0.7 ) {

		for ( let v = - 15; v <= 65; v += 0.7 ) {

			if ( T.trenchDepthAt( geom, u, v ) === - Infinity ) continue;
			assert.ok( boxes.some( b => u >= b.minU && u <= b.maxU && v >= b.minV && v <= b.maxV ), `${ u }, ${ v } cut outside every piece` );

		}

	}

} );

test( 'profile: the floor, pipe and cover lines are the levels\' own numbers', () => {

	// 10.00 to 9.60 over 40 m (1 %), a bend at 30 m, ground at 11.8 then rising to 13.8.
	const { params, geom } = geometry( { points: [ [ 0, 0 ], [ 30, 0 ], [ 30, 10 ] ], invertBy: 'level', invertStart: 10, invertEnd: 9.6 }, s => s <= 20 ? 11.8 : 11.8 + ( s - 20 ) / 10 );
	const drawing = profileDrawing( [ { geom, params } ] );
	for ( const [ line, read ] of [ [ drawing.floor, s => T.floorAt( geom.levels, params, s ) ], [ drawing.crown, s => T.crownAt( geom.levels, params, s ) ], [ drawing.invert, s => T.invertAt( geom.levels, s ) ] ] ) {

		assert.equal( line.length, 1 );
		// Its ends and the bend.
		assert.deepEqual( line[ 0 ].map( p => p[ 0 ] ), [ 0, 30, 40 ] );
		for ( const [ s, y ] of line[ 0 ] ) assert.ok( near( y, read( s ), 1e-9 ), `${ s }: ${ y }` );

	}

	for ( const [ s, y ] of drawing.cover[ 0 ] ) assert.ok( near( y, T.crownAt( geom.levels, params, s ) + 0.9, 1e-9 ) );
	for ( const [ s, y ] of drawing.ground[ 0 ] ) assert.ok( near( y, T.groundAlong( geom, s ), 1e-9 ) );
	const texts = drawing.labels.map( l => l.text );
	for ( const text of [ 'INV 10.00', 'INV 9.60', '40.0 m @ 1.00 %', 'GRD 11.80', 'GRD 13.80' ] ) assert.ok( texts.includes( text ), `${ text } in ${ texts }` );
	// The least cover is at the start: 11.8 − 10.2134.
	const cover = drawing.labels.find( l => l.id === 'cover-0' );
	assert.equal( cover.s, 0 );
	assert.equal( cover.kind, 'cover' );
	assert.ok( near( cover.value, 1.5866, 1e-4 ) );
	// Under the minimum it's said, in red.
	const thin = geometry( { points: STRAIGHT, depthStart: 0.6, depthEnd: 1.5 } );
	assert.equal( profileDrawing( [ thin ] ).labels.find( l => l.id === 'cover-0' ).kind, 'cover-low' );
	// Chainage every 5 m on 40 m (at most a dozen), and the box round it all.
	assert.deepEqual( drawing.ticks.map( t => t.text ), [ '0+000', '0+005', '0+010', '0+015', '0+020', '0+025', '0+030', '0+035', '0+040' ] );
	assert.ok( near( drawing.box.y1, 13.8, 1e-9 ) && near( drawing.box.y0, 9.45, 1e-9 ) );

} );

test( 'profile: drawn the other way, levels and grade turned round', () => {

	const { params, geom } = geometry( { points: STRAIGHT, invertBy: 'level', invertStart: 10, invertEnd: 9.6 }, 12 );
	const drawing = profileDrawing( [ { geom, params, reversed: true } ] );
	assert.deepEqual( drawing.invert[ 0 ], [ [ 0, 9.6 ], [ 40, 10 ] ] );
	assert.ok( drawing.labels.some( l => l.text === '40.0 m @ -1.00 %' ) );

} );

test( 'profile: 5 : 1 where it reads, more for a long flat run, less for a short deep one', () => {

	assert.equal( fitExaggeration( { s0: 0, s1: 40, y0: 9, y1: 12 }, 560 ), 5 );
	assert.ok( fitExaggeration( { s0: 0, s1: 1000, y0: 9, y1: 12 }, 560 ) > 5 );
	assert.ok( fitExaggeration( { s0: 0, s1: 8, y0: 0, y1: 6 }, 560 ) < 5 );

} );

test( 'a run: MH1 – trench – MH2 – trench – MH3, one drawing, each rim and invert labelled', () => {

	const structure = ( label, rim, invert ) => ( { label, rim, invert, bottom: invert - 0.2, width: 1.473 } );
	const structures = new Map( [ [ 'm1', structure( 'MH1', 12, 9.8 ) ], [ 'm2', structure( 'MH2', 12, 9.6 ) ], [ 'm3', structure( 'MH3', 12.2, 9.2 ) ] ] );
	// The first drawn MH1 to MH2, the second MH3 back to MH2 (reversed in the run).
	const a = geometry( { points: STRAIGHT, invertBy: 'level', invertStart: 9.8, invertEnd: 9.6, startManhole: 'm1', endManhole: 'm2' }, 12 );
	const b = geometry( { points: [ [ 0, 0 ], [ 30, 0 ] ], invertBy: 'level', invertStart: 9.2, invertEnd: 9.9, startManhole: 'm3', endManhole: 'm2', endDrop: 0.3 }, 12 );
	const trenches = [ { key: 'a', params: a.params }, { key: 'b', params: b.params } ];
	// It runs the way the trench it starts from was drawn.
	const order = first => profileRun( first, { trenches, structures } ).map( r => [ r.key, r.reversed, r.start?.label ?? null, r.end?.label ?? null ] );
	assert.deepEqual( order( trenches[ 0 ] ), [ [ 'a', false, 'MH1', 'MH2' ], [ 'b', true, 'MH2', 'MH3' ] ] );
	assert.deepEqual( order( trenches[ 1 ] ), [ [ 'b', false, 'MH3', 'MH2' ], [ 'a', true, 'MH2', 'MH1' ] ] );

	const run = profileRun( trenches[ 0 ], { trenches, structures } );
	const byKey = { a, b };
	const drawing = profileDrawing( run.map( r => ( { ...byKey[ r.key ], reversed: r.reversed, start: r.start, end: r.end } ) ) );
	// Chainage runs on through MH2: 40 + 30 m, three structures in order.
	assert.equal( drawing.length, 70 );
	assert.deepEqual( drawing.structures.map( st => [ st.label, st.s ] ), [ [ 'MH1', 0 ], [ 'MH2', 40 ], [ 'MH3', 70 ] ] );
	const texts = drawing.labels.map( l => l.text );
	for ( const text of [ 'MH1 RIM 12.00 / INV 9.80', 'MH2 RIM 12.00 / INV 9.60', 'MH3 RIM 12.20 / INV 9.20', '40.0 m @ 0.50 %', '30.0 m @ 2.33 %', 'IN 9.90 (drop 0.30)' ] ) assert.ok( texts.includes( text ), `${ text } in ${ texts }` );
	// The second trench reversed: from 9.9 at MH2 down to 9.2 at MH3.
	assert.deepEqual( drawing.invert[ 1 ], [ [ 40, 9.9 ], [ 70, 9.2 ] ] );
	// The ends' structures are labelled inward.
	assert.deepEqual( drawing.labels.filter( l => l.kind === 'structure' ).map( l => l.align ), [ 'start', 'middle', 'end' ] );

} );

test( 'the run stops at a junction of three, and at an end not linked', () => {

	const structures = new Map( [ [ 'm1', { label: 'MH1', rim: 12, invert: 9, bottom: 8.8, width: 1.5 } ] ] );
	const t = ( key, start, end ) => ( { key, params: T.normaliseTrench( { points: STRAIGHT, startManhole: start, endManhole: end } ) } );
	const trenches = [ t( 'a', '', 'm1' ), t( 'b', 'm1', '' ), t( 'c', 'm1', '' ) ];
	assert.deepEqual( profileRun( trenches[ 0 ], { trenches, structures } ).map( r => r.key ), [ 'a' ] );
	assert.deepEqual( profileRun( trenches[ 0 ], { trenches: trenches.slice( 0, 2 ), structures } ).map( r => r.key ), [ 'a', 'b' ] );
	// Linked to a manhole that isn't there: it stops.
	assert.deepEqual( profileRun( trenches[ 0 ], { trenches: trenches.slice( 0, 2 ), structures: new Map() } ).map( r => r.key ), [ 'a' ] );

} );

test( 'profile: the shoring as bands, the lowest member over the pipe', () => {

	const { params, geom } = geometry( { points: STRAIGHT, method: 'box', depthStart: 2.85, depthEnd: 2.85 }, 12 );
	const shoring = trenchShoring( geom, params );
	const boxes = shoring.legs.flatMap( leg => leg.bays );
	const drawing = profileDrawing( [ { geom, params, shoring } ] );
	// One band a box, from its floor to the top of its stack.
	assert.equal( drawing.shoring.length, boxes.length );
	for ( const [ k, band ] of drawing.shoring.entries() ) {

		assert.ok( near( band.s0, boxes[ k ].s0, 1e-9 ) && near( band.s1, boxes[ k ].s1, 1e-9 ) );
		assert.ok( near( band.bottom, boxes[ k ].floor, 1e-9 ) );
		assert.ok( near( band.top - band.bottom, boxes[ k ].stack.reduce( ( sum, ft ) => sum + ft * 0.3048, 0 ), 1e-9 ) );

	}

	// The lowest spreaders: the floor and the plan's height over each box.
	assert.equal( drawing.lowest.length, 1 );
	assert.ok( drawing.lowest[ 0 ].clear );
	for ( const [ k, [ s, y ] ] of drawing.lowest[ 0 ].points.entries() ) {

		assert.ok( near( s, ( boxes[ k ].s0 + boxes[ k ].s1 ) / 2, 1e-9 ) );
		assert.ok( near( y, T.floorAt( geom.levels, params, s ) + shoring.lowest.height, 1e-9 ) );

	}

	assert.equal( drawing.labels.find( l => l.id === 'shoring-0' ).text, 'trench boxes, spreaders 1.20 m up' );
	// Drawn the other way: the boxes turned round.
	const reversed = profileDrawing( [ { geom, params, shoring, reversed: true } ] );
	const spans = list => list.map( pair => pair.map( s => Math.round( s * 1000 ) ) ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	assert.deepEqual( spans( reversed.shoring.map( band => [ band.s0, band.s1 ] ) ), spans( drawing.shoring.map( band => [ 40 - band.s1, 40 - band.s0 ] ) ) );
	// A 36 in RCP under hydraulic shores: the lowest cylinder can't clear it, said in red.
	const rcp = geometry( { points: STRAIGHT, method: 'hydraulic', material: 'rcp', size: 36, soil: 'A', depthStart: 2.85, depthEnd: 2.85 }, 12 );
	const short = profileDrawing( [ { ...rcp, shoring: trenchShoring( rcp.geom, rcp.params ) } ] );
	assert.equal( short.lowest[ 0 ].clear, false );
	assert.equal( short.labels.find( l => l.id === 'shoring-0' ).kind, 'shoring-short' );
	// Sheet piles: one band a leg, standing 1 m out of the ground.
	const piled = geometry( { points: STRAIGHT, method: 'sheet-piles', depthStart: 2.85, depthEnd: 2.85 }, 12 );
	const walls = profileDrawing( [ { ...piled, shoring: trenchShoring( piled.geom, piled.params ) } ] );
	assert.equal( walls.shoring.length, 1 );
	assert.ok( near( walls.shoring[ 0 ].top, 13, 1e-9 ) );
	// One slide rail bay closed at both ends: nothing across it, so no line for the lowest member.
	const bay = geometry( { points: [ [ 0, 0 ], [ 3, 0 ] ], method: 'slide-rail', depthStart: 2.85, depthEnd: 2.85 }, 12 );
	const closed = profileDrawing( [ { ...bay, shoring: trenchShoring( bay.geom, bay.params ) } ] );
	assert.equal( closed.shoring.length, 1 );
	assert.deepEqual( closed.lowest, [] );
	assert.equal( closed.labels.find( l => l.id === 'shoring-0' ).text, 'slide rail, nothing across' );
	// A run without shoring has neither.
	const plain = profileDrawing( [ { geom, params } ] );
	assert.deepEqual( [ plain.shoring, plain.lowest ], [ [], [] ] );
	assert.ok( ! plain.labels.some( l => l.kind.startsWith( 'shoring' ) ) );

} );
