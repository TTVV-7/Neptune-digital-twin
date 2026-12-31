// City Drive's roofs on posts and its gas stations (roofs-plan.js, open-roofs.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { OPEN_ROOF, boxOf, planRoof, planStations, shelterRoofs } from '../src/drive-app/city/roofs-plan.js';
import { buildOpenRoofs } from '../src/drive-app/city/open-roofs.js';

const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ];

test( 'its posts stand under it, off the street', () => {

	const roof = planRoof( box( 0, 0, 20, 9 ) );
	assert.deepEqual( roof.box.at, [ 10, 4.5 ] );
	assert.ok( roof.posts.length >= 6 && roof.posts.every( ( [ x, y ] ) => x > 0 && x < 20 && y > 0 && y < 9 ) );
	assert.ok( roof.up > 4 && roof.up < 5 );
	// (A lane right through its middle: none of them on it.)
	const through = planRoof( box( 0, 0, 20, 9 ), { free: x => Math.abs( x - 10 ) > 2 } );
	assert.ok( through.posts.length >= 4 && through.posts.every( ( [ x ] ) => Math.abs( x - 10 ) > 2 ) );
	assert.equal( planRoof( box( 0, 0, 20, 9 ), { free: () => false } ), null );
	assert.equal( planRoof( box( 0, 0, 2, 2 ) ), null );
	// (A walkway's cover on one row, as high as the map says.)
	const walk = planRoof( box( 0, 0, 30, 2.6 ), { high: 3.2 } );
	assert.ok( walk.posts.every( ( [ , y ] ) => Math.abs( y - 1.3 ) < 1e-6 ) && Math.abs( walk.up + walk.thick - 3.2 ) < 1e-6 );
	assert.ok( Math.abs( Math.abs( boxOf( [ [ 0, 0 ], [ 14, 14 ], [ 10, 18 ], [ - 4, 4 ] ] ).ux ) - Math.SQRT1_2 ) < 1e-6 );

} );

test( 'a gas station gets the canopy by it, once', () => {

	const canopy = planRoof( box( 0, 0, 20, 9 ) ), market = planRoof( box( 60, 0, 130, 60 ) );
	const { fuel, taken } = planStations( [ [ 12, 25, 0.8 ], [ 15, 22, 0.99 ], [ 90, 20, 0.9 ], [ 900, 0, 1 ] ], [ canopy, market ], { half: 400 } );
	assert.deepEqual( fuel.map( f => f[ 5 ] ), [ 1, 0 ] );
	assert.deepEqual( fuel[ 0 ].slice( 0, 2 ), [ 100, 45 ] );
	assert.deepEqual( fuel[ 0 ].slice( 3, 5 ), [ 10, 4.5 ] );
	assert.ok( Math.abs( Math.abs( Math.sin( fuel[ 0 ][ 2 ] / 100 ) ) - 1 ) < 0.001 );
	assert.deepEqual( [ ...taken ], [ canopy ] );
	// (One whose ground the map has needs no point.)
	assert.equal( planStations( [], [ canopy, market ], { lots: [ box( - 10, - 10, 40, 40 ) ] } ).fuel.length, 1 );

} );

test( 'drawn: its deck, its band and its posts, and something to run into', () => {

	const one = { ring: [ 0, 0, 200, 0, 200, 90, 0, 90 ], y: 7, thick: 0.45, pick: 1, posts: [ [ 1, 1, 2 ], [ 19, 8, 2.5 ] ] }, made = buildOpenRoofs( { list: [ one ] } );
	let low = Infinity, high = - Infinity, west = Infinity;
	for ( const { geometry } of made.group.children ) { const p = geometry.attributes.position.array; for ( let i = 0; i < p.length; i += 3 ) { assert.ok( Number.isFinite( p[ i ] ) ); west = Math.min( west, p[ i ] ); low = Math.min( low, p[ i + 1 ] ); high = Math.max( high, p[ i + 1 ] ); } }
	assert.ok( Math.abs( low - 1.7 ) < 1e-5 && Math.abs( high - 7.57 ) < 1e-5 && Math.abs( west + 20 ) < 1e-5 );
	assert.equal( made.solid.children.length, made.group.children.length );
	assert.equal( buildOpenRoofs( { list: [ one ] }, { but: new Set( [ one ] ) } ).solid, null );

} );

test( 'a shelter stands on posts, as a carport does', () => {

	assert.ok( [ 'shelter', 'roof', 'carport' ].every( kind => OPEN_ROOF.test( kind ) ) && ! OPEN_ROOF.test( 'shed' ) );
	const { up, posts } = planRoof( [ [ 0, 0 ], [ 20, 0 ], [ 20, 2.4 ], [ 0, 2.4 ] ] );
	assert.ok( up > 2.2 && up < 3 && posts.length >= 3 );

} );

test( 'a ready-made city\'s shelters stand over their ground, and are drawn', () => {

	const list = shelterRoofs( [ [ 1000, 1000, 1200, 1000, 1200, 1024, 1000, 1024 ] ], e => e / 100 );
	assert.equal( list.length, 1 );
	assert.ok( list[ 0 ].y > 1.2 + 2.2 && list[ 0 ].posts.every( ( [ e, , y ] ) => Math.abs( y - e / 100 ) < 1e-9 ) );
	assert.equal( buildOpenRoofs( { list } ).count, 1 );

} );
