import {
	BackSide, CanvasTexture, Color, DoubleSide, Fog, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial,
	PlaneGeometry, BufferGeometry, BufferAttribute, Points, RingGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, MathUtils,
} from 'three';
import { cellOf, chipOf, lookOf, windOf } from './weather-rules.js';

// Live weather on the Earth (docs/world-drive.md, "Live weather"), for supporters and the owner: the
// Worker's answer for where the car is (worker/drive/weather.js; GET /api/weather) drawn round the
// camera as weather-rules.js says it looks. A cloud dome over the sky, the scene's fog, the sun's and
// the sky's light dimmed, rain (streaks that fall through a box round the camera, slanted by the
// wind, splash rings on the road near the car and drops running down the screen) or snow (six-armed
// flakes, three sizes, drifting), and lightning in a storm; the chip under the place's name; and the
// wind handed to the Driver (drive.js's wind, plane.js's move) while Weather effects is on, never in a
// challenge's run. One look eases into the next over EASE s. Asked for again when the answer's time
// is up or the car is in another cell; never off the Earth, never for anyone the Worker won't answer
// (204), never with Live weather off. Particles are the look's counts times the effects' detail, and
// half for those asking for less motion.

const EASE = 5;
// The box (m: across, high) rain and snow fall through round the camera.
const BOX = [ 40, 16 ];
// How fast (m/s) rain and snow fall.
const FALL = { rain: 9, snow: 1.1 };
// The most of each the page ever makes.
const MOST = { rain: 6000, snow: 4500, splash: 260 };
// Above this (m over the ground) the weather fades, gone by FADE[ 1 ]: a plane over the clouds.
const FADE = [ 2000, 6000 ];
// Asked again this long (ms) after nothing came back.
const RETRY = 15 * 60e3;
// The lightning: every LIGHTNING s (the least and the most between), lasting FLASH s.
const LIGHTNING = [ 8, 20 ];
const FLASH = 0.35;
const STORAGE = { weather: 'world-drive.weather', effects: 'world-drive.weather-effects' };
const TEST = import.meta.env?.DEV ? window.worldDriveWeatherTest ?? null : null;

const read = key => {

	try {

		return localStorage.getItem( key );

	} catch {

		return null;

	}

};
const write = ( key, value ) => {

	try {

		localStorage.setItem( key, value );

	} catch {

		// (Kept for this visit only.)

	}

};

