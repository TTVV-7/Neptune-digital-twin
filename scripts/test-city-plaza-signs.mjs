// The signs by the road at shopping plazas: node --test scripts/test-city-plaza-signs.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { planPlazaSigns, plazaGrounds } from '../src/drive-app/city/plaza-signs-plan.js';
import { buildPlazaSigns } from '../src/drive-app/city/plaza-signs.js';
import { groundsTest } from '../src/drive-app/city/grounds-plan.js';

// A street along y = 0, 5 m either side; a car park beyond it, and a row of shops at the back of that.
const streets = [ [ - 200, 0, 200, 0, 5 ] ], lot = [ [ - 40, 9 ], [ 40, 9 ], [ 40, 50 ], [ - 40, 50 ] ];
const shop = ( x, y, name, room = 'food', kind = 'food' ) => [ x * 10, y * 10, name, kind, room ];
const row = [ shop( - 20, 56, 'Noodle House' ), shop( 0, 56, 'Green Grocer', 'grocery', 'shop' ), shop( 20, 56, 'Corner Bakery', 'cafe', 'cafe' ) ];
const plan = ( shops = row, more ) => planPlazaSigns( [ lot ], shops, { streets, free: ( x, y ) => Math.abs( y ) > 5.3, ...more } );

test( 'a plaza has one sign, by its street, with its shops on it and the grocer first', () => {

	const [ one, ...rest ] = plan();
	assert.equal( rest.length, 0 );
	assert.equal( one.names[ 0 ], 'Green Grocer' );
	assert.deepEqual( [ ...one.names ].sort(), [ 'Corner Bakery', 'Green Grocer', 'Noodle House' ] );
	assert.ok( one.at[ 1 ] > 9 && one.at[ 1 ] < 15, `${ one.at }` );
	assert.equal( Math.abs( one.turn[ 0 ] ), 1 );

} );

test( 'two shops are no plaza, nor is a street of shops with a car park behind, nor the shops over the road', () => {

	assert.equal( plan( row.slice( 1 ) ).length, 0 );
	assert.equal( planPlazaSigns( [ lot.map( ( [ x, y ] ) => [ x, y + 20 ] ) ], row.map( ( [ x, , ...more ] ) => [ x, 80, ...more ] ), { streets } ).length, 0 );
	assert.equal( plan( row.map( ( [ x, , ...more ] ) => [ x, - 80, ...more ] ) ).length, 0 );
	assert.equal( plan( row, { high: () => 60 } ).length, 0 );

} );

test( 'one shop listed twice is on it once, and what is no shop, or no child\'s business, is not', () => {

	const names = plan( [ ...row, shop( 5, 56, 'Green Grocer Pharmacy' ), shop( 9, 56, 'Corner Cannabis' ), shop( 12, 56, 'TEST MERCHANT' ), shop( 14, 56, 'Jo Bloggs', 'office', 'bank' ), shop( 16, 56, 'Town Credit Union', 'office', 'bank' ) ] )[ 0 ].names;
	assert.deepEqual( [ ...names ].sort(), [ 'Corner Bakery', 'Green Grocer', 'Noodle House', 'Town Credit Union' ] );

} );

test( 'it keeps off what is built, off slopes, and away from a tall sign that is there already', () => {

	for ( const more of [ { free: () => false }, { lie: ( x, y ) => y }, { signs: [ - 40, 0, 40 ].map( x => [ x, 10 ] ) } ] ) assert.equal( plan( row, more ).length, 0 );

} );

test( 'its boards are drawn on both faces, inside the ground kept for it with room before each to read it, in a few hundred triangles', () => {

	for ( const look of [ 0, 1, 2 ] ) for ( const many of [ 3, 8 ] ) {

		const one = { at: [ 100, 50 ], turn: [ 0.6, 0.8 ], names: Array.from( { length: many }, ( _, k ) => `Shop ${ k }` ), look, seed: 12345 + look }, on = groundsTest( plazaGrounds( [ one ] ) ), { group, signs, solid, count } = buildPlazaSigns( [ one ], () => 7 );
		assert.equal( signs.length, many * 2 );
		assert.equal( count.signs, 1 );
		for ( const { at: [ e, y, n ] } of signs ) { assert.ok( on( e, n ) ); assert.ok( y > 7.4 && y < 15, `${ y }` ); }
		for ( const h of [ - 6, 6 ] ) assert.ok( on( 100 + 0.6 * h, 50 + 0.8 * h ) );
		let triangles = 0;
		group.traverse( o => { if ( ! o.geometry ) return; const p = o.geometry.attributes.position; triangles += p.count / 3; for ( let i = 0; i < p.count; i ++ ) { assert.ok( Number.isFinite( p.getY( i ) ) ); assert.ok( on( - p.getX( i ), p.getZ( i ) ), `${ look }: ${ - p.getX( i ) - 100 }, ${ p.getZ( i ) - 50 }` ); } } );
		assert.ok( triangles > 200 && triangles < 900, `${ triangles }` );
		assert.ok( solid.children.length );

	}

} );
