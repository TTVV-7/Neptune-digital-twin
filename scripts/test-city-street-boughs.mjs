// Trees by a road: their low boughs are held up off the lanes.
import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry } from 'three';
import { Planting, heldUp, lowest } from '../src/drive-app/city/foliage.js';

assert.equal( heldUp( 5 ), 0, 'boughs already high stay' );
for ( const low of [ 0, 1, 2, 3, 4 ] ) assert.ok( Math.abs( low + heldUp( low ) * ( 1 - low / 13 ) - 4.6 ) < 0.02, `boughs at ${ low } m end up clear of a car` );

// An oak: a trunk, and boughs 8 m out that come down to 2 m.
const oak = new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( [ 0, 0, 0, 8, 2, 0, 0, 11, 0, - 8, 6, 0 ] ), 3 ) );
assert.equal( lowest( oak, 2 ), 2, 'the trunk doesn\'t count' );
const trees = new Planting( { kinds: { oak: { wide: 8, top: 11, mid: oak } } } );
assert.equal( trees.liftOf( { name: 'oak', x: 0, z: 0, scale: 1 } ), 0, 'nothing known of roads' );
trees.byRoad = ( x, z, r ) => 10 - x < r;
assert.equal( trees.liftOf( { name: 'oak', x: 0, z: 0, scale: 1 } ), 0, 'too far off to reach the road' );
assert.ok( trees.liftOf( { name: 'oak', x: 4, z: 0, scale: 1 } ) > 2.5, 'over the road: held up' );
console.log( 'ok city-street-boughs' );
