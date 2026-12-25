// npm run test:city-insides: what's inside the buildings the Workshop's ram goes into
// (src/drive-app/city/inside-plan.js, inside-kit.js), in node: every sort of building has a plan that keeps
// inside its walls and off the street, no bigger than a phone can hold, and every thing in it can be knocked
// over, is counted, and is on the board's list.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inDoorway, insideRing, KINDS, kindOf, MOST, planInside, storeyAt } from '../src/drive-app/city/inside-plan.js';
import { doorSpots } from '../src/drive-app/city/doors.js';
import { shapeOf, STRETCHED, THINGS } from '../src/drive-app/city/inside-kit.js';
import { SMASH } from '../src/drive-app/city/smash.js';
import { MATERIALS, givenBy } from '../src/drive-app/city/workshop-rules.js';
import { CITY_HITS } from '../src/drive-app/city-board.js';

const box = ( w, h ) => [ [ 0, 0 ], [ w, 0 ], [ w, h ], [ 0, h ] ].map( ( [ x, y ] ) => ( { x, y } ) );
const el = [ [ 0, 0 ], [ 30, 0 ], [ 30, 12 ], [ 12, 12 ], [ 12, 28 ], [ 0, 28 ] ].map( ( [ x, y ] ) => ( { x, y } ) );
const turned = ( p, a ) => p.map( ( { x, y } ) => ( { x: x * Math.cos( a ) - y * Math.sin( a ) + 900, y: x * Math.sin( a ) + y * Math.cos( a ) - 400 } ) );
const SORTS = {
	home: { p: box( 12, 10 ), area: 120, house: true }, office: { p: turned( box( 60, 40 ), 0.5 ), area: 2400, style: 'glass_blue', top: 80 },
	shop: { p: turned( box( 14, 20 ), 1.1 ), area: 280, style: 'shopfront' }, store: { p: box( 80, 60 ), area: 4800, top: 8 },
	warehouse: { p: box( 40, 60 ), area: 2400, style: 'industrial' }, parkade: { p: box( 50, 40 ), area: 2000, parkade: true },
};

test( 'each sort of building gets the rooms and things of its sort', () => {

	for ( const [ kind, f ] of Object.entries( SORTS ) ) {

		assert.equal( kindOf( f ), kind );
		const plan = planInside( { index: 4, foot: 0, ...f } );
		assert.equal( plan.kind, kind );
		assert.ok( plan.things.length > 3, `${ kind }: ${ plan.things.length } things` );
		assert.ok( ! KINDS[ kind ].rooms || kind === 'shop' || plan.walls.length > 4, `${ kind }: ${ plan.walls.length } panels` );

	}

} );

test( 'it all stands inside the walls, off the street, and is the same each time', () => {

	for ( const p of [ el, turned( el, 0.7 ), box( 9, 7 ), box( 200, 150 ) ] ) for ( const style of [ 'brick', 'glass_blue', 'shopfront', 'industrial' ] ) {

		const free = ( x, y ) => Math.abs( x + y - 20 ) > 3, f = { index: 12, foot: 0, top: 30, area: 500, style, p };
		const plan = planInside( f, { free } );
		for ( const [ x, y ] of [ ...plan.walls, ...plan.things.map( t => t.slice( 1 ) ) ] ) assert.ok( insideRing( p, x, y ) && free( x, y ), `${ style } ${ x },${ y }` );
		assert.deepEqual( planInside( f, { free } ), plan );
		for ( const size of [ 'small', 'large' ] ) { const { walls, things } = planInside( f, { most: MOST[ size ] } ); assert.ok( walls.length + things.length > 2, `${ style } ${ size }: something` ); assert.ok( walls.length + things.length <= MOST[ size ], `${ style } ${ size }: ${ walls.length } + ${ things.length }` ); }

	}

} );

