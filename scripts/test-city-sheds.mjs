// City Drive's train sheds (sheds-plan.js, sheds.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cutOff, levelSheds, outlineOf, planShed } from '../src/drive-app/city/sheds-plan.js';
import { buildSheds, hallTest, railsBy } from '../src/drive-app/city/sheds.js';

const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ], track = ( y, x0 = - 400, x1 = 400 ) => [ [ x0, y ], [ x1, y ] ];
const area = ring => { let sum = 0; ring.forEach( ( q, i ) => { const p = ring[ ( i + 1 ) % ring.length ]; sum += q[ 0 ] * p[ 1 ] - p[ 0 ] * q[ 1 ]; } ); return Math.abs( sum / 2 ); };

test( 'tracks through a station: a roof over them on columns between them, nothing left of the block', () => {

	const plan = planShed( box( - 100, - 25, 100, 25 ), [ - 18, - 13, - 2.5, 2.5, 13, 18 ].map( y => track( y ) ) );
	assert.ok( plan.vault && plan.solids.length === 0 );
	assert.ok( Math.abs( plan.left + plan.right - 50 ) < 4 );
	for ( const off of plan.lines.slice( 1, - 1 ) ) for ( const [ a, b ] of plan.tracks ) assert.ok( off < a - 2 || off > b + 2 );
	assert.ok( Math.abs( area( outlineOf( plan ) ) - 200 * 50 ) < 1500 );

} );

test( 'a terminus keeps the hall across its tracks\' end, and the wing along their side', () => {

	const plan = planShed( box( - 100, - 60, 140, 22 ), [ - 13, - 3, 3, 13 ].map( y => track( y, - 400, 90 ) ) );
	assert.ok( plan );
	assert.equal( plan.solids.length, 2 );
	const all = plan.solids.reduce( ( sum, ring ) => sum + area( ring ), 0 );
	assert.ok( all > 9000 && all < 13500, `${ all }` );
	assert.ok( plan.walls.filter( Boolean ).length === 1 );

} );

test( 'a building beside the tracks, or one with a siding through its corner, stays one', () => {

	assert.equal( planShed( box( - 50, 5, 50, 40 ), [ track( 0 ) ] ), null );
	assert.equal( planShed( box( - 50, - 60, 50, 60 ), [ track( - 55 ) ] ), null );

} );

test( 'one on a curve bends with it', () => {

	const arc = ( r, back ) => { const list = Array.from( { length: 41 }, ( _, i ) => { const t = - 0.35 + i / 40 * 0.7; return [ Math.sin( t ) * r, Math.cos( t ) * r ]; } ); return back ? list.reverse() : list; };
	const plan = planShed( [ ...arc( 320 ), ...arc( 280, true ) ], [ arc( 288 ), arc( 300 ), arc( 312 ) ] );
	assert.ok( plan );
	for ( const [ x, y ] of plan.spots ) assert.ok( Math.abs( Math.hypot( x, y ) - 300 ) < 2, `${ Math.hypot( x, y ) }` );
	assert.ok( plan.spots.length > 20 );

} );

test( 'drawn, arched and flat, with no column on a track and the trains\' way through its ends clear', () => {

	for ( const shape of [ '', 'flat' ] ) for ( const style of [ 'britain', 'europe', 'japan', 'america' ] ) {

		const plan = planShed( box( - 100, - 25, 100, 25 ), [ - 13, - 3, 3, 13 ].map( y => track( y ) ), { shape } );
		assert.equal( plan.vault, shape !== 'flat' );
		const { group, solid, count } = buildSheds( { list: [ { ...plan, style, y: 10 } ] } );
		assert.ok( solid && count === 1 && group.children.length >= 2 );
		for ( const { geometry } of solid.children ) { const p = geometry.attributes.position; for ( let i = 0; i < p.count; i ++ ) { assert.ok( Number.isFinite( p.getX( i ) + p.getY( i ) + p.getZ( i ) ) ); if ( p.getY( i ) < 15 ) for ( const y of [ - 13, - 3, 3, 13 ] ) assert.ok( Math.abs( p.getZ( i ) - y ) > 1.55, `${ p.getZ( i ) }` ); } }

	}

} );

test( 'an outline cut by a line', () => assert.ok( Math.abs( area( cutOff( box( 0, 0, 10, 10 ), 4, 0, 1, 0 ) ) - 60 ) < 1e-6 ) );

test( 'the ground under a station is level, and as it was away from it', () => {

	const columns = 41, spacing = 10, half = 200, heights = Float32Array.from( { length: columns * columns }, ( _, i ) => 10 + i % 7 );
	const was = heights.slice(), at = ( x, y ) => Math.round( ( half - y ) / spacing ) * columns + Math.round( ( x + half ) / spacing );
	assert.equal( levelSheds( [ box( - 80, - 20, 80, 0 ), box( - 80, 2, 80, 25 ) ], { heights, columns, rows: columns, spacing, half } ), 1 );
	for ( const [ x, y ] of [ [ - 70, - 10 ], [ 0, 10 ], [ 70, 20 ] ] ) assert.equal( heights[ at( x, y ) ], heights[ at( 0, 0 ) ] );
	assert.equal( heights[ at( 0, 150 ) ], was[ at( 0, 150 ) ] );

} );

test( 'a raised one stands on arches up to its rails, open where a street goes through', () => {

	const plan = planShed( box( - 100, - 20, 100, 20 ), [ - 14, - 2, 2, 14 ].map( y => track( y ) ) ), rails = { tracks: [ { points: Array.from( { length: 60 }, ( _, i ) => ( { e: - 150 + i * 5, n: 2, h: 9.4 } ) ) } ] };
	const one = { ...plan, style: 'europe', raised: true, open: [ [ 3 ], [ 3 ], [], [] ], y: 2 };
	assert.equal( railsBy( one, rails ), 9.4 );
	// (Not up to a line high over a station that's on the ground, nor by a track that dips under the rest.)
	assert.equal( railsBy( one, { tracks: [ { points: rails.tracks[ 0 ].points.map( p => ( { ...p, h: 19 } ) ) } ] } ), null );
	assert.equal( railsBy( one, { tracks: [ ...rails.tracks, ...rails.tracks, { points: rails.tracks[ 0 ].points.map( p => ( { ...p, h: 4 } ) ) } ] } ), 9.4 );
	const spread = ( shed, given ) => { let low = Infinity, high = - Infinity, sum = 0; for ( const { geometry } of buildSheds( { list: [ shed ] }, { rails: given } ).solid.children ) { const p = geometry.attributes.position.array; for ( let i = 1; i < p.length; i += 3 ) { assert.ok( Number.isFinite( p[ i ] ) ); low = Math.min( low, p[ i ] ); high = Math.max( high, p[ i ] ); } sum += p.length; } return { low, high, sum }; };
	const up = spread( one, rails ), shut = spread( { ...one, open: [ [], [], [], [] ] }, rails ), down = spread( { ...one, raised: false }, rails );
	assert.ok( up.low < 2 && up.low > - 1 && up.high > 18 );
	assert.ok( Math.abs( up.high - down.high - 7.4 ) < 0.01 );
	assert.ok( up.sum < shut.sum );
	const inHall = hallTest( { list: [ one ] }, rails );
	assert.ok( inHall( 0, 0 ) && ! inHall( 0, 60 ) && ! inHall( 200, 0 ) );

} );
