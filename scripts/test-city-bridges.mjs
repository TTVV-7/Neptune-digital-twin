// City Drive's bridges (decks.js) clear what passes under them and join only what the map joins;
// buildings mapped as parts are drawn whole (place.js's leftOver); and the famous buildings
// (icon-places.js) take the place of the plain ones where they stand.
// node --test scripts/test-city-bridges.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { drawn, faults, walled } from './bridge-holes.mjs';
import { buildBridges } from '../src/drive-app/city/bridges.js';
import { roadGrid } from '../src/drive-app/city/build.js';
import { CLEAR, deckHeights } from '../src/drive-app/city/decks.js';
import { deckGates, gateLining, wallAround, wallOpenings } from '../src/drive-app/city/deck-gates.js';
import { ICON_PLACES, iconsIn, partOf, paveYards } from '../src/drive-app/city/icon-places.js';
import { fits, heightOf, leftOver, strays } from '../src/drive-app/city/place.js';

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

const walk = ( line, more = {} ) => ( { ...way( line ), path: true, width: 2.5, ...more } );

test( 'a footbridge whose stairs come down to the street it crosses clears it, and doesn\'t lift it', () => {

	const { heights } = deckHeights( [
		way( [ [ 0, - 200 ], [ 0, - 8 ], [ 0, 200 ] ] ), walk( [ [ - 14, 0 ], [ 9, 0 ] ], { deck: true, level: 1 } ),
		walk( [ [ 9, 0 ], [ 9, - 8 ], [ 0, - 8 ] ] ), walk( [ [ - 14, 0 ], [ - 14, 30 ] ] ),
	], flat );
	assert.ok( heightAt( heights[ 1 ], 0, 0 ) >= 5 + 5, `over the street by ${ heightAt( heights[ 1 ], 0, 0 ) - 5 }` );
	assert.equal( heights[ 0 ], null, 'the street stays on the ground' );
	// (And its stairs are down by the kerb, not out in the road.)
	const down = heights[ 2 ];
	down.line.forEach( ( [ x, y ], i ) => { if ( y === - 8 && x < 6 ) assert.ok( down.y[ i ] < 5.1, `${ x }: ${ down.y[ i ] }` ); } );

} );

test( 'a walkway a level up that no one calls a bridge clears the street between two bridges, and lies on it by itself', () => {

	const street = way( [ [ 0, - 200 ], [ 0, 200 ] ] ), middle = walk( [ [ - 10, 0 ], [ 10, 0 ] ], { level: 1 } );
	const { heights } = deckHeights( [
		street, middle, walk( [ [ - 90, 0 ], [ - 10, 0 ] ], { deck: true, level: 1 } ), walk( [ [ 10, 0 ], [ 90, 0 ] ], { deck: true, level: 1 } ),
		way( [ [ - 20, - 200 ], [ - 20, 200 ] ] ),
	], flat );
	assert.ok( heightAt( heights[ 1 ], 0, 0 ) >= 5 + 5, `over the street by ${ heightAt( heights[ 1 ], 0, 0 ) - 5 }` );
	assert.equal( heights[ 0 ], null );
	const alone = deckHeights( [ street, middle, bridge( [ [ - 60, 90 ], [ 60, 90 ] ] ) ], flat );
	assert.equal( alone.heights[ 1 ], null );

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
	for ( const id of [ 'public-library', 'sun-tower', 'marine-building', 'rogers-arena', 'vancouver-house', 'burrard-bridge', 'hotel-vancouver', 'art-gallery', 'cathedral-place', 'waterfront-station', 'hotel-georgia', 'vancouver-christ-church', 'vancouver-block', 'holy-rosary', 'law-courts', 'paradox', 'wall-centre', 'electra', 'telus-garden', 'parq', 'the-butterfly', 'first-baptist', 'st-andrews-wesley', 'woodwards-w43', 'shangri-la', 'macmillan-bloedel', 'park-place', 'td-tower', 'mnp-tower', 'shaw-tower', 'guinness-tower', 'hastings-1177', 'canaccord-place', 'fortisbc-centre', 'scotia-tower', 'oceanic-plaza', 'georgia-885', 'pacific-rim', 'vancouver-club', 'bentall-one', 'bentall-five', 'burrard-510', 'hyatt-vancouver', 'royal-centre-hall', 'auberge-vancouver', 'polygon-gallery', 'lonsdale-quay-market', 'robson-square', 'neptune-berths', 'neptune-coal', 'neptune-potash', 'cement-silos' ] ) assert.ok( ids.includes( id ), id );
	assert.ok( ! ids.includes( 'bc-place' ), 'not twice' );
	assert.deepEqual( landmarks.find( l => l.id === 'waterfront-station' ).foot, ICON_PLACES.find( i => i.id === 'waterfront-station' ).foot, 'on its street, not down by the tracks' );
	assert.ok( replaced.size > 5 && replaced.size < 660, `${ replaced.size } buildings` );
	const list = readFileSync( new URL( 'src/drive-app/city/landmarks.js', root ), 'utf8' );
	for ( const icon of ICON_PLACES ) if ( Math.abs( icon.lat - 49.28 ) < 0.1 && ! icon.kit ) {

		assert.ok( existsSync( new URL( `drive/public/cities/kit/icons/${ icon.as ?? icon.id }.glb`, root ) ), icon.id );
		assert.ok( list.includes( `'${ icon.as ?? icon.id }'` ), `${ icon.id } is fetched` );

	}

} );


