// npm run test:city-workshop: the Workshop's rules (src/drive-app/city/workshop-rules.js): what a hit
// gives, what that builds and in what order, and what's kept.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CITY_HITS } from '../src/drive-app/city-board.js';
import { FITTINGS, MATERIALS, RAMP, createStore, givenBy } from '../src/drive-app/city/workshop-rules.js';

const rich = { have: { wood: 500, metal: 500, stone: 500 } };

test( 'what is smashed gives what it is made of', () => {

	const store = createStore();
	assert.deepEqual( store.gain( 'Tree felled' ), { id: 'wood', many: 8 } );
	assert.deepEqual( store.gain( 'Parked car' ), { id: 'metal', many: 5 } );
	assert.deepEqual( store.gain( 'Wall smashed' ), { id: 'stone', many: 4 } );
	assert.equal( store.gain( 'Umbrella' ), null );
	assert.equal( store.gain( 'constructor' ), null );
	assert.deepEqual( store.have, { wood: 8, metal: 5, stone: 4 } );

} );

test( 'every name that gives something is one the city scores', () => {

	const giving = [ ...CITY_HITS ].filter( givenBy );
	for ( const { id } of MATERIALS ) assert.ok( giving.some( name => givenBy( name )[ 0 ] === id ) );
	for ( const name of [ 'Bus', 'Through a building', 'Sapling', 'Hedge' ] ) assert.ok( giving.includes( name ), name );

} );

test( 'fittings are built in order, paid for, and the last one is on the car', () => {

	const store = createStore();
	assert.equal( store.fitted, null );
	assert.equal( store.build( FITTINGS[ 0 ] ), false, 'nothing to build it with' );
	const well = createStore( rich );
	assert.equal( well.build( FITTINGS[ 1 ] ), false, 'the bull bar comes first' );
	for ( const [ i, item ] of FITTINGS.entries() ) {

		const before = { ...well.have };
		assert.equal( well.next, item );
		assert.ok( well.build( item ) );
		assert.equal( well.fitted, item );
		assert.equal( well.built, i + 1 );
		for ( const { id } of MATERIALS ) assert.equal( well.have[ id ], before[ id ] - ( item.cost[ id ] ?? 0 ) );

	}

	assert.equal( well.next, null );
	assert.equal( well.build( FITTINGS[ 2 ] ), false, 'once each' );
	well.fit( false );
	assert.equal( well.fitted, null );

} );

test( 'each fitting goes through things easier than the one before', () => {

	for ( let i = 1; i < FITTINGS.length; i ++ ) for ( const key of [ 'loss', 'fell', 'hurt' ] ) assert.ok( FITTINGS[ i ].power[ key ] < FITTINGS[ i - 1 ].power[ key ] );
	assert.deepEqual( FITTINGS.map( item => item.power.through ), [ false, false, true ] );

} );

test( 'ramps are built as often as there is the wood', () => {

	const store = createStore( { have: { wood: RAMP.cost.wood * 2 } } );
	assert.ok( store.build( RAMP ) && store.build( RAMP ) );
	assert.equal( store.build( RAMP ), false );

} );

test( 'kept from visit to visit, whatever was in the browser', () => {

	const store = createStore( rich );
	store.build( FITTINGS[ 0 ] );
	store.fit( false );
	const again = createStore( JSON.parse( JSON.stringify( store.save() ) ) );
	assert.deepEqual( again.save(), store.save() );
	for ( const bad of [ null, {}, { have: 3 }, { have: { wood: 'x', metal: - 5 }, built: 99 } ] ) {

		const mended = createStore( bad );
		assert.ok( MATERIALS.every( ( { id } ) => mended.have[ id ] === 0 ) );
		assert.ok( mended.built <= FITTINGS.length );

	}

} );
