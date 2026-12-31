// npm run test:city-tour: the Stunt Tour's rules (src/drive-app/city/tour-rules.js).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCityTrick } from '../src/drive-app/city-board.js';
import { createRun, FREE_STAGES, GATE, KINDS, layGates, nextStage, readSaved, runText, starsFor, STAGES, stateOf } from '../src/drive-app/city/tour-rules.js';

// A grid of streets, a spot every 25 m.
const streets = [];
for ( let e = - 1000; e <= 1000; e += 25 ) for ( let n = - 1000; n <= 1000; n += 100 ) streets.push( e, n, 0 );

test( 'thirty stages, the first chapter free, each with a kind and words', () => {

	assert.equal( STAGES.length, 30 );
	assert.equal( STAGES.filter( s => s.free ).length, FREE_STAGES );
	for ( const s of STAGES ) assert.ok( KINDS[ s.kind ] && s.text && s.target > 0 && ( s.seconds > 0 || s.pace > 0 ), `stage ${ s.n }` );
	assert.ok( isCityTrick( 'Stage clear' ) );

} );

test( 'a stage opens when the one before is cleared, and past the free ones only with the pass', () => {

	assert.equal( stateOf( 1, {}, false ), 'open' );
	assert.equal( stateOf( 2, {}, false ), 'locked' );
	const six = Object.fromEntries( [ 1, 2, 3, 4, 5, 6 ].map( n => [ n, { stars: 1, time: 5 } ] ) );
	assert.equal( stateOf( 7, six, false ), 'pass' );
	assert.equal( stateOf( 7, six, true ), 'open' );
	assert.equal( stateOf( 8, six, true ), 'locked' );
	assert.equal( nextStage( six, false ), null );
	assert.equal( nextStage( six, true ), 7 );
	// Cleared with the pass stays yours to play without it.
	assert.equal( stateOf( 7, { ...six, 7: { stars: 2, time: 9 } }, false ), 'done' );

} );

test( 'what is kept is read back, and nothing else', () => {

	assert.deepEqual( readSaved( { 1: { stars: 3, time: 4.2 }, 2: { stars: 9, time: 1 }, 99: { stars: 1, time: 1 }, x: 1 } ), { 1: { stars: 3, time: 4.2 } } );
	assert.deepEqual( readSaved( null ), {} );

} );

test( 'gates are laid apart from each other along the streets, or not at all', () => {

	let seed = 1;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	const course = layGates( 14, streets, { east: 0, north: 0 }, random );
	assert.equal( course.gates.length, 14 );
	let at = { east: 0, north: 0 };
	for ( const gate of course.gates ) {

		const away = Math.hypot( gate.east - at.east, gate.north - at.north );
		assert.ok( away >= GATE.least && away <= GATE.most );
		at = gate;

	}

	assert.equal( layGates( 3, [], { east: 0, north: 0 } ), null );
	assert.equal( layGates( 3, null, { east: 0, north: 0 } ), null );

} );

test( 'a run of gates: the clock waits to be started, each gate counts, and the last clears it', () => {

	const course = { gates: [ { east: 100, north: 0 }, { east: 200, north: 0 }, { east: 300, north: 0 } ], length: 300 };
	const run = createRun( 1, course );
	assert.equal( run.drive( 5, { east: 0, north: 0 } ), null );
	assert.equal( run.left, run.seconds );
	run.go();
	assert.deepEqual( run.drive( 1, { east: 100, north: 0 } ), { gate: 1 } );
	assert.deepEqual( run.drive( 1, { east: 200, north: 0 } ), { gate: 2 } );
	assert.equal( run.drive( 1, { east: 300, north: 0 } ).done.stars, 3 );
	assert.equal( run.drive( 1, { east: 300, north: 0 } ), null );

} );

test( 'out of time fails it, and nothing counts after', () => {

	const run = createRun( 2 );
	run.go();
	assert.equal( run.tell( { kind: 'hit', name: 'Bin' } ), null );
	assert.equal( run.tell( { kind: 'hit', name: 'Wall smashed' } ), null );
	assert.equal( run.count, 1 );
	assert.deepEqual( run.drive( run.seconds + 1, { east: 0, north: 0 } ), { failed: true } );
	assert.equal( run.tell( { kind: 'hit', name: 'Bin' } ), null );
	assert.match( runText( run ), /1 \/ 8 · 0 s/ );

} );

test( 'a speed or a jump is the best of one go; flips add up', () => {

	const speed = createRun( 3 );
	speed.go();
	assert.equal( speed.tell( { kind: 'speed', kmh: 60 } ), null );
	assert.ok( speed.tell( { kind: 'speed', kmh: 95 } ).done );
	const flips = createRun( 14 );
	flips.go();
	assert.equal( flips.tell( { kind: 'trick', name: 'Backflip ×2' } ), null );
	assert.ok( flips.tell( { kind: 'trick', name: 'Barrel roll!' } ).done );
	assert.equal( starsFor( 30, 60 ), 3 );
	assert.equal( starsFor( 15, 60 ), 2 );
	assert.equal( starsFor( 1, 60 ), 1 );

} );
