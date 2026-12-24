// npm run test:city-submarine: the rules of City Drive's submarine and the shape of its sea floor
// (src/drive-app/city/sub-rules.js, seabed.js), in Node: no browser.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createSeabed } from '../src/drive-app/city/seabed.js';
import { ALL_POINTS, CLEAR, createSub, DIVE_DEPTH, DIVES, moveSub, sonar, TOP, upon } from '../src/drive-app/city/sub-rules.js';

const cities = new URL( '../drive/public/cities/', import.meta.url );
function seabedOf( id ) {

	const { ground } = JSON.parse( readFileSync( new URL( `${ id }.json`, cities ) ) ), n = ground.columns * ground.rows;
	const file = readFileSync( new URL( ground.file, cities ) );
	return createSeabed( { ...ground, kinds_names: ground.kinds, kinds: new Uint8Array( file.buffer, file.byteOffset + n * 2, n ) } );

}

const bed = seabedOf( 'vancouver' );
const { start, finds } = DIVES.vancouver;
const still = { gas: 0, brake: 0, steer: 0, lift: 0 };
const flat = ( deep = - 30, more = {} ) => ( { floor: () => deep, holds: () => true, top: - TOP, ...more } );
const run = ( sub, input, sea, seconds, dt = 1 / 60 ) => { let out = false; for ( let t = 0; t < seconds && ! out; t += dt ) out = moveSub( sub, input, sea, dt ); return out; };

test( 'the gas takes it the way it points, and it glides to a stop', () => {

	const sub = createSub( { east: 0, north: 0, heading: 90, y: - 10 } );
	run( sub, { ...still, gas: 1 }, flat(), 6 );
	assert.ok( sub.speed > 10 && sub.speed <= 15, `${ sub.speed } m/s` );
	assert.ok( sub.east > 40 && Math.abs( sub.north ) < 0.01 );
	run( sub, still, flat(), 8 );
	assert.ok( Math.abs( sub.speed ) < 0.5, `${ sub.speed } m/s` );

} );

test( 'it backs up, and turns either way', () => {

	const sub = createSub( { east: 0, north: 0, heading: 0, y: - 10 } );
	run( sub, { ...still, brake: 1 }, flat(), 4 );
	assert.ok( sub.speed < - 2 && sub.north < - 3 );
	const right = createSub( { east: 0, north: 0, heading: 0, y: - 10 } );
	run( right, { ...still, gas: 1, steer: 1 }, flat(), 1.5 );
	assert.ok( right.heading > 20 && right.heading < 120 && right.east > 0, `${ right.heading }°` );

} );

test( 'it goes down to the floor and no further, and up to the surface and then out', () => {

	const sub = createSub( { east: 0, north: 0, heading: 0 } );
	assert.equal( run( sub, { ...still, lift: - 1 }, flat( - 20 ), 10 ), false );
	assert.ok( Math.abs( sub.y - ( - 20 + CLEAR ) ) < 1e-6, `${ sub.y }` );
	assert.equal( run( sub, { ...still, lift: 1 }, flat( - 20 ), 10 ), true );
	assert.equal( sub.y, - TOP );
	// (Only when it's asked to: swimming along under the surface isn't.)
	assert.equal( run( createSub( { east: 0, north: 0, heading: 0 } ), { ...still, gas: 1 }, flat( - 20 ), 5 ), false );

} );

test( 'a gentle rise is climbed, a wall isn\'t gone through', () => {

	const hill = createSub( { east: 0, north: 0, heading: 0, y: - 18 } );
	run( hill, { ...still, gas: 1 }, flat( 0, { floor: ( e, n ) => Math.min( - 6, - 20 + Math.max( 0, n ) * 0.4 ) } ), 8 );
	assert.ok( hill.north > 40 && hill.y >= - 6 + CLEAR - 0.01, JSON.stringify( hill ) );
	const wall = createSub( { east: 0, north: 0, heading: 0, y: - 18 } );
	run( wall, { ...still, gas: 1 }, flat( 0, { floor: ( e, n ) => n > 30 ? 3 : - 20 } ), 8 );
	assert.ok( wall.north <= 30.01, `${ wall.north }` );

} );

