import {
	AdditiveBlending,
	BackSide,
	BufferAttribute,
	BufferGeometry,
	CustomBlending,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	OneFactor,
	OneMinusSrcAlphaFactor,
	OrthographicCamera,
	PlaneGeometry,
	Matrix4,
	Quaternion,
	Points,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	SRGBColorSpace,
	Vector3,
	WebGLCubeRenderTarget,
} from 'three';

// The sky of the worlds without air (docs/world-drive.md, "The sky on the other worlds"): the stars,
// and the sun in them.
//
// The stars are made once, on the GPU, as a picture all round (equirectangular, as the Earth's globe
// has none of): the Milky Way, a band of glow with its clumps, its dark dust lanes and its warm,
// bright core, faint red and blue clouds of gas along it, the two Magellanic Clouds and the Andromeda
// galaxy off it; and some 20,000 stars, most faint, a few bright with a soft glow and four short
// spikes, coloured as stars are by how hot they are (blue-white, white, yellow, orange), thicker
// along the band. Made-up, not a map of the real sky: the same every time (fixed seeds). They're what's
// up while NASA's real sky (STAR_MAP) comes, and stay where it can't (body.js's loadStarMap).
//
// The sun (makeSunSky) is drawn over them each frame, where the scene's sun is: its disc, the
// size it looks from that world (bigger on Mercury, smaller out at the asteroids), its corona and
// glare, which hide the stars round it, and the zodiacal light, the faint cone of sunlight off the
// dust along the planets' plane, which only a sky with no air shows by day.

// The picture's size (px): 4096 × 2048, or half that where the GPU can't hold 8192 (old phones).
// The stars are baked into a cube (six square faces, so no squeezed poles to smear), each face
// FACE pixels across: one pixel is about π / 2048 at a face's middle (rad), which the stars' sizes
// are measured in. 6 × 1024² pixels, 32 MB with their mipmaps.
const FACE = 1024;

// The sun's sphere and the twinkling stars' points, shared by every world's: a dozen of each are made
// as the page opens.
let sunShape = null;
let twinkleShape = null;

// The real sky, NASA's (bakeStars's `map`): the Deep Star Maps 2020 of NASA's Scientific Visualization
// Studio (svs.gsfc.nasa.gov/4851), 1.7 billion stars from ESA's Gaia, Hipparcos and Tycho-2 and the
// Milky Way's glow between, all round in the sky's own frame (J2000 right ascension and declination,
// equirectangular, right ascension 0 in the middle and growing to the left, north up). Made from the
// 8k map (starmap_2020_8k.exr) by halving it to 4096 × 2048, averaged in linear light so a star's
// light is kept, then sRGB, 1.25 times as bright, as WebP (scripts/make-stars.mjs says how).
export const STAR_MAP = '/sky/stars.webp';

// Each world's north pole in that sky and its prime meridian's turn at J2000 (degrees: right ascension,
// declination, W0), from the IAU's Working Group on Cartographic Coordinates (2015; Phobos's and the
// Moon's at J2000, without their wobbles): the sky turned so a world's own pole points where it really
// does (the Moon's near the ecliptic's, in Draco; Mars's and Phobos's in Cygnus, near Deneb).
const POLES = {
	earth: [ 0, 90, 190.147 ],
	moon: [ 269.9949, 66.5392, 38.3213 ],
	mercury: [ 281.0103, 61.4155, 329.5988 ],
	venus: [ 272.76, 67.16, 160.2 ],
	mars: [ 317.681, 52.887, 176.049 ],
	phobos: [ 317.68, 52.9, 35.06 ],
	// Pluto's and Charon's (they turn together): the pole their spin turns round by the right hand, as
	// New Horizons's maps have north (the IAU's is the other, 132.99° and -6.16°), and their meridians'.
	pluto: [ 312.99, 6.16, 302.7 ],
	charon: [ 312.99, 6.16, 122.7 ],
	// Enceladus's: near Saturn's own, as it goes round in Saturn's equator.
	enceladus: [ 40.66, 83.52, 6.32 ],
	// Deimos's: the IAU's (near Mars's own, as it goes round in Mars's equator).
	deimos: [ 316.65, 53.52, 79.41 ],
	// Bennu's: OSIRIS-REx's (it spins backwards, its north pole tipped 178° from its orbit's).
	bennu: [ 85.46, - 60.36, 89.65 ],
	vesta: [ 309.031, 42.235, 285.39 ],
	ceres: [ 291.418, 66.764, 170.65 ],
};

