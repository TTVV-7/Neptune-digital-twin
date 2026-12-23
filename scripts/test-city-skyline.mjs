// The far city's plain blocks (skyline.js): a building's box, which ones are worth one, and a square's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene } from 'three';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { READY_SPOTS } from '../src/drive-app/city/ready-spots.js';
import { AROUND, blocksWithin, packSkyline, readySkyline, skylineFile, skylineSpot, unpackSkyline } from '../src/drive-app/city/skyline-files.js';
import { PER, blocksIn, blocksOf, boxed, createSkyline } from '../src/drive-app/city/skyline.js';

const near = ( a, b, off = 1e-6 ) => assert.ok( Math.abs( a - b ) <= off, `${ a } is not ${ b }` );
const closed = ring => [ ...ring, ring[ 0 ] ];

test( 'a building\'s box is its own size and way round, and no bigger than its ground', () => {

	const turn = 0.4, c = Math.cos( turn ), s = Math.sin( turn );
	const [ x, y, along, across, turned ] = boxed( closed( [ [ - 20, - 5 ], [ 20, - 5 ], [ 20, 5 ], [ - 20, 5 ] ].map( ( [ u, v ] ) => [ 100 + u * c - v * s, 50 + u * s + v * c ] ) ) );
	near( x, 100 ); near( y, 50 ); near( along, 40 ); near( across, 10 );
	near( Math.sin( 2 * turned ), Math.sin( 2 * turn ) );
	// An L's box covers as much ground as the L does.
	const ell = boxed( closed( [ [ 0, 0 ], [ 40, 0 ], [ 40, 10 ], [ 10, 10 ], [ 10, 40 ], [ 0, 40 ] ] ) );
	near( ell[ 2 ] * ell[ 3 ], 700 );
	assert.equal( boxed( closed( [ [ 0, 0 ], [ 40, 0 ], [ 20, 0 ] ] ) ), null );

} );

// A tile at [ 0, 0 ]: each building [ x, y, size ( tile units ), properties ].
const E = 4096, X = 8192, Y = 8191, of = { lat0: 0, lon0: 0, cos: 1, heightOf: p => p.height };
const layer = list => ( { length: list.length, extent: E, feature: i => {

	const [ x, y, d, properties ] = list[ i ];
	return { type: 3, properties, loadGeometry: () => [ closed( [ [ x, y ], [ x + d, y ], [ x + d, y + d ], [ x, y + d ] ].map( ( [ x, y ] ) => ( { x, y } ) ) ) ] };

} } );
const M = 2 * Math.PI * 6371008.8 / 2 ** 14 / E;

test( 'only what shows from far off is a block, once each', () => {

	const layers = {
		building: layer( [ [ 100, 4000, 40, { height: 60, facade_color: '#102030' } ], [ 200, 4000, 10, { height: 6 } ], [ 300, 4000, 40, { height: 60, has_parts: true } ], [ 400, 4000, 40, { height: 60, is_underground: true } ], [ - 10, 4000, 40, { height: 60 } ] ] ),
		building_part: layer( [ [ 300, 4000, 20, { height: 90 } ] ] ),
	};
	const out = blocksOf( layers, X, Y, { ...of, small: true } );
	assert.equal( out.length, 2 * PER );
	near( out[ 0 ], 120 * M, 0.01 );
	near( out[ 1 ], ( E - 4020 ) * M, 0.5 );
	assert.equal( out[ 5 ], 60 );
	assert.equal( out[ 6 ], 0x102030 );
	assert.equal( out[ PER + 5 ], 90 );
	assert.deepEqual( blocksOf( {}, X, Y, of ), [] );

} );

test( 'a square\'s blocks are those in it, and a tile is read once for all its squares', async () => {

	const layers = { building: layer( [ [ 100, 3800, 40, { height: 60 } ], [ 1200, 3800, 40, { height: 60 } ] ] ) };
	let read = 0;
	const kept = new Map(), tileOf = async ( z, x, y ) => { read ++; return x === X && y === Y ? { layers, bytes: 5 } : null; };
	const one = await blocksIn( { ...of, dx: 300, dy: 300, side: 500 }, tileOf, kept );
	assert.equal( one.blocks.length, PER );
	assert.equal( one.bytes, 5 );
	const before = read, two = await blocksIn( { ...of, dx: 800, dy: 300, side: 500 }, tileOf, kept );
	assert.equal( two.blocks.length, PER );
	assert.equal( two.bytes, 0 );
	assert.equal( read, before );

} );

const FEW = Float32Array.from( [ 1200.3, - 450.2, 40, 12.5, - 0.4, 88.5, 0x8090a0, - 4100, 5100.5, 310, 95, 3.5, 6, 0 ] );

