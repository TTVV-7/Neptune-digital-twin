import { CustomBlending, OneFactor, ZeroFactor, BackSide, DataTexture, LinearFilter, Matrix3, Matrix4, Mesh, RedFormat, RepeatWrapping, ClampToEdgeWrapping, ShaderMaterial, SphereGeometry, UnsignedByteType, Vector3 } from 'three';
import { now } from './daylight.js';
import { sunDirection } from './sun-rules.js';
import { AURORA_CHANCE, auroraGrid, auroraSeen, auroraWords } from './sky-rules.js';

// The aurora, where NOAA's forecast says it is now (docs/world-drive.md, "The night sky: satellites
// and the aurora"), for everyone: its OVATION model's chance of the aurora overhead on a 1° grid of
// the Earth (the Worker's GET /api/aurora, sky-feeds.js), drawn as light in the real aurora's layer,
// 95 to 300 km up: green low down, red and purple higher, in curtains and folds that drift. It's a
// dome round the camera whose shader looks along each pixel's way through that layer, so it's where
// the forecast says from the ground (low in the sky to the north from Vancouver on a good night,
// overhead in Yellowknife) and from space (the ring round the pole, on the night side). Only in the
// dark: on the ground the sky must be dark, and every point of it must be on the night side.

// The forecast is asked for again after this long (s), or after nothing came back, AGAIN_EMPTY.
const ASK = 10 * 60;
const AGAIN_EMPTY = 10 * 60;
// How often (s) the aurora round the camera is looked for on the grid (auroraSeen).
const LOOK = 2;
// The layer's bottom and top (m over the ground), how far through it one pixel looks at most (m),
// and in how many steps.
const LAYER = [ 95e3, 300e3 ];
const MOST_PATH = 2500e3;
const STEPS = 18;
// How bright, all told.
const BRIGHT = 1.6;
const TEST = import.meta.env?.DEV ? window.worldDriveSkyTest ?? null : null;

