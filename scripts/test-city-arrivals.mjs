// npm run test:city-arrivals: what comes into view on a drive let onto the graphics card a little a frame
// (arrivals.js), and a square's own parts the same way, nearest first (tiles.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BackSide, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Texture, Vector3 } from 'three';
import { createArrivals } from '../src/drive-app/city/arrivals.js';
import { sendParts, sendPartsWith } from '../src/drive-app/city/part-send.js';
import { tileCity } from '../src/drive-app/city/tiles.js';

const soon = async () => true;

function card( small = false, camera = null ) {

	const done = { shaders: 0, pictures: 0, targets: [], materials: [] };
	let target = 'before';
	const renderer = {
		shadowMap: { enabled: true },
		extensions: { has: () => true },
		getRenderTarget: () => target, setRenderTarget: to => { target = to; done.targets.push( to ); },
		initTexture: () => { done.pictures ++; },
		compileAsync: async some => { some.traverse( o => { done.shaders ++; done.materials.push( o.material ); } ); some.traverseVisible( () => {} ); },
	};
	return { done, arrivals: createArrivals( { renderer, scene: new Group(), camera, small, into: () => 'the city\'s' } ), target: () => target };

}

// `count` points of a flat strip, 12 bytes each.
const shape = count => new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( count * 3 ), 3 ) );

test( 'an unveiled group comes in over several frames, its shaders and pictures made first', async () => {

	const { done, arrivals, target } = card(), group = new Group(), material = new MeshBasicMaterial( { map: new Texture( { width: 1, height: 1 } ) } );
	for ( let i = 0; i < 5; i ++ ) group.add( new Mesh( shape( 200000 ), material ) );
	group.visible = false;
	arrivals.tick();
	const all = arrivals.unveil( group, soon );
	const seen = () => group.children.filter( o => o.layers.isEnabled( 0 ) ).length;
	assert.equal( group.visible, true );
	assert.equal( seen(), 0 );
	await new Promise( r => setTimeout( r, 20 ) );
	assert.deepEqual( [ done.shaders, done.pictures, target() ], [ 1, 1, 'before' ] );
	assert.ok( done.targets.includes( 'the city\'s' ) );
	// (2.4 MB each, 3 MB a frame: two, two, one.)
	const counts = [];
	for ( let i = 0; i < 3; i ++ ) { arrivals.tick(); counts.push( seen() ); }
	assert.deepEqual( counts, [ 2, 4, 5 ] );
	assert.equal( group.children[ 4 ].frustumCulled, false );
	arrivals.tick();
	assert.ok( group.children.every( o => o.frustumCulled ) );
	assert.equal( await all, true );

} );

test( 'the shadows\' shaders are made too, one for each sort, from the side three.js draws them from', async () => {

	const { done, arrivals } = card(), group = new Group();
	const leaves = new MeshBasicMaterial( { map: new Texture(), alphaTest: 0.5, side: DoubleSide } );
	for ( const material of [ new MeshBasicMaterial(), new MeshBasicMaterial(), leaves ] ) group.add( Object.assign( new Mesh( shape( 3 ), material ), { castShadow: true } ) );
	group.add( new Mesh( shape( 3 ), new MeshBasicMaterial( { side: BackSide } ) ) );
	await arrivals.shadows( group );
	assert.deepEqual( done.materials.map( m => [ m.type, m.side, !! m.map, m.alphaTest ] ), [ [ 'MeshDepthMaterial', BackSide, false, 0 ], [ 'MeshDepthMaterial', DoubleSide, true, 0.5 ] ] );
	assert.equal( group.children[ 0 ].material.type, 'MeshBasicMaterial' );
	await arrivals.shadows( group );
	assert.equal( done.shaders, 2 );

} );