// A city of a flat 1 km square, 5 m up, with those roads and buildings.
const town = ( roads, buildings = [], styles = [ 'plain', 'brick' ] ) => ( {
	id: 'test', name: 'Test', origin: [ 0, 0 ], size: [ 1000, 1000 ], styles, buildings, roads, lanes: [], crosswalks: [], rails: [], landmarks: [], props: {}, named_roads: {}, bridges: [],
	ground: { columns: 21, rows: 21, spacing: 50, west: - 500, north: 500, kinds_names: [ 'land' ], heights: Array( 441 ).fill( 5 ), kinds: Array( 441 ).fill( 0 ) },
} );
const square = ( x0, y0, x1, y1 ) => [ x0, y0, x0, y1, x1, y1, x1, y0 ].map( v => v * 10 );
const deck = ( line, width = 12, high = 20 ) => [ line.map( v => v * 10 ), width, 'major', Array( line.length / 2 ).fill( high * 10 ) ];

test( 'a bridge keeps its width past its own towers, and a lane between houses still narrows', () => {

	assert.equal( fits( { mapped: 14, wide: 14, free: 3, path: false, bridge: true } ), 14 );
	assert.ok( fits( { mapped: 14, wide: 14, free: 4, path: false, bridge: false } ) < 14 );

} );

test( 'a bridge drawn in pieces has no gap where it bends', () => {

	const city = town( [ deck( [ - 200, 0, 0, 0 ] ), deck( [ 0, 0, 180, 90 ] ) ] );
	const on = drawn( city );
	// All across the bend, out to just inside its outer edge.
	for ( const [ x, y ] of [ [ 0, 0 ], [ 1, - 5.4 ], [ 0.3, - 5.4 ], [ 2, - 5 ], [ - 1, 5 ] ] ) assert.ok( on( x, y, 20 ), `a hole at ${ x }, ${ y }` );
	assert.deepEqual( faults( city, on ).open, [] );

} );

test( 'a cycle ramp that winds up round and round doesn\'t climb over itself without end', () => {

	// Three turns, each drawn a step to the side of the last, so they cross; then a bridge over a street.
	const turns = Array.from( { length: 37 }, ( _, i ) => { const a = i * Math.PI / 6, k = Math.floor( i / 12 ); return [ - 60 + 13 * Math.cos( a ) + ( k === 1 ? 3 : 0 ), 13 * Math.sin( a ) + ( k === 2 ? 3 : 0 ) ]; } );
	const { heights } = deckHeights( [
		way( [ [ - 47, - 60 ], turns[ 0 ] ], { path: true, width: 3 } ), bridge( turns, { path: true, width: 3 } ),
		bridge( [ turns[ 36 ], [ 40, 0 ] ], { path: true, width: 3 } ), way( [ [ 40, 0 ], [ 120, 0 ] ], { path: true, width: 3 } ),
		way( [ [ 0, - 200 ], [ 0, 200 ] ] ),
	], flat );
	assert.ok( Math.max( ...heights[ 1 ].y ) < 5 + 11, `it stands ${ ( Math.max( ...heights[ 1 ].y ) - 5 ).toFixed( 1 ) } m up` );
	assert.ok( heightAt( heights[ 2 ], 0, 0 ) >= 5 + 5, 'and the bridge at its top still clears the street' );

} );

