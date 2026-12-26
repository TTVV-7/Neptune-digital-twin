// The buildings below a plane (from-above.js): which tiles they're read from, how many are drawn, and what's asked for.
// node --test scripts/test-city-from-above.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Scene } from 'three';
import { ABOVE, createFromAbove, drawnOf, levelFor } from '../src/drive-app/city/from-above.js';
import { guessed, PER, tileBlocks } from '../src/drive-app/city/skyline.js';

const E = 4096, R = 6371008.8;
const layer = list => ( { length: list.length, extent: E, feature: i => {

	const [ x, y, d, properties = {} ] = list[ i ];
	return { type: 3, properties, loadGeometry: () => [ [ [ x, y ], [ x + d, y ], [ x + d, y + d ], [ x, y + d ], [ x, y ] ].map( ( [ x, y ] ) => ( { x, y } ) ) ] };

} } );
const at = { lat0: 0, lon0: 0, cos: 1 };
const heightOf = p => p.height ?? null;
// Tiles with a building in each z14 tile they cover, and the flight over them, a look every 200 ms.
const flight = ( t, { lon0 = 0, ground = () => 5, fails = () => false, ...more } = {} ) => {

	let now = 0;
	t.mock.method( performance, 'now', () => now );
	t.mock.method( console, 'warn', () => {} );
	const asked = [], scene = new Scene();
	const tileOf = async ( z, x, y ) => {

		asked.push( { z, x, y } );
		if ( fails( asked.length ) ) throw new Error( 'no' );
		const k = 2 ** ( 14 - z ), list = [];
		for ( let i = 0; i < k; i ++ ) for ( let j = 0; j < k; j ++ ) list.push( [ ( i + 0.5 ) / k * E, ( j + 0.5 ) / k * E, 200 / k, { height: 30 } ] );
		return { layers: { building: layer( list ) }, bytes: 10 };

	};
	const above = createFromAbove( { scene, at: { ...at, lon0 }, ground, ask: of => tileBlocks( of, tileOf, heightOf ), ...more } );
	const run = async ( seconds, state ) => {

		for ( let i = 0; i < seconds * 5; i ++ ) {

			now += 200;
			above.update( { east: 0, north: 0, height: 5000, speed: 0, wanted: true, shown: true, ...( typeof state === 'function' ? state( i / 5 ) : state ) } );
			await new Promise( done => setImmediate( done ) );

		}

	};
	return { above, asked, scene, run };

};

test( 'near and slow the full tiles are read, and the smaller copies further off or faster', () => {

	assert.equal( levelFor( 2000, 50 ), 14 );
	assert.equal( levelFor( 2000, 400 ), 13 );
	assert.equal( levelFor( 5000, 50 ), 13 );
	assert.equal( levelFor( 2000, 3000 ), 12 );
	assert.equal( levelFor( 9000, 50 ), 12 );

} );

test( 'the biggest buildings are drawn from furthest off', () => {

	const areas = [ 10000, 2500, 400, 100 ];
	assert.equal( drawnOf( areas, 0, 0.004 ), 4 );
	assert.equal( drawnOf( areas, 5000, 0.004 ), 3 );
	assert.equal( drawnOf( areas, 10000, 0.004 ), 2 );
	assert.equal( drawnOf( areas, 1e6, 0.004 ), 0 );

} );

test( 'a tile\'s buildings are blocks where they stand, biggest first, with the map\'s height or a likely one', async () => {

	const M = 2 * Math.PI * R / 2 ** 14 / E;
	const tileOf = async () => ( { layers: { building: layer( [ [ 0, 4000, 100, { height: 40, facade_color: '#102030' } ], [ 1000, 4000, 300 ], [ 2000, 4000, 300, { has_parts: true } ], [ 3000, 4000, 300, { is_underground: true } ], [ - 5, 4000, 100 ] ] ) }, bytes: 7 } );
	const { blocks, bytes } = await tileBlocks( { tile: [ 14, 8192, 8191 ], ...at }, tileOf, heightOf );
	assert.equal( bytes, 7 );
	assert.equal( blocks.length, 2 * PER );
	assert.ok( Math.abs( blocks[ 0 ] - 1150 * M ) < 0.1 && Math.abs( blocks[ 2 ] - 300 * M ) < 0.1 );
	assert.equal( blocks[ 5 ], guessed( blocks[ 2 ] * blocks[ 3 ] ) );
	assert.equal( blocks[ PER + 5 ], 40 );
	assert.equal( blocks[ PER + 6 ], 0x102030 );
	// A smaller copy says nothing of heights, whatever's in it.
	const small = await tileBlocks( { tile: [ 12, 2048, 2047 ], ...at }, tileOf, heightOf );
	assert.equal( small.blocks[ PER + 5 ], guessed( small.blocks[ PER + 2 ] * small.blocks[ PER + 3 ] ) );

} );

