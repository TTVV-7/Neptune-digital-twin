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
		},
		vertexShader: `varying vec3 vDir;
void main() { vDir = normalize( position ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); gl_Position.z = gl_Position.w; }`,
		fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sunDir; varying vec3 vDir;
void main() {
	vec3 d = normalize( vDir );
	vec3 sky = mix( horizon, zenith, pow( clamp( d.y, 0.0, 1.0 ), 0.55 ) );
	vec3 below = mix( horizon * 0.8, ground, clamp( - d.y * 6.0, 0.0, 1.0 ) );
	vec3 c = d.y >= 0.0 ? sky : below;
	float s = max( dot( d, normalize( vec3( sunDir[0], sunDir[1], sunDir[2] ) ) ), 0.0 );
	c += vec3( 1.0, 0.92, 0.8 ) * ( pow( s, 400.0 ) * 6.0 + pow( s, 12.0 ) * 0.25 );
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
