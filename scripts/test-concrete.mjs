// npm run test:concrete: the concrete designs in Node, no browser. Sizes (src/concrete-sizes.js):
// plywood and lumber from their published figures, the three-span checks and the steps spacings are
// rounded down to, ordering and exposure minimums. The fresh concrete's pressure on forms
// (src/form-pressure.js) by ACI 347, and the fastest pour a rating takes. Footings and walls as pours
// (src/concrete-design.js): volumes and form areas a super would check by hand, saved only where
// they're set, the saved format pinned byte for byte, a wall drawn over a footing standing on it, and
// the flags. Their forms (src/formwork-design.js): stud, waler and tie spacing from the pressure,
// panels past their rating, braces and kickers, footing boards and stakes, and the members drawn
// being what's counted; and drawn at real size (src/formwork-runs.js).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as S from '../src/concrete-sizes.js';
import * as P from '../src/form-pressure.js';
import * as D from '../src/concrete-design.js';
import { polygonArea } from '../src/polygon.js';

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;
const within = ( a, b, fraction ) => Math.abs( a - b ) <= Math.abs( b ) * fraction;

test( 'sizes: plywood and lumber from their published figures', () => {

	// 3/4 in Plyform, per metre of width.
	const ply = S.PLY.plyform;
	assert.ok( within( ply.M, 325.5, 0.005 ), `M ${ ply.M }` );
	assert.ok( within( ply.EI, 3092, 0.005 ), `EI ${ ply.EI }` );
	assert.ok( within( ply.V, 7552, 0.005 ), `V ${ ply.V }` );
	// A 2x4 stud, side by side with others.
	const stud = S.lumberMember( '2x4', { repetitive: true } );
	assert.ok( within( stud.M, 652.8, 0.005 ), `M ${ stud.M }` );
	assert.ok( within( stud.EI, 21533, 0.005 ), `EI ${ stud.EI }` );
	assert.ok( within( stud.V, 2627, 0.005 ), `V ${ stud.V }` );
	// Double walers: not repetitive.
	assert.ok( within( S.lumberMember( '2x4', { plies: 2 } ).M, 1135, 0.005 ) );
	const waler = S.lumberMember( '2x6', { plies: 2 } );
	assert.ok( within( waler.M, 2430, 0.005 ), `M ${ waler.M }` );
	assert.ok( within( waler.EI, 167113, 0.005 ), `EI ${ waler.EI }` );

} );

test( 'three spans: what governs, and the steps', () => {

	const at = kPa => S.spanLimit( kPa * 1000, S.PLY.plyform, { support: 0.038 } );
	const ply = at( 49.56 );
	assert.ok( near( ply.bending, 0.256, 0.001 ) && near( ply.deflection, 0.293, 0.001 ) && near( ply.shear, 0.292, 0.001 ), JSON.stringify( ply ) );
	assert.equal( ply.governs, 'bending' );
	assert.ok( near( ply.span, 0.256, 0.001 ) );
	assert.ok( near( S.stepDown( ply.span, S.STEPS.studs ), 10 * S.INCH, 1e-9 ) );
	const low = at( 30 );
	assert.ok( near( low.span, 0.329, 0.001 ) );
	assert.ok( near( S.stepDown( low.span, S.STEPS.studs ), 12 * S.INCH, 1e-9 ) );
	assert.equal( S.stepDown( 0.1, S.STEPS.studs ), null );

} );

test( 'concrete: order rounding, yd³, exposure minimums', () => {

	assert.equal( S.orderOf( 5.04 ), 5.25 );
	assert.equal( S.orderOf( 5.0 ), 5.0 );
	assert.equal( ( 4.8 / S.YD3 ).toFixed( 2 ), '6.28' );
	assert.equal( S.EXPOSURES[ 'C-1' ].fc, 35 );
	assert.equal( S.EXPOSURES.N.fc, 0 );
	assert.ok( near( S.slabDeadLoad( 0.2, 2400 ), 4.8, 1e-9 ) );
	assert.equal( Object.keys( S.FC ).length, 8 );

} );

