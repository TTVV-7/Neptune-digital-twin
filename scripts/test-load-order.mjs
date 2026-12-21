// Saved items come back in their saved order whatever order their downloads finish in
// (src/load-order.js, used by layout.js when a layout is restored or opened).
import test from 'node:test';
import assert from 'node:assert/strict';
import { putInSavedOrder } from '../src/load-order.js';

test( 'a library model saved before a markup and a section is back ahead of them', () => {

	// Saved: excavation, excavation, container, dimension, section. The container's download
	// finishes last, so it joined the end.
	const [ pit, pit2, container, dimension, section ] = [ 'pit', 'pit2', 'container', 'dimension', 'section' ].map( name => ( { name } ) );
	const entries = [ pit, pit2, dimension, section, container ];
	putInSavedOrder( entries, [ pit, pit2, container, dimension, section ] );
	assert.deepEqual( entries.map( e => e.name ), [ 'pit', 'pit2', 'container', 'dimension', 'section' ] );

} );

test( 'models from MODELS and things placed while loading keep their slots', () => {

	const fixed = { name: 'from config' };
	const placedMeanwhile = { name: 'placed meanwhile' };
	const [ a, b, c ] = [ 'a', 'b', 'c' ].map( name => ( { name } ) );
	const entries = [ fixed, c, placedMeanwhile, a, b ];
	putInSavedOrder( entries, [ a, b, c ] );
	assert.deepEqual( entries.map( e => e.name ), [ 'from config', 'a', 'placed meanwhile', 'b', 'c' ] );

} );

test( 'items that failed to load or were removed while loading are skipped', () => {

	const [ a, b, c, gone ] = [ 'a', 'b', 'c', 'gone' ].map( name => ( { name } ) );
	const entries = [ c, a, b ];
	putInSavedOrder( entries, [ a, null, gone, b, c ] );
	assert.deepEqual( entries.map( e => e.name ), [ 'a', 'b', 'c' ] );

} );
