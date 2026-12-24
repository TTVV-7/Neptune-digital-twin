// Trees, lamps, parked cars: gone from where the ground's been dug or flattened, whole, by where each
// stands. (The ground and the buildings are cut by terrain.js's hideUnderEarthworks, a pixel at a time,
// which can't tell one of a thousand trees drawn together from the next.) mask: Terrain.mask.

import { CELL } from '../terrain.js';

const DUG = /* glsl */`
uniform highp sampler2D twinCutTex;
uniform vec2 twinCutOrigin;
uniform vec2 twinCutSize;
uniform float twinCutOn;
bool dugOut( vec3 p ) {
	if ( twinCutOn < 0.5 ) return false;
	vec2 i = floor( p.xz / ${ CELL.toFixed( 3 ) } - twinCutOrigin + 0.5 );
	if ( i.x < 0.0 || i.y < 0.0 || i.x >= twinCutSize.x || i.y >= twinCutSize.y ) return false;
	vec4 v = texelFetch( twinCutTex, ivec2( i ), 0 );
	return v.g > 0.5 && v.a >= 0.0;
}
`;

export function hideWhereDug( material, mask ) {

	if ( ! material || material.userData.whereDug || material.isShaderMaterial ) return;
	material.userData.whereDug = true;
	material.userData.shared = true;
	const { onBeforeCompile: shaped, customProgramCacheKey: key } = material;
	material.onBeforeCompile = ( shader, renderer ) => {

		shaped?.call( material, shader, renderer );
		Object.assign( shader.uniforms, mask );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>\n${ DUG }` )
			.replace( '#include <project_vertex>', `#include <project_vertex>
	{
		vec4 stands = vec4( transformed, 1.0 );
		${ /attribute vec4 place;/.test( shader.vertexShader ) ? 'stands = vec4( place.xyz, 1.0 );' : '' }
		#if defined( USE_BATCHING )
			stands = batchingMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
		#elif defined( USE_INSTANCING )
			stands = instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
		#endif
		if ( dugOut( ( modelMatrix * stands ).xyz ) ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
	}` );

	};
	material.customProgramCacheKey = () => `${ key.call( material ) }|dug`;
	material.needsUpdate = true;

}
