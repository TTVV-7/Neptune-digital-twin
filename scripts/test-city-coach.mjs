// npm run test:city-coach: City Drive's hints (src/drive-app/city/coach.js) in plain Node, with a
// made-up driver and clock: each shows when it's useful, goes once it's done, never shows if it's
// done unprompted, waits for messages and the menu, and doesn't come back.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLessons, createSenses, HINTS, hintText, KEYS } from '../src/drive-app/city/coach.js';

const DT = 1 / 30;
const BASICS = [ 'go', 'steer', 'boost', 'look', 'drift' ];

// A driver standing on a street, the clock and the hints, moved on together.
function play( { done = [], off = false } = {} ) {

	const driver = {
		active: true, keys: new Set(), pressedAt: new Map(), clock: 0, speed: 0, east: 0, north: 0, grounded: true, gauge: 1, steerStick: 0, firing: false, drifting: 0, handbrake: false,
		look: { yaw: 0, pitch: 0, held: false }, aircraft: { on: false }, entry: { pivot: { quaternion: { x: 0, y: 0, z: 0, w: 1 } } },
	};
	const around = { free: true, walking: false, police: false, onRoad: () => true };
	const saved = [];
	const lessons = createLessons( { done, off, onSave: state => saved.push( structuredClone( state ) ) } );
	const sense = createSenses( driver );
	const me = {
		driver, around, saved, lessons, hint: null, seen: [],
		press( code ) {

			driver.keys.add( code );
			driver.pressedAt.set( code, driver.clock );

		},
		tap( code ) {

			me.press( code );
			driver.keys.delete( code );

		},
		// On for `seconds`; every hint that came up on the way is in `seen`.
		run( seconds ) {

			for ( let t = 0; t < seconds; t += DT ) {

				driver.clock += DT;
				driver.north += driver.speed * DT;
				me.hint = lessons.update( DT, sense( DT, around ) );
				const name = me.hint && ( me.hint.phase === 'done' ? `${ me.hint.id } ✓` : me.hint.id );
				if ( name && me.seen.at( - 1 ) !== name ) me.seen.push( name );

			}

			return me.hint?.id ?? null;

		},
	};
	return me;

}

test( 'the first drive: each in its turn, done and on to the next', () => {

	const me = play();
	assert.equal( me.run( 1 ), null, 'a moment to look first' );
	assert.equal( me.run( 0.5 ), 'go' );
	assert.equal( me.run( 30 ), 'go', 'there till it\'s done' );
	me.press( 'KeyW' );
	me.driver.speed = 6;
	me.run( 1 );
	assert.deepEqual( me.hint, { id: 'go', why: null, phase: 'done' } );
	assert.equal( me.run( 1.2 ), null, 'a pause between two' );
	assert.equal( me.run( 2 ), 'steer' );
	me.press( 'KeyA' );
	me.run( 0.5 );
	me.driver.keys.delete( 'KeyA' );
	me.run( 3 );
	assert.equal( me.run( 6 ), null, 'too slow to boost' );
	me.driver.speed = 14;
	assert.equal( me.run( 0.5 ), 'boost' );
	me.driver.firing = true;
	me.run( 0.6 );
	assert.equal( me.hint.phase, 'done' );
	me.driver.firing = false;
	assert.equal( me.run( 15 ), null, 'nothing more while it\'s new: the goal\'s to be seen' );
	assert.equal( me.run( 20 ), 'look' );
	me.driver.look.yaw = 30;
	me.run( 0.1 );
	assert.equal( me.hint.phase, 'done' );
	assert.equal( me.run( 3.2 ), 'drift' );
	me.driver.drifting = 1;
	me.run( 0.5 );
	assert.equal( me.hint.phase, 'done' );
	assert.equal( me.run( 20 ), null );
	assert.deepEqual( me.seen, BASICS.flatMap( id => [ id, `${ id } ✓` ] ) );
	assert.deepEqual( me.saved.at( - 1 ), { done: BASICS, off: false } );

} );

test( 'somebody who knows already is never told', () => {

	const me = play();
	me.press( 'KeyW' );
	me.driver.speed = 15;
	me.driver.steerStick = 0.8;
	me.driver.look.yaw = 40;
	me.driver.firing = true;
	me.driver.drifting = 1;
	me.run( 60 );
	assert.deepEqual( me.seen, [] );
	assert.deepEqual( [ ...me.lessons.learnt ].sort(), [ ...BASICS ].sort() );

} );

test( 'not useful, not shown: no boost at a standstill, and gone when it slows down', () => {

	const me = play( { done: [ 'go', 'steer', 'look', 'still' ] } );
	assert.equal( me.run( 30 ), null );
	me.driver.speed = 14;
	assert.equal( me.run( 1 ), 'boost' );
	me.driver.speed = 1.5;
	assert.equal( me.run( 0.1 ), null );
	me.driver.speed = 14;
	assert.equal( me.run( 3 ), 'boost', 'and back' );
	// Nobody takes it up: it goes, and that's that.
	me.run( 12 );
	assert.notEqual( me.hint?.id, 'boost' );
	assert.ok( me.lessons.learnt.includes( 'boost' ) );

} );

test( 'never over a message, the map or the menu', () => {

	const me = play();
	me.run( 2 );
	assert.equal( me.hint.id, 'go' );
	me.around.free = false;
	assert.equal( me.run( 3 ), null );
	me.around.free = true;
	assert.equal( me.run( 0.3 ), null, 'a moment after' );
	assert.equal( me.run( 0.5 ), 'go' );
	me.driver.active = false;
	assert.equal( me.run( 5 ), null );

} );

