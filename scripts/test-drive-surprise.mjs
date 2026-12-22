import test from 'node:test';
import assert from 'node:assert/strict';
import { pickSurprise, STAY, surpriseWorlds } from '../src/drive-app/surprise-rules.js';
import { SPOTS } from '../src/drive-app/places.js';
import { SPOTS_ON } from '../src/drive-app/world-places.js';
import { EARTH, PASS_WORLDS, WORLDS } from '../src/drive-app/worlds.js';

const spotsOf = id => SPOTS_ON[ id ] ?? ( id === EARTH ? SPOTS : [] );
const worldOf = spot => spot.world ?? EARTH;
// A seeded random, so the runs are the same every time.
function seeded( seed = 1 ) {

	return () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;

}

function tally( options, n = 4000 ) {

	const random = seeded( 7 );
	const counts = {};
	let last = null;
	for ( let i = 0; i < n; i ++ ) {

		const spot = pickSurprise( { spotsOf, random, last, ...options } );
		assert.notEqual( spot, last, 'never the same spot twice running' );
		last = spot;
		counts[ worldOf( spot ) ] = ( counts[ worldOf( spot ) ] ?? 0 ) + 1;

	}

	return counts;

}

test( 'every world is free: Surprise me may send a free player to any of them', () => {

	assert.deepEqual( PASS_WORLDS, [] );
	const counts = tally( { here: EARTH, earthOut: true } );
	for ( const id of [ 'mercury', 'venus', 'phobos', 'pluto', 'charon', 'enceladus', 'deimos', 'bennu' ] ) assert.ok( counts[ id ] > 0, id );

} );

test( 'a free player is never sent to a pass world', () => {

	for ( const here of [ EARTH, 'moon', 'mars' ] ) for ( const earthOut of [ false, true ] ) {

		const counts = tally( { here, earthOut } );
		for ( const id of PASS_WORLDS ) assert.equal( counts[ id ], undefined, `${ id } from ${ here }` );

	}

	assert.ok( surpriseWorlds().every( id => ! WORLDS[ id ].pass ) );

} );

test( 'on the Earth with drives left: mostly the Earth, sometimes the free worlds', () => {

	const counts = tally( { here: EARTH } );
	const share = counts[ EARTH ] / 4000;
	assert.ok( Math.abs( share - STAY ) < 0.04, `Earth share ${ share }` );
	for ( const id of [ 'moon', 'mars', 'vesta', 'ceres' ] ) assert.ok( counts[ id ] > 40, `${ id } ${ counts[ id ] }` );

} );

test( 'once the Earth is out for the day, never the Earth, from anywhere', () => {

	for ( const here of [ EARTH, 'moon', 'ceres' ] ) {

		const counts = tally( { here, earthOut: true } );
		assert.equal( counts[ EARTH ], undefined, `from ${ here }` );

	}

	// From the Earth's globe: every press goes to another world, spread over the free ones.
	const counts = tally( { here: EARTH, earthOut: true } );
	for ( const id of [ 'moon', 'mars', 'vesta', 'ceres' ] ) assert.ok( counts[ id ] > 200, `${ id } ${ counts[ id ] }` );

} );

test( 'the Supporter Pass adds its worlds', () => {

	const counts = tally( { here: EARTH, pro: true } );
	for ( const id of PASS_WORLDS ) assert.ok( counts[ id ] > 0, id );

} );

test( 'on another world, the Earth is one of the others while it is open', () => {

	assert.ok( tally( { here: 'moon' } )[ EARTH ] > 40 );
	assert.ok( tally( { here: 'moon' } ).moon > 2500 );

} );
