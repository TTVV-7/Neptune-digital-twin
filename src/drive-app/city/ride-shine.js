import { Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PMREMGenerator, Quaternion, Scene, Vector3, BoxGeometry, CircleGeometry } from 'three';

// The ride's paint and glass in City Drive, whichever ride it is: what it mirrors is a street under today's
// sky, not a bare sky (or the main game's own surroundings, which are always an afternoon's): a row of
// building fronts right round, dark road beneath, the sky between, drawn small once whenever the sky's
// changed. Its paint gets a clear coat where it hasn't one, its glass is smooth and dark and its bright metal brighter.
// The ride's materials are copied first, so nothing of the main game's is touched. ?shine=0 leaves it as it was.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const GLASS = /glass|window|windshield|windscreen|visor/i;

export function startShine( { renderer, scene, sky } ) {

	if ( new URLSearchParams( location.search ).get( 'shine' ) === '0' ) return { dress() {}, update() {} };
	let around = null, drawnFor = null, worn = [];

	// The street round it: two rows of fronts, taller and shorter, with gaps where the sky comes down to the road.
	const street = new Scene(), fronts = new InstancedMesh( new BoxGeometry( 1, 1, 1 ), new MeshBasicMaterial(), 46 );
	const road = new Mesh( new CircleGeometry( 9.5, 24 ).rotateX( - Math.PI / 2 ).translate( 0, - 0.35, 0 ), new MeshBasicMaterial() );
	const dome = new Mesh( sky.dome.geometry, sky.dome.material );
	const shades = [];
	{

		let seed = 5;
		const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647, m = new Matrix4(), q = new Quaternion(), up = new Vector3( 0, 1, 0 );
		for ( let i = 0; i < fronts.count; i ++ ) {

			const angle = i / fronts.count * Math.PI * 2, far = 5 + random() * 2.5, gap = random() < 0.16, tall = gap ? 0.01 : 0.5 + random() * random() * 4.2;
			fronts.setMatrixAt( i, m.compose( new Vector3( Math.sin( angle ) * far, tall / 2 - 0.35, Math.cos( angle ) * far ), q.setFromAxisAngle( up, angle ), new Vector3( 0.95, tall, 0.4 ) ) );
			shades.push( [ 0.2 + random() * 0.38, random(), Math.sin( angle ), Math.cos( angle ) ] );

		}

		street.add( dome, fronts, road );

	}

	const colour = new Color(), warm = new Color( 1, 0.72, 0.42 );
	// (One generator for good, as sky.js's: a new one each time made its shaders again, a moment's hitch.)
	let pmrem = null;
	const draw = () => {

		const { horizon, sunDir, night } = sky.dome.material.uniforms;
		shades.forEach( ( [ shade, lit, x, z ], i ) => {

			// (The fronts facing the sun are sunlit; at night their windows are.)
			const facing = Math.max( 0, - ( x * sunDir.value.x + z * sunDir.value.z ) / ( sunDir.value.length() || 1 ) ) * ( 1 - night.value );
			colour.copy( horizon.value ).multiplyScalar( shade * ( 0.65 + 0.8 * facing ) );
			fronts.setColorAt( i, colour.lerp( warm, night.value * 0.3 * lit * lit ) );

		} );
		fronts.instanceColor.needsUpdate = true;
		road.material.color.copy( horizon.value ).multiplyScalar( 0.16 );
		const old = around;
		pmrem ??= new PMREMGenerator( renderer );
		around = pmrem.fromScene( street, 0, 0.1, 100, { size: 128 } );
		old?.dispose();

	};

	return {
		// The ride's own copies of its materials, made ready. (Other players' rides come here too: those of a
		// ride that's gone, or is dressed again, are let go, and no others.) `harm` (car-damage.js): what its
		// bodywork's given besides, to show a crash.
		dress( pivot, harm = null ) {

			worn = worn.filter( w => {

				const keep = w.pivot !== pivot && w.pivot.parent;
				if ( ! keep ) w.material.dispose();
				return keep;

			} );
			const copies = new Map();
			const copy = ( material, body, harmed ) => {

				const key = material?.uuid + ( body ? 'b' : '' ) + ( harmed ? 'h' : '' );
				if ( copies.has( key ) ) return copies.get( key );
				if ( ! material?.isMeshStandardMaterial ) {

					// (A plain one shines with nothing, but it's harmed all the same.)
					if ( ! harmed ) return material;
					const plain = material.clone();
					plain.onBeforeCompile = material.onBeforeCompile;
					plain.customProgramCacheKey = material.customProgramCacheKey;
					plain.userData.shared = true;
					harm.wear( plain );
					copies.set( key, plain );
					return plain;

				}

				const glass = material.transparent && material.opacity < 0.95 && ! material.map || GLASS.test( material.name );
				let made;
				if ( body && ! material.isMeshPhysicalMaterial && ! TOUCH && ! glass && material.metalness < 0.9 ) {

					made = new MeshPhysicalMaterial();
					MeshStandardMaterial.prototype.copy.call( made, material );
					made.defines = { STANDARD: '', PHYSICAL: '' };
					Object.assign( made, { clearcoat: 1, clearcoatRoughness: 0.06 } );

				} else made = material.clone();
				made.onBeforeCompile = material.onBeforeCompile;
				made.customProgramCacheKey = material.customProgramCacheKey;
				made.userData.shared = true;
				if ( glass ) { made.roughness = Math.min( made.roughness, 0.06 ); made.color.multiplyScalar( 0.6 ); if ( made.transparent ) made.opacity = Math.max( made.opacity, 0.42 ); } else if ( made.metalness > 0.6 ) made.roughness = Math.min( made.roughness, 0.3 );
				else if ( body && ! material.isMeshPhysicalMaterial ) made.roughness = Math.min( made.roughness, 0.42 );
				// (What's dull takes a little less light than what shines.)
				const share = material.envMap ? material.envMapIntensity : glass ? 1.25 : body ? 0.8 : 1, dull = made.roughness > 0.55 && ! made.clearcoat;
				if ( harmed ) harm.wear( made );
				worn.push( { material: made, pivot, share: dull ? 0.85 * share : share } );
				copies.set( key, made );
				return made;

			};
			pivot.traverse( o => {

				if ( ! o.isMesh ) return;
				const body = o.userData.paint === 'body', harmed = !! harm?.worn( o );
				o.material = Array.isArray( o.material ) ? o.material.map( m => copy( m, body, harmed ) ) : copy( o.material, body, harmed );

			} );
			drawnFor = null;

		},
		// Each frame, once the sky's set: drawn again with it (some milliseconds, every minute or so).
		update() {

			if ( ! worn.length || ! scene.environment ) return;
			if ( drawnFor !== scene.environment ) {

				drawnFor = scene.environment;
				draw();
				for ( const { material } of worn ) {

					const first = ! material.envMap;
					material.envMap = around.texture;
					if ( first ) material.needsUpdate = true;

				}

			}

			// (The weather's own dimming comes with scene.environmentIntensity: 0.55 on a clear day.)
			const lit = Math.min( 1, 0.3 + scene.environmentIntensity * 1.27 );
			for ( const { material, share } of worn ) material.envMapIntensity = share * lit;

		},
	};

}
