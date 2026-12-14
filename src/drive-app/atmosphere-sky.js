import { Mesh, MathUtils, NormalBlending, PlaneGeometry } from 'three';

// The Earth's sky while driving (docs/world-drive.md, "The sky"): the real sky, by Takram's
// three-geospatial (@takram/three-atmosphere, MIT): Eric Bruneton's precomputed atmospheric
// scattering, so the blue deepens overhead and pales to the horizon, the sun has its disc and its
// glow, and sunrise and sunset redden it the way they do where you are, from the sun's real place
// (sun-rules.js's, as daylight.js has it). Before 2026-12-14 the sky was one flat colour.
//
// It's a quad over the whole view, drawn first (behind everything, depth not tested), in the
// Earth's own frame (worldToECEFMatrix: the scene's frame back to Earth-centred, from main.js's
// Earth group). The library (with postprocessing, which it needs) is fetched the first time the sky
// is wanted, and its tables (transmittance, scattering, irradiance) are worked out then on the GPU
// (PrecomputedTexturesGenerator), so no tables are downloaded. Until they're ready, and on a GPU
// that can't render to float textures, the old flat colour stays (`ready` false).
//
// The generator takes a step each requestIdleCallback, which it reads once as the library loads.
// A page that's always drawing (this one) seldom gets idle time, and Safari falls back to one step
// each 1 ms timer, a frame between each: minutes, in a slow browser. So while the library loads,
// requestIdleCallback is our own, which runs as many steps as fit in STEP_MS each turn of the event
// loop, and the page's own is put back once it's loaded.
//
// Its light is the sky's real radiance, so it's tone mapped (ACES, by `exposure`) and turned to
// sRGB here, at the end of its own shader: the rest of the scene isn't tone mapped. Its alpha goes
// with how bright it is, the canvas's colours being premultiplied, so at night the page's stars,
// behind the canvas, show through it, and it's faded out on the way up to space (`fade`).

// Radiance to the screen: the sky's brightness, as Takram's examples have it, before ACES.
const EXPOSURE = 10;
// What's under the horizon (the atmosphere's flat ground, over the sea or a plain): grey-green.
const GROUND = [ 0.12, 0.13, 0.11 ];
// How long (ms) working out its tables may take each turn of the event loop.
const STEP_MS = 12;

const TONE = `
	{
		vec3 c = outputColor.rgb * exposure;
		c = ( c * ( 2.51 * c + 0.03 ) ) / ( c * ( 2.43 * c + 0.59 ) + 0.14 );
		c = clamp( c, 0.0, 1.0 );
		c = mix( c * 12.92, 1.055 * pow( c, vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
		float a = clamp( max( c.r, max( c.g, c.b ) ) * 6.0, 0.0, 1.0 ) * fade;
		outputColor = vec4( c * fade, a );
	}
`;

// A dev-only seam (the tests, screenshots): window.worldDriveRealSkyTest = { force: true } has it even
// on a software GPU.
const TEST = import.meta.env?.DEV ? window.worldDriveRealSkyTest ?? null : null;

// Whether this GPU is drawn in software (SwiftShader, llvmpipe: a computer with no graphics driver,
// or a headless test browser): working the tables out there holds the page up for half a minute,
// so it keeps the flat sky.
function softwareGpu( renderer ) {

	try {

		const gl = renderer.getContext();
		const info = gl.getExtension( 'WEBGL_debug_renderer_info' );
		const name = String( gl.getParameter( info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER ) );
		return /swiftshader|llvmpipe|softpipe|software/i.test( name );

	} catch {

		return false;

	}

}

export function createAtmosphereSky( { renderer, earth } ) {

	const usable = TEST?.force || ! softwareGpu( renderer );

	const mesh = new Mesh( new PlaneGeometry( 2, 2 ) );
	mesh.frustumCulled = false;
	mesh.renderOrder = - 1e9;
	mesh.visible = false;
	mesh.name = 'atmosphere-sky';

	let material = null;
	let ready = false;
	let asked = false;
	// Steps of working out its tables taken so far (the tests).
	let steps = 0;

	const queue = [];
	let queued = false;
	function run() {

		queued = false;
		const end = performance.now() + STEP_MS;
		while ( queue.length && performance.now() < end ) {

			steps ++;
			queue.shift()( { didTimeout: true, timeRemaining: () => 0 } );

		}
		if ( queue.length && ! queued ) {

			queued = true;
			setTimeout( run, 0 );

		}

	}

	function soon( callback ) {

		queue.push( callback );
		if ( ! queued ) {

			queued = true;
			setTimeout( run, 0 );

		}
		return 0;

	}

	async function prepare() {

		const own = Object.getOwnPropertyDescriptor( window, 'requestIdleCallback' );
		window.requestIdleCallback = soon;
		let lib;
		try {

			lib = await import( '@takram/three-atmosphere' );

		} finally {

			if ( own ) Object.defineProperty( window, 'requestIdleCallback', own );
			else delete window.requestIdleCallback;

		}

		const { PrecomputedTexturesGenerator, SkyMaterial } = lib;
		material = new SkyMaterial( { moon: false } );
		material.depthTest = false;
		material.depthWrite = false;
		// Blended (its alpha premultiplied) but drawn with what's opaque, first of all: drawn with what's
		// transparent, it would go over the world.
		material.transparent = false;
		material.blending = NormalBlending;
		material.premultipliedAlpha = true;
		material.groundAlbedo.setRGB( ...GROUND );
		material.uniforms.exposure = { value: EXPOSURE };
		material.uniforms.fade = { value: 1 };
		material.fragmentShader = material.fragmentShader
			.replace( 'void main() {', 'uniform float exposure;\nuniform float fade;\nvoid main() {' )
			.replace( /\}\s*$/, `${ TONE }\n}` );
		const generator = new PrecomputedTexturesGenerator( renderer, { combinedScattering: true, higherOrderScattering: false } );
		await generator.update();
		Object.assign( material, generator.textures );
		mesh.material = material;
		ready = true;

	}

	return {
		mesh,
		get ready() {

			return ready;

		},
		// Whether it's been asked for, and the steps of working out its tables taken (the tests).
		get asked() {

			return asked;

		},
		get steps() {

			return steps;

		},
		// Whether this GPU gets it at all (not one drawn in software).
		get usable() {

			return usable;

		},
		// Every frame. on: whether it should show (driving, walking or paused on the Earth, near the
		// ground); sun: the way to the sun in the scene; fade: 0..1, faded out towards space. Whether
		// it's shown.
		update( { on, sun, fade = 1 } ) {

			if ( on && ! asked && usable ) {

				asked = true;
				prepare().catch( error => console.warn( 'World Drive: the real sky is not available here', error ) );

			}

			mesh.visible = on && ready && fade > 0.001;
			if ( ! mesh.visible ) return false;
			earth.updateMatrixWorld();
			material.worldToECEFMatrix.copy( earth.matrixWorld ).invert();
			material.sunDirection.copy( sun ).transformDirection( material.worldToECEFMatrix );
			material.uniforms.fade.value = MathUtils.clamp( fade, 0, 1 );
			return true;

		},
	};

}
