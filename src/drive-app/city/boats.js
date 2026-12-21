import { Box3, BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// City Drive's own boats (kit/boats.glb, modelled in Sculta and packed by
// scripts/make-city-boats.mjs): a speedboat (runabout), a sloop (sailing), a cabin cruiser
// (pleasure) and a fishing boat, each a node of that name, the bow along +z, up +y, the waterline at
// y 0, at its real size. Its materials' names say what paints them: 'hull', 'band' and 'top' take
// the boat's paint, the rest keep their own colour. A boat comes out as one geometry with its
// colours on its points, so every boat of a kind and paint is one draw, as the game's ships are
// (ship-art.js, which the harbour still uses for the kinds there's no model of here).

const URL = 'cities/kit/boats.glb';
let kinds = null;
const v = new Vector3();
let loading = null;

// Loads the boats (once): resolves with true once boatArt() can answer.
export function loadBoats() {

	loading ??= new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( URL ).then( gltf => {

		kinds = new Map();
		gltf.scene.updateMatrixWorld( true );
		for ( const node of gltf.scene.children ) {

			const parts = [];
			const hull = new Box3();
			node.traverse( mesh => {

				if ( ! mesh.isMesh ) return;
				// (Packed positions are whole numbers scaled by the mesh's matrix: made plain here.)
				const packed = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
				const from = packed.attributes.position, plain = new Float32Array( from.count * 3 );
				for ( let i = 0; i < from.count; i ++ ) v.fromBufferAttribute( from, i ).applyMatrix4( mesh.matrixWorld ).toArray( plain, i * 3 );
				const geometry = new BufferGeometry().setAttribute( 'position', new BufferAttribute( plain, 3 ) );
				geometry.computeVertexNormals();
				const slot = mesh.material.name.replace( /\.\d+$/, '' );
				if ( slot === 'hull' ) hull.union( new Box3().setFromBufferAttribute( geometry.attributes.position ) );
				parts.push( { geometry, slot, colour: mesh.material.color.clone() } );

			} );
			if ( parts.length && ! hull.isEmpty() ) kinds.set( node.name, { parts, length: hull.max.z - hull.min.z, beam: hull.max.x - hull.min.x, middle: ( hull.max.z + hull.min.z ) / 2 } );

		}

		return kinds.size > 0;

	} ).catch( err => { console.warn( 'City Drive: no boat models', err ); return false; } );
	return loading;

}

// A boat of `spec` (kind, length, beam: m) in `paint` ({ hull, band, top }), as ship-art.js's
// shipArt gives one: { geometry }, its middle over the origin; null if there's no such model.
export function boatArt( spec, paint ) {

	const art = kinds?.get( spec.kind );
	if ( ! art ) return null;
	const along = spec.length / art.length, across = spec.beam / art.beam, up = Math.sqrt( along * across );
	const colour = new Color();
	const parts = art.parts.map( ( { geometry, slot, colour: own } ) => {

		const g = geometry.clone();
		g.translate( 0, 0, - art.middle );
		g.scale( across, up, along );
		g.computeVertexNormals();
		if ( paint?.[ slot ] !== undefined ) colour.set( paint[ slot ] );
		else colour.copy( own );
		const colours = new Float32Array( g.attributes.position.count * 3 );
		for ( let i = 0; i < colours.length; i += 3 ) { colours[ i ] = colour.r; colours[ i + 1 ] = colour.g; colours[ i + 2 ] = colour.b; }
		g.setAttribute( 'color', new BufferAttribute( colours, 3 ) );
		return g;

	} );
	return { geometry: mergeGeometries( parts ) };

}
