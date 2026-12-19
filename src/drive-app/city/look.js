import { HalfFloatType, NoToneMapping } from 'three';

// City Drive's finishing pass, on a computer (not a phone or tablet, whose graphics memory the main
// game learned to spare, Dec 16): contact shading where walls meet the pavement, in corners and
// under awnings (N8AO, ISC licence), the picture tone-mapped from HDR (AgX, so bright sky and sun on
// pale walls don't clip), a touch more contrast and saturation, a faint vignette, and SMAA for the
// jagged edges. Loaded on demand; if anything fails the page draws as before.

export async function cityLook( renderer, scene, camera, { small = false } = {} ) {

	if ( small || new URLSearchParams( location.search ).get( 'look' ) === '0' ) return null;
	try {

		const [ pp, { N8AOPostPass } ] = await Promise.all( [ import( 'postprocessing' ), import( 'n8ao' ) ] );
		const composer = new pp.EffectComposer( renderer, { frameBufferType: HalfFloatType, multisampling: 0 } );
		composer.addPass( new pp.RenderPass( scene, camera ) );
		const ao = new N8AOPostPass( scene, camera, 1, 1 );
		ao.setQualityMode( 'Medium' );
		Object.assign( ao.configuration, {
			aoRadius: 2.2, distanceFalloff: 0.6, intensity: 3,
			halfRes: true, depthAwareUpsampling: true, gammaCorrection: false, transparencyAware: false,
		} );
		composer.addPass( ao );
		const tone = new pp.ToneMappingEffect( { mode: pp.ToneMappingMode.ACES_FILMIC } );
		const effects = new pp.EffectPass( camera,
			tone,
			new pp.BrightnessContrastEffect( { brightness: 0.02, contrast: 0.1 } ),
			new pp.HueSaturationEffect( { saturation: 0.15 } ),
			new pp.VignetteEffect( { offset: 0.35, darkness: 0.35 } ),
		);
		composer.addPass( effects );
		composer.addPass( new pp.EffectPass( camera, new pp.SMAAEffect() ) );
		renderer.toneMapping = NoToneMapping;
		return {
			composer,
			ao,
			render() {

				composer.render();

			},
			setSize( width, height ) {

				composer.setSize( width, height );

			},
		};

	} catch ( error ) {

		console.warn( 'City Drive: no finishing pass', error );
		return null;

	}

}