test( 'a walkway beside a bridge is as high as its road', () => {

	const { heights } = deckHeights( [
		way( [ [ - 700, 0 ], [ - 400, 0 ] ] ), bridge( [ [ - 400, 0 ], [ 400, 0 ] ] ), way( [ [ 400, 0 ], [ 700, 0 ] ] ),
		bridge( [ [ - 400, 9 ], [ 400, 9 ] ], { path: true, width: 3 } ),
		way( [ [ 0, - 200 ], [ 0, 200 ] ] ),
	], flat );
	assert.ok( Math.abs( heightAt( heights[ 1 ], 0, 0 ) - heightAt( heights[ 3 ], 0, 9 ) ) < 1, `${ heightAt( heights[ 1 ], 0, 0 ) } and ${ heightAt( heights[ 3 ], 0, 9 ) }` );

} );

test( 'a bridge\'s tower stands over its lanes and not in them', () => {

	// A stone tower 60 m high right across two carriageways, as the map holds Brooklyn's.
	const tower = [ square( - 5, - 20, 5, 20 ), 0, 600, '#a08a6a', 0 ];
	const city = town( [ deck( [ - 200, - 8, 200, - 8 ] ), deck( [ - 200, 8, 200, 8 ] ) ], [ tower ] );
	const { wall, edge } = walled( city );
	assert.deepEqual( [ wall, edge ], [ [], [] ] );
	// It's still there over them, and between them.
	assert.equal( walled( town( [ deck( [ - 200, - 8, 200, - 8 ], 12, 50 ) ], [ tower ] ) ).wall.length, 0 );
	const gates = deckGates( city.roads, () => 5 ), ring = [ [ - 5, - 20 ], [ - 5, 20 ], [ 5, 20 ], [ 5, - 20 ] ].map( ( [ x, y ] ) => ( { x, y } ) );
	const { ways } = gates( ring, 3.5, 65, true );
	assert.equal( ways.length, 2 );
	const left = wallAround( 3.5, 65, wallOpenings( [ - 5, - 20 ], [ - 5, 20 ], ways ) );
	const stands = ( y, h ) => left.some( ( [ t0, t1, b, t ] ) => ( y + 20 ) / 40 > t0 && ( y + 20 ) / 40 < t1 && h > b && h < t );
	assert.ok( ! stands( 8, 22 ) && ! stands( - 8, 30 ) && ! stands( 13, 22 ) );
	assert.ok( stands( 0, 22 ) && stands( 18, 22 ) && stands( 8, 60 ) && stands( 8, 10 ) );
	assert.equal( gateLining( ring, ways ).length, 6 );

} );

test( 'a low building under a viaduct is kept under it, and a car park\'s ramp opens nothing', () => {

	const gates = deckGates( [ deck( [ - 200, 0, 200, 0 ] ) ], () => 5 ), ring = [ [ - 5, - 20 ], [ - 5, 20 ], [ 5, 20 ], [ 5, - 20 ] ].map( ( [ x, y ] ) => ( { x, y } ) );
	const { top } = gates( ring, 3.5, 22 );
	assert.ok( top < 19 && top > 17 );
	assert.equal( gates( ring, 3.5, 15 ), null );
	assert.equal( gates( ring, 30, 60 ), null );
	assert.equal( deckGates( [ deck( [ - 200, 0, 0, 0 ] ) ], () => 5 )( ring, 3.5, 60 ), null );
	// A street on the ground never cut a building.
	assert.equal( deckGates( [ deck( [ - 200, 0, 200, 0 ], 12, 5 ) ], () => 5 )( ring, 3.5, 60 ), null );

} );

test( 'a footway up in the air that nothing leads to is left out', () => {

	const walk = ( line, high = 200 ) => [ line.map( v => v * 10 ), 2.5, 'path', Array( line.length / 2 ).fill( high ) ];
	const climb = [ walk( [ 0, 0, 0, 50 ] ), walk( [ 0, 50, 30, 50 ] ) ], joined = [ walk( [ 100, 0, 100, 50 ] ), walk( [ 100, 50, 130, 50 ] ) ], out = walk( [ 400, 0, 499, 0 ] ), between = walk( [ - 200, 200, - 200, 230 ] );
	assert.deepEqual( strays( [ ...climb, ...joined, out, between, deck( [ - 300, 20, 499, 20 ] ), [ [ 1300, 500, 2000, 500 ], 8, 'minor' ] ], 500 ), climb );

} );

test( 'a bridge\'s pylons stand on a block no higher than where they start', () => {

	const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ];
	const rest = p => leftOver( box( 0, 0, 60, 27 ), { height: 89, ...p }, [ [ box( 0, 0, 10, 27 ), { height: 89, min_height: 59 } ], [ box( 50, 0, 60, 27 ), { height: 89, min_height: 59 } ] ] ).p.height;
	assert.equal( rest( { '@name': 'Sydney Harbour Bridge - North Pylons' } ), 59 );
	assert.equal( rest( {} ), 89 );

} );