// scene; earth: the Earth's group (its frame); camera; chip: the chip's element, or null.
export function createAurora( { scene, earth, camera, chip = null } ) {

	const data = new Uint8Array( 360 * 181 );
	const grid = new DataTexture( data, 360, 181, RedFormat, UnsignedByteType );
	grid.wrapS = RepeatWrapping;
	grid.wrapT = ClampToEdgeWrapping;
	grid.magFilter = grid.minFilter = LinearFilter;
	grid.needsUpdate = true;

	const uniforms = {
		grid: { value: grid },
		centre: { value: new Vector3() },
		turn: { value: new Matrix3() },
		eye: { value: new Vector3() },
		sun: { value: new Vector3( 1, 0, 0 ) },
		radius: { value: 6371e3 },
		time: { value: 0 },
		strength: { value: 0 },
		low: { value: 1 },
	};
	const material = new ShaderMaterial( {
		uniforms,
		vertexShader: `
			varying vec3 vWorld;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vec4 world = modelMatrix * vec4( position, 1.0 );
				vWorld = world.xyz;
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			varying vec3 vWorld;
			uniform sampler2D grid;
			uniform vec3 centre;
			uniform mat3 turn;
			uniform vec3 eye;
			uniform vec3 sun;
			uniform float radius;
			uniform float time;
			uniform float strength;
			uniform float low;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			float hash( vec2 p ) {
				return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
			}
			float noise( vec2 p ) {
				vec2 i = floor( p ), f = fract( p );
				f = f * f * ( 3.0 - 2.0 * f );
				return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), f.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + vec2( 1, 1 ) ), f.x ), f.y );
			}
			// Where a ray from o along d meets a sphere of radius r: ( near, far ), or ( 1, -1 ) for never.
			vec2 meet( vec3 o, vec3 d, float r ) {
				float b = dot( o, d );
				float c = dot( o, o ) - r * r;
				float h = b * b - c;
				if ( h < 0.0 ) return vec2( 1.0, - 1.0 );
				h = sqrt( h );
				return vec2( - b - h, - b + h );
			}
			void main() {
				#include <logdepthbuf_fragment>
				vec3 d = normalize( vWorld - eye );
				vec3 o = eye - centre;
				float low = radius + ${ LAYER[ 0 ].toFixed( 1 ) }, high = radius + ${ LAYER[ 1 ].toFixed( 1 ) };
				vec2 outer = meet( o, d, high );
				if ( outer.y <= 0.0 ) discard;
				float a = max( 0.0, outer.x ), b = outer.y;
				vec2 inner = meet( o, d, low );
				if ( inner.y > 0.0 && inner.x <= inner.y ) {
					// Under the layer, from where the ray comes out of the inner sphere; from over it, to
					// where it goes into it.
					if ( inner.x > a ) b = min( b, inner.x ); else a = max( a, inner.y );
				}
				vec2 ground = meet( o, d, radius );
				if ( ground.x > 0.0 && ground.x <= ground.y ) b = min( b, ground.x );
				b = min( b, a + ${ MOST_PATH.toFixed( 1 ) } );
				if ( b <= a ) discard;
				float step = ( b - a ) / ${ STEPS.toFixed( 1 ) };
				float t = a + step * ( 0.35 + 0.3 * hash( gl_FragCoord.xy ) );
				vec3 light = vec3( 0.0 );
				for ( int i = 0; i < ${ STEPS }; i ++ ) {
					vec3 q = o + d * t;
					float r = length( q );
					vec3 n = q / r;
					float h = r - radius;
					vec3 e = turn * n;
					float lon = atan( e.y, e.x );
					float lat = asin( clamp( e.z, - 1.0, 1.0 ) );
					float lonDeg = lon * ${ ( 180 / Math.PI ).toFixed( 6 ) };
					float latDeg = lat * ${ ( 180 / Math.PI ).toFixed( 6 ) };
					float chance = texture2D( grid, vec2( ( lonDeg + 0.5 ) / 360.0, ( latDeg + 90.5 ) / 181.0 ) ).r * 255.0;
					float glow = smoothstep( ${ AURORA_CHANCE[ 0 ].toFixed( 1 ) }, ${ AURORA_CHANCE[ 1 ].toFixed( 1 ) }, chance );
					// On the night side only.
					glow *= smoothstep( 0.05, - 0.12, dot( n, sun ) );
					if ( glow > 0.001 ) {
						// Curtains: rays along the oval (east-west), folding and drifting.
						float fold = noise( vec2( lonDeg * 0.9 + time * 0.02, latDeg * 0.6 ) );
						float rays = noise( vec2( lonDeg * 14.0 + fold * 9.0 - time * 0.12, latDeg * 0.5 ) );
						rays = 0.25 + 0.75 * pow( rays, 1.6 );
						float band = 0.35 + 0.65 * smoothstep( 0.25, 0.75, noise( vec2( lonDeg * 1.7 - time * 0.01, latDeg * 2.2 + fold * 2.0 ) ) );
						// A sharp bottom edge, then fading up.
						float base = 100e3 + 18e3 * fold;
						float rise = smoothstep( base - 4e3, base + 6e3, h ) * exp( - max( 0.0, h - base ) / 65e3 );
						vec3 colour = mix( vec3( 0.18, 1.0, 0.45 ), vec3( 0.95, 0.18, 0.45 ), smoothstep( 160e3, 260e3, h ) );
						light += colour * glow * rays * band * rise * step;
					}
					t += step;
				}
				// From the ground, dimmed down by the horizon's thick air.
				light *= mix( 1.0, smoothstep( - 0.02, 0.14, dot( d, normalize( o ) ) ), low );
				light *= strength * ${ BRIGHT.toFixed( 2 ) } / 400e3;
				if ( max( light.r, max( light.g, light.b ) ) < 0.002 ) discard;
				gl_FragColor = vec4( light, 1.0 );
			}`,
		side: BackSide, transparent: true, depthWrite: false,
		// Light added to what's behind, the canvas's alpha left as it was: the night's sky behind the
		// canvas (the page's stars) still shows through round it.
		blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
	} );
	const dome = new Mesh( new SphereGeometry( 1, 48, 24 ), material );
	dome.frustumCulled = false;
	dome.name = 'aurora';
	dome.renderOrder = 1;

	let cells = null;
	let asking = false;
	let nextAsk = 0;
	let clock = 0;
	let looked = - Infinity;
	let seen = null;

	async function ask() {

		asking = true;
		let answer = null;
		try {

			answer = TEST?.aurora ? TEST.aurora : await fetch( '/api/aurora', { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null );
			const got = auroraGrid( answer );
			if ( got ) {

				cells = got;
				data.set( got );
				grid.needsUpdate = true;
				looked = - Infinity;

			}

		} catch {

			answer = null;

		}

		asking = false;
		nextAsk = clock + ( cells ? ASK : AGAIN_EMPTY );

	}

	const _m = new Matrix4();
	const _p = new Vector3();

	return {

		dome,

		// Every frame. dt (s); on: whether to show it (on the Earth, the switch on); dark: how dark the
		// sky is where the camera is (0..1); space: how far into space the camera is (0 low .. 1 above
		// the sky); place: { lat, lon } of the camera; counting: whether the chip's in view (driving).
		update( dt, { on, dark, space, place, counting } ) {

			clock += dt;
			const shown = on && Math.max( dark, space ) > 0.01;
			if ( ! shown ) {

				if ( dome.parent ) dome.removeFromParent();
				if ( chip && ! chip.hidden ) chip.hidden = true;
				return;

			}

			if ( ! asking && clock >= nextAsk ) ask();
			if ( clock - looked >= LOOK && cells && place ) {

				looked = clock;
				seen = auroraSeen( cells, place.lat, place.lon );

			}

			// Near the ground, only with some to see: else nothing's drawn (the shader's work saved).
			const worth = cells && ( space > 0.5 || seen );
			if ( ! worth ) {

				if ( dome.parent ) dome.removeFromParent();

			} else {

				if ( ! dome.parent ) scene.add( dome );
				earth.updateMatrixWorld();
				camera.updateMatrixWorld();
				uniforms.centre.value.setFromMatrixPosition( earth.matrixWorld );
				uniforms.turn.value.setFromMatrix4( _m.copy( earth.matrixWorld ).invert() );
				uniforms.sun.value.fromArray( sunDirection( now() ) ).transformDirection( earth.matrixWorld );
				uniforms.eye.value.setFromMatrixPosition( camera.matrixWorld );
				// The ground's radius under the camera: its way from the middle less its height.
				uniforms.radius.value = _p.copy( uniforms.eye.value ).sub( uniforms.centre.value ).length() - ( place?.height ?? 0 );
				uniforms.time.value = clock;
				uniforms.strength.value = Math.max( dark, space );
				uniforms.low.value = 1 - space;
				// From the ground it's sky, behind everything (just inside the far plane); from space
				// the shader itself leaves out what's behind the Earth.
				material.depthTest = space < 0.5;
				dome.position.copy( uniforms.eye.value );
				dome.scale.setScalar( camera.far * 0.9 );

			}

			if ( chip ) {

				const words = counting ? auroraWords( seen, dark ) : '';
				if ( chip.textContent !== words ) chip.textContent = words;
				chip.hidden = ! words;

			}

		},

		// The aurora seen round the camera (auroraSeen's), for tests; and whether there's a forecast.
		get seen() {

			return seen;

		},
		get known() {

			return !! cells;

		},

	};

}
