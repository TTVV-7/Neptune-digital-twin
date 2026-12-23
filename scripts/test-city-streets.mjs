// What New York's own lists say of its streets (src/drive-app/city/street-records.js, made by scripts/new-york/streets.mjs),
// and how a street is divided by them (street-section.js).
// Run: npm run test:city-streets
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { TREES, cityStreets, packStreets, unpackStreets } from '../src/drive-app/city/street-records.js';
import { linesOf, middleOf, sectionFor, sectionOf, surfaceOf } from '../src/drive-app/city/street-section.js';
import { createStrollers } from '../src/drive-app/city/strollers.js';
import { buildNet } from '../src/drive-app/city/roadnet.js';
import tiles from '../src/drive-app/city/looks/new-york-streets.js';
import { site } from './site-files.mjs';

const read = text => sectionOf( [ 0, 0, 0, 0, '', '', text ] ), wide = section => section.reduce( ( sum, strip ) => sum + strip.wide, 0 );
const none = { busRight: 0, busLeft: 0, bikeRight: 0, bikeLeft: 0 };

test( 'a file says what was put in it', () => {

	const lists = {
		lines: [ { x: 0.2, y: 0.1, way: 0.5, drives: 1, width: 18.3, lanes: 4, parks: 2, ...none, busRight: 2, bikeLeft: 2 }, { x: 0.7, y: 0.6, way: 3, drives: 0, width: 10.4, lanes: 2, parks: 1, ...none } ],
		trees: [ { x: 0.4, y: 0.3, kind: 'plane', height: 14 }, { x: 0.1, y: 0.9, kind: 'cherry', height: 30 } ],
		hydrants: [ { x: 0.999, y: 0.999 } ],
	};
	const back = unpackStreets( packStreets( lists ), 10, 20 );
	assert.deepEqual( [ back.lines.length, back.trees.length, back.hydrants.length, back.benches.length ], [ 2, 2, 1, 0 ] );
	back.lines.forEach( ( line, i ) => {

		const was = lists.lines[ i ];
		assert.ok( Math.abs( line.x - 10 - was.x ) < 1 / 4096 && Math.abs( line.y - 20 - was.y ) < 1 / 4096 );
		assert.ok( Math.abs( line.way - was.way ) < 0.06 && Math.abs( line.width - was.width ) < 0.16 );
		for ( const key of [ 'drives', 'lanes', 'parks', 'busRight', 'busLeft', 'bikeRight', 'bikeLeft' ] ) assert.equal( line[ key ], was[ key ], key );

	} );
	assert.deepEqual( back.trees.map( tree => [ tree.kind, tree.height ] ), [ [ 'plane', 14 ], [ 'cherry', 18 ] ], 'no taller than there\'s room to say' );

} );

test( 'a street is as wide as it was, whatever runs along it', () => {

	for ( const width of [ 5.5, 7, 8.5, 9, 10.5, 12, 15, 18.5, 21, 30 ] ) for ( const lanes of [ 1, 2, 3, 5 ] ) for ( const parks of [ 0, 1, 2 ] ) for ( const oneway of [ true, false ] ) for ( const along of [ true, false ] ) for ( const extra of [ {}, { busRight: 1 }, { busRight: 2, busLeft: 2 }, { bikeLeft: 2 }, { bikeRight: 1, bikeLeft: 1 } ] ) {

		const text = sectionFor( { ...none, ...extra, lanes, parks }, width, { along, oneway } ), section = read( text ), what = `${ width } m, ${ lanes } lanes, ${ parks } parked, ${ JSON.stringify( extra ) } ${ oneway ? 'one way' : 'both ways' }: ${ text }`;
		assert.ok( Math.abs( wide( section ) - width ) < 0.36, what );
		const lane = section.filter( strip => strip.kind === 'lane' || strip.kind === 'bus' );
		assert.ok( lane.length, `somewhere to drive: ${ what }` );
		assert.ok( lane.every( strip => strip.wide >= 2.55 ), `room for a car: ${ what }` );
		if ( oneway ) assert.ok( section.every( strip => strip.way === 1 ), what );
		else if ( width >= 9 ) assert.ok( lane.some( strip => strip.way > 0 ) && lane.some( strip => strip.way < 0 ), `both ways: ${ what }` );
		// Those driving back are all left of those driving along it.
		if ( ! oneway ) assert.ok( lane.every( ( strip, i ) => ! i || strip.way >= lane[ i - 1 ].way ), what );
		assert.ok( linesOf( section ).every( line => Math.abs( line.off ) < width / 2 ), what );

	}

} );