// scene, camera, renderer; driver (drive.js's); lights ({ sun, hemisphere }) and base, their Earth
// intensities ({ sun, sky }); supporter (supporter.js's handle: its me says who's signed in);
// challengeRunning(): a challenge's run is on; pause: the pause menu (its two switches); chip: the
// chip's element; openPass(): the pass's sheet, for Live weather picked without it.
export function createWeather( { scene, camera, renderer, driver, lights, base, supporter, challengeRunning, pause, chip, openPass } ) {

	const weatherBox = pause.querySelector( '.weather-toggle' );
	const effectsBox = pause.querySelector( '.weather-effects-toggle' );
	const star = pause.querySelector( '.weather-star' );
	// Asked for whenever someone's signed in: the Worker says who has it (a supporter, or the owner,
	// whom /api/me doesn't name), and answers anyone else with nothing. Its ⭐ shows without the pass.
	const allowed = () => !! ( TEST?.supporter || supporter?.me?.supporter || supporter?.me?.signedIn );
	const hasPass = () => !! ( TEST?.supporter || supporter?.me?.supporter );
	const settings = { weather: read( STORAGE.weather ) !== 'off', effects: read( STORAGE.effects ) !== 'off' };
	weatherBox.checked = settings.weather;
	effectsBox.checked = settings.effects;
	weatherBox.addEventListener( 'change', () => {

		if ( weatherBox.checked && ! allowed() ) {

			// Not theirs yet: the pass's sheet, which is what has it.
			weatherBox.checked = false;
			openPass?.();
			return;

		}

		settings.weather = weatherBox.checked;
		write( STORAGE.weather, settings.weather ? 'on' : 'off' );

	} );
	effectsBox.addEventListener( 'change', () => {

		settings.effects = effectsBox.checked;
		write( STORAGE.effects, settings.effects ? 'on' : 'off' );

	} );

	let answer = null;
	let cell = null;
	let askAgain = 0;
	let asking = false;
	let time = 0;
	// The look drawn now, easing toward `target`; `shown`, 0..1, how much of any weather there is.
	let target = null;
	let look = null;
	let shown = 0;
	let nextFlash = LIGHTNING[ 0 ];
	let flash = 0;
	const parts = {};
	// Whether the weather has the light dimmed (clear puts it back).
	let dimmed = false;

	async function ask( car ) {

		asking = true;
		try {

			const res = await fetch( `/api/weather?lat=${ car.lat.toFixed( 4 ) }&lon=${ car.lon.toFixed( 4 ) }`, { credentials: 'same-origin' } );
			const body = res.status === 200 ? await res.json() : null;
			answer = body?.kind ? body : null;
			askAgain = Date.now() + ( answer?.until ? Math.max( 60e3, answer.until - Date.now() ) : RETRY );

		} catch {

			answer = null;
			askAgain = Date.now() + RETRY;

		}

		cell = cellOf( car.lat, car.lon );
		asking = false;

	}

	// Each frame: car { lat, lon } driving on the Earth (null otherwise); altitude, the camera's over
	// the ground (m).
	function update( dt, { car, altitude = 0 } ) {

		time += dt;
		const on = !! car && settings.weather && allowed();
		if ( on && ! asking && ( cellOf( car.lat, car.lon ) !== cell || Date.now() > askAgain ) ) ask( car );
		target = on ? lookOf( answer ) : null;
		const fade = 1 - MathUtils.smoothstep( altitude, ...FADE );
		const goal = target ? fade : 0;
		shown += Math.sign( goal - shown ) * Math.min( Math.abs( goal - shown ), dt / EASE );
		if ( target ) look = blend( look ?? target, target, Math.min( 1, dt * 3 / EASE ) );
		chip.textContent = on && answer ? chipOf( answer ) : '';
		chip.hidden = ! chip.textContent;
		star.hidden = hasPass();
		// (A test's seam stands in for a challenge's run on the dev server, where none loads.)
		driver.wind = on && answer && settings.effects && ! challengeRunning() && ! TEST?.challenge ? windOf( answer, time ) : null;
		// Switched off, off the Earth, out of the drive, or none to be had: all of it at once.
		if ( ! target || shown <= 0.001 || ! look ) {

			clear();
			return;

		}

		draw( dt );

	}

	function draw( dt ) {

		make();
		const detail = ( driver.effects?.detail ?? 1 ) * ( driver.effects?.calm ? 0.5 : 1 );
		const centre = camera.getWorldPosition( _centre );
		// Lightning.
		if ( look.flash ) {

			nextFlash -= dt;
			if ( nextFlash <= 0 ) {

				flash = FLASH;
				nextFlash = MathUtils.randFloat( ...LIGHTNING );

			}

		}

		flash = Math.max( 0, flash - dt );
		const lit = flash > 0 ? 1 + 1.8 * Math.abs( Math.sin( flash * 40 ) ) : 1;
		// The sky: the dome's clouds, and under the horizon the look's horizon colour.
		paintSky();
		parts.dome.visible = true;
		parts.dome.position.copy( centre );
		parts.dome.rotation.y += ( answer?.wind ?? 0 ) * dt * 4e-4;
		parts.dome.material.opacity = shown;
		parts.dome.material.color.setScalar( lit );
		_sky.set( look.sky[ 1 ] );
		scene.background = scene.background?.isColor ? scene.background.lerp( _sky, shown ) : _sky.clone();
		// Fog.
		parts.fog.color.set( look.fog.colour );
		parts.fog.near = MathUtils.lerp( 3000, look.fog.near, shown );
		parts.fog.far = MathUtils.lerp( 20000, look.fog.far, shown );
		scene.fog = parts.fog;
		// The light.
		const share = MathUtils.lerp( 1, look.light, shown ) * lit;
		lights.sun.intensity = base.sun * share;
		lights.hemisphere.intensity = base.sky * share;
		dimmed = true;
		// Rain and snow, falling round the camera, slanted by the wind.
		const wind = windOf( answer, time ) ?? { east: 0, north: 0 };
		for ( const [ kind, batch ] of [ [ 'rain', parts.rain ], [ 'snow', parts.snow ] ] ) {

			const count = Math.round( Math.min( MOST[ kind ], look[ kind ] ) * detail * shown );
			batch.visible = count > 0;
			const u = batch.material.uniforms;
			u.time.value = time;
			u.centre.value.copy( centre );
			// (The scene's east is −x.)
			u.wind.value.set( - wind.east, wind.north );
			if ( kind === 'rain' ) batch.geometry.instanceCount = count;
			else batch.geometry.setDrawRange( 0, count );

		}

		// Splash rings on the road round the car, in the rain.
		const rings = look.splash ? Math.round( MOST.splash * Math.min( 1, look.rain / 4000 ) * detail * shown ) : 0;
		parts.splash.visible = rings > 0;
		parts.splash.geometry.instanceCount = rings;
		parts.splash.material.uniforms.time.value = time;
		if ( driver.entry?.pivot ) driver.entry.pivot.getWorldPosition( parts.splash.position );
		parts.splash.position.y += 0.04;
		// Drops on the screen.
		drops( dt, Math.round( look.drops * detail * shown ) );

	}

	// The pieces, made the first time there's weather.
	function make() {

		if ( parts.dome ) return;
		parts.fog = new Fog( 0xffffff, 3000, 20000 );
		const canvas = document.createElement( 'canvas' );
		canvas.width = 512;
		canvas.height = 256;
		parts.skyCanvas = canvas;
		parts.skyTexture = new CanvasTexture( canvas );
		parts.skyTexture.colorSpace = SRGBColorSpace;
		parts.dome = new Mesh( new SphereGeometry( 900, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2 ), new MeshBasicMaterial( { map: parts.skyTexture, side: BackSide, fog: false, depthWrite: false, depthTest: false, transparent: true } ) );
		parts.dome.renderOrder = - 1e6;
		parts.dome.frustumCulled = false;
		parts.dome.name = 'weather-sky';
		parts.rain = streaks();
		parts.snow = flakes();
		parts.splash = splashes();
		parts.lens = document.createElement( 'canvas' );
		parts.lens.className = 'weather-lens';
		parts.lens.drops = [];
		renderer.domElement.insertAdjacentElement( 'afterend', parts.lens );
		scene.add( parts.dome, parts.rain, parts.snow, parts.splash );

	}

	let painted = null;
	// The dome's picture: the look's sky, top to horizon, and its clouds over it, as much as it's
	// covered (OpenWeather's cloud %), painted again only when the look's sky has moved on.
	function paintSky() {

		const key = [ ...look.sky.map( c => Math.round( c / 4096 ) ), Math.round( look.clouds.cover * 20 ), look.clouds.light, look.clouds.dark ].join();
		if ( key === painted ) return;
		painted = key;
		const { width: W, height: H } = parts.skyCanvas;
		const field = cloudField( W, H );
		const ctx = parts.skyCanvas.getContext( '2d' );
		const image = ctx.createImageData( W, H );
		const top = new Color( look.sky[ 0 ] ), low = new Color( look.sky[ 1 ] ), light = new Color( look.clouds.light ), dark = new Color( look.clouds.dark );
		const c = new Color(), d = new Color();
		const edge = 1 - look.clouds.cover;
		for ( let y = 0; y < H; y ++ ) for ( let x = 0; x < W; x ++ ) {

			const t = y / H;
			c.lerpColors( top, low, t ** 1.5 );
			const v = field[ y * W + x ];
			const amount = MathUtils.clamp( ( v - edge * 0.75 - 0.15 ) / 0.22, 0, 1 );
			d.lerpColors( light, dark, MathUtils.clamp( ( v - 0.35 ) * 2.2, 0, 1 ) );
			c.lerp( d, amount * ( 1 - t * 0.35 ) );
			const i = ( y * W + x ) * 4;
			image.data[ i ] = c.r * 255;
			image.data[ i + 1 ] = c.g * 255;
			image.data[ i + 2 ] = c.b * 255;
			image.data[ i + 3 ] = 255;

		}

		ctx.putImageData( image, 0, 0 );
		parts.skyTexture.needsUpdate = true;

	}

	// Drops on the screen (rain B): `want` of them, small, sliding down in thin trails, repainted at
	// most 30 times a second.
	let lensTime = 0;
	function drops( dt, want ) {

		const lens = parts.lens;
		const list = lens.drops;
		const ratio = Math.min( 2, window.devicePixelRatio || 1 );
		const w = Math.round( window.innerWidth * ratio ), h = Math.round( window.innerHeight * ratio );
		if ( lens.width !== w || lens.height !== h ) {

			lens.width = w;
			lens.height = h;

		}

		while ( list.length < want ) list.push( { x: Math.random() * w, y: Math.random() * h * 0.9, r: ( 2.5 + Math.random() ** 2 * 7 ) * ratio, slide: Math.random() < 0.4 ? 20 + Math.random() * 60 : 0, trail: 0 } );
		list.length = Math.min( list.length, want );
		lens.hidden = want === 0;
		lensTime += dt;
		if ( want === 0 || lensTime < 1 / 30 ) return;
		const step = lensTime;
		lensTime = 0;
		const g = lens.getContext( '2d' );
		g.clearRect( 0, 0, w, h );
		for ( const drop of list ) {

			drop.y += drop.slide * ratio * step;
			drop.trail = Math.min( drop.trail + drop.slide * ratio * step, drop.r * 14 );
			if ( drop.y > h + drop.r ) Object.assign( drop, { x: Math.random() * w, y: - drop.r, trail: 0 } );
			if ( drop.trail > 0 ) {

				const trail = g.createLinearGradient( drop.x, drop.y - drop.trail, drop.x, drop.y );
				trail.addColorStop( 0, 'rgba(220,228,236,0)' );
				trail.addColorStop( 1, 'rgba(220,228,236,0.16)' );
				g.fillStyle = trail;
				g.fillRect( drop.x - drop.r * 0.35, drop.y - drop.trail, drop.r * 0.7, drop.trail );

			}

			const body = g.createRadialGradient( drop.x, drop.y + drop.r * 0.25, 0, drop.x, drop.y, drop.r );
			body.addColorStop( 0, 'rgba(235,240,245,0.10)' );
			body.addColorStop( 0.7, 'rgba(235,240,245,0.16)' );
			body.addColorStop( 0.92, 'rgba(30,38,46,0.22)' );
			body.addColorStop( 1, 'rgba(30,38,46,0)' );
			g.fillStyle = body;
			g.beginPath();
			g.ellipse( drop.x, drop.y, drop.r * 0.85, drop.r * 1.1, 0, 0, Math.PI * 2 );
			g.fill();
			g.fillStyle = 'rgba(255,255,255,0.35)';
			g.beginPath();
			g.arc( drop.x - drop.r * 0.25, drop.y - drop.r * 0.3, drop.r * 0.18, 0, Math.PI * 2 );
			g.fill();

		}

	}

	// Everything taken away, the fog, the sky and the light as they were.
	function clear() {

		shown = 0;
		look = null;
		if ( ! parts.dome ) return;
		for ( const part of [ parts.dome, parts.rain, parts.snow, parts.splash ] ) part.visible = false;
		parts.rain.geometry.instanceCount = 0;
		parts.snow.geometry.setDrawRange( 0, 0 );
		parts.splash.geometry.instanceCount = 0;
		if ( scene.fog === parts.fog ) scene.fog = null;
		// (Only if the weather dimmed them: off the Earth they're another world's.)
		if ( dimmed ) {

			lights.sun.intensity = base.sun;
			lights.hemisphere.intensity = base.sky;
			dimmed = false;

		}

		parts.lens.drops.length = 0;
		parts.lens.hidden = true;

	}

	return {
		update,
		// What's drawn now (the tests): counts, and whether the sky's dome is up.
		get drawn() {

			return {
				rain: parts.rain?.visible ? parts.rain.geometry.instanceCount : 0,
				snow: parts.snow?.visible ? parts.snow.geometry.drawRange.count : 0,
				drops: parts.lens && ! parts.lens.hidden ? parts.lens.drops.length : 0,
				dome: !! parts.dome?.visible,
			};

		},
		get answer() {

			return answer;

		},
		get look() {

			return look;

		},
	};

}

