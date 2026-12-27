import { waterMirror } from './water.js';
import { GRADE } from './grade.js';
import { streetMirror } from './street-mirror.js';
import { rushParts } from '../screen-fx.js';
import { HalfFloatType, MathUtils, NoToneMapping, Uniform, Vector2, Vector3 } from 'three';

// City Drive's finishing pass, on a computer (not a phone or tablet, whose graphics memory the main
// game learned to spare, Dec 16): contact shading where walls meet the pavement, in corners and
// under awnings (N8AO, ISC licence), the picture brought from HDR to the screen (grade.js, the same on a
// phone, so bright sky and sun on pale walls don't clip), a faint vignette, and SMAA for the
// jagged edges. Looking toward the sun, god rays: its light streaming out past the towers' edges and
// through the trees (a radial blur of the picture's brightest sky toward the sun, so what's dark in
// front of it cuts the rays into shafts), only drawn while the sun's near the view and faded as the
// clouds close over it.
// Loaded on demand; if anything fails the page draws as before.
//
// dark(): how dark it is (0 to 1), for the lamps' glow.
// wet(): how wet the streets are (0 to 1), for what's mirrored in them (street-mirror.js) and a rainy night's colours.
// sun: toward the sun (world space), moved by the time of day; sunShare: how much of the sun's disc shows (weather.js's, 0 to 1).

