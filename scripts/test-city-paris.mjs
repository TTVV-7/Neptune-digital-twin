// Paris in City Drive: its landmarks' places and models (icon-places.js), where a drive to see one begins, and the
// Seine's walls (shore.js, build.js's groundHeight).
// node --test scripts/test-city-paris.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { groundHeight } from '../src/drive-app/city/build.js';
import { ICON_PLACES, atStart, iconsIn, inView, partOf, standOf, throughArch, viewOf } from '../src/drive-app/city/icon-places.js';
import { shoreline, toTheWall } from '../src/drive-app/city/shore.js';

const PARIS = [ 'notre-dame', 'sacre-coeur', 'opera-garnier', 'louvre-pyramid', 'vendome-column', 'luxor-obelisk', 'july-column', 'paris-pantheon', 'invalides-dome', 'madeleine', 'grand-palais' ];
const icon = id => ICON_PLACES.find( i => i.id === id );

test( 'each of Paris\'s landmarks has its model, light enough to load', () => {

	for ( const id of PARIS ) {

		const file = fileURLToPath( new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url ) );
		assert.ok( icon( id ), id );
		assert.ok( existsSync( file ), file );
		assert.ok( statSync( file ).size < 500_000, `${ id }: ${ statSync( file ).size }` );

	}

} );

test( 'a landmark replaces its own buildings and no palace beside it', () => {

	// (The Madeleine's porch, mapped as a building of its own at its front.)
	assert.ok( partOf( icon( 'madeleine' ), - 31.2, - 54.5, 127 ) );
	assert.ok( ! partOf( icon( 'madeleine' ), 60, 60, 400 ) );
	// The Louvre is round its pyramid, its middle right by it: far too big to be part of it.
	assert.ok( partOf( icon( 'louvre-pyramid' ), 0, 0, 1200 ) );
	assert.ok( ! partOf( icon( 'louvre-pyramid' ), 0, 0, 70000 ) );
	const ring = [ - 500, - 500, 500, - 500, 500, 500, - 500, 500 ], { lat, lon } = icon( 'louvre-pyramid' );
	const { landmarks, replaced } = iconsIn( { origin: [ lat, lon ], size: [ 4000, 4000 ], buildings: [ [ ring, 0, 200 ], [ ring.map( v => v / 5 ), 0, 200 ] ] } );
	assert.ok( landmarks.some( l => l.id === 'louvre-pyramid' ) );
	assert.deepEqual( [ ...replaced ], [ 1 ] );

} );

test( 'a drive to see one begins where its best-known view is, facing it', () => {

	// Due east of one that faces east, looking back at it: west.
	assert.deepEqual( standOf( { heading: 90, stand: [ 100, 0 ] }, 10, 20 ), { d: - 1, at: [ 110, 20 ], heading: - 90 } );
	assert.equal( standOf( { heading: 90 }, 0, 0 ), null );
	for ( const { id, heading, stand, size } of ICON_PLACES.filter( i => i.stand ) ) {

		const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 );
		const [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
		const east = tx * Math.sin( a ) + tz * Math.cos( a ), north = tx * Math.cos( a ) - tz * Math.sin( a );
		const toward = Math.atan2( east - e, north - n ) * 180 / Math.PI;
		assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
		// (Far enough off to see all of it: a small gate from nearer than a palace, a hotel in a row from down its own street.)
		assert.ok( Math.hypot( e, n ) >= Math.min( 40, Math.max( ...size ?? [ 60 ] ) * 2 ), id );

	}

} );

test( 'no tree stands in the way of a view that is kept open', () => {

	const from = { heading: 90, stand: [ 200, 0 ], open: 20 }, landmarks = [ { view: viewOf( from, 10, 20 ) } ];
	assert.deepEqual( landmarks[ 0 ].view, [ 210, 20, 10, 20, 20 ] );
	assert.ok( inView( landmarks, 100, 35 ) && inView( landmarks, 100, 5 ) );
	assert.ok( ! inView( landmarks, 100, 45 ) && ! inView( landmarks, 0, 20 ) && ! inView( landmarks, 230, 20 ) );
	assert.equal( viewOf( { heading: 90, stand: [ 200, 0 ] }, 10, 20 ), null );
	// (No lamp post right before the car there, or behind it, where it's looked at from.)
	assert.ok( atStart( landmarks, 200, 21 ) && atStart( landmarks, 217, 20 ) && ! atStart( landmarks, 200, 25 ) && ! atStart( landmarks, 150, 20 ) );
	assert.ok( ! inView( undefined, 0, 0 ) && ! inView( [ {} ], 0, 0 ) );

} );

