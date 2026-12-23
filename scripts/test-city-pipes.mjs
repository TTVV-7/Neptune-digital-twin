// The pipes under City Drive's streets: the files as packed, and reading them (no browser).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { CITIES, KINDS, SQUARE, awayFrom, covers, fromSpot, readPipes, spotIn, squaresNear, widthOf, wordsOf } from '../src/drive-app/city/pipes-data.js';

const FOLDER = new URL( '../drive/public/cities/pipes/', import.meta.url );
const words = JSON.parse( readFileSync( new URL( 'index.json', FOLDER ) ) );
const index = Object.fromEntries( Object.entries( words ).map( ( [ id, list ] ) => [ id, new Set( list ) ] ) );
const read = ( city, name ) => readPipes( JSON.parse( gunzipSync( readFileSync( new URL( `${ city }/${ name }.gz`, FOLDER ) ) ) ) );

test( 'the index lists every file there is, and each is small', () => {

	for ( const { id } of CITIES ) {

		const files = readdirSync( new URL( `${ id }/`, FOLDER ) ).sort();
		assert.deepEqual( files, words[ id ].map( n => `${ n }.gz` ).sort() );
		assert.ok( files.length > 1000 );
		for ( const file of files ) assert.ok( statSync( new URL( `${ id }/${ file }`, FOLDER ) ).size < 40000, file );

	}

} );

test( 'every pipe makes sense: a kind, a line, a depth at each of its points, a year that could be', () => {

	let all = 0, deep = 0;
	for ( const { id } of CITIES ) for ( const name of words[ id ] ) {

		const { pipes, holes } = read( id, name );
		for ( const pipe of pipes ) {

			all ++;
			assert.ok( KINDS[ pipe.kind ] && pipe.points.length >= 2, `${ id } ${ name }` );
			assert.ok( pipe.points.flat().every( Number.isFinite ) );
			assert.ok( pipe.year === 0 || pipe.year > 1850 && pipe.year < 2030 );
			assert.equal( typeof pipe.material, 'string' );
			if ( ! pipe.depths ) continue;
			deep ++;
			assert.equal( pipe.depths.length, pipe.points.length );
			assert.ok( pipe.depths.every( d => d > 0 && d <= 40 ) );

		}

		assert.ok( holes.every( h => Number.isFinite( h.x + h.y ) && h.deep >= 0 && h.deep < 26 ) );

	}

	assert.ok( all > 400000, `${ all }` );
	assert.ok( deep > 60000, `${ deep }` );

} );

test( 'downtown Vancouver and Surrey have pipes, Seattle has none', () => {

	assert.ok( covers( 49.2827, - 123.1207 ) && covers( 49.189, - 122.845 ) && ! covers( 47.6, - 122.33 ) );
	for ( const [ lat, lon, city ] of [ [ 49.2827, - 123.1207, 'vancouver' ], [ 49.189, - 122.845, 'surrey' ] ] ) {

		const near = squaresNear( index, lat, lon, 320 );
		assert.ok( near.length >= 2 && near.length <= 9 );
		assert.equal( near[ 0 ].city.id, city );
		assert.equal( near[ 0 ].away, 0 );
		assert.ok( near.every( ( s, k ) => ! k || s.away >= near[ k - 1 ].away ) );

	}

	assert.deepEqual( squaresNear( index, 47.6, - 122.33, 320 ), [] );

} );

test( 'a spot goes into a city\'s metres and back', () => {

	for ( const city of CITIES ) {

		const { lat, lon } = fromSpot( city, SQUARE, - SQUARE ), [ x, y ] = spotIn( city, lat, lon );
		assert.ok( Math.abs( x - SQUARE ) < 1e-6 && Math.abs( y + SQUARE ) < 1e-6 );

	}

} );

test( 'the South Surrey trunk sewer is there, 3.05 m wide, a few metres down', () => {

	const surrey = CITIES.find( c => c.id === 'surrey' ), [ x, y ] = spotIn( surrey, 49.10126, - 122.83836 );
	const i = Math.floor( x / SQUARE ), j = Math.floor( y / SQUARE );
	let best = null;
	for ( const di of [ 0, - 1, 1 ] ) for ( const dj of [ 0, - 1, 1 ] ) if ( index.surrey.has( `${ i + di }_${ j + dj }` ) ) for ( const pipe of read( 'surrey', `${ i + di }_${ j + dj }` ).pipes ) {

		if ( pipe.mm !== 3050 ) continue;
		const found = awayFrom( pipe, x - ( i + di ) * SQUARE, y - ( j + dj ) * SQUARE );
		if ( ! best || found.away < best.away ) best = { ...found, pipe };

	}

	assert.ok( best && best.away < 2, JSON.stringify( best ) );
	assert.ok( best.deep > 0.5 && best.deep < 20, `${ best.deep }` );
	assert.equal( KINDS[ best.pipe.kind ].id, 'trunk' );

} );

test( 'what\'s said of a pipe leaves out what the city doesn\'t', () => {

	assert.deepEqual( wordsOf( { kind: 0, mm: 200, year: 1912, material: 'cast iron' }, 1.24 ), [ 'Water main', 'laid 1912 · cast iron · 20 cm wide · 1.2 m down' ] );
	assert.deepEqual( wordsOf( { kind: 5, mm: 0, year: 0, material: '' } ), [ 'Electrical duct', '' ] );
	assert.equal( widthOf( { kind: 0, mm: 0 } ), 0.15 );
	assert.deepEqual( awayFrom( { kind: 0, mm: 1000, points: [ [ 0, 0 ], [ 10, 0 ] ], depths: [ 2, 4 ] }, 5, 3 ), { away: 3, deep: 2 } );

} );