test( 'over the date line the tiles are the ones on its other side, and the blocks run on', async () => {

	let got = null;
	const { blocks } = await tileBlocks( { tile: [ 14, 2 ** 14 + 3, 8191 ], lat0: 0, lon0: 179.99, cos: 1 }, async ( z, x ) => { got = x; return { layers: { building: layer( [ [ 10, 10, 100 ] ] ) } }; }, heightOf );
	assert.equal( got, 3 );
	assert.ok( blocks[ 0 ] > 0 && blocks[ 0 ] < 15000 );

} );

test( 'hanging over a city, a few tiles fill it, and nothing more is asked for', async t => {

	const { above, asked, scene, run } = flight( t );
	await run( 60, {} );
	assert.ok( asked.length < 60, `${ asked.length }` );
	assert.ok( asked.slice( 0, 4 ).every( tile => tile.z === 12 ) );
	assert.equal( scene.children.length, above.cells.size );
	assert.ok( scene.children.some( mesh => mesh.visible && mesh.count > 0 ) );
	const was = asked.length;
	await run( 20, {} );
	assert.equal( asked.length, was );
	assert.equal( new Set( asked.map( tile => `${ tile.z }/${ tile.x }/${ tile.y }` ) ).size, was );
	above.dispose();
	assert.equal( scene.children.length, 0 );

} );

test( 'at full speed only the coarse tiles are read, a few a second', async t => {

	const { above, asked, run } = flight( t );
	await run( 10, {} );
	const was = asked.length;
	await run( 30, s => ( { east: s * 3000, speed: 3000 } ) );
	const more = asked.slice( was );
	assert.ok( more.length > 10 && more.length < 90, `${ more.length }` );
	assert.ok( more.every( tile => tile.z === 12 ) );
	assert.ok( above.cells.size < 400 );

} );

test( 'over the height they can be made out from, none are read or drawn', async t => {

	const { asked, scene, run } = flight( t );
	await run( 10, { height: ABOVE.large.ceiling + 100 } );
	assert.equal( asked.length, 0 );
	await run( 10, {} );
	await run( 1, { height: ABOVE.large.ceiling + 100 } );
	assert.ok( scene.children.length > 0 && scene.children.every( mesh => ! mesh.visible ) );

} );

test( 'not wanted, nothing\'s asked for, and none are drawn where real ones stand', async t => {

	const { asked, scene, run } = flight( t );
	await run( 5, { wanted: false } );
	assert.equal( asked.length, 0 );
	await run( 30, {} );
	await run( 1, { covered: () => true } );
	assert.ok( scene.children.every( mesh => ! mesh.visible ) );

} );

test( 'blocks wait for the land they stand on', async t => {

	let land = null;
	const { scene, run } = flight( t, { ground: () => land } );
	await run( 10, {} );
	assert.equal( scene.children.length, 0 );
	land = 50;
	await run( 30, {} );
	assert.ok( scene.children.length > 0 );

} );

test( 'a tile that failed is asked for again, after a while', async t => {

	const { asked, scene, run } = flight( t, { fails: count => count <= 3 } );
	await run( 0.4, {} );
	const first = asked.map( tile => `${ tile.z }/${ tile.x }/${ tile.y }` ).slice( 0, 1 )[ 0 ], times = () => asked.filter( tile => `${ tile.z }/${ tile.x }/${ tile.y }` === first ).length;
	await run( 15, {} );
	assert.equal( times(), 1 );
	await run( 30, {} );
	assert.equal( times(), 2 );
	assert.ok( scene.children.length > 0 );

} );