test( 'pressure: ACI 347 by rate, temperature and chemistry', () => {

	const wall = ( height, rate, more = {} ) => P.formPressure( { element: 'wall', height, rate, temp: 10, ...more } );
	const is = ( p, design, formula ) => {

		assert.ok( near( p.design, design, 0.005 ), `${ p.design } kPa, not ${ design }` );
		assert.equal( p.formula, formula );

	};
	is( wall( 2.4, 1.5 ), 49.56, 'rate' );
	is( wall( 3.0, 1.5 ), 49.56, 'rate' );
	is( wall( 3.6, 2 ), 63.67, 'rate' );
	is( wall( 3.6, 2, { temp: 25 } ), 43.88, 'rate' );
	// Over 4.2 m deep: the second formula.
	is( wall( 5, 1 ), 57.56, 'tall' );
	is( wall( 2.4, 0.5 ), 30.00, 'least' );
	// 7.2 + 1156/27.8 + 244 × 3/27.8 = 75.1, capped at ρ g h.
	is( wall( 1.2, 3 ), 28.25, 'head' );
	is( P.formPressure( { element: 'column', height: 3, rate: 10, temp: 10 } ), 70.63, 'head' );
	is( P.formPressure( { element: 'column', height: 4, rate: 2, temp: 10 } ), 63.67, 'column' );
	// A retarder: 1.2 × 49.56 = 59.47, over the head.
	is( wall( 2.4, 1.5, { cement: 'gu-retarded' } ), 56.51, 'head' );
	is( wall( 3.6, 0.5, { placement: 'full-head' } ), 2400 * 9.81 * 3.6 / 1000, 'head' );
	is( wall( 6, 5 ), 2400 * 9.81 * 6 / 1000, 'head' );
	assert.deepEqual( [ 1900, 2000, 2300, 2500 ].map( d => Math.round( P.unitWeightCoefficient( d ) * 1000 ) / 1000 ), [ 0.909, 0.931, 1, 1.078 ] );
	assert.deepEqual( [ 'gu', 'gu-retarded', 'blend', 'blend-retarded', 'high-scm' ].map( P.chemistryCoefficient ), [ 1, 1.2, 1.2, 1.4, 1.4 ] );

} );

test( 'pressure: the fastest pour a rating takes', () => {

	// 1.85 m/h gives 59.44 kPa, 1.9 gives 60.85.
	assert.equal( P.maxRate( 60, { element: 'wall', height: 3.6, temp: 10 } ), 1.85 );
	// The full head of a 2.4 m wall is 56.51.
	assert.equal( P.maxRate( 80, { element: 'wall', height: 2.4, temp: 10 } ), Infinity );
	assert.equal( P.maxRate( 20, { element: 'wall', height: 3.6, temp: 10 } ), 0 );

} );

// --- footings and walls as pours -------------------------------------------------------------------

const strip = ( points, more = {} ) => D.normaliseFooting( { points, ...more } );
const wall = ( points, more = {} ) => D.normaliseWall( { points, ...more } );

