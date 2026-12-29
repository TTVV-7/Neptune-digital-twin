// Where a raised road joins a wider one (src/drive-app/city/deck-mouths.js), and the sidewalks' ends and scraps at the
// same kind of junction (pavement.js).   node scripts/test-city-deck-mouths.mjs
import assert from 'node:assert/strict';
import { levelEnds, levelJoints, levelMouths } from '../src/drive-app/city/deck-mouths.js';
import { islandHalves, planCrossings, strandedTest, streetField } from '../src/drive-app/city/pavement.js';

const dm = pts => pts.flatMap( p => p.map( v => Math.round( v * 10 ) ) );
const at = ( road, d ) => { const [ line, , , heights ] = road; for ( let i = 1, from = 0; i < heights.length; i ++ ) { const long = Math.hypot( line[ i * 2 ] - line[ i * 2 - 2 ], line[ i * 2 + 1 ] - line[ i * 2 - 1 ] ) / 10; if ( d <= from + long ) return ( heights[ i - 1 ] + ( heights[ i ] - heights[ i - 1 ] ) * ( d - from ) / long ) / 10; from += long; } return heights.at( - 1 ) / 10; };
const highway = () => [ dm( [ [ - 200, 0 ], [ 200, 0 ] ] ), 16, 'major', [ 100, 100 ], [], 0, 0, 1 ];

// A slip road that leaves a level highway at a slant and falls 1 in 12 from its middle line: level till it's clear of it.
{

	const slip = [ dm( [ [ 0, 0 ], [ 90, 30 ], [ 180, 60 ] ] ), 7, 'minor', [ 100, 20, 20 ], [], 0, 0, 2 ], roads = [ highway(), slip ];
	assert.equal( levelMouths( roads, { ground: () => 0 } ), 1 );
	assert.deepEqual( roads[ 0 ], highway(), 'the wider one stays' );
	for ( let d = 0; d <= 25; d += 2 ) assert.ok( Math.abs( at( slip, d ) - 10 ) < 0.11, `level at ${ d }: ${ at( slip, d ) }` );
	for ( let d = 0; d < 180; d ++ ) assert.ok( Math.abs( at( slip, d + 1 ) - at( slip, d ) ) < 0.2, `no step at ${ d }` );
	assert.equal( slip[ 3 ].at( - 1 ), 20 );
	assert.equal( slip[ 0 ].length, slip[ 3 ].length * 2 );

}

// Mapped in two pieces, the first all within the highway: the second eases off.
{

	const a = [ dm( [ [ 0, 0 ], [ 15, 5 ] ] ), 7, 'minor', [ 100, 88 ], [], 0, 0, 2 ], b = [ dm( [ [ 15, 5 ], [ 90, 30 ] ] ), 7, 'minor', [ 88, 20 ], [], 0, 0, 2 ];
	levelMouths( [ highway(), a, b ], { ground: () => 0 } );
	assert.equal( a[ 3 ].at( - 1 ), 100 );
	assert.equal( b[ 3 ][ 0 ], 100, 'both pieces as high where they meet' );
	assert.equal( b[ 3 ].at( - 1 ), 20 );

}

// A quay that climbs to a bridge it crosses, all of it raised: level for as far as the bridge is wide, then down as before. The bridge stays.
{

	const bridge = [ [ dm( [ [ 0, - 80 ], [ 0, 0 ] ] ), 11, 'major', [ 93, 93 ], [], 0, 0, 0 ], [ dm( [ [ 0, 0 ], [ 0, 80 ] ] ), 11, 'major', [ 93, 93 ], [], 0, 0, 0 ] ];
	const quay = [ dm( [ [ 120, 0 ], [ 30, 0 ], [ 0, 0 ] ] ), 12, 'major', [ 50, 60, 93 ], [], 0, 0, 0 ], roads = [ ...bridge, quay ], was = structuredClone( bridge );
	assert.equal( levelJoints( roads, {} ), 1 );
	assert.deepEqual( bridge, was );
	for ( let d = 115; d <= 120; d ++ ) assert.ok( Math.abs( at( quay, d ) - 9.3 ) < 0.06, `level at ${ d }: ${ at( quay, d ) }` );
	for ( let d = 0; d < 119; d ++ ) assert.ok( Math.abs( at( quay, d + 1 ) - at( quay, d ) ) < 0.2, `no step at ${ d }` );
	assert.equal( quay[ 3 ][ 0 ], 50 );
	assert.equal( levelJoints( roads, {} ), 0, 'once is enough' );

}

