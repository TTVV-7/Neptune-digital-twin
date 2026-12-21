import { Box3, BufferAttribute, BufferGeometry, Group, InstancedMesh, Matrix4, MeshDepthMaterial, Quaternion, RGBADepthPacking, Vector3, Vector4 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// The trees and shrubs near the camera as real models (kit/trees.glb, scripts/make-city-trees.mjs:
// the construction library's trees, leaves and all), in place of props.js's plain ones, which aren't
// drawn there. Each of the city's trees gets a kind of its own, the same every visit: a maple street
// tree is a maple, a linden or an autumn street tree (a young one if it's short), a fir a spruce or a
// pine, a cedar a western red cedar, and a park's broadleaf an oak, a birch, a willow, a cottonwood, a
// maple or a linden. Shrubs and grass clumps (in the parks, under the trees, and in the houses'
// front yards) are only here.

const URL = '/cities/kit/trees.glb';
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// Within this of the camera (m), and at most so many of a kind.
const CLOSE = TOUCH ? 42 : 64;
const CAP = TOUCH ? 90 : 260;
const GRID = 24;

// Which close-up kinds each of props.js's kinds can be, by where it stands (0 street, 1 park,
// 2 forest), with their shares.
const KINDS = {
	maple: [
		[ [ 'maple', 4 ], [ 'linden', 3 ], [ 'autumn', 2 ] ],
		[ [ 'oak', 3 ], [ 'maple', 2.5 ], [ 'linden', 1.5 ], [ 'birch', 1.2 ], [ 'cottonwood', 1 ], [ 'willow', 0.6 ] ],
		[ [ 'maple', 2 ], [ 'birch', 1 ], [ 'cottonwood', 1 ] ],
	],
	cherry: [ [ [ 'cherry', 1 ] ] ],
	fir: [ [ [ 'spruce', 2 ], [ 'pine', 1 ] ], [ [ 'spruce', 2 ], [ 'pine', 1 ] ], [ [ 'spruce', 3 ], [ 'redcedar', 1 ] ] ],
	cedar: [ [ [ 'redcedar', 1 ] ] ],
	shrub: [ [ [ 'shrub', 1 ] ] ],
	grass: [ [ [ 'grass', 1 ] ] ],
};

const hash = ( a, b ) => {

	const x = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453;
	return x - Math.floor( x );

};

function pick( kind, where, i ) {

	const lists = KINDS[ kind ];
	if ( ! lists ) return null;
	const list = lists[ Math.min( where, lists.length - 1 ) ];
	let r = hash( i, kind.length ) * list.reduce( ( sum, [ , w ] ) => sum + w, 0 );
	for ( const [ name, w ] of list ) if ( ( r -= w ) < 0 ) return name;
	return list[ 0 ][ 0 ];

}

let loading = null;

// { name: { parts: [ { geometry, material } ], tall } }, each standing on y 0.
export function loadGreenery() {

	loading ??= new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( URL ).then( gltf => {

		const kinds = {};
		const v = new Vector3();
		gltf.scene.updateMatrixWorld( true );
		for ( const node of gltf.scene.children ) {

			const parts = [], box = new Box3();
			node.traverse( o => {

				if ( ! o.isMesh ) return;
				// (The file's points are packed as whole numbers its nodes scale back: unpacked here, at
				// the model's real size. One model's size is all on its top node: left out, it was 14 cm
				// tall, and every cedar shrank to nothing close up.)
				const from = o.geometry, geometry = new BufferGeometry(), count = from.attributes.position.count;
				const position = new Float32Array( count * 3 ), normal = new Float32Array( count * 3 );
				const local = o.matrixWorld, turn = new Matrix4().copy( local ).invert().transpose();
				for ( let i = 0; i < count; i ++ ) {

					v.fromBufferAttribute( from.attributes.position, i ).applyMatrix4( local ).toArray( position, i * 3 );
					if ( from.attributes.normal ) v.fromBufferAttribute( from.attributes.normal, i ).transformDirection( turn ).toArray( normal, i * 3 );
					else normal[ i * 3 + 1 ] = 1;

				}

				geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
				geometry.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
				if ( from.attributes.uv ) geometry.setAttribute( 'uv', from.attributes.uv );
				geometry.setIndex( from.index );
				geometry.computeBoundingBox();
				box.union( geometry.boundingBox );
				const material = o.material;
				if ( material.map ) material.map.anisotropy = 4;
				parts.push( { geometry, material } );

			} );
			// (Standing on the ground, its trunk where the tree is: the model's own middle.)
			const cx = ( box.min.x + box.max.x ) / 2, cz = ( box.min.z + box.max.z ) / 2;
			for ( const part of parts ) part.geometry.translate( - cx, - box.min.y, - cz );
			if ( parts.length ) kinds[ node.name ] = { parts, tall: box.max.y - box.min.y, wide: Math.max( box.max.x - box.min.x, box.max.z - box.min.z ) };

		}

		return kinds;

	} );
	return loading;

}

// A plain tree within close.w m of (close.x, close.z) isn't drawn (nor its shadow): its close-up one
// stands there instead.
function hiding( close ) {

	return shader => {

		shader.uniforms.closeTo = close;
		shader.vertexShader = 'uniform vec4 closeTo;\n' + shader.vertexShader.replace( '#include <project_vertex>', /* glsl */`#include <project_vertex>
			#ifdef USE_INSTANCING
				vec4 standsAt = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
				if ( distance( standsAt.xz, closeTo.xz ) < closeTo.w ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
			#endif
` );

	};

}

/**
 * @param kinds loadGreenery()'s
 * @param trees props.js's: [ kind, east, ground, north, heading, height, where ]
 * @param treeMeshes props.js's plain trees near the camera, to hide where the close-up ones stand
 */
export function buildGreenery( kinds, trees, treeMeshes ) {

	const group = new Group();
	group.name = 'greenery';
	const close = { value: new Vector4( 0, 0, 0, 0 ) };

	// The plain trees: their own materials, hiding near.
	const swapped = new Map();
	const hide = hiding( close );
	for ( const mesh of treeMeshes ) {

		const material = mesh.material;
		if ( ! swapped.has( material ) ) {

			const copy = material.clone();
			copy.onBeforeCompile = hide;
			copy.customProgramCacheKey = () => `city-tree-hide-${ material.uuid }`;
			const depth = new MeshDepthMaterial( { depthPacking: RGBADepthPacking } );
			depth.onBeforeCompile = hide;
			depth.customProgramCacheKey = () => 'city-tree-hide-depth';
			swapped.set( material, [ copy, depth ] );

		}

		[ mesh.material, mesh.customDepthMaterial ] = swapped.get( material );

	}

	// Each tree's close-up kind and size, in squares of GRID m.
	const squares = new Map();
	let placed = 0;
	trees.forEach( ( [ kind, e, y, n, heading, height, where ], i ) => {

		const name = pick( kind, where, i );
		const model = name && kinds[ name ];
		if ( ! model ) return;
		// (A short maple street tree: a young one.)
		const use = name !== 'young' && kind === 'maple' && where === 0 && height < 6.5 && kinds.young ? 'young' : name;
		const size = Math.min( 2.2, Math.max( 0.35, height / kinds[ use ].tall ) );
		const key = `${ Math.floor( e / GRID ) },${ Math.floor( n / GRID ) }`;
		if ( ! squares.has( key ) ) squares.set( key, [] );
		// (A tall tree's crown no wider than 0.38 of its height, or 9 m: the conifers' models are
		// broad for their height, and grown to 30 m they stood 17 m across.)
		const girth = Math.min( size, Math.max( 9, height * 0.38 ) / kinds[ use ].wide );
		squares.get( key ).push( [ use, e, y, n, heading, size, girth ] );
		placed ++;

	} );

	const meshes = {};
	const m = new Matrix4(), q = new Quaternion(), v = new Vector3(), s = new Vector3(), up = new Vector3( 0, 1, 0 );
	const fill = ( cx, cz ) => {

		close.value.set( cx, 0, cz, CLOSE );
		const count = {};
		const ce = Math.floor( - cx / GRID ), cn = Math.floor( cz / GRID ), reach = Math.ceil( CLOSE / GRID );
		for ( let dx = - reach; dx <= reach; dx ++ ) for ( let dy = - reach; dy <= reach; dy ++ ) {

			for ( const [ name, e, y, n, heading, size, girth ] of squares.get( `${ ce + dx },${ cn + dy }` ) ?? [] ) {

				if ( Math.hypot( - e - cx, n - cz ) >= CLOSE ) continue;
				const at = count[ name ] ?? 0;
				if ( at >= CAP ) continue;
				meshes[ name ] ??= kinds[ name ].parts.map( part => {

					const mesh = new InstancedMesh( part.geometry, part.material, CAP );
					mesh.castShadow = name !== 'grass';
					mesh.receiveShadow = true;
					mesh.frustumCulled = false;
					group.add( mesh );
					return mesh;

				} );
				// (The scene's x is west; a heading turns the model the other way, as props.js's do.)
				m.compose( v.set( - e, y, n ), q.setFromAxisAngle( up, Math.PI + heading ), s.set( girth, size, girth ) );
				for ( const mesh of meshes[ name ] ) mesh.setMatrixAt( at, m );
				count[ name ] = at + 1;

			}

		}

		for ( const [ name, list ] of Object.entries( meshes ) ) for ( const mesh of list ) {

			mesh.count = count[ name ] ?? 0;
			mesh.visible = mesh.count > 0;
			mesh.instanceMatrix.needsUpdate = true;

		}

	};

	let moved = null;
	return {
		group,
		count: { placed },
		update( camera ) {

			if ( moved && Math.hypot( camera.x - moved.x, camera.z - moved.z ) < 2 ) return;
			moved = { x: camera.x, z: camera.z };
			fill( camera.x, camera.z );

		},
	};

}
