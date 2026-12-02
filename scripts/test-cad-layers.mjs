// npm run test:cad-layers: drawing layers as plain data, in Node with no browser (cad-layers.js):
// saved without their defaults and the same again after loading, nothing saved for a layout without
// them; an item on a layer that's off isn't shown even with its kind's row on; an item on a locked
// layer, or of a locked kind, is locked; a layer id that isn't there is no layer; removing a layer
// frees its items; and a markup coloured by layer takes its layer's colour.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BY_LAYER, OTHER_CATEGORY, YOUR_MODELS, rowCategories, showRowOf, DEFAULT_PRECISION, LAYER_COLOURS, NO_LAYER_COLOUR, addLayer, emptyLayers, itemLocked, itemShown, layerColour, layerCounts, normaliseLayers, removeLayer, saveLayers, setKindLocked, updateLayer } from '../src/cad-layers.js';

const COLOURS = { red: '#ff453a', white: '#f4f7fa' };

test( 'two layers save without their defaults, and load and save the same again', () => {

	let { state } = addLayer( emptyLayers(), { name: 'Existing services' } );
	( { state } = addLayer( state ) );
	state = updateLayer( state, 'l2', { shown: false, locked: true, colour: '#C77DFF' } );
	state = { ...state, current: 'l1', precision: 0.01 };
	state = setKindLocked( state, 'kind:excavation', true );
	const saved = saveLayers( state );
	assert.deepEqual( saved, {
		layers: [
			{ id: 'l1', name: 'Existing services', colour: LAYER_COLOURS[ 0 ] },
			{ id: 'l2', name: 'Layer 2', colour: '#c77dff', shown: false, locked: true },
		],
		current: 'l1',
		kindLocks: [ 'kind:excavation' ],
		precision: 0.01,
	} );
	const again = normaliseLayers( JSON.parse( JSON.stringify( saved ) ) );
	assert.deepEqual( again, state );
	assert.equal( JSON.stringify( saveLayers( again ) ), JSON.stringify( saved ) );

} );

test( 'a layout without layers saves no extra at all', () => {

	assert.equal( saveLayers( emptyLayers() ), null );
	assert.equal( saveLayers( normaliseLayers( undefined ) ), null );
	assert.equal( saveLayers( normaliseLayers( { precision: DEFAULT_PRECISION, kindLocks: [] } ) ), null );
	// Nonsense loads as nothing.
	assert.deepEqual( normaliseLayers( { layers: [ null, { id: '' }, 'x' ], current: 'nope', precision: 0.5 } ), emptyLayers() );

} );

test( 'an item on a layer that is off is not shown, even with its kind row on', () => {

	let { state } = addLayer( emptyLayers() );
	state = updateLayer( state, 'l1', { shown: false } );
	assert.equal( itemShown( { layer: 'l1' }, state, true ), false );
	assert.equal( itemShown( { layer: null }, state, true ), true );
	assert.equal( itemShown( {}, state, false ), false );
	state = updateLayer( state, 'l1', { shown: true } );
	assert.equal( itemShown( { layer: 'l1' }, state, true ), true );
	// Its kind row off hides it whatever its layer says.
	assert.equal( itemShown( { layer: 'l1' }, state, false ), false );

} );

test( 'an item on a locked layer, or of a locked kind, is locked', () => {

	let { state } = addLayer( emptyLayers() );
	const kindOf = item => item.kind ? `kind:${ item.kind }` : null;
	assert.equal( itemLocked( { layer: 'l1', kind: 'markup' }, state, kindOf ), false );
	state = updateLayer( state, 'l1', { locked: true } );
	assert.equal( itemLocked( { layer: 'l1', kind: 'markup' }, state, kindOf ), true );
	assert.equal( itemLocked( { kind: 'markup' }, state, kindOf ), false );
	state = setKindLocked( state, 'kind:excavation', true );
	assert.equal( itemLocked( { kind: 'excavation' }, state, kindOf ), true );
	state = setKindLocked( state, 'kind:excavation', false );
	assert.equal( itemLocked( { kind: 'excavation' }, state, kindOf ), false );
	assert.deepEqual( state.kindLocks, [] );

} );

test( 'a layer id that is not in the list is no layer', () => {

	const { state } = addLayer( emptyLayers() );
	const locked = updateLayer( state, 'l1', { locked: true, shown: false } );
	assert.equal( itemShown( { layer: 'l9' }, locked ), true );
	assert.equal( itemLocked( { layer: 'l9' }, locked ), false );
	assert.equal( layerColour( { layer: 'l9', colour: BY_LAYER }, locked ), NO_LAYER_COLOUR );
	// And a current layer that isn't there is none.
	assert.equal( normaliseLayers( { ...saveLayers( state ), current: 'l9' } ).current, null );

} );