const _centre = new Vector3();
const _sky = new Color();

// `from` eased toward `to` by `a` (0..1): colours, distances, light and counts.
function blend( from, to, a ) {

	const mix = ( x, y ) => x + ( y - x ) * a;
	const colour = ( x, y ) => _a.set( x ).lerp( _b.set( y ), a ).getHex();
	return {
		sky: [ colour( from.sky[ 0 ], to.sky[ 0 ] ), colour( from.sky[ 1 ], to.sky[ 1 ] ) ],
		clouds: { cover: mix( from.clouds.cover, to.clouds.cover ), light: to.clouds.light, dark: to.clouds.dark },
		fog: { colour: colour( from.fog.colour, to.fog.colour ), near: mix( from.fog.near, to.fog.near ), far: mix( from.fog.far, to.fog.far ) },
		light: mix( from.light, to.light ),
		rain: mix( from.rain, to.rain ),
		snow: mix( from.snow, to.snow ),
		drops: mix( from.drops, to.drops ),
		splash: to.splash,
		flash: to.flash,
	};

}

const _a = new Color();
const _b = new Color();

let field = null;
// The clouds' pattern (0..1): value noise over six octaves, wrapping round the dome, made once.
function cloudField( W, H ) {

	if ( field ) return field;
	const hash = ( x, y ) => {

		let h = Math.imul( x, 374761393 ) + Math.imul( y, 668265263 );
		h = Math.imul( h ^ ( h >>> 13 ), 1274126177 );
		return ( ( h ^ ( h >>> 16 ) ) >>> 0 ) / 4294967296;

	};
	const noise = ( x, y, period ) => {

		const ix = Math.floor( x ), iy = Math.floor( y ), fx = x - ix, fy = y - iy;
		const sx = fx * fx * ( 3 - 2 * fx ), sy = fy * fy * ( 3 - 2 * fy );
		const v = ( a, b ) => hash( ( ( ix + a ) % period + period ) % period, iy + b );
		return ( v( 0, 0 ) * ( 1 - sx ) + v( 1, 0 ) * sx ) * ( 1 - sy ) + ( v( 0, 1 ) * ( 1 - sx ) + v( 1, 1 ) * sx ) * sy;

	};
	field = new Float32Array( W * H );
	for ( let y = 0; y < H; y ++ ) for ( let x = 0; x < W; x ++ ) {

		let v = 0, amplitude = 0.5, frequency = 8;
		for ( let o = 0; o < 6; o ++ ) {

			v += amplitude * noise( x / W * frequency, y / H * frequency * 0.5, frequency );
			amplitude *= 0.5;
			frequency *= 2;

		}

		field[ y * W + x ] = v;

	}

	return field;

}

