import { Mesh, MathUtils, OrthographicCamera, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector2, WebGLRenderTarget } from 'three';
import { storage } from './places.js';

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
export function createScreenFx( { renderer, driver, toggle = null, touch = () => false } ) {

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

	function makePass() {

		// The picture is drawn as the screen is: every material, ours with shaders of their own too,
		// writes the screen's sRGB into it (`isXRRenderTarget` being how three.js is told to), kept as
		// it's written (plain RGBA8, not a format that would encode it again), smoothed as the screen
		// is (multisampled). So the pass hands it on unchanged but for the smear.
		const target = new WebGLRenderTarget( 1, 1, { samples: 4 } );
		target.texture.colorSpace = SRGBColorSpace;
		target.texture.internalFormat = 'RGBA8';
		target.isXRRenderTarget = true;
		const uniforms = {
			tView: { value: target.texture }, uFocus: { value: FOCUS }, uAspect: { value: 1 }, uReach: { value: 0 },
			uFringe: { value: 0 }, uVignette: { value: 0 }, uBlur: { value: [ BLUR.clear, BLUR.edge, 0 ] },
		};
		const material = taps => new ShaderMaterial( { uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, defines: { TAPS: taps }, depthTest: false, depthWrite: false } );
		const materials = { wide: material( BLUR.taps ), touch: material( BLUR.touchTaps ) };
		const quad = new Mesh( new PlaneGeometry( 2, 2 ), materials.wide );
		quad.frustumCulled = false;
		return { target, uniforms, materials, quad, camera: new OrthographicCamera() };

	}

	return {

		// Each frame: `driving`, whether the view is the driver's (driving or paused).
		update( dt, driving ) {

			small = touch();
			driver.effects.detail = small ? TOUCH_DETAIL : 1;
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

			if ( amount <= 0 ) {

				renderer.render( scene, camera );
				return;

			}

			pass ??= makePass();
			renderer.getDrawingBufferSize( size );
			if ( pass.target.width !== size.x || pass.target.height !== size.y ) pass.target.setSize( size.x, size.y );
			const warp = Math.min( 1, Math.max( 0, driver.warp ?? 0 ) );
			const u = pass.uniforms;
			u.uAspect.value = size.x / Math.max( 1, size.y );
			// Eased in, so a little rush is a very little smear.
			u.uReach.value = amount * amount * BLUR.reach + warp * BLUR.warp;
			u.uVignette.value = amount * BLUR.vignette;
			u.uFringe.value = warp * BLUR.fringe;
			pass.quad.material = small ? pass.materials.touch : pass.materials.wide;
			const before = renderer.getRenderTarget();
			renderer.setRenderTarget( pass.target );
			renderer.render( scene, camera );
			renderer.setRenderTarget( before );
			renderer.render( pass.quad, pass.camera );

		},

		setEnabled,

		// Whether the switch is on (the visitor's choice; the system may still ask for less motion).
		get enabled() {

			return chosen;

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

			reduced?.removeEventListener?.( 'change', apply );
			flash( false );

		},

	};

}
