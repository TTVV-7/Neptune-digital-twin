// City Drive's bridges (decks.js) clear what passes under them and join only what the map joins;
// buildings mapped as parts are drawn whole (place.js's leftOver); and the famous buildings
// (icon-places.js) take the place of the plain ones where they stand.
// node --test scripts/test-city-bridges.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CLEAR, deckHeights } from '../src/drive-app/city/decks.js';
import { ICON_PLACES, iconsIn, partOf } from '../src/drive-app/city/icon-places.js';
import { heightOf, leftOver } from '../src/drive-app/city/place.js';

const flat = { ground: () => 5 };
const way = ( line, more = {} ) => ( { line, deck: false, level: 0, path: false, rail: false, width: 10, rise: 0, ...more } );
const bridge = ( line, more = {} ) => way( line, { deck: true, level: 1, ...more } );
const heightAt = ( made, x, y ) => {

	if ( ! made ) return 5;
	let best = Infinity, h = null;
	made.line.forEach( ( [ px, py ], i ) => { const d = Math.hypot( px - x, py - y ); if ( d < best ) { best = d; h = made.y[ i ]; } } );
	return h;

};

test( 'a bridge clears the street under it, though the two share no point', () => {

	const { heights, tight, crossings } = deckHeights( [
		way( [ [ - 200, 0 ], [ - 60, 0 ] ] ), bridge( [ [ - 60, 0 ], [ 60, 0 ] ] ), way( [ [ 60, 0 ], [ 200, 0 ] ] ),
		way( [ [ 0, - 200 ], [ 0, 200 ] ] ),
	], flat );
	assert.ok( crossings >= 1 );
	assert.equal( tight, 0 );
	assert.ok( heightAt( heights[ 1 ], 0, 0 ) >= 5 + CLEAR - 0.2, `over the street by ${ heightAt( heights[ 1 ], 0, 0 ) - 5 }` );
	assert.equal( heights[ 3 ], null, 'the street under it stays on the ground' );

} );

test( 'a street under a bridge isn\'t joined to it where they only have a point over each other', () => {

	const { heights } = deckHeights( [
		bridge( [ [ - 150, 0 ], [ 0, 0 ], [ 150, 0 ] ] ), way( [ [ 0, - 200 ], [ 0, 0 ], [ 0, 200 ] ] ),
	], flat );
	assert.ok( heightAt( heights[ 0 ], 0, 0 ) >= 5 + CLEAR - 0.2 );
	assert.equal( heights[ 1 ], null );

} );

test( 'where a slip road leaves a bridge the two are at one height, and neither climbs too steeply', () => {

	const { heights } = deckHeights( [
		bridge( [ [ - 300, 0 ], [ 0, 0 ] ] ), bridge( [ [ 0, 0 ], [ 300, 0 ] ] ), bridge( [ [ 0, 0 ], [ 40, - 30 ], [ 160, - 120 ] ] ),
		way( [ [ - 40, - 200 ], [ - 40, 200 ] ] ),
	], flat );
	const at = heights.slice( 0, 3 ).map( h => heightAt( h, 0, 0 ) );
	assert.ok( Math.max( ...at ) - Math.min( ...at ) < 0.01, at.join() );
	for ( const { line, y } of heights.slice( 0, 3 ) ) for ( let i = 1; i < y.length; i ++ ) assert.ok( Math.abs( y[ i ] - y[ i - 1 ] ) / Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) < 0.13 );

} );

test( 'a building mapped only in part is drawn whole', () => {

	const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ], whole = box( 0, 0, 60, 40 );
	// A lift room up on the roof, all that's mapped of a 30 m block.
	const block = leftOver( whole, { height: 30 }, [ [ box( 20, 15, 30, 25 ), { height: 34, min_height: 30 } ] ] );
	assert.equal( block.p.height, 30 );
	assert.ok( block.under );
	// Two towers and not the floors they share: those are low, though the whole says 90 m.
	const podium = leftOver( whole, { height: 90 }, [ [ box( 0, 0, 25, 40 ), { height: 90 } ], [ box( 35, 0, 60, 40 ), { height: 80 } ] ] );
	assert.ok( podium.p.height <= 14, `${ podium.p.height } m` );
	// Parts that fill it: nothing left.
	assert.equal( leftOver( whole, { height: 30 }, [ [ box( 0, 0, 30, 40 ), { height: 30 } ], [ box( 30, 0, 60, 40 ), { height: 20 } ] ] ), null );

} );

test( 'a tower measured before it was built is as high as its floors', () => {

	assert.equal( heightOf( { height: 24.1, num_floors: 35 } ), 113 );
	assert.equal( heightOf( { height: 106, num_floors: 35 } ), 106 );
	assert.equal( heightOf( { num_floors: 4 } ), 13.8 );
	// (A shed or a church says little about its floors.)
	assert.equal( heightOf( { height: 6, num_floors: 3 } ), 6 );
	assert.equal( heightOf( {} ), null );
	// The low floors round two towers stay low, whatever the whole says of its floors.
	const box = ( x0, x1 ) => [ [ x0, 0 ], [ x1, 0 ], [ x1, 40 ], [ x0, 40 ] ];
	const podium = leftOver( box( 0, 60 ), { height: 90, num_floors: 28 }, [ [ box( 0, 25 ), { height: 90 } ], [ box( 35, 60 ), { height: 80 } ] ] );
	assert.ok( heightOf( podium.p ) <= 14 );

} );

test( 'a landmark among other buildings takes only its own place', () => {

	const icon = { reach: 50, heading: 90, clear: [ - 40, - 10, 40, 10 ] };
	assert.ok( partOf( icon, 30, 0 ) );
	assert.ok( ! partOf( icon, 0, 30 ) );
	assert.ok( ! partOf( icon, 45, 0 ) );

} );

test( 'Vancouver\'s landmarks stand in the listed city, each with its model', () => {

	const root = new URL( '../', import.meta.url ), city = JSON.parse( readFileSync( new URL( 'drive/public/cities/vancouver.json', root ) ) );
	const { landmarks, replaced } = iconsIn( city );
	const ids = landmarks.map( l => l.id );
	for ( const id of [ 'public-library', 'sun-tower', 'marine-building', 'rogers-arena', 'vancouver-house', 'burrard-bridge' ] ) assert.ok( ids.includes( id ), id );
	assert.ok( ! ids.includes( 'bc-place' ), 'not twice' );
	assert.ok( replaced.size > 5 && replaced.size < 80, `${ replaced.size } buildings` );
	const list = readFileSync( new URL( 'src/drive-app/city/landmarks.js', root ), 'utf8' );
	for ( const icon of ICON_PLACES ) if ( Math.abs( icon.lat - 49.28 ) < 0.1 && ! icon.kit ) {

		assert.ok( existsSync( new URL( `drive/public/cities/kit/icons/${ icon.id }.glb`, root ) ), icon.id );
		assert.ok( list.includes( `'${ icon.id }'` ), `${ icon.id } is fetched` );

	}

} );
