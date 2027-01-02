import { Color, DirectionalLight, GridHelper, Group, HemisphereLight, Mesh, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer } from 'three';
import { loadArt } from '../../src/drive-app/rides/art.js';
import { loadMoves } from '../../src/drive-app/rides/figure-moves.js';
import { buildCharacter, buildPack, characterModel } from '../../src/drive-app/character.js';
import { gaitOf } from '../../src/drive-app/foot-follow.js';

// Your own character by itself, for scripts/shots-figure-moves.mjs: without the moves caught from real people on the
// left, with them on the right. go( dt, { speed, turning, air, ... } ) plays a moment on; look( eye, to ) draws it.
// `extras`: what else it wears (character.js's wearOf()).
export async function start( width, height, extras = {} ) {

	const [ art, moves ] = await Promise.all( [ loadArt( 'figure' ), loadMoves() ] ), renderer = new WebGLRenderer( { antialias: true, preserveDrawingBuffer: true } ), scene = new Scene(), camera = new PerspectiveCamera( 28, width / height, 0.1, 200 );
	renderer.setSize( width, height );
	document.body.replaceChildren( renderer.domElement );
	document.body.style.margin = 0;
	scene.background = new Color( 0xaebccb );
	const sun = new DirectionalLight( 0xfff2dd, 2.6 ), ground = new Group();
	sun.position.set( 4, 7, 3 );
	sun.castShadow = true;
	sun.shadow.mapSize.set( 2048, 2048 );
	Object.assign( sun.shadow.camera, { left: - 5, right: 5, top: 5, bottom: - 5 } );
	renderer.shadowMap.enabled = true;
	const floor = new Mesh( new PlaneGeometry( 120, 120 ).rotateX( - Math.PI / 2 ), new MeshLambertMaterial( { color: 0x8d8d8a } ) );
	floor.receiveShadow = true;
	const lines = new GridHelper( 120, 240, 0x666660, 0x777772 );
	lines.position.y = 0.002;
	ground.add( lines );
	scene.add( sun, new HemisphereLight( 0xdfeaff, 0x77716a, 1.6 ), floor, ground );
	const wear = { suit: 0xd8281c, head: 'cap', cap: 0xd8281c, pack: 0x2b3038, ...extras };
	const both = [ null, moves ].map( ( m, i ) => ( { built: buildCharacter( art, wear, m ), phase: 0, x: i ? 0.95 : - 0.95 } ) );
	for ( const { built, x } of both ) {

		const pack = buildPack( wear );
		built.pose( {}, 0 );
		built.group.add( pack.group );
		pack.group.position.z = - 0.05;
		built.group.updateWorldMatrix( true, true );
		built.chest.attach( pack.group );
		built.group.position.x = x;
		scene.add( built.group );

	}

	// (And as it stands on the Garage's turntable.)
	const model = characterModel( art, wear, moves );
	model.visible = false;
	scene.add( model );
	return {
		moves, both, model,
		go( dt, state ) {

			const { speed = 0 } = state;
			for ( const one of both ) {

				one.phase += ( one.built.strideRate?.( speed ) ?? gaitOf( speed ).rate ) * dt * Math.PI * 2;
				one.built.pose( { phase: one.phase, gait: gaitOf( speed ), ...state }, dt );
				if ( state.y !== undefined ) one.built.group.position.y = state.y;
				if ( state.facing !== undefined ) one.built.group.rotation.y = state.facing;

			}

			ground.position.z = ( ground.position.z + speed * dt ) % 0.5;

		},
		look( eye, to ) {

			camera.position.set( ...eye );
			camera.lookAt( ...to );
			renderer.render( scene, camera );

		},
	};

}