test( 'a tram\'s rails that wander off the bridge they run on aren\'t a railway under it', () => {

	const streets = [ way( [ [ - 200, 0 ], [ - 40, 0 ] ] ), bridge( [ [ - 40, 0 ], [ 40, 0 ] ] ), way( [ [ 40, 0 ], [ 200, 0 ] ] ) ];
	const over = rails => { const { heights } = deckHeights( [ ...streets, way( rails[ 0 ], { rail: true, width: 3, ...rails[ 1 ] } ) ], flat ); return Math.max( ...heights[ 1 ]?.y ?? [ 5 ] ) - 5; };
	assert.ok( over( [ [ [ - 60, 3 ], [ 60, - 3 ] ], { tram: true } ] ) < 2.5, 'along it' );
	assert.ok( over( [ [ [ 0, - 60 ], [ 0, 60 ] ], { tram: true } ] ) > 5, 'a tram that does go under' );
	assert.ok( over( [ [ [ - 60, 3 ], [ 60, - 3 ] ], {} ] ) > 5, 'a railway, however long it takes to' );

} );

test( 'in a city of level quays a street doesn\'t climb over a footpath, but its footbridges do', () => {

	const over = ( quay, path ) => { const { heights } = deckHeights( [ way( [ [ - 200, 0 ], [ - 40, 0 ] ], { path } ), bridge( [ [ - 40, 0 ], [ 40, 0 ] ], { path } ), way( [ [ 40, 0 ], [ 200, 0 ] ], { path } ), way( [ [ 0, - 60 ], [ 0, 60 ] ], { path: true, width: 2.5, quay } ) ], flat ); return Math.max( ...heights[ 1 ]?.y ?? [ 5 ] ) - 5; };
	assert.ok( over( false, false ) > 3 && over( true, false ) < 1 && over( true, true ) > 3 );

} );

test( 'in a city of level quays, the bike lanes and footways that cross on a bridge cross on it, not over each other', () => {

	// (Three of them zigzag over a road's bridge, none joined to it: each climbing over the last, they took O'Connell Bridge up 30 m.)
	const wet = ( x ) => Math.abs( x ) < 20, high = quay => {

		const paths = [ [ 9, - 9 ], [ - 9, 9 ], [ 6, - 7 ] ].flatMap( ( [ a, b ] ) => [ way( [ [ - 120, a ], [ - 24, a ] ], { path: true, width: 2.5 } ), bridge( [ [ - 24, a ], [ 24, b ] ], { path: true, width: 2.5 } ), way( [ [ 24, b ], [ 120, b ] ], { path: true, width: 2.5 } ) ] );
		const { heights } = deckHeights( [ way( [ [ - 120, 0 ], [ - 24, 0 ] ] ), bridge( [ [ - 24, 0 ], [ 24, 0 ] ], { quay } ), way( [ [ 24, 0 ], [ 120, 0 ] ] ), ...paths ], { ...flat, wet } );
		return Math.max( ...heights.flatMap( h => h?.y ?? [] ) ) - 5;

	};
	assert.ok( high( true ) < 2.5 && high( false ) > 4, `${ high( true ) } and ${ high( false ) } m up` );

} );

test( 'a street along the river that the map calls a bridge stays as low as its quay', () => {

	// (420 m of it, the water 30 m to its north; and the same one far from any water, a viaduct.)
	const river = ( x, y ) => y > 30, along = quay => { const ways = [ way( [ [ - 400, 0 ], [ - 210, 0 ] ] ), bridge( [ - 210, - 150, - 90, - 30, 30, 90, 150, 210 ].map( x => [ x, 0 ] ), { quay } ), way( [ [ 210, 0 ], [ 400, 0 ] ] ) ]; return wet => Math.max( ...deckHeights( ways, { ...flat, wet } ).heights[ 1 ]?.y ?? [ 5 ] ) - 5; };
	assert.ok( along( true )( river ) < 1, `${ along( true )( river ) } m up` );
	assert.ok( along( false )( river ) > 3 && Math.abs( along( true )( () => false ) - along( false )( () => false ) ) < 0.01 );

} );