test( 'every floor up has its own rooms, level with the ones outside, and none over the roof', () => {

	const f = { index: 9, foot: 10, storey: 3.2, top: 30, area: 900, style: 'shopfront', p: box( 30, 30 ) };
	const floors = new Map();
	for ( let y = 13; y < 32; y += 0.25 ) { const on = storeyAt( f, 12.9, y ); if ( on ) floors.set( on.k, on ); }
	const list = [ ...floors.values() ];
	assert.ok( list.length === 5, `${ list.length } floors` );
	for ( const [ i, { floor, ceiling } ] of list.entries() ) {

		assert.ok( ceiling - floor >= 2.2 && ceiling < 30, `${ floor } to ${ ceiling }` );
		assert.ok( ! i || floor > list[ i - 1 ].ceiling, 'over the one below' );

	}

	assert.equal( storeyAt( f, 12.9, 29.8 ), null, 'over the top one' );
	assert.equal( storeyAt( { ...f, top: 13.5 }, 12.9, 13 ), null, 'none in a bungalow' );
	const plans = [ 0, 1, 2 ].map( storey => planInside( f, { storey } ) );
	assert.equal( plans[ 0 ].kind, 'shop' );
	assert.ok( plans.slice( 1 ).every( plan => [ 'home', 'office' ].includes( plan.kind ) && plan.things.length > 3 ) );
	assert.notDeepEqual( plans[ 1 ].things, plans[ 2 ].things, 'each its own' );
	assert.equal( planInside( { ...f, style: 'brick' }, { sort: 'shop' } ).kind, 'shop', 'a shop behind a shopfront' );

} );

test( 'doors go where the shops have theirs, then in the walls by a street', () => {

	const f = { index: 3, p: box( 30, 20 ) }, shop = { at: [ 10, 0 ], out: [ 0, - 1 ], right: [ 1, 0 ], width: 6, door: 5 };
	const [ first ] = doorSpots( f, [ shop ] );
	assert.ok( first.shop && first.e === 12 && first.n === 0 && first.on === - 1, JSON.stringify( first ) );
	assert.ok( ! doorSpots( f, [ { ...shop, shut: true } ] ).some( one => one.shop ), 'not in a shut one' );
	const [ side ] = doorSpots( f, [], ( e, n ) => e > 30 );
	assert.ok( side.e === 30 && side.n === 10 && side.oe === 1, JSON.stringify( side ) );
	for ( const p of [ f.p, [ ...f.p ].reverse(), turned( el, 0.7 ) ] ) for ( const { e, n, oe, on } of doorSpots( { p } ) ) assert.ok( insideRing( p, e - oe * 0.3, n - on * 0.3 ) && ! insideRing( p, e + oe * 0.3, n + on * 0.3 ), 'it opens outward' );
	// Nothing in the way in.
	for ( const style of [ 'brick', 'glass_blue', 'shopfront', 'industrial' ] ) for ( const p of [ box( 30, 20 ), turned( box( 14, 12 ), 0.4 ) ] ) {

		const doors = doorSpots( { p } ).slice( 0, 2 ), plan = planInside( { index: 5, foot: 0, top: 20, area: 500, style, p }, { doors } );
		assert.ok( plan.things.length > 3 );
		for ( const [ x, y ] of [ ...plan.walls, ...plan.things.map( t => t.slice( 1 ) ) ] ) assert.ok( ! doors.some( door => inDoorway( door, x, y ) ), style );

	}

} );

test( 'everything there can be hit, counted, and kept on the board', () => {

	const names = [ ...THINGS ];
	assert.ok( names.length > 30 );
	for ( const name of names ) {

		const geometry = shapeOf( name ), hit = SMASH[ `in-${ name }` ];
		assert.ok( geometry.attributes.position.count > 0 && geometry.attributes.color, name );
		geometry.computeBoundingBox();
		assert.ok( geometry.boundingBox.min.y > - 0.02 && geometry.boundingBox.max.y < 3.5, name );
		if ( STRETCHED.has( name ) ) assert.ok( Math.abs( geometry.boundingBox.max.y - 1 ) < 0.01, name );
		assert.ok( hit, `${ name } can be hit` );
		assert.ok( CITY_HITS.has( hit[ 0 ] ), `${ hit[ 0 ] } is on the board's list` );
		// (From 100 points a hit hurts the car.)
		assert.ok( hit[ 1 ] < 100, name );
		const given = givenBy( hit[ 0 ] );
		assert.ok( ! given || MATERIALS.some( m => m.id === given[ 0 ] ), hit[ 0 ] );

	}

	const kinds = new Set( Object.values( SORTS ).flatMap( f => planInside( { index: 4, foot: 0, ...f } ).things.map( ( [ name ] ) => name ) ) );
	for ( const name of kinds ) assert.ok( names.includes( name ), `${ name } has a shape` );

} );
