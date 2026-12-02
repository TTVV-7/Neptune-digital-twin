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
