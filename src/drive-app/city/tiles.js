import { Box3, BufferGeometry, Group, Mesh, Sphere, Vector3 } from 'three';

// Drawing only what's near: the city's big meshes (the ground, every street, sidewalk, building,
// roof and shopfront, each one mesh for the whole city as build.js makes them) cut into squares of
// SIZE m, so the renderer skips the squares out of view (three.js leaves out a mesh whose bounds are
// off screen) and update() hides the ones past a range (nearer on a phone or tablet). Each square
// is the same mesh's triangles: its geometry shares the whole mesh's attributes (one copy on the
// GPU, and code that changes them, shops.js's signs, still works) with an index of its own. Hidden
// squares are still there for rays, so nothing you drive into goes missing.

const SIZE = 400;
// Meshes smaller than this many points stay whole.
const BIG = 20000;

export function tileCity( root, { skip = new Set() } = {} ) {

	const found = [];
	root.traverse( o => {

		if ( ! o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || skip.has( o.name ) ) return;
		if ( ! o.geometry?.attributes.position || o.geometry.attributes.position.count < BIG ) return;
		if ( o.geometry.groups.length > 1 || Array.isArray( o.material ) ) return;
		found.push( o );

	} );

	const tiles = [];
	for ( const mesh of found ) {

		const group = cut( mesh );
		mesh.parent.add( group );
		mesh.removeFromParent();
		// The squares never move: their matrices are worked out once, not walked every frame.
		group.parent.updateWorldMatrix( true, false );
		group.updateMatrixWorld( true );
		group.updateMatrixWorld = () => {};
		group.children.forEach( tile => tiles.push( tile ) );

	}

	let last = - Infinity;
	return {
		tiles,
		// Hide the squares further than `range` m from `at` (a camera's position), a few times a second.
		update( at, range, now = performance.now() ) {

			if ( now - last < 250 ) return;
			last = now;
			for ( const tile of tiles ) {

				const s = tile.geometry.boundingSphere;
				tile.visible = s.center.distanceTo( at ) - s.radius < range;

			}

		},
	};

}

function cut( mesh ) {

	const { geometry } = mesh;
	const position = geometry.attributes.position;
	const index = geometry.index;
	const triangles = index ? index.count / 3 : position.count / 3;
	const corner = index ? ( t, k ) => index.getX( t * 3 + k ) : ( t, k ) => t * 3 + k;
	mesh.updateMatrix();
	const lists = new Map();
	for ( let t = 0; t < triangles; t ++ ) {

		let x = 0, z = 0;
		for ( let k = 0; k < 3; k ++ ) {

			const i = corner( t, k );
			x += position.getX( i );
			z += position.getZ( i );

		}

		const key = `${ Math.floor( x / 3 / SIZE ) },${ Math.floor( z / 3 / SIZE ) }`;
		let list = lists.get( key );
		if ( ! list ) lists.set( key, list = [] );
		list.push( corner( t, 0 ), corner( t, 1 ), corner( t, 2 ) );

	}

	const group = new Group();
	group.name = mesh.name;
	group.position.copy( mesh.position );
	group.quaternion.copy( mesh.quaternion );
	group.scale.copy( mesh.scale );
	const box = new Box3(), p = new Vector3();
	for ( const list of lists.values() ) {

		const part = new BufferGeometry();
		for ( const [ name, attribute ] of Object.entries( geometry.attributes ) ) part.setAttribute( name, attribute );
		part.setIndex( list );
		box.makeEmpty();
		for ( const i of list ) box.expandByPoint( p.fromBufferAttribute( position, i ) );
		part.boundingBox = box.clone();
		part.boundingSphere = box.getBoundingSphere( new Sphere() );
		const tile = new Mesh( part, mesh.material );
		tile.name = mesh.name;
		tile.castShadow = mesh.castShadow;
		tile.receiveShadow = mesh.receiveShadow;
		tile.renderOrder = mesh.renderOrder;
		tile.frustumCulled = true;
		group.add( tile );

	}

	return group;

}
