// npm run test:phases: construction phases as plain data, in Node with no browser (phases.js): the
// list saved as it is and the same again after loading, nothing saved for a layout without phases;
// "Phase n" names, unique, at most 30; reordering; a thing with no phases is in every one, from and
// to take in the phases between (an open end runs to the first or the last, a phase that isn't there
// is an open end, a range reordered back to front is read the other way round); deleting a phase
// keeps the rest of each range, and a thing only in that phase goes to the one in its place; by name
// or number, as the MCP server finds them; and a sheet printed for a phase is titled with it.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_PHASES, addPhase, emptyPhases, findPhase, inEveryPhase, inPhase, movePhase, normalisePhases, normaliseRange, phaseCounts, rangeIndexes, rangeText, removePhase, renamePhase, savePhases } from '../src/phases.js';
import { normaliseSheet, phaseSheet } from '../src/print-sheet.js';

// Three phases: Phase 1, Excavation, Phase 3.
function three() {

	let { state } = addPhase( emptyPhases() );
	( { state } = addPhase( state, { name: '  Excavation  ' } ) );
	( { state } = addPhase( state ) );
	return state;

}

test( 'three phases save as a list, and load and save the same again', () => {

	const state = three();
	const saved = savePhases( state );
	assert.deepEqual( saved, [ { id: 'p1', name: 'Phase 1' }, { id: 'p2', name: 'Excavation' }, { id: 'p3', name: 'Phase 3' } ] );
	const again = normalisePhases( JSON.parse( JSON.stringify( saved ) ) );
	assert.deepEqual( again, state );
	assert.equal( JSON.stringify( savePhases( again ) ), JSON.stringify( saved ) );

} );

test( 'a layout without phases saves no extra at all, and nonsense loads as none', () => {

	assert.equal( savePhases( emptyPhases() ), null );
	assert.equal( savePhases( normalisePhases( undefined ) ), null );
	assert.deepEqual( normalisePhases( [ null, { id: '' }, 'x', { name: 'no id' } ] ), emptyPhases() );
	// The same id twice: the first kept; the same name twice: the second numbered.
	assert.deepEqual( normalisePhases( [ { id: 'p1', name: 'Demo' }, { id: 'p1', name: 'Again' }, { id: 'p2', name: 'Demo' } ] ).phases, [ { id: 'p1', name: 'Demo' }, { id: 'p2', name: 'Demo 2' } ] );
	// An item's range: only ids that are strings, none at all as null (no key saved).
	assert.equal( normaliseRange( undefined ), null );
	assert.equal( normaliseRange( {} ), null );
	assert.equal( normaliseRange( { from: '', to: 3 } ), null );
	assert.deepEqual( normaliseRange( { from: 'p2', extra: 1 } ), { from: 'p2' } );

} );

test( 'Phase n names: the first not taken; renamed unique; at most 30', () => {

	let state = renamePhase( three(), 'p1', 'Phase 3' );
	assert.equal( state.phases[ 0 ].name, 'Phase 3 2' );
	// An empty name leaves it as it was.
	assert.equal( renamePhase( state, 'p2', '   ' ).phases[ 1 ].name, 'Excavation' );
	( { state } = addPhase( state ) );
	assert.deepEqual( state.phases.map( p => [ p.id, p.name ] ).at( - 1 ), [ 'p4', 'Phase 4' ] );
	for ( let i = state.phases.length; i < MAX_PHASES; i ++ ) ( { state } = addPhase( state ) );
	assert.equal( state.phases.length, MAX_PHASES );
	const full = addPhase( state );
	assert.equal( full.phase, null );
	assert.equal( full.state, state );
	assert.equal( normalisePhases( Array.from( { length: 40 }, ( _, i ) => ( { id: `p${ i + 1 }`, name: `P${ i }` } ) ) ).phases.length, MAX_PHASES );

} );

test( 'reordered: up and down as far as the list goes', () => {

	const state = three();
	assert.deepEqual( movePhase( state, 'p3', - 1 ).phases.map( p => p.id ), [ 'p1', 'p3', 'p2' ] );
	assert.deepEqual( movePhase( state, 'p1', - 1 ), state );
	assert.deepEqual( movePhase( state, 'p1', 5 ).phases.map( p => p.id ), [ 'p2', 'p3', 'p1' ] );

} );

