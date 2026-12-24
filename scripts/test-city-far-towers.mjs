// A big city's towers seen from all round it (far-towers.js): the famous ones' shapes, the file of the rest, and what's drawn when.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { PerspectiveCamera } from 'three';
import { FAR_CITIES, TALL, createFarTowers, famousAt, farCityAt, shapeOf, towersFile } from '../src/drive-app/city/far-towers.js';
import { leaveOut } from '../src/drive-app/city/skyline.js';
import { unpackSkyline } from '../src/drive-app/city/skyline-files.js';
import { towerLights } from '../src/drive-app/city/tower-lights.js';

const PER = 7, city = FAR_CITIES[ 0 ], lights = towerLights( new Date( 2026, 11, 24 ) );
const file = new URL( `../drive/public/${ towersFile( city.id ) }`, import.meta.url ), bytes = gunzipSync( readFileSync( file ) );
const blocks = unpackSkyline( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + bytes.byteLength ) );

test( 'every famous tower stands up from the ground, its faces outward, none of them empty', () => {

	const ids = new Set();
	for ( const tower of city.famous ) {

		assert.ok( ! ids.has( tower.id ), tower.id );
		ids.add( tower.id );
		for ( const rings of tower.stacks ) for ( let i = 1; i < rings.length; i ++ ) assert.ok( rings[ i ][ 0 ] >= rings[ i - 1 ][ 0 ], `${ tower.id }: ring ${ i } is under the one before` );
		const { position, normal, colour, glow } = shapeOf( { ...tower, stacks: [ tower.stacks[ 0 ] ] }, lights ), n = position.length / 3;
		assert.equal( n % 4, 0 );
		assert.ok( n / 2 < 1500, `${ tower.id } has ${ n / 2 } triangles` );
		assert.ok( [ ...position, ...normal, ...colour, ...glow ].every( Number.isFinite ), tower.id );
		// (Its closed shape's volume, by its faces: the outward way round it's more than nothing.)
		let volume = 0;
		for ( let f = 0; f < n; f += 4 ) {

			const p = k => position.slice( ( f + k ) * 3, ( f + k ) * 3 + 3 );
			for ( const [ i, j, k ] of [ [ 0, 1, 2 ], [ 0, 2, 3 ] ] ) { const [ a, b, c ] = [ p( i ), p( j ), p( k ) ]; volume -= ( a[ 0 ] * ( b[ 1 ] * c[ 2 ] - b[ 2 ] * c[ 1 ] ) + a[ 1 ] * ( b[ 2 ] * c[ 0 ] - b[ 0 ] * c[ 2 ] ) + a[ 2 ] * ( b[ 0 ] * c[ 1 ] - b[ 1 ] * c[ 0 ] ) ) / 6; }

		}

		assert.ok( volume > 1000, `${ tower.id } is inside out: ${ volume.toFixed( 0 ) }` );

	}

	const high = id => Math.max( ...city.famous.find( t => t.id === id ).stacks.flat().map( r => r[ 0 ] ) );
	assert.equal( high( 'empire-state' ), 443 );
	assert.equal( high( 'one-world-trade' ), 541 );
	assert.equal( high( 'chrysler' ), 319 );

} );

test( 'the Empire State Building\'s top is lit in the day\'s colours', () => {

	const of = date => shapeOf( city.famous.find( t => t.id === 'empire-state' ), towerLights( date ) );
	const seen = ( { position, glow }, low, high ) => { const i = position.findIndex( ( v, k ) => k % 3 === 1 && v > low && v < high ) - 1; return glow.slice( i, i + 3 ); };
	const [ r, g ] = seen( of( new Date( 2026, 11, 24 ) ), 290, 300 );
	assert.ok( g > r * 3, 'green for Christmas' );
	assert.notDeepEqual( seen( of( new Date( 2026, 6, 4 ) ), 290, 300 ), seen( of( new Date( 2026, 11, 24 ) ), 290, 300 ) );
	assert.deepEqual( seen( of( new Date( 2026, 11, 24 ) ), 50, 90 ), [ 0, 0, 0 ] );

} );

test( 'New York\'s file is small, and holds its tall buildings where they stand', () => {

	assert.ok( statSync( file ).size < 60000 );
	const n = blocks.length / PER;
	assert.ok( n > 2500 && n < 6000, `${ n }` );
	for ( let i = 0; i < n; i ++ ) assert.ok( blocks[ i * PER + 5 ] >= TALL - 0.5 && blocks[ i * PER + 5 ] < 560 );
	// (Midtown has some hundreds; the harbour none.)
	const near = ( lat, lon, r ) => { let c = 0; const e = ( lon - city.lon ) * 111195 * Math.cos( city.lat * Math.PI / 180 ), v = ( lat - city.lat ) * 111195; for ( let i = 0; i < n; i ++ ) if ( Math.hypot( blocks[ i * PER ] - e, blocks[ i * PER + 1 ] - v ) < r ) c ++; return c; };
	assert.ok( near( 40.7549, - 73.984, 1200 ) > 300 );
	assert.equal( near( 40.688, - 74.035, 700 ), 0 );

} );

