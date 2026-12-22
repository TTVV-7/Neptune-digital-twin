import { Mesh, MathUtils, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, UnsignedByteType, Vector2, WebGLRenderTarget } from 'three';
import './whiteout.css';
import { storage } from './places.js';
import { glowSamples, multisample } from './quality.js';

// What World Drive does to the whole view for effect, besides what the Driver does to its camera
// (drive.js: a hit's shake, and the jolts as the booster lighting, a mini-turbo goes and the sonic
// boom, which punch the field of view wider and nod the view; main.js adds `driver.punch` to the
// field of view, and widens it with speed and more in overdrive). Boosting flat out, the rush: the
// edges of the view smear outwards as a camera's do at speed (a zoom blur, sharp round the vehicle,
// more the further out), the corners darken a touch, a faint buffet runs through the view
// (`driver.buffet`, drive.js) and the wind swells (`driver.effects.rush`, engine-sound.js). In
// overdrive the smear goes further, with the faintest fringe of colour at the very edges, and going
// into it a shock front sweeps out past the edges of the view, white-edged with the ride's colour
// behind it (on the Moon, with no air, a glow of its colour alone).
//
// All of it is the pause menu's "Camera effects" switch (kept in this browser, on unless it's been
// turned off), and none of it is there for a visitor whose system asks for less motion
// (prefers-reduced-motion): then the bursts of drive-fx.js flash less too (`calm`), and the HUD's
// gauge glows rather than pulses. On a touch screen the bursts are thinner (`detail`) and the smear
// takes fewer samples.
//
// The glow (since 2026-12-14, pmndrs/postprocessing, zlib licence): in the scene (driving, walking or
// paused) with the switch on, the world goes through postprocessing's EffectComposer: a bloom
// (mipmap blur) round what's brightest (headlights and street lights at night, the sun, a boost's
// flames, the glare off water) and a light grade (a touch more colour and contrast). The library
// is fetched the first time it's wanted (a lazy chunk), and the old way draws till it's there. Its
// buffers are kept as the rush's picture is (the screen's sRGB, as written), so every material,
// ours with shaders of their own too, looks as it does drawn straight to the screen; the effects
// pass takes them back to linear and out to sRGB again. The rush, while there is one, is a pass
// of its own in front of it. Not on a software GPU (SwiftShader, llvmpipe: a computer with no
// graphics driver, or a test browser), where every extra full-view pass costs a lot; the dev-only
// seam window.worldDriveGlowTest = { force: true } has it there too.
//
// Contact shading (since 2026-12-15, N8AO, ISC licence): with the glow, a pass right after the world's
// drawn darkens the creases where things meet: under a car and round its wheels, where a building
// stands on the street, a lander's legs in the dust, so nothing looks pasted on. Ambient occlusion,
// worked out from the depth buffer (the log depth the renderer keeps is read as such), at half the
// screen's resolution and with fewer samples on a touch screen (AO.touch), so a phone hardly feels it.
// It's the glow's switch too (Camera effects), and comes in the same lazy chunk's time.
//
// The rush costs nothing until it's there: the world is drawn straight to the screen as ever. While
// it is, the world is drawn into a picture of the screen's size first, then onto the screen through
// one full-screen pass that samples it a few times along the line out from the vehicle.

