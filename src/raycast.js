import { BufferAttribute, BufferGeometry, Matrix3, Matrix4, Mesh, Ray, Sphere, Vector3 } from 'three';
import { acceleratedRaycast, computeBoundsTree, MeshBVH } from 'three-mesh-bvh';

const _sphere = new Sphere();
const _ray = new Ray();
const _point = new Vector3();
const _inverse = new Matrix4();
const _instanceMatrix = new Matrix4();
const _turn = new Matrix3();
// Stands in for one copy of an instanced mesh while a ray is tested against it.
const _copy = new Mesh();

// Walking, collisions and snapping cast several rays a frame. Without help each ray tests every
// triangle of every tile or model it passes near (hundreds of thousands on Google tiles). This
// gives each mesh a bounding volume hierarchy the first time a ray reaches it, so only the
// meshes the player actually walks near pay the cost of building one. Building one shuffles the
// geometry's triangles, unless its mesh's userData.keepOrder says something is looked up by their order.
export function useFastRaycast( root ) {

	root.traverse( object => {

		// (Drawn, but nothing to run into: a crowd in its seats.)
		if ( object.userData.unfelt ) object.raycast = () => {};
		else if ( object.isInstancedMesh ) object.raycast = instancedBvhRaycast;
		else if ( object.isSkinnedMesh ) object.raycast = posedBvhRaycast;
		else if ( object.isMesh ) object.raycast = lazyBvhRaycast;

	} );

}

// Copies drawn as instances (a row of barriers, rows.js) share one geometry, which gets one
// hierarchy the first time a ray comes near any of them; each copy the ray reaches is then tested
// with it in that copy's place. three.js's own would test every triangle of every copy it reaches.
// Hits are the instanced mesh's, with the copy in instanceId, and the surface's normal turned the
// way that copy faces, so code that turns normals by the hit object's matrix (walking into a wall)
// gets the copy's.
function instancedBvhRaycast( raycaster, intersects ) {

	const { geometry, material } = this;
	if ( material === undefined || this.count === 0 ) return;
	if ( this.boundingSphere === null ) this.computeBoundingSphere();
	_sphere.copy( this.boundingSphere ).applyMatrix4( this.matrixWorld );
	if ( ! reaches( raycaster, _sphere ) ) return;

	if ( geometry.boundingSphere === null ) geometry.computeBoundingSphere();
	if ( ! geometry.boundsTree ) computeBoundsTree.call( geometry );
	_copy.geometry = geometry;
	_copy.material = material;
	for ( let i = 0; i < this.count; i ++ ) {

		this.getMatrixAt( i, _instanceMatrix );
		_copy.matrixWorld.multiplyMatrices( this.matrixWorld, _instanceMatrix );
		_sphere.copy( geometry.boundingSphere ).applyMatrix4( _copy.matrixWorld );
		if ( ! reaches( raycaster, _sphere ) ) continue;
		const first = intersects.length;
		geometry.boundsTree.raycastObject3D( _copy, raycaster, intersects );
		if ( intersects.length === first ) continue;
		_turn.getNormalMatrix( _instanceMatrix );
		for ( let j = first; j < intersects.length; j ++ ) {

			const hit = intersects[ j ];
			hit.object = this;
			hit.instanceId = i;
			hit.face?.normal.applyMatrix3( _turn ).normalize();

		}

	}

}

// Rigged (skinned) models stand in the pose they were loaded in, as nothing here animates them, so
// the first ray to reach one bakes that pose into a plain copy of its triangles, in its own frame,
// with a hierarchy of its own. Left to three.js, every ray poses every vertex: 25 ms a ray on the
// pickup truck, which the driving, walking and flying collision rays pass near many times a frame.
function posedBvhRaycast( raycaster, intersects ) {

	let posed = this.userData.posed;
	if ( ! posed ) {

		if ( this.boundingSphere === null ) this.computeBoundingSphere();
		_sphere.copy( this.boundingSphere ).applyMatrix4( this.matrixWorld );
		if ( ! reaches( raycaster, _sphere ) ) return;
		posed = this.userData.posed = posedCopy( this );

	}

	_sphere.copy( posed.boundingSphere ).applyMatrix4( this.matrixWorld );
	if ( reaches( raycaster, _sphere ) ) posed.boundsTree.raycastObject3D( this, raycaster, intersects );

}

function posedCopy( mesh ) {

	// The bones' world matrices must be current, e.g. for a model loaded this frame.
	let top = mesh;
	while ( top.parent && ! top.parent.isScene ) top = top.parent;
	top.updateMatrixWorld( true );

	const { geometry } = mesh;
	const { count } = geometry.attributes.position;
	const positions = new Float32Array( count * 3 );
	for ( let i = 0; i < count; i ++ ) mesh.getVertexPosition( i, _point ).toArray( positions, i * 3 );
	const posed = new BufferGeometry();
	posed.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	// Building the hierarchy reorders the index, so it gets its own.
	if ( geometry.index ) posed.setIndex( geometry.index.clone() );
	for ( const { start, count, materialIndex } of geometry.groups ) posed.addGroup( start, count, materialIndex );
	posed.computeBoundingSphere();
	posed.boundsTree = new MeshBVH( posed );
	return posed;

}

function lazyBvhRaycast( raycaster, intersects ) {

	const { geometry } = this;
	const { position } = geometry.attributes;
	if ( geometry.boundsTree && geometry.userData.bvhVersion !== position.version ) {

		// The vertices moved (a flatten zone pressed this tile down): update the hierarchy.
		geometry.computeBoundingSphere();
		geometry.computeBoundingBox();
		geometry.boundsTree.refit();
		geometry.userData.bvhVersion = position.version;

	}

	// Most meshes are out of reach of the short rays that collisions cast, and only need this
	// cheap test: no hierarchy is built for a tile a ray merely points at from far away.
	if ( geometry.boundingSphere === null ) geometry.computeBoundingSphere();
	_sphere.copy( geometry.boundingSphere ).applyMatrix4( this.matrixWorld );
	if ( ! reaches( raycaster, _sphere ) ) return;

	if ( ! geometry.boundsTree ) {

		// A tile is flat, so its box fits far closer than its sphere: a camera flying over it is
		// inside the sphere but well above the box, and needn't build a hierarchy for it yet.
		if ( geometry.boundingBox === null || geometry.userData.boxVersion !== position.version ) {

			// Flatten zones move a tile's vertices, and may move them back.
			geometry.computeBoundingBox();
			geometry.userData.boxVersion = position.version;

		}

		_ray.copy( raycaster.ray ).applyMatrix4( _inverse.copy( this.matrixWorld ).invert() );
		if ( ! geometry.boundingBox.containsPoint( _ray.origin ) ) {

			if ( _ray.intersectBox( geometry.boundingBox, _point ) === null ) return;
			if ( _point.applyMatrix4( this.matrixWorld ).distanceTo( raycaster.ray.origin ) > raycaster.far ) return;

		}

		computeBoundsTree.call( geometry, { indirect: !! this.userData.keepOrder } );
		geometry.userData.bvhVersion = position.version;

	}

	acceleratedRaycast.call( this, raycaster, intersects );

}

// Whether the ray comes within its length of the sphere, as three.js's own Mesh.raycast checks.
function reaches( raycaster, sphere ) {

	_ray.copy( raycaster.ray ).recast( raycaster.near );
	if ( sphere.containsPoint( _ray.origin ) ) return true;
	return _ray.intersectSphere( sphere, _point ) !== null && _ray.origin.distanceToSquared( _point ) <= ( raycaster.far - raycaster.near ) ** 2;

}
