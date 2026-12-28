// People on the ski runs: node scripts/test-city-skiers.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSkiers, downhill, skier } from '../src/drive-app/city/skiers.js';

const at = ( e, n ) => 100 + n * 0.25;

test( 'a skier stands on their skis, as tall as one', () => {

	const g = skier();
	g.computeBoundingBox();
	assert.ok( g.boundingBox.min.y > - 0.02 && g.boundingBox.min.y < 0.05 );
	assert.ok( g.boundingBox.max.y > 1.5 && g.boundingBox.max.y < 1.8 );

} );
test( 'a run is gone down from its top, whichever way the map has it', () => {

	assert.equal( downhill( [ 0, 0, 0, 5000 ], 30, at ).steps[ 0 ].n, 500 );
	assert.equal( downhill( [ 0, 5000, 0, 0 ], 30, at ).steps[ 0 ].n, 500 );

} );
test( 'they go down, stay on the run, start again at the top and stop for a car', () => {

	const built = buildSkiers( [ [ [ 0, 0, 0, 6000 ], 34, 1 ] ], at ), one = built.folk[ 0 ], camera = { x: 0, y: 100, z: 300 };
	assert.ok( built.count > 5 );
	const before = one.d;
	for ( let i = 0; i < 20; i ++ ) built.update( camera, 0.05 );
	assert.ok( one.d > before || one.laps );
	for ( let i = 0; i < 2000; i ++ ) {

		built.update( camera, 0.05 );
		if ( i % 50 === 0 ) for ( let k = 0; k < built.group.children[ 0 ].count; k ++ ) { const x = built.group.children[ 0 ].instanceMatrix.array[ k * 16 + 12 ]; assert.ok( Math.abs( x ) < 17, `${ x }` ); }

	}
	assert.ok( one.laps > 0 );

} );
test( 'nobody skis on the flat', () => assert.equal( buildSkiers( [ [ [ 0, 0, 6000, 0 ], 34, 1 ] ], at ).count, 0 ) );
