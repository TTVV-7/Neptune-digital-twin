// A port's own ground (a landmark's `works`, src/drive-app/city/icon-places.js) and the coal cars that stand in it (yard-cars.js).
import assert from 'node:assert/strict';
import test from 'node:test';
import { ICON_PLACES, inYard } from '../src/drive-app/city/icon-places.js';
import { inTheWay, planYardCars } from '../src/drive-app/city/yard-cars.js';
import { track } from '../src/drive-app/city/roadnet.js';

const line = ( y, x0 = - 400, x1 = 400 ) => Array.from( { length: 41 }, ( _, i ) => [ ( x0 + ( x1 - x0 ) * i / 40 ) * 10, y * 10 ] ).flat();
const within = ( e, n ) => Math.abs( e ) < 300 && Math.abs( n ) < 100;

test( 'a works\' boxes are its own ground, turned as it stands, and nothing past them', () => {

	const works = [ { at: [ 100, 50 ], heading: 0, works: [ [ - 300, - 20, 300, 20 ] ] } ];
	assert.ok( inYard( works, 100, 340 ), 'heading north, x runs north' );
	assert.ok( ! inYard( works, 390, 50 ) );
	assert.ok( ! inYard( works, 100, 340, false, true ), 'its tracks are kept' );
	assert.ok( ! inYard( works, 100, 340, true ), 'it\'s not bare' );

} );

test( 'Neptune Terminals has a works, and its parts are all one place', () => {

	const parts = ICON_PLACES.filter( p => p.id.startsWith( 'neptune-' ) );
	assert.equal( parts.length, 3 );
	assert.ok( parts.some( p => p.works?.length ) );
	for ( const p of parts ) assert.ok( Math.abs( p.lat - 49.3054 ) < 0.004 && Math.abs( p.lon + 123.0491 ) < 0.006, p.id );

} );

test( 'cars stand coupled on the tracks inside, a car\'s length apart, and none on a train\'s line', () => {

	const rails = [ line( 0 ), line( 6 ), line( 12 ) ];
	const cars = planYardCars( rails, { within, busy: [ { way: track( Float32Array.from( line( 6 ).map( v => v / 10 ) ) ) } ] } );
	assert.ok( cars.length > 10, `${ cars.length }` );
	for ( const c of cars ) assert.ok( within( c.e, c.n ) && Math.abs( c.n - 6 ) > 4, `${ c.e }, ${ c.n }` );
	for ( const a of cars ) for ( const b of cars ) if ( a !== b && Math.abs( a.n - b.n ) < 1 ) assert.ok( Math.abs( a.e - b.e ) > 16, `${ a.e } and ${ b.e }` );

} );

test( 'none where a road crosses, none outside, and never more than asked for', () => {

	const rails = [ line( 0 ), line( 8 ), line( 300 ) ];
	const cars = planYardCars( rails, { within, free: e => Math.abs( e ) > 30, most: 9 } );
	assert.ok( cars.length > 0 && cars.length <= 9 );
	for ( const c of cars ) assert.ok( Math.abs( c.e ) > 30 && c.n < 100 );
	assert.equal( planYardCars( rails, { within: () => false } ).length, 0 );

} );

test( 'none stands across the view from where a drive starts', () => {

	const blocks = inTheWay( [ { at: [ 0, 0 ], heading: 90 } ] );
	const cars = planYardCars( [ line( 0 ), line( 40 ), line( - 90 ) ], { within, free: ( e, n ) => ! blocks( e, n ) } );
	assert.ok( cars.some( c => c.e < - 20 ), 'they stand behind it' );
	for ( const c of cars ) assert.ok( c.e < - 13 || c.e > 129 || Math.abs( c.n ) > 16 + c.e * 0.6, `one at ${ c.e }, ${ c.n }` );

} );