// The turn from the sky's frame (x towards right ascension 0, z the celestial north pole) into world
// `id`'s own (its body frame: z its north pole, x through 0° N 0° E), as main.js puts behind it with
// its group's turn (scene.backgroundRotation, which turns the other way: its transpose's applied).
// null for a world with no pole here.
export function skyTurn( id, out = new Quaternion() ) {

	const pole = POLES[ id ];
	if ( ! pole ) return null;
	const [ ra, dec, w ] = pole.map( degrees => degrees * Math.PI / 180 );
	const z = new Vector3( Math.cos( dec ) * Math.cos( ra ), Math.cos( dec ) * Math.sin( ra ), Math.sin( dec ) );
	// Where its equator crosses the Earth's going north, then its prime meridian W on from there.
	const node = new Vector3( - Math.sin( ra ), Math.cos( ra ), 0 );
	const x = node.clone().multiplyScalar( Math.cos( w ) ).addScaledVector( new Vector3().crossVectors( z, node ), Math.sin( w ) );
	const y = new Vector3().crossVectors( z, x );
	// Its axes in the sky's frame as columns: body to sky. The sky to the body is its transpose.
	return out.setFromRotationMatrix( new Matrix4().makeBasis( x, y, z ).transpose() );

}

// The stars, baked with `renderer` into a cube texture to put behind a world (scene.background,
// turned with it). null if they couldn't be (no WebGL in the page: the caller paints its own).
// With `map` (STAR_MAP, loaded), the real sky from it, in the sky's own frame (skyTurn turns it to
// a world's); without, the made-up one below, in the world's frame. Its render target, to free it
// with, is texture.userData.target.
export function bakeStars( renderer, map = null ) {

	try {

		const size = renderer.capabilities.maxCubemapSize >= FACE ? FACE : FACE / 2;
		const target = new WebGLCubeRenderTarget( size, {
			colorSpace: SRGBColorSpace,
			generateMipmaps: false,
			minFilter: LinearMipmapLinearFilter,
			magFilter: LinearFilter,
			depthBuffer: false,
		} );
		const material = new ShaderMaterial( {
			uniforms: { pixel: { value: Math.PI / 2 / size }, face: { value: 0 }, map: { value: map } },
			vertexShader: /* glsl */ `
				varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = vec4( position.xy, 0.0, 1.0 );
				}
			`,
			fragmentShader: map ? MAPPED : STARS,
			depthTest: false,
			depthWrite: false,
			toneMapped: false,
		} );
		const quad = new Mesh( new PlaneGeometry( 2, 2 ), material );
		quad.frustumCulled = false;
		const scene = new Scene();
		scene.add( quad );
		const camera = new OrthographicCamera( - 1, 1, 1, - 1, 0, 1 );
		const before = renderer.getRenderTarget();
		const beforeFace = renderer.getActiveCubeFace();
		const beforeLevel = renderer.getActiveMipmapLevel();
		const clearAlpha = renderer.getClearAlpha();
		renderer.setClearAlpha( 1 );
		for ( let face = 0; face < 6; face ++ ) {

			material.uniforms.face.value = face;
			// The mipmaps made once, after the last face.
			target.texture.generateMipmaps = face === 5;
			renderer.setRenderTarget( target, face );
			renderer.render( scene, camera );

		}

		renderer.setRenderTarget( before, beforeFace, beforeLevel );
		renderer.setClearAlpha( clearAlpha );
		quad.geometry.dispose();
		material.dispose();
		const texture = target.texture;
		texture.name = map ? 'nasa-stars' : 'baked-stars';
		texture.userData.target = target;
		return texture;

	} catch ( err ) {

		console.error( 'Stars', err?.message );
		return null;

	}

}

