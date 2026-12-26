// Warehouse yards (src/drive-app/city/works-yards.js): what stands round a shed, and where not.
import assert from 'node:assert/strict';
import test from 'node:test';
import { MOST, worksSpots } from '../src/drive-app/city/works-yards.js';

const box = ( x, y, w, h, more = {} ) => ( { p: [ { x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h } ], style: 'industrial', area: w * h, ...more } );
const flat = () => 5;
// (Taken: inside any of the sheds, as the city's own building test has it.)
const inside = sheds => ( e, n, by ) => sheds.some( ( { p } ) => e > p[ 0 ].x - by && e < p[ 2 ].x + by && n > p[ 0 ].y - by && n < p[ 2 ].y + by );
const spots = ( sheds, more = {} ) => worksSpots( sheds, { at: flat, taken: inside( sheds ), ...more } );
const many = () => Array.from( { length: 12 }, ( _, i ) => box( i * 100, 0, 60, 30 ) );

test( 'a warehouse has trailers backed up to it, noses away, and goods by its walls', () => {

	const sheds = many(), found = spots( sheds );
	const trailers = found.filter( s => s[ 0 ] === 'trailer' );
	assert.ok( trailers.length >= 6, `${ trailers.length } trailers` );
	assert.ok( found.length - trailers.length >= 12, 'goods too' );
	for ( const [ , e, n, heading ] of trailers ) {

		// Its middle is 7.6 m off a wall, its nose further off still and its tail at the wall.
		assert.ok( inside( sheds )( e - Math.sin( heading ) * 8, n - Math.cos( heading ) * 8, 0 ) );
		assert.ok( ! inside( sheds )( e + Math.sin( heading ) * 7, n + Math.cos( heading ) * 7, 0 ) );

	}

	for ( const [ name, e, n ] of found ) assert.ok( ! inside( sheds )( e, n, 0.3 ), `${ name } outside` );

} );

test( 'the same whichever way round its corners run', () => {

	const turned = many().map( f => ( { ...f, p: [ ...f.p ].reverse() } ) );
	const found = worksSpots( turned, { at: flat, taken: inside( many() ) } );
	assert.ok( found.filter( s => s[ 0 ] === 'trailer' ).length >= 6 );
	for ( const [ name, e, n ] of found ) assert.ok( ! inside( many() )( e, n, 0.3 ), `${ name } outside` );

} );

test( 'none round houses, small sheds, parkades or other buildings; none on roads, water or slopes', () => {

	assert.equal( spots( [ box( 0, 0, 60, 30, { style: 'brick_red' } ), box( 100, 0, 10, 10 ), box( 200, 0, 60, 30, { parkade: true } ) ] ).length, 0 );
	assert.equal( worksSpots( many(), { at: flat, taken: () => true } ).length, 0 );
	assert.equal( worksSpots( many(), { at: () => 0, taken: () => false } ).length, 0 );
	assert.equal( worksSpots( many(), { at: ( e, n ) => 20 + n * 0.8, taken: inside( many() ) } ).length, 0 );
	assert.equal( spots( many(), { has: () => false } ).length, 0 );

} );

test( 'no more than a square can carry', () => {

	const sheds = Array.from( { length: 400 }, ( _, i ) => box( ( i % 20 ) * 100, Math.floor( i / 20 ) * 100, 60, 30 ) );
	assert.equal( spots( sheds ).length, MOST );

} );

test( 'the kit\'s trailer is a trailer\'s size', async () => {

	const { NodeIO, getBounds } = await import( '@gltf-transform/core' );
	const { ALL_EXTENSIONS } = await import( '@gltf-transform/extensions' );
	const { MeshoptDecoder } = await import( 'meshoptimizer' );
	await MeshoptDecoder.ready;
	const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.decoder': MeshoptDecoder } );
	for ( const file of [ 'street.glb', 'street-near.glb' ] ) {

		const doc = await io.read( `drive/public/cities/kit/${ file }` );
		const { min, max } = getBounds( doc.getRoot().listNodes().find( n => n.getName() === 'trailer' ) );
		assert.ok( max[ 2 ] - min[ 2 ] > 12 && max[ 2 ] - min[ 2 ] < 15, `${ file }: ${ max[ 2 ] - min[ 2 ] } m long` );

	}

} );