test( 'nothing that holds a road up stands in a street under it', () => {

	// (Thirty high roads in two pieces each, of every width and length, over streets where the pieces meet and further along; road lines in tenths of a metre.)
	const streets = [ - 34, 0, 31, 62, 95 ].map( x => [ [ x * 10, - 600, x * 10, 31000 ], 10, 'minor', null, 0, 0, 0 ] );
	const high = Array.from( { length: 30 }, ( _, k ) => { const y = k * 1000, w = [ 7, 12, 18 ][ k % 3 ], from = - 380 - k * 7; return [ [ [ from, y, 0, y ], w, 'major', [ 190, 190 ], 0, 0, 0 ], [ [ 0, y, 1200, y ], w, 'major', [ 190, 190 ], 0, 0, 0 ] ]; } ).flat();
	const { group, count } = buildBridges( { roads: [ ...streets, ...high ] }, () => 1, { under: roadGrid( { roads: streets } ) } );
	assert.ok( count.piers > 25 && count.abutments === 0, JSON.stringify( count ) );
	let low = 0;
	const inWay = new Set();
	group.traverse( ( { geometry } ) => {

		const at = geometry?.getAttribute( 'position' );
		for ( let i = 0; at && i < at.count; i ++ ) if ( at.getY( i ) < 5 ) { low ++; const e = - at.getX( i ); if ( streets.some( ( [ line ] ) => Math.abs( e - line[ 0 ] / 10 ) < 5 ) ) inWay.add( `${ Math.round( e ) },${ Math.round( at.getZ( i ) ) }` ); }

	} );
	assert.ok( low > 200, `${ low } low corners` );
	assert.deepEqual( [ ...inWay ], [] );

} );

test( 'a landmark\'s paved ground in a park is plain land, and the park round it keeps its lawn', () => {

	const ground = { columns: 21, rows: 21, spacing: 10, west: - 100, north: 100, kinds: new Uint8Array( 441 ).fill( 2 ) };
	ground.kinds[ 10 * 21 + 10 ] = 1;
	paveYards( [ { yard: [ - 25, - 15, 25, 15 ], at: [ 0, 0 ], heading: 90 }, { at: [ 60, 60 ], heading: 0 } ], ground, 2 );
	const land = [ ...ground.kinds ].flatMap( ( kind, i ) => kind ? [] : [ [ - 100 + i % 21 * 10, 100 - Math.floor( i / 21 ) * 10 ] ] );
	assert.equal( land.length, 14, 'five by three, but for its pool' );
	assert.ok( land.every( ( [ e, n ] ) => Math.abs( e ) < 25 && Math.abs( n ) < 15 ) );
	assert.equal( ground.kinds[ 10 * 21 + 10 ], 1, 'water stays water' );

} );

test( 'a small river under a long viaduct doesn\'t lift all of it, and a wide water still does', () => {

	const line = Array.from( { length: 101 }, ( _, i ) => [ - 1500 + i * 30, 0 ] );
	const up = ( wide, along = false ) => { const made = deckHeights( [ way( [ [ - 1700, 0 ], [ - 1500, 0 ] ] ), bridge( line ), way( [ [ 1500, 0 ], [ 1700, 0 ] ] ) ], { ground: () => 0, wet: along ? ( x, y ) => y > - 10 && y < wide - 10 : x => Math.abs( x ) < wide / 2 } ).heights[ 1 ]; return x => heightAt( made, x, 0 ); };
	const small = up( 80 ), great = up( 1000 );
	assert.ok( small( 0 ) > 8 && small( 0 ) < 13, `${ small( 0 ) } m over a river` );
	assert.ok( small( 900 ) < 7.5, `${ small( 900 ) } m over land` );
	assert.ok( great( 0 ) > 40, `${ great( 0 ) } m over a strait` );
	const beside = up( 200, true );
	assert.ok( beside( 0 ) < 9, `${ beside( 0 ) } m along a river's bank` );

} );

test( 'a walkway and a street on one level that cross again and again don\'t lift each other without end', () => {

	// (The walkway winds over the street and back six times, both bridges, both at level 1.)
	const walk = Array.from( { length: 13 }, ( _, i ) => [ - 180 + i * 30, i % 2 ? 14 : - 14 ] );
	const ways = [ way( [ [ - 400, 0 ], [ - 200, 0 ] ] ), bridge( [ [ - 200, 0 ], [ 200, 0 ] ] ), way( [ [ 200, 0 ], [ 400, 0 ] ] ), bridge( walk, { path: true, width: 3 } ),
		...[ - 135, - 45, 45, 135 ].map( x => bridge( [ [ x, - 200 ], [ x, - 40 ], [ x, 40 ], [ x, 200 ] ], { width: 8 } ) ) ];
	const { heights } = deckHeights( ways, flat );
	const top = Math.max( ...heights.flatMap( h => h?.y ?? [] ) ) - 5;
	assert.ok( top < 14, `${ top } m up` );

} );
