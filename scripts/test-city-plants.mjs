// What grows where (src/drive-app/city/city-plants.js): every plant named is one the kit has, each list's a whole one, and
// each city has its own.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SORTS } from '../src/drive-app/city/foliage.js';
import { plantsNamed } from '../src/drive-app/city/city-plants.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { LISTS, listedTrees } from '../src/drive-app/city/listed-trees.js';
import { readFileSync, readdirSync } from 'node:fs';
import { site } from './site-files.mjs';

const kit = JSON.parse( ( b => b.subarray( 20, 20 + b.readUInt32LE( 12 ) ) )( readFileSync( 'drive/public/cities/kit/foliage.glb' ) ).toString() ).nodes.map( node => node.name?.split( /[-_.]/ )[ 0 ] );
const made = new Set( [ ...kit, ...Object.keys( SORTS ) ] );
const CITIES = { sydney: [ - 33.87, 151.2 ], neworleans: [ 29.95, - 90.08 ], singapore: [ 1.3, 103.83 ], dubai: [ 25.2, 55.27 ], delhi: [ 28.61, 77.21 ], beijing: [ 39.92, 116.4 ], seville: [ 37.39, - 5.99 ], vancouver: [ 49.28, - 123.12 ], phoenix: [ 33.45, - 112.07 ], london: [ 51.5, - 0.12 ], pretoria: [ - 25.75, 28.2 ], honolulu: [ 21.31, - 157.83 ], melbourne: [ - 37.81, 144.96 ] };
const lists = look => Object.entries( { street: look.street, park: look.park, forest: look.forest, bushes: look.bushes, brush: look.brush, yard: look.yard } ).filter( ( [ , list ] ) => list );

test( 'every plant anywhere on land is one there is, in lists that add up', () => {

	const spots = [ ...Object.values( CITIES ) ];
	for ( let lat = - 55; lat <= 70; lat += 5 ) for ( let lon = - 180; lon < 180; lon += 10 ) spots.push( [ lat, lon ] );
	for ( const [ lat, lon ] of spots ) for ( const dry of [ 0, 0.8 ] ) for ( const [ name, list ] of lists( placeLook( lat, lon, 0, dry ) ) ) {

		for ( const [ kind ] of list ) assert.ok( made.has( kind ), `${ kind } in ${ name } at ${ lat }, ${ lon }` );
		const sum = list.reduce( ( a, [ , share ] ) => a + share, 0 );
		assert.ok( Math.abs( sum - 1 ) < 0.03, `${ name } at ${ lat }, ${ lon } adds to ${ sum }` );

	}

} );

test( 'cities have their own trees', () => {

	const has = ( name, kind, list = 'street' ) => assert.ok( placeLook( ...CITIES[ name ], 0, 0 )[ list ].some( one => one[ 0 ] === kind ), `${ name } has no ${ kind } in its ${ list }` );
	has( 'neworleans', 'liveoak' ); has( 'seville', 'orange' ); has( 'dubai', 'date' ); has( 'pretoria', 'jacaranda' ); has( 'melbourne', 'gum' );
	has( 'sydney', 'fig', 'park' ); has( 'beijing', 'willow', 'park' ); has( 'neworleans', 'azalea', 'bushes' ); has( 'sydney', 'gum', 'yard' );
	assert.ok( plantsNamed( ...CITIES.singapore ) );

} );

test( 'London, Vienna and Montreal have their own listed street trees, whole files that say whose they are', async () => {

	const spots = { london: [ 51.5362, - 0.1033 ], vienna: [ 48.2085, 16.3560 ], montreal: [ 45.5270, - 73.5790 ] };
	for ( const city in spots ) {

		const [ lat, lon ] = spots[ city ], x = Math.floor( ( lon + 180 ) / 360 * 2 ** 14 ), y = Math.floor( ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** 14 );
		const got = await listedTrees( lat, lon, [ [ 14, x, y ] ], site );
		assert.ok( got.trees.length > 300, `${ city }: ${ got?.trees.length }` );
		assert.match( got.credit, /Licence|CC BY/ );
		for ( const tree of got.trees ) assert.ok( made.has( tree.kind ) && tree.height >= 3 && tree.height <= 33 && Math.floor( tree.x ) === x && Math.floor( tree.y ) === y, JSON.stringify( tree ) );
		const there = Object.entries( ( await LISTS[ city ].tiles() ).default ).flatMap( ( [ tx, ys ] ) => ys.map( ty => `${ tx }-${ ty }.bin` ) ).sort();
		assert.deepEqual( readdirSync( `drive/public/cities/trees/${ city }` ).sort(), there );

	}
	assert.equal( await listedTrees( 48.8566, 2.3522, [ [ 14, 8298, 5636 ] ], site ), null, 'Paris\'s list isn\'t ours to use' );

} );

test( 'a banyan by a road is a fig with no roots hanging down into the lanes', async () => {

	const { Planting } = await import( '../src/drive-app/city/foliage.js' );
	const planting = new Planting( { kinds: {} } );
	planting.byRoad = ( x, z, r ) => Math.abs( x ) < 4 + r;
	const kind = x => planting.list[ planting.add( 'banyan', x, 0, 0, 0, 1 ) ].name;
	assert.equal( kind( 6 ), 'laurel' );
	assert.equal( kind( 12 ), 'banyan' );

} );
