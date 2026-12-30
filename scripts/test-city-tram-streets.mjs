// Streetcar tracks that the map has at a street's edge or just past its kerb: paved with the street, the kerb and the
// sidewalk further out, and nothing standing on them (src/drive-app/city/pavement.js, build.js).   node scripts/test-city-tram-streets.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { strandedTest, streetField } from '../src/drive-app/city/pavement.js';
import { roadGrid } from '../src/drive-app/city/build.js';

// A street 10 m wide going north, and a track beside it all along, `out` m past its kerb.
const street = () => [ [ [ 0, - 1000, 0, 1000 ], 10, 'minor' ] ];
const track = out => [ [ 50 + out * 10, - 1000, 50 + out * 10, 1000 ] ];
const edge = ( trams, x, y = 0 ) => streetField( street(), () => 0, trams ).near( x, y )?.edge ?? Infinity;

assert.ok( edge( [], 5.3 ) > 0.2, 'sidewalk without a track' );
assert.ok( edge( track( 0.3 ), 5.3 ) < - 1, 'roadway on the track' );
assert.ok( edge( track( 0.3 ), 6.5 ) < 0, 'and under its outer rail' );
assert.ok( edge( track( 0.3 ), 7.2 ) > 0.3 && edge( track( 0.3 ), 7.2 ) < 0.6, 'the kerb just past it' );
assert.ok( Math.abs( edge( track( 0.3 ), - 5.3 ) - edge( [], - 5.3 ) ) < 1e-9, 'the other side stays' );
console.log( 'ok   a track at the kerb lies in the street, with the kerb outside it' );

assert.equal( edge( track( 6 ), 8 ), edge( [], 8 ) );
assert.equal( edge( track( - 5 ), 5.5 ), edge( [], 5.5 ) );
console.log( 'ok   a track of its own, or in the middle of the street, changes nothing' );

const on = roadGrid( { roads: street(), trams: track( 0.3 ) } ), bare = roadGrid( { roads: street() } );
assert.ok( on( 6.3, 0 ) && ! bare( 6.3, 0 ) && ! on( 8, 0 ) );
const stranded = strandedTest( Object.assign( () => true, { scraps: null, bed: e => Math.abs( e - 5.3 ) - 1.45 } ) );
assert.ok( stranded( 5.3, 0 ) && ! stranded( 8, 0 ) );
console.log( 'ok   nothing is stood on a track' );

// (Everything put down along the kerbs asks a grid that knows the tracks.)
for ( const file of [ 'street-things', 'outskirts' ] ) assert.match( readFileSync( new URL( `../src/drive-app/city/${ file }.js`, import.meta.url ), 'utf8' ), /roadGrid\( \{ roads: [\w.]+, trams: city\.trams \} \)/, file );
console.log( 'ok   nor by what\'s put along the kerbs' );
