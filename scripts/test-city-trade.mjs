// City Drive's car dealers, garages, drive-throughs, car washes and self-storage (trade-plan.js, trade.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { baysOf, forecourts, planTrades, tradeOf } from '../src/drive-app/city/trade-plan.js';
import { buildTrades } from '../src/drive-app/city/trade.js';

const block = ( x0, y0, x1, y1, high = 6, more = {} ) => ( { ring: [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ], area: ( x1 - x0 ) * ( y1 - y0 ), high, ...more } );
const street = [ - 300, - 30, 300, - 30, 5 ], within = list => ( x, y ) => list.some( ( { ring } ) => x > ring[ 0 ][ 0 ] && x < ring[ 2 ][ 0 ] && y > ring[ 0 ][ 1 ] && y < ring[ 2 ][ 1 ] );
const plan = ( trades, buildings, more = {} ) => planTrades( trades, buildings, { streets: [ street ], free: ( x, y ) => ! within( buildings )( x, y ) && Math.abs( y + 30 ) > 5, ...more } );

test( 'what a business is', () => {

	for ( const [ word, name, want ] of [ [ 'auto_dealer', 'Hill Motors', 'dealer' ], [ 'used_auto_dealer', 'Cost Less Cars', 'dealer' ], [ 'auto_dealer', 'A Person - Sales Excellence', null ], [ 'automotive_repair', 'One Stop', 'repair' ], [ 'automotive_repair', 'Mobile Mechanic', null ],
		[ 'tire_shop', 'Tires', 'repair' ], [ 'car_wash', 'Mr. Wash', 'wash' ], [ 'self_storage_facility', 'Maple Self Storage', 'storage' ], [ 'storage_facility', 'Smart Movers', null ], [ 'fast_food_restaurant', 'Burgers', 'fast' ], [ 'restaurant', 'Bistro', null ], [ null, '', null ],
		[ 'hotel', 'Victorian Hotel', 'hotel' ], [ 'hotel', 'Hotel Reviews', null ], [ 'movie_theater', 'Film Board', null ], [ 'theatre_venue', 'Orpheum Theatre', 'cinema' ], [ 'grocery_store', 'T & T', 'market' ], [ 'grocery_store', 'The Milkman', null ] ] ) assert.equal( tradeOf( word, name ), want, `${ word } ${ name }` );

} );

test( 'each is in its own building, its front to the street', () => {

	const list = [ block( - 20, 0, 20, 25 ), block( 60, 0, 78, 14, 5 ), block( 120, 0, 160, 60, 40 ) ];
	const { list: got } = plan( [ [ 0, 10, 'dealer', 1, 'Hill Motors' ], [ 2, 12, 'repair', 1, 'Their Garage' ], [ 69, - 6, 'repair', 0.9, 'Corner Auto' ], [ 140, 20, 'repair', 1, 'Up A Tower' ], [ 260, 0, 'dealer', 1, 'Nowhere' ] ], list );
	assert.deepEqual( got.map( one => [ one.kind, one.index ] ), [ [ 'dealer', 0 ], [ 'repair', 1 ] ] );
	for ( const one of got ) assert.deepEqual( one.out.map( Math.round ), [ 0, - 1 ] );
	// A house, and a building full of shops, are neither.
	assert.equal( plan( [ [ 0, 10, 'repair', 1, 'At Home' ] ], [ block( - 6, 0, 6, 12, 6, { house: true } ) ] ).list.length, 0 );
	assert.equal( plan( [ [ 0, 10, 'fast', 1, 'In A Mall' ] ], [ block( - 12, 0, 12, 20 ) ], { shops: [ [ - 50, 50 ], [ 50, 50 ], [ 0, 80 ] ] } ).list.length, 0 );

} );

