// node --test scripts/test-bulkheads.mjs: bulkheads on an extruded pour's faces, construction joints
// (src/bulkhead-design.js, extrude-design.js's forms and bars).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bulkheadPlan, bulkheadsOf, bulkheadsText, parseBulkheads } from '../src/bulkhead-design.js';
import { extrudeFaces, extrudeForms, extrudeRebar, normaliseExtrude, saveExtrude } from '../src/extrude-design.js';

// A block 2 m east-west, 1.5 m north-south, 1.2 m tall: face 2 its east side (1.5 x 1.2).
const BLOCK = { points: [ [ - 1, - 0.75 ], [ 1, - 0.75 ], [ 1, 0.75 ], [ - 1, 0.75 ] ], height: 1.2 };

test( 'in words and back, one per face, kept only where given', () => {

	const { list, bad } = parseBulkheads( '2 keyway 15M@300 x600; 4 no keyway, nonsense' );
	assert.deepEqual( bad, [ 'nonsense' ] );
	assert.deepEqual( list, [ { face: 2, keyway: true, size: '15M', spacing: 0.3, projection: 0.6 }, { face: 4, keyway: false } ] );
	assert.equal( bulkheadsText( list ), '2 keyway 15M@300 x600; 4 no keyway' );
	assert.deepEqual( bulkheadsOf( [ 3, { face: 3, keyway: false }, { face: 0 } ] ), [ { face: 3, keyway: false } ] );
	assert.equal( saveExtrude( normaliseExtrude( BLOCK ) ).bulkheads, undefined );
	assert.deepEqual( saveExtrude( normaliseExtrude( { ...BLOCK, bulkheads: [ 2 ] } ) ).bulkheads, [ { face: 2, keyway: true } ] );

} );

test( 'a bulkhead on the east face: its area, keyway the long way, studs and dowels through it', () => {

	const params = normaliseExtrude( { ...BLOCK, bulkheads: [ { face: 2, size: '15M', spacing: 0.3, projection: 0.6 } ] } );
	const plan = bulkheadPlan( params, extrudeFaces( params ) );
	assert.equal( plan.list.length, 1 );
	const b = plan.list[ 0 ];
	assert.ok( Math.abs( b.area - 1.8 ) < 1e-9 );
	assert.equal( b.keyway.along, 'level' );
	// 5 along 1.5 m and 4 up 1.2 m, from 75 mm in, at no more than 300.
	assert.equal( b.dowels.count, 20 );
	assert.ok( Math.abs( b.dowels.length - 1.2 ) < 1e-9 );
	// Each dowel square through the east face (x = 1), half in and half out.
	for ( const [ p, q ] of b.dowels.runs ) {

		assert.ok( Math.abs( p[ 0 ] - 0.4 ) < 1e-6 && Math.abs( q[ 0 ] - 1.6 ) < 1e-6, JSON.stringify( [ p, q ] ) );
		assert.equal( p[ 1 ], q[ 1 ] );

	}

	// The forms: the same contact (the bulkhead forms that face), the dowels in the bars.
	const without = extrudeForms( normaliseExtrude( BLOCK ) );
	const forms = extrudeForms( params );
	assert.ok( Math.abs( forms.contact - without.contact ) < 1e-6 );
	assert.match( forms.summary, /bulkheads face 2: 1\.80 m² of bulkhead, keyway 1\.46 m, 20 15M dowels/ );
	assert.ok( forms.flags.some( f => f.id === 'bulkhead' ) );
	assert.ok( ! forms.flags.some( f => f.id === 'one-sided' || f.id === 'ties-against' ) );
	const rebar = extrudeRebar( params );
	assert.equal( rebar.bars.find( bar => bar.mark === 'BH2' ).count, 20 );
	assert.ok( Math.abs( rebar.total - 20 * 1.2 * 1.57 ) < 0.1 );

} );

test( 'a face cast against has no bulkhead, and a face that isn\'t there is said', () => {

	const params = normaliseExtrude( { ...BLOCK, against: [ 2 ], bulkheads: [ 2, 9 ] } );
	const plan = bulkheadPlan( params, extrudeFaces( params ), params.against );
	assert.equal( plan.list.length, 0 );
	assert.deepEqual( plan.flags.map( f => f.id ), [ 'bulkhead-face', 'bulkhead-against' ] );
	// A tall narrow face: the keyway upright.
	const tall = normaliseExtrude( { points: [ [ 0, 0 ], [ 0.4, 0 ], [ 0.4, 3 ], [ 0, 3 ] ], height: 2, bulkheads: [ 1 ] } );
	assert.equal( bulkheadPlan( tall, extrudeFaces( tall ) ).list[ 0 ].keyway.along, 'upright' );

} );
