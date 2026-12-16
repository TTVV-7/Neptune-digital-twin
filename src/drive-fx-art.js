import { BufferGeometry, Float32BufferAttribute, RepeatWrapping, Sphere, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// The boost's flame, smoke and fire as Blender made them (scripts/blender/boost-fx.py, packed by
// scripts/pack-ride-art.mjs and scripts/pack-boost-fx.py), in place of the ones drive-fx.js draws in
// code: those stay until these have loaded, and for good if they can't be had (offline, a test page
// with nothing but the app's own files), so a boost is never missing its flame.
//
// The flame (rides/fx-flame.glb): an outer plume and a white-hot core, each a fluted, twisting shell
// that swells out of the nozzle and tapers to a point, as long as the code's cones, its brightness
// fading down its length (fxShade, from its vertices' colour). Its licks of flame (a picture baked off
// a torus in Blender, so it tiles both ways) scroll down it as it burns, and its edges, where it's
// seen side on, fade out, so it reads as a glowing plume rather than a solid cone (see dressFlame).
//
// The smoke and fire (fx/smoke.png, fx/fire.png): four puffs each, rendered from a volume of noise in
// Cycles, in a row; each sprite takes one of them, turned its own way.

const art = { flame: null, smoke: null, fire: null };
const GET = [ 'getX', 'getY', 'getZ', 'getW' ];
let started = false;

// What has loaded so far (each null till then): { flame: { outer, core, map }, smoke: [ 4 textures ],
// fire: [ 4 ] }. The first call starts the loading.
export function fxArt() {

	if ( ! started && globalThis.document ) {

		started = true;
		const base = globalThis.document.baseURI;
		new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( new URL( '/rides/fx-flame.glb', base ).href ).then( gltf => {

			gltf.scene.updateMatrixWorld( true );
			const find = name => gltf.scene.getObjectByName( `${ name }-mesh` ) ?? gltf.scene.getObjectByName( name );
			const outer = find( 'flame-outer' );
			const core = find( 'flame-core' );
			const map = outer?.material?.map;
			if ( ! outer?.isMesh || ! core?.isMesh || ! map ) throw new Error( 'fx-flame.glb has no flame' );
			map.wrapS = map.wrapT = RepeatWrapping;
			art.flame = { outer: plain( outer, 1 ), core: plain( core, 0.6 ), map };

		} ).catch( error => console.warn( 'No Blender flame', error ) );
		for ( const kind of [ 'smoke', 'fire' ] ) {

			new TextureLoader().loadAsync( new URL( `/fx/${ kind }.png`, base ).href ).then( atlas => {

				atlas.colorSpace = SRGBColorSpace;
				art[ kind ] = [ 0, 1, 2, 3 ].map( i => {

					const puff = atlas.clone();
					puff.repeat.set( 0.25, 1 );
					puff.offset.set( i * 0.25, 0 );
					return puff;

				} );

			} ).catch( error => console.warn( `No Blender ${ kind }`, error ) );

		}

	}

	return art;

}

// A packed mesh as a plain one: its node's transform (the packing's quantizing) put into its
// positions, all in floats; its normals, its uv and its shade (the red of its colour) kept. Shared
// by every flame (userData.shared: never disposed), and bounded by a ball round the nozzle of
// `reach` m, as the code's cones were (see drive-fx.js).
function plain( mesh, reach ) {

	const source = mesh.geometry;
	const geometry = new BufferGeometry();
	const floats = ( attribute, size = attribute.itemSize, read = ( i, k ) => attribute[ GET[ k ] ]( i ) ) => {

		const array = new Float32Array( attribute.count * size );
		for ( let i = 0; i < attribute.count; i ++ ) for ( let k = 0; k < size; k ++ ) array[ i * size + k ] = read( i, k );
		return new Float32BufferAttribute( array, size );

	};
	geometry.setAttribute( 'position', floats( source.attributes.position ) );
	geometry.setAttribute( 'normal', floats( source.attributes.normal ) );
	geometry.setAttribute( 'uv', floats( source.attributes.uv ) );
	const colour = source.attributes.color;
	geometry.setAttribute( 'fxShade', colour ? floats( colour, 1 ) : floats( source.attributes.position, 1, () => 1 ) );
	if ( source.index ) geometry.setIndex( [ ...source.index.array ] );
	geometry.applyMatrix4( mesh.matrixWorld );
	geometry.boundingSphere = new Sphere( new Vector3(), reach );
	geometry.userData.shared = true;
	return geometry;

}

// Puts the Blender flame on one of drive-fx.js's cones (its mesh, with its MeshBasicMaterial): its
// shape, and a material that draws its licks and soft edges. `licks`: how much the licks show (the
// core's less than the plume's, so it stays solid); `speed`: how fast they run down it (repeats a
// second). Returns what to call each frame with the time gone, to run them down.
export function dressFlame( mesh, geometry, map, { licks = 1, speed = 2, turn = 0.15, repeat = 2 } = {} ) {

	mesh.geometry = geometry;
	const material = mesh.material;
	const uniforms = {
		fxMap: { value: map },
		fxRepeat: { value: { x: repeat, y: 1 } },
		fxOffset: { value: { x: Math.random(), y: Math.random() } },
		fxLicks: { value: licks },
	};
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, uniforms );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute float fxShade;
uniform vec2 fxRepeat;
uniform vec2 fxOffset;
varying float vFxShade;
varying vec2 vFxUv;
varying vec3 vFxNormal;
varying vec3 vFxView;` )
			.replace( '#include <project_vertex>', `#include <project_vertex>
vFxShade = fxShade;
vFxUv = uv * fxRepeat + fxOffset;
vFxNormal = normalize( normalMatrix * normal );
vFxView = normalize( - mvPosition.xyz );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
uniform sampler2D fxMap;
uniform float fxLicks;
varying float vFxShade;
varying vec2 vFxUv;
varying vec3 vFxNormal;
varying vec3 vFxView;` )
			.replace( '#include <map_fragment>', `#include <map_fragment>
// Seen side on, its edge fades out; its licks brighten and thin it down its length.
float fxFacing = smoothstep( 0.0, 0.75, abs( dot( normalize( vFxNormal ), normalize( vFxView ) ) ) );
float fxLick = texture2D( fxMap, vFxUv ).r;
float fxGlow = vFxShade * fxFacing * mix( 1.0, mix( 0.45, 1.55, fxLick ), fxLicks );
diffuseColor.rgb *= 1.0 + 0.5 * max( fxGlow - 1.0, 0.0 );
diffuseColor.a *= clamp( fxGlow, 0.0, 1.0 );` );

	};
	material.customProgramCacheKey = () => 'blender-flame';
	material.needsUpdate = true;
	return dt => {

		const offset = uniforms.fxOffset.value;
		offset.y = ( offset.y + speed * dt ) % 1;
		offset.x = ( offset.x + turn * dt ) % 1;

	};

}

// A sprite's picture: one of the four puffs, turned its own way.
export function dressPuff( sprite, puffs, i ) {

	sprite.material.map = puffs[ i % puffs.length ];
	sprite.material.rotation = Math.random() * Math.PI * 2;
	sprite.material.needsUpdate = true;

}