// The box rain and snow fall through: each kept where it is in the box as it falls and the wind
// carries it, the box moving with the camera (so none runs out), faded toward the box's edges.
const FALLING = /* glsl */ `
	uniform float time;
	uniform vec3 centre;
	uniform vec2 wind;
	uniform float fall;
	uniform vec2 box;
	varying float vFade;
	vec3 fallen( vec3 offset, float seed ) {
		vec3 size = vec3( box.x, box.y, box.x );
		vec3 p = offset + vec3( wind.x, - fall, wind.y ) * time;
		p = mod( p - centre + size * 0.5, size ) - size * 0.5;
		vFade = 1.0 - smoothstep( 0.3, 0.5, length( p.xz ) / box.x );
		return p + centre;
	}
`;

// Rain: thin streaks facing the camera, along the way they fall (with the wind in it).
function streaks() {

	const geometry = new InstancedBufferGeometry().copy( new PlaneGeometry( 1, 1 ) );
	const offsets = new Float32Array( MOST.rain * 3 );
	for ( let i = 0; i < MOST.rain; i ++ ) offsets.set( [ Math.random() * BOX[ 0 ], Math.random() * BOX[ 1 ], Math.random() * BOX[ 0 ] ], i * 3 );
	geometry.setAttribute( 'offset', new InstancedBufferAttribute( offsets, 3 ) );
	geometry.instanceCount = 0;
	const uniforms = uniformsFor( 'rain' );
	const material = new ShaderMaterial( {
		uniforms,
		vertexShader: /* glsl */ `
			attribute vec3 offset;
			${ FALLING }
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vec3 p = fallen( offset, 0.0 );
				vec3 along = normalize( vec3( wind.x, - fall, wind.y ) );
				vec3 side = normalize( cross( along, cameraPosition - p ) );
				vec3 world = p + along * position.y * 1.0 + side * position.x * 0.022;
				gl_Position = projectionMatrix * viewMatrix * vec4( world, 1.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			varying float vFade;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				gl_FragColor = vec4( 0.89, 0.92, 0.94, 0.42 * vFade );
			}
		`,
		transparent: true,
		depthWrite: false,
		side: DoubleSide,
	} );
	const mesh = new Mesh( geometry, material );
	mesh.frustumCulled = false;
	mesh.visible = false;
	mesh.name = 'weather-rain';
	return mesh;

}

