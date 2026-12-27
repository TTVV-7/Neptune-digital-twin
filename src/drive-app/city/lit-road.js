import { DataTexture, Vector4 } from 'three';

// The gold a street you've driven keeps while you drive (uncover.js draws the picture of where, these
// lines put it on the road): a thin bright line down each edge and a faint warmth between them, only
// on what's laid as a street (ground-materials.js), so it follows every hill and bridge and never
// gets on a car or a wall.
//
// How strong it is: 0 none, 1 as drawn. Turn STRENGTH down for less of it everywhere; the menu's
// switch ("Gold on the streets you've driven") takes it off for a player who'd rather not.
export const STRENGTH = 1;

const none = new DataTexture( new Uint8Array( 4 ), 1, 1 );
none.needsUpdate = true;

// Shared by every street's material. litMap: red, 0.5 at a lit street's edge, more inside it; litBox:
// its south-west corner (east, north, m) and 1 / its side; litGlow: how strong now.
export const litUniforms = { litMap: { value: none }, litBox: { value: new Vector4( 0, 0, 1, 0 ) }, litGlow: { value: 0 } };

export const LIT_PARS = /* glsl */`
uniform sampler2D litMap;
uniform vec4 litBox;
uniform float litGlow;
vec3 litGold = vec3( 0.0 );
`;

// After the street's own colour, at `at` (world x and z, m).
export const LIT_COLOUR = /* glsl */`
		if ( litGlow > 0.0 ) {
			vec2 p = ( vec2( - at.x, at.y ) - litBox.xy ) * litBox.z;
			vec2 rim = min( p, 1.0 - p );
			float lit = texture2D( litMap, p ).r * step( 0.0, min( rim.x, rim.y ) );
			// (Fading out before the picture's edge, so it never ends in a line.)
			float seen = smoothstep( 0.0, 0.14, min( rim.x, rim.y ) ) * litGlow;
			float inside = smoothstep( 0.5, 0.62, lit ) * seen;
			float edge = ( 1.0 - smoothstep( 0.015, 0.065, abs( lit - 0.62 ) ) ) * seen;
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.42, 0.25, 0.05 ), 0.22 * inside + 0.6 * edge );
			litGold = vec3( 1.0, 0.56, 0.08 ) * ( 0.07 * inside + 0.95 * edge );
		}`;

export const LIT_GLOW = '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += litGold;';
