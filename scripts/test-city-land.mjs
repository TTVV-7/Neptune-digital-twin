// The countryside as it's seen from space: the Worker's side (worker/drive/land.js), the reading of it
// (land-cover.js), the small rivers' banks (shore-line.js) and a ready place's file holding it.
// node --test scripts/test-city-land.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { getLand, landAsk, landTile, tileSpot } from '../worker/drive/land.js';
import { UNKNOWN, canopySpot, canopyTrees, coverSpot, landCover } from '../src/drive-app/city/land-cover.js';
import { banksOf } from '../src/drive-app/city/shore-line.js';
import { packPlace, unpackPlace } from '../src/drive-app/city/ready-spots.js';

const ask = query => landAsk( new URLSearchParams( query ) );

// A file as those on the shelves are: a picture and a smaller one, each cut into tiles, with where each one is.
function tiff( pictures ) {

	const bytes = new Uint8Array( 4000 ), view = new DataView( bytes.buffer );
	view.setUint32( 0, 0x002a4949, true );
	let at = 8;
	view.setUint32( 4, at, true );
	pictures.forEach( ( { across, offsets, sizes, mask }, n ) => {

		const tags = [ [ 254, 4, 1, mask ? 5 : n ? 1 : 0 ], [ 256, 3, 1, across ], [ 324, 4, offsets.length, offsets ], [ 325, 4, sizes.length, sizes ] ];
		view.setUint16( at, tags.length, true );
		let list = at + 2 + tags.length * 12 + 4;
		tags.forEach( ( [ tag, type, many, value ], i ) => {

			const p = at + 2 + i * 12;
			view.setUint16( p, tag, true );
			view.setUint16( p + 2, type, true );
			view.setUint32( p + 4, many, true );
			if ( ! Array.isArray( value ) ) ( type === 3 ? view.setUint16( p + 8, value, true ) : view.setUint32( p + 8, value, true ) );
			else if ( many === 1 ) view.setUint32( p + 8, value[ 0 ], true );
			else { view.setUint32( p + 8, list, true ); for ( const v of value ) { view.setUint32( list, v, true ); list += 4; } }

		} );
		view.setUint32( at + 2 + tags.length * 12, n + 1 < pictures.length ? list : 0, true );
		at = list;

	} );
	return bytes;

}

