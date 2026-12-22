import {
	AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group,
	IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Line, LinearFilter, Matrix4, Mesh, PlaneGeometry, Points,
	Quaternion, RepeatWrapping, RingGeometry, SRGBColorSpace, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';

// How the orrery (orrery.js) looks: its Sun, its planets lit by it, their air, clouds, city lights and
// rings, the asteroid belt, the stars and the Milky Way behind, each a small shader of its own, so the
// whole view is one draw of the page's renderer, with no passes after it (a phone's memory: no bloom, no second
// target). The Sun's at the scene's middle, so every surface works out its own light from where it is.
//
// Every shader here writes the page renderer's logarithmic depth (main.js) and its colour space, and
// takes `time` (seconds, standing still with reduced motion) from the one CLOCK.

const VERTEX_HEAD = /* glsl */ `
	#include <common>
	#include <logdepthbuf_pars_vertex>
`;
const FRAGMENT_HEAD = /* glsl */ `
	#include <common>
	#include <logdepthbuf_pars_fragment>
	uniform float time;
`;
const FRAGMENT_TAIL = /* glsl */ `
	#include <colorspace_fragment>
`;

// Value noise in 3D, and a few octaves of it.
const NOISE = /* glsl */ `
	float hash13( vec3 p ) {
		p = fract( p * 0.1031 );
		p += dot( p, p.zyx + 31.32 );
		return fract( ( p.x + p.y ) * p.z );
	}
	float noise3( vec3 p ) {
		vec3 i = floor( p ), f = fract( p );
		f = f * f * ( 3.0 - 2.0 * f );
		return mix(
			mix( mix( hash13( i ), hash13( i + vec3( 1, 0, 0 ) ), f.x ), mix( hash13( i + vec3( 0, 1, 0 ) ), hash13( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
			mix( mix( hash13( i + vec3( 0, 0, 1 ) ), hash13( i + vec3( 1, 0, 1 ) ), f.x ), mix( hash13( i + vec3( 0, 1, 1 ) ), hash13( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
	}
	float fbm( vec3 p ) {
		return noise3( p ) * 0.5 + noise3( p * 2.03 + 7.1 ) * 0.27 + noise3( p * 4.1 + 3.7 ) * 0.15 + noise3( p * 8.3 + 1.3 ) * 0.08;
	}
`;

export const CLOCK = { value: 0 };

export function seeded( seed ) {

	let s = seed;
	return () => ( s = ( s * 16807 ) % 2147483647 ) / 2147483647;

}

// --- the planets ---

// The air round a world: its colour, how far up it goes (a share of its radius) and how bright; and the colour
// the light turns where day meets night.
export const AIR = {
	earth: { colour: '#5aa2ff', high: 0.034, bright: 1.0, dusk: '#ff8a4a' },
	venus: { colour: '#ffdc9a', high: 0.04, bright: 0.85, dusk: '#ffb060' },
	mars: { colour: '#e8a27a', high: 0.022, bright: 0.5, dusk: '#8fb4e0' },
	titan: { colour: '#f0a848', high: 0.09, bright: 0.8, dusk: '#ff9a40' },
	pluto: { colour: '#8fb8ff', high: 0.03, bright: 0.3, dusk: '#8fb8ff' },
	jupiter: { colour: '#ffdcb0', high: 0.012, bright: 0.45, dusk: '#d08a58' },
	saturn: { colour: '#ffe8bc', high: 0.014, bright: 0.45, dusk: '#d8a868' },
	uranus: { colour: '#b4f4ff', high: 0.03, bright: 0.6, dusk: '#8fd8ea' },
	neptune: { colour: '#6a9cff', high: 0.03, bright: 0.75, dusk: '#5a7cff' },
};

const PLANET_VERTEX = /* glsl */ `
	${ VERTEX_HEAD }
	varying vec2 vUv;
	varying vec3 vNormalW;
	varying vec3 vWorld;
	varying vec3 vPole;
	varying vec3 vCentre;
	void main() {
		vUv = uv;
		vNormalW = normalize( mat3( modelMatrix ) * normal );
		vPole = normalize( mat3( modelMatrix ) * vec3( 0.0, 1.0, 0.0 ) );
		vCentre = modelMatrix[ 3 ].xyz;
		vec4 world = modelMatrix * vec4( position, 1.0 );
		vWorld = world.xyz;
		gl_Position = projectionMatrix * viewMatrix * world;
		#include <logdepthbuf_vertex>
	}
`;

const PLANET_FRAGMENT = /* glsl */ `
	${ FRAGMENT_HEAD }
	uniform sampler2D map;
	uniform float gain;
	uniform vec3 airColour;
	uniform vec3 duskColour;
	uniform float airBright;
	uniform sampler2D relief;
	uniform float reliefOn;
	varying vec2 vUv;
	varying vec3 vNormalW;
	varying vec3 vWorld;
	varying vec3 vPole;
	varying vec3 vCentre;
	#ifdef EARTH
		uniform sampler2D clouds;
		uniform sampler2D lights;
		uniform float cloudsOn;
		uniform float lightsOn;
	#endif
	#ifdef RINGED
		uniform sampler2D rings;
		uniform float ringsOn;
		uniform float ringInner;
		uniform float ringOuter;
	#endif

	void main() {

		#include <logdepthbuf_fragment>
		vec3 N = normalize( vNormalW );
		vec3 L = normalize( - vWorld );
		vec3 V = normalize( cameraPosition - vWorld );
		vec3 pole = normalize( vPole );
		vec3 east = normalize( cross( pole, N ) + vec3( 1e-5, 0.0, 0.0 ) );
		vec3 north = cross( N, east );

		#ifdef GAS
			// The winds: each band drifts along on its own, two copies of the picture taking turns so it never
			// smears, and the bands' edges curl.
			float lat = ( vUv.y - 0.5 ) * PI;
			float wind = sin( lat * 14.0 ) * 0.6 + sin( lat * 31.0 + 1.0 ) * 0.4;
			float curl = sin( vUv.x * 125.66 + sin( lat * 40.0 ) * 2.0 ) * cos( lat * 28.0 );
			float turn = time * 0.035;
			float a = fract( turn ), b = fract( turn + 0.5 );
			vec2 push = vec2( wind * 0.022, curl * 0.0012 );
			vec3 colour = mix( texture2D( map, vUv + push * ( a - 0.5 ) ).rgb, texture2D( map, vUv + push * ( b - 0.5 ) ).rgb, abs( a * 2.0 - 1.0 ) );
		#else
			vec3 colour = texture2D( map, vUv ).rgb;
		#endif
		colour *= gain;

		vec3 n = N;
		if ( reliefOn > 0.0 ) {
			vec2 slope = ( texture2D( relief, vUv ).rg * 255.0 - 128.0 ) / 127.0;
			n = normalize( N - ( east * slope.x + north * slope.y ) * reliefOn );
		}

		float sun = dot( N, L );
		float day = smoothstep( - 0.12, 0.2, sun );
		// Air carries the light a little past the edge of day; bare rock's edge is sharp.
		float wrap = 0.1 * min( 1.0, airBright );
		float lit = max( 0.0, ( dot( n, L ) + wrap ) / ( 1.0 + wrap ) ) * smoothstep( - 0.08 - wrap, 0.06, sun );
		float rim = 1.0 - max( 0.0, dot( N, V ) );

		#ifdef EARTH
			vec2 drift = vec2( time * 0.0006, 0.0 );
			vec2 towards = vec2( dot( L, east ), dot( L, north ) );
			float cloud = texture2D( clouds, vUv - drift ).r * cloudsOn;
			// Their shadows fall away from the Sun.
			float shade = texture2D( clouds, vUv - drift + towards * vec2( 0.0022, 0.0044 ) ).r * cloudsOn;
			cloud = smoothstep( 0.04, 0.8, cloud );
			shade = smoothstep( 0.1, 0.9, shade );
			float sea = smoothstep( 0.0, 0.035, colour.b - colour.r * 1.35 ) * ( 1.0 - cloud );
			colour = mix( colour, colour * vec3( 0.75, 1.0, 1.15 ) + vec3( 0.0, 0.006, 0.016 ), sea );
			colour *= 1.0 - 0.5 * shade * ( 1.0 - cloud );
			colour = mix( colour, vec3( 0.93, 0.95, 0.98 ), cloud * 0.94 );
		#endif

		float shadow = 1.0;
		#ifdef RINGED
			// The rings between here and the Sun.
			float up = dot( L, pole );
			float reach = dot( vCentre - vWorld, pole ) / ( abs( up ) < 1e-4 ? 1e-4 : up );
			if ( reach > 0.0 ) {
				float r = length( vWorld + L * reach - vCentre );
				float at = ( r - ringInner ) / ( ringOuter - ringInner );
				if ( at > 0.0 && at < 1.0 ) shadow = 1.0 - 0.8 * ringsOn * texture2D( rings, vec2( at, 0.5 ) ).a;
			}
		#endif

		// Red and orange where the light comes low through the air.
		float low = smoothstep( - 0.1, 0.05, sun ) * ( 1.0 - smoothstep( 0.05, 0.38, sun ) );
		vec3 light = mix( vec3( 1.0, 0.975, 0.93 ), duskColour * 1.15, low * 0.75 * min( 1.0, airBright ) );
		vec3 seen = colour * light * lit * shadow * 2.1;
		// A little of the stars' light, so the night side isn't a hole in the sky.
		seen += colour * vec3( 0.018, 0.025, 0.042 );

		#ifdef EARTH
			// The Sun's glint on the sea.
			vec3 H = normalize( L + V );
			float glint = pow( max( 0.0, dot( n, H ) ), 90.0 ) * 0.9 + pow( max( 0.0, dot( n, H ) ), 14.0 ) * 0.1;
			seen += vec3( 1.0, 0.86, 0.66 ) * glint * sea * day;
			vec3 city = texture2D( lights, vUv ).rgb;
			seen += city * vec3( 1.5, 1.05, 0.55 ) * 3.6 * lightsOn * ( 1.0 - smoothstep( - 0.16, 0.08, sun ) ) * ( 1.0 - cloud * 0.75 );
		#endif

		// The air in front of it, thicker towards the edge.
		float air = pow( rim, 2.6 ) * airBright;
		seen += mix( duskColour, airColour, smoothstep( - 0.05, 0.3, sun ) ) * air * day * 0.75;
		// The brightest gently rounded off.
		seen = seen / ( 1.0 + max( vec3( 0.0 ), seen - 0.55 ) * 0.6 );

		gl_FragColor = vec4( seen, 1.0 );
		${ FRAGMENT_TAIL }

	}
`;

let white = null;
// A 1 px stand-in for a picture still on its way.
function blank( colour = '#ffffff' ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 1;
	const context = canvas.getContext( '2d' );
	context.fillStyle = colour;
	context.fillRect( 0, 0, 1, 1 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

// A planet's (or a moon's) surface. `kind`: 'earth', 'gas' or 'rock'; `rings`: { inner, outer }.
export function planetMaterial( { id, kind = 'rock', colour = '#888888', rings = null, gain = 1 } ) {

	white ??= blank();
	const air = AIR[ id ];
	return new ShaderMaterial( {
		defines: { ...( kind === 'earth' ? { EARTH: '' } : {} ), ...( kind === 'gas' ? { GAS: '' } : {} ), ...( rings ? { RINGED: '' } : {} ) },
		uniforms: {
			time: CLOCK,
			map: { value: blank( colour ) },
			gain: { value: gain },
			airColour: { value: new Color( air?.colour ?? '#000000' ) },
			duskColour: { value: new Color( air?.dusk ?? '#ffffff' ) },
			airBright: { value: air?.bright ?? 0 },
			relief: { value: white },
			reliefOn: { value: 0 },
			...( kind === 'earth' ? { clouds: { value: white }, cloudsOn: { value: 0 }, lights: { value: white }, lightsOn: { value: 0 } } : {} ),
			...( rings ? { rings: { value: white }, ringsOn: { value: 0 }, ringInner: { value: rings.inner }, ringOuter: { value: rings.outer } } : {} ),
		},
		vertexShader: PLANET_VERTEX,
		fragmentShader: PLANET_FRAGMENT,
	} );

}

// The glow of a world's air past its edge: a ball a little bigger, each point of it as bright as the
// air the line of sight grazes there is thick, on the side the Sun lights.
export function airMesh( id, size ) {

	const air = AIR[ id ];
	if ( ! air ) return null;
	const reach = 1 + air.high * 5;
	const material = new ShaderMaterial( {
		uniforms: { time: CLOCK, colour: { value: new Color( air.colour ) }, dusk: { value: new Color( air.dusk ) }, bright: { value: air.bright }, high: { value: air.high }, size: { value: size } },
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			varying vec3 vWorld;
			varying vec3 vCentre;
			void main() {
				vCentre = modelMatrix[ 3 ].xyz;
				vec4 world = modelMatrix * vec4( position, 1.0 );
				vWorld = world.xyz;
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			uniform vec3 colour;
			uniform vec3 dusk;
			uniform float bright;
			uniform float high;
			uniform float size;
			varying vec3 vWorld;
			varying vec3 vCentre;
			void main() {
				#include <logdepthbuf_fragment>
				vec3 ray = normalize( vWorld - cameraPosition );
				vec3 to = vCentre - cameraPosition;
				vec3 nearest = cameraPosition + ray * dot( to, ray ) - vCentre;
				float d = length( nearest ) / size;
				float up = max( 0.0, d - 1.0 ) / high;
				float sun = dot( normalize( nearest ), normalize( - vCentre ) );
				float glow = exp( - up * 1.5 ) * smoothstep( 5.0, 3.0, up ) * smoothstep( 0.975, 1.0, d );
				vec3 c = mix( dusk, colour, smoothstep( - 0.12, 0.25, sun ) );
				gl_FragColor = vec4( c * glow * bright * smoothstep( - 0.35, 0.3, sun ), 1.0 );
				${ FRAGMENT_TAIL }
			}
		`,
		// (Its far side, so its own nearer half never hides it; the world itself hides what's behind it.)
		side: BackSide,
		transparent: true,
		blending: AdditiveBlending,
		depthWrite: false,
	} );
	const mesh = new Mesh( new SphereGeometry( size * reach, 48, 24 ), material );
	mesh.renderOrder = 3;
	return mesh;

}

// Saturn's rings (`map`: their picture, drawn once it's in) or Uranus's thin dark ones (`faint`): lit
// through from behind, the planet's shadow across them.
export function ringMesh( { inner, outer, size, faint = false } ) {

	const geometry = new RingGeometry( inner, outer, 160, 1 );
	const material = new ShaderMaterial( {
		defines: faint ? { FAINT: '' } : {},
		uniforms: { time: CLOCK, map: { value: null }, on: { value: faint ? 1 : 0 }, inner: { value: inner }, outer: { value: outer }, size: { value: size } },
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			varying vec3 vWorld;
			varying vec3 vCentre;
			varying vec3 vUp;
			varying vec2 vAt;
			void main() {
				vAt = position.xy;
				vCentre = modelMatrix[ 3 ].xyz;
				vUp = normalize( mat3( modelMatrix ) * vec3( 0.0, 0.0, 1.0 ) );
				vec4 world = modelMatrix * vec4( position, 1.0 );
				vWorld = world.xyz;
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			uniform sampler2D map;
			uniform float on;
			uniform float inner;
			uniform float outer;
			uniform float size;
			varying vec3 vWorld;
			varying vec3 vCentre;
			varying vec3 vUp;
			varying vec2 vAt;
			void main() {
				#include <logdepthbuf_fragment>
				float r = length( vAt );
				float at = ( r - inner ) / ( outer - inner );
				#ifdef FAINT
					// (No thinner than a pixel or so, only fainter, or they'd break up into dots.)
					float px = fwidth( at ) * 1.5;
					vec3 wide = vec3( 0.045, 0.03, 0.03 );
					vec3 near_ = smoothstep( wide + px, vec3( 0.0 ), abs( vec3( at ) - vec3( 0.88, 0.55, 0.3 ) ) ) * wide / ( wide + px );
					float thin = dot( near_, vec3( 0.75, 0.4, 0.3 ) );
					vec4 ring = vec4( vec3( 0.55, 0.62, 0.68 ), thin );
				#else
					vec4 ring = texture2D( map, vec2( at, 0.5 ) );
					ring.rgb *= vec3( 4.0, 3.6, 3.0 );
				#endif
				vec3 L = normalize( - vWorld );
				vec3 V = normalize( cameraPosition - vWorld );
				vec3 up = normalize( vUp );
				// The side the Sun's on, or through them from the other.
				float same = step( 0.0, dot( up, L ) * dot( up, V ) );
				float light = mix( 0.42 * ( 1.15 - ring.a * 0.7 ), 1.0, same );
				// Looking towards the Sun, their dust shines.
				light += pow( max( 0.0, dot( - V, L ) ), 6.0 ) * 0.5;
				// The planet's shadow.
				vec3 off = vWorld - vCentre;
				float along = dot( off, L );
				float away = length( off - L * along );
				if ( along < 0.0 ) light *= mix( 0.04, 1.0, smoothstep( size * 0.97, size * 1.03, away ) );
				gl_FragColor = vec4( ring.rgb * light, ring.a * on );
				${ FRAGMENT_TAIL }
			}
		`,
		side: DoubleSide,
		transparent: true,
		depthWrite: false,
	} );
	const mesh = new Mesh( geometry, material );
	mesh.rotation.x = - Math.PI / 2;
	mesh.renderOrder = 2;
	return mesh;

}

// --- the Sun ---

export function makeSun( { size, glow } ) {

	const group = new Group();
	// How much of its widest glow's seen (group.userData.glare): all of it over the whole family, little of it with a body
	// picked, when the camera's often inside it and it would be a brown fog over everything.
	const glare = group.userData.glare = { value: 1 };
	const surface = new Mesh( new SphereGeometry( size, 64, 32 ), new ShaderMaterial( {
		uniforms: { time: CLOCK },
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			varying vec3 vAt;
			varying vec3 vNormalW;
			varying vec3 vWorld;
			void main() {
				vAt = normalize( position );
				vNormalW = normalize( mat3( modelMatrix ) * normal );
				vec4 world = modelMatrix * vec4( position, 1.0 );
				vWorld = world.xyz;
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			${ NOISE }
			varying vec3 vAt;
			varying vec3 vNormalW;
			varying vec3 vWorld;
			void main() {
				#include <logdepthbuf_fragment>
				float t = time * 0.06;
				vec3 p = vAt * 3.2;
				vec3 bend = vec3( noise3( p + t ), noise3( p.yzx - t ), noise3( p.zxy + t * 0.7 ) ) - 0.5;
				// Its grains, boiling, in brighter and duller regions, with bright threads and a few dark spots.
				float grain = fbm( vAt * 13.0 + bend * 3.0 + vec3( 0.0, t * 2.0, 0.0 ) );
				float region = fbm( p + bend * 1.6 );
				float thread = pow( 1.0 - abs( noise3( vAt * 7.0 + bend * 5.0 - t ) * 2.0 - 1.0 ), 7.0 );
				float spot = smoothstep( 0.72, 0.9, noise3( vAt * 6.5 + bend * 1.6 ) * 0.8 + grain * 0.26 ) * smoothstep( 0.65, 0.3, abs( vAt.y ) );
				float heat = 0.16 + grain * 0.66 + ( region - 0.5 ) * 0.7 + thread * 0.3 - spot * 0.75;
				float facing = max( 0.0, dot( normalize( vNormalW ), normalize( cameraPosition - vWorld ) ) );
				heat *= 0.62 + 0.42 * pow( facing, 0.6 );
				vec3 c = mix( vec3( 0.62, 0.09, 0.005 ), vec3( 1.0, 0.36, 0.035 ), smoothstep( 0.05, 0.4, heat ) );
				c = mix( c, vec3( 1.0, 0.74, 0.26 ), smoothstep( 0.35, 0.68, heat ) );
				c = mix( c, vec3( 1.0, 0.96, 0.8 ), smoothstep( 0.62, 1.05, heat ) );
				// Its edge glows into the corona.
				c += vec3( 1.0, 0.42, 0.1 ) * pow( 1.0 - facing, 3.0 ) * 0.9;
				gl_FragColor = vec4( c, 1.0 );
				${ FRAGMENT_TAIL }
			}
		`,
	} ) );
	group.add( surface );

	// The corona: a square always facing the camera, its streamers slowly turning.
	const corona = new Mesh( new PlaneGeometry( 2, 2 ), new ShaderMaterial( {
		uniforms: { time: CLOCK, reach: { value: glow }, size: { value: size }, glare },
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			uniform float reach;
			varying vec2 vAt;
			void main() {
				vAt = position.xy * reach;
				vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
				mvPosition.xy += vAt;
				gl_Position = projectionMatrix * mvPosition;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			${ NOISE }
			uniform float reach;
			uniform float size;
			uniform float glare;
			varying vec2 vAt;
			void main() {
				#include <logdepthbuf_fragment>
				float r = length( vAt );
				float d = r / size;
				vec2 way = vAt / max( r, 1e-4 );
				// (Its streamers only near it: farther out there's nothing of them to see.)
				float streams = d > 5.0 ? 0.5 : noise3( vec3( way * 2.6, time * 0.03 + d * 0.12 ) ) * 0.6 + noise3( vec3( way * 7.0, 9.0 - time * 0.05 + d * 0.3 ) ) * 0.4;
				float fade = smoothstep( 1.0, 0.25, r / reach );
				float inner = exp( - max( 0.0, d - 1.0 ) * 3.4 ) * 0.85;
				float mid = exp( - max( 0.0, d - 1.0 ) * ( 1.9 - streams * 1.35 ) ) * 0.42;
				float wide = 0.055 / ( 0.25 + d * d * 0.12 ) * fade;
				vec3 c = vec3( 1.0, 0.62, 0.24 ) * inner + vec3( 1.0, 0.5, 0.16 ) * mid * fade * ( 0.4 + 0.6 * glare ) + vec3( 1.0, 0.5, 0.22 ) * wide * glare;
				gl_FragColor = vec4( c, 1.0 );
				${ FRAGMENT_TAIL }
			}
		`,
		transparent: true,
		blending: AdditiveBlending,
		depthWrite: false,
	} ) );
	corona.frustumCulled = false;
	corona.renderOrder = 1;
	group.add( corona );
	return group;

}

// --- the sky ---

// From the real sky's frame (right ascension and declination, z the celestial north pole) into the scene's (the
// ecliptic flat, its north up): the Earth's 23.4° tilt undone, then as orrery.js's orbits.
const TILT = 23.4393 * Math.PI / 180;
export function skyToScene( x, y, z, out = new Vector3() ) {

	const ey = y * Math.cos( TILT ) + z * Math.sin( TILT );
	const ez = - y * Math.sin( TILT ) + z * Math.cos( TILT );
	return out.set( x, ez, - ey );

}

// The Milky Way behind everything (`map`: its picture, once it's in), and the real sky's stars on it
// (`addStars`: orrery's stars.bin, 8 bytes each: scripts/make-orrery-detail.mjs). It goes where the camera
// goes, so it's always as far off.
export function makeSky( { pixelRatio = 1 } = {} ) {

	const group = new Group();
	// (Its picture's laid on the ball as a globe's is; the ball's own axes are the sky's with y and z
	// swapped, so it's turned, and mirrored, into the scene: skyToScene.)
	const dome = new Mesh( new SphereGeometry( 900, 64, 32 ), new ShaderMaterial( {
		uniforms: { time: CLOCK, map: { value: null }, on: { value: 0 } },
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			varying vec2 vAt;
			void main() {
				vAt = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			uniform sampler2D map;
			uniform float on;
			varying vec2 vAt;
			void main() {
				#include <logdepthbuf_fragment>
				// (Kept square-rooted, 1 being 0.11 of white: scripts/make-orrery-detail.mjs.)
				vec3 c = textureLod( map, vAt, 0.0 ).rgb;
				c *= c * on;
				float glow = dot( c, vec3( 0.33 ) );
				// Its bright clumps and dark lanes brought out.
				c *= mix( 0.03, 0.24, smoothstep( 0.06, 0.75, glow ) );
				c += vec3( 0.0012, 0.0018, 0.0042 );
				// (Dithered: it's so dark that its steps would show.)
				c += ( rand( gl_FragCoord.xy ) - 0.5 ) * 0.0014;
				gl_FragColor = vec4( max( c, 0.0 ), 1.0 );
				${ FRAGMENT_TAIL }
			}
		`,
		side: DoubleSide,
		depthWrite: false,
	} ) );
	dome.matrixAutoUpdate = false;
	dome.matrix.makeBasis( skyToScene( 1, 0, 0 ), skyToScene( 0, 0, 1 ), skyToScene( 0, 1, 0 ) );
	dome.renderOrder = - 2;
	dome.frustumCulled = false;
	group.add( dome );

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( 3 ), 3 ) );
	geometry.setAttribute( 'light', new BufferAttribute( new Float32Array( 4 ), 4 ) );
	const stars = new Points( geometry, new ShaderMaterial( {
		uniforms: { time: CLOCK, ratio: { value: pixelRatio } },
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			uniform float ratio;
			uniform float time;
			attribute vec4 light;
			varying vec3 vColour;
			varying float vBig;
			void main() {
				float twinkle = 1.0 + 0.22 * sin( time * ( 0.8 + fract( position.x * 7.3 ) * 2.4 ) + position.y );
				vBig = smoothstep( 0.45, 1.0, light.a );
				vColour = mix( vec3( 1.0 ), light.rgb * light.rgb, 0.75 ) * ( 0.16 + 1.1 * light.a ) * mix( twinkle, 1.0, 0.3 );
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				gl_PointSize = ( 1.5 + light.a * 1.6 + vBig * 9.0 ) * ratio;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			varying vec3 vColour;
			varying float vBig;
			void main() {
				#include <logdepthbuf_fragment>
				vec2 p = gl_PointCoord * 2.0 - 1.0;
				float r = length( p );
				// A bright one: a small hard core in a soft glow.
				float core = smoothstep( 1.0, 0.2, r * mix( 1.0, 3.6, vBig ) );
				float glow = pow( max( 0.0, 1.0 - r ), 3.0 ) * 0.4 * vBig;
				gl_FragColor = vec4( vColour * ( core + glow ), 1.0 );
				${ FRAGMENT_TAIL }
			}
		`,
		transparent: true,
		blending: AdditiveBlending,
		depthWrite: false,
	} ) );
	stars.renderOrder = - 1;
	stars.frustumCulled = false;
	stars.visible = false;
	group.add( stars );

	return {
		group,
		addMap( texture ) {

			texture.generateMipmaps = false;
			texture.minFilter = LinearFilter;
			dome.material.uniforms.map.value = texture;
			dome.material.uniforms.on.value = 1;

		},
		addStars( buffer ) {

			const data = new DataView( buffer );
			const n = Math.floor( data.byteLength / 8 );
			const position = new Float32Array( n * 3 );
			const light = new Float32Array( n * 4 );
			const way = new Vector3();
			for ( let i = 0; i < n; i ++ ) {

				const ra = ( 0.5 - data.getUint16( i * 8, true ) / 65535 ) * Math.PI * 2;
				const dec = ( 0.5 - data.getUint16( i * 8 + 2, true ) / 65535 ) * Math.PI;
				skyToScene( Math.cos( dec ) * Math.cos( ra ), Math.cos( dec ) * Math.sin( ra ), Math.sin( dec ), way ).multiplyScalar( 880 );
				position.set( [ way.x, way.y, way.z ], i * 3 );
				for ( let c = 0; c < 3; c ++ ) light[ i * 4 + c ] = data.getUint8( i * 8 + 5 + c ) / 255;
				light[ i * 4 + 3 ] = data.getUint8( i * 8 + 4 ) / 255;

			}

			geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
			geometry.setAttribute( 'light', new BufferAttribute( light, 4 ) );
			stars.visible = true;

		},
	};

}

// --- the asteroid belt ---

// Rocks (`rocks` of them, lumps tumbling in the sunlight) in a haze of finer ones (`count` points); and the
// Kuiper belt's, faint, past Neptune.
export function makeBelt( { inner, depth, count, rocks = 700, outer = null, pixelRatio = 1 } ) {

	const group = new Group();
	const scatter = seeded( 11 );
	const spot = ( from, across, high ) => {

		const a = scatter() * Math.PI * 2;
		// Thickest in the middle, with a gap Jupiter keeps clear.
		let f = ( scatter() + scatter() + scatter() ) / 3;
		if ( Math.abs( f - 0.62 ) < 0.035 ) f += 0.08;
		return [ Math.cos( a ) * ( from + f * across ), ( scatter() + scatter() - 1 ) * high, Math.sin( a ) * ( from + f * across ) ];

	};

	const dust = [ ...Array.from( { length: count }, () => [ ...spot( inner, depth, 0.55 ), 0.35 + scatter() * 0.65, scatter() ] ),
		...( outer ? Array.from( { length: outer.count }, () => [ ...spot( outer.inner, outer.depth, 2.4 ), 0.12 + scatter() * 0.3, 2 ] ) : [] ) ];
	const position = new Float32Array( dust.length * 3 );
	const look = new Float32Array( dust.length * 2 );
	dust.forEach( ( [ x, y, z, bright, kind ], i ) => {

		position.set( [ x, y, z ], i * 3 );
		look.set( [ bright, kind ], i * 2 );

	} );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'look', new BufferAttribute( look, 2 ) );
	const points = new Points( geometry, new ShaderMaterial( {
		uniforms: { time: CLOCK, ratio: { value: pixelRatio } },
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			uniform float ratio;
			attribute vec2 look;
			varying vec4 vColour;
			void main() {
				vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
				vec3 warm = mix( vec3( 0.42, 0.33, 0.24 ), vec3( 0.4, 0.4, 0.42 ), clamp( look.y, 0.0, 1.0 ) );
				vColour = vec4( mix( warm, vec3( 0.45, 0.6, 0.9 ), step( 1.5, look.y ) ), look.x );
				gl_Position = projectionMatrix * mvPosition;
				// (No bigger near: close to, the rocks are what's seen.)
				gl_PointSize = clamp( 60.0 / - mvPosition.z, 1.0, 2.2 ) * ratio;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			varying vec4 vColour;
			void main() {
				#include <logdepthbuf_fragment>
				float r = length( gl_PointCoord * 2.0 - 1.0 );
				gl_FragColor = vec4( vColour.rgb, vColour.a * smoothstep( 1.0, 0.4, r ) );
				${ FRAGMENT_TAIL }
			}
		`,
		transparent: true,
		depthWrite: false,
	} ) );
	group.add( points );

	// One lump, each of its copies stretched its own way.
	const lump = new IcosahedronGeometry( 1, 1 );
	const at = lump.attributes.position;
	const corner = new Vector3();
	for ( let i = 0; i < at.count; i ++ ) {

		corner.fromBufferAttribute( at, i );
		const s = 0.78 + 0.2 * Math.sin( corner.x * 5.1 + 1 ) * Math.cos( corner.y * 4.3 ) + 0.16 * Math.sin( corner.z * 6.7 + corner.x * 3 );
		at.setXYZ( i, corner.x * s, corner.y * s, corner.z * s );

	}
	lump.computeVertexNormals();
	const instanced = new InstancedMesh( lump, new ShaderMaterial( {
		uniforms: { time: CLOCK },
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			uniform float time;
			attribute vec4 tumble;
			varying vec3 vNormalW;
			varying vec3 vWorld;
			varying float vShade;
			vec3 turned( vec3 v, vec3 axis, float a ) {
				return v * cos( a ) + cross( axis, v ) * sin( a ) + axis * dot( axis, v ) * ( 1.0 - cos( a ) );
			}
			void main() {
				float a = time * tumble.w;
				vec3 p = turned( ( instanceMatrix * vec4( position, 0.0 ) ).xyz, tumble.xyz, a ) + instanceMatrix[ 3 ].xyz;
				vNormalW = mat3( modelMatrix ) * turned( mat3( instanceMatrix ) * normal, tumble.xyz, a );
				vShade = 0.55 + 0.45 * fract( tumble.w * 41.0 );
				vec4 world = modelMatrix * vec4( p, 1.0 );
				vWorld = world.xyz;
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			varying vec3 vNormalW;
			varying vec3 vWorld;
			varying float vShade;
			void main() {
				#include <logdepthbuf_fragment>
				float lit = max( 0.0, dot( normalize( vNormalW ), normalize( - vWorld ) ) );
				vec3 rock = mix( vec3( 0.3, 0.24, 0.18 ), vec3( 0.34, 0.33, 0.33 ), fract( vShade * 7.0 ) ) * vShade;
				gl_FragColor = vec4( rock * ( lit * 2.2 + 0.05 ), 1.0 );
				${ FRAGMENT_TAIL }
			}
		`,
	} ), rocks );
	const matrix = new Matrix4();
	const turn = new Quaternion();
	const tumble = new Float32Array( rocks * 4 );
	for ( let i = 0; i < rocks; i ++ ) {

		const big = 0.014 + Math.pow( scatter(), 5 ) * 0.055;
		corner.set( scatter() - 0.5, scatter() - 0.5, scatter() - 0.5 ).normalize();
		turn.setFromAxisAngle( corner, scatter() * 6 );
		matrix.compose( new Vector3( ...spot( inner, depth, 0.5 ) ), turn, new Vector3( big * ( 0.7 + scatter() * 0.7 ), big * ( 0.6 + scatter() * 0.5 ), big ) );
		instanced.setMatrixAt( i, matrix );
		tumble.set( [ corner.x, corner.y, corner.z, 0.1 + scatter() * 0.7 ], i * 4 );

	}
	lump.setAttribute( 'tumble', new InstancedBufferAttribute( tumble, 4 ) );
	instanced.frustumCulled = false;
	group.add( instanced );
	return group;

}

// --- the orbits ---

// An orbit's line: faint all the way round, bright behind the body, fading out along where it's been. `points`:
// round it by the eccentric anomaly; orbit.userData.head: where the body is on it (0 to 1).
export function orbitLine( points, colour, opacity ) {

	const n = points.length / 3;
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( points, 3 ) );
	geometry.setAttribute( 'along', new BufferAttribute( Float32Array.from( { length: n }, ( _, i ) => i / ( n - 1 ) ), 1 ) );
	const head = { value: 0 };
	const line = new Line( geometry, new ShaderMaterial( {
		uniforms: { time: CLOCK, colour: { value: new Color( colour ) }, opacity: { value: opacity }, head },
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			attribute float along;
			varying float vAlong;
			void main() {
				vAlong = along;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			uniform vec3 colour;
			uniform float opacity;
			uniform float head;
			varying float vAlong;
			void main() {
				#include <logdepthbuf_fragment>
				float behind = fract( head - vAlong + 1.0 );
				float trail = pow( 1.0 - behind, 5.0 );
				gl_FragColor = vec4( mix( colour, vec3( 1.0 ), trail * 0.25 ), opacity * ( 0.4 + 1.9 * trail ) );
				${ FRAGMENT_TAIL }
			}
		`,
		transparent: true,
		depthWrite: false,
	} ) );
	line.userData.head = head;
	line.frustumCulled = false;
	return line;

}

// --- a comet ---

// One comet on a long thin orbit, for show (nothing to pick): its head, a curved yellowish tail of dust
// and a straight blue one of gas, both away from the Sun and longer the nearer it is.
export function makeComet() {

	const across = 24;
	const position = [], index = [];
	for ( let tail = 0; tail < 2; tail ++ ) for ( let i = 0; i <= across; i ++ ) for ( const side of [ - 1, 1 ] ) position.push( i / across, side, tail );
	for ( let tail = 0; tail < 2; tail ++ ) for ( let i = 0; i < across; i ++ ) {

		const o = tail * ( across + 1 ) * 2 + i * 2;
		index.push( o, o + 1, o + 2, o + 1, o + 3, o + 2 );

	}
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setIndex( index );
	const uniforms = { time: CLOCK, head: { value: new Vector3() }, way: { value: new Vector3( 1, 0, 0 ) }, strength: { value: 0 } };
	const tails = new Mesh( geometry, new ShaderMaterial( {
		uniforms,
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			uniform vec3 head;
			uniform vec3 way;
			uniform float strength;
			varying vec3 vAt;
			void main() {
				vAt = position;
				vec3 out_ = normalize( head );
				float len = ( position.z < 0.5 ? 3.4 : 5.0 ) * ( 0.25 + strength );
				float s = position.x;
				vec3 p = head + out_ * len * s;
				vec3 dir = out_;
				if ( position.z < 0.5 ) {
					p -= way * len * 0.35 * s * s;
					dir = normalize( out_ * len - way * len * 0.7 * s );
				}
				vec3 side = normalize( cross( dir, cameraPosition - p ) );
				p += side * position.y * ( position.z < 0.5 ? 0.05 + 0.5 * s : 0.04 + 0.13 * s );
				gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			${ NOISE }
			uniform float strength;
			varying vec3 vAt;
			void main() {
				#include <logdepthbuf_fragment>
				float edge = pow( max( 0.0, 1.0 - vAt.y * vAt.y ), 2.0 );
				float fade = pow( 1.0 - vAt.x, 2.2 );
				float wisps = 0.65 + 0.7 * noise3( vec3( vAt.x * 9.0 - time * 0.5, vAt.y * 3.0, vAt.z * 5.0 ) );
				vec3 c = vAt.z < 0.5 ? vec3( 0.85, 0.72, 0.5 ) : vec3( 0.3, 0.6, 1.0 );
				gl_FragColor = vec4( c * edge * fade * wisps * strength * 0.55, 1.0 );
				${ FRAGMENT_TAIL }
			}
		`,
		side: DoubleSide,
		transparent: true,
		blending: AdditiveBlending,
		depthWrite: false,
	} ) );
	tails.frustumCulled = false;
	const coma = new Points( new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( 3 ), 3 ) ), new ShaderMaterial( {
		uniforms,
		vertexShader: /* glsl */ `
			${ VERTEX_HEAD }
			uniform vec3 head;
			void main() {
				vec4 mvPosition = viewMatrix * vec4( head, 1.0 );
				gl_Position = projectionMatrix * mvPosition;
				gl_PointSize = clamp( 1100.0 / - mvPosition.z, 6.0, 64.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			${ FRAGMENT_HEAD }
			uniform float strength;
			void main() {
				#include <logdepthbuf_fragment>
				float r = length( gl_PointCoord * 2.0 - 1.0 );
				gl_FragColor = vec4( vec3( 0.75, 0.95, 0.9 ) * ( exp( - r * r * 22.0 ) * 1.2 + pow( max( 0.0, 1.0 - r ), 2.5 ) * 0.4 ) * ( 0.3 + strength ), 1.0 );
				${ FRAGMENT_TAIL }
			}
		`,
		transparent: true,
		blending: AdditiveBlending,
		depthWrite: false,
	} ) );
	coma.frustumCulled = false;
	const group = new Group();
	group.add( tails, coma );
	return {
		group,
		// Where it is now, and which way it's going (scene units).
		place( at, way ) {

			uniforms.head.value.copy( at );
			uniforms.way.value.copy( way ).normalize();
			uniforms.strength.value = Math.min( 1, Math.pow( 9 / Math.max( 1, at.length() ), 1.3 ) );

		},
	};

}

// A picture for a surface, as it's to be read: its colours as sRGB, round and round it.
export function asSurface( texture, { anisotropy = 1, colour = true, format = null } = {} ) {

	if ( colour ) texture.colorSpace = SRGBColorSpace;
	texture.wrapS = RepeatWrapping;
	texture.anisotropy = anisotropy;
	// (One that's read as one or two numbers a pixel is kept as that, not as four.)
	if ( format ) texture.format = format;
	return texture;

}

// Every texture a material here holds, freed (orrery.js's freeScene). `white` is shared: remade when next needed.
export function freeTextures( material, freed = new Set() ) {

	for ( const { value } of Object.values( material.uniforms ?? {} ) ) if ( value?.isTexture && ! freed.has( value ) ) {

		freed.add( value );
		value.dispose();

	}

}