const NOISE = /* glsl */ `
	float hash13( vec3 p ) {
		p = fract( p * 0.1031 );
		p += dot( p, p.zyx + 31.32 );
		return fract( ( p.x + p.y ) * p.z );
	}
	vec4 hash43( vec3 p ) {
		vec4 q = fract( vec4( p.xyzx ) * vec4( 0.1031, 0.1030, 0.0973, 0.1099 ) );
		q += dot( q, q.wzxy + 33.33 );
		return fract( ( q.xxyz + q.yzzw ) * q.zywx );
	}
	float vnoise( vec3 p ) {
		vec3 i = floor( p );
		vec3 f = fract( p );
		f = f * f * ( 3.0 - 2.0 * f );
		return mix(
			mix( mix( hash13( i ), hash13( i + vec3( 1, 0, 0 ) ), f.x ), mix( hash13( i + vec3( 0, 1, 0 ) ), hash13( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
			mix( mix( hash13( i + vec3( 0, 0, 1 ) ), hash13( i + vec3( 1, 0, 1 ) ), f.x ), mix( hash13( i + vec3( 0, 1, 1 ) ), hash13( i + vec3( 1, 1, 1 ) ), f.x ), f.y ),
			f.z );
	}
	float fbm( vec3 p ) {
		float sum = 0.0;
		float amp = 0.5;
		for ( int k = 0; k < 6; k ++ ) {
			sum += amp * vnoise( p );
			p = p * 2.03 + vec3( 1.7, 9.2, 3.1 );
			amp *= 0.5;
		}
		return sum / 0.984;
	}
`;

// The direction a pixel of a cube's face looks (WebGL's faces: +x, -x, +y, -y, +z, -z).
const FACE_DIRECTION = /* glsl */ `
	vec3 faceDirection( int face, vec2 uv ) {
		vec2 st = uv * 2.0 - 1.0;
		vec3 d = face == 0 ? vec3( 1.0, - st.y, - st.x )
			: face == 1 ? vec3( - 1.0, - st.y, st.x )
			: face == 2 ? vec3( st.x, 1.0, st.y )
			: face == 3 ? vec3( st.x, - 1.0, - st.y )
			: face == 4 ? vec3( st.x, - st.y, 1.0 )
			: vec3( - st.x, - st.y, - 1.0 );
		return normalize( d );
	}
`;

// NASA's map, onto the cube: each pixel the mean of four looks across it (the map's as fine as a face
// at the equator, finer across near the poles), at the map's own size (no mipmaps, so no seam where
// right ascension comes round). The map's sRGB, decoded as it's read (its colorSpace), and written back out as sRGB.
const MAPPED = /* glsl */ `
	uniform float pixel;
	uniform int face;
	uniform sampler2D map;
	varying vec2 vUv;
	#include <common>
	${ FACE_DIRECTION }

	vec3 look( vec3 d ) {
		float ra = atan( d.y, d.x );
		float dec = asin( clamp( d.z, - 1.0, 1.0 ) );
		vec2 uv = vec2( fract( 0.5 - ra / PI2 ), 0.5 + dec / PI );
		return textureLod( map, uv, 0.0 ).rgb;
	}

	void main() {
		// A quarter of a pixel each way (a face's pixel, pixel rad at its middle, is 1 / size of its uv).
		vec2 step = vec2( 0.25 * pixel / ( PI * 0.5 ) );
		vec3 colour = vec3( 0.0 );
		for ( int i = 0; i < 4; i ++ ) {
			vec2 off = vec2( i % 2 == 0 ? - 1.0 : 1.0, i < 2 ? - 1.0 : 1.0 ) * step;
			colour += look( faceDirection( face, vUv + off ) );
		}
		gl_FragColor = vec4( colour * 0.25, 1.0 );
		#include <colorspace_fragment>
	}
`;

