// Tests for old towns' walls (src/drive-app/city/city-walls.js): node scripts/test-city-walls.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Solid } from '../src/drive-app/city/district.js';
import { cityWalls, wallWorks } from '../src/drive-app/city/city-walls.js';

const tags = more => ( { class: 'city_wall', ...( more ? { source_tags: JSON.stringify( more ) } : {} ) } );
const house = ( x, y ) => [ [ x, y, x + 12, y, x + 12, y + 12, x, y + 12 ].map( v => v * 10 ), 80 ];
// A town north of a wall that runs west to east, with a road out through the middle of it.
const town = [ - 80, - 60, - 40, - 20, 20, 40, 60 ].flatMap( x => [ house( x, 12 ), house( x, 32 ) ] );
const road = [ [ 0, - 600, 0, 600 ], 7, 'minor' ];
const line = [ 2, [ [ - 90, 0 ], [ 90, 0 ] ], tags() ];

test( 'a line becomes a wall with its battlements on the side away from the town', () => {

	const [ wall, ...rest ] = cityWalls( [ line ], { buildings: town } );
	assert.equal( rest.length, 0 );
	const many = wall.p.length / 2, south = [], north = [];
	for ( let i = 0; i < many; i ++ ) { const j = ( i + 1 ) % many, y = ( wall.p[ i * 2 + 1 ] + wall.p[ j * 2 + 1 ] ) / 20, long = Math.abs( wall.p[ i * 2 ] - wall.p[ j * 2 ] ); if ( long > 5 ) ( y < 0 ? south : north ).push( wall.out[ i ] ); }
	assert.ok( south.length > 20 && north.length > 20 );
	assert.ok( south.every( v => v === 1 ), 'the south side has them' );
	assert.ok( north.every( v => v === 0 ), 'the town\'s side has none' );

} );

test( 'a road goes through it, both faces open and high enough for a truck', () => {

	const [ wall ] = cityWalls( [ line ], { buildings: town, roads: [ road ] } ), open = wall.gate.map( ( g, i ) => [ g, wall.p[ i * 2 ] / 10 ] ).filter( q => q[ 0 ] );
	assert.ok( open.length >= 4 );
	assert.ok( open.every( ( [ g, x ] ) => g >= 45 && Math.abs( x ) < 10 ) );
	assert.ok( cityWalls( [ line ], { roads: [ [ [ - 900, 15, 900, 15 ], 7, 'minor' ] ] } )[ 0 ].gate.every( g => g === 0 ), 'one along its foot goes by' );

} );

test( 'none where a landmark brings its own, on ground one clears, in a building, or of a ruin', () => {

	const at = { e: 0, n: 0, heading: 0 };
	assert.equal( cityWalls( [ line ], { icons: [ { ...at, walls: 200 } ] } ).length, 0 );
	const split = cityWalls( [ line ], { icons: [ { ...at, clear: [ - 20, - 20, 20, 20 ] } ] } );
	assert.equal( split.length, 2 );
	for ( const wall of split ) for ( let i = 0; i < wall.p.length; i += 2 ) assert.ok( Math.abs( wall.p[ i ] ) > 180 );
	assert.equal( cityWalls( [ line ], { buildings: [ [ [ - 1000, - 100, 1000, - 100, 1000, 100, - 1000, 100 ], 80 ] ] } ).length, 0 );
	assert.equal( cityWalls( [ [ 2, line[ 1 ], tags( { ruins: 'yes' } ) ] ] ).length, 0 );
	assert.equal( cityWalls( [ [ 2, line[ 1 ], { class: 'fence' } ] ] ).length, 0 );

} );

test( 'an outline, either way round, and what it\'s made of', () => {

	const ring = [ [ 0, 0 ], [ 60, 0 ], [ 60, 3 ], [ 0, 3 ] ];
	for ( const shape of [ ring, [ ...ring ].reverse(), [ ring ] ] ) {

		const [ wall ] = cityWalls( [ [ 3, shape, tags( { material: 'brick', height: '9' } ) ] ] );
		assert.equal( wall.high, 9 ); assert.equal( wall.brick, 1 ); assert.ok( wall.p.length > 40 );

	}

} );

test( 'drawn: closed over the ground, its way through clear, within reason in size', () => {

	const slope = ( x, y ) => 10 + x * 0.05 + y * 0.02;
	for ( const look of [ {}, { corbels: true }, { roof: 0xa05030 } ] ) {

		const solid = new Solid();
		for ( const wall of cityWalls( [ line ], { buildings: town, roads: [ road ] } ) ) wallWorks( wall, solid, slope, look );
		const { position } = solid;
		let low = Infinity, high = - Infinity, blocked = 0;
		for ( let i = 0; i < position.length; i += 9 ) {

			const x = - ( position[ i ] + position[ i + 3 ] + position[ i + 6 ] ) / 3, y = ( position[ i + 1 ] + position[ i + 4 ] + position[ i + 7 ] ) / 3, z = ( position[ i + 2 ] + position[ i + 5 ] + position[ i + 8 ] ) / 3;
			assert.ok( [ x, y, z ].every( Number.isFinite ) );
			low = Math.min( low, y - slope( x, z ) ); high = Math.max( high, y - slope( x, z ) );
			if ( Math.abs( x ) < 3 && y - slope( x, z ) < 4 ) blocked ++;

		}
		assert.equal( blocked, 0, 'nothing in the road' );
		assert.ok( low > - 3 && high > 7 && high < 12, `${ low } to ${ high }` );
		assert.ok( position.length / 9 < 180 * 26, `${ position.length / 9 } triangles for 180 m` );

	}

} );

test( 'a slim tower at the wall is stone, with its roof, and not a house', () => {

	const box = ( x, y, w, d ) => [ x, y, x + w, y, x + w, y + d, x, y + d ].map( v => v * 10 ), tower = [ box( - 4, - 4, 8, 8 ), 0, 260 ], house = [ box( 30, 2, 8, 8 ), 0, 260 ], far = [ box( 30, 60, 8, 8 ), 0, 260 ];
	const facts = new Map( [ [ tower, { p: { height: 26, roof_shape: 'pyramidal', roof_height: 5 } } ], [ house, { p: { height: 26, class: 'apartments' } } ], [ far, { p: { height: 26 } } ] ] ), gone = new Set();
	const found = cityWalls( [ line ], { buildings: [ tower, house, far ], facts, gone } ).filter( w => w.tower !== undefined );
	assert.deepEqual( [ ...gone ], [ tower ] );
	assert.equal( found.length, 1 );
	assert.ok( Math.abs( found[ 0 ].high + found[ 0 ].tower / 10 - 26 ) < 0.2, 'as high as the map says' );
	for ( const look of [ {}, { roof: 0x9a5038, quoin: 0xcdbf9f }, { corbels: true } ] ) {

		const solid = new Solid();
		wallWorks( found[ 0 ], solid, () => 12, look );
		const ys = solid.position.filter( ( _, i ) => i % 3 === 1 );
		assert.ok( solid.position.every( Number.isFinite ) );
		assert.ok( Math.max( ...ys ) > 37 && Math.max( ...ys ) < 40.5, `${ Math.max( ...ys ) }` );
		assert.ok( ys.length / 3 < 2200, `${ ys.length / 3 } triangles` );

	}

} );
