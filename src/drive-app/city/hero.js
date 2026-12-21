import { Color, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// The block's own street lamps, for after dark: their heads are the only things of forty points in the
// street's yellow parts (its shops' letters are the same yellow). "glowing": those parts' materials,
// lit by night (main.js).
const HEAD_POINTS = 40;
function lampsOf( scene ) {

	scene.updateMatrixWorld( true );
	const glowing = new Set(), lamps = [], at = new Vector3();
	scene.traverse( o => {

		if ( ! o.isMesh || o.material?.name !== 'Lettering' ) return;
		glowing.add( o.material );
		if ( ! /^Water_Street/.test( o.name ) ) return;
		const { position } = o.geometry.attributes, heads = [];
		for ( let i = 0; i < position.count; i ++ ) {

			at.fromBufferAttribute( position, i ).applyMatrix4( o.matrixWorld );
			let head = heads.find( h => Math.hypot( h.x - at.x, h.z - at.z ) < 0.6 );
			if ( ! head ) heads.push( head = { x: at.x, z: at.z, points: 0, low: Infinity, high: - Infinity } );
			head.points ++;
			head.low = Math.min( head.low, at.y );
			head.high = Math.max( head.high, at.y );

		}

		for ( const h of heads ) if ( h.points === HEAD_POINTS ) lamps.push( { e: - h.x, n: h.z, top: ( h.low + h.high ) / 2 } );

	} );
	for ( const material of glowing ) {

		material.emissive = new Color( 1, 0.72, 0.38 );
		material.emissiveIntensity = 0;

	}

	return { lamps, glowing: [ ...glowing ] };

}

// The replacement list travels with the geometry so a failed load leaves the street intact.
export async function loadHero( city, shadows ) {

	if ( city.id !== 'vancouver' ) return;
	try {

		const { scene } = await new GLTFLoader().loadAsync( '/cities/kit/hero-gastown.glb' );
		const exclude = new Set();
		scene.traverse( o => {

			if ( o.isMesh ) o.castShadow = o.receiveShadow = shadows;
			for ( const index of o.userData.replaces ?? [] ) exclude.add( index );

		} );
		return { scene, exclude, ...lampsOf( scene ) };

	} catch ( err ) {

		console.warn( 'City Drive: no Gastown block', err );

	}

}
