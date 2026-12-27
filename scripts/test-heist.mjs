// Hometown Heist's rules (src/drive-app/heist/game.js) on a made-up piece of ground: node --test scripts/test-heist.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame } from '../src/drive-app/heist/game.js';
import { BIT, PROPS, roofColour, roofsAt } from '../src/drive-app/heist/look.js';

const quiet = () => new Proxy( {}, { get: () => () => {} } );
// Flat road all round, one long wall at x = 40, a lake past x < -60, and one street to put things on.
function town( { someStreet = () => null } = {} ) {

	const wall = { ax: 40, ay: 500, bx: 40, by: - 500 }, said = [], view = { under: quiet(), over: quiet(), lights: quiet() };
	const street = { x: 0, y: 0, a: { x: 0, y: 0, to: [] }, b: { x: 50, y: 0, to: [] }, street: { half: 4, name: 'High Street' } };
	const world = { bits: x => x > 40 ? BIT.building : x < - 60 ? BIT.water : BIT.road, open: x => x <= 40 && x >= - 60, wallsNear: ( x, y, r, each ) => each( wall ), someStreet, streetAt: () => street };
	const game = createGame( { world, view, sound: quiet(), say: s => said.push( s ) } );
	game.reset( 0, 0, 0 );
	return { game, world, said, run( secs, input = {} ) { for ( let t = 0; t < secs; t += 0.0125 ) game.step( 0.0125, { gas: 0, steer: 0, brake: false, ...input } ); } };

}
const things = list => ( { box: [ - 100, - 100, 100, 100 ], props: Float32Array.from( list.flatMap( ( [ kind, x, y ] ) => [ PROPS.indexOf( kind ), x, y, 0 ] ) ), parked: new Float32Array(), gone: new Set(), drawn: { drop() {} } } );

test( 'gas drives the way it points, and a wall stops it', () => {

	const { game, run } = town();
	run( 1, { gas: 1 } );
	assert.ok( game.you.x > 5 && Math.abs( game.you.y ) < 0.1 );
	run( 5, { gas: 1 } );
	assert.ok( game.you.x < 40, `through the wall, at ${ game.you.x }` );
	assert.ok( game.you.hp < 100 );

} );

test( 'what is hit pays, once, and enough of it brings the police', () => {

	const { game, said, run } = town(), cell = things( [ [ 'fruit', 8, 0 ], [ 'cafe', 12, 0 ], [ 'stop', 16, 0 ], [ 'fruit', 20, 0 ], [ 'hydrant', 8, 30 ] ] );
	game.cellIn( cell );
	run( 2.2, { gas: 1 } );
	assert.equal( game.state.smashed, 4 );
	assert.deepEqual( [ ...cell.gone ].sort( ( a, b ) => a - b ), [ 0, 4, 8, 12 ] );
	assert.equal( game.state.cash, 300 + 250 + 250 + 300 * 2 );
	assert.equal( game.state.stars, 1 );
	assert.equal( said.length, 1 );

} );

test( 'a bag of cash pays and mends the car', () => {

	let left = 1;
	const { game, run } = town( { someStreet: () => left -- < 1 ? null : ( { x: 10, y: 0, street: { name: 'High Street', half: 1 }, a: { x: 0, y: 0, to: [] }, b: { x: 50, y: 0, to: [] } } ) } );
	game.you.hp = 50;
	run( 1.2, { gas: 1 } );
	assert.equal( game.state.bags, 1 );
	assert.ok( game.state.cash >= 1500 );
	assert.equal( game.you.hp, 70 );

} );

test( 'sat still beside a police car: busted, and nothing more is earned', () => {

	const { game, run } = town();
	game.state.heat = 5; game.state.stars = 1;
	game.cops.push( { kind: 'cop0', cop: true, x: - 7, y: 0, a: 0, vx: 0, vy: 0, w: 0, l: 4.5, wide: 1.95, m: 1, hp: 70, side: 0, stuck: 0, back: 0 } );
	run( 4 );
	assert.equal( game.state.over, 'BUSTED' );
	const { cash, time } = game.state;
	run( 1, { gas: 1 } );
	assert.equal( game.state.cash, cash ); assert.equal( game.state.time, time );

} );

test( 'a car knocked about too much is wrecked', () => {

	const { game, run } = town();
	game.you.hp = 3;
	run( 5, { gas: 1 } );
	assert.equal( game.state.over, 'WRECKED' );

} );

test( 'into the lake: fished out on dry land, a bit worse for it', () => {

	const { game, said, run } = town();
	game.reset( - 50, 0, Math.PI );
	run( 3, { gas: 1 } );
	assert.ok( said.includes( 'FISHED OUT' ) );
	assert.equal( game.state.over, null );
	assert.ok( game.you.hp < 100 );

} );

test( 'people always get out of the way', () => {

	const { game, run } = town();
	game.people.push( { x: 20, y: 0.2, a: 0, look: 0, pace: 1, run: 0, walk: 0 } );
	let near = 99;
	for ( let i = 0; i < 100; i ++ ) { run( 0.0125, { gas: 1 } ); for ( const p of game.people ) near = Math.min( near, Math.hypot( p.x - game.you.x, p.y - game.you.y ) ); }
	assert.ok( near > 1.8, `${ near } m` );

} );

test( 'a mapped grey roof gets a paint, a mapped red one stays red', () => {

	const roofs = roofsAt( 49.28, - 123.12 );
	assert.deepEqual( roofColour( roofs, 5, 10, '#808080' ), roofColour( roofs, 5, 10 ) );
	const [ r, g, b ] = roofColour( roofs, 5, 10, '#b02a20' );
	assert.ok( r > g + 60 && r > b + 60 );

} );

test( 'nose against a wall, it can still turn itself out', () => {

	const { game, run } = town();
	game.reset( 37.6, 0, 0 );
	run( 1.5, { gas: 1, steer: 1 } );
	assert.ok( Math.abs( game.you.a ) > 0.4, `${ game.you.a }` );

} );

test( 'the alarm has the police out before anything is broken', () => {

	const { game, said, run } = town();
	run( 1 );
	assert.equal( game.state.stars, 0 );
	game.alarm(); game.alarm();
	assert.equal( game.state.stars, 1 );
	assert.deepEqual( said, [ 'THE POLICE ARE ON TO YOU' ] );

} );