test( 'a wreck is solid', () => {

	const sub = createSub( { east: 0.4, north: 0, heading: 0, y: - 15 } ), solid = [ { e: 0, n: 40, y: - 16, r: 5 } ];
	for ( let t = 0; t < 10; t += 1 / 60 ) {

		moveSub( sub, { ...still, gas: 1 }, flat( - 20, { solid } ), 1 / 60 );
		assert.ok( Math.hypot( sub.east, sub.north - 40, sub.y + 16 ) >= 5 + CLEAR - 0.05, JSON.stringify( sub ) );

	}

} );

test( 'a slow frame doesn\'t throw it about', () => {

	const sub = createSub( { east: start.at[ 0 ], north: start.at[ 1 ], heading: 300, y: - 6 } );
	const sea = { floor: bed.floor, holds: bed.holds, top: - TOP };
	for ( let i = 0; i < 600; i ++ ) {

		moveSub( sub, { gas: 1, brake: 0, steer: Math.sin( i / 20 ), lift: Math.sin( i / 33 ) < 0 ? - 1 : 0 }, sea, 0.1 );
		assert.ok( sub.y <= - TOP + 1e-9 && sub.y >= Math.min( - TOP, bed.floor( sub.east, sub.north ) + CLEAR ) - 1e-6 && Number.isFinite( sub.heading ), `${ i }: ${ JSON.stringify( sub ) }` );
		assert.ok( bed.inWater( sub.east, sub.north ) > 0, 'still in the water' );

	}

} );

test( 'Vancouver\'s floor: under the sea in the water, over it on land, no cliffs out in the open', () => {

	let deepest = 0;
	for ( let e = - 4400; e < 4400; e += 47 ) for ( let n = - 3400; n < 3500; n += 47 ) {

		const y = bed.floor( e, n ), out = bed.inWater( e, n );
		assert.ok( Number.isFinite( y ) );
		if ( out > 15 ) assert.ok( y < - 1.5, `${ e },${ n }: ${ y }` );
		if ( out < - 10 ) assert.ok( y > 3, `${ e },${ n }: ${ y }` );
		if ( out > 60 ) assert.ok( Math.abs( bed.floor( e + 2, n ) - y ) < 2.5, `${ e },${ n }` );
		deepest = Math.min( deepest, y );

	}

	assert.ok( deepest < - 35 && deepest > - 90, `${ deepest }` );

} );

test( 'everything to be found is in water deep enough, apart, and can be come upon', () => {

	assert.ok( bed.floor( ...start.at ) < - DIVE_DEPTH );
	for ( const find of finds ) {

		const y = bed.floor( ...find.at );
		assert.ok( y < - DIVE_DEPTH && bed.holds( ...find.at, 60 ), `${ find.id }: ${ y.toFixed( 1 ) }, ${ bed.inWater( ...find.at ).toFixed() } m out` );
		assert.equal( upon( finds, [], { east: find.at[ 0 ] + 5, north: find.at[ 1 ], y: Math.min( - TOP, y + 6 ) }, bed.floor )?.id, find.id );
		for ( const other of finds ) assert.ok( other === find || Math.hypot( other.at[ 0 ] - find.at[ 0 ], other.at[ 1 ] - find.at[ 1 ] ) > 150, `${ find.id } and ${ other.id }` );

	}

	assert.ok( ALL_POINTS > 0 );

} );

test( 'the sonar points at the nearest one left', () => {

	const list = [ { id: 'a', at: [ 0, 100 ], near: 10 }, { id: 'b', at: [ 300, 0 ], near: 10 } ], at = { east: 0, north: 0, heading: 90 };
	assert.deepEqual( [ sonar( list, [], at ).find.id, Math.round( sonar( list, [], at ).turn ) ], [ 'a', - 90 ] );
	assert.deepEqual( [ sonar( list, [ 'a' ], at ).find.id, Math.round( sonar( list, [ 'a' ], at ).turn ) ], [ 'b', 0 ] );
	assert.equal( sonar( list, [ 'a', 'b' ], at ), null );

} );