test( 'a sheet of pictures is sent a picture at a time once the graphics card has it', () => {

	const drawn = [], copied = [];
	globalThis.document = { createElement: () => ( { getContext: () => ( { clearRect() {}, drawImage: ( ...a ) => drawn.push( a.slice( 1 ) ) } ) } ) };
	const sheet = new Texture( { width: 2048, height: 2048 } ), held = {};
	sendPartsWith( { properties: { get: () => held }, copyTextureToTexture: ( from, to, region, at ) => copied.push( [ from.image.width, at.x, at.y, to.generateMipmaps ] ) } );
	sendParts( sheet, [ [ 512, 64, 512, 64 ] ] );
	assert.deepEqual( [ sheet.version, copied.length ], [ 1, 0 ] );
	Object.assign( held, { __webglTexture: {}, __version: 1 } );
	sendParts( sheet, [ [ 512, 64, 512, 64 ], [ 0, 128, 512, 64 ] ] );
	assert.equal( sheet.version, 1 );
	// (The sheet's flipped on its way: rows count from its foot. The smaller copies are made once.)
	assert.deepEqual( copied, [ [ 512, 512, 1920, false ], [ 512, 0, 1856, true ] ] );
	assert.deepEqual( drawn[ 0 ], [ 512, 64, 512, 64, 0, 0, 512, 64 ] );
	assert.equal( sheet.generateMipmaps, true );
	sendPartsWith( null );
	delete globalThis.document;

} );

test( 'one let go of meanwhile is given up', async () => {

	const { arrivals } = card(), group = new Group();
	group.add( new Mesh( shape( 3 ), new MeshBasicMaterial() ) );
	assert.equal( await arrivals.unveil( group, async () => false ), false );

} );

test( 'a city\'s squares come nearest first within the frame\'s purse, and rays hit those still to come', () => {

	// A road 4 km long, a triangle every few centimetres.
	const count = 90000, at = new Float32Array( count * 3 );
	for ( let i = 0; i < count; i ++ ) at.set( [ Math.floor( i / 3 ) / ( count / 3 ) * 3990 + ( i % 3 === 1 ? 5 : 0 ), 0, i % 3 === 2 ? 5 : 0 ], i * 3 );
	const root = new Group(), purse = { left: Infinity };
	root.add( new Mesh( new BufferGeometry().setAttribute( 'position', new BufferAttribute( at, 3 ) ), new MeshBasicMaterial( { side: 2 } ) ) );
	const cull = tileCity( root, { purse } ), eye = new Vector3( 0, 2, 0 );
	const seen = () => cull.tiles.filter( tile => tile.visible ).map( tile => Math.round( tile.geometry.boundingSphere.center.x / 400 - 0.5 ) ).sort( ( a, b ) => a - b );
	assert.equal( cull.tiles.length, 10 );
	purse.left = 1;
	cull.update( eye, 2000, 0 );
	assert.deepEqual( seen(), [ 0 ] );
	// (The rest a frame at a time, not a quarter of a second at a time.)
	for ( let frame = 1; frame < 5; frame ++ ) { purse.left = 1; cull.update( eye, 2000, frame * 16 ); }
	assert.deepEqual( seen(), [ 0, 1, 2, 3, 4 ] );
	assert.equal( new Raycaster( new Vector3( 3601, 10, 1 ), new Vector3( 0, - 1, 0 ) ).intersectObject( root, true ).length > 0, true );
	// With no limit, all at once.
	purse.left = Infinity;
	cull.update( eye, 9000, 1000 );
	assert.equal( seen().length, 10 );

} );

test( 'a phone is sent only the squares in view, and the rest once it looks round', () => {

	const camera = new PerspectiveCamera( 60, 1, 1, 2000 ), root = new Group(), { arrivals } = card( true, camera );
	// Two strips of ground, before and behind.
	const ground = new BufferGeometry(), points = [];
	for ( const z of [ - 400, 400 ] ) for ( let i = 0; i < 30000; i ++ ) points.push( i % 3, 0, z + ( i % 2 ) );
	ground.setAttribute( 'position', new BufferAttribute( new Float32Array( points ), 3 ) );
	const mesh = new Mesh( ground, new MeshBasicMaterial() );
	mesh.name = 'land';
	root.add( mesh );
	const city = tileCity( root, { purse: arrivals.purse } );
	const look = way => { camera.rotation.y = way; camera.updateMatrixWorld(); arrivals.tick(); city.update( camera.position, 1000 ); return city.tiles.filter( t => t.visible ).map( t => Math.sign( t.geometry.boundingSphere.center.z ) ); };
	assert.deepEqual( look( 0 ), [ - 1 ] );
	assert.deepEqual( look( Math.PI ).sort(), [ - 1, 1 ] );
	assert.ok( city.tiles.every( t => t.frustumCulled ) );

} );