test( 'only the two maps\' own tiles can be asked for', () => {

	assert.deepEqual( ask( 'canopy=13/1310/2803' ), { url: 'https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/' + `${ key( 1310 >> 3, 2803 >> 3 ) }.tif`, across: 4096, index: ( 2803 & 7 ) * 8 + ( 1310 & 7 ) } );
	assert.equal( ask( 'canopy=12/655/1401' ).url, ask( 'canopy=13/1310/2803' ).url );
	assert.equal( ask( 'canopy=12/655/1401' ).across, 2048 );
	assert.equal( ask( 'cover=1/N48W123/40' ).url, 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N48W123_Map.tif' );
	for ( const bad of [ '', 'canopy=11/1/1', 'canopy=12/4096/0', 'canopy=13/8192/0', 'canopy=13/1/1/..', 'cover=2/N48W123/0', 'cover=1/N47W123/0', 'cover=1/N48W123/1296', 'cover=16/N48W123/9', 'cover=1/../0', 'cover=1/N93W123/0' ] ) assert.equal( ask( bad ), null, bad );

} );

function key( x, y ) { let k = ''; for ( let i = 9; i >= 0; i -- ) k += ( x >> i & 1 ) + 2 * ( y >> i & 1 ); return k; }

test( 'a tile is found in its file by the picture\'s width, never a mask\'s, and a hole in it is none', () => {

	const head = tiff( [ { across: 4096, offsets: [ 5, 6 ], sizes: [ 1, 1 ] }, { across: 2048, mask: true, offsets: [ 7, 8 ], sizes: [ 1, 1 ] }, { across: 2048, offsets: [ 900, 0 ], sizes: [ 40, 0 ] } ] );
	assert.deepEqual( tileSpot( head, 2048, 0 ), [ 900, 40 ] );
	assert.equal( tileSpot( head, 2048, 1 ), null );
	assert.equal( tileSpot( head, 512, 0 ), null );
	assert.throws( () => tileSpot( new Uint8Array( 64 ), 512, 0 ) );

} );

test( 'the Worker asks for the file\'s start once and the tile alone, and says so where there is none', async () => {

	const one = tiff( [ { across: 36000, offsets: [ 4500 ], sizes: [ 20 ] } ] ), asked = [];
	const whole = new Uint8Array( 5000 ).fill( 7 );
	whole.set( one.subarray( 0, 200 ) );
	const fetcher = async ( url, { headers } ) => {

		const [ , a, b ] = /bytes=(\d+)-(\d+)/.exec( headers.Range ).map( Number );
		asked.push( [ a, b ] );
		return new Response( whole.slice( a, b + 1 ), { status: 206 } );

	};
	const kept = new Map(), keep = async ( k, make ) => kept.get( k ) ?? ( kept.set( k, await make() ), kept.get( k ) );
	const tile = ask( 'cover=1/N48W123/0' );
	assert.equal( ( await landTile( tile, { fetcher, keep } ) ).length, 20 );
	await landTile( tile, { fetcher, keep } );
	assert.deepEqual( asked.map( a => a[ 0 ] ), [ 0, 4500, 4500 ] );
	assert.equal( await landTile( tile, { fetcher: async () => new Response( null, { status: 404 } ) } ), null );
	// (The shelf sending all of a file of hundreds of MB is a failure, not a tile.)
	await assert.rejects( landTile( tile, { fetcher: async () => new Response( 'x', { status: 200 } ) } ) );

} );

test( 'the Worker\'s answers: kept for good, 204 for the sea, 502 not kept, 400 for anything else', async () => {

	const real = globalThis.fetch, url = q => new URL( `https://worlddrive.app/api/land?${ q }` ), ctx = { waitUntil() {} };
	try {

		const whole = new Uint8Array( 5000 ).fill( 7 );
		whole.set( tiff( [ { across: 2250, offsets: [ 4500 ], sizes: [ 20 ] } ] ).subarray( 0, 200 ) );
		globalThis.fetch = async ( _, { headers } ) => { const [ , a, b ] = /bytes=(\d+)-(\d+)/.exec( headers.Range ).map( Number ); return new Response( whole.slice( a, b + 1 ), { status: 206 } ); };
		const good = await getLand( { url: url( 'cover=16/N48W123/0' ), ctx } );
		assert.equal( good.status, 200 );
		assert.match( good.headers.get( 'cache-control' ), /immutable/ );
		assert.equal( ( await good.arrayBuffer() ).byteLength, 20 );
		globalThis.fetch = async () => new Response( null, { status: 404 } );
		assert.equal( ( await getLand( { url: url( 'cover=16/N48W123/0' ), ctx } ) ).status, 204 );
		globalThis.fetch = async () => new Response( null, { status: 503 } );
		const failed = await getLand( { url: url( 'cover=16/N48W123/0' ), ctx } );
		assert.equal( failed.status, 502 );
		assert.equal( failed.headers.get( 'cache-control' ), 'no-store' );
		await assert.rejects( getLand( { url: url( 'cover=9' ), ctx } ), { status: 400 } );

	} finally { globalThis.fetch = real; }

} );

test( 'a spot is found on both maps, south and west of nought too', () => {

	assert.deepEqual( coverSpot( 50.9999, - 119.9999 ).slice( 1 ), [ 1, 1 ] );
	assert.equal( coverSpot( 50.9999, - 119.9999 )[ 0 ], 'cover=1/N48W120/0' );
	assert.equal( coverSpot( - 1.41, 35.06 )[ 0 ].split( '/' )[ 1 ], 'S03E033' );
	const [ name, x, y ] = canopySpot( 0, 0 );
	assert.deepEqual( [ name, x, y ], [ 'canopy=13/4096/4096', 0, 0 ] );

} );

test( 'a longitude gone round the world is the same spot, and its tiles ones the Worker has', () => {

	// (-233.6 is 126.4 east: a spot picked off a map scrolled once round the world.)
	for ( const [ lat, lon ] of [ [ 36.5, 126.4 ], [ 37.8, - 122.4 ], [ - 17.7, 178.1 ], [ 36, - 179.999 ] ] ) for ( const round of [ - 360, 360 ] ) {

		for ( const spot of [ ( la, lo ) => coverSpot( la, lo ), ( la, lo ) => coverSpot( la, lo, 16 ), ( la, lo ) => canopySpot( la, lo ) ] ) {

			const [ name ] = spot( lat, lon + round );
			assert.equal( name, spot( lat, lon )[ 0 ] );
			assert.ok( ask( name ), name );

		}

	}

} );

// A map of the world by a rule: cover( lat, lon ) and tall( lat, lon ).
const world = ( { cover, tall }, asked = [] ) => async path => {

	asked.push( path );
	const query = path.split( '?' )[ 1 ], c = /^cover=(\d+)\/([NS])(\d\d)([EW])(\d{3})\/(\d+)$/.exec( query ), t = /^canopy=(\d+)\/(\d+)\/(\d+)$/.exec( query );
	if ( c ) {

		if ( ! cover ) return null;
		const across = 36000 / Number( c[ 1 ] ), wide = Math.ceil( across / 1024 ), south = Number( c[ 3 ] ) * ( c[ 2 ] === 'S' ? - 1 : 1 ), west = Number( c[ 5 ] ) * ( c[ 4 ] === 'W' ? - 1 : 1 );
		const x0 = Number( c[ 6 ] ) % wide * 1024, y0 = Math.floor( Number( c[ 6 ] ) / wide ) * 1024, points = new Uint8Array( 1024 * 1024 );
		for ( let y = 0; y < 1024; y ++ ) for ( let x = 0; x < 1024; x ++ ) points[ y * 1024 + x ] = cover( south + 3 - ( y0 + y + 0.5 ) / across * 3, west + ( x0 + x + 0.5 ) / across * 3 );
		return new Uint8Array( deflateSync( points ) );

	}

	if ( ! tall ) return null;
	const n = 2 ** Number( t[ 1 ] ) * 512, points = new Uint8Array( 512 * 512 );
	for ( let y = 0; y < 512; y ++ ) for ( let x = 0; x < 512; x ++ ) points[ y * 512 + x ] = tall( Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( Number( t[ 3 ] ) * 512 + y + 0.5 ) / n ) ) ) * 180 / Math.PI, ( Number( t[ 2 ] ) * 512 + x + 0.5 ) / n * 360 - 180 );
	return new Uint8Array( deflateSync( points ) );

};
const grid = ( lat, lon, n = 101 ) => ( { columns: n, rows: n, latAt: r => lat + ( ( n - 1 ) / 2 - r ) * 10 / 111195, lonAt: c => lon + ( c - ( n - 1 ) / 2 ) * 10 / 111195 / Math.cos( lat * Math.PI / 180 ) } );