test( 'footings and walls: volumes and form areas a super would check', () => {

	// A 20 m strip 0.6 × 0.3: 3.60 m³, its sides and ends 2 × 20 × 0.3 + 2 × 0.6 × 0.3 = 12.36 m².
	const s = D.pourShape( D.FOOTING, strip( [ [ 0, 0 ], [ 0, 20 ] ] ) );
	assert.ok( near( s.volume, 3.6, 1e-9 ) && near( s.contact, 12.36, 1e-9 ) );
	assert.equal( D.pourShape( D.FOOTING, strip( [ [ 0, 0 ], [ 0, 20 ] ], { forms: 'earth' } ) ).contact, 0 );
	// An L of 10 + 10 m: 12.0 m² on plan, and its mitred outline the same.
	const l = strip( [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ] ] );
	assert.ok( near( D.pourShape( D.FOOTING, l ).area, 12, 1e-9 ) );
	assert.ok( near( polygonArea( D.stripOutline( l.points, 0.6 )[ 0 ] ), 12, 1e-9 ) );
	// A 10 m wall 0.2 × 2.4: 4.80 m³ (6.28 yd³), 2 × 10 × 2.4 + 2 × 0.2 × 2.4 = 48.96 m² of form, 5 %
	// waste 5.04, ordered 5.25.
	const w = wall( [ [ 0, 0 ], [ 10, 0 ] ] );
	const ws = D.pourShape( D.WALL, w );
	assert.ok( near( ws.volume, 4.8, 1e-9 ) && near( ws.contact, 48.96, 1e-9 ) );
	const order = D.concreteOrder( D.WALL, w, ws.volume );
	assert.ok( near( order.total, 5.04, 1e-9 ) && order.order === 5.25 && order.yd3.toFixed( 2 ) === '6.28' && order.waste === 5 );
	// A 10 × 10 m loop: its centreline 40 m, 19.20 m³, 192 m² of form and no ends.
	const loop = D.pourShape( D.WALL, wall( [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ], [ 0, 0 ] ] ) );
	assert.ok( near( loop.length, 40, 1e-9 ) && near( loop.volume, 19.2, 1e-9 ) && near( loop.contact, 192, 1e-9 ) && loop.ends === 0 );
	// Its rings: outside 10.2 square, inside 9.8; between them 8 m² = 0.2 × 40.
	const rings = loop.outline.map( polygonArea ).sort( ( a, b ) => a - b );
	assert.ok( near( rings[ 1 ] - rings[ 0 ], 8, 1e-9 ), String( rings ) );
	// A 1.5 × 1.5 × 0.4 pad: 0.90 m³, 6 × 0.4 = 2.4 m² of form; cast against the earth, 10 % waste.
	const pad = D.normaliseFooting( { shape: 'pad', width: 1.5, length: 1.5, depth: 0.4 } );
	const ps = D.pourShape( D.FOOTING, pad );
	assert.ok( near( ps.volume, 0.9, 1e-9 ) && near( ps.contact, 2.4, 1e-9 ) );
	assert.equal( D.concreteOrder( D.FOOTING, { ...pad, forms: 'earth' }, ps.volume ).waste, 10 );
	// Levels: on the ground, at a level, on a footing's top.
	assert.deepEqual( D.pourLevels( D.FOOTING, pad, 100 ), { bottom: 100, top: 100.4, ground: 100 } );
	assert.equal( D.pourLevels( D.FOOTING, { ...pad, levelBy: 'level', bottom: 98 }, 100 ).top, 98.4 );
	assert.equal( D.pourLevels( D.WALL, { ...w, levelBy: 'footing' }, 100, { footingTop: 100.3 } ).bottom, 100.3 );
	assert.equal( D.pourLevels( D.WALL, { ...w, levelBy: 'footing' }, 100 ).bottom, 100 );

} );