test( 'stuck, upside down and off the road: R, once', () => {

	const stuck = play( { done: BASICS } );
	stuck.press( 'KeyW' );
	assert.equal( stuck.run( 2 ), null );
	stuck.run( 0.5 );
	assert.deepEqual( stuck.hint, { id: 'stuck', why: 'stuck', phase: 'show' } );
	stuck.driver.keys.clear();
	assert.equal( stuck.run( 2 ), 'stuck', 'still there with the gas let go' );
	stuck.tap( 'KeyR' );
	stuck.run( 0.1 );
	assert.equal( stuck.hint.phase, 'done', 'a tap between two frames counts' );
	stuck.press( 'KeyW' );
	assert.equal( stuck.run( 8 ), null, 'only once' );

	const over = play( { done: BASICS } );
	over.driver.entry.pivot.quaternion = { x: 0, y: 0, z: 1, w: 0 };
	over.run( 2 );
	assert.equal( over.hint.why, 'over' );
	assert.equal( hintText( 'stuck', 'pad', over.hint.why ), 'Upside down? {X} puts you back on the road' );

	const off = play( { done: BASICS } );
	off.driver.speed = 5;
	off.around.onRoad = () => false;
	assert.equal( off.run( 9 ), null );
	off.run( 2 );
	assert.equal( off.hint.why, 'off' );
	off.around.onRoad = () => true;
	assert.equal( off.run( 0.1 ), null );

} );

test( 'stuck comes before a lesson that\'s up', () => {

	const me = play( { done: [ 'go', 'steer', 'boost' ] } );
	me.driver.speed = 12;
	me.run( 39 );
	assert.equal( me.run( 3 ), 'look' );
	me.driver.speed = 0;
	me.press( 'KeyW' );
	assert.equal( me.run( 3 ), 'stuck' );

} );

test( 'the police, a jump, standing still and the plane, each once when it comes up', () => {

	const me = play( { done: BASICS } );
	me.driver.speed = 12;
	me.run( 5 );
	me.around.police = true;
	assert.equal( me.run( 0.1 ), 'police' );
	assert.equal( me.run( 8 ), null, 'not the whole chase' );
	me.around.police = false;
	me.run( 1 );
	me.driver.grounded = false;
	assert.equal( me.run( 0.4 ), null, 'a bump' );
	assert.equal( me.run( 0.5 ), 'air' );
	me.press( 'KeyS' );
	me.run( 0.1 );
	assert.equal( me.hint.phase, 'done' );
	me.driver.grounded = true;
	me.driver.keys.clear();
	me.driver.speed = 0;
	assert.equal( me.run( 9 ), null );
	assert.equal( me.run( 2 ), 'still' );
	me.driver.active = false;
	me.around.walking = true;
	assert.equal( me.run( 1 ), null );
	me.driver.active = true;
	me.around.walking = false;
	me.driver.speed = 12;
	assert.equal( me.run( 100 ), null );
	assert.equal( me.run( 8 ), 'plane' );
	me.driver.aircraft.on = true;
	me.run( 0.1 );
	assert.equal( me.hint.phase, 'done' );
	me.driver.aircraft.on = false;
	me.driver.speed = 0;
	assert.equal( me.run( 60 ), null );
	assert.deepEqual( [ ...me.lessons.learnt ].sort(), HINTS.map( h => h.id ).filter( id => id !== 'stuck' && id !== 'runway' ).sort() );

} );

test( 'on a runway it says how to take off, at once and once', () => {

	const me = play();
	me.driver.airfield = { at: () => ( { runway: { over: true } } ) };
	assert.equal( me.run( 1 ), 'runway' );
	me.driver.aircraft.on = true;
	me.run( 0.1 );
	assert.equal( me.hint.phase, 'done' );
	me.driver.aircraft.on = false;
	assert.notEqual( me.run( 3 ), 'runway' );

} );

test( 'realistic driving has no drift to teach', () => {

	const me = play( { done: BASICS.slice( 0, 4 ) } );
	me.driver.handbrake = true;
	me.driver.speed = 15;
	assert.equal( me.run( 20 ), null );

} );

test( 'the × ends them, they stay ended, and the menu brings them back', () => {

	const me = play();
	me.run( 2 );
	me.lessons.dismiss();
	assert.equal( me.run( 60 ), null );
	assert.equal( me.saved.at( - 1 ).off, true );
	const later = play( me.saved.at( - 1 ) );
	assert.equal( later.run( 60 ), null );
	later.lessons.restart();
	assert.equal( later.run( 2 ), 'go' );
	assert.deepEqual( later.saved.at( - 1 ), { done: [], off: false } );

} );

test( 'the words: short, and with none of another input\'s keys', () => {

	for ( const { id } of HINTS ) for ( const input of [ 'keys', 'touch', 'pad' ] ) {

		const text = hintText( id, input );
		assert.ok( text.length <= 60, `${ id }: ${ text.length }` );
		if ( input === 'touch' ) assert.doesNotMatch( text, /\{([A-Z]|Shift|Space)\}|mouse/ );

	}

	assert.equal( hintText( 'go', 'pad' ), 'Hold {RT} to drive' );
	assert.equal( hintText( 'stuck', 'keys', 'stuck' ), 'Stuck? {R} puts you back on the road' );
	assert.deepEqual( KEYS.map( ( [ name ] ) => name ), [ 'Driving', 'In the air', 'Plane', 'Submarine', 'On foot', 'Other' ] );

} );