// A street on the ground that meets the end of a bridge: raised as far as it needs, the rest of it on its own.
{

	const street = [ dm( [ [ 0, 0 ], [ 0, 120 ] ] ), 9, 'minor', null ], roads = [ [ dm( [ [ - 200, 0 ], [ 200, 0 ] ] ), 16, 'major', [ 10, 10 ], [], 0, 0, 1 ], street ], begun = [];
	levelMouths( roads, { ground: () => 0, split: ( id, line ) => roads.push( [ line, ...roads[ id ].slice( 1 ) ] ), follow: ( from, line ) => begun.push( line ) } );
	assert.equal( roads.length, 3 );
	assert.equal( roads[ 1 ][ 3 ][ 0 ], 10 );
	assert.equal( roads[ 1 ][ 3 ].at( - 1 ), 0 );
	assert.equal( roads[ 2 ][ 3 ], null );
	assert.deepEqual( roads[ 2 ][ 0 ].slice( 0, 2 ), roads[ 1 ][ 0 ].slice( - 2 ) );
	assert.deepEqual( roads[ 2 ][ 0 ].slice( - 2 ), [ 0, 1200 ] );
	assert.equal( begun.length, 2, 'its lanes are told of both parts' );

}

// One that passes over the other, a named bridge, and two that agree already are left alone.
for ( const [ heights, still ] of [ [ [ 160, 160 ], [] ], [ [ 100, 20 ], [ 1 ] ], [ [ 100, 100 ], [] ] ] ) {

	const roads = [ highway(), [ dm( [ [ 0, 0 ], [ 90, 30 ] ] ), 7, 'minor', heights, [], 0, 0, 2 ] ], was = JSON.stringify( roads );
	assert.equal( levelMouths( roads, { ground: () => 0, still: new Set( still ) } ), 0 );
	assert.equal( JSON.stringify( roads ), was );

}

console.log( 'ok   raised roads are level with the wider ones they join' );

// A bridge that comes down to a street whose ground has been evened out since.
{

	const bridge = [ dm( [ [ 0, 0 ], [ 100, 0 ] ] ), 9, 'minor', [ 50, 50 ], [], 0, 0 ], roads = [ bridge, [ dm( [ [ 100, 0 ], [ 200, 0 ] ] ), 9, 'minor', null ] ];
	assert.equal( levelEnds( roads, { ground: () => 4.2 } ), 1 );
	assert.deepEqual( [ bridge[ 3 ][ 0 ], bridge[ 3 ].at( - 1 ) ], [ 50, 42 ] );
	assert.equal( levelEnds( roads, { ground: () => 4.2 } ), 0 );

}

console.log( 'ok   and with the streets they come down to' );