test( 'new pours save only what\'s set', () => {

	const points = [ [ 0, - 5 ], [ 0, 5 ] ];
	const kinds = [ [ D.FOOTING, D.normaliseFooting, D.saveFooting ], [ D.WALL, D.normaliseWall, D.saveWall ] ];
	assert.deepEqual( D.saveFooting( D.normaliseFooting( D.newFootingParams( points, 'F1' ) ) ), { label: 'F1', points } );
	assert.deepEqual( D.saveFooting( D.normaliseFooting( D.newPadParams( 'F1' ) ) ), { label: 'F1', shape: 'pad' } );
	assert.deepEqual( D.saveWall( D.normaliseWall( D.newWallParams( points, 'W1' ) ) ), { label: 'W1', points } );
	// Round trips, and with every key changed.
	const changed = {
		[ D.FOOTING ]: { label: 'F9', fc: 32, exposure: 'S-2', code: 'aci', cover: 60, aggregate: 28, waste: 8, stage: 'poured', shape: 'pad', points, width: 2, length: 3, depth: 0.5, levelBy: 'level', bottom: 12.5, forms: 'ply', rate: 2.5, temp: 20, density: 2300, cement: 'blend', placement: 'full-head' },
		[ D.WALL ]: { label: 'W9', fc: 35, exposure: 'C-1', code: 'aci', cover: 50, aggregate: 14, waste: 0, stage: 'stripped', points, thickness: 0.3, height: 3.6, levelBy: 'footing', bottom: 10, on: 'iabc12345', forms: 'gang', ply: 'formply', stud: '2x6', waler: '2x6', tie: 'she-bolt', braces: 'left', rate: 2, temp: 25, density: 2200, cement: 'high-scm', placement: 'full-head' },
	};
	for ( const [ kind, normalise, save ] of kinds ) {

		for ( const p of [ normalise( { points } ), normalise( changed[ kind ] ) ] ) assert.deepEqual( normalise( save( p ) ), p, kind );
		const all = normalise( changed[ kind ] );
		for ( const key of Object.keys( D.defaultsFor( kind ) ) ) assert.notDeepEqual( all[ key ], D.defaultsFor( kind )[ key ], `${ kind } ${ key } changed` );

	}

	// Junk normalises to the defaults, or the least.
	const junk = D.normaliseFooting( { forms: 'x', depth: - 1, fc: 27, exposure: 'Z', shape: 'round', stage: 'x', points: 'x' } );
	assert.equal( junk.forms, 'lumber' );
	assert.equal( junk.depth, 0.1 );
	assert.equal( junk.fc, 25 );
	assert.equal( junk.exposure, 'N' );
	assert.equal( junk.shape, 'strip' );
	assert.equal( junk.stage, 'formed' );
	assert.equal( junk.points.length, 2 );
	assert.equal( D.normaliseWall( { tie: 'rope', thickness: 9 } ).tie, 'snap' );
	assert.equal( D.normaliseWall( { thickness: 9 } ).thickness, 1.5 );
	// A loop stays a loop; points to the centimetre, repeats dropped, at most 50.
	assert.ok( D.isLoop( D.normaliseWall( { points: [ [ 0, 0 ], [ 5, 0 ], [ 5, 5 ], [ 0, 0 ] ] } ).points ) );
	assert.deepEqual( D.normaliseWall( { points: [ [ 0.123, 0 ], [ 0.12, 0 ], [ 5, 0 ] ] } ).points, [ [ 0.12, 0 ], [ 5, 0 ] ] );
	assert.equal( D.normaliseWall( { points: Array.from( { length: 60 }, ( _, i ) => [ i, 0 ] ) } ).points.length, 50 );
	assert.equal( D.nextLabel( D.FOOTING, [ 'F1', 'F3', 'W7', 'f2' ] ), 'F4' );
	assert.equal( D.nextLabel( D.WALL, [ 'F1' ] ), 'W1' );

} );

// Saved pours, as saved: from here on the format's contract. Slabs, columns and their bars (later
// sections) add keys whose absence means what these already are, and these keep round-tripping.
const SAVED = [
	{ kind: 'footing', params: { label: 'F1', points: [ [ 0, - 10 ], [ 0, 10 ] ] } },
	{ kind: 'footing', params: { label: 'F2', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], width: 0.9, depth: 0.45, forms: 'earth' } },
	{ kind: 'footing', params: { label: 'F3', shape: 'pad', width: 2.4, length: 2.4, depth: 0.6, levelBy: 'level', bottom: 98.25 } },
	{ kind: 'footing', params: { label: 'F4', points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 6 ] ], width: 1.2, depth: 0.9, forms: 'ply', rate: 3 } },
	{ kind: 'concrete-wall', params: { label: 'W1', points: [ [ 0, - 9.5 ], [ 0, 9.5 ] ], levelBy: 'footing', on: 'i3k2z8q1' } },
	{ kind: 'concrete-wall', params: { label: 'W2', points: [ [ 0, 0 ], [ 8, 0 ] ], height: 3, forms: 'hand-set', braces: 'left' } },
	{ kind: 'concrete-wall', params: { label: 'W3', fc: 35, exposure: 'C-1', code: 'aci', cover: 50, aggregate: 14, waste: 7.5, points: [ [ 0, 0 ], [ 20, 0 ], [ 20, 10 ] ], thickness: 0.3, height: 3.6, forms: 'gang', rate: 2, temp: 25, density: 2300, cement: 'blend-retarded', placement: 'full-head' } },
	{ kind: 'concrete-wall', params: { label: 'Core A', stage: 'poured', points: [ [ 0, 0 ], [ 0, 6 ] ], ply: 'formply', stud: '2x6', waler: '2x6', tie: 'coil' } },
];