test( 'removing a layer frees its items and stops it being current', () => {

	let { state } = addLayer( emptyLayers() );
	( { state } = addLayer( state ) );
	state = { ...state, current: 'l1' };
	const items = [ { id: 'a', layer: 'l1' }, { id: 'b', layer: 'l2' }, { id: 'c', layer: 'l1' }, { id: 'd' } ];
	assert.deepEqual( layerCounts( state, items ), { l1: 2, l2: 1 } );
	const { state: after, freed } = removeLayer( state, 'l1', items );
	assert.deepEqual( freed, [ 'a', 'c' ] );
	assert.deepEqual( after.layers.map( layer => layer.id ), [ 'l2' ] );
	assert.equal( after.current, null );
	// A new layer takes the first free id and name.
	const { layer } = addLayer( after );
	assert.equal( layer.id, 'l1' );
	assert.equal( layer.name, 'Layer 3' );

} );

test( 'a markup coloured by layer takes its layer colour; any other keeps its own', () => {

	let { state } = addLayer( emptyLayers(), { colour: '#34d06b' } );
	assert.equal( layerColour( { layer: 'l1', colour: BY_LAYER }, state, COLOURS ), '#34d06b' );
	assert.equal( layerColour( { layer: 'l1', colour: 'red' }, state, COLOURS ), '#ff453a' );
	assert.equal( layerColour( { colour: BY_LAYER }, state, COLOURS ), NO_LAYER_COLOUR );
	state = updateLayer( state, 'l1', { colour: '#ff0000' } );
	assert.equal( layerColour( { layer: 'l1', colour: BY_LAYER }, state, COLOURS ), '#ff0000' );
	// A bad colour isn't taken.
	assert.equal( updateLayer( state, 'l1', { colour: 'green' } ).layers[ 0 ].colour, '#ff0000' );

} );

test( 'names: tidied, never blank, and a name taken by another layer gets a number', () => {

	let { state } = addLayer( emptyLayers(), { name: '  Existing   services ' } );
	assert.equal( state.layers[ 0 ].name, 'Existing services' );
	( { state } = addLayer( state, { name: 'Existing services' } ) );
	assert.equal( state.layers[ 1 ].name, 'Existing services 2' );
	state = updateLayer( state, 'l2', { name: '' } );
	assert.equal( state.layers[ 1 ].name, 'Existing services 2' );
	state = updateLayer( state, 'l2', { name: 'Temporary works' } );
	assert.equal( state.layers[ 1 ].name, 'Temporary works' );

} );

test( 'the Show panel row an item is in: its kind\'s, or its library category\'s', () => {

	const rows = rowCategories( [ { id: 'container-20', category: 'Containers' }, { id: 'barrier-jersey', category: 'Barriers & fencing' }, { id: 'tower-crane', kind: 'tower-crane', category: 'Cranes & lifts' } ] );
	const itemOf = item => item.kind === 'row' ? item.params?.item ?? null : null;
	assert.equal( showRowOf( { kind: 'excavation', params: {} }, rows, itemOf ), 'kind:excavation' );
	assert.equal( showRowOf( { library: 'container-20' }, rows, itemOf ), 'category:Containers' );
	// A library item placed as a kind goes with its category; a row of barriers with the barriers.
	assert.equal( showRowOf( { kind: 'tower-crane', params: {} }, rows, itemOf ), 'category:Cranes & lifts' );
	assert.equal( showRowOf( { kind: 'row', params: { item: 'barrier-jersey' } }, rows, itemOf ), 'category:Barriers & fencing' );
	assert.equal( showRowOf( { kind: 'row', params: { item: '' } }, rows, itemOf ), 'kind:row' );
	// A library id it doesn't know, and a model of your own.
	assert.equal( showRowOf( { library: 'gone' }, rows, itemOf ), `category:${ OTHER_CATEGORY }` );
	assert.equal( showRowOf( { model: 'mine.glb' }, rows, itemOf ), `category:${ YOUR_MODELS }` );
	// Locked through that row, the item's locked.
	const state = setKindLocked( emptyLayers(), 'category:Containers', true );
	assert.equal( itemLocked( { library: 'container-20' }, state, item => showRowOf( item, rows, itemOf ) ), true );
	assert.equal( itemLocked( { library: 'barrier-jersey' }, state, item => showRowOf( item, rows, itemOf ) ), false );

} );