test( 'a drive in or near the city sees them, one far off doesn\'t', () => {

	assert.equal( farCityAt( 40.7033, - 73.9896 )?.id, 'new-york' );
	assert.equal( farCityAt( 40.6892, - 74.0445 )?.id, 'new-york' );
	assert.equal( farCityAt( 40.5756, - 73.9707 )?.id, 'new-york' );
	assert.equal( farCityAt( 42.36, - 71.06 ), null );
	assert.equal( farCityAt( 49.28, - 123.12 ), null );

} );

test( 'they stand where they are, the famous ones in place of the map\'s own blocks', () => {

	const [ lat0, lon0 ] = [ 40.7033, - 73.9896 ], all = createFarTowers( { city, blocks, lat0, lon0, ground: () => 5 } ), few = createFarTowers( { city, blocks, lat0, lon0, small: true, ground: () => 5 } );
	assert.ok( all.count.rest > few.count.rest && few.count.rest > 800 );
	assert.ok( all.count.triangles < 60000, `${ all.count.triangles }` );
	const [ famous, rest ] = all.meshes, { position, middle } = famous.geometry.attributes;
	// (The Empire State's spire, 5 km to the north, a little to the east: east is -x.)
	let top = 0;
	for ( let i = 0; i < position.count; i ++ ) if ( Math.hypot( middle.getX( i ) + 332, middle.getY( i ) - 5018 ) < 25 ) top = Math.max( top, position.getY( i ) );
	assert.equal( Math.round( top ), 448 );
	const m = rest.instanceMatrix.array;
	for ( let i = 0; i < rest.count; i ++ ) assert.ok( Math.hypot( m[ i * 16 + 12 ] + 332, m[ i * 16 + 14 ] - 5018 ) > 70 );
	// (The Empire State's square, "0,4": left out within the real ones' range once that has come, and the rest there where the plain blocks stand.)
	const square = ( e, n ) => `${ Math.floor( ( e + 600 ) / 1200 ) },${ Math.floor( ( n + 600 ) / 1200 ) }`, key = square( 332, 5018 );
	const untils = () => { let own = null; for ( let i = 0; i < middle.count; i ++ ) if ( Math.hypot( middle.getX( i ) + 332, middle.getY( i ) - 5018 ) < 25 ) own = all.until.famous[ i ]; const those = []; for ( let i = 0; i < rest.count; i ++ ) if ( square( - m[ i * 16 + 12 ], m[ i * 16 + 14 ] ) === key ) those.push( all.until.rest[ i ] ); return [ own, new Set( those ) ]; };
	const at = ( now, more = {} ) => { all.update( { range: 2200, now, ...more } ); return untils(); };
	assert.deepEqual( at( 1000 ), [ 0, new Set( [ 0 ] ) ] );
	assert.deepEqual( at( 2000, { blocks: k => k === key } ), [ 0, new Set( [ Math.fround( 1e9 ) ] ) ] );
	assert.deepEqual( at( 3000, { real: () => new Set( [ key ] ) } ), [ 2200, new Set( [ 2200 ] ) ] );
	assert.deepEqual( at( 4000, { real: () => new Set( [ key ] ), range: 1200 } ), [ 1200, new Set( [ 1200 ] ) ] );
	assert.deepEqual( at( 5000 ), [ 0, new Set( [ 0 ] ) ] );
	assert.ok( famous.visible && rest.visible );
	all.update( { range: 2200, shown: false } );
	assert.ok( ! famous.visible && ! rest.visible );
	assert.ok( new PerspectiveCamera().isCamera );
	all.dispose(); few.dispose();

} );

test( 'the plain blocks leave room for the famous ones\' own shapes', () => {

	const stands = famousAt( { lat0: 40.7033, lon0: - 73.9896 } );
	assert.ok( stands( 332, 5018 ) && ! stands( 0, 0 ) );
	assert.equal( famousAt( { lat0: 49.28, lon0: - 123.12 } ), null );
	assert.deepEqual( [ ...leaveOut( Float32Array.from( [ 332, 5018, 1, 1, 0, 400, 0, 10, 10, 1, 1, 0, 90, 0 ] ), stands ) ], [ 10, 10, 1, 1, 0, 90, 0 ] );

} );