const KEY = 'world-drive.camera-fx';
// Boosting at `from` of the booster's top speed (twice the ride's, see drive.js) the rush starts;
// at `full` it's as strong as boosting makes it. Overdrive has it at full and goes further (`warp`).
const RUSH = { from: 0.35, full: 0.95, rise: 3, fall: 2.5 };
// How much of a share of the ride's top speed the booster's top speed is (BOOST_SPEED in drive.js).
const BOOSTED = 2;
// The smear: at full rush each point of the view is drawn from along the line from it back towards
// the vehicle by up to `reach` of the way (`warp` more in overdrive), none of it within `clear` of
// the vehicle (shares of the view's height) and all of it by `edge`. Samples along that line: `taps`,
// `touchTaps` on a touch screen. The corners darken by up to `vignette`, and in overdrive the
// colours part by `fringe` at the very edges.
const BLUR = { reach: 0.055, warp: 0.03, clear: 0.2, edge: 0.95, taps: 9, touchTaps: 6, vignette: 0.22, fringe: 0.0015 };
// Where the chase camera has the vehicle: half way across, 65 % of the way down the view.
const FOCUS = new Vector2( 0.5, 0.35 );
// On a touch screen, this share of a burst's particles (drive-fx.js).
const TOUCH_DETAIL = 0.6;
// The glow: the bloom's threshold (of the screen's sRGB brightness), its smoothing, strength and
// spread; the grade's saturation and contrast (-1..1, 0 none); the composer's multisampling (as the
// screen's antialiasing), less on a touch screen.
// By night (`dark`, 0 day to 1 night) the threshold comes down and the bloom's stronger, so the
// street lights, lit windows and headlights glow without a sunny sky blooming over everything.
const GLOW = { threshold: [ 0.85, 0.5 ], smoothing: 0.25, intensity: [ 0.7, 2 ], radius: 0.7, saturation: 0.08, contrast: 0.06, samples: 4, touchSamples: 2 };
// Contact shading (N8AO): how far round a thing it reaches (m), how fast it fades with depth (a share
// of that), how dark (its curve, N8AO's `intensity`) and its quality preset, on a computer and on a
// touch screen. Both at half resolution, upscaled by depth.
const AO = { radius: 2.2, falloff: 1, intensity: 2.2, quality: 'Low', touch: { radius: 1.8, intensity: 2, quality: 'Performance' } };
const GLOW_TEST = import.meta.env?.DEV ? window.worldDriveGlowTest ?? null : null;
// How long (ms) overdrive's edges flash; their CSS animation (style.css) is given a little less.
const WHITEOUT_TIME = 600;
// The edges' colour for a ride with none of its own (a rainbow flame's).
const SONIC_DEFAULT = '#bfe4ff';

const VERTEX = /* glsl */`
varying vec2 vUv;

void main() {

	vUv = uv;
	gl_Position = vec4( position.xy, 0.0, 1.0 );

}
`;

const FRAGMENT = /* glsl */`
uniform sampler2D tView;
uniform vec2 uFocus;
uniform float uAspect;
uniform float uReach;
uniform float uFringe;
uniform float uVignette;
uniform vec3 uBlur;
varying vec2 vUv;

void main() {

	vec2 away = vUv - uFocus;
	// How far from the vehicle, as a share of the view's height.
	float r = length( away * vec2( uAspect, 1.0 ) );
	float smear = uReach * smoothstep( uBlur.x, uBlur.y, r );
	// Each pixel starts its samples a little differently, so their steps never show as bands.
	float jitter = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
	vec4 sum = vec4( 0.0 );
	float weight = 0.0;
	for ( int i = 0; i < TAPS; i ++ ) {

		float t = ( float( i ) + jitter ) / float( TAPS );
		float w = 1.0 - 0.6 * t;
		sum += texture2D( tView, uFocus + away * ( 1.0 - smear * t ) ) * w;
		weight += w;

	}

	vec4 colour = sum / weight;
	// Overdrive: red a hair further out than blue at the very edges, as a lens parts them.
	if ( uFringe > 0.0 ) {

		float part = uFringe * smoothstep( 0.5, 1.1, r );
		colour.r = mix( colour.r, texture2D( tView, uFocus + away * ( 1.0 + part ) ).r, 0.6 );
		colour.b = mix( colour.b, texture2D( tView, uFocus + away * ( 1.0 - part ) ).b, 0.6 );

	}

	colour.rgb *= 1.0 - uVignette * smoothstep( 0.45, 1.25, r );
	gl_FragColor = colour;

}
`;