export async function cityLook( renderer, scene, camera, { small = false, sun = null, sunShare = () => 1, dark = () => 0, wet = () => 0 } = {} ) {

	if ( small || new URLSearchParams( location.search ).get( 'look' ) === '0' ) return null;
	try {

		const [ pp, { N8AOPostPass } ] = await Promise.all( [ import( 'postprocessing' ), import( 'n8ao' ) ] );
		const composer = new pp.EffectComposer( renderer, { frameBufferType: HalfFloatType, multisampling: 0 } );
		composer.addPass( new pp.RenderPass( scene, camera ) );
		const ao = new N8AOPostPass( scene, camera, 1, 1 );
		ao.setQualityMode( 'Medium' );
		Object.assign( ao.configuration, {
			aoRadius: 2.2, distanceFalloff: 0.6, intensity: 2.2,
			halfRes: true, depthAwareUpsampling: true, gammaCorrection: false, transparencyAware: false,
		} );
		composer.addPass( ao );
		// What stands along the streets, mirrored in them when they're wet (street-mirror.js). Before the water's: every pass
		// ends by cutting the picture's alpha off at 1, and over 1 is how the road says how much it mirrors.
		const streets = streetMirror( pp, camera );
		if ( streets ) composer.addPass( streets.pass );
		// The shore, the skyline and boats mirrored in the water (water.js), only with water in view.
		const mirror = waterMirror( pp, camera, scene );
		if ( mirror ) composer.addPass( mirror.pass );
		// After dark: what's brighter than the picture can show (lamps, lit windows, headlights) glows a
		// little into what's round it. Off by day, when nothing needs it and it costs nothing.
		// (It comes on little by little: all at once, over a sunset sky, the whole picture jumped a third brighter.)
		const GLOWS = 0.75, glows = new pp.BloomEffect( { mipmapBlur: true, luminanceThreshold: 0.85, luminanceSmoothing: 0.4, intensity: GLOWS, radius: 0.7, levels: 6 } );
		const bloom = new pp.EffectPass( camera, glows );
		// (On for the first picture, behind the loading screen, so its shaders are ready before dusk.)
		let first = true, plain = false;
		composer.addPass( bloom );
		// God rays: the sun's light streaming out past the towers' edges and through the trees, done
		// on the picture itself (sunRays below), only while the sun's near the view.
		let rays = null;
		if ( sun && new URLSearchParams( location.search ).get( 'rays' ) !== '0' ) {

			const effect = sunRays( pp );
			const pass = new pp.EffectPass( camera, effect );
			composer.addPass( pass );
			const toward = sun, ahead = new Vector3(), at = new Vector3();
			rays = { effect, pass, update() {

				camera.getWorldDirection( ahead );
				const facing = ahead.dot( toward );
				const share = sunShare();
				// (Else the pass is skipped altogether.)
				pass.enabled = facing > 0.3 && share > 0.05;
				if ( ! pass.enabled ) return;
				at.copy( camera.position ).add( toward ).project( camera );
				effect.uniforms.get( 'sunAt' ).value.set( ( at.x + 1 ) / 2, ( at.y + 1 ) / 2 );
				effect.uniforms.get( 'aspect' ).value = camera.aspect;
				effect.uniforms.get( 'strength' ).value = share * Math.min( 1, ( facing - 0.3 ) / 0.35 );

			} };

		}
		// The rush at full boost: the edges of the view smeared outwards, as the main game's (screen-fx.js).
		const smear = rushParts();
		const smearPass = new pp.ShaderPass( smear.material, 'tView' );
		composer.addPass( smearPass );
		const grade = new pp.Effect( 'CityGrade', `uniform float exposure;
uniform float rainyNight;
${ GRADE }
void mainImage( const in vec4 inputColor, const in vec2 uv, out vec4 outputColor ) {
	vec3 c = cityGrade( inputColor.rgb * exposure );
	// A wet night as a film has it: the shade a little blue-green, the lamplight a little warmer against it.
	float lit = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	vec3 split = mix( vec3( 0.86, 1.03, 1.16 ), vec3( 1.06, 1.0, 0.92 ), smoothstep( 0.03, 0.4, lit ) );
	outputColor = vec4( mix( c, clamp( c * split, 0.0, 1.0 ), rainyNight ), inputColor.a );
}`, { blendFunction: pp.BlendFunction.NORMAL, uniforms: new Map( [ [ 'exposure', new Uniform( 1 ) ], [ 'rainyNight', new Uniform( 0 ) ] ] ) } );
		const effects = new pp.EffectPass( camera,
			grade,
			new pp.VignetteEffect( { offset: 0.35, darkness: 0.28 } ),
		);
		composer.addPass( effects );
		composer.addPass( new pp.EffectPass( camera, new pp.SMAAEffect() ) );
		renderer.toneMapping = NoToneMapping;
		return {
			composer,
			ao,
			mirror,
			streets,
			rays,
			// The graphics card's shaders are made for the kind of picture they're drawn into (compileAsync asks which).
			get target() { return composer.inputBuffer; },
			// A slow computer's: the picture's colours, vignette and smooth edges alone. (The pass itself stays: drawn
			// straight to the screen, every material in the city would need another shader, seconds of a frozen page.)
			lighter() {

				plain = true;
				ao.enabled = bloom.enabled = false;
				if ( mirror ) mirror.off = true;
				if ( streets ) streets.off = true;
				if ( rays ) rays.pass.enabled = false;

			},
			// Smooth again: all of it back. (bloom and rays come back as they're next drawn.)
			richer() {

				plain = false;
				ao.enabled = true;
				if ( mirror ) mirror.off = false;
				if ( streets ) streets.off = false;

			},
			// fx: the page's screen-fx.js.
			render( fx = null ) {

				if ( ! plain ) rays?.update();
				mirror?.update( first );
				streets?.update( wet(), first );
				grade.uniforms.get( 'exposure' ).value = renderer.toneMappingExposure;
				const lamps = MathUtils.smoothstep( dark(), 0.02, 0.8 );
				grade.uniforms.get( 'rainyNight' ).value = lamps * Math.min( 1, wet() );
				bloom.enabled = ! plain && ( first || lamps > 0.001 );
				glows.intensity = GLOWS * lamps;
				// (On for the first picture too, doing nothing, so the first boost doesn't wait for its shader.)
				smearPass.enabled = first || ( fx?.rush ?? 0 ) > 0;
				if ( smearPass.enabled ) fx?.dress( smear.uniforms );
				first = false;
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


// The god rays: for each pixel, the picture sampled along the way to the sun on the screen, its
// bright sky (the HDR picture, before tone mapping: open sky near the sun is well over 1) summed
// with each step a little fainter, and added back warm, strongest near the sun. Nothing is drawn
// again and no depth is needed: a tree or a tower in front of the sun is simply dark there.
function sunRays( pp ) {

	const SAMPLES = 32;
	return new pp.Effect( 'SunRays', /* glsl */`
uniform vec2 sunAt;
uniform float aspect;
uniform float strength;
void mainImage( const in vec4 inputColor, const in vec2 uv, out vec4 outputColor ) {
	vec2 toSun = sunAt - uv;
	vec2 stride = toSun / float( ${ SAMPLES } ) * 0.85;
	// (Each pixel starts its steps a little off its neighbours': no rings.)
	float jitter = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
	vec2 p = uv + stride * jitter;
	vec3 sum = vec3( 0.0 );
	float fade = 1.0;
	for ( int i = 0; i < ${ SAMPLES }; i ++ ) {
		vec2 q = clamp( p, vec2( 0.001 ), vec2( 0.999 ) );
		vec3 c = texture2D( inputBuffer, q ).rgb;
		float bright = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
		sum += min( c, vec3( 4.0 ) ) * smoothstep( 1.0, 2.2, bright ) * fade;
		fade *= 0.955;
		p += stride;
	}
	sum /= float( ${ SAMPLES } );
	float near = exp( - length( toSun * vec2( aspect, 1.0 ) ) * 1.8 );
	outputColor = vec4( inputColor.rgb + sum * strength * near * vec3( 1.0, 0.9, 0.74 ) * 1.2, inputColor.a );
}
`, {
		blendFunction: pp.BlendFunction.NORMAL,
		attributes: pp.EffectAttribute.CONVOLUTION,
		uniforms: new Map( [ [ 'sunAt', new Uniform( new Vector2( 0.5, 0.5 ) ) ], [ 'aspect', new Uniform( 1 ) ], [ 'strength', new Uniform( 0 ) ] ] ),
	} );

}
