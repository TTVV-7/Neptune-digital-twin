// npm run test:city-map: World Drive Build on our own cities (docs/city-map.md), without a page: the ground's
// slopes kept, and the cities' pipes brought to their depth under it.

import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry } from 'three';
import { asItIs } from '../src/drive-app/city/as-it-lies.js';

const SEA = 1, LAKE = 4, N = 60;
const ground = ( height, kind ) => {

	const heights = new Float32Array( N * N ), kinds = new Uint8Array( N * N );
	for ( let i = 0; i < N * N; i ++ ) { heights[ i ] = height( i % N, Math.floor( i / N ) ); kinds[ i ] = kind( i % N, Math.floor( i / N ) ); }
	return { heights, kinds };

};
// A hill 60 m high, falling 1 m a spot.
const hill = c => 100 - c;

test( 'a lake on the hill leaves the land below it as steep as it was, and stays up there', () => {

	const { heights, kinds } = ground( hill, ( c, r ) => c < 15 && r < 15 ? LAKE : 0 );
	const down = asItIs( heights, kinds, N, { SEA, LAKE } );
	for ( let i = 0; i < heights.length; i ++ ) assert.ok( Math.abs( heights[ i ] - ( hill( i % N ) - down ) ) < 1e-4 );
	assert.ok( Math.min( ...heights ) > 1, 'none of it under the water' );
	assert.equal( kinds[ 0 ], LAKE );

} );

test( 'a river at the foot of it is water at 0', () => {

	const { heights, kinds } = ground( c => Math.max( 50, hill( c ) ), c => c >= 51 ? LAKE : 0 );
	assert.equal( asItIs( heights, kinds, N, { SEA, LAKE } ), 50 );
	assert.equal( kinds[ 55 ], SEA );
	assert.equal( heights[ 0 ], 50 );

} );

test( 'by the sea nothing is moved', () => {

	const { heights, kinds } = ground( c => c, c => c < 5 ? SEA : 0 );
	assert.equal( asItIs( heights, kinds, N, { SEA, LAKE } ), 0 );
	assert.equal( heights[ 40 ], 40 );

} );

test( 'a pipe keeps its depth under the city model\'s ground, and its paint lies on what\'s drawn', async () => {

	globalThis.document ??= { baseURI: 'http://localhost/' };
	const { Buried } = await import( '../src/vancouver/buried.js' );
	const { NODES } = await import( '../src/vancouver/tile-data.js' );
	// The lidar's ground at 20 m above the sea, this one 3 m higher over there, its street 0.12 m over it.
	const buried = new Buried( { site: { x: 250, y: 250 }, map: {}, base: '/surrey/' } );
	buried.level = 20;
	buried.groundAt = () => 3;
	buried.surfaceAt = () => 3.12;
	buried.ask = async () => ( { heights: new Float32Array( NODES * NODES ).fill( 20 ) } );
	const at = y => new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( [ - 100, y, 100, - 101, y, 100, - 100, y, 101, - 101, y, 101 ] ), 3 ) );
	const pipe = at( 18 ), paint = at( 20 );
	await buried.fit( [ { geometry: pipe, on: false }, { geometry: paint, on: true } ], 0, 0 );
	// ( Above the sea, less the site's level: the scene's height. )
	assert.ok( Math.abs( pipe.attributes.position.getY( 0 ) - 20 - ( 3 - 2 ) ) < 1e-4 );
	assert.ok( Math.abs( paint.attributes.position.getY( 3 ) - 20 - 3.17 ) < 1e-4 );

} );
