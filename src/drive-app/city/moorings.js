import { Euler, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { shipArt } from '../ship-art.js';

// The harbour's moored boats and berthed ships: hundreds of them, each kind and paint drawn as one, the
// few nearest the camera with their whole model and the rest with their light one (ship-art.js has
// both). A square's worth of light ones is a mesh, shown by distance as the rest of the harbour's
// things are; the whole ones share a mesh a kind and paint, filled again as the camera moves, and each
// boat in it is left out of its square's.

const NONE = new Matrix4().makeScale( 0, 0, 0 );

/**
 * @param group, cells the harbour's: what's drawn, and the squares it shows by distance
 * @param material ship-art.js's shipMaterial
 * @param near how close (m, from the boat's middle) one is drawn whole, for its length: ( long ) => m
 * @param most the most drawn whole at once (the nearest)
 */
export function createMoorings( group, cells, material, { near, most } ) {

	const kinds = new Map();
	const boats = [];
	const last = new Vector3( Infinity, 0, 0 );
	const meshes = [];
	let whole = [], level = 0;

	return {

		boats,

		// A boat of `spec` (kind, length, beam) in `paint` ({ hull, band, top }, one object a paint) with
		// its middle at (east, north) and its bow at `heading`; false if there's no model of it; else the boat.
		add( spec, paint, e, n, heading, { size = 300, range } ) {

			const { kind, length, beam } = spec;
			let of = kinds.get( kind );
			if ( ! of ) kinds.set( kind, of = new Map() );
			let look = of.get( paint );
			if ( ! look ) of.set( paint, look = { full: shipArt( spec, paint ), far: shipArt( spec, paint, true ), length, beam, squares: new Map(), count: 0, size, range } );
			if ( ! look.full ) return false;
			// (The same kind in another size: the first one's geometry, stretched.)
			const along = length / look.length, across = beam / look.beam;
			const matrix = new Matrix4().compose( new Vector3( - e, 0, n ), new Quaternion().setFromEuler( new Euler( 0, - heading, 0 ) ), new Vector3( across, Math.sqrt( along * across ), along ) );
			const key = `${ Math.floor( e / size ) },${ Math.floor( n / size ) }`;
			let square = look.squares.get( key );
			if ( ! square ) look.squares.set( key, square = { boats: [], mesh: null } );
			const boat = { look, square, i: square.boats.length, matrix, x: - e, z: n, near: near( length ), far: 0 };
			square.boats.push( boat );
			boats.push( boat );
			look.count ++;
			return boat;

		},

		build() {

			for ( const of of kinds.values() ) for ( const look of of.values() ) {

				if ( ! look.full ) continue;
				const { size, range } = look;
				for ( const [ key, square ] of look.squares ) {

					const mesh = square.mesh = new InstancedMesh( look.far.geometry, material, square.boats.length );
					for ( const boat of square.boats ) mesh.setMatrixAt( boat.i, boat.matrix );
					mesh.computeBoundingSphere();
					mesh.castShadow = mesh.receiveShadow = true;
					mesh.visible = false;
					const [ cx, cy ] = key.split( ',' ).map( Number );
					cells.push( { mesh, range, half: size * 0.7, x: - ( cx + 0.5 ) * size, z: ( cy + 0.5 ) * size } );
					group.add( mesh );
					meshes.push( mesh );

				}

				const mesh = look.mesh = new InstancedMesh( look.full.geometry, material, Math.min( most, look.count ) );
				mesh.castShadow = mesh.receiveShadow = true;
				mesh.count = 0;
				mesh.visible = false;
				group.add( mesh );
				meshes.push( mesh );

			}

		},

		// Each frame: they ride the tide, and the whole ones are chosen again once the camera has moved a
		// few metres.
		update( camera, tide = 0 ) {

			// (Straight into the meshes' own matrices: the harbour's group doesn't work its children's out.)
			if ( Math.abs( tide - level ) > 0.004 ) {

				level = tide;
				for ( const mesh of meshes ) mesh.matrixWorld.elements[ 13 ] = tide;

			}

			if ( Math.hypot( camera.x - last.x, camera.z - last.z ) < 5 && Math.abs( camera.y - last.y ) < 5 ) return;
			last.copy( camera );
			const close = [];
			for ( const boat of boats ) {

				boat.far = Math.hypot( boat.x - camera.x, boat.z - camera.z, camera.y );
				if ( boat.far < boat.near ) close.push( boat );

			}

			if ( close.length > most ) close.sort( ( a, b ) => a.far - b.far ).length = most;
			const changed = new Set(), now = new Set( close ), before = new Set( whole );
			for ( const boat of whole ) if ( ! now.has( boat ) ) {

				boat.square.mesh.setMatrixAt( boat.i, boat.matrix );
				changed.add( boat.square.mesh );

			}

			for ( const boat of close ) if ( ! before.has( boat ) ) {

				boat.square.mesh.setMatrixAt( boat.i, NONE );
				changed.add( boat.square.mesh );

			}

			whole = close;
			if ( ! changed.size ) return;
			for ( const mesh of changed ) mesh.instanceMatrix.needsUpdate = true;
			for ( const of of kinds.values() ) for ( const { mesh } of of.values() ) if ( mesh ) mesh.count = 0;
			for ( const { look: { mesh }, matrix } of close ) mesh.setMatrixAt( mesh.count ++, matrix );
			for ( const of of kinds.values() ) for ( const { mesh } of of.values() ) {

				if ( ! mesh ) continue;
				mesh.visible = mesh.count > 0;
				if ( ! mesh.count ) continue;
				mesh.instanceMatrix.needsUpdate = true;
				mesh.computeBoundingSphere();

			}

		},

		// How many are drawn whole now (for tests).
		get whole() {

			return whole.length;

		},

	};

}
