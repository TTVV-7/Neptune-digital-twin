import { AnimationMixer, BufferGeometry, DataTexture, DynamicDrawUsage, FloatType, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshDepthMaterial, MeshLambertMaterial, NearestFilter, Quaternion, RGBADepthPacking, RGBAFormat, SRGBColorSpace, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { packed } from './packed.js';
import { createStrollers } from './strollers.js';

// The people walking the city's sidewalks, only ever near the camera: strollers.js walks them, and
// this draws them, eighteen different ones (crowd.glb). Their one walk is worked out beforehand into
// a small picture of where each bone is at each moment, which the graphics card reads, so a whole
// street of them costs no more than as many lampposts.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const COUNT = TOUCH ? 22 : 80;
const REACH = TOUCH ? 75 : 120;
// Where the sidewalks are never empty: more people, and closer together (m of sidewalk each).
const THRONGS = { nyc: { count: TOUCH ? 40 : 260, apart: 3.4, least: 0.55 } };
// (A phone draws half as many different ones, for half the draws.)
const KINDS = TOUCH ? 9 : 18;
export const FRAMES = 24;
const TALL = 1.72;
// How far a person walks in one round of the walk (m).
const STRIDE = 1.45;

let loading = null;

// { kinds: [ geometry ], bones (the picture), map, credits }: each standing on y = 0, facing +z.
export function loadCrowd() {

	loading ??= packed( new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ) ).loadAsync( '/cities/kit/crowd.glb' ).then( gltf => {

		const { scene, animations } = gltf, meshes = [];
		scene.traverse( node => { if ( node.isSkinnedMesh ) meshes.push( node ); } );
		const [ clip ] = animations, mixer = new AnimationMixer( scene ), bones = meshes[ 0 ].skeleton.bones.length;
		mixer.clipAction( clip ).play();
		const width = bones * 3, data = new Float32Array( width * FRAMES * meshes.length * 4 ), m = new Matrix4(), v = new Vector3();
		const stands = meshes.map( () => null );
		for ( let frame = 0; frame < FRAMES; frame ++ ) {

			mixer.setTime( clip.duration * frame / FRAMES );
			scene.updateMatrixWorld( true );
			meshes.forEach( ( mesh, kind ) => {

				const { skeleton, bindMatrix, geometry } = mesh;
				// Where it stands and how tall it is, from the first frame: to be put at 0, 0, 0 and to size.
				if ( ! stands[ kind ] ) {

					const low = new Vector3( Infinity, Infinity, Infinity ), high = low.clone().negate();
					skeleton.update();
					for ( let i = 0; i < geometry.attributes.position.count; i += 3 ) {

						mesh.getVertexPosition( i, v ).applyMatrix4( mesh.matrixWorld );
						low.min( v );
						high.max( v );

					}

					const size = TALL * ( 0.94 + ( kind * 7 % 10 ) / 80 ) / ( high.y - low.y );
					stands[ kind ] = new Matrix4().makeScale( size, size, size ).multiply( new Matrix4().makeTranslation( - ( low.x + high.x ) / 2, - low.y, - ( low.z + high.z ) / 2 ) );

				}

				for ( let b = 0; b < bones; b ++ ) {

					m.copy( stands[ kind ] ).multiply( skeleton.bones[ b ].matrixWorld ).multiply( skeleton.boneInverses[ b ] ).multiply( bindMatrix );
					const { elements: e } = m, at = ( ( kind * FRAMES + frame ) * width + b * 3 ) * 4;
					for ( let row = 0; row < 3; row ++ ) data.set( [ e[ row ], e[ row + 4 ], e[ row + 8 ], e[ row + 12 ] ], at + row * 4 );

				}

			} );

		}

		const picture = new DataTexture( data, width, FRAMES * meshes.length, RGBAFormat, FloatType );
		picture.minFilter = picture.magFilter = NearestFilter;
		picture.needsUpdate = true;
		const { map } = meshes[ 0 ].material;
		map.colorSpace = SRGBColorSpace;
		return { kinds: meshes.map( mesh => mesh.geometry ), bones: picture, map };

	} );
	return loading;

}

// `walk`: which row of the picture its kind starts at, how far through its step it is (0 to 1), and
// how much it's walking (0 standing still), and a number of its own for its clothes (WEAR).
const SKIN = /* glsl */`
attribute vec4 skinIndex;
attribute vec4 skinWeight;
attribute vec4 walk;
varying vec2 worn;
uniform highp sampler2D bonePicture;
mat4 boneAt( int bone, int row ) {
	vec4 a = texelFetch( bonePicture, ivec2( bone * 3, row ), 0 ), b = texelFetch( bonePicture, ivec2( bone * 3 + 1, row ), 0 ), c = texelFetch( bonePicture, ivec2( bone * 3 + 2, row ), 0 );
	return mat4( a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0 );
}
mat4 posed( int row ) {
	return boneAt( int( skinIndex.x ), row ) * skinWeight.x + boneAt( int( skinIndex.y ), row ) * skinWeight.y + boneAt( int( skinIndex.z ), row ) * skinWeight.z + boneAt( int( skinIndex.w ), row ) * skinWeight.w;
}
mat4 pose() {
	float frame = walk.y * ${ FRAMES }.0, whole = floor( frame );
	int first = int( walk.x ), at = int( whole ) % ${ FRAMES };
	mat4 going = posed( first + at ) * ( 1.0 - frame + whole ) + posed( first + ( at + 1 ) % ${ FRAMES } ) * ( frame - whole );
	// (Standing: the two halves of a step together, legs under it and arms down.)
	mat4 still = ( posed( first ) + posed( first + ${ FRAMES / 2 } ) ) * 0.5;
	return still * ( 1.0 - walk.z ) + going * walk.z;
}
`;

