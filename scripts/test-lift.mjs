// node --test scripts/test-lift.mjs: moving a pour up and down and pushing or pulling its top as
// params (src/lift.js), and typed lengths.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLUMN_LIFT, EXTRUDE_LIFT, SLAB_LIFT, alongArrow, parseTyped, pourLift, standsOn } from '../src/lift.js';

test( 'the top sets the size its top is from, its bottom kept, within the kind\'s limits', () => {

	const lift = pourLift( EXTRUDE_LIFT );
	assert.deepEqual( lift.top( {}, { bottom: 2.758, top: 3.758 }, 3.825 ), { height: 1.067 } );
	assert.deepEqual( lift.top( {}, { bottom: 0, top: 1 }, - 5 ), { height: 0.05 } );
	assert.deepEqual( pourLift( COLUMN_LIFT ).top( {}, { bottom: 0, top: 3 }, 40 ), { height: 15 } );
	assert.deepEqual( pourLift( SLAB_LIFT, 'soffit' ).top( {}, { bottom: 3, top: 3.2 }, 3.25 ), { thickness: 0.25 } );
	assert.equal( pourLift( EXTRUDE_LIFT, 'bottom', { stepped: p => !! p.steps } ).top( { steps: [ {} ] }, { bottom: 0, top: 1 }, 2 ), null );

} );

test( 'a move up or down sets its bottom at a level', () => {

	assert.deepEqual( pourLift( EXTRUDE_LIFT ).bottom( { levelBy: 'ground' }, { bottom: 0.1234, top: 1 }, 0.5 ), { levelBy: 'level', bottom: 0.5 } );
	assert.deepEqual( pourLift( SLAB_LIFT, 'soffit' ).bottom( {}, { bottom: 3, top: 3.2 }, 3.3 ), { levelBy: 'level', soffit: 3.3 } );
	assert.equal( pourLift( SLAB_LIFT, 'soffit', { grounded: p => p.support === 'on-grade' } ).bottom( { support: 'on-grade' }, { bottom: 0, top: 0.2 }, 1 ), null );

} );

test( 'one standing on something isn\'t lifted off it (its dowels into it would go): its levels are set in P', () => {

	const standing = { levelBy: 'footing', on: 'i5v1facq2', dowelInto: 'i5v1facq2', dowelFace: 'top' };
	assert.ok( standsOn( standing ) );
	assert.equal( pourLift( COLUMN_LIFT ).bottom( standing, { bottom: - 0.445, top: 0.392 }, - 0.2 ), null );
	assert.equal( pourLift( EXTRUDE_LIFT ).bottom( standing, { bottom: 0, top: 1 }, 0.5 ), null );
	// Its top is still pushed or pulled, standing where it is.
	assert.deepEqual( pourLift( COLUMN_LIFT ).top( standing, { bottom: - 0.445, top: 0.392 }, 0.5 ), { height: 0.945 } );
	// Set to stand on something that isn't given (no `on`): on the ground, moved as one on the ground.
	assert.ok( ! standsOn( { levelBy: 'footing', on: '' } ) );
	assert.deepEqual( pourLift( COLUMN_LIFT ).bottom( { levelBy: 'footing', on: '' }, { bottom: 0, top: 1 }, 0.5 ), { levelBy: 'level', bottom: 0.5 } );

} );

test( 'pixels along an arrow on screen are metres, snapped', () => {

	const ruler = { axis: { x: 1, y: 0 }, perMetre: 100 };
	assert.equal( alongArrow( 123, 40, ruler, 0.05 ), 1.25 );
	assert.equal( alongArrow( - 123, 0, ruler, 0.005 ), - 1.23 );
	// Across the arrow counts for nothing.
	assert.equal( alongArrow( 0, 300, ruler, 0.05 ), 0 );

} );

test( 'typed lengths', () => {

	assert.equal( parseTyped( '1.25' ), 1.25 );
	assert.equal( parseTyped( '-0.3' ), - 0.3 );
	assert.equal( parseTyped( '1,5' ), 1.5 );
	assert.equal( parseTyped( '+2 m' ), 2 );
	assert.equal( parseTyped( '1250 mm' ), 1.25 );
	// Whole millimetres in thousands, as on drawings; a comma in metres is the decimal point.
	assert.equal( parseTyped( '1,250 mm' ), 1.25 );
	assert.equal( parseTyped( '12,500mm' ), 12.5 );
	assert.equal( parseTyped( '1,25 mm' ), 0.00125 );
	assert.equal( parseTyped( '1,250' ), 1.25 );
	assert.ok( Number.isNaN( parseTyped( '1e3' ) ) );
	assert.ok( Number.isNaN( parseTyped( 'abc' ) ) );
	assert.ok( Number.isNaN( parseTyped( '' ) ) );

} );
