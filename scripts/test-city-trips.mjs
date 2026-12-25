// npm run test:city-trips: City Drive's directions (src/drive-app/city/trip-rules.js): which map tiles a trip
// asks for, the roads in them as a graph, the way through it, and the turns along a way.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWays } from '../src/drive-app/city/sight-rules.js';
import { createRoads, longText, metresApart, roadsIn, tilesFor, timeText, tripIn, turnText, turnsOn } from '../src/drive-app/city/trip-rules.js';

// A z12 tile over Vancouver, and a spot in it by the tile's own units.
const Z = 12, X = 647, Y = 1401;
const spot = ( x, y, tx = X ) => ( { lat: Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( Y + y / 4096 ) / 2 ** Z ) ) ) * 180 / Math.PI, lon: ( tx + x / 4096 ) / 2 ** Z * 360 - 180 } );
const road = ( p, kind = 'minor', more = {} ) => ( { p, kind, ramp: false, way: 0, over: false, ...more } );
const tile = ( roads, x = X ) => ( { z: Z, x, y: Y, roads } );
const passes = ( way, x, y ) => way.line.some( at => metresApart( at, spot( x, y ) ) < 15 );

test( 'the tiles asked for: every street nearby, the bigger roads between on a long trip, and never many', () => {

	const at = ( lat, lon ) => ( { lat, lon } );
	const zooms = tiles => [ ...new Set( tiles.map( t => t.z ) ) ];
	assert.deepEqual( zooms( tilesFor( at( 49.28, - 123.12 ), at( 49.2, - 123.18 ) ) ), [ 12 ] );
	assert.deepEqual( zooms( tilesFor( at( 49.28, - 123.12 ), at( 50.12, - 122.96 ) ) ), [ 12, 10 ] );
	assert.deepEqual( zooms( tilesFor( at( 48.86, 2.35 ), at( 45.76, 4.84 ) ) ), [ 12, 8 ] );
	assert.deepEqual( zooms( tilesFor( at( 47.6, - 122.33 ), at( 34.05, - 118.24 ) ) ), [ 12, 6 ] );
	for ( const [ a, b ] of [ [ at( 49.28, - 123.12 ), at( 49.2, - 123.18 ) ], [ at( 0, 10 ), at( 0.12, 10 ) ], [ at( 69.6, 18.9 ), at( 69.7, 19.2 ) ], [ at( 47.6, - 122.33 ), at( 34.05, - 118.24 ) ] ] ) assert.ok( tilesFor( a, b ).length <= 40, `${ tilesFor( a, b ).length } tiles` );

} );

test( 'crossing streets meet, unless one goes over the other', () => {

	const across = road( [ 0, 2000, 4000, 2000 ] ), up = road( [ 2000, 0, 2000, 4000 ] );
	const way = createRoads( [ tile( [ across, up ] ) ] ).route( spot( 100, 2000 ), spot( 2000, 3900 ) );
	assert.ok( passes( way, 2000, 2000 ) );
	assert.ok( Math.abs( way.metres - metresApart( spot( 100, 2000 ), spot( 2000, 2000 ) ) - metresApart( spot( 2000, 2000 ), spot( 2000, 3900 ) ) ) < 10, `${ way.metres } m` );
	assert.equal( createRoads( [ tile( [ across, { ...up, over: true } ] ) ] ).route( spot( 100, 2000 ), spot( 100, 2000 ) ).why, undefined );
	assert.equal( createRoads( [ tile( [ across, { ...up, over: true }, road( [ 1900, 3900, 2100, 3900 ] ) ] ) ] ).route( spot( 100, 2000 ), spot( 2100, 3900 ) ).why, 'way' );

} );

test( 'on over a tile\'s edge, a street that stops just short of another, and a one-way street', () => {

	const way = createRoads( [ tile( [ road( [ 3000, 1000, 4096, 1000, 4160, 1000 ] ) ] ), tile( [ road( [ - 64, 1000, 0, 1000, 900, 1003 ] ), road( [ 904, 0, 904, 3000 ] ) ], X + 1 ) ] ).route( spot( 3000, 1000 ), spot( 904, 2900, X + 1 ) );
	assert.equal( way.why, undefined );
	// A one-way street the wrong way, and a longer way round by two-way ones.
	const block = one => createRoads( [ tile( [ road( [ 1000, 1000, 1600, 1000 ], 'minor', { way: one } ), road( [ 1000, 1000, 1000, 1400, 1600, 1400, 1600, 1000 ] ), road( [ 800, 1000, 1000, 1000 ] ), road( [ 1600, 1000, 1800, 1000 ] ) ] ) ] ).route( spot( 800, 1000 ), spot( 1800, 1000 ) );
	assert.ok( ! passes( block( 1 ), 1000, 1400 ) );
	assert.ok( passes( block( - 1 ), 1000, 1400 ) );

} );