// Snow: six-armed flakes with a soft glow, three sizes, swaying as they fall.
function flakes() {

	const positions = new Float32Array( MOST.snow * 3 );
	const sizes = new Float32Array( MOST.snow );
	for ( let i = 0; i < MOST.snow; i ++ ) {

		positions.set( [ Math.random() * BOX[ 0 ], Math.random() * BOX[ 1 ], Math.random() * BOX[ 0 ] ], i * 3 );
		sizes[ i ] = [ 0.18, 0.3, 0.5 ][ i % 3 ];

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	geometry.setAttribute( 'size', new BufferAttribute( sizes, 1 ) );
	geometry.setDrawRange( 0, 0 );
	const uniforms = { ...uniformsFor( 'snow' ), map: { value: flakeTexture() }, scale: { value: window.innerHeight / 2 } };
	const material = new ShaderMaterial( {
		uniforms,
		vertexShader: /* glsl */ `
			attribute float size;
			uniform float scale;
			${ FALLING }
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				float seed = fract( position.x * 12.9898 + position.z * 78.233 );
				vec3 p = fallen( position, seed );
				p.x += sin( time * 0.8 + seed * 6.28 ) * 0.5;
				p.z += cos( time * 0.6 + seed * 3.14 ) * 0.4;
				vec4 mv = viewMatrix * vec4( p, 1.0 );
				gl_PointSize = size * scale / - mv.z;
				gl_Position = projectionMatrix * mv;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform sampler2D map;
			varying float vFade;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				vec4 c = texture2D( map, gl_PointCoord );
				gl_FragColor = vec4( c.rgb, c.a * 0.95 * vFade );
			}
		`,
		transparent: true,
		depthWrite: false,
	} );
	const points = new Points( geometry, material );
	points.frustumCulled = false;
	points.visible = false;
	points.name = 'weather-snow';
	return points;

}

// Small faint rings where drops hit the road, each growing and fading, again and again.
function splashes() {

	const geometry = new InstancedBufferGeometry().copy( new RingGeometry( 0.07, 0.085, 16 ).rotateX( - Math.PI / 2 ) );
	const spots = new Float32Array( MOST.splash * 3 );
	for ( let i = 0; i < MOST.splash; i ++ ) {

		const r = 2 + Math.sqrt( Math.random() ) * 12, a = Math.random() * Math.PI * 2;
		spots.set( [ Math.cos( a ) * r, 0, Math.sin( a ) * r ], i * 3 );

	}

	geometry.setAttribute( 'spot', new InstancedBufferAttribute( spots, 3 ) );
	geometry.instanceCount = 0;
	const material = new ShaderMaterial( {
		uniforms: { time: { value: 0 } },
		vertexShader: /* glsl */ `
			attribute vec3 spot;
			uniform float time;
			varying float vAlpha;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				float seed = fract( spot.x * 3.17 + spot.z * 7.31 );
				float t = fract( time * 1.4 + seed );
				vAlpha = ( 1.0 - t ) * 0.3;
				vec3 p = position * ( 0.4 + t * 1.2 ) + spot;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			varying float vAlpha;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				gl_FragColor = vec4( 0.86, 0.89, 0.93, vAlpha );
			}
		`,
		transparent: true,
		depthWrite: false,
		side: DoubleSide,
	} );
	const mesh = new Mesh( geometry, material );
	mesh.frustumCulled = false;
	mesh.visible = false;
	mesh.name = 'weather-splash';
	return mesh;

}

function uniformsFor( kind ) {

	return { time: { value: 0 }, centre: { value: new Vector3() }, wind: { value: new Vector2() }, fall: { value: FALL[ kind ] }, box: { value: { x: BOX[ 0 ], y: BOX[ 1 ] } } };

}

// The flake: six arms with side branches, and a soft glow.
function flakeTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const g = canvas.getContext( '2d' );
	g.translate( 32, 32 );
	const glow = g.createRadialGradient( 0, 0, 0, 0, 0, 30 );
	glow.addColorStop( 0, 'rgba(255,255,255,.55)' );
	glow.addColorStop( 1, 'rgba(255,255,255,0)' );
	g.fillStyle = glow;
	g.beginPath();
	g.arc( 0, 0, 30, 0, Math.PI * 2 );
	g.fill();
	g.strokeStyle = 'white';
	g.lineCap = 'round';
	for ( let i = 0; i < 6; i ++ ) {

		g.save();
		g.rotate( i * Math.PI / 3 );
		g.lineWidth = 3;
		g.beginPath();
		g.moveTo( 0, 0 );
		g.lineTo( 0, - 24 );
		g.stroke();
		g.lineWidth = 2;
		for ( const r of [ 10, 17 ] ) {

			g.beginPath();
			g.moveTo( 0, - r );
			g.lineTo( - 6, - r - 6 );
			g.moveTo( 0, - r );
			g.lineTo( 6, - r - 6 );
			g.stroke();

		}

		g.restore();

	}

	return new CanvasTexture( canvas );

}
