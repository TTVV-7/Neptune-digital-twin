import { BackSide, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three';

// City Drive's sky as an environment map (prefiltered once): blue overhead, pale at the horizon, a
// warm patch where the sun is and grey-green ground below, so glass towers reflect a sky and the
// street rather than nothing (which reads black). By the time of day (daytime.js) the sun goes down it in
// a red glow, and at night there are stars and a moon; refresh() draws what's reflected again.
export function skyEnvironment( renderer, { zenith = 0x5b8fc7, horizon = 0xdde8ef, ground = 0x6c6f68, sun = [ - 0.35, 0.6, - 0.7 ] } = {} ) {

	const scene = new Scene();
	const material = new ShaderMaterial( {
		side: BackSide,
		depthWrite: false,
		uniforms: {
			zenith: { value: new Color( zenith ) },
			horizon: { value: new Color( horizon ) },
			ground: { value: new Color( ground ) },
			sunDir: { value: new Vector3( ...sun ) },
			moonDir: { value: new Vector3( 0, 1, 0 ) },
			// How much of the stars and moon shows, and of the glow round a low sun.
			night: { value: 0 },
			glow: { value: 0 },
			// The weather's (weather.js): how far the clouds have closed over, their colours, and how much of
			// the sun's disc shows.
			cover: { value: 0 },
			cloudLight: { value: new Color( 0xffffff ) },
			cloudDark: { value: new Color( 0xc7ccd6 ) },
			sunShare: { value: 1 },
		},
		vertexShader: `varying vec3 vDir;
void main() { vDir = normalize( position ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); gl_Position.z = gl_Position.w; }`,
		fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sunDir; uniform vec3 moonDir; uniform float night; uniform float glow; uniform float cover; uniform vec3 cloudLight; uniform vec3 cloudDark; uniform float sunShare; varying vec3 vDir;
float cloudHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float cloudNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( cloudHash( i ), cloudHash( i + vec2( 1, 0 ) ), f.x ), mix( cloudHash( i + vec2( 0, 1 ) ), cloudHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}
void main() {
	vec3 d = normalize( vDir );
	vec3 sky = mix( horizon, zenith, pow( clamp( d.y, 0.0, 1.0 ), 0.55 ) );
	vec3 sunTo = normalize( sunDir );
	// A low sun's glow: a red and gold band along the horizon, widest under the sun.
	float toward = 0.5 + 0.5 * dot( normalize( d.xz + 1e-5 ), normalize( sunTo.xz + 1e-5 ) );
	float band = glow * ( 1.0 - cover ) * pow( toward, 3.0 );
	sky = mix( sky, vec3( 1.0, 0.36, 0.1 ), band * 0.8 * exp( - max( d.y, 0.0 ) * 7.0 ) );
	sky = mix( sky, vec3( 1.0, 0.62, 0.28 ), band * 0.6 * exp( - abs( d.y - 0.05 ) * 16.0 ) );
	if ( night > 0.01 && d.y > 0.0 ) {
		// Stars: a point here and there in a grid over the sky, each its own brightness.
		vec2 grid = d.xz / ( 1.0 + d.y ) * 90.0;
		vec2 cell = floor( grid ), in_ = fract( grid ) - 0.5;
		float pick = cloudHash( cell + 0.5 );
		vec2 off = ( vec2( cloudHash( cell + 3.7 ), cloudHash( cell + 9.2 ) ) - 0.5 ) * 0.6;
		float star = step( 0.72, pick ) * ( 1.0 - smoothstep( 0.02, 0.09, length( in_ - off ) ) ) * ( 0.25 + 1.6 * pow( cloudHash( cell + 1.9 ), 4.0 ) );
		sky += vec3( 0.85, 0.92, 1.0 ) * star * night * ( 1.0 - cover ) * smoothstep( 0.02, 0.3, d.y );
		// The moon, a little rough, and its light in the air round it.
		float m = dot( d, moonDir );
		float disc = smoothstep( 0.99955, 0.99968, m );
		sky += ( vec3( 0.95, 0.97, 1.0 ) * disc * ( 1.15 + 0.6 * cloudNoise( d.xz * 90.0 ) ) + vec3( 0.32, 0.4, 0.62 ) * ( 0.35 * pow( max( m, 0.0 ), 900.0 ) + 0.12 * pow( max( m, 0.0 ), 40.0 ) ) ) * night * ( 1.0 - cover );
	}
	// Fair-weather clouds on a layer overhead: a few octaves of noise, cut off into puffs, their
	// undersides a little grey, thinning toward the horizon.
	if ( d.y > 0.0 ) {
		vec2 p = d.xz / ( d.y + 0.08 ) * 1.6;
		float n = cloudNoise( p ) * 0.5 + cloudNoise( p * 2.1 + 3.7 ) * 0.27 + cloudNoise( p * 4.3 + 9.1 ) * 0.15 + cloudNoise( p * 8.7 ) * 0.08;
		float from = mix( 0.52, 0.12, cover );
		float covered = smoothstep( from, from + 0.2, n ) * smoothstep( 0.0, mix( 0.18, 0.03, cover ), d.y );
		vec3 cloud = mix( cloudDark, cloudLight, smoothstep( 0.55, 0.85, n ) );
		sky = mix( sky, cloud, covered * mix( 0.92, 1.0, cover ) );
	}
	vec3 below = mix( horizon * 0.8, ground, clamp( - d.y * 6.0, 0.0, 1.0 ) );
	vec3 c = d.y >= 0.0 ? sky : below;
	float s = max( dot( d, sunTo ), 0.0 );
	c += mix( vec3( 1.0, 0.92, 0.8 ), vec3( 1.0, 0.6, 0.3 ), glow ) * smoothstep( - 0.12, 0.0, sunTo.y ) * ( pow( s, 400.0 ) * 6.0 + pow( s, 12.0 ) * 0.25 ) * sunShare;
	gl_FragColor = vec4( c, 1.0 );
	#include <colorspace_fragment>
}`,
	} );
	const dome = new Mesh( new SphereGeometry( 10, 32, 16 ), material );
	scene.add( dome );
	// What's mirrored: the sky as it is now, prefiltered. One generator is kept for good, so its shaders
	// are only made once: a new one each time the hour's changed held the picture up a moment. (128 across
	// is plenty for a sky with no detail in it, and a quarter of 256's work.)
	const pmrem = new PMREMGenerator( renderer );
	const mirrored = () => pmrem.fromScene( scene, 0, 0.1, 100, { size: 128 } );
	let target = mirrored();
	// Draw at far depth after opaque objects so only open sky needs shading.
	dome.renderOrder = 1000;
	return {
		get texture() { return target.texture; },
		dome,
		// Drawn again for a sky that's changed (some milliseconds of the graphics card's): the texture to use now.
		refresh() {

			const old = target, home = dome.parent, at = dome.position.clone();
			dome.position.set( 0, 0, 0 );
			scene.add( dome );
			target = mirrored();
			home?.add( dome );
			dome.position.copy( at );
			old.dispose();
			return target.texture;

		},
	};

}