// The eighteen are dressed nearly all in black, so a street of them looked like shadows: whatever's
// dark cloth is dyed, tops and bottoms each their own colour, a different pair on everyone. (Hair,
// skin, shoes and anything with a colour already stay as they are, and one in five keeps the black.)
const WEAR = /* glsl */`
varying vec2 worn;
vec3 dye( float pick ) {
	pick = fract( pick ) * 10.0;
	return pick < 1.0 ? vec3( 0.52, 0.48, 0.42 ) : pick < 2.0 ? vec3( 0.13, 0.20, 0.33 ) : pick < 3.0 ? vec3( 0.42, 0.10, 0.08 ) : pick < 4.0 ? vec3( 0.16, 0.22, 0.12 )
		: pick < 5.0 ? vec3( 0.46, 0.30, 0.12 ) : pick < 6.0 ? vec3( 0.62, 0.62, 0.61 ) : pick < 7.0 ? vec3( 0.22, 0.34, 0.42 ) : pick < 8.0 ? vec3( 0.30, 0.31, 0.33 ) : pick < 9.0 ? vec3( 0.50, 0.33, 0.33 ) : vec3( 0.05, 0.05, 0.06 );
}
vec3 bottoms( float pick ) {
	pick = fract( pick ) * 5.0;
	return pick < 1.0 ? vec3( 0.10, 0.16, 0.28 ) : pick < 2.0 ? vec3( 0.36, 0.29, 0.19 ) : pick < 3.0 ? vec3( 0.20, 0.20, 0.22 ) : pick < 4.0 ? vec3( 0.20, 0.29, 0.42 ) : vec3( 0.05, 0.05, 0.06 );
}
`;

/** dark: how dark it is ( { value: 0 to 1 } ), for people who stand under lamps of their own, a lit rink's. */
export function crowdPaint( { bones, map }, dark = null ) {

	const material = new MeshLambertMaterial( { map } );
	const dress = shader => {

		shader.uniforms.bonePicture = { value: bones };
		shader.vertexShader = SKIN + shader.vertexShader
			.replace( '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tobjectNormal = normalize( mat3( pose() ) * objectNormal );' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\n\ttransformed = ( pose() * vec4( transformed, 1.0 ) ).xyz;\n\tworn = vec2( transformed.y, walk.w );' );

	};

	material.onBeforeCompile = shader => {

		dress( shader );
		shader.fragmentShader = WEAR + shader.fragmentShader.replace( '#include <map_fragment>', `#include <map_fragment>
	{
		float light = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), least = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) );
		float cloth = ( 1.0 - smoothstep( 0.045, 0.11, light ) ) * ( 1.0 - smoothstep( 0.012, 0.04, diffuseColor.r - diffuseColor.b ) ) * smoothstep( 0.1, 0.16, worn.x ) * ( 1.0 - smoothstep( 1.4, 1.46, worn.x ) );
		vec3 dyed = worn.x > 0.98 ? dye( worn.y * 7.13 ) : bottoms( worn.y * 3.71 );
		diffuseColor.rgb = mix( diffuseColor.rgb * 1.35, dyed * ( 0.36 + ( light + least ) * 4.5 ), cloth );
	}` );
		if ( ! dark ) return;
		shader.uniforms.cityDark = dark;
		shader.fragmentShader = 'uniform float cityDark;\n' + shader.fragmentShader.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.95, 0.86 ) * ( 0.34 + 0.2 * worn.x ) * cityDark;' );

	};

	material.customProgramCacheKey = () => dark ? 'crowd-dyed-lit' : 'crowd-dyed';
	const depth = new MeshDepthMaterial( { depthPacking: RGBADepthPacking } );
	depth.onBeforeCompile = dress;
	depth.customProgramCacheKey = () => 'crowd-depth';
	return { material, depth };

}

/**
 * @param crowd loadCrowd()'s
 * @param net roadnet.js's streets
 * @param at the ground's height at (east, north)
 * @param onWalk whether a spot's on a raised sidewalk; built whether it's in a building; roadsNear
 *   whether it's on a road; region the place's (regions.js);
 *   stands where people stand about (plazas.js), past( e, n ) how far from the kerb they keep there, to get by what's in the way (new-york-kerb.js)
 */
