// The railways' own bridges and viaducts (src/drive-app/city/rail-bridges.js, rail-bridge-parts.js): how high they run, and
// what stands under them, over made-up ground with a street, a river and a track that goes on along the ground.
import assert from 'node:assert/strict';
import test from 'node:test';
import { KNOWN_RAILS, pinRails, railHeights } from '../src/drive-app/city/rail-bridges.js';
import { baysOf, buildOver, overTrains, planOver, trackTest } from '../src/drive-app/city/rail-bridge-parts.js';
import { roadGrid } from '../src/drive-app/city/build.js';

const ground = () => 5, street = { line: [ [ 0, - 100 ], [ 0, 100 ] ], y: null, half: 6, level: 0 };
const heightAt = ( { line, y }, x ) => { const i = line.findIndex( ( p, k ) => k && ( line[ k - 1 ][ 0 ] - x ) * ( p[ 0 ] - x ) <= 0 ), a = line[ i - 1 ], b = line[ i ]; return y[ i - 1 ] + ( y[ i ] - y[ i - 1 ] ) * ( x - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] || 1 ); };

test( 'a viaduct stands over the street, and comes down to the track it joins no steeper than a railway can', () => {

	const { tracks, flat } = railHeights( [ { line: [ [ - 600, 0 ], [ 600, 0 ] ], level: 1, met: [ true, false ] } ], { ground, roads: [ street ] } );
	assert.equal( flat.length, 0 );
	assert.equal( tracks.length, 1 );
	const { line, y } = tracks[ 0 ];
	assert.ok( Math.abs( y[ 0 ] - 5 ) < 0.01, `begins ${ y[ 0 ] }` );
	assert.ok( heightAt( tracks[ 0 ], 0 ) - 5 > 6, `over the street ${ heightAt( tracks[ 0 ], 0 ) - 5 }` );
	for ( let i = 1; i < y.length; i ++ ) assert.ok( Math.abs( y[ i ] - y[ i - 1 ] ) <= 0.041 * ( line[ i ][ 0 ] - line[ i - 1 ][ 0 ] ) + 0.01, `${ i }: ${ y[ i ] - y[ i - 1 ] }` );

} );

test( 'a short one that can\'t clear a street is laid across it instead', () => {

	const { tracks, flat } = railHeights( [ { line: [ [ - 20, 0 ], [ 20, 0 ] ], level: 1, met: [ true, true ] } ], { ground, roads: [ street ] } );
	assert.deepEqual( flat, [ 0 ] );
	assert.equal( tracks.length, 0 );

} );

test( 'one over a street in a cutting stays as high as its tracks', () => {

	const { tracks, flat } = railHeights( [ { line: [ [ - 20, 0 ], [ 20, 0 ] ], level: 1, met: [ true, true ] } ], { ground: x => ( Math.abs( x ) < 10 ? 0 : 6 ), roads: [ street ] } );
	assert.equal( flat.length, 0 );
	assert.ok( Math.abs( heightAt( tracks[ 0 ], 0 ) - 6 ) < 0.6, `${ heightAt( tracks[ 0 ], 0 ) }` );

} );

test( 'tracks side by side run level with each other', () => {

	const { tracks } = railHeights( [ 0, 4 ].map( y => ( { line: [ [ - 400, y ], [ 400, y ] ], level: 1, met: [ y > 0, false ] } ) ), { ground, roads: [ street ] } );
	for ( const x of [ - 200, 0, 200 ] ) assert.ok( Math.abs( heightAt( tracks[ 0 ], x ) - heightAt( tracks[ 1 ], x ) ) < 0.35, `${ x }: ${ heightAt( tracks[ 0 ], x ) } ${ heightAt( tracks[ 1 ], x ) }` );

} );

test( 'the Hell Gate Bridge\'s tracks are as high as they are, falling away to either side', () => {

	const entry = KNOWN_RAILS.find( k => k.own === 'hell-gate' ), cos = Math.cos( 40.7826 * Math.PI / 180 ), k = pinRails( entry, ( lat, lon ) => [ ( lon + 73.922 ) * 111320 * cos, ( lat - 40.7826 ) * 110574 ] );
	assert.ok( Math.abs( k.pin( 0, 0 ) - 43.6 ) < 0.01 );
	const off = k.pin( 700, - 700 );
	assert.ok( off > 30 && off < 38, `${ off }` );
	assert.equal( k.pin( 5000, 0 ), null );

} );

