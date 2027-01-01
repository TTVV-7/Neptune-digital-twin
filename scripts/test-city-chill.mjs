// What a cold day shows (chill.js): exhaust from anything that burns fuel, the breath of people near, and nothing when it's warm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createChill, smokes, POOL } from '../src/drive-app/city/chill.js';
import { STEAM } from '../src/drive-app/city/steam.js';

const scene = { add() {} };
const camera = { x: 0, y: 3, z: 0 };
const car = { active: true, speed: 0, pedal: 0, east: 0, north: 0, y: 10, heading: 0, rear: 2, width: 2 };
const out = chill => { let n = 0; for ( let i = 0; i < POOL; i ++ ) if ( chill.born.array[ i * 4 + 3 ] > - 1e3 ) n ++; return n; };
const run = ( chill, seconds, what ) => { for ( let t = 0; t < seconds; t += 0.05 ) chill.update( 0.05, camera, what ); };

test( 'fuel burners smoke, electric rides and bikes don\'t', () => {

	for ( const id of [ 'sedan', 'muscle-car', 'city-bus', 'go-kart', 'dirt-bike' ] ) assert.equal( smokes( { id } ), true, id );
	for ( const id of [ 'golf-cart', 'e-scooter', 'road-bike', 'electric-dirt-bike', 'hovercraft' ] ) assert.equal( smokes( { id } ), false, id );

} );

test( 'your exhaust is out behind you, only when it\'s cold and you\'re slow', () => {

	STEAM.amount.value = 1;
	const chill = createChill( scene, () => 0.5 );
	run( chill, 1, { driver: car, vehicle: { id: 'sedan' } } );
	assert.ok( out( chill ) >= 5 );
	// Heading north: behind is south, a smaller north (world z).
	assert.ok( chill.born.array[ 2 ] < - 2 );
	const fast = createChill( scene );
	run( fast, 1, { driver: { ...car, speed: 30 }, vehicle: { id: 'sedan' } } );
	assert.equal( out( fast ), 0 );
	STEAM.amount.value = 0;
	const warm = createChill( scene );
	run( warm, 1, { driver: car, vehicle: { id: 'sedan' } } );
	assert.equal( out( warm ), 0 );
	assert.equal( warm.mesh.visible, false );

} );

test( 'people and waiting cars near the camera breathe and smoke; far or moving ones don\'t', () => {

	STEAM.amount.value = 1;
	const walker = e => ( { on: true, e, n: 0, y: 5, heading: 0, speed: 1.3 } );
	const stopped = ( e, speed ) => ( { on: true, e, n: 0, y: 5, heading: 0, speed, length: 4.5, width: 1.8 } );
	const near = createChill( scene );
	run( near, 5, { folk: [ walker( 3 ) ] } );
	assert.ok( out( near ) >= 1 && out( near ) <= 3 );
	const far = createChill( scene );
	run( far, 5, { folk: [ walker( 200 ) ], cars: [ stopped( 200, 0 ), stopped( 5, 12 ) ] } );
	assert.equal( out( far ), 0 );
	run( far, 2, { cars: [ stopped( 5, 0 ) ] } );
	assert.ok( out( far ) >= 4 );
	STEAM.amount.value = 0;

} );
