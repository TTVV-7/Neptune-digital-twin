import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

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
		return { scene, exclude };

	} catch ( err ) {

		console.warn( 'City Drive: no Gastown block', err );

	}

}
