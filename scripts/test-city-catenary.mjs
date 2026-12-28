import test from 'node:test';
import assert from 'node:assert/strict';
import { ARM, FRAME, SPAN, electric, planCatenary } from '../src/drive-app/city/catenary-plan.js';
import { buildCatenary, HIGH } from '../src/drive-app/city/catenary.js';
import { SMASH } from '../src/drive-app/city/smash.js';

const listOf = plan => Array.from( { length: plan.supports.length / 9 }, ( _, i ) => plan.supports.slice( i * 9, i * 9 + 9 ) );
const north = x => [ x * 10, - 2000, x * 10, 2000 ];

test( 'where ordinary railways have wires', () => {

	assert.ok( electric( 47.4, 8.5 ) && electric( 48.1, 11.6 ) && electric( 35.7, 139.7 ) && electric( 41.4, 2.2 ) );
	assert.ok( ! electric( 49.28, - 123.1 ) && ! electric( 51.5, - 0.1 ) && ! electric( 40.7, - 74 ) && ! electric( - 37.8, 145 ) );

} );

test( 'a mast beside a pair of tracks reaches over both, and there is one for the two', () => {

	const plan = planCatenary( { tram: [ north( 0 ), north( 3 ) ] }, { free: x => x < - 1.5 } ), all = listOf( plan );
	assert.ok( all.length >= 11 && all.length <= 14, `${ all.length }` );
	assert.ok( all.every( q => q[ 0 ] === ARM && q[ 7 ] - q[ 6 ] === 30 ) );
	// (All on the west side, clear of the nearer track.)
	for ( const q of all ) { const mast = q[ 1 ] / 10 + Math.cos( q[ 3 ] / 100 ) * q[ 4 ] / 10; assert.ok( mast < - 1.8 && mast > - 3, `${ mast }` ); }

} );

test( 'in a street of houses the wires are tied across it, wall to wall; none where there is nowhere to stand', () => {

	const plan = planCatenary( { tram: [ north( 0 ) ] }, { free: () => false, housed: x => Math.abs( x ) > 8 } ), all = listOf( plan );
	assert.ok( all.length > 10 && all.every( q => q[ 0 ] === SPAN && q[ 8 ] === 6 ) );
	assert.equal( listOf( planCatenary( { tram: [ north( 0 ) ] }, { free: () => false } ) ).length, 0 );

} );

test( 'a railway of many tracks has frames over them', () => {

	const all = listOf( planCatenary( { rail: [ 0, 4.5, 9, 13.5 ].map( north ) }, { free: x => x < - 2.5 || x > 16 } ) );
	assert.ok( all.length >= 6 && all.length < 12 && all.every( q => q[ 0 ] === FRAME && q[ 8 ] === 1 ), JSON.stringify( all[ 0 ] ) );

} );

test( 'all of it is drawn: the wire over the rails, the masts standing on the ground', () => {

	const built = buildCatenary( planCatenary( { tram: [ north( 0 ) ], rail: [ north( 40 ) ] }, {} ), () => 3 );
	const low = Math.min( ...built.group.children.filter( o => o.name === 'overhead wire' ).map( o => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.min.y; } ) );
	assert.ok( Math.abs( low - 3 - HIGH.tram ) < 0.01, `${ low }` );
	assert.ok( built.count > 15 && SMASH.overheadMast );
	built.update( { x: 9000, z: 0 } );
	assert.ok( built.group.children.every( o => ! o.visible ) );

} );
