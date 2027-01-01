import { CustomToneMapping, ShaderChunk } from 'three';

// City Drive's picture as a camera would print it: from the light in the scene to what a screen can
// show. A straight middle, so colours stay as they are, a short toe that leaves the shade open, as an
// eye sees it, and a long shoulder that starts early, bending bright walls, pale paving and clouds toward white without burning
// out. The same few lines on every device: a computer's finishing pass (look.js) runs them on the
// finished picture, a phone runs them as each thing is drawn (three.js's own tone mapping), so both
// show the same colours.

export const GRADE = /* glsl */`
vec3 cityCurve( vec3 x ) {
	// (After Uchimura's: m the start of the straight part, l its length, c its slope down to black.)
	const float a = 1.14, m = 0.15, l = 0.2, c = 1.16;
	const float l0 = ( 1.0 - m ) * l / a;
	const float s0 = m + l0, s1 = m + a * l0, c2 = a / ( 1.0 - s1 );
	vec3 w0 = 1.0 - smoothstep( vec3( 0.0 ), vec3( m ), x ), w2 = step( vec3( s0 ), x ), w1 = 1.0 - w0 - w2;
	vec3 toe = m * pow( max( x, vec3( 0.0 ) ) / m, vec3( c ) );
	vec3 line = m + a * ( x - m );
	vec3 shoulder = 1.0 - ( 1.0 - s1 ) * exp( - c2 * ( x - s0 ) );
	return toe * w0 + line * w1 + shoulder * w2;
}
vec3 cityGrade( vec3 colour ) {
	vec3 c = max( colour, vec3( 0.0 ) );
	// Very bright colours lose some of theirs, as film's do: a red lamp's middle goes pale, not flat red.
	float peak = max( c.r, max( c.g, c.b ) );
	c = mix( c, vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), 0.55 * smoothstep( 1.0, 7.0, peak ) );
	c = cityCurve( c );
	float grey = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	return clamp( mix( vec3( grey ), c, 1.07 ), 0.0, 1.0 );
}
`;

// For what's drawn straight to the screen: renderer.toneMapping = cityTone().
export function cityTone() {

	const was = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
	if ( ShaderChunk.tonemapping_pars_fragment.includes( was ) ) ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace( was, `${ GRADE }
vec3 CustomToneMapping( vec3 color ) { return cityGrade( color * toneMappingExposure ); }` );
	return CustomToneMapping;

}
