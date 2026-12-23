// The famous natural and ancient places (src/drive-app/city/wonders.js): their files, their starts and what's built in them.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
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

	if ( wonder.own ) await t.test( 'its squares are given its own heights', async () => {

		const own = await wonderHeights( wonder, read );
		assert.ok( Math.abs( own.at( ...wonder.at ) - wonder.level - heightIn( near, 0, 0 ) ) < 0.1 );

	} );

} );

test( 'a view is given in the place\'s own metres', () => {

	const w = WONDERS.find( w => w.views?.length ), at = w.starts[ 0 ], cos = Math.cos( at[ 0 ] * Math.PI / 180 );
	const [ e, n ] = spot( w, at ), [ first ] = viewsOf( w, at, cos ), { wide } = offsetOf( w, at, cos );
	assert.ok( Math.abs( first.view[ 0 ] - ( w.views[ 0 ][ 0 ] - e ) * wide ) < 2 );
	assert.ok( Math.abs( first.view[ 1 ] - ( w.views[ 0 ][ 1 ] - n ) ) < 2 );

} );
