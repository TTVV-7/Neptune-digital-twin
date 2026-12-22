import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { packed } from '../city/packed.js';
import { getEnvironment } from '../reflection.js';

// The rides drawn in code, modelled again in Blender (scripts/blender/<id>.py, packed by
// scripts/pack-ride-art.mjs into drive/public/rides/<id>.glb): smoother bodywork, a proper driver,
// shade baked into the vertices' colours. Each GLB's top nodes are the ride's parts by name (body,
// head, wheel_front, ...); a ride's dress() puts them in place of the parts its code drew, which
// stay as they are if the file can't be had (offline, a test page), so a ride is never missing.
//
// A material's name says what the Garage does with it (paint.js): 'paint' is the bodywork's paint,
// 'rim' the rims', and one whose name starts 'decal' (a bus's white roof) takes the Garage's decals
// but not its paint. Materials are shared by every copy, as parts.js's are.

const loads = new Map();
let loader = null;

// The ride's art (its GLB's scene), loaded once: null if it can't be had.
export function loadArt( id ) {

	if ( ! loads.has( id ) ) {

		loader ??= packed( new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ) );
		const url = new URL( `/rides/${ id }.glb`, globalThis.document?.baseURI ?? 'http://localhost/' ).href;
		loads.set( id, loader.loadAsync( url ).then( gltf => {

			gltf.scene.traverse( o => {

				if ( ! o.isMesh ) return;
				o.castShadow = true;
				o.receiveShadow = true;
				for ( const material of [ o.material ].flat() ) {

					material.userData.shared = true;
					// Metal (chrome, rims, foil) shines with the sky the paint does, not black.
					if ( material.metalness >= 0.5 && ! material.envMap && globalThis.document ) material.envMap = getEnvironment();
					const name = material.name.replace( /\.\d+$/, '' );
					if ( name === 'paint' ) o.userData.paint = 'body';
					else if ( name === 'rim' ) o.userData.paint = 'rim';
					else if ( name.startsWith( 'decal' ) ) o.userData.decalable = true;

				}

			} );
			return gltf.scene;

		}, error => {

			console.warn( `No Blender art for ${ id }`, error );
			loads.delete( id );
			return null;

		} ) );

	}

	return loads.get( id );

}

// A copy of a part (a node of the art, by name), sharing its geometry and materials: null if there's
// no such part.
export function partOf( art, name ) {

	const node = art?.getObjectByName( name );
	if ( ! node ) return null;
	const copy = node.clone( true );
	copy.position.set( 0, 0, 0 );
	copy.rotation.set( 0, 0, 0 );
	copy.scale.set( 1, 1, 1 );
	return copy;

}

// Where a part's node stood in the art (its pivot), as [ x, y, z ].
export function pivotOf( art, name ) {

	const node = art?.getObjectByName( name );
	return node ? node.position.toArray() : [ 0, 0, 0 ];

}

// Take everything out of a group but its child groups listed in `keep`, freeing the geometry the code
// made for it (its materials are shared).
export function empty( group, keep = [] ) {

	for ( const child of [ ...group.children ] ) {

		if ( keep.includes( child ) ) continue;
		group.remove( child );
		child.traverse( o => o.geometry?.dispose() );

	}

}

// Fill a wheel's spinner with the art's wheel: its outside toward +x as modelled, mirrored on the
// left (side -1).
export function fillWheel( spinner, art, name, side ) {

	const wheel = partOf( art, name );
	if ( ! wheel ) return false;
	empty( spinner );
	if ( side < 0 ) wheel.scale.x = - 1;
	spinner.add( wheel );
	return true;

}

// A ride's build, dressed in its art once that's loaded: build() as before, then dress( model, art )
// (which may be async).
export function withArt( id, build, dress ) {

	return async () => {

		const model = build();
		const art = await loadArt( id );
		if ( art ) {

			try {

				await dress( model, art );

			} catch ( error ) {

				console.warn( `Couldn't dress ${ id } in its Blender art`, error );

			}

		}

		return model;

	};

}

// Dress a ride drawn in code whose build lists its parts (userData.parts: its `shell`, the group its
// bodywork is in, and its wheels' `spinners`, each { spinner, front, side }): its art's body in place
// of the shell's meshes (straight in it, where the Garage's decals go), and its wheels in the
// spinners. What else is in the shell as a group (its driver, a steering wheel, anything that moves)
// stays. Its `swaps` ({ group, name, side }) are other moving parts: each group's meshes give way
// to the art's part by that name (at the group's pivot; mirrored if side < 0), its groups stay.
export function dressShell( ride, art ) {

	const { shell, spinners, swaps } = ride.userData.parts ?? {};
	const body = partOf( art, 'body' );
	if ( ! shell || ! body ) return;
	for ( const { spinner, front, side } of spinners ?? [] ) fillWheel( spinner, art, front ? 'wheel_front' : 'wheel_rear', side );
	for ( const { group, name, side = 1 } of swaps ?? [] ) {

		const part = partOf( art, name );
		if ( ! part ) continue;
		empty( group, group.children.filter( child => ! child.isMesh ) );
		if ( side < 0 ) part.scale.x = - 1;
		group.add( part );

	}

	empty( shell, shell.children.filter( child => ! child.isMesh ) );
	shell.add( body );
	shell.updateMatrixWorld( true );
	const meshes = [];
	body.traverse( o => o.isMesh && meshes.push( o ) );
	for ( const mesh of meshes ) shell.attach( mesh );
	shell.remove( body );

}
