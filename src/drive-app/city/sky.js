import { BackSide, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry } from 'three';

// City Drive's sky as an environment map (prefiltered once): blue overhead, pale at the horizon, a
// warm patch where the sun is and grey-green ground below, so glass towers reflect a sky and the
// street rather than nothing (which reads black).
export function skyEnvironment( renderer, { zenith = 0x5b8fc7, horizon = 0xdde8ef, ground = 0x6c6f68, sun = [ - 0.35, 0.6, - 0.7 ] } = {} ) {

	const scene = new Scene();
	const material = new ShaderMaterial( {
		side: BackSide,
		depthWrite: false,
		uniforms: {
			zenith: { value: new Color( zenith ) },
			horizon: { value: new Color( horizon ) },
			ground: { value: new Color( ground ) },
			sunDir: { value: sun },
			// The weather's (weather.js): how far the clouds have closed over, their colours, and how much of
			// the sun's disc shows.
			cover: { value: 0 },
			cloudLight: { value: new Color( 0xffffff ) },
			cloudDark: { value: new Color( 0xc7ccd6 ) },
			sunShare: { value: 1 },
		},
		vertexShader: `varying vec3 vDir;
void main() { vDir = normalize( position ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); gl_Position.z = gl_Position.w; }`,
		fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sunDir; uniform float cover; uniform vec3 cloudLight; uniform vec3 cloudDark; uniform float sunShare; varying vec3 vDir;
float cloudHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float cloudNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( cloudHash( i ), cloudHash( i + vec2( 1, 0 ) ), f.x ), mix( cloudHash( i + vec2( 0, 1 ) ), cloudHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}
void main() {
	vec3 d = normalize( vDir );
	vec3 sky = mix( horizon, zenith, pow( clamp( d.y, 0.0, 1.0 ), 0.55 ) );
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
	float s = max( dot( d, normalize( vec3( sunDir[0], sunDir[1], sunDir[2] ) ) ), 0.0 );
	c += vec3( 1.0, 0.92, 0.8 ) * ( pow( s, 400.0 ) * 6.0 + pow( s, 12.0 ) * 0.25 ) * sunShare;
	gl_FragColor = vec4( c, 1.0 );
	#include <colorspace_fragment>
}`,
	} );
	const dome = new Mesh( new SphereGeometry( 10, 32, 16 ), material );
	scene.add( dome );
	const pmrem = new PMREMGenerator( renderer );
	const target = pmrem.fromScene( scene, 0, 0.1, 100 );
	pmrem.dispose();
	// Draw at far depth after opaque objects so only open sky needs shading.
	dome.renderOrder = 1000;
	return { texture: target.texture, dome };

}
