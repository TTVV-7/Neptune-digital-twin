import assert from 'node:assert/strict';
import test from 'node:test';
import { planDitches } from '../src/drive-app/city/ditches-plan.js';
import { buildDitches, ditchSpots } from '../src/drive-app/city/ditches.js';

const water = ( name, line, more = {} ) => [ 2, line, { subtype: name === 'stream' ? 'stream' : 'canal', class: name, ...more } ];
const across = [ [ -100, 0 ], [ 100, 0 ] ];

test( 'ditches and drains go one way, creeks the other, and wider water is left alone', () => {

	const { ditches, creeks } = planDitches( [ water( 'ditch', across ), water( 'drain', [ [ 0, 0 ], [ 0, 50 ] ] ), water( 'stream', [ [ 0, 9 ], [ 90, 9 ] ] ), water( 'canal', across ) ], { half: 500 } );
	assert.equal( ditches.length, 2 );
	assert.equal( creeks.length, 1 );
	assert.equal( creeks[ 0 ][ 1 ], 2.6 );

} );

test( 'culverts, tunnels, dry ones and what is off the square are left out, and a twice-given piece is one', () => {

	const out = [ water( 'ditch', across, { level: -1 } ), water( 'ditch', across, { source_tags: '{"tunnel":"culvert"}' } ), water( 'drain', across, { is_intermittent: true } ), water( 'ditch', [ [ 600, 0 ], [ 700, 0 ] ] ) ];
	assert.deepEqual( planDitches( out, { half: 500 } ), { ditches: [], creeks: [] } );
	assert.equal( planDitches( [ water( 'ditch', across ), water( 'ditch', across ) ], { half: 500 } ).ditches.length, 1 );
	// (Cut where a landmark stands.)
	assert.equal( planDitches( [ water( 'ditch', across ) ], { half: 500, free: x => Math.abs( x ) > 10 } ).ditches.length, 2 );

} );

test( 'drawn between its banks, not under a road, with its reeds, and grass kept out', () => {

	const { ditches } = planDitches( [ water( 'ditch', across ) ], { half: 500 } );
	const made = buildDitches( ditches, () => 5, { roadsNear: e => Math.abs( e ) < 6 } );
	assert.ok( made.count.metres > 150 && made.count.metres < 195, String( made.count.metres ) );
	assert.ok( made.count.reeds > 10 );
	const water_ = made.group.children.filter( o => o.name === 'ditch-water' );
	for ( const mesh of water_ ) { mesh.geometry.computeBoundingBox(); assert.ok( mesh.geometry.boundingBox.max.y > 5 && mesh.geometry.boundingBox.max.y < 5.2 ); }
	made.update( { x: 5000, z: 0 } );
	assert.ok( water_.every( o => ! o.visible ) );
	assert.ok( ditchSpots( ditches ).length > 10 );
	assert.deepEqual( ditchSpots( undefined ), [] );

} );
