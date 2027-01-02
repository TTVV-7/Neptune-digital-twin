import assert from 'node:assert/strict';
import test from 'node:test';
import { inCanada, planMailBoxes } from '../src/drive-app/city/mail-boxes-plan.js';
import { mailBoxParts, mailShapes } from '../src/drive-app/city/mail-boxes.js';
import { SMASH } from '../src/drive-app/city/smash.js';

const run = steps => { let r; while ( ! ( r = steps.next() ).done ); return r.value; };
// A street 400 m long going east, with a house each 16 m on both sides of it.
const street = [ [ [ - 2000, 0, 2000, 0 ], 8, 'minor', null ] ], homes = Array.from( { length: 50 }, ( _, i ) => [ - 196 + ( i >> 1 ) * 16, i % 2 ? 20 : - 20 ] );
const walk = ( x, y ) => Math.abs( y ) > 6 && Math.abs( y ) < 7.6, road = ( x, y, by = 0 ) => Math.abs( y ) < 4 + by;

test( 'Canada, and not the towns just over its border', () => {

	for ( const at of [ [ 49.166, - 122.79 ], [ 48.43, - 123.37 ], [ 43.65, - 79.38 ], [ 45.5, - 73.57 ], [ 44.65, - 63.58 ], [ 51.05, - 114.07 ], [ 42.98, - 81.25 ] ] ) assert.ok( inCanada( ...at ), at.join() );
	for ( const at of [ [ 48.75, - 122.48 ], [ 47.6, - 122.33 ], [ 42.33, - 83.05 - 0.1 ], [ 42.89, - 78.87 ], [ 44.48, - 73.21 ], [ 58.3, - 150 ], [ 51.5, - 0.1 ], [ 46.8, - 100.8 ] ] ) assert.ok( ! inCanada( ...at ), at.join() );

} );

test( 'one set to a few dozen homes, off the road and the walk, where nothing stands', () => {

	const list = planMailBoxes( street, homes, { walk, street: road } );
	assert.ok( list.length >= 2 && list.length <= 4, String( list.length ) );
	for ( const { at: [ x, y ], many, heading } of list ) {

		assert.ok( ! walk( x, y ) && ! road( x, y, 0.5 ) && many >= 2 && many <= 5 );
		// Between the kerb and the walk they're opened from the walk, so its doors look away from the road.
		assert.ok( Math.abs( y ) < 6 && Math.cos( heading ) * y > 0 );

	}
	for ( const a of list ) for ( const b of list ) if ( a !== b ) assert.ok( Math.hypot( a.at[ 0 ] - b.at[ 0 ], a.at[ 1 ] - b.at[ 1 ] ) > 80 );
	assert.equal( planMailBoxes( street, homes, { walk, street: road, free: () => false } ).length, 0 );
	assert.equal( planMailBoxes( street, homes.slice( 0, 8 ), { walk, street: road } ).length, 0 );
	assert.equal( planMailBoxes( [ [ street[ 0 ][ 0 ], 8, 'major', null ] ], homes, { walk, street: road } ).length, 0 );

} );

test( 'with no walk their doors look to the road', () => { for ( const { at: [ , y ], heading } of planMailBoxes( street, homes, { street: road } ) ) assert.ok( Math.cos( heading ) * y < 0 ); } );

test( 'they are light, drawn in a piece, and can be knocked over', () => {

	const { mail } = mailShapes(), made = run( mailBoxParts( planMailBoxes( street, homes, { walk, street: road } ), () => 0 ) );
	assert.ok( mail.triangles[ 0 ] < 1600 && mail.triangles[ 1 ] < 360, mail.triangles.join() );
	assert.ok( made.count >= 2 && made.group.children.length <= 2 && SMASH[ 'mail-boxes' ] );
	assert.equal( run( mailBoxParts( [] ) ), null );

} );
