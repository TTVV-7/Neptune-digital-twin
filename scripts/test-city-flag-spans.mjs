// Which stretch of a long way is a bridge or a tunnel, when only a piece of it is here (src/drive-app/city/flag-spans.js).   node scripts/test-city-flag-spans.mjs
import assert from 'node:assert/strict';
import { joinPieces, jointSpots, sharesOf } from '../src/drive-app/city/flag-spans.js';

// A railway 10 km long, due east, whose joints are at 0, 45, 50, 53 and 100% of it; the tiles here have it from 4 to 6 km.
const joint = ( id, at ) => ( { connector_id: id, at } );
const railway = { id: 'r', connectors: JSON.stringify( [ joint( 'a', 0 ), joint( 'c', 0.5 ), joint( 'b', 0.45 ), joint( 'd', 0.53 ), joint( 'e', 1 ) ] ) };
const side = ( id, x, at ) => [ 2, at ? [ [ x, 300 ], [ x, 0 ] ] : [ [ x, 0 ], [ x, 300 ] ], { connectors: JSON.stringify( [ joint( id, at ), joint( `${ id } far`, 1 - at ) ] ) } ];
const cut = ( [ x, y ] ) => y === 0 && ( x === 4000 || x === 6000 );
const here = [ [ 4000, 0 ], [ 4700, 0 ], [ 6000, 0 ] ], whole = [ [ 0, 0 ], [ 5000, 0 ], [ 10000, 0 ] ];
const close = ( a, b, by = 0.5 ) => assert.ok( Math.abs( a - b ) < by, `${ a } is not ${ b }` );

const two = jointSpots( [ side( 'b', 4500, 0 ), side( 'd', 5300, 1 ), [ 2, here, railway ] ], cut );
assert.deepEqual( two.get( 'b' ), [ 4500, 0 ] );
assert.deepEqual( two.get( 'd' ), [ 5300, 0 ] );
// (Where a tile stops isn't where the way starts.)
assert.ok( ! two.has( 'a' ) && ! two.has( 'e' ) );

const part = sharesOf( here, [ false, false ], railway, two );
close( part.from, 0.4, 0.001 ); close( part.to, 0.6, 0.001 );
close( part.at( 0.42 ), 200 ); close( part.at( 0.5 ), 1000 ); close( part.at( 0.6 ), 2000 );

// The whole of it, or from its own start on: one joint does.
close( sharesOf( whole, [ true, true ], railway, new Map() ).at( 0.42 ), 4200 );
const start = sharesOf( [ [ 0, 0 ], [ 6000, 0 ] ], [ true, false ], railway, new Map( [ [ 'b', [ 4500, 0 ] ] ] ) );
close( start.at( 0.3 ), 3000 ); close( start.to, 0.6, 0.001 ); assert.equal( start.from, 0 );

// Too little to go by: one joint, none, two a few metres apart, or joints that would have it shorter than what's here.
assert.equal( sharesOf( here, [ false, false ], railway, new Map( [ [ 'b', [ 4500, 0 ] ] ] ) ), null );
assert.equal( sharesOf( here, [ false, false ], {}, two ), null );
assert.equal( sharesOf( here, [ false, false ], railway, new Map( [ [ 'b', [ 4500, 0 ] ], [ 'c', [ 4508, 0 ] ] ] ) ), null );
assert.equal( sharesOf( here, [ false, false ], railway, new Map( [ [ 'b', [ 4500, 0 ] ], [ 'c', [ 4550, 0 ] ] ] ) ), null );
// (A joint that isn't on it is another's.)
assert.equal( sharesOf( here, [ false, false ], railway, new Map( [ [ 'b', [ 4500, 0 ] ], [ 'd', [ 5300, 40 ] ] ] ) ), null );

// Pieces of a way joined in any order; two that don't meet stay two.
assert.deepEqual( joinPieces( [ [ [ 20, 0 ], [ 30, 0 ] ], [ [ 0, 0 ], [ 10, 0 ] ], [ [ 10, 0 ], [ 20, 0 ] ] ] ).map( l => l.map( q => q[ 0 ] ) ), [ [ 0, 10, 20, 30 ] ] );
assert.equal( joinPieces( [ [ [ 0, 0 ], [ 10, 0 ] ], [ [ 50, 0 ], [ 60, 0 ] ] ] ).length, 2 );
// (A ring comes out whole, once.)
assert.equal( joinPieces( [ [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ] ], [ [ 10, 10 ], [ 0, 10 ], [ 0, 0 ] ] ] ).length, 1 );

console.log( 'ok   bridges and tunnels of a long way land where they are' );
