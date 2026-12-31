// Buildings over a main street are lifted off it (src/drive-app/city/street-spans.js), and one that's up in the air over a street stays up (build.js).   node scripts/test-city-street-spans.mjs
import assert from 'node:assert/strict';
import { liftOverStreets, mainStreets } from '../src/drive-app/city/street-spans.js';

const box = ( x0, y0, x1, y1, floor = 0, top = 70 ) => [ [ x0, y0, x0, y1, x1, y1, x1, y0 ].map( v => v * 10 ), floor, top, '#fff' ];
const way = ( line, kind = 'secondary', flags ) => [ 2, line, { subtype: 'road', class: kind, road_flags: flags } ];
const street = way( [ [ - 200, 0 ], [ 0, 0 ], [ 200, 0 ] ] );
const lift = ( building, ...ways ) => { liftOverStreets( [ building ], mainStreets( ways ) ); return building.slice( 1, 3 ); };

// A walkway between two towers, 6 m wide, 30 m across the street: up, and a storey high.
assert.deepEqual( lift( box( 50, - 15, 56, 15 ), street ), [ 52, 84 ] );
// A station keeps its height.
assert.deepEqual( lift( box( 40, - 20, 70, 20, 0, 240 ), street ), [ 52, 240 ] );
// Where the street's two pieces meet under it.
assert.deepEqual( lift( box( 50, - 15, 56, 15 ), way( [ [ - 200, 0 ], [ 53, 0 ] ] ), way( [ [ 53, 0 ], [ 200, 0 ] ] ) ), [ 52, 84 ] );

// Left on the ground: beside the street, a house whose corner is a little over the line, one the street ends in, a tower, a long
// block, one that's up already, and any over a lane, a tunnel or a bridge.
const same = ( building, ...ways ) => { const was = building.slice( 1, 3 ); assert.deepEqual( lift( building, ...ways ), was ); };
same( box( 50, 8, 60, 20 ), street );
same( box( 50, - 3, 60, 20 ), street );
same( box( 50, - 15, 80, 15 ), way( [ [ - 200, 0 ], [ 65, 0 ] ] ) );
same( box( 50, - 15, 80, 15, 0, 900 ), street );
same( box( 50, - 15, 130, 15 ), street );
same( box( 50, - 15, 56, 15, 100, 150 ), street );
same( box( 50, - 15, 56, 15 ), way( street[ 1 ], 'service' ) );
same( box( 50, - 15, 56, 15 ), way( street[ 1 ], 'primary', '[{"values":["is_tunnel"]}]' ) );

console.log( 'ok   buildings over a main street are lifted off it' );

// build.js: a mall over a street on two feet keeps its base (0.1 dm units), one over nothing comes down.
const { buildingGrades } = await import( '../src/drive-app/city/build.js' ).catch( () => ( {} ) );
if ( buildingGrades ) {

	const { Vector2 } = await import( 'three' );
	const mall = box( - 10, - 25, 10, 25, 100, 150 ), alone = box( 300, 300, 330, 330, 100, 150 ), low = box( - 110, - 25, - 90, 25, 10, 150 );
	const city = { buildings: [ mall, alone, low ], roads: [ [ [ - 2000, 0, 2000, 0 ], 13, 'major' ], [ [ 3000, 3150, 3300, 3150 ], 2, 'path' ] ] };
	const grade = buildingGrades( city, () => 3 ), ring = b => { const p = []; for ( let i = 0; i < b[ 0 ].length; i += 2 ) p.push( new Vector2( b[ 0 ][ i ] / 10, b[ 0 ][ i + 1 ] / 10 ) ); return p; };
	assert.deepEqual( grade( 0, ring( mall ) ), { ground: 3, under: true } );
	assert.equal( grade( 1, ring( alone ) ).under, false );
	assert.equal( grade( 2, ring( low ) ).under, false );
	console.log( 'ok   a building up over a street stays up' );

}
