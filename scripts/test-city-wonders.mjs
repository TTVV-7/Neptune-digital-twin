// The famous natural and ancient places (src/drive-app/city/wonders.js): their files, their starts and what's built in them.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { driveRoad, layRoad, piecesOf } from '../src/drive-app/city/drive-roads.js';
import { buildDrive } from '../src/drive-app/city/drive-build.js';
import { WONDERS, bestStart, heightIn, offsetOf, openHeights, viewsOf, wonderAt, wonderHeights, wonderLook } from '../src/drive-app/city/wonders.js';

const DIR = new URL( '../drive/public/cities/wonders/', import.meta.url ), read = async path => readFileSync( new URL( path.split( '/' ).pop(), DIR ) );
const metaOf = id => JSON.parse( readFileSync( new URL( `${ id }.json`, DIR ) ) );
const M = Math.PI / 180 * 6371008.8, spot = ( w, [ lat, lon ] ) => [ ( lon - w.at[ 1 ] ) * M * Math.cos( w.at[ 0 ] * Math.PI / 180 ), ( lat - w.at[ 0 ] ) * M ];

for ( const wonder of WONDERS ) test( wonder.id, async t => {

	const meta = metaOf( wonder.id );
	const grid = async size => { const of = meta[ size ]; return { ...of, heights: await openHeights( await read( `${ wonder.id }-${ size }.gz` ), of ) }; };
	const near = await grid( 'near' );

	await t.test( 'its files are where it is, and small enough to send', () => {

		assert.deepEqual( meta.at, wonder.at );
		assert.equal( meta.level, wonder.level );
		assert.equal( near.heights.length, near.side ** 2 );
		assert.ok( near.heights.every( Number.isFinite ) );
		const weigh = names => names.reduce( ( sum, name ) => { try { return sum + statSync( new URL( `${ wonder.id }-${ name }`, DIR ) ).size; } catch { return sum; } }, 0 );
		assert.ok( weigh( [ 'near.gz', 'far.gz', 'near.webp', 'far.webp', 'faces.webp' ] ) < 9e6 );

	} );

	await t.test( 'it is found by its place, and nowhere far away', () => {

		assert.equal( wonderAt( ...wonder.at )?.id, wonder.id );
		assert.equal( wonderAt( 48.85, 2.35 ), null );
		assert.equal( wonderLook( wonder ).wonder, wonder.id );

	} );

	await t.test( 'its starts are on dry, fairly level ground, inside it', () => {

		for ( const start of wonder.starts ?? [] ) {

			assert.equal( wonderAt( start[ 0 ], start[ 1 ] )?.id, wonder.id );
			assert.deepEqual( bestStart( start ), start.slice( 0, 2 ) );
			const [ e, n ] = spot( wonder, start ), h = heightIn( near, e, n );
			assert.ok( h > 1, `${ start } lies at ${ h }` );
			const lean = Math.hypot( heightIn( near, e + 6, n ) - heightIn( near, e - 6, n ), heightIn( near, e, n + 6 ) - heightIn( near, e, n - 6 ) ) / 12;
			assert.ok( lean < 0.45 || wonder.pads?.some( p => Math.hypot( p[ 0 ] - e, p[ 1 ] - n ) < 5 ), `${ start } leans ${ lean.toFixed( 2 ) }` );

		}

		assert.equal( bestStart( [ 48.85, 2.35 ] ), null );

	} );

	await t.test( 'its water falls down', () => {

		for ( const fall of meta.falls ?? [] ) {

			if ( fall.path ) { for ( let i = 1; i < fall.path.length; i ++ ) assert.ok( fall.path[ i ][ 2 ] <= fall.path[ i - 1 ][ 2 ] ); continue; }
			// (The drop's on the line's left.)
			const i = fall.lip.length >> 1, [ a, b ] = [ fall.lip[ i - 1 ], fall.lip[ i ] ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), x = - ( b[ 1 ] - a[ 1 ] ) / l, y = ( b[ 0 ] - a[ 0 ] ) / l;
			assert.ok( heightIn( near, b[ 0 ] - x * fall.back, b[ 1 ] - y * fall.back ) > heightIn( near, b[ 0 ] + x * 30, b[ 1 ] + y * 30 ) + 15 );

		}

	} );

	if ( wonder.drive ) await t.test( 'its road is whole, and can be driven', async () => {

		const road = await driveRoad( wonder, read ), at = wonder.starts[ 0 ].slice( 0, 2 ), cos = Math.cos( at[ 0 ] * Math.PI / 180 ), laid = layRoad( road, wonder, at, cos ), { east, north, wide } = offsetOf( wonder, at, cos );
		assert.ok( statSync( new URL( `${ wonder.id }-road.json`, DIR ) ).size < 130e3 );
		for ( const key of [ 'along', 'east', 'north', 'high', 'half', 'bank', 'turn', 'left', 'right' ] ) assert.ok( road[ key ].length === road.count && road[ key ].every( Number.isFinite ), key );
		// No step in it, nor a slope no car would climb; and none of it buried in the land seen from afar.
		for ( let i = 0; i < ( road.loop ? road.count : road.count - 1 ); i ++ ) {

			const j = ( i + 1 ) % road.count, far = Math.hypot( laid.x[ j ] - laid.x[ i ], laid.y[ j ] - laid.y[ i ] );
			assert.ok( far < 30, `${ far } m to the next of its points at ${ i }` );
			assert.ok( Math.abs( road.high[ j ] - road.high[ i ] ) < 0.21 * far + 0.02, `steep at ${ i }` );
			if ( ! road.bridge[ i ] ) assert.ok( heightIn( near, road.east[ i ], road.north[ i ] ) < road.high[ i ], `buried at ${ road.along[ i ] } m` );

		}
		// Its starts are on it, facing along it.
		for ( const [ lat, lon, heading ] of wonder.starts ) {

			const [ e, n ] = spot( wonder, [ lat, lon ] ), s = laid.near( e * wide - east, n - north, 20 );
			assert.ok( s && s.d < 2.5, `${ lat }, ${ lon } is ${ s?.d } m off it` );
			const j = ( s.i + 1 ) % road.count, way = Math.atan2( laid.x[ j ] - laid.x[ s.i ], laid.y[ j ] - laid.y[ s.i ] ) * 180 / Math.PI, turn = Math.abs( ( heading - way + 540 ) % 360 - 180 );
			assert.ok( Math.min( turn, 180 - turn ) < 14, `${ lat }, ${ lon } faces ${ turn.toFixed( 0 ) } degrees off it` );

		}
		// What's drawn: whole numbers, its road facing up, and light enough for a phone.
		const drive = buildDrive( road, wonder, { origin: at, cos, natural: ( e, n ) => heightIn( near, ( e + east ) / wide, n + north ) } );
		let bytes = 0, over = 0, all = 0;
		drive.solid.traverse( o => {

			if ( ! o.isMesh ) return;
			const { position } = o.geometry.attributes, index = o.geometry.index.array;
			for ( const a of Object.values( o.geometry.attributes ) ) bytes += a.array.byteLength;
			bytes += index.byteLength;
			assert.ok( position.array.every( Number.isFinite ), o.name );
			if ( o.name === 'roads' ) for ( let k = 0; k < index.length; k += 3 ) { const [ a, b, c ] = [ index[ k ] * 3, index[ k + 1 ] * 3, index[ k + 2 ] * 3 ], p = position.array; all ++; if ( ( p[ b + 2 ] - p[ a + 2 ] ) * ( p[ c ] - p[ a ] ) - ( p[ b ] - p[ a ] ) * ( p[ c + 2 ] - p[ a + 2 ] ) >= - 0.01 ) over ++; }

		} );
		console.log( wonder.id, 'its road:', ( bytes / 1e6 ).toFixed( 1 ), 'MB,', drive.posts, 'posts,', ( 100 * over / all ).toFixed( 1 ), '% facing up' );
		assert.ok( bytes < 25e6, `${ bytes } bytes` );
		assert.ok( over > all * 0.985 );

	} );

	if ( wonder.own ) await t.test( 'its squares are given its own heights', async () => {

		const own = await wonderHeights( wonder, read );
		assert.ok( Math.abs( own.at( ...wonder.at ) - wonder.level - heightIn( near, 0, 0 ) ) < 0.1 );

	} );

} );

