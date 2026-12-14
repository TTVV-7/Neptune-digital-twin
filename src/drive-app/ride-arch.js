import { Group, MathUtils, Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { bearingOf } from './ride-route.js';

// A set route's finish arch (ride-mode.js): the arch standing across the road where the route ends,
// facing the way the rider comes, so the finish is seen coming up the last climb. The model is built
// in Blender (scripts/blender/finish-arch.py, packed by scripts/pack-ride-arch.mjs): 11.4 m across,
// 10 m clear between its pillars, 6.2 m to the top of its beam, its feet on y = 0, ridden through
// along its z.
//
// It first stands at the route's own height (the DEM's, put onto the ellipsoid by how far the start's
// differ: `lift`), then on the tiles' ground once they've loaded round it: rays straight down at its
// middle and its feet (the middle of the three), again every PROBE_EVERY s while the bike is within
// PROBE_NEAR m, as nearer tiles come in; within PROBE_TRUST m of the route's height (DEM heights are
// good to a few metres: a ray that finds more is a tile not loaded yet, or the sea).

export const ARCH_FILE = 'ride/finish-arch.glb';
// Where along the route it stands: this far before its end (follow() calls the ride done 3 m short).
export const ARCH_BACK = 3;
// Its feet, either side of its middle (m).
export const ARCH_FEET = 5.35;
export const PROBE_NEAR = 1500;
export const PROBE_EVERY = 1;
// How far (m) the ground found may be from the route's own height, put onto the ellipsoid.
export const PROBE_TRUST = 25;

let loading = null;
function loadArch() {

	loading ??= new GLTFLoader().setMeshoptDecoder( MeshoptDecoder )
		.loadAsync( new URL( `/${ ARCH_FILE }`, document.baseURI ).href )
		.then( gltf => {

			gltf.scene.traverse( o => {

				if ( ! o.isMesh ) return;
				o.castShadow = true;
				o.receiveShadow = true;
				// (Not something a car's rays stand on, or a challenge's.)
				o.raycast = () => {};

			} );
			return gltf.scene;

		} )
		.catch( error => {

			loading = null;
			throw error;

		} );
	return loading;

}

// Where it stands and the way it faces: { lat, lon, height (the route's), bearing (the way ridden) }.
export function archSpot( route ) {

	const along = Math.max( 0, route.length - ARCH_BACK );
	const [ lat, lon, height ] = route.at( along );
	const bearing = bearingOf( route.at( Math.max( 0, along - 20 ) ), route.at( route.length ) );
	return { lat, lon, height, bearing };

}

// Destinations (lat, lon) `m` m from a spot on a bearing, near enough flat for a few metres.
function offsetSpot( lat, lon, bearing, m ) {

	const b = bearing * MathUtils.DEG2RAD;
	const dn = Math.cos( b ) * m, de = Math.sin( b ) * m;
	return [ lat + dn / 111320, lon + de / ( 111320 * Math.cos( lat * MathUtils.DEG2RAD ) ) ];

}

// The middle of three numbers (the probes that found ground), or the lower of two, or the one.
export function groundOf( found ) {

	const ys = found.filter( y => y !== null && Number.isFinite( y ) ).sort( ( a, b ) => a - b );
	if ( ! ys.length ) return null;
	return ys.length === 3 ? ys[ 1 ] : ys[ 0 ];

}

// createFinishArch( { scene, globe, ground } ): show( route, lift ), hide(), frame( dt, driver ).
export function createFinishArch( { scene, globe, ground } ) {

	const holder = new Group();
	holder.name = 'ride-finish-arch';
	holder.visible = false;
	holder.matrixAutoUpdate = false;
	scene.add( holder );
	let shown = null, probeIn = 0;
	const _a = new Vector3(), _b = new Vector3(), _up = new Vector3(), _x = new Vector3(), _z = new Vector3();
	const _m = new Matrix4();

	const sceneOf = ( lat, lon, height, out ) => {

		globe.earth.updateWorldMatrix( true, false );
		globe.ellipsoid.getCartographicToPosition( lat * MathUtils.DEG2RAD, lon * MathUtils.DEG2RAD, height, out );
		return out.applyMatrix4( globe.earth.matrixWorld );

	};

	// Stood at `height` (m over the ellipsoid) at its spot, its y up the ground's, its z the way ridden.
	function place( height ) {

		const { lat, lon, bearing } = shown.spot;
		const at = sceneOf( lat, lon, height, _a ).clone();
		_up.copy( sceneOf( lat, lon, height + 1, _b ) ).sub( at ).normalize();
		const [ flat, flon ] = offsetSpot( lat, lon, bearing, 10 );
		_z.copy( sceneOf( flat, flon, height, _b ) ).sub( at );
		_z.addScaledVector( _up, - _z.dot( _up ) ).normalize();
		_x.crossVectors( _up, _z ).normalize();
		_m.makeBasis( _x, _up, _z ).setPosition( at );
		holder.matrix.copy( _m );
		holder.matrixWorldNeedsUpdate = true;
		shown.height = height;

	}

	return {
		get shown() {

			return shown;

		},
		get object() {

			return holder;

		},
		// On a route: the arch at its finish. `lift` (m) puts the route's heights onto the ellipsoid.
		async show( route, lift = 0 ) {

			const spot = archSpot( route );
			shown = { route, spot, height: spot.height + lift, guess: spot.height + lift, probed: false };
			probeIn = 0;
			const mine = shown;
			let model;
			try {

				model = await loadArch();

			} catch ( error ) {

				console.warn( 'Finish arch not loaded', error );
				return;

			}

			if ( shown !== mine ) return;
			if ( ! holder.children.length ) holder.add( model );
			place( shown.height );
			holder.visible = true;

		},
		hide() {

			shown = null;
			holder.visible = false;

		},
		// Its ground, probed while the bike's near (driver: east and north of the scene's middle; the
		// scene's x is west).
		frame( dt, driver ) {

			if ( ! shown || ! holder.visible || ! ground ) return;
			probeIn -= dt;
			if ( probeIn > 0 ) return;
			probeIn = PROBE_EVERY;
			// (Placed again from where it is on the Earth first: the scene's frame may have moved, a
			// drop-in elsewhere.)
			place( shown.height );
			const m = holder.matrix.elements;
			const x = m[ 12 ], z = m[ 14 ];
			if ( driver && Math.hypot( - x - driver.east, z - driver.north ) > PROBE_NEAR ) return;
			// Its middle and feet in the scene (the feet along its x).
			const found = [ 0, - ARCH_FEET, ARCH_FEET ].map( dx => ground.heightAt( x + m[ 0 ] * dx, z + m[ 2 ] * dx ) );
			const y = groundOf( found );
			if ( y === null ) return;
			// From the scene's y at its middle to a height over the ellipsoid: up its own up, near enough.
			const dy = y - m[ 13 ];
			if ( Math.abs( dy ) < 0.05 ) return;
			// (Far off the route's own height, it's not the road: a tile not in yet, the sea under it.)
			const off = shown.height + dy / Math.max( m[ 5 ], 0.5 ) - shown.guess;
			if ( Math.abs( off ) > PROBE_TRUST ) return;
			place( shown.height + dy / Math.max( m[ 5 ], 0.5 ) );
			shown.probed = true;

		},
	};

}
