import { AmbientLight, BufferGeometry, Color, DirectionalLight, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer, Group, HemisphereLight, Vector3 } from 'three';
import { ROW, ROWS, crowdPaint, loadCrowd } from '../../src/drive-app/city/crowd.js';

// City Drive's people by themselves, for scripts/shots-crowd.mjs: stand( [ { kind, move, phase, far, x, z, turn, pick, stir, does, rest } ], eye, to ) draws them.
export async function start( width, height ) {

	const crowd = await loadCrowd(), renderer = new WebGLRenderer( { antialias: true, preserveDrawingBuffer: true } ), scene = new Scene(), camera = new PerspectiveCamera( 30, width / height, 0.1, 200 );
	renderer.setSize( width, height );
	document.body.replaceChildren( renderer.domElement );
	document.body.style.margin = 0;
	scene.background = new Color( 0xaebccb );
	const sun = new DirectionalLight( 0xfff2dd, 2.6 );
	sun.position.set( 4, 7, 6 );
	sun.castShadow = true;
	sun.shadow.mapSize.set( 2048, 2048 );
	Object.assign( sun.shadow.camera, { left: - 9, right: 9, top: 9, bottom: - 9 } );
	renderer.shadowMap.enabled = true;
	const ground = new Mesh( new PlaneGeometry( 80, 80 ).rotateX( - Math.PI / 2 ), new MeshLambertMaterial( { color: 0x8d8d8a } ) );
	ground.receiveShadow = true;
	scene.add( sun, new HemisphereLight( 0xdfeaff, 0x77716a, 1.6 ), ground );
	const { material, depth } = crowdPaint( crowd ), group = new Group();
	scene.add( group );
	const stand = ( list, eye, to, fov = 30 ) => {

		group.clear();
		for ( const { kind, move = 'walk', phase = 0, far = false, x = 0, z = 0, turn = 0, pick = 0, stir = 1, does = 'idle', rest = 0, dyed = false } of list ) {

			const shape = ( far ? crowd.far : crowd.kinds )[ kind ], geometry = new BufferGeometry();
			for ( const [ name, attribute ] of Object.entries( shape.attributes ) ) geometry.setAttribute( name, attribute );
			geometry.setIndex( shape.index );
			geometry.setAttribute( 'walk', new InstancedBufferAttribute( new Float32Array( [ kind * ROWS + ROW[ move ], phase, stir, pick ] ), 4 ) );
			geometry.setAttribute( 'doing', new InstancedBufferAttribute( new Float32Array( [ kind * ROWS + ROW[ does ], rest, dyed ? crowd.people[ kind ].top : 0, 0 ] ), 4 ) );
			const mesh = new InstancedMesh( geometry, material, 1 );
			mesh.setMatrixAt( 0, new Matrix4().makeRotationY( turn ).setPosition( x, 0, z ) );
			mesh.customDepthMaterial = depth;
			mesh.castShadow = mesh.receiveShadow = true;
			mesh.frustumCulled = false;
			group.add( mesh );

		}

		camera.fov = fov;
		camera.updateProjectionMatrix();
		camera.position.set( ...eye );
		camera.lookAt( new Vector3( ...to ) );
		renderer.render( scene, camera );

	};

	return { crowd, stand };

}
