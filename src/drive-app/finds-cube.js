// The Discovery cube (Tom, 2026-12-17: "when you reach a known point ... a cube with images on each
// side"): over the nearest Discovery within NEAR m of the car, a cube floats and slowly turns, each of
// its four sides a painting of the place (by ChatGPT through the Codex CLI): 1 the place from the
// ground, 2 from above, 3 a rover arriving, 4 its fact, pictured. drive/public/finds/cube/<id>-<n>.webp.
// Only finds in CUBES have them; the others keep just their beacon. Its pictures load when it's shown.

import { BoxGeometry, EdgesGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, Quaternion, SRGBColorSpace, TextureLoader, Vector3 } from 'three';

// The finds with painted sides (scripts/make-find-cubes.mjs's list).
export const CUBES = new Set( [
	'mars-olympus-mons', 'mars-olympus-summit', 'mars-valles-marineris', 'mars-noctis-labyrinthus', 'mars-arsia-mons', 'mars-pavonis-mons', 'mars-ascraeus-mons',
	'mars-elysium-mons', 'mars-hellas', 'mars-argyre', 'mars-badwater', 'mars-curiosity', 'mars-mount-sharp', 'mars-gale', 'mars-perseverance', 'mars-viking-1',
	'mars-pathfinder', 'mars-opportunity', 'mars-zhurong', 'mars-korolev',
] );

export const SIDES = 4;
export const sideUrl = ( id, n ) => `/finds/cube/${ id }-${ n }.webp`;

// Shown for the nearest find within NEAR m; as big along an edge as the car's distance × GROW, from
// SIZE[ 0 ] to SIZE[ 1 ] m (so it reads from a km off, as the beacons do), its middle HOVER of its
// size over the ground; turning SPIN radians a second. The small worlds scale it (finds.js's SMALL).
export const NEAR = 4000;
export const GROW = 0.07;
export const SIZE = [ 30, 140 ];
export const HOVER = 2.0;
const SPIN = 0.35;
const SMALL = { deimos: 0.4, bennu: 0.05 };
export const scaleFor = world => SMALL[ world ] ?? 1;

const Y = new Vector3( 0, 1, 0 );
const _p = new Vector3();
const _u = new Vector3();
const _q = new Quaternion();

export function createFindCube() {

	const loader = new TextureLoader();
	const ends = new MeshBasicMaterial( { color: 0xffc94d, toneMapped: false } );
	// A box's faces: +x, -x, +y, -y, +z, -z. The four upright ones are the paintings; top and bottom gold.
	const blank = () => new MeshBasicMaterial( { color: 0x1b2233, toneMapped: false } );
	const mesh = new Mesh( new BoxGeometry( 1, 1, 1 ), [ blank(), blank(), ends, ends, blank(), blank() ] );
	mesh.name = 'finds-cube';
	mesh.visible = false;
	mesh.raycast = () => {};
	// A gold frame round its edges, so it reads as a thing put there, not a glitch in the sky.
	const frame = new LineSegments( new EdgesGeometry( new BoxGeometry( 1.02, 1.02, 1.02 ) ), new LineBasicMaterial( { color: 0xffd36b, toneMapped: false } ) );
	frame.raycast = () => {};
	mesh.add( frame );
	const upright = new Quaternion();
	let showing = null;
	let key = null;

	// Its pictures for `id` (or none: hidden).
	function paint( id ) {

		if ( id === showing ) return;
		showing = id;
		for ( const n of [ 0, 1, 4, 5 ] ) {

			mesh.material[ n ].map?.dispose();
			mesh.material[ n ].map = null;
			mesh.material[ n ].color.set( 0x1b2233 );
			mesh.material[ n ].needsUpdate = true;

		}
		if ( ! id ) return;
		[ 4, 0, 5, 1 ].forEach( ( face, i ) => loader.load( sideUrl( id, i + 1 ), texture => {

			if ( showing !== id ) return texture.dispose();
			texture.colorSpace = SRGBColorSpace;
			texture.anisotropy = 4;
			mesh.material[ face ].map = texture;
			mesh.material[ face ].color.set( 0xffffff );
			mesh.material[ face ].needsUpdate = true;

		} ) );

	}

	// Over `place` ({ id, lat, lon }, `metres` from the car) on `body` (finds.js's: { ellipsoid,
	// heightAt }) on `world`, or hidden (null).
	function show( place, body, world, metres = 0 ) {

		const id = place && CUBES.has( place.id ) ? place.id : null;
		paint( id );
		mesh.visible = !! id;
		if ( ! id ) return;
		const scale = scaleFor( world );
		const size = Math.min( Math.max( metres * GROW, SIZE[ 0 ] ), SIZE[ 1 ] ) * scale;
		const next = `${ world } ${ id } ${ Math.round( size ) }`;
		if ( key === next && mesh.userData.ground !== null ) return;
		key = next;
		const ground = body.heightAt( place.lat, place.lon );
		mesh.userData.ground = ground ?? null;
		const rad = Math.PI / 180;
		body.ellipsoid.getCartographicToPosition( place.lat * rad, place.lon * rad, ( ground ?? 0 ) + HOVER * size, _p );
		body.ellipsoid.getCartographicToPosition( place.lat * rad, place.lon * rad, ( ground ?? 0 ) + HOVER * size + 1, _u ).sub( _p ).normalize();
		upright.setFromUnitVectors( Y, _u );
		mesh.position.copy( _p );
		mesh.scale.setScalar( size );

	}

	// Turning, every frame (`clock` in s).
	function spin( clock ) {

		if ( ! mesh.visible ) return;
		mesh.quaternion.copy( upright ).multiply( _q.setFromAxisAngle( Y, clock * SPIN ) );

	}

	function dispose() {

		paint( null );
		mesh.removeFromParent();

	}

	return { mesh, show, spin, dispose, get showing() { return showing; } };

}
