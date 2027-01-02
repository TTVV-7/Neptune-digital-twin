import assert from 'node:assert/strict';
import test from 'node:test';
import { balloonAt, planAloft, ROUND } from '../src/drive-app/city/aloft-plan.js';
import { aloftShapes, buildAloft } from '../src/drive-app/city/aloft.js';
import { seaDistance } from '../src/drive-app/city/shore.js';

const names = [ 'land', 'sea', 'green', 'sand', 'crop' ], columns = 101, rows = 101, spacing = 25;
const groundOf = ( kind, high = () => 3 ) => ( { kinds: Uint8Array.from( { length: columns * rows }, ( _, i ) => kind( i % columns, Math.floor( i / columns ) ) ), heights: Float32Array.from( { length: columns * rows }, ( _, i ) => high( i % columns, Math.floor( i / columns ) ) ), kinds_names: names, columns, rows, spacing, west: - 1250, north: 1250 } );

test( 'balloons over open country and where they\'re known for them, none over a town or an airfield', () => {

	const fields = groundOf( () => 4 ), town = groundOf( () => 0 );
	assert.equal( planAloft( fields, { lat: 49.1, lon: - 122.5 } ).balloons.length, 4 );
	assert.equal( planAloft( fields, { lat: 49.1, lon: - 122.5, flying: true } ).balloons.length, 0 );
	assert.equal( planAloft( fields, { lat: 49.1, lon: - 122.5, buildings: 9000 } ).balloons.length, 0 );
	assert.equal( planAloft( town, { lat: 49.28, lon: - 123.1, buildings: 9000 } ).balloons.length, 0 );
	assert.ok( planAloft( town, { lat: 38.643, lon: 34.83, buildings: 2000 } ).balloons.length > 20 );

} );

test( 'paragliders by steep hills, kites on the sand', () => {

	const { gliders } = planAloft( groundOf( () => 2, c => c * 9 ), { lat: 49.3, lon: - 123 } );
	assert.ok( gliders.length === 4 && gliders.every( g => g.up > 900 && g.at[ 0 ] > 900 ) );
	const beach = groundOf( c => c < 50 ? 1 : c < 53 ? 3 : 0 ), { kites } = planAloft( beach, { sea: seaDistance( beach ), lat: 34, lon: - 118.5 } );
	assert.ok( kites.length > 3 && kites.every( ( { at: [ e ] } ) => e > - 5 && e < 80 ), JSON.stringify( kites ) );

} );

test( 'a balloon goes with the wind and comes back in, never popping up close by', () => {

	const one = { at: [ 300, - 500 ], seed: 0.4 };
	let last = balloonAt( one, [ 2, 1 ], 0 );
	for ( let t = 1; t < 6000; t ++ ) {

		const now = balloonAt( one, [ 2, 1 ], t );
		assert.ok( Math.hypot( now[ 0 ], now[ 1 ] ) < ROUND + 1 );
		if ( Math.hypot( now[ 0 ] - last[ 0 ], now[ 1 ] - last[ 1 ] ) > 5 ) assert.ok( now[ 2 ] < 0.1 && last[ 2 ] < 0.1 );
		last = now;

	}

} );

test( 'light to draw, and nothing\'s up on a bad day', () => {

	for ( const [ name, { near } ] of Object.entries( aloftShapes() ) ) assert.ok( near.attributes.position.count / 3 < 900, `${ name } ${ near.attributes.position.count / 3 }` );
	const made = buildAloft( planAloft( groundOf( () => 4 ), { lat: 49.1, lon: - 122.5 } ), () => 3 );
	made.update( 0.016, { x: 0, y: 2, z: 0 } );
	assert.ok( made.group.visible && made.group.children.every( m => m.visible && m.position.y > 35 && Number.isFinite( m.position.x ) ) );
	made.update( 0.016, { x: 0, y: 2, z: 0 }, { calm: false } );
	assert.ok( ! made.group.visible );
	assert.equal( buildAloft( { balloons: [], gliders: [], kites: [] }, () => 0 ), null );

} );