test( 'which things are shown in a phase', () => {

	const state = three();
	const all = {};
	const second = { phases: { from: 'p2', to: 'p2' } };
	const onward = { phases: { from: 'p2' } };
	const early = { phases: { to: 'p2' } };
	const gone = { phases: { from: 'p9', to: 'p1' } };
	// Every phase at once (After), or no phases in the project: everything.
	for ( const item of [ all, second, onward, early, gone ] ) {

		assert.equal( inPhase( item, state, null ), true );
		assert.equal( inPhase( item, emptyPhases(), 1 ), true );

	}

	const shown = i => [ all, second, onward, early, gone ].map( item => inPhase( item, state, i ) );
	assert.deepEqual( shown( 0 ), [ true, false, false, true, true ] );
	assert.deepEqual( shown( 1 ), [ true, true, true, true, false ] );
	assert.deepEqual( shown( 2 ), [ true, false, true, false, false ] );
	// From Phase 3 to Phase 1, after a reorder: Phase 1 to Phase 3.
	assert.deepEqual( rangeIndexes( { from: 'p3', to: 'p1' }, state ), [ 0, 2 ] );
	assert.equal( inEveryPhase( { phases: { from: 'p3', to: 'p1' } }, state ), true );
	assert.equal( inEveryPhase( second, state ), false );
	assert.deepEqual( phaseCounts( state, [ all, second, onward, early, gone ] ), { p1: 3, p2: 4, p3: 2 } );
	assert.equal( rangeText( second.phases, state ), 'Excavation' );
	assert.equal( rangeText( onward.phases, state ), 'Excavation to Phase 3' );
	assert.equal( rangeText( null, state ), 'all phases' );
	// Reordered, the same range takes in what's between its ends now.
	const moved = movePhase( state, 'p3', - 2 );
	assert.equal( inPhase( onward, moved, 0 ), false );
	assert.equal( inPhase( onward, moved, 1 ), false );
	assert.equal( inPhase( onward, moved, 2 ), true );

} );

test( 'deleting a phase keeps the rest of each range; one only in it goes to the next', () => {

	const state = three();
	const items = [
		{ id: 'all' },
		{ id: 'only2', phases: { from: 'p2', to: 'p2' } },
		{ id: 'from2', phases: { from: 'p2' } },
		{ id: 'to2', phases: { from: 'p1', to: 'p2' } },
		{ id: 'only3', phases: { from: 'p3', to: 'p3' } },
		{ id: 'only1', phases: { from: 'p1', to: 'p1' } },
	];
	const { state: next, changed } = removePhase( state, 'p2', items );
	assert.deepEqual( next.phases.map( p => p.id ), [ 'p1', 'p3' ] );
	assert.deepEqual( changed, [
		{ id: 'only2', phases: { from: 'p3', to: 'p3' } },
		{ id: 'from2', phases: { from: 'p3' } },
		{ id: 'to2', phases: { from: 'p1', to: 'p1' } },
	] );
	// The last phase: one only in it goes to the one before.
	assert.deepEqual( removePhase( state, 'p3', items ).changed, [ { id: 'only3', phases: { from: 'p2', to: 'p2' } } ] );
	// The only phase: everything is in every phase again.
	const one = addPhase( emptyPhases() ).state;
	assert.deepEqual( removePhase( one, 'p1', [ { id: 'a', phases: { from: 'p1' } } ] ), { state: emptyPhases(), changed: [ { id: 'a', phases: null } ] } );
	// A phase that isn't there: nothing changes.
	assert.deepEqual( removePhase( state, 'p8', items ), { state, changed: [] } );

} );

test( 'found by name (any case) or number', () => {

	const state = three();
	assert.equal( findPhase( state, 'excavation' ).id, 'p2' );
	assert.equal( findPhase( state, 3 ).id, 'p3' );
	assert.equal( findPhase( state, ' 1 ' ).id, 'p1' );
	assert.equal( findPhase( state, 4 ), null );
	assert.equal( findPhase( state, 'Phase 9' ), null );
	// A phase named with a number is found by its name first.
	const named = renamePhase( state, 'p3', '1' );
	assert.equal( findPhase( named, '1' ).id, 'p3' );
	assert.equal( findPhase( named, 1 ).id, 'p1' );

} );

test( 'a sheet printed for a phase is titled with it; byPhase saved only when on', () => {

	const sheet = normaliseSheet( { title: { drawing: 'Site plan' } } );
	assert.equal( 'byPhase' in sheet, false );
	assert.equal( normaliseSheet( { byPhase: true } ).byPhase, true );
	assert.equal( 'byPhase' in normaliseSheet( { byPhase: 'yes' } ), false );
	assert.equal( phaseSheet( sheet, 'Excavation' ).title.drawing, 'Site plan - Excavation' );
	assert.equal( sheet.title.drawing, 'Site plan' );

} );
