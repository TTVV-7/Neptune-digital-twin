import { DataTexture, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, RGBAFormat, Vector3 } from 'three';

// A soft dark patch on the ground under the vehicle while it's driven (World Drive's feel, with the
// Driver's effects): Google's 3D tiles are drawn as photographed and nothing casts a shadow on them,
// so without one a car looked pasted on, floating over the road. Since 2026-12-14 the sun casts the
// vehicle's real shadow (drive-sun-shadow.js), and this is only what's left under it whatever the
// sun does: the sky's light shut out under the body, close to the ground (on a grey day, at night or
// in a building's shade, all the shadow there is). The size of its box, laid on the ground under its
// middle: tilted with it while it's on the ground, level (turned only) once it leaves it, fading and
// spreading as it goes up, gone by FADE_TOP m. One quad and one small texture made in code: nothing to
// load, no rays of its own (drive.js keeps `underfoot`, the ground its wheels looked for this step).

// How dark it is on the ground (0..1), how far up (m) it has faded out, and how much wider it is by then.
const DARK = 0.5;
const FADE_TOP = 4;
const SPREAD = 0.8;
// Lifted off the ground (m), as skid marks are, so the map's bumps don't swallow it.
const LIFT = 0.06;
// Bigger than the box by this much (its soft edge is outside the body), shorter across than along.
const WIDE = 1.35;
const LONG = 1.2;
const SIZE = 64;

const UP = new Vector3( 0, 1, 0 );
const _centre = new Vector3();
const _forward = new Vector3();
const _q = new Quaternion();
const _parent = new Quaternion();

let texture = null;

// A rounded rectangle's soft shadow, darkest in the middle and fading out to its edge.
function shadowTexture() {

	if ( texture ) return texture;
	const data = new Uint8Array( SIZE * SIZE * 4 );
	for ( let y = 0; y < SIZE; y ++ ) {

		for ( let x = 0; x < SIZE; x ++ ) {

			const u = Math.abs( ( x + 0.5 ) / SIZE * 2 - 1 );
			const v = Math.abs( ( y + 0.5 ) / SIZE * 2 - 1 );
			// A superellipse: square-ish, with round corners.
			const d = Math.pow( Math.pow( u, 4 ) + Math.pow( v, 4 ), 0.25 );
			const a = 1 - smooth( 0.45, 1, d );
			data[ ( y * SIZE + x ) * 4 + 3 ] = Math.round( 255 * a );

		}

	}

	texture = new DataTexture( data, SIZE, SIZE, RGBAFormat );
	texture.magFilter = texture.minFilter = LinearFilter;
	texture.needsUpdate = true;
	return texture;

}

function smooth( from, to, x ) {

	const t = Math.min( 1, Math.max( 0, ( x - from ) / ( to - from ) ) );
	return t * t * ( 3 - 2 * t );

}

export function createDriveShadow( root, driver ) {

	const material = new MeshBasicMaterial( {
		color: 0x000000,
		map: shadowTexture(),
		transparent: true,
		opacity: 0,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: - 2,
		polygonOffsetUnits: - 4,
		fog: true,
	} );
	const mesh = new Mesh( new PlaneGeometry( 1, 1 ).rotateX( - Math.PI / 2 ), material );
	mesh.name = 'drive-shadow';
	mesh.visible = false;
	// Drawn after the ground (as the skid marks are: a tile fading in is see-through, and drawn after
	// the shadow it hid it); never caught by a ray.
	mesh.renderOrder = 1;
	mesh.raycast = () => {};
	mesh.frustumCulled = false;
	root.add( mesh );

	return {

		mesh,

		update( d ) {

			const pivot = d.entry?.pivot;
			const ground = d.underfoot;
			// Not on the water (the hovercraft's spray says where it is) or with no ground under it.
			if ( ! pivot || ground === null || ground === undefined || ( d.floats && d.onWater ) ) {

				mesh.visible = false;
				return;

			}

			pivot.updateWorldMatrix( true, false );
			// Under the middle of its box (a long vehicle stands well off its middle), at the ground's height.
			_centre.copy( d.centre ?? _centre.set( 0, 0, 0 ) ).divideScalar( d.scale || 1 ).setY( 0 );
			pivot.localToWorld( _centre );
			const high = Math.max( 0, _centre.y - ground );
			const fade = 1 - smooth( 0.3, FADE_TOP, high );
			if ( fade <= 0.01 ) {

				mesh.visible = false;
				return;

			}

			_centre.y = ground + LIFT;
			// On the ground, tilted as it is; off it, level and turned the way it faces.
			pivot.getWorldQuaternion( _q );
			if ( ! d.grounded || d.flying || d.air ) {

				_forward.set( 0, 0, 1 ).applyQuaternion( _q ).setY( 0 );
				_q.setFromAxisAngle( UP, _forward.lengthSq() > 1e-6 ? Math.atan2( _forward.x, _forward.z ) : 0 );

			}

			const parent = mesh.parent;
			parent.updateWorldMatrix( true, false );
			parent.worldToLocal( mesh.position.copy( _centre ) );
			mesh.quaternion.copy( parent.getWorldQuaternion( _parent ).invert().multiply( _q ) );
			const spread = 1 + SPREAD * ( 1 - fade );
			mesh.scale.set( d.width * WIDE * spread, 1, d.length * LONG * spread );
			material.opacity = DARK * fade * fade;
			mesh.visible = true;

		},

		dispose() {

			mesh.removeFromParent();
			mesh.geometry.dispose();
			material.dispose();

		},

	};

}