// renderer: what draws the world (render() draws it through the rush). driver: the Driver, whose
// `motion`, `effects` and `buffet` this sets. toggle: the pause menu's checkbox. touch(): whether
// this is a touch screen (now).
// glows: false for a page with a finishing pass of its own (City Drive's look.js), which takes the rush
// into it with rushParts and dress.
export function createScreenFx( { renderer, driver, toggle = null, touch = () => false, glows = true } ) {

	const reduced = window.matchMedia?.( '(prefers-reduced-motion: reduce)' ) ?? null;
	let chosen = storage( () => localStorage.getItem( KEY ) ) !== 'off';
	driver.effects ??= { detail: 1, calm: false };
	driver.effects.rush = 0;
	driver.buffet = 0;

	const whiteout = document.getElementById( 'whiteout' );
	// One number for how long the edges flash, here and in the CSS.
	whiteout?.style.setProperty( '--whiteout-time', `${ WHITEOUT_TIME - 50 }ms` );
	let whiteoutTimer;
	let amount = 0;
	let wasSonic = false;
	let small = false;
	// The pass, made the first time it's needed: its picture of the view, and a quad over the screen.
	let pass = null;
	// The glow (see the top): wanted now (in the scene, the switch on), asked for, and its composer.
	const glowUsable = glows && ( !! GLOW_TEST?.force || ! softwareGpu( renderer ) );
	let glowWanted = false;
	let glowAsked = false;
	let glow = null;
	// What quality.js's step allows: contact shading, the glow (both on, but for a slow computer).
	const allowed = { ao: true, glow: true };
	// How dark it is where the camera is (0 day, 1 night), from main.js each frame.
	let dark = 0;
	const size = new Vector2();

	if ( toggle ) toggle.addEventListener( 'change', () => setEnabled( toggle.checked ) );
	reduced?.addEventListener?.( 'change', apply );
	apply();

	// What's on: the switch, unless the system asks for less motion.
	function apply() {

		const calm = !! reduced?.matches;
		driver.effects.calm = calm;
		driver.motion = chosen && ! calm;
		if ( toggle ) toggle.checked = chosen;
		if ( ! driver.motion ) {

			driver.shake = 0;
			flash( false );

		}

	}

	function setEnabled( on ) {

		chosen = !! on;
		storage( () => localStorage.setItem( KEY, chosen ? 'on' : 'off' ) );
		apply();

	}

	function flash( on ) {

		if ( ! whiteout ) return;
		clearTimeout( whiteoutTimer );
		whiteout.classList.remove( 'on' );
		if ( ! on ) return;
		// In the ride's colour; with no air (the Moon), no white rim.
		const tint = driver.fx?.tint;
		whiteout.style.setProperty( '--sonic', tint ? `#${ tint.getHexString() }` : SONIC_DEFAULT );
		whiteout.classList.toggle( 'airless', driver.effects.air === false );
		void whiteout.offsetWidth;
		whiteout.classList.add( 'on' );
		whiteoutTimer = setTimeout( () => whiteout.classList.remove( 'on' ), WHITEOUT_TIME );

	}

	// The rush's uniforms, for now.
	function setRush( u ) {

		const warp = Math.min( 1, Math.max( 0, driver.warp ?? 0 ) );
		u.uAspect.value = size.x / Math.max( 1, size.y );
		// Eased in, so a little rush is a very little smear.
		u.uReach.value = amount * amount * BLUR.reach + warp * BLUR.warp;
		u.uVignette.value = amount * BLUR.vignette;
		u.uFringe.value = warp * BLUR.fringe;

	}

	// The glow's composer, made once postprocessing's loaded (null till then, or if it can't be).
	async function makeGlow() {

		// No contact shading on a phone: its buffers are likely what pushed iPhones' Safari over its graphics
		// memory (Dec 16), losing the page's 3D for good till the tab was closed.
		const [ pp, n8ao ] = await Promise.all( [ import( 'postprocessing' ), small ? null : import( 'n8ao' ).catch( error => {

			console.warn( 'World Drive: no contact shading here', error );
			return null;

		} ) ] );
		const composer = new pp.EffectComposer( renderer, { frameBufferType: UnsignedByteType, multisampling: samples() } );
		// Kept as the screen's sRGB, as written (see the rush's picture, makePass).
		for ( const buffer of [ composer.inputBuffer, composer.outputBuffer ] ) {

			buffer.isXRRenderTarget = true;
			buffer.texture.colorSpace = SRGBColorSpace;
			buffer.texture.internalFormat = 'RGBA8';

		}

		const render = new pp.RenderPass( null, null );
		const uniforms = rushUniforms( null );
		const materials = rushMaterials( uniforms );
		const rush = new pp.ShaderPass( materials.wide, 'tView' );
		const bloom = new pp.BloomEffect( { mipmapBlur: true, luminanceThreshold: GLOW.threshold[ 0 ], luminanceSmoothing: GLOW.smoothing, intensity: GLOW.intensity[ 0 ], radius: GLOW.radius } );
		const grade = [ new pp.HueSaturationEffect( { saturation: GLOW.saturation } ), new pp.BrightnessContrastEffect( { contrast: GLOW.contrast } ) ];
		// The effects take what they read to be linear, but it's the screen's sRGB: this first, doing
		// nothing, says so (its output's sRGB), so each effect after it gets what it expects.
		const asWritten = new pp.Effect( 'AsWritten', 'void mainImage( const in vec4 inputColor, const in vec2 uv, out vec4 outputColor ) { outputColor = inputColor; }', { blendFunction: pp.BlendFunction.SRC } );
		asWritten.outputColorSpace = SRGBColorSpace;
		const effects = new pp.EffectPass( null, asWritten, bloom, ...grade );
		composer.addPass( render );
		// Its scene and camera are the world's, set as it draws (render()); these only say the camera's
		// a perspective one.
		const ao = n8ao ? new n8ao.N8AOPostPass( new Scene(), new PerspectiveCamera(), 1, 1 ) : null;
		if ( ao ) {

			const look = small ? { ...AO, ...AO.touch } : AO;
			ao.setQualityMode( look.quality );
			Object.assign( ao.configuration, {
				aoRadius: look.radius, distanceFalloff: look.falloff, intensity: look.intensity,
				halfRes: true, depthAwareUpsampling: true,
				// The picture's the screen's sRGB already (as written), and the effects follow.
				gammaCorrection: false,
				// Smoke, flames and glass don't shade: no second drawing of what's see-through.
				transparencyAware: false,
			} );
			if ( GLOW_TEST?.ao === false || ! allowed.ao ) ao.enabled = false;
			composer.addPass( ao );

		}

		composer.addPass( rush );
		composer.addPass( effects );
		return { composer, render, ao, rush, effects, bloom, uniforms, materials, width: 0, height: 0, samples: composer.multisampling };

	}

	// The glow's multisampling: none on a screen fine enough not to need it, fewer on a fine one
	// (quality.js: at 2 pixels a point its 4 samples each were a third of the frame), else as the
	// screen's antialiasing.
	function samples() {

		return glowSamples( renderer.getPixelRatio(), small ? GLOW.touchSamples : GLOW.samples );

	}

	function wantGlow() {

		// Not on a phone (unless a test forces it): its full-size multisampled buffers and the bloom's
		// chain are more graphics memory than iPhones' browsers keep, with Google's tiles (Dec 16).
		if ( glowAsked || ! glowUsable || ( small && ! GLOW_TEST?.force ) ) return;
		glowAsked = true;
		makeGlow().then( made => {

			glow = made;

		} ).catch( error => console.warn( 'World Drive: no glow here', error ) );

	}

	function makePass() {

		// The picture is drawn as the screen is: every material, ours with shaders of their own too,
		// writes the screen's sRGB into it (`isXRRenderTarget` being how three.js is told to), kept as
		// it's written (plain RGBA8, not a format that would encode it again), smoothed as the screen
		// is (multisampled). So the pass hands it on unchanged but for the smear.
		const target = new WebGLRenderTarget( 1, 1, { samples: small || ! multisample( renderer.getPixelRatio() ) ? 0 : 4 } );
		target.texture.colorSpace = SRGBColorSpace;
		target.texture.internalFormat = 'RGBA8';
		target.isXRRenderTarget = true;
		const uniforms = rushUniforms( target.texture );
		const materials = rushMaterials( uniforms );
		const quad = new Mesh( new PlaneGeometry( 2, 2 ), materials.wide );
		quad.frustumCulled = false;
		return { target, uniforms, materials, quad, camera: new OrthographicCamera() };

	}

	return {

		// Each frame: `driving`, whether the view is the driver's (driving or paused).
		update( dt, driving ) {

			small = touch();
			driver.effects.detail = small ? TOUCH_DETAIL : 1;
			glowWanted = driving && chosen;
			if ( glowWanted ) wantGlow();
			const on = driving && driver.active && driver.motion;
			let want = 0;
			if ( on ) {

				const top = ( driver.spec?.topSpeed ?? 100 ) / 3.6 * BOOSTED;
				const boosting = driver.firing || !! driver.boost || driver.supersonic;
				const share = Math.abs( driver.speed ) / top;
				// (Overdrive's view eases out, never quite to nothing.)
				want = Math.max( boosting ? MathUtils.smoothstep( share, RUSH.from, RUSH.full ) : 0, driver.warp > 0.01 ? driver.warp : 0 );

			}

			amount += ( want - amount ) * Math.min( 1, dt * ( want > amount ? RUSH.rise : RUSH.fall ) );
			if ( amount < 0.01 && want < 0.01 ) amount = 0;
			driver.effects.rush = amount;
			driver.buffet = on ? amount : 0;

			// Into overdrive: the shock front sweeps out past the edges of the view.
			const sonic = on && driver.supersonic;
			if ( sonic && ! wasSonic ) flash( true );
			wasSonic = sonic;

		},

		// Draw the world: straight to the screen, or through the rush while there is one.
		render( scene, camera ) {

			if ( glowWanted && glow && allowed.glow ) {

				const want = samples();
				if ( glow.samples !== want ) {

					glow.composer.multisampling = want;
					glow.samples = want;

				}

				renderer.getDrawingBufferSize( size );
				if ( glow.width !== size.x || glow.height !== size.y ) {

					glow.composer.setSize();
					glow.width = size.x;
					glow.height = size.y;

				}

				glow.render.mainScene = scene;
				glow.render.mainCamera = camera;
				if ( glow.ao ) {

					glow.ao.scene = scene;
					glow.ao.camera = camera;

				}

				glow.effects.mainCamera = camera;
				glow.bloom.luminanceMaterial.threshold = MathUtils.lerp( GLOW.threshold[ 0 ], GLOW.threshold[ 1 ], dark );
				glow.bloom.intensity = MathUtils.lerp( GLOW.intensity[ 0 ], GLOW.intensity[ 1 ], dark );
				glow.rush.enabled = amount > 0;
				if ( amount > 0 ) {

					setRush( glow.uniforms );
					glow.rush.fullscreenMaterial = small ? glow.materials.touch : glow.materials.wide;

				}

				glow.composer.render();
				return;

			}

			if ( amount <= 0 ) {

				renderer.render( scene, camera );
				return;

			}

			pass ??= makePass();
			renderer.getDrawingBufferSize( size );
			if ( pass.target.width !== size.x || pass.target.height !== size.y ) pass.target.setSize( size.x, size.y );
			setRush( pass.uniforms );
			pass.quad.material = small ? pass.materials.touch : pass.materials.wide;
			const before = renderer.getRenderTarget();
			renderer.setRenderTarget( pass.target );
			renderer.render( scene, camera );
			renderer.setRenderTarget( before );
			renderer.render( pass.quad, pass.camera );

		},

		setEnabled,

		// The rush's uniforms (rushParts) as they are now, for a pass drawn elsewhere.
		dress( uniforms ) {

			renderer.getDrawingBufferSize( size );
			setRush( uniforms );

		},

		// What quality.js's step allows: { ao, glow }.
		setQuality( { ao = true, glow: glowOn = true } = {} ) {

			allowed.ao = ao;
			allowed.glow = glowOn;
			if ( glow?.ao ) glow.ao.enabled = ao && GLOW_TEST?.ao !== false;

		},

		// How dark it is (0..1) where the camera is, for the glow.
		set dark( value ) {

			dark = MathUtils.clamp( value, 0, 1 );

		},
		get dark() {

			return dark;

		},

		// Whether the switch is on (the visitor's choice; the system may still ask for less motion).
		get enabled() {

			return chosen;

		},

		// Whether the glow's drawing now (its composer loaded, in the scene, the switch on).
		get glowing() {

			return glowWanted && !! glow && allowed.glow;

		},

		// The glow's composer and effects, once loaded (the tests).
		get glow() {

			return glow;

		},

		// How strong the rush is now, 0 to 1.
		get rush() {

			return amount;

		},

		// How many samples the smear takes now (none without a rush).
		get taps() {

			return amount > 0 ? ( small ? BLUR.touchTaps : BLUR.taps ) : 0;

		},

		dispose() {

			if ( pass ) {

				pass.target.dispose();
				pass.quad.geometry.dispose();
				pass.materials.wide.dispose();
				pass.materials.touch.dispose();
				pass = null;

			}

			glow?.composer.dispose();
			glow = null;
			reduced?.removeEventListener?.( 'change', apply );
			flash( false );

		},

	};

}

function rushUniforms( view ) {

	return {
		tView: { value: view }, uFocus: { value: FOCUS }, uAspect: { value: 1 }, uReach: { value: 0 },
		uFringe: { value: 0 }, uVignette: { value: 0 }, uBlur: { value: [ BLUR.clear, BLUR.edge, 0 ] },
	};

}

function rushMaterials( uniforms ) {

	const material = taps => new ShaderMaterial( { uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, defines: { TAPS: taps }, depthTest: false, depthWrite: false } );
	return { wide: material( BLUR.taps ), touch: material( BLUR.touchTaps ) };

}

// Both, for a page's own finishing pass.
export function rushParts() {

	const uniforms = rushUniforms( null );
	return { uniforms, material: rushMaterials( uniforms ).wide };

}

// Whether the GPU is drawn in software (SwiftShader, llvmpipe).
function softwareGpu( renderer ) {

	try {

		const gl = renderer.getContext();
		const info = gl.getExtension( 'WEBGL_debug_renderer_info' );
		return /swiftshader|llvmpipe|softpipe|software/i.test( String( gl.getParameter( info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER ) ) );

	} catch {

		return false;

	}

}