for ( const [ where, lat, lon ] of [ [ 'where four files meet', 48, - 120 ], [ 'in the south', - 1.41, 35.06 ], [ 'by the equator and Greenwich', 0, 0 ] ] ) test( `a wood in the north-east of a place is there on its ground, ${ where }`, async () => {

	const wood = ( la, lo ) => la > lat && lo > lon;
	const { cover, canopy, bytes } = await landCover( grid( lat, lon ), { read: world( { cover: ( la, lo ) => wood( la, lo ) ? 10 : 40, tall: ( la, lo ) => wood( la, lo ) ? 20 : 0 } ) } );
	const at = ( r, c ) => [ cover[ r * 101 + c ], canopy[ r * 101 + c ] ];
	assert.deepEqual( at( 20, 80 ), [ 10, 80 ] );
	assert.deepEqual( at( 20, 20 ), [ 40, 0 ] );
	assert.deepEqual( at( 80, 80 ), [ 40, 0 ] );
	assert.deepEqual( at( 46, 54 ), [ 10, 80 ] );
	assert.deepEqual( at( 54, 46 ), [ 40, 0 ] );
	assert.ok( bytes > 0 );

} );

test( 'a place does without what doesn\'t come', async () => {

	const none = await landCover( grid( 48, - 120 ), { read: world( { tall: () => 9 } ) } );
	assert.equal( none, null, 'the heights alone say too little' );
	const half = await landCover( grid( 48.5, - 120.5 ), { read: world( { cover: () => 30 } ) } );
	assert.equal( half.cover[ 0 ], 30 );
	assert.ok( half.canopy.every( v => v === UNKNOWN ) );
	assert.equal( await landCover( grid( 48.5, - 120.5 ), { read: () => new Promise( () => {} ), patience: 50 } ), null, 'nor waits for ever' );
	assert.equal( await landCover( grid( 48.5, - 120.5 ), { read: async () => { throw new Error( 'line down' ); } } ), null );
	assert.equal( await landCover( grid( 48.5, - 120.5 ), { read: async () => new Uint8Array( [ 1, 2, 3 ] ) } ), null, 'nor chokes on nonsense' );

} );