test( 'the saved format: SAVED round-trips byte for byte', () => {

	for ( const { kind, params } of SAVED ) {

		const [ normalise, save ] = kind === D.WALL ? [ D.normaliseWall, D.saveWall ] : [ D.normaliseFooting, D.saveFooting ];
		assert.equal( JSON.stringify( save( normalise( params ) ) ), JSON.stringify( params ), params.label );

	}

} );

test( 'a wall drawn over a strip footing stands on it', () => {

	// A footing along the north axis, 0.6 wide; a wall down its middle.
	const footings = [ { id: 'f1', shape: 'strip', path: [ [ 0, - 10 ], [ 0, 10 ] ], width: 0.6 }, { id: 'f2', shape: 'pad', outline: [ [ 20, 0 ], [ 22, 0 ], [ 22, 2 ], [ 20, 2 ] ] } ];
	const path = [ [ 0, - 9.5 ], [ 0, 9.5 ] ];
	assert.equal( D.footingUnder( path, footings )?.id, 'f1' );
	assert.equal( D.footingUnder( [ [ 21, 0.5 ], [ 21, 1.5 ] ], footings )?.id, 'f2' );
	// Within its half width less 5 cm: 0.24 off is on, 0.26 isn't; past its end isn't.
	assert.ok( D.standsOn( path.map( ( [ e, n ] ) => [ e + 0.24, n ] ), footings[ 0 ] ) );
	assert.ok( ! D.standsOn( path.map( ( [ e, n ] ) => [ e + 0.26, n ] ), footings[ 0 ] ) );
	assert.ok( ! D.standsOn( [ [ 0, 5 ], [ 0, 10.5 ] ], footings[ 0 ] ) );
	// Moved 0.5 m off: no longer on it, and flagged.
	const moved = path.map( ( [ e, n ] ) => [ e + 0.5, n ] );
	assert.ok( ! D.standsOn( moved, footings[ 0 ] ) );
	const w = wall( [ [ 0, - 9.5 ], [ 0, 9.5 ] ], { levelBy: 'footing', on: 'f1' } );
	const flags = D.pourFlags( D.WALL, w, D.pourShape( D.WALL, w ), D.pourLevels( D.WALL, w, 0 ), { offFooting: true } );
	assert.ok( flags.some( f => f.id === 'wall-off-footing' && f.level === 'warn' ) );

} );

test( 'flags: f\'c under the exposure\'s least', () => {

	const w = wall( [ [ 0, 0 ], [ 10, 0 ] ], { exposure: 'C-1', fc: 25 } );
	const flags = D.pourFlags( D.WALL, w, D.pourShape( D.WALL, w ), D.pourLevels( D.WALL, w, 0 ) );
	const low = flags.find( f => f.id === 'fc-low' );
	assert.ok( low && low.level === 'warn' && /35 MPa at 56 days/.test( low.text ) && /A23\.1/.test( low.source ) );
	assert.ok( ! D.pourFlags( D.WALL, { ...w, fc: 35 }, null, null ).some( f => f.id === 'fc-low' ) );
	// Thin walls, buried tops and sharp bends are notes.
	assert.ok( D.pourFlags( D.WALL, { ...w, thickness: 0.12 }, null, null ).some( f => f.id === 'wall-thin' ) );
	assert.ok( D.pourFlags( D.FOOTING, strip( [ [ 0, 0 ], [ 0, 5 ] ] ), null, { bottom: 8, top: 8.3, ground: 10 } ).some( f => f.id === 'under-ground' ) );
	assert.ok( D.pourFlags( D.WALL, wall( [ [ 0, 0 ], [ 10, 0 ], [ 0, 1 ] ] ), null, null ).some( f => f.id === 'sharp-bend' ) );

} );