test( 'a square knows of a famous road that runs along its edge', () => {

	// (Its trees and lamps keep off what it knows of: one stood on the Amalfi Coast's road, where that's just past the square's edge.)
	const n = 60, road = { count: n, loop: false, half: Float64Array.from( { length: n }, () => 3.3 ) }, along = Float64Array.from( { length: n }, ( _, i ) => ( i - 30 ) * 8 );
	for ( const off of [ 698, 701, 704 ] ) assert.equal( piecesOf( { road, x: along, y: along.map( () => off ) }, 700 ).reduce( ( sum, [ line ] ) => sum + line.length / 2 - 1, 0 ), n - 1, `${ off } m from its middle` );
	assert.equal( piecesOf( { road, x: along, y: along.map( () => 760 ) }, 700 ).length, 0 );

} );

test( 'a view is given in the place\'s own metres', () => {

	const w = WONDERS.find( w => w.views?.length ), at = w.starts[ 0 ], cos = Math.cos( at[ 0 ] * Math.PI / 180 );
	const [ e, n ] = spot( w, at ), [ first ] = viewsOf( w, at, cos ), { wide } = offsetOf( w, at, cos );
	assert.ok( Math.abs( first.view[ 0 ] - ( w.views[ 0 ][ 0 ] - e ) * wide ) < 2 );
	assert.ok( Math.abs( first.view[ 1 ] - ( w.views[ 0 ][ 1 ] - n ) ) < 2 );

} );
