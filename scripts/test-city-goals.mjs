// npm run test:city-goals: City Drive's goals (src/drive-app/city/goals.js) and what its runs are
// called on the leaderboard (src/drive-app/city-board.js), in node.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KINDS, PAY, RACE, createGoals, progressText } from '../src/drive-app/city/goals.js';
import { CITY_HITS, TRICK, boardPlace, boardTricks, isCityTrick } from '../src/drive-app/city-board.js';
import { SMASH } from '../src/drive-app/city/smash.js';
import { cleanPlace, worldOfPlace } from '../worker/drive/names.js';

const PLACE = { name: 'Stanley Park', east: 1000, north: 0, away: 1000 };

test( 'the first goal is parked cars, counted one by one, paid, and the next is another kind', () => {

	const goals = createGoals( { pickPlace: () => PLACE } );
	assert.equal( goals.next().id, 'parked' );
	assert.equal( goals.goal.text, 'Smash 5 parked cars' );
	for ( let i = 0; i < 4; i ++ ) assert.equal( goals.tell( { kind: 'hit', name: 'Parked car' } ), null );
	assert.equal( goals.tell( { kind: 'hit', name: 'Bench' } ), null );
	assert.equal( progressText( goals.goal ), '4 / 5' );
	const { done } = goals.tell( { kind: 'hit', name: 'Parked truck' } );
	assert.deepEqual( [ done.id, done.pay, goals.total, goals.goal ], [ 'parked', PAY[ 1 ], 1, null ] );
	assert.notEqual( goals.next().id, 'parked' );

} );

test( 'each kind can be done, asks for more the next time, and is kept', () => {

	const events = {
		parked: { kind: 'hit', name: 'Parked car' }, street: { kind: 'hit', name: 'Bin' }, air: { kind: 'air', seconds: 9 }, flip: { kind: 'trick', name: 'Backflip!' },
		fast: { kind: 'speed', kmh: 230 }, stunt: { kind: 'stunt' }, lose: { kind: 'lost', level: 3 }, wreck: { kind: 'wreck' }, drive: { kind: 'drove', km: 0.7 },
	};
	const goals = createGoals( { pickPlace: () => PLACE } );
	const asked = {};
	for ( let i = 0; i < 80; i ++ ) {

		const goal = goals.next();
		( asked[ goal.id ] ??= [] ).push( goal.target );
		let result = null;
		for ( let n = 0; n < 200 && ! result; n ++ ) result = goal.place ? goals.drive( 0.1, PLACE ) : goals.tell( events[ goal.id ] );
		assert.equal( result?.done, goal, goal.id );

	}

	assert.deepEqual( Object.keys( asked ).sort(), Object.keys( KINDS ).sort(), 'every kind came up' );
	assert.deepEqual( asked.parked.slice( 0, 4 ), [ 5, 12, 25, 25 ] );
	const again = createGoals( { saved: goals.save() } );
	assert.equal( again.total, 80 );
	assert.equal( createGoals( { saved: { done: { parked: 'x' } } } ).total, 0 );

} );

test( 'only what the city has is asked for', () => {

	const goals = createGoals( { has: () => false } );
	for ( let i = 0; i < 40; i ++ ) assert.ok( ! KINDS[ goals.skip().id ].needs );

} );

test( 'a race runs out of time, and only its clock counts down', () => {

	const goals = createGoals( { pickPlace: () => PLACE } );
	while ( goals.goal?.id !== 'race' ) goals.next();
	assert.equal( goals.goal.left, Math.round( 1000 * RACE.each ) );
	assert.equal( goals.drive( 1, { east: 0, north: 0 } ), null );
	assert.equal( progressText( goals.goal, 1240 ), '1:44 · 1.2 km' );
	assert.equal( goals.drive( 200, { east: 0, north: 0 } ).missed.id, 'race' );
	assert.equal( goals.total, 0 );

} );

test( 'two flips in one jump count as two', () => {

	const goals = createGoals( { saved: { done: { flip: 1 } } } );
	while ( goals.goal?.id !== 'flip' ) goals.next();
	goals.tell( { kind: 'trick', name: 'Barrel roll ×2' } );
	goals.tell( { kind: 'trick', name: '360 Spin!' } );
	assert.equal( progressText( goals.goal ), '2 / 3' );

} );

test( 'the board knows everything that scores, and takes the rest as a smash', () => {

	for ( const [ name ] of Object.values( SMASH ) ) if ( name ) assert.ok( CITY_HITS.has( name ), name );
	assert.ok( isCityTrick( '12 × Parked car' ) && isCityTrick( 'Lost the police ★★' ) );
	assert.ok( ! isCityTrick( 'Free coins at example.com' ) && ! isCityTrick( '1200 × Bin' ) );
	assert.equal( boardTricks( 'Backflip! + 3 × Moose + Parked car + + 2 more' ), 'Backflip! + 3 × Smash + Parked car' );
	assert.equal( boardTricks( '' ), 'Smash' );
	const long = boardTricks( Array( 9 ).fill( 0 ).map( ( _, i ) => `${ i + 2 } × Bike share dock` ).join( ' + ' ) );
	assert.ok( long.length <= 120 && long.split( ' + ' ).length <= 5 && long.split( ' + ' ).every( part => TRICK.test( part ) || isCityTrick( part ) ) );

} );

test( 'a run\'s place is one the Worker takes, on City Drive\'s board', () => {

	for ( const name of [ 'Vancouver', '38.714, -9.139', 'Tokyo 東京', 'A <b>place</b>!', 'x'.repeat( 90 ), '' ] ) {

		const place = boardPlace( name );
		assert.equal( cleanPlace( place ), place );
		assert.equal( worldOfPlace( place ), 'city' );

	}

} );
