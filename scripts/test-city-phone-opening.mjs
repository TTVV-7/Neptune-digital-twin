// npm run test:city-phone-opening
// A place opened on a phone: its map, its streets and its buildings one at a time, each by a worker of its own
// that's let go before the next, so the phone never holds all three's leavings at once (square-maker.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial } from 'three';

Object.defineProperty( globalThis.navigator, 'maxTouchPoints', { value: 5, configurable: true } );
registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );

// Stands in for the worker: says what it was asked, and answers a turn later.
const log = [];
let alive = 0, most = 0;
globalThis.Worker = class {

	constructor() { most = Math.max( most, ++ alive ); log.push( 'start' ); }
	terminate() { if ( ! this.gone ) { this.gone = true; alive --; log.push( 'stop' ); } }
	postMessage( { page, id, open, shape } ) {

		const say = data => setTimeout( () => { if ( ! this.gone ) this.onmessage( { data } ); }, 1 );
		if ( page ) { say( { up: true } ); return; }
		log.push( open ? `open ${ open.only }` : `shape ${ shape.only }` );
		if ( open ) say( { id, city: { name: open.name }, counts: {} } );
		else say( { id, made: { meshes: [ `${ shape.city.name } ${ shape.only }` ], crossings: shape.only === 'ground' ? 7 : null } } );

	}

};
const { makePlace, shapeCity, stopMaking } = await import( '../src/drive-app/city/square-maker.js' );
const { tileCity } = await import( '../src/drive-app/city/tiles.js' );

test( 'a phone reads the map, then shapes the streets, then the buildings, with a worker for each and only one at a time', async () => {

	const making = makePlace( { lat: 1, lon: 2, name: 'A' }, () => {}, city => `look of ${ city.name }` );
	assert.equal( ( await making.map ).city.name, 'A' );
	const made = await making.shapes;
	assert.deepEqual( made.meshes, [ 'A ground', 'A walls' ] );
	assert.equal( made.crossings, 7 );
	assert.deepEqual( log, [ 'start', 'open map', 'stop', 'start', 'shape ground', 'stop', 'start', 'shape walls', 'stop' ] );
	assert.equal( most, 1 );
	assert.equal( alive, 0 );

} );

test( 'a place whose map there is already is shaped the same way', async () => {

	log.length = 0;
	assert.deepEqual( ( await shapeCity( { city: { name: 'B' } } ) ).meshes, [ 'B ground', 'B walls' ] );
	assert.deepEqual( log, [ 'start', 'shape ground', 'stop', 'start', 'shape walls', 'stop' ] );

} );

test( 'another place asked for meanwhile is the one that\'s made: the first is stopped, and leaves the second alone', async () => {

	const first = makePlace( { name: 'C' }, () => {}, () => null ), refused = assert.rejects( first.shapes, /stopped/ );
	await first.map;
	const second = makePlace( { name: 'D' }, () => {}, () => null );
	assert.deepEqual( ( await second.shapes ).meshes, [ 'D ground', 'D walls' ] );
	await refused;
	stopMaking();
	assert.equal( alive, 0 );

} );

test( 'a mesh cut into squares in the background lets go of its own numbers, and only there', () => {

	const mesh = () => new Mesh( new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( 30000 * 3 ).map( ( _, i ) => i % 997 ), 3 ) ), new MeshBasicMaterial() );
	for ( const drop of [ true, false ] ) {

		const root = new Group(), whole = mesh();
		root.add( whole );
		tileCity( root, { drop } );
		assert.equal( ! whole.geometry.attributes.position, drop );
		assert.equal( root.children[ 0 ].children.reduce( ( n, tile ) => n + tile.geometry.index.count, 0 ), 30000 );

	}

} );
test( 'what is only there to be run into stays out of sight, however big', () => {

	const root = new Group(), hidden = new Mesh( new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( 30000 * 3 ).map( ( _, i ) => i % 997 ), 3 ) ), new MeshBasicMaterial() );
	hidden.visible = false;
	root.add( hidden );
	tileCity( root );
	let seen = 0;
	root.traverseVisible( o => { if ( o.isMesh ) seen ++; } );
	assert.equal( seen, 0 );

} );