const STARS = /* glsl */ `
	uniform float pixel;
	uniform int face;
	varying vec2 vUv;
	#include <common>
	${ NOISE }

	// A star's colour by how hot it is (0: the hottest, blue-white; 1: the coolest, orange-red).
	vec3 starColour( float t ) {
		vec3 c = mix( vec3( 0.6, 0.72, 1.0 ), vec3( 0.86, 0.9, 1.0 ), smoothstep( 0.0, 0.2, t ) );
		c = mix( c, vec3( 1.0, 0.98, 0.94 ), smoothstep( 0.2, 0.45, t ) );
		c = mix( c, vec3( 1.0, 0.86, 0.64 ), smoothstep( 0.6, 0.8, t ) );
		return mix( c, vec3( 1.0, 0.66, 0.42 ), smoothstep( 0.88, 1.0, t ) );
	}

	// One layer of stars: one at most in each cell of a grid scale cells across the unit sphere,
	// kept with the chance chance (times crowd, more along the Milky Way); size their width
	// (pixels) and light their brightness, each star's own power steep of a random number, so
	// most are faint. spikes: the brightest get four short spikes and a glow.
	vec3 stars( vec3 d, float scale, float chance, float crowd, float size, float light, float steep, float seed, bool spikes ) {
		vec3 p = d * scale;
		vec3 c = floor( p );
		vec3 sum = vec3( 0.0 );
		for ( int x = - 1; x <= 1; x ++ ) for ( int y = - 1; y <= 1; y ++ ) for ( int z = - 1; z <= 1; z ++ ) {
			vec3 cell = c + vec3( x, y, z );
			vec4 h = hash43( cell + seed );
			if ( h.w > chance * crowd ) continue;
			vec3 at = normalize( cell + 0.15 + 0.7 * h.xyz );
			vec3 off = d - at;
			float r2 = dot( off, off );
			float bright = pow( hash13( cell * 1.37 + seed + 5.0 ), steep );
			float width = pixel * size * ( 0.5 + 0.9 * bright );
			float core = exp( - r2 / ( width * width ) );
			float glow = 0.0;
			if ( spikes && bright > 0.55 ) {
				vec3 east = normalize( cross( vec3( 0.0, 1.0, 0.0001 ), at ) );
				vec3 north = cross( at, east );
				float a = abs( dot( off, east ) ) / pixel;
				float b = abs( dot( off, north ) ) / pixel;
				float reach = 4.0 + 16.0 * bright;
				float spike = exp( - b * b / 0.5 ) * max( 0.0, 1.0 - a / reach ) + exp( - a * a / 0.5 ) * max( 0.0, 1.0 - b / reach );
				glow = spike * 0.22 * bright + exp( - sqrt( r2 ) / ( pixel * ( 2.0 + 4.0 * bright ) ) ) * 0.08 * bright;
			}
			sum += starColour( hash13( cell * 2.11 + seed + 9.0 ) ) * ( core * light * ( 0.02 + 1.6 * bright ) + glow );
		}
		return sum;
	}

	// A soft blob of light round at, wide (rad) across, stretched stretch times along along.
	float blob( vec3 d, vec3 at, vec3 along, float wide, float stretch ) {
		vec3 off = d - at;
		float a = dot( off, along );
		vec3 side = off - a * along;
		return exp( - ( a * a / ( stretch * stretch ) + dot( side, side ) ) / ( wide * wide ) ) * step( 0.0, dot( d, at ) );
	}

	void main() {
		// The direction this pixel of this face of the cube looks (WebGL's faces: +x, -x, +y, -y, +z, -z).
		vec2 st = vUv * 2.0 - 1.0;
		vec3 d = face == 0 ? vec3( 1.0, - st.y, - st.x )
			: face == 1 ? vec3( - 1.0, - st.y, st.x )
			: face == 2 ? vec3( st.x, 1.0, st.y )
			: face == 3 ? vec3( st.x, - 1.0, - st.y )
			: face == 4 ? vec3( st.x, - st.y, 1.0 )
			: vec3( - st.x, - st.y, - 1.0 );
		d = normalize( d );

		// The Milky Way: its plane tilted across the sky, its core one way along it.
		vec3 pole = normalize( vec3( 0.32, 0.86, - 0.4 ) );
		vec3 core = normalize( cross( pole, vec3( 0.0, 0.0, 1.0 ) ) );
		float lat = dot( d, pole );
		float toCore = dot( d, core );
		// Wavy, wider toward the core.
		float wave = 0.03 * sin( atan( dot( d, cross( pole, core ) ), toCore ) * 3.0 );
		float b = lat - wave;
		float wide = mix( 0.1, 0.19, smoothstep( - 0.2, 1.0, toCore ) );
		float band = exp( - b * b / ( wide * wide ) );
		float bulge = exp( - b * b / 0.022 ) * exp( - ( 1.0 - toCore ) / 0.05 );
		float clumps = fbm( d * 3.6 + 2.0 );
		float fine = fbm( d * 13.0 + 7.0 );
		float glow = band * ( 0.25 + 0.75 * clumps * clumps * 1.6 ) * ( 0.65 + 0.35 * fine ) * ( 0.5 + 0.5 * smoothstep( - 1.0, 1.0, toCore ) ) + bulge * 1.3;
		// The dust lanes: dark rifts along the middle of the band, the Great Rift splitting it by the core.
		float lanes = smoothstep( 0.42, 0.7, fbm( d * 6.5 + 13.0 ) );
		float middle = exp( - pow( b + 0.012, 2.0 ) / 0.0022 );
		float rift = exp( - pow( b + 0.004, 2.0 ) / 0.0006 ) * smoothstep( 0.2, 0.9, toCore );
		glow *= 1.0 - clamp( 0.9 * lanes * middle + 0.55 * middle * smoothstep( 0.35, 0.65, fine ) + 0.45 * rift, 0.0, 0.9 );
		vec3 colour = glow * mix( vec3( 0.42, 0.47, 0.62 ), vec3( 0.78, 0.62, 0.42 ), clamp( bulge * 1.4 + 0.25 * smoothstep( 0.3, 1.0, toCore ), 0.0, 1.0 ) ) * 0.16;

		// Clouds of glowing gas along it: red (hydrogen) and, fewer, blue (dust lit by young stars).
		float gas = smoothstep( 0.6, 0.82, fbm( d * 5.0 + 31.0 ) ) * exp( - b * b / 0.012 );
		float blue = smoothstep( 0.66, 0.86, fbm( d * 7.0 + 47.0 ) ) * exp( - b * b / 0.02 );
		colour += gas * vec3( 0.32, 0.05, 0.08 ) * ( 0.5 + fine ) * 0.12 + blue * vec3( 0.06, 0.12, 0.3 ) * 0.07;

		// The Magellanic Clouds (two fuzzy patches well off the band) and Andromeda (a small tilted oval).
		vec3 large = normalize( - 0.55 * pole + 0.6 * core + vec3( 0.3, - 0.2, 0.5 ) );
		vec3 small = normalize( large + vec3( 0.18, 0.08, - 0.12 ) );
		float clouds = blob( d, large, vec3( 1.0, 0.0, 0.0 ), 0.07, 1.6 ) * ( 0.55 + 0.6 * fbm( d * 40.0 ) ) + 0.6 * blob( d, small, vec3( 0.0, 1.0, 0.0 ), 0.04, 1.4 ) * ( 0.6 + 0.5 * fbm( d * 50.0 + 3.0 ) );
		vec3 andromeda = normalize( 0.45 * pole - 0.7 * core + vec3( - 0.3, 0.1, 0.4 ) );
		vec3 tilt = normalize( cross( andromeda, vec3( 0.3, 1.0, 0.2 ) ) );
		float galaxy = blob( d, andromeda, tilt, 0.012, 3.0 ) + 1.8 * blob( d, andromeda, tilt, 0.004, 2.2 );
		colour += clouds * vec3( 0.07, 0.07, 0.085 ) + galaxy * vec3( 0.1, 0.09, 0.08 );

		// A faint glow of stars too far to see one by one, and the dark between.
		colour += vec3( 0.0012, 0.0014, 0.0022 ) * ( 0.6 + fbm( d * 9.0 ) );

		// The stars: thicker along the band, three sizes.
		float crowd = 1.0 + 2.6 * band * ( 0.6 + clumps ) + 3.0 * bulge;
		colour += stars( d, 210.0, 0.02, crowd, 0.7, 0.3, 3.0, 1.0, false );
		colour += stars( d, 72.0, 0.05, 0.6 + 0.4 * crowd, 0.85, 0.6, 4.0, 17.0, false );
		colour += stars( d, 24.0, 0.06, 1.0, 1.0, 1.2, 6.0, 41.0, true );

		gl_FragColor = vec4( colour, 1.0 );
		#include <colorspace_fragment>
	}
`;