test( 'a skyline packs small and reads back the same, near enough', () => {

	const back = unpackSkyline( packSkyline( FEW ).buffer ), list = [ 0, 1 ].map( i => [ ...back.subarray( i * PER, i * PER + PER ) ] ).sort( ( a, b ) => b[ 0 ] - a[ 0 ] );
	list.forEach( ( block, i ) => {

		for ( const k of [ 0, 1, 2, 3, 5 ] ) near( block[ k ], FEW[ i * PER + k ], 0.2501 );
		// (The same box turned half round is the same box.)
		near( Math.abs( Math.sin( block[ 4 ] - FEW[ i * PER + 4 ] ) ), 0, 0.004 );
		for ( const shift of [ 0, 8, 16 ] ) near( block[ 6 ] >> shift & 255, FEW[ i * PER + 6 ] >> shift & 255, 7 );

	} );
	assert.throws( () => unpackSkyline( packSkyline( FEW ).buffer.slice( 0, 20 ) ) );
	assert.equal( unpackSkyline( packSkyline( new Float32Array( 0 ) ).buffer ).length, 0 );

} );

test( 'a drive has its nearest place\'s file, its blocks where they are from there', async () => {

	assert.equal( skylineSpot( 40.744, - 73.96 ).spot.id, 'manhattan' );
	assert.equal( skylineSpot( 39.96, - 83 ), null );
	assert.equal( readySkyline( { lat0: 39.96, lon0: - 83, small: true } ), null );
	assert.equal( blocksWithin( FEW, { dx: 1300, dy: - 350, side: 100 }, 100, 100 ).length, PER );
	const asked = [], { lat, lon } = READY_SPOTS[ 0 ];
	// (Opened on the way, and one that fails left alone a while.)
	const open = readySkyline( { lat0: lat, lon0: lon, small: true }, { fetcher: async () => new Response( packSkyline( FEW ) ) } );
	assert.equal( ( await open( { dx: 1200, dy: - 450, side: 100 } ) ).blocks.length, PER );
	let tries = 0;
	const down = readySkyline( { lat0: lat, lon0: lon, small: true }, { fetcher: async () => { tries ++; throw new Error( 'down' ); } } );
	for ( let i = 0; i < 3; i ++ ) await assert.rejects( down( { dx: 0, dy: 0, side: 100 } ) );
	assert.equal( tries, 1 );
	let fail = true;
	const ask = readySkyline( { lat0: lat, lon0: lon, small: true }, { fetcher: async url => {

		asked.push( url );
		if ( fail ) { fail = false; throw new Error( 'dropped' ); }
		return new Response( gzipSync( packSkyline( FEW ) ) );

	}, again: - 1 } );
	await assert.rejects( ask( { dx: 1200, dy: - 450, side: 100 } ) );
	const one = await ask( { dx: 1200, dy: - 450, side: 100 } ), two = await ask( { dx: 0, dy: 0, side: 100 } );
	assert.equal( one.blocks.length, PER );
	assert.ok( one.bytes > 0 && two.bytes === 0 && two.blocks.length === 0 );
	assert.deepEqual( asked, Array( 2 ).fill( `/${ skylineFile( READY_SPOTS[ 0 ].id, true ) }` ) );

} );

test( 'every ready place has its files, whole and small enough for a phone', () => {

	for ( const { id } of READY_SPOTS ) for ( const small of [ true, false ] ) {

		const file = `drive/public/${ skylineFile( id, small ) }`;
		assert.ok( existsSync( file ), `${ file }: node scripts/make-skylines.mjs ${ id }` );
		const bytes = readFileSync( file ), blocks = unpackSkyline( new Uint8Array( gunzipSync( bytes ) ).buffer ), around = AROUND[ small ? 'small' : 'large' ] + 1;
		assert.ok( bytes.length < ( small ? 500e3 : 1e6 ), `${ file } is ${ bytes.length }` );
		for ( let i = 0; i < blocks.length; i += PER ) assert.ok( Math.abs( blocks[ i ] ) <= around && Math.abs( blocks[ i + 1 ] ) <= around && blocks[ i + 5 ] < 1000 );

	}

} );

test( 'the blocks come once their shaders are made, and are left out and put back as asked', async () => {

	const scene = new Scene(), camera = new PerspectiveCamera(), sorts = [];
	let make;
	const shaders = new Promise( done => { make = done; } );
	const sky = createSkyline( { scene, half: 600, side: 1200, small: true, ground: () => 0, shown: () => [], ready: them => { them.traverse( o => sorts.push( o.material ) ); return shaders; },
		ask: async ( { dx, dy } ) => ( { blocks: Float32Array.from( [ dx, dy, 20, 20, 0, 60, 0 ] ), bytes: 1 } ) } );
	const look = () => sky.update( { east: 0, north: 0, camera, range: 1100 } ), rest = ( ms = 5 ) => new Promise( done => setTimeout( done, ms ) );
	look();
	await rest();
	assert.deepEqual( sorts, sky.materials );
	assert.equal( scene.children.length, 0 );
	make();
	await rest( 210 );
	look();
	await rest();
	look();
	assert.equal( scene.children.length, 2 );
	const seen = () => scene.children.filter( mesh => mesh.visible ).length;
	assert.ok( seen() >= 1 );
	sky.off = true;
	look();
	assert.equal( seen(), 0 );
	sky.off = false;
	look();
	assert.ok( seen() >= 1 );
	sky.dispose();
	assert.equal( scene.children.length, 0 );

} );