test( 'a mark for no picture is no 200 m tree', async () => {

	const { canopy } = await landCover( grid( 48.5, - 120.5 ), { read: world( { cover: () => 10, tall: () => 255 } ) } );
	assert.ok( canopy.every( v => v === UNKNOWN ) );

} );

test( 'far from the equator the coarser heights do', async () => {

	const asked = [];
	await landCover( grid( 60.5, 10.5 ), { read: world( { cover: () => 10, tall: () => 9 }, asked ) } );
	assert.ok( asked.some( a => a.includes( 'canopy=12/' ) ) && ! asked.some( a => a.includes( 'canopy=13/' ) ) );

} );

test( 'trees: none in an open field, close in a hedge, as tall as they are in a wood', () => {

	const n = 21, canopy = new Uint8Array( n * n );
	for ( let r = 0; r < n; r ++ ) for ( let c = 0; c < n; c ++ ) canopy[ r * n + c ] = c > 14 ? 20 * 4 : c === 5 ? 3 * 4 : 0;
	const trees = canopyTrees( { columns: n, rows: n, canopy }, { forest: 100 } );
	assert.equal( trees( 10 * n + 2 ), null );
	const hedge = trees( 10 * n + 5 ), wood = trees( 10 * n + 18 );
	assert.ok( hedge.tall >= 3 && hedge.tall < 5 && hedge.each < 120, JSON.stringify( hedge ) );
	assert.ok( wood.tall >= 19 && wood.tall < 24 && wood.each > 80 && wood.each < 160, JSON.stringify( wood ) );

} );

test( 'a small river\'s banks are as far apart as asked, round a bend too', () => {

	const ring = banksOf( [ [ 0, 0 ], [ 100, 0 ], [ 100, 100 ] ], 14 );
	assert.equal( ring.length, 6 );
	assert.deepEqual( ring[ 0 ].map( Math.round ), [ 0, 7 ] );
	assert.deepEqual( ring[ 5 ].map( Math.round ), [ 0, - 7 ] );
	assert.equal( banksOf( [ [ 5, 5 ], [ 5, 5 ] ], 14 ), null );

} );

test( 'a ready place\'s file holds its canopy, and one made before there was any still opens', () => {

	const ground = { columns: 2, rows: 2, heights: new Float32Array( [ 1, 2, 3, 4 ] ), moved: new Float32Array( 4 ), kinds: new Uint8Array( [ 1, 2, 3, 4 ] ) };
	const now = unpackPlace( packPlace( { city: { ground: { ...ground, canopy: new Uint8Array( [ 9, 8, 7, 255 ] ) } }, counts: {} } ).buffer ), before = unpackPlace( packPlace( { city: { ground }, counts: {} } ).buffer );
	assert.deepEqual( [ ...now.city.ground.canopy ], [ 9, 8, 7, 255 ] );
	assert.deepEqual( [ ...now.city.ground.kinds ], [ 1, 2, 3, 4 ] );
	assert.equal( before.city.ground.canopy, undefined );

} );