test( 'cars park at the kerb, and inside a bike lane that\'s kept from the traffic', () => {

	const avenue = read( sectionFor( { ...none, lanes: 4, parks: 2, bikeLeft: 2, busRight: 2 }, 21, { oneway: true } ) );
	assert.deepEqual( avenue.map( strip => strip.kind ), [ 'bike', 'gap', 'park', 'lane', 'lane', 'lane', 'bus', 'park' ] );
	assert.ok( middleOf( avenue[ 0 ] ) < - 9 && middleOf( avenue.at( - 1 ) ) > 9 );
	assert.deepEqual( read( sectionFor( { ...none, lanes: 2, parks: 1, busRight: 1 }, 10, { oneway: true } ) ).map( strip => strip.kind ), [ 'park', 'lane', 'bus' ], 'not in the bus lane' );
	assert.equal( sectionOf( [ 0, 0, 0, 0, '', '' ] ), null );
	assert.equal( sectionOf( undefined ), null );

} );

test( 'every file is there, and only those', async () => {

	const listed = Object.entries( tiles ).flatMap( ( [ x, ys ] ) => ys.map( y => `${ x }-${ y }.bin` ) ).sort();
	assert.deepEqual( readdirSync( new URL( '../drive/public/cities/streets/new-york/', import.meta.url ) ).sort(), listed );
	const all = await cityStreets( 'nyc', Object.entries( tiles ).flatMap( ( [ x, ys ] ) => ys.map( y => [ 14, + x, y ] ) ), site );
	assert.ok( all.lines.length > 300000 && all.trees.length > 700000 && all.hydrants.length > 100000 && all.sheds.length > 3000 && all.stands.length > 300 );
	assert.ok( all.trees.every( tree => TREES.includes( tree.kind ) && tree.height >= 3 && tree.height <= 18 ) );
	assert.ok( all.lines.every( line => line.width >= 2 && line.parks <= 2 ) );
	assert.ok( all.lines.filter( line => line.busRight || line.busLeft ).length > 1000 && all.lines.filter( line => line.bikeRight || line.bikeLeft ).length > 5000 );

} );

test( 'elsewhere, or with no line to us, a place is built without them', async () => {

	assert.equal( await cityStreets( 'paris', [ [ 14, 4826, 6157 ] ], site ), null );
	assert.equal( await cityStreets( 'nyc', [ [ 14, 1, 1 ] ], site ), null );
	const warn = console.warn;
	console.warn = () => {};
	const [ x, [ y ] ] = Object.entries( tiles )[ 0 ];
	assert.equal( await cityStreets( 'nyc', [ [ 14, + x, y ] ], async () => { throw new Error( 'offline' ); } ), null );
	console.warn = warn;

} );

test( 'a street of stone is stone, and a dirt road dirt, where the map says', () => {

	const said = ( ...rules ) => surfaceOf( { class: 'residential', road_surface: JSON.stringify( rules ) } );
	assert.equal( said( { value: 'paving_stones' } ), 2 );
	assert.equal( said( { value: 'paved', between: [ 0, 0.3 ] }, { value: 'paving_stones', between: [ 0.3, 1 ] } ), 2 );
	assert.equal( said( { value: 'paving_stones', between: [ 0, 0.2 ] } ), 0 );
	assert.equal( said( { value: 'gravel', between: [ 0, 0.4 ] }, { value: 'dirt', between: [ 0.4, 1 ] } ), 3 );
	assert.equal( said( { value: 'paved' } ), 0 );
	assert.equal( surfaceOf( {} ), 0 );
	assert.equal( surfaceOf( { road_surface: 'not said' } ), 0 );
	assert.equal( surfaceOf( { class: 'motorway', road_surface: '[{"value":"gravel"}]' } ), 0 );

} );

test( 'traffic keeps to the lanes there are, and where it\'s busy there are more people', () => {

	const line = [ 0, - 3000, 0, 3000 ], across = [ - 3000, 0, 3000, 0 ], text = sectionFor( { ...none, lanes: 4, parks: 2, bikeLeft: 2, busRight: 2 }, 21, { oneway: true } );
	const city = { size: [ 600, 600 ], roads: [ [ line, 21, 'major' ], [ across, 10.5, 'minor' ] ], lanes: { [ line.slice( 0, 4 ).join() ]: [ 0, 0, 0, 16, '', '', text ] } };
	const net = buildNet( city );
	assert.ok( net.edges.length >= 2 );
	const out = apart => {

		let seed = 7;
		const strollers = createStrollers( net, 210, 120, () => false, () => ( seed = seed * 16807 % 2147483647 ) / 2147483647, apart );
		for ( let i = 0; i < 40; i ++ ) strollers.update( 0.05, { east: 30, north: 30 } );
		return strollers.folk.filter( walker => walker.on ).length;

	};

	const few = out( 11 ), many = out( 4 );
	assert.ok( many > few * 1.7, `${ few } people, or ${ many }` );

} );