export function buildWalkers( crowd, net, at, { onWalk = () => false, built = () => false, roadsNear = () => false, region = null, stands = [], past = null } = {} ) {

	const { count: most, apart, least = 0.18 } = THRONGS[ region ] ?? { count: COUNT };

	const group = new Group();
	group.name = 'walkers';
	const { material, depth } = crowdPaint( crowd );
	const strollers = createStrollers( net, most, REACH, ( e, n, leaping ) => built( e, n ) || ! leaping && roadsNear( e, n ), Math.random, apart, { stands, most: TOUCH ? 28 : 170, past } );
	const { folk } = strollers, kinds = Math.min( KINDS, crowd.kinds.length );
	const meshes = Array.from( { length: kinds }, ( _, kind ) => {

		const total = folk.filter( walker => walker.id % kinds === kind ).length;
		// (The person's own points, shared: only who walks how is this crowd's.)
		const geometry = Object.assign( new BufferGeometry(), { boundingSphere: crowd.kinds[ kind ].boundingSphere } );
		for ( const [ name, attribute ] of Object.entries( crowd.kinds[ kind ].attributes ) ) geometry.setAttribute( name, attribute );
		geometry.setIndex( crowd.kinds[ kind ].index );
		geometry.setAttribute( 'walk', new InstancedBufferAttribute( new Float32Array( total * 4 ), 4 ).setUsage( DynamicDrawUsage ) );
		const mesh = new InstancedMesh( geometry, material, total );
		mesh.customDepthMaterial = depth;
		mesh.castShadow = ! TOUCH;
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		mesh.count = 0;
		group.add( mesh );
		return mesh;

	} );
	const m = new Matrix4(), q = new Quaternion(), v = new Vector3(), up = new Vector3( 0, 1, 0 ), one = new Vector3( 1, 1, 1 );

	// How busy it is here, 0 to 1: by the lights and the big streets around.
	let busy = 0.5, asked = 0;
	const bustle = ( east, north ) => {

		let found = 0;
		for ( const edge of net.near( east, north, 130 ) ) found += ( edge.a.junction?.control === 'signal' ? 0.05 : 0 ) + ( edge.width >= 11 ? 0.025 : 0.01 );
		return Math.min( 1, least + found );

	};

	return {
		// Who walks how let go of, and not the people's own shapes, which other crowds share.
		dispose() {

			for ( const { geometry } of meshes ) {

				for ( const name of Object.keys( geometry.attributes ) ) if ( name !== 'walk' ) geometry.deleteAttribute( name );
				geometry.setIndex( null );
				geometry.dispose();

			}

		},
		group, folk, strollers, crossing: strollers.crossing, near: strollers.near, count: folk.length,
		update( camera, dt, driver = null, traffic = null, trains = null ) {

			// (drowned: main.js's, while the streets are deep under a flood.)
			for ( const mesh of meshes ) mesh.visible = ! this.drowned;
			if ( this.drowned ) return;
			const east = - camera.x, north = camera.z;
			asked -= dt;
			if ( asked <= 0 ) busy = bustle( east, north ), asked = 2;
			const player = driver?.active && ! driver.aircraft?.on && Number.isFinite( driver.east + driver.north ) ? driver : null;
			strollers.update( Math.min( dt, 0.1 ), { east, north, player, cars: traffic?.cars, clock: traffic?.clock ?? 0, busy, rails: trains?.rails } );
			for ( const mesh of meshes ) mesh.count = 0;
			for ( const walker of folk ) {

				if ( ! walker.on ) continue;
				// Up onto the sidewalk and down off it, not all at once.
				if ( ! ( Math.hypot( walker.e - walker.fe, walker.n - walker.fn ) < 0.3 ) ) {

					walker.fe = walker.e;
					walker.fn = walker.n;
					walker.lift = onWalk( walker.e, walker.n ) ? 0.36 : roadsNear( walker.e, walker.n ) ? 0.2 : 0.15;

				}

				const ground = walker.high ?? at( walker.e, walker.n ) + walker.lift;
				walker.y = walker.y === undefined || Math.abs( walker.y - ground ) > 1.5 ? ground : walker.y + ( ground - walker.y ) * Math.min( 1, dt * 9 );
				walker.phase = ( ( walker.phase ?? walker.id * 0.37 % 1 ) + walker.speed * dt / ( walker.speed > 2.5 ? STRIDE * 1.5 : STRIDE ) ) % 1;
				walker.stir = ( walker.stir ?? 1 ) + ( ( walker.speed > 0.25 ? 1 : 0 ) - ( walker.stir ?? 1 ) ) * Math.min( 1, dt * 7 );
				const kind = walker.id % kinds, mesh = meshes[ kind ], i = mesh.count ++;
				mesh.setMatrixAt( i, m.compose( v.set( - walker.e, walker.y, walker.n ), q.setFromAxisAngle( up, - walker.heading ), one ) );
				mesh.geometry.attributes.walk.setXYZW( i, kind * FRAMES, walker.phase, walker.stir, walker.id * 0.618 % 1 );

			}

			for ( const mesh of meshes ) {

				mesh.visible = mesh.count > 0;
				if ( ! mesh.count ) continue;
				mesh.instanceMatrix.needsUpdate = true;
				mesh.geometry.attributes.walk.needsUpdate = true;

			}

		},
	};

}
