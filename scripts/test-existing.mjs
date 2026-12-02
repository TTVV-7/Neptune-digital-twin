// npm run test:existing: building on existing concrete, in Node, no browser. A pour's status (new,
// existing, demo: src/concrete-design.js) and what existing and demo pours leave out (forms, bars,
// order, form pressure), saved only where it isn't new; the existing-structure kind
// (src/existing-design.js): an outline extruded between a bottom and a top, saved compactly; the
// project's datum (src/datum.js): levels as geodetic EL; faces cast against existing work or the
// earth (src/against-design.js): no forms there, the contact area and quantities less, a wall
// formed one side only flagged for single-sided bracing; dowels drilled and epoxied into existing
// concrete (src/dowel-design.js): hole, embedment, edge distance and spacing, in the bar list; and
// the section through them (src/site-section.js) with levels in EL.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as D from '../src/concrete-design.js';
import * as F from '../src/formwork-design.js';
import * as B from '../src/rebar-design.js';
import * as E from '../src/existing-design.js';

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;

// --- 1. status -------------------------------------------------------------------------------------

test( 'status: new by default and not saved; existing and demo kept and saved', () => {

	for ( const [ normalise, save, extra ] of [ [ D.normaliseFooting, D.saveFooting, { points: [ [ 0, 0 ], [ 5, 0 ] ] } ], [ D.normaliseWall, D.saveWall, { points: [ [ 0, 0 ], [ 5, 0 ] ] } ], [ D.normaliseSlab, D.saveSlab, {} ], [ D.normaliseColumn, D.saveColumn, {} ] ] ) {

		const fresh = normalise( { ...extra, label: 'X1' } );
		assert.equal( fresh.status, 'new' );
		assert.equal( 'status' in save( fresh ), false );
		assert.equal( normalise( { ...extra, status: 'junk' } ).status, 'new' );
		for ( const status of [ 'existing', 'demo' ] ) {

			const p = normalise( { ...extra, status } );
			assert.equal( p.status, status );
			assert.equal( save( p ).status, status );
			assert.deepEqual( normalise( save( p ) ), p );

		}

	}

	assert.deepEqual( Object.values( D.STATUSES ), [ 'new', 'existing', 'demo' ] );
	assert.equal( D.isExisting( { status: 'existing' } ), true );
	assert.equal( D.isExisting( { status: 'demo' } ), true );
	assert.equal( D.isExisting( { status: 'new' } ), false );

} );

test( 'existing and demo pours: no forms, no bars, no order; their notes', () => {

	const p = D.normaliseFooting( { shape: 'pad', width: 2, length: 3, depth: 0.5, status: 'existing' } );
	const shape = D.pourShape( D.FOOTING, p );
	const plan = D.existingPlan( p );
	assert.equal( plan.contact, 0 );
	assert.equal( plan.members.length, 0 );
	assert.equal( plan.pressure, null );
	const rebar = B.pourRebar( D.FOOTING, p, shape, null );
	assert.equal( rebar.bars.length, 0 );
	assert.equal( rebar.total, 0 );
	assert.equal( rebar.flags.length, 0 );
	const flags = D.existingFlags( p, shape );
	assert.match( flags[ 0 ].text, /Existing concrete/ );
	const demo = D.normaliseColumn( { width: 0.6, height: 1, status: 'demo' } );
	const demoFlags = D.existingFlags( demo, D.pourShape( D.COLUMN, demo ) );
	assert.match( demoFlags[ 0 ].text, /demolished: about 0\.36 m³ .*0\.9 t/ );
	// A new pour's bars are as they were.
	const fresh = D.normaliseFooting( { shape: 'pad' } );
	assert.ok( B.pourRebar( D.FOOTING, fresh, D.pourShape( D.FOOTING, fresh ), null ).bars.length > 0 );
	assert.ok( F.footingForms( fresh, D.pourShape( D.FOOTING, fresh ) ).contact > 0 );

} );

// --- 2. existing structures ------------------------------------------------------------------------

test( 'an existing structure: an outline extruded between its bottom and top, saved compactly', () => {

	const L = [ [ 0, 0 ], [ 6, 0 ], [ 6, 2 ], [ 2, 2 ], [ 2, 5 ], [ 0, 5 ] ];
	const p = E.normaliseExisting( { points: L, label: 'E1' } );
	assert.deepEqual( [ p.status, p.levelBy, p.bottom, p.height, p.colour ], [ 'existing', 'ground', null, 1, '' ] );
	assert.deepEqual( E.saveExisting( p ), { label: 'E1', points: L } );
	const shape = E.existingShape( p );
	assert.ok( near( shape.area, 6 * 2 + 2 * 3, 1e-9 ) );
	assert.ok( near( shape.volume, 18, 1e-9 ) );
	assert.deepEqual( E.existingLevels( p, 1.5 ), { bottom: 1.5, top: 2.5, ground: 1.5 } );
	// Set: at a level, its height, red to come out; a closing repeat goes; junk is the 2 m square.
	const set = E.normaliseExisting( { points: [ ...L, [ 0, 0 ] ], levelBy: 'level', bottom: - 1.2, height: 1.5, status: 'demo', colour: '#AA3300', label: '  Old base  ' } );
	assert.deepEqual( set.points, L );
	assert.deepEqual( E.saveExisting( set ), { label: 'Old base', status: 'demo', colour: '#aa3300', points: L, levelBy: 'level', bottom: - 1.2, height: 1.5 } );
	assert.deepEqual( E.normaliseExisting( E.saveExisting( set ) ), set );
	const levels = E.existingLevels( set, 5 );
	assert.deepEqual( [ levels.bottom, levels.ground ], [ - 1.2, 5 ] );
	assert.ok( near( levels.top, 0.3, 1e-9 ) );
	assert.equal( E.existingColour( set ), E.DEMO_COLOUR );
	assert.equal( E.existingColour( p ), E.EXISTING_COLOUR );
	assert.equal( E.normaliseExisting( { points: [ [ 0, 0 ], [ 4, 4 ], [ 4, 0 ], [ 0, 4 ] ] } ).points.length, 4 );
	assert.deepEqual( E.normaliseExisting( { points: 'x', height: - 3, colour: 'red' } ), { label: '', status: 'existing', colour: '', points: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], levelBy: 'ground', bottom: null, height: 0.05 } );
	assert.equal( E.nextExistingLabel( [ 'E1', 'E4', 'W2' ] ), 'E5' );
	assert.deepEqual( E.rectangleOutline( 2, 4 ), [ [ - 1, - 2 ], [ 1, - 2 ], [ 1, 2 ], [ - 1, 2 ] ] );
	assert.match( E.existingNotes( set, E.existingShape( set ) )[ 0 ].text, /To be demolished: about 27\.00 m³ .*64\.8 t/ );

} );