test( 'Second Narrows\' railway bridge has its rails where its model does, all along', () => {

	const entry = KNOWN_RAILS.find( k => k.own === 'second-narrows-rail' ), lat0 = 49.292782, lon0 = - 123.024588, cos = Math.cos( lat0 * Math.PI / 180 );
	const k = pinRails( entry, ( lat, lon ) => [ ( lon - lon0 ) * 111320 * cos, ( lat - lat0 ) * 111200 ] );
	assert.ok( Math.abs( k.pin( 0, 0 ) - 17 ) < 0.05 && Math.abs( k.pin( 6, 220 ) - 17 ) < 0.05 && Math.abs( k.pin( 18, 661 ) - 12.9 ) < 0.05 );
	for ( let y = 0, last = k.pin( 0, 0 ); y < 660; y += 10 ) { const h = k.pin( y * 18 / 661, y ); assert.ok( Math.abs( h - last ) < 0.4, `${ y } ${ h }` ); last = h; }
	assert.equal( k.pin( 0, - 60 ), null );

} );

// Two tracks along y = 0, 9 m up, over a street at x = 0 and a river from x = 200 to 300.
const at = e => ( e > 200 && e < 300 ? - 2 : 2 );
const over = () => ( { halls: [], tracks: [ 0, 4 ].map( y => [ [ - 3000, y * 10, 5000, y * 10 ], 1, 0, [ 110, 110 ] ] ) } );
const roads = [ [ [ 0, - 1000, 0, 1000 ], 12, 'major' ], [ [ - 3000, - 200, 5000, - 200 ], 8, 'residential' ] ], roadsNear = roadGrid( { roads } );
const wet = e => at( e ) < 0;

test( 'what stands under them keeps out of the street', () => {

	const plan = planOver( over(), at );
	assert.equal( plan.runs.length, 1, 'the two of them share it' );
	const kinds = baysOf( plan.runs[ 0 ], { crosses: ( e, n ) => roadsNear( e, n, 0.5 ), wet } ), kindAt = x => kinds[ plan.runs[ 0 ].findIndex( s => s.e > x && s.e < x + 10.1 ) - 1 ];
	assert.equal( kindAt( 0 ), 'span' );
	assert.equal( kindAt( 250 ), 'truss' );
	assert.equal( kindAt( - 150 ), 'span' );
	const made = buildOver( plan, at, { roadsNear } );
	assert.ok( made.posts.length > 10 );
	for ( const { e, n } of made.posts ) assert.ok( ! roadsNear( e, n, 0 ), `a pier in the street at ${ e.toFixed( 1 ) }, ${ n.toFixed( 1 ) }` );
	assert.ok( made.count.piers >= 1 );
	// (Every number of it is one.)
	made.group.traverse( m => { if ( m.geometry && ! m.isInstancedMesh ) for ( const v of m.geometry.attributes.position.array ) if ( ! Number.isFinite( v ) ) throw new Error( `${ m.name } isn't all numbers` ); } );

} );

test( 'where a landmark carries it, only its tracks are drawn', () => {

	const plan = planOver( { ...over(), carried: [ [ 1900, 0, 3100, 0 ] ] }, at ), made = buildOver( plan, at, { roadsNear } );
	assert.equal( made.count.trusses, 0 );
	assert.ok( made.posts.every( p => p.e < 185 || p.e > 315 ) );

} );

test( 'trains run along the long ones, and no pier stands on a track below', () => {

	const plan = planOver( over(), at ), [ lines ] = overTrains( plan );
	assert.equal( lines.tracks.length, 2 );
	assert.equal( overTrains( planOver( { halls: [], tracks: [ [ [ 0, 0, 1000, 0 ], 1, 0, [ 90, 90 ] ] ] }, at ) ), null );
	const own = trackTest( [ [ 1000, - 500, 1000, 500 ] ] );
	assert.ok( own( 101, 0 ) && ! own( 110, 0 ) );

} );
