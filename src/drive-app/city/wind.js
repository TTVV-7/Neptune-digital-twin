import { Material, Vector2 } from 'three';

// Trees and grass moving in the wind: their points pushed over by how high they stand (a trunk's foot
// stays put, its crown goes furthest), swinging with the gusts, and leaves fluttering a little on
// top of that. All in the vertex shader, so it costs the graphics card next to nothing and a phone
// gets it too. Each tree swings a moment off its neighbours (its phase is where it stands), so a
// wood ripples rather than nodding as one. The wind is the weather's (weather.js) or a light breeze.

// Shared by every swaying material: the time, and the wind's push (scene x is west, z north) and speed.
export const WIND = {
	time: { value: 0 },
	push: { value: new Vector2( - 0.8, 0.6 ) },
	speed: { value: 3.5 },
};

const BREEZE = { east: 2.8, north: 2.1 };
const now = { east: BREEZE.east, north: BREEZE.north };

// Each frame: dt (s) and the weather's wind ({ east, north } m/s, or null on a still clear day:
// then a light breeze). Eased, so a front coming through builds rather than snapping.
export function updateWind( dt, wind ) {

	const want = wind && Math.hypot( wind.east, wind.north ) > 0.5 ? wind : BREEZE;
	const k = 1 - Math.exp( - dt * 0.8 );
	now.east += ( want.east - now.east ) * k;
	now.north += ( want.north - now.north ) * k;
	const speed = Math.hypot( now.east, now.north );
	WIND.time.value += dt;
	WIND.speed.value = speed;
	if ( speed > 1e-3 ) WIND.push.value.set( - now.east / speed, now.north / speed );

}

// The vertex shader's sway, for any material whose model stands with its foot at y 0 (a tree's
// local frame, instanced or not). transformed is moved in the model's own frame, so the push is
// turned into it first. bend: how far it leans (1 a tree); flutter: leaves' shiver (0 for bark).
export const SWAY_GLSL = /* glsl */`
uniform float windTime;
uniform vec2 windPush;
uniform float windSpeed;
vec3 windSway( vec3 p, mat4 toWorld, float bend, float flutter ) {
	vec3 root = ( toWorld * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
	float phase = dot( root.xz, vec2( 0.071, 0.053 ) );
	// The push in the model's frame (its turn and scale undone).
	vec3 along = transpose( mat3( toWorld ) ) * vec3( windPush.x, 0.0, windPush.y );
	along.y = 0.0;
	along /= max( length( along ), 1e-4 );
	float h = max( p.y, 0.0 );
	float lever = h * h / ( h + 4.0 );
	float strength = 0.004 + 0.0026 * windSpeed;
	float gust = 0.55 + 0.45 * sin( windTime * 0.43 + phase * 0.6 ) * sin( windTime * 0.27 + phase * 0.3 );
	float swing = 0.35 + gust * ( 0.6 * sin( windTime * 1.7 + phase ) + 0.3 * sin( windTime * 2.9 + phase * 1.9 ) );
	p.xz += along.xz * lever * strength * swing * bend;
	// (Bending, the top comes down a touch: the trunk's length stays about the same.)
	p.y -= lever * strength * strength * swing * swing * bend * 2.0;
	float shiver = sin( windTime * ( 6.0 + windSpeed * 0.4 ) + dot( p, vec3( 3.1, 2.3, 4.7 ) ) + phase * 7.0 );
	p += vec3( 0.6, 0.35, 0.5 ) * shiver * flutter * ( 0.012 + 0.003 * windSpeed ) * h / ( h + 2.0 );
	return p;
}
`;

const patched = new WeakSet();

// Makes a material sway (its own uniforms for bend and flutter, the shared wind for the rest).
export function swaying( material, { bend = 1, flutter = 0 } = {} ) {

	if ( ! material || patched.has( material ) ) return material;
	patched.add( material );
	const before = material.onBeforeCompile;
	material.onBeforeCompile = ( shader, renderer ) => {

		before?.call( material, shader, renderer );
		shader.uniforms.windTime = WIND.time;
		shader.uniforms.windPush = WIND.push;
		shader.uniforms.windSpeed = WIND.speed;
		shader.uniforms.swayBend = { value: bend };
		shader.uniforms.swayFlutter = { value: flutter };
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
${ SWAY_GLSL }
uniform float swayBend;
uniform float swayFlutter;` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
{
	#ifdef USE_INSTANCING
		transformed = windSway( transformed, modelMatrix * instanceMatrix, swayBend, swayFlutter );
	#else
		transformed = windSway( transformed, modelMatrix, swayBend, swayFlutter );
	#endif
}` );

	};
	// (Its program apart from others': by its own key if it had one, else by its earlier hook's code.)
	const own = material.customProgramCacheKey !== Material.prototype.customProgramCacheKey ? material.customProgramCacheKey.bind( material ) : null;
	const prior = own ? own() : String( before ?? '' );
	material.customProgramCacheKey = () => `sway:${ prior }`;
	material.needsUpdate = true;
	return material;

}