test( 'the quicker way, not the shorter; onto a motorway only by its slip roads', () => {

	const streets = [ road( [ 500, 2000, 3500, 2000 ], 'service' ), road( [ 500, 2000, 500, 1500 ], 'primary' ), road( [ 3500, 1500, 3500, 2000 ], 'primary' ) ];
	const fast = road( [ 0, 1500, 4000, 1500 ], 'motorway', { over: false } );
	const without = createRoads( [ tile( [ ...streets.slice( 0, 1 ), road( [ 500, 2000, 500, 1400 ], 'primary' ), road( [ 3500, 1400, 3500, 2000 ], 'primary' ), fast ] ) ] ).route( spot( 500, 2000 ), spot( 3500, 2000 ) );
	assert.ok( ! passes( without, 500, 1500 ) );
	const slips = [ road( [ 500, 2000, 700, 1500 ], 'motorway', { ramp: true } ), road( [ 3300, 1500, 3500, 2000 ], 'motorway', { ramp: true } ) ];
	assert.ok( passes( createRoads( [ tile( [ streets[ 0 ], fast, ...slips ] ) ] ).route( spot( 500, 2000 ), spot( 3500, 2000 ) ), 700, 1500 ) );

} );

test( 'nowhere near a road: said which end', () => {

	const roads = [ tile( [ road( [ 0, 100, 300, 100 ] ) ] ) ];
	assert.equal( createRoads( roads ).route( spot( 100, 100 ), spot( 4000, 4000 ) ).why, 'to' );
	assert.equal( createRoads( roads ).route( spot( 4000, 4000 ), spot( 100, 100 ) ).why, 'from' );

} );

test( 'a tile\'s roads: driven ones only, in 4096ths whatever the tile\'s own', () => {

	const feature = ( properties, type = 2 ) => ( { type, properties, loadGeometry: () => [ [ { x: 0, y: 0 }, { x: 10, y: 20 } ] ] } );
	const features = [ feature( { class: 'primary', oneway: 1, brunnel: 'bridge' } ), feature( { class: 'path' } ), feature( { class: 'rail' } ), feature( { class: 'ferry' } ), feature( { class: 'service', service: 'parking_aisle' } ), feature( { class: 'minor' }, 3 ) ];
	assert.deepEqual( roadsIn( { length: features.length, extent: 2048, feature: i => features[ i ] } ), [ { p: [ 0, 0, 20, 40 ], kind: 'primary', ramp: false, way: 1, over: true } ] );
	assert.deepEqual( roadsIn( undefined ), [] );

} );

const named = ( roads, streets, of, lanes ) => createWays( [ { roads, names: { streets, of }, lanes } ] );
test( 'the turns, by the streets\' names; a bend with nowhere else to go is none', () => {

	const roads = [ [ [ 0, 0, 0, 1000 ], 10, 'major' ], [ [ 0, 1000, 0, 2000 ], 10, 'major' ], [ [ 0, 1000, 1000, 1000 ], 8, 'minor' ], [ [ 1000, 1000, 1000, 400 ], 8, 'minor' ], [ [ 1000, 400, 2000, 400 ], 8, 'minor' ], [ [ 2000, 400, 2000, 1000 ], 8, 'minor' ], [ [ 2000, 400, 3000, 400 ], 8, 'minor' ] ];
	const way = named( roads, [ 'Main Street', 'First Avenue' ], [ 1, 1, 2, 2, 2, 2, 2 ] ).route( { east: 0, north: 0 }, { east: 200, north: 100 } );
	const turns = turnsOn( way );
	assert.deepEqual( turns.map( turnText ), [ 'Turn right onto First Avenue', 'Turn left onto First Avenue' ] );
	assert.deepEqual( [ way[ turns[ 0 ].k ].east, way[ turns[ 0 ].k ].north ], [ 0, 100 ] );
	assert.equal( turnText( { side: 'left', how: 'bear', onto: '' } ), 'Bear left' );

} );

test( 'the streets built: round by the two-way ones, not up a one-way one', () => {

	const roads = [ [ [ 0, 0, 0, 1000 ], 10, 'major' ], [ [ 0, 0, 500, 0 ], 10, 'major' ], [ [ 500, 0, 500, 1000 ], 10, 'major' ], [ [ 0, 1000, 500, 1000 ], 10, 'major' ] ];
	const from = { east: 0, north: 100 }, to = { east: 0, north: 0 };
	assert.equal( named( roads, [], [] ).route( from, to ).length, 2 );
	// (Its line runs the way its traffic goes: north.)
	assert.equal( named( roads, [], [], { '0,0,0,1000': [ 0, 0, 0, 16 ] } ).route( from, to ).length, 4 );

} );

test( 'how long, and where to in the address', () => {

	assert.deepEqual( [ 4, 340, 1240, 12400, 230400 ].map( longText ), [ '10 m', '340 m', '1.2 km', '12 km', '230 km' ] );
	assert.deepEqual( [ 20, 600, 3600, 5400 ].map( timeText ), [ '1 min', '10 min', '1 h', '1 h 30 min' ] );
	assert.deepEqual( tripIn( '?place=1,2&to=49.3,-123.1&toname=Stanley+Park' ), { lat: 49.3, lon: - 123.1, name: 'Stanley Park' } );
	assert.equal( tripIn( '?to=49.3,-123.1' ).name, 'Your destination' );
	for ( const bad of [ '', '?to=', '?to=a,b', '?to=99,0', '?to=1' ] ) assert.equal( tripIn( bad ), null );

} );