// A narrow island between two streets: its paving is measured from the street on each side, to its middle.
{

	const street = ( road, ay, uy ) => ( { road, run: 0, ax: 0, ay, ux: 0, uy, long: 100, half: 4 } ), a = { ...street( 0, 0, 1 ), ax: - 6 }, b = { ...street( 1, 100, - 1 ), ax: 6 };
	const edgeOf = ( s, x ) => Math.abs( x - s.ax ) - s.half, spot = ( x, y ) => [ x, y, Math.min( edgeOf( a, x ), edgeOf( b, x ) ), y, 0 ];
	const ring = [ spot( - 0.6, 10 ), spot( 0.4, 10 ), spot( 0.4, 11 ), spot( - 0.6, 11 ) ], halves = islandHalves( ring, a, [ a, b, b, a ], edgeOf );
	const wide = half => Math.max( ...half.map( p => p[ 0 ] ) ) - Math.min( ...half.map( p => p[ 0 ] ) );
	assert.ok( Math.abs( wide( halves[ 0 ] ) - 0.6 ) < 1e-6 && Math.abs( wide( halves[ 1 ] ) - 0.4 ) < 1e-6 );
	for ( const half of halves ) assert.ok( Math.abs( Math.max( ...half.map( p => p[ 2 ] ) ) - 2 ) < 1e-6 );
	assert.ok( halves[ 1 ].every( p => Math.abs( p[ 3 ] - ( 100 - p[ 1 ] ) ) < 1e-6 ), "along its own street's way" );
	// (One street, or two that cross: as it was.)
	assert.equal( islandHalves( ring, a, [ a, a, null, a ], edgeOf ), null );
	assert.equal( islandHalves( ring, a, [ a, { ...b, ux: 1, uy: 0 } ], edgeOf ), null );

}

console.log( "ok   an island's paving is laid from both its kerbs" );

{

	// (The grid's corner at 3, -2, in a square's own numbers: 10 past its edge each way, 22 a row.)
	const stranded = strandedTest( Object.assign( () => false, { scraps: { cell: 1, over: 10, wide: 22, spots: new Set( [ 13 * 22 + 8 ] ) } } ) );
	assert.ok( stranded( 3, - 2 ) && stranded( 3.8, - 2.6 ) );
	assert.ok( ! stranded( 5, - 2 ) && ! stranded( 3, 0 ) );
	for ( const none of [ null, () => true, Object.assign( () => true, { scraps: null } ) ] ) assert.equal( strandedTest( none )( 3, - 2 ), false );

}

console.log( 'ok   nothing is stood on a strip between streets that\'s laid as roadway' );

{

	// (The two halves of an avenue, 11 m wide each and 9 m apart: one roadway, 20 m from kerb to kerb. Each has a crosswalk of the map's own, 6 m apart.)
	const roads = apart => [ [ [ 0, -1000, 0, 1000 ], 11, 'minor' ], [ [ apart, -1000, apart, 1000 ], 11, 'minor' ] ];
	const crosswalks = apart => [ [ -60, 0, 60, 0 ], [ apart - 60, 60, apart + 60, 60 ] ];
	const plan = apart => { const list = roads( apart ); return planCrossings( { origin: [ 50, 8 ], roads: list, crosswalks: crosswalks( apart ) }, streetField( list, () => 0 ), { town: null, sample: () => 0 } ).crossings.filter( c => c[ 5 ] !== 3 ); };
	const one = plan( 90 );
	// (The other half's lane lines stop for it.)
	const list = roads( 90 ), { on, crossings } = planCrossings( { origin: [ 50, 8 ], roads: list, crosswalks: [ [ -60, 0, 60, 0 ] ] }, streetField( list, () => 0 ), { town: null, sample: () => 0 } );
	assert.ok( crossings.length === 1 && on( 1 ).length === 1 && Math.abs( on( 1 )[ 0 ] - 100 ) < 0.5 );
	assert.equal( one.length, 1 );
	assert.ok( Math.abs( one[ 0 ][ 3 ] - 200 ) <= 10 && Math.abs( one[ 0 ][ 0 ] - 45 ) <= 5, 'from kerb to kerb' );
	// (With an island between them, each its own.)
	const two = plan( 180 );
	assert.deepEqual( two.map( c => [ c[ 0 ], c[ 3 ], c[ 4 ] ] ), [ [ 0, 110, 0 ], [ 180, 110, 0 ] ] );

}

console.log( 'ok   a crosswalk goes over the whole of a wide avenue' );
