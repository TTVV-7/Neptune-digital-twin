import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector2 } from 'three';
import { buildDistrict } from '../src/drive-app/city/district.js';
import { hasDrives, HOME_THINGS, homeShapes, homeYardParts } from '../src/drive-app/city/home-yards.js';
import { SMASH } from '../src/drive-app/city/smash.js';
import { CITY_HITS } from '../src/drive-app/city-board.js';

// What households keep outdoors (district.js's `homes`, drawn by home-yards.js).
const NONE = { containers: [], cranes: [], silos: [], rails: [], lots: [] };
const houses = Array.from( { length: 60 }, ( _, i ) => { const x = i % 20 * 22, y = Math.floor( i / 20 ) * 70 + 18; return { index: i, house: true, area: 90, p: [ [ x - 5, y - 4.5 ], [ x + 5, y - 4.5 ], [ x + 5, y + 4.5 ], [ x - 5, y + 4.5 ] ].map( c => new Vector2( ...c ) ) }; } );
const near = ( x, y ) => { const line = Math.floor( y / 70 ) * 70; return [ x, line, 7, 1, 0 ]; };
const homes = ( options = {} ) => buildDistrict( NONE, () => 3, houses, { nearestRoad: near, nearestStreet: near, roadsNear: ( x, y, by = 0 ) => ( ( y + 35 ) % 70 + 70 ) % 70 - 35 < 3.5 + by && ( ( y + 35 ) % 70 + 70 ) % 70 - 35 > - 3.5 - by, ...options } ).homes;

test( 'houses have things out the back and by the drive', () => {

	const list = homes( { outdoors: true } ), kinds = new Set( list.map( one => one[ 0 ] ) );
	assert.ok( list.length > 40, `${ list.length }` );
	assert.ok( kinds.size > 9, [ ...kinds ].join() );
	assert.ok( [ ...kinds ].every( kind => HOME_THINGS.includes( kind ) ) );
	assert.ok( kinds.has( 'boat' ) || kinds.has( 'camper' ) || kinds.has( 'hoop' ) );

} );

test( 'none in a house, in the street or on one another', () => {

	const list = homes( { outdoors: true } );
	for ( const [ kind, x, y ] of list ) { assert.ok( ! houses.some( h => Math.abs( x - ( h.p[ 0 ].x + 5 ) ) < 5 && Math.abs( y - ( h.p[ 0 ].y + 4.5 ) ) < 4.5 ), kind ); assert.ok( ( y % 70 + 70 ) % 70 > 3.5 ); }
	for ( let i = 0; i < list.length; i ++ ) for ( let j = i + 1; j < list.length; j ++ ) assert.ok( Math.hypot( list[ i ][ 1 ] - list[ j ][ 1 ], list[ i ][ 2 ] - list[ j ][ 2 ] ) > 1.2, `${ list[ i ] } | ${ list[ j ] }` );

} );

test( 'no boats, campers or hoops where houses have no drives for them, and none on a steep yard', () => {

	assert.ok( ! homes().some( ( [ kind ] ) => /boat|camper|hoop/.test( kind ) ) );
	assert.ok( hasDrives( [ 49.2, - 123 ] ) && hasDrives( [ - 37.8, 145 ] ) && ! hasDrives( [ 51.5, - 0.1 ] ) && ! hasDrives( [ 35.6, 139.7 ] ) );

} );

test( 'each has two shapes that are light, and can be knocked over for points', () => {

	for ( const [ kind, { triangles: [ close, far ] } ] of Object.entries( homeShapes() ) ) { assert.ok( close < 450 && far < 240 && far < close, `${ kind } ${ close } ${ far }` ); assert.ok( CITY_HITS.has( SMASH[ `home-${ kind }` ][ 0 ] ), kind ); }
	const parts = homeYardParts( homes( { outdoors: true } ) );
	let part; do part = parts.next(); while ( ! part.done );
	assert.ok( part.value.group.children.length > 10 );

} );
