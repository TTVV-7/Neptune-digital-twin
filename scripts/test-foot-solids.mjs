// node --test scripts/test-foot-solids.mjs: what someone on foot in City Drive walks round
// (src/drive-app/city/foot-solids.js): a car's box from each side and off a corner, whichever way
// it's parked, a post's round, and the walker moved out of them a little at a time.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFootSolids, outOfBox, outOfRound } from '../src/drive-app/city/foot-solids.js';

const near = ( got, e, n ) => assert.ok( got && Math.abs( got.e - e ) < 1e-9 && Math.abs( got.n - n ) < 1e-9, JSON.stringify( got ) );

test( 'out of a car the shortest way', () => {

	// Pointing north, 4 m long, 2 m wide, at the origin.
	near( outOfBox( 1.2, 0, 0.35, 0, 0, 0, 4, 2 ), 0.15, 0 );
	near( outOfBox( - 1.2, 0, 0.35, 0, 0, 0, 4, 2 ), - 0.15, 0 );
	near( outOfBox( 0, 2.2, 0.35, 0, 0, 0, 4, 2 ), 0, 0.15 );
	// Pointing east: its length along east.
	near( outOfBox( 0, 1.2, 0.35, 0, 0, Math.PI / 2, 4, 2 ), 0, 0.15 );
	near( outOfBox( - 2.2, 0, 0.35, 0, 0, Math.PI / 2, 4, 2 ), - 0.15, 0 );
	assert.equal( outOfBox( 1.4, 0, 0.35, 0, 0, 0, 4, 2 ), null );
	// Off a corner, straight away from it; just past reaching it, clear.
	const corner = outOfBox( 1.2, 2.2, 0.35, 0, 0, 0, 4, 2 );
	assert.ok( corner.e > 0 && Math.abs( corner.e - corner.n ) < 1e-9 );
	assert.equal( outOfBox( 1.3, 2.3, 0.35, 0, 0, 0, 4, 2 ), null );

} );

test( 'out of a post', () => {

	near( outOfRound( 0.4, 0, 0.35, 0, 0, 0.15 ), 0.1, 0 );
	assert.equal( outOfRound( 0.6, 0, 0.35, 0, 0, 0.15 ), null );

} );

test( 'the walker is eased out, and told which way', () => {

	const car = { on: true, e: 0, n: 0, y: 0, heading: 0, length: 4, width: 2 };
	const solids = createFootSolids( { city: () => ( { traffic: { cars: [ car ] } } ) } );
	// (The scene's x is west: at x = -1.2, 1.2 m east of it.)
	const pos = { x: - 1.2, y: 0, z: 0 }, ways = [];
	solids( pos, 0.35, ( x, z ) => ways.push( [ x, z ] ) );
	assert.ok( Math.abs( pos.x + 1.32 ) < 1e-9, `${ pos.x }` );
	solids( pos, 0.35, () => {} );
	assert.ok( Math.abs( pos.x + 1.35 ) < 1e-9, `${ pos.x }` );
	assert.deepEqual( ways, [ [ - 1, 0 ] ] );
	// Over its roof, or knocked off it, it isn't there.
	const over = { x: 0, y: 1.6, z: 0 };
	solids( over, 0.35, () => assert.fail() );
	car.knocked = {};
	solids( { x: 0, y: 0, z: 0 }, 0.35, () => assert.fail() );

} );