test( 'a dealer\'s cars stand clear of each other, of buildings and of the road', () => {

	const buildings = [ block( - 20, 0, 20, 25 ), block( 24, - 12, 34, 10 ) ], { cars } = plan( [ [ 0, 10, 'dealer', 1, 'Hill Motors' ] ], buildings, { bays: [ - 450, 400, 0, 12, 300, 100, 4500, 6 ] } );
	assert.ok( cars.length > 12, String( cars.length ) );
	cars.forEach( ( [ e, n ], i ) => { assert.ok( ! within( buildings )( e, n ) && Math.abs( n + 30 ) > 6 ); for ( const [ x, y ] of cars.slice( i + 1 ) ) assert.ok( Math.hypot( e - x, n - y ) >= 2.3 ); } );
	assert.ok( plan( Array.from( { length: 20 }, ( _, i ) => [ i * 60, 10, 'dealer', 1, `M ${ i }` ] ), Array.from( { length: 20 }, ( _, i ) => block( i * 60 - 20, 0, i * 60 + 20, 25 ) ), { cars: 90 } ).cars.length <= 90 );

} );

test( 'a drive-through has a lane only where there\'s room for one', () => {

	const shop = block( - 8, 0, 8, 22, 4.5 ), one = more => plan( [ [ 0, 10, 'fast', 1, 'Burgers' ] ], [ shop, ...more ] ).list[ 0 ];
	assert.ok( one( [] ).lane.long === 22 );
	assert.equal( one( [ block( 9, - 5, 30, 40 ), block( - 30, - 5, - 9, 40 ), block( - 30, 23, 30, 40 ) ] ).lane, undefined );

} );

test( 'a garage has the doors its front has room for', () => {

	for ( let long = 5.4; long < 60; long += 1.3 ) for ( const seed of [ 0, 1, 2 ] ) { const { n, W, shift } = baysOf( { long, seed } ); assert.ok( n >= 1 && W > 3.5 && Math.abs( shift ) + n * W / 2 <= long / 2 + 0.01, `${ long }` ); }

} );

test( 'drawn, one of each, on level ground and on a slope', () => {

	const buildings = [ 0, 1, 2, 3, 4, 5, 6, 7 ].map( i => block( i * 70 - 12, 0, i * 70 + 12, i > 4 ? 40 : 20, i > 5 ? 24 : 5.5 ) ), kinds = [ 'dealer', 'repair', 'fast', 'wash', 'storage', 'market', 'cinema', 'hotel' ];
	for ( const lie of [ () => 3, ( x, y ) => 3 + x * 0.02 + y * 0.03 ] ) {

		const made = plan( kinds.map( ( kind, i ) => [ i * 70, 10, kind, 1, `${ kind } Storage` ] ), buildings, { lie } ), { group, solid, count, signs } = buildTrades( made, lie );
		assert.deepEqual( kinds.map( kind => count[ kind ] ), kinds.map( () => 1 ) );
		assert.ok( solid.children.length && signs.length >= 5 );
		let triangles = 0;
		group.traverse( o => { const p = o.geometry?.attributes.position; if ( ! p ) return; triangles += p.count / 3; for ( let i = 0; i < p.array.length; i ++ ) assert.ok( Number.isFinite( p.array[ i ] ) ); } );
		assert.ok( triangles < 16000, String( triangles ) );
		for ( const s of signs ) assert.ok( s.wide > 0.4 && s.tall > 0.2 && s.at[ 1 ] > 2.5 );
		assert.ok( forecourts( made ).rings.every( ring => ring.length === 8 && ring.every( Number.isInteger ) ) );

	}

} );

test( 'a hotel and a cinema leave the shops in their building', () => {

	const tower = block( - 15, 0, 15, 30, 60 ), { list } = plan( [ [ 0, 10, 'hotel', 1, 'Hill Hotel' ] ], [ tower ], { shops: Array.from( { length: 8 }, ( _, i ) => [ i * 20 - 80, 30 ] ) } );
	assert.ok( list[ 0 ].over );
	// No sidewalk, no porch.
	assert.equal( planTrades( [ [ 0, 10, 'hotel', 1, 'Hill Hotel' ] ], [ tower ], { streets: [ [ - 300, - 6, 300, - 6, 5 ] ], free: ( x, y ) => y < 0 && y > - 1.2 } ).list.length, 0 );

} );
