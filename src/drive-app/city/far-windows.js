// What makes a plain block far off read as a building: rows of windows and a grey roof by day, lights in its rooms at night.
// For skyline.js's blocks and far-towers.js's, whose boxes are one instance each ( or, the famous towers, one mesh with a `middle` ).
import { NIGHT } from './lighting.js';

// ( `mid`, where it stands, is for whoever adds more to the shader. )
const VERTEX = `#include <project_vertex>
{
	float bay = 4.4;
#ifdef USE_INSTANCING
	vec2 mid = instanceMatrix[ 3 ].xz;
	vec3 size = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );
	bool side = abs( normal.x ) > 0.5;
	vUp = normal.y;
	vOwn = fract( dot( mid, vec2( 0.0137, 0.0291 ) ) );
	bay = 3.4 + 2.4 * fract( vOwn * 57.0 );
	// A whole number of bays along a wall, and floors counted down from its roof. (Each side has rooms of its own.)
	vFace = vec2( ( ( side ? transformed.z : transformed.x ) + 0.5 ) * max( 1.0, floor( ( side ? size.z : size.x ) / bay + 0.5 ) ) + ( side ? 64.0 : 0.0 ), ( 1.0 - transformed.y ) * size.y / ( 3.3 + 0.7 * fract( vOwn * 91.0 ) ) );
	// (A big low one's a store or a shed: it has none.)
	if ( size.y < 20.0 ) vUp = max( vUp, 0.7 );
#else
	vec2 mid = middle;
	vUp = normal.y;
	vOwn = fract( dot( mid, vec2( 0.0137, 0.0291 ) ) );
	vec2 along = length( normal.xz ) > 0.01 ? normalize( vec2( - normal.z, normal.x ) ) : vec2( 1.0, 0.0 );
	vFace = vec2( dot( transformed.xz - mid, along ) / bay, transformed.y / 3.9 );
#endif
`;

const HEAD = `#include <common>
varying vec2 vFace;
varying float vUp;
varying float vOwn;
uniform float cityDark;
float farChance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1130 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
// How much of a pixel at \`at\` ( in rooms ) is window; wide: the rooms it covers. Some have long bands of glass, some tall strips.
float farPane( vec2 at, vec2 wide ) {
	vec2 pane = vOwn < 0.2 ? vec2( 0.7, 0.28 ) : vOwn < 0.36 ? vec2( 0.3, 0.7 ) : vec2( 0.29, 0.27 );
	vec2 soft = max( wide, vec2( 0.03 ) ) * 0.7, part = 1.0 - smoothstep( pane - soft, pane + soft, abs( fract( at ) - 0.5 ) );
	return mix( part.x * part.y, min( 1.0, pane.x * 2.0 ) * min( 1.0, pane.y * 2.0 ), smoothstep( 0.35, 0.8, max( wide.x, wide.y ) ) );
}
// The lights in its rooms, 2^level of them to each.
float farRooms( vec2 at, vec2 wide, float level ) {
	float many = exp2( level );
	vec2 cell = floor( at / many ), off = abs( fract( at / many ) - 0.5 ), soft = max( wide / many, vec2( 0.03 ) ) * 0.7;
	float own = farChance( cell + level * 17.0 + floor( vOwn * 400.0 ) ), row = farChance( vec2( cell.y + 5.0, floor( vOwn * 700.0 ) ) );
	vec2 spot = 1.0 - smoothstep( vec2( 0.3, 0.27 ) - soft, vec2( 0.3, 0.27 ) + soft, off );
	return step( 0.6, own * 0.75 + row * 0.25 ) * ( 0.35 + 0.65 * fract( own * 7.0 ) ) * spot.x * spot.y;
}
`;

const DAY = `#include <color_fragment>
{
	vec2 wide = fwidth( vFace );
	if ( vUp > 0.9 ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2 + 0.24 * fract( vOwn * 31.0 ) ), 0.6 );
	else if ( abs( vUp ) < 0.6 ) {
		// Its floors and its bays a little lighter and darker, and its windows: no smooth slab.
		vec2 at = vFace / vec2( 2.0, 3.0 ), fine = wide / vec2( 2.0, 3.0 );
		diffuseColor.rgb *= 1.0 + ( farChance( floor( at ) + floor( vOwn * 300.0 ) ) - 0.5 ) * 0.24 * ( 1.0 - smoothstep( 0.4, 1.4, max( fine.x, fine.y ) ) );
		diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 0.35 + vec3( 0.025, 0.035, 0.05 ), farPane( vFace, wide ) * 0.75 );
	}
}`;

const DARK = `#include <emissivemap_fragment>
if ( cityDark > 0.01 && abs( vUp ) < 0.6 FAR_UNLESS ) {
	// Its rooms with the lights on; from further off several to a light, three pixels apart, so that they never shimmer.
	vec2 wide = fwidth( vFace );
	float level = max( 0.0, log2( max( wide.x, wide.y ) * 3.0 + 1e-5 ) ), whole = floor( level );
	vec3 lamp = mix( vec3( 1.0, 0.72, 0.42 ), vec3( 0.86, 0.92, 1.0 ), farChance( vec2( floor( vOwn * 910.0 ), 3.0 ) ) * 0.75 );
	totalEmissiveRadiance += lamp * ( mix( farRooms( vFace, wide, whole ), farRooms( vFace, wide, whole + 1.0 ), level - whole ) * 1.25 + min( level, 3.0 ) * 0.02 ) * cityDark;
}`;

/**
 * Gives a material's shader ( in its onBeforeCompile ) the windows.
 * @param declare, more GLSL: what else its vertex shader needs, and what it does with `mid` there
 * @param unless  GLSL: where its walls light up in some other way
 */
export function farWindows( shader, { declare = '', more = '', unless = '' } = {} ) {

	shader.uniforms.cityDark = NIGHT;
	shader.vertexShader = shader.vertexShader.replace( '#include <common>', `#include <common>\nvarying vec2 vFace;\nvarying float vUp;\nvarying float vOwn;\n${ declare }` )
		.replace( '#include <project_vertex>', `${ VERTEX }\n${ more }\n}` );
	shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', HEAD ).replace( '#include <color_fragment>', DAY )
		.replace( '#include <emissivemap_fragment>', DARK.replace( 'FAR_UNLESS', unless && `&& ! ( ${ unless } )` ) );

}