// A city 5 m over a river that runs north down the middle, its west bank's line 4 m short of the river's first points.
function banks( walled ) {

	const columns = 21, rows = 21, spacing = 10, kinds = new Uint8Array( columns * rows ), heights = new Float32Array( columns * rows ), shores = [];
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const i = r * columns + c, wet = c >= 8 && c <= 12;
		kinds[ i ] = wet ? 1 : 0; heights[ i ] = wet ? - 3 : 5;
		if ( c === 7 ) shores.push( i, 600 ); else if ( c === 8 ) shores.push( i, 400 );

	}

	return { columns, rows, spacing, west: - 100, north: 100, kinds, heights, shores, walled };

}

test( 'the city is level to the river\'s wall, and the wall goes straight down', () => {

	const ground = banks( true );
	assert.equal( toTheWall( ground )[ 10 * 21 + 8 ], 5 );
	assert.equal( toTheWall( ground )[ 10 * 21 + 10 ], - 3, 'its middle is as deep as it was' );
	for ( const e of [ - 60, - 30, - 26, - 24.5 ] ) assert.ok( Math.abs( groundHeight( ground, e, 3 ) - 5 ) < 1e-4, `at ${ e }: ${ groundHeight( ground, e, 3 ) }` );
	for ( const e of [ - 23, - 21, - 10, 0 ] ) assert.ok( groundHeight( ground, e, 3 ) <= - 0.7, `in the river at ${ e }: ${ groundHeight( ground, e, 3 ) }` );
	// One with no walls still runs down into its water.
	assert.ok( groundHeight( banks( false ), - 26, 3 ) < 3 );
	const shore = shoreline( ground, 0, () => ( { r: 1, g: 1, b: 1 } ) );
	for ( let r = 0; r < 20; r ++ ) for ( let c = 0; c < 20; c ++ ) shore.mixed( r, c );
	assert.equal( shore.walls.length, shore.position.length / 3 );
	assert.ok( shore.walls.includes( 1 ) && shore.walls.includes( 0 ), 'its stone is told from the ground' );
	const line = [];
	for ( let i = 0; i < shore.position.length; i += 3 ) if ( Math.abs( - shore.position[ i ] + 24 ) < 0.2 ) line.push( shore.position[ i + 1 ] );
	assert.ok( Math.abs( Math.max( ...line ) - 5 ) < 1e-4 && Math.min( ...line ) < - 2, `from ${ Math.max( ...line ) } to ${ Math.min( ...line ) }` );

} );

test( 'a harbour city is level to its quays, but not by its beaches or a high bank', () => {

	const quays = change => { const ground = { ...banks( false ), quays: true }; ground.heights = ground.heights.map( v => v === 5 ? 4 : v ); change?.( ground ); return ground; };
	const plain = quays();
	assert.equal( toTheWall( plain )[ 10 * 21 + 8 ], 4 );
	for ( const e of [ - 60, - 30, - 26, - 24.5 ] ) assert.ok( Math.abs( groundHeight( plain, e, 3 ) - 4 ) < 1e-4, `at ${ e }: ${ groundHeight( plain, e, 3 ) }` );
	assert.ok( groundHeight( plain, - 21, 3 ) <= - 0.7 );
	assert.equal( toTheWall( quays( g => { g.kinds = g.kinds.map( k => k || 2 ); } ) )[ 10 * 21 + 8 ], 4, 'a park' );
	for ( const [ what, change ] of [ [ 'a beach', g => { g.kinds = g.kinds.map( k => k || 3 ); } ], [ 'a bank', g => { g.heights = g.heights.map( v => v > 0 ? 9 : v ); } ] ] ) {

		const ground = quays( change );
		assert.equal( toTheWall( ground )[ 10 * 21 + 8 ], - 3, what );
		for ( const e of [ - 60, - 28, - 22, 0 ] ) assert.equal( groundHeight( ground, e, 3 ), groundHeight( { ...ground, quays: false }, e, 3 ), what );

	}

} );

test( 'a path through an arch stays on the ground, and one that dives under a square goes down', () => {

	const arch = ICON_PLACES.find( i => i.id === 'arc-du-carrousel' ), a = arch.heading * Math.PI / 180;
	const own = ( x, z ) => [ x * Math.sin( a ) + z * Math.cos( a ), x * Math.cos( a ) - z * Math.sin( a ) ];
	for ( const z of [ - 6, 0, 6 ] ) assert.ok( throughArch( arch, [ own( - 5, z ), own( 5, z ) ] ), `the arch at ${ z }` );
	assert.ok( ! throughArch( arch, [ own( - 5, 0 ), own( 60, 0 ) ] ) );
	assert.ok( ! throughArch( { id: 'one with no box of its own' }, [ [ 0, 0 ], [ 1, 1 ] ] ) );

} );