// The sun in a sky with no air (or through a thin one, Mars's): a sphere round the camera drawn
// over the stars and before everything else, as makeSky's is. `sun`: look.star, { size: its disc's
// radius as it looks (rad), glow: how bright it is next to the Earth's (1) }. Its colour is
// added, and as much as its glare it hides what's behind (the stars round the sun).
export function makeSunSky( { size, glow } ) {

	const material = new ShaderMaterial( {
		uniforms: {
			sun: { value: new Vector3( 0, 1, 0 ) },
			// The planets' plane (the zodiacal light's), through the sun.
			plane: { value: new Vector3( 1, 0, 0 ) },
			size: { value: size },
			glow: { value: glow },
			// How much air is in the way: 0 in space or on a world with none, 1 down in Mars's.
			air: { value: 0 },
		},
		vertexShader: /* glsl */ `
			varying vec3 vWorld;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vec4 world = modelMatrix * vec4( position, 1.0 );
				vWorld = world.xyz;
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 sun;
			uniform vec3 plane;
			uniform float size;
			uniform float glow;
			uniform float air;
			varying vec3 vWorld;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			${ NOISE }
			void main() {
				#include <logdepthbuf_fragment>
				vec3 d = normalize( vWorld - cameraPosition );
				vec3 s = normalize( sun );
				float angle = acos( clamp( dot( d, s ), - 1.0, 1.0 ) );
				float r = angle / size;
				// Its disc, darker and redder toward its edge (limb darkening).
				float edge = sqrt( max( 0.0, 1.0 - r * r ) );
				float disc = 1.0 - smoothstep( 0.9, 1.0, r );
				vec3 colour = disc * mix( vec3( 1.0, 0.72, 0.45 ), vec3( 1.0, 0.97, 0.92 ), pow( edge, 0.4 ) ) * 6.0;
				// The corona: streamers round it, uneven with angle, a few of its widths out.
				vec3 east = normalize( cross( s, vec3( 0.0, 1.0, 0.001 ) ) );
				float around = atan( dot( d, cross( s, east ) ), dot( d, east ) );
				float streamers = 0.55 + 0.9 * pow( fbm( vec3( cos( around ) * 2.5, sin( around ) * 2.5, 1.3 ) ), 2.0 );
				float corona = r > 1.0 ? pow( 1.0 / r, 2.6 ) * streamers * ( 1.0 - air ) : 0.0;
				// The glare: soft light round it, wider the brighter it is.
				float bright = sqrt( glow );
				float glare = bright * ( 0.4 * exp( - angle / ( 0.012 + 0.008 * bright ) ) + 0.05 * exp( - angle / ( 0.04 + 0.02 * bright ) ) + 0.008 * exp( - angle / 0.15 ) );
				// The zodiacal light: a cone along the planets' plane, brightest by the sun.
				float off = dot( d, normalize( plane ) );
				float zodiac = exp( - off * off / ( 0.004 + 0.06 * angle ) ) * exp( - angle / 0.7 ) * smoothstep( size * 6.0, 0.25, angle ) * ( 1.0 - air );
				colour += vec3( 1.0, 0.93, 0.82 ) * ( corona * 0.9 + glare ) + vec3( 0.95, 0.88, 0.75 ) * zodiac * 0.025 * bright;
				// What's behind is hidden as much as the light is bright: no stars by the sun.
				// And dazzled by it, the eye sees fewer stars anywhere near it: they fade out within about 30°.
				float dazzle = 0.92 * smoothstep( 0.55, 0.06, angle ) * min( 1.0, bright );
				// (Not through Mars's air by day: there it's the sky behind, as bright as the glare.)
				float hide = clamp( disc + ( corona * 0.8 + glare * 3.0 + dazzle ) * ( 1.0 - air ), 0.0, 1.0 );
				gl_FragColor = vec4( colour, hide );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		side: BackSide,
		// Premultiplied: its light added, what's behind dimmed by `hide`.
		blending: CustomBlending,
		blendSrc: OneFactor,
		blendDst: OneMinusSrcAlphaFactor,
		depthWrite: false,
		depthTest: false,
	} );
	const mesh = new Mesh( sunShape ??= new SphereGeometry( 1, 48, 24 ), material );
	// After a world's own sky (-2), before what hangs in it (-1), so the Earth or Mars goes over it.
	mesh.renderOrder = - 1.5;
	mesh.name = 'sun-in-the-sky';
	mesh.raycast = () => {};
	mesh.frustumCulled = false;
	return mesh;

}

// Twinkling stars: TWINKLES brighter ones drawn as points over the baked stars, each a soft dot a few
// pixels across, its brightness shimmering at its own pace (a real sky with no air holds still,
// but this is a game's: owner's asking, 2026-12-08). Made up, the same on every visit (a seeded
// random). A sphere's worth round the camera (placeSky), turned with the world as the baked stars
// are, under the sun (whose glare and dazzle hide them near it) and faded out by a day sky (`day`).
const TWINKLES = 900;

function twinklePoints() {

	let seed = 20261208;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	const at = new Float32Array( TWINKLES * 3 );
	const look = new Float32Array( TWINKLES * 4 );
	for ( let i = 0; i < TWINKLES; i ++ ) {

		// Evenly over the sphere.
		const z = random() * 2 - 1, a = random() * Math.PI * 2, r = Math.sqrt( 1 - z * z );
		at.set( [ r * Math.cos( a ), z, r * Math.sin( a ) ], i * 3 );
		// Brightness (most faint), temperature (0 blue-white to 1 orange), pace and phase.
		look.set( [ Math.pow( random(), 2.5 ), random(), 0.6 + random() * 2.2, random() * Math.PI * 2 ], i * 4 );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( at, 3 ) );
	geometry.setAttribute( 'look', new BufferAttribute( look, 4 ) );
	return geometry;

}

export function makeTwinkles() {

	twinkleShape ??= twinklePoints();
	const material = new ShaderMaterial( {
		uniforms: { time: { value: 0 }, night: { value: 1 }, scale: { value: 1 } },
		vertexShader: /* glsl */ `
			attribute vec4 look;
			uniform float time;
			uniform float night;
			uniform float scale;
			varying vec3 vColour;
			void main() {
				float bright = look.x;
				// Two slow waves and a quick one: a shimmer, now and then a flicker.
				float t = time * look.z + look.w;
				float twinkle = 0.55 + 0.25 * sin( t ) + 0.12 * sin( t * 2.7 + 1.3 ) + 0.13 * sin( t * 7.1 + look.w * 3.0 );
				vec3 hot = mix( vec3( 0.7, 0.8, 1.0 ), vec3( 1.0, 0.97, 0.92 ), smoothstep( 0.0, 0.5, look.y ) );
				vColour = mix( hot, vec3( 1.0, 0.75, 0.5 ), smoothstep( 0.6, 1.0, look.y ) ) * ( 0.5 + 1.3 * bright ) * twinkle * night;
				gl_PointSize = ( 2.4 + 3.6 * bright ) * ( 0.8 + 0.4 * twinkle ) * scale;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}
		`,
		fragmentShader: /* glsl */ `
			varying vec3 vColour;
			void main() {
				vec2 p = gl_PointCoord * 2.0 - 1.0;
				float r2 = dot( p, p );
				if ( r2 > 1.0 ) discard;
				gl_FragColor = vec4( vColour * ( exp( - r2 * 4.0 ) + 0.25 * exp( - r2 * 1.2 ) ), 1.0 );
				#include <colorspace_fragment>
			}
		`,
		blending: AdditiveBlending,
		depthWrite: false,
		depthTest: false,
		// Drawn with the opaque things, first (renderOrder), as the sun and a world's sky are: among the
		// transparent ones, after the ground, they were drawn over it.
		transparent: false,
	} );
	const points = new Points( twinkleShape, material );
	// Over the stars (the background) and a world's own sky (-2), under the sun (-1.5).
	points.renderOrder = - 1.8;
	points.name = 'twinkling-stars';
	points.raycast = () => {};
	points.frustumCulled = false;
	return points;

}
