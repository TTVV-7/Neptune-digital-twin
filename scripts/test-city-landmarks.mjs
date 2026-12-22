// City Drive's landmarks stand in place as soon as they're built (landmarks.js), before any frame is
// drawn: a ride put down by a ray at that moment must land on the street, not on the raw model.
// node --test scripts/test-city-landmarks.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { buildLandmarks } from '../src/drive-app/city/landmarks.js';

test( 'a landmark\'s model is in place, at its size, before the first frame', () => {

	// As packed: a node that scales whole numbers down to metres (50 m tall).
	const model = new Group(), mesh = new Mesh( new BoxGeometry( 1000, 1250, 1000 ).translate( 0, 625, 0 ), new MeshBasicMaterial() );
	mesh.scale.setScalar( 0.04 );
	model.add( mesh );
	const city = { landmarks: [ { id: 'arc-de-triomphe', code: true, at: [ - 200, 40 ], heading: 116, size: [ 56, 56 ] } ] };
	const group = buildLandmarks( city, { 'arc-de-triomphe': model }, { at: () => 30 } );
	const down = ( east, north ) => new Raycaster( new Vector3( - east, 2000, north ), new Vector3( 0, - 1, 0 ) ).intersectObject( group, true )[ 0 ]?.point.y ?? null;
	assert.equal( down( - 16.6, - 1.5 ), null, 'nothing over the middle of the map' );
	assert.ok( Math.abs( down( - 200, 40 ) - 79.5 ) < 0.01, `its top is 50 m over its foot: ${ down( - 200, 40 ) }` );

} );
