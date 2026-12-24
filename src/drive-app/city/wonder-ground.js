import { waterTime } from './water.js';
import { DataArrayTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGFormat, SRGBColorSpace, Texture, UnsignedByteType, Vector3, Vector4 } from 'three';

// How a wonder's country (wonders.js) is coloured, the same for its land out to the horizon (wonder-land.js) and for
// the squares built from the map near the car (ground-materials.js), so that no seam shows between them: the colours a
// satellite measured there (10 m to a spot), sharpened with what's too small for it: trees apart, stones, the layers
// in the cliffs. And how much of the sun and the sky each spot sees over the cliffs round it.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// The shade map: spots to a side; one layer for the near country, one for all of it.
export const SHADE = TOUCH ? 256 : 512;
const shade = new DataArrayTexture( new Uint8Array( SHADE * SHADE * 4 ).fill( 255 ), SHADE, SHADE, 2 );
shade.format = RGFormat;
shade.type = UnsignedByteType;
shade.magFilter = shade.minFilter = LinearFilter;
shade.needsUpdate = true;
export const shadeMap = shade;

const plain = () => { const t = new DataTexture( new Uint8Array( [ 176, 158, 130, 255 ] ), 1, 1 ); t.colorSpace = SRGBColorSpace; t.needsUpdate = true; return t; };
const layers = new Uint8Array( 256 * 4 ).fill( 128 );
const strata = new DataTexture( layers, 256, 1 );
strata.colorSpace = SRGBColorSpace;
strata.magFilter = strata.minFilter = LinearFilter;
strata.needsUpdate = true;
const HIGHEST = 2600;

export const wonderUniforms = {
	wNear: { value: plain() }, wFar: { value: plain() }, wShade: { value: shade }, wStrata: { value: strata },
	// Where the place's middle is from the wonder's (m east, north), how much wider the wonder's drawn, its level.
	wAt: { value: new Vector4( 0, 0, 1, 0 ) },
	// The half sides (m) of the near country and of all of it; how much its layers count.
	wHalf: { value: new Vector3( 13000, 40000, 0 ) },
	wDip: { value: new Vector3() }, wTime: waterTime,
	// How much its dark green is trees seen from above, each apart (1), not dark meadow (0).
	wCrowns: { value: 1 },
	wCut: { value: 0 },
};

export function setPicture( which, image, anisotropy = 4 ) {

	const texture = new Texture( image );
	texture.colorSpace = SRGBColorSpace;
	texture.flipY = false;
	texture.premultiplyAlpha = false;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.anisotropy = anisotropy;
	texture.needsUpdate = true;
	wonderUniforms[ which ].value.dispose();
	wonderUniforms[ which ].value = texture;

}

export function setWonder( wonder, offset, near, far ) {

	wonderUniforms.wAt.value.set( offset.east, offset.north, offset.wide, wonder.level );
	wonderUniforms.wHalf.value.set( near.half, far.half, wonder.strata ? 1 : 0 );
	wonderUniforms.wDip.value.set( ...wonder.dip ?? [ 0, 0 ], wonder.brush ?? 0.4 );
	wonderUniforms.wCrowns.value = wonder.crowns ?? 1;
	// (Beside a mountain or a coast road, banks cut too steep for grass are bare rock, whatever the satellite saw there.)
	wonderUniforms.wCut.value = wonder.drive === 'pass' || wonder.drive === 'coast' ? 1 : 0;
	const rows = wonder.strata ?? [ [ 0, 0x8a8378, 0.5 ] ];
	for ( let i = 0; i < 256; i ++ ) {

		// (A layer meets the next within a few metres.)
		const h = ( i + 0.5 ) / 256 * HIGHEST;
		let k = 0;
		while ( k < rows.length - 1 && rows[ k + 1 ][ 0 ] <= h ) k ++;
		const [ , hex, stands ] = rows[ k ];
		layers.set( [ hex >> 16, hex >> 8 & 255, hex & 255, Math.round( stands * 255 ) ], i * 4 );

	}

	strata.needsUpdate = true;

}

// (gNoise and gHash are ground-materials.js's.)
export const NOISE = /* glsl */`
float gHash( vec2 p ) {
	vec3 q = fract( vec3( p.xyx ) * 0.1031 );
	q += dot( q, q.yzx + 33.33 );
	return fract( ( q.x + q.y ) * q.z );
}
float gNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( gHash( i ), gHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( gHash( i + vec2( 0.0, 1.0 ) ), gHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
`;

export const WONDER = /* glsl */`
uniform sampler2D wNear;
uniform sampler2D wFar;
uniform sampler2D wStrata;
uniform highp sampler2DArray wShade;
uniform highp vec4 wAt;
uniform highp vec3 wHalf;
uniform vec3 wDip;
uniform float wCrowns;
uniform float wCut;
uniform float wTime;
// Metres east and north of the wonder's middle, from a spot in the scene ( x, z ).
highp vec2 wonderSpot( highp vec2 at ) { return vec2( ( wAt.x - at.x ) / wAt.z, at.y + wAt.y ); }
vec2 wonderUv( highp vec2 spot, float halfSide ) { return vec2( spot.x + halfSide, halfSide - spot.y ) / ( 2.0 * halfSide ); }
// How much of the sun (x) and of the sky (y) a spot sees.
vec2 wonderLight( highp vec2 spot ) {
	float inner = smoothstep( 0.0, 600.0, wHalf.x - max( abs( spot.x ), abs( spot.y ) ) );
	vec2 far = texture( wShade, vec3( wonderUv( spot, wHalf.y ), 1.0 ) ).rg;
	return inner > 0.0 ? mix( far, texture( wShade, vec3( wonderUv( spot, wHalf.x ), 0.0 ) ).rg, inner ) : far;
}
// A spot's colour. up: which way it faces; px: how many metres a pixel covers there. wet: how much of it is
// water; wood: how much of it trees; relief: how far (m) it stands out.
vec3 wonderGround( highp vec2 at, highp float y, vec3 up, float px, out float wet, out float wood, out float relief ) {
	highp vec2 spot = wonderSpot( at );
	// (Its spots' edges ragged, so none shows as a blur close to.)
	vec2 rag = ( vec2( gNoise( at / 6.1 ), gNoise( at / 6.1 + 47.0 ) ) - 0.5 ) * 9.0 * ( 1.0 - smoothstep( 4.0, 12.0, px ) );
	float inner = smoothstep( 0.0, 600.0, wHalf.x - max( abs( spot.x ), abs( spot.y ) ) );
	vec4 seen = texture( wFar, wonderUv( spot + rag, wHalf.y ) );
	if ( inner > 0.0 ) seen = mix( seen, texture( wNear, wonderUv( spot + rag, wHalf.x ) ), inner );
	wet = clamp( ( 1.0 - seen.a ) * 2.0, 0.0, 1.0 );
	vec3 c = seen.rgb;
	float light = dot( c, vec3( 0.3, 0.6, 0.1 ) );
	c = max( mix( vec3( light ), c, 1.22 ), vec3( 0.006 ) );
	float steep = smoothstep( 0.16, 0.5, 1.0 - up.y ) * ( 1.0 - wet );
	// Trees: where it's dark and no redder than it's green. Apart from each other, close to.
	wood = smoothstep( 0.03, - 0.01, seen.r - seen.g * 1.05 ) * smoothstep( 0.2, 0.09, light ) * ( 1.0 - wet ) * ( 1.0 - steep );
	float crowns = smoothstep( 0.42, 0.62, gNoise( at / 4.7 ) * 0.7 + gNoise( at / 11.0 + 5.0 ) * 0.3 );
	crowns = mix( crowns, 0.5, smoothstep( 1.5, 7.0, px ) );
	c = mix( c, mix( c * vec3( 1.75, 1.6, 1.45 ), c * vec3( 0.42, 0.52, 0.42 ), crowns ), wood * 0.85 * wCrowns );
	// Patches and scatter of the ground's own.
	c *= 0.84 + 0.2 * gNoise( at / 31.0 + 9.0 ) + 0.12 * gNoise( at / 8.3 + 3.0 );
	relief = 0.0;
	// Low brush, each its own dark spot, and the washes between.
	float brush = smoothstep( 0.6, 0.72, gNoise( at / 1.9 + 21.0 ) ) * smoothstep( 0.35, 0.6, gNoise( at / 23.0 + 2.0 ) );
	brush = mix( brush, 0.16, smoothstep( 0.8, 3.0, px ) ) * ( 1.0 - wood ) * ( 1.0 - steep ) * ( 1.0 - wet ) * smoothstep( 0.5, 0.25, light );
	c *= mix( vec3( 1.06 ), vec3( 0.42, 0.46, 0.4 ), brush * wDip.z );
	// From further off it's a stipple over the flats and the slopes, thicker in the washes; and what's run down the slopes.
	float open = ( 1.0 - wood ) * ( 1.0 - wet ), dots = smoothstep( 0.55, 0.8, gNoise( at / 5.7 + 71.0 ) ) * ( 0.35 + 0.65 * smoothstep( 0.3, 0.7, gNoise( at / 63.0 + 5.0 ) ) );
	c *= 1.0 - open * ( 1.0 - 0.7 * steep ) * 0.5 * mix( dots, 0.13, smoothstep( 2.0, 6.0, px ) ) * mix( 0.3, 1.0, smoothstep( 0.1, 0.7, px ) ) * wDip.z;
	float tilt = smoothstep( 0.02, 0.12, 1.0 - up.y );
	if ( tilt > 0.0 && px < 14.0 ) {
		vec2 down = normalize( up.xz + 0.0001 );
		float along = dot( at, vec2( - down.y, down.x ) );
		float runs = gNoise( vec2( along / 13.0, dot( at, down ) / 90.0 ) ) * 0.6 + gNoise( vec2( along / 5.0, dot( at, down ) / 40.0 ) ) * 0.4;
		c *= 1.0 + tilt * open * ( 1.0 - steep ) * ( runs - 0.5 ) * 0.7 * ( 1.0 - smoothstep( 5.0, 14.0, px ) );
	}
	if ( steep > 0.01 ) {
		// The layers: each band of rock its own shade, thin and thick, running level round the walls and stepping back as it goes up.
		highp float real = y + wAt.w - dot( spot, wDip.xy );
		float bend = ( gNoise( at / 170.0 ) - 0.5 ) * 9.0;
		float across = abs( up.x ) > abs( up.z ) ? at.y + at.x * 0.3 : at.x + at.y * 0.3;
		float far1 = smoothstep( 6.0, 16.0, px ), far2 = smoothstep( 1.5, 5.0, px ), far3 = smoothstep( 0.4, 1.4, px );
		float broken = gNoise( vec2( across / 21.0, real / 40.0 ) ) * 5.0;
		float thick = gNoise( vec2( ( real + bend ) / 17.0, 3.7 ) ), thin = gNoise( vec2( ( real + bend * 0.6 + broken * 0.3 ) / 4.1, 9.1 ) ), fine = gNoise( vec2( ( real + bend * 0.3 ) / 0.9, across / 14.0 ) );
		// Clefts and stains down it, and the talus and gullies where it eases. (Nothing where this begins, nor where "across" turns from one way to the other: a step there leans it into a dark line.)
		float wide = gNoise( vec2( across / 34.0, real / 160.0 ) ), cleft = gNoise( vec2( across / 9.0, real / 60.0 ) ), crack = gNoise( vec2( across / 2.3, real / 13.0 ) );
		relief = ( wide * 9.0 * ( 1.0 - 0.5 * far1 ) + thick * 4.0 * wHalf.z * ( 1.0 - far1 ) + ( cleft * 4.5 + thin * 1.8 * wHalf.z ) * ( 1.0 - far2 ) + ( crack * 0.9 + fine * 0.35 ) * ( 1.0 - far3 ) ) * ( steep - 0.01 ) * smoothstep( 0.0, 0.2, abs( abs( up.x ) - abs( up.z ) ) / ( abs( up.x ) + abs( up.z ) + 0.001 ) );
		thick = mix( thick, 0.5, far1 ); cleft = mix( cleft, 0.5, far1 ); thin = mix( thin, 0.5, far2 ); crack = mix( crack, 0.5, far2 ); fine = mix( fine, 0.5, far3 );
		float bands = mix( 0.94 + 0.12 * fine, 0.58 + 0.34 * thick + 0.30 * thin + 0.20 * fine, wHalf.z ), down = 0.62 + 0.24 * wide + 0.30 * cleft + 0.22 * crack;
		vec4 layer = texture( wStrata, vec2( ( real + bend ) / ${ HIGHEST.toFixed( 1 ) }, 0.5 ) );
		// (Trees and shade along a rim darken what the satellite saw of the cliff under it: there it's the layer's own colour.)
		float ratio = light / max( dot( layer.rgb, vec3( 0.3, 0.6, 0.1 ) ), 0.02 );
		vec3 rock = mix( c, layer.rgb * clamp( 0.5 + 0.5 * ratio, 0.86, 1.2 ), wHalf.z * mix( 0.85, 0.5, smoothstep( 0.45, 0.85, ratio ) ) );
		rock = mix( rock, vec3( 0.235, 0.22, 0.195 ) * ( 0.75 + 0.5 * gNoise( at / 3.7 + y / 2.9 ) ), wCut * smoothstep( 0.3, 0.42, 1.0 - up.y ) * smoothstep( - 0.02, 0.02, seen.g - seen.r * 0.92 ) * 0.85 );
		c = mix( c, rock * bands * down, steep );
	}
	if ( wet > 0.0 ) {
		// Rivers and lakes above the sea: ripples, the sky in them seen low, and foam on the move where the satellite saw it white.
		float w1 = gNoise( at / 7.0 + vec2( wTime * 0.35, wTime * 0.21 ) ), w2 = gNoise( at / 2.3 - vec2( wTime * 0.5, - wTime * 0.33 ) ), near_ = 1.0 - smoothstep( 1.0, 5.0, px );
		vec3 look = normalize( cameraPosition - vec3( at.x, y, at.y ) );
		vec3 river = mix( seen.rgb * vec3( 0.62, 0.9, 0.98 ), vec3( 0.34, 0.47, 0.6 ), 0.75 * pow( 1.0 - clamp( look.y, 0.0, 1.0 ), 4.0 ) );
		float white = smoothstep( 0.16, 0.36, light ), foam = smoothstep( 0.45, 0.75, gNoise( at / 4.1 + wTime * 0.4 ) * 0.6 + gNoise( at / 1.3 - wTime * 0.7 ) * 0.4 );
		river = mix( river * ( 0.9 + 0.2 * w1 ), vec3( 0.82, 0.87, 0.88 ), white * mix( 0.6, 0.25 + 0.75 * foam, near_ ) );
		c = mix( c, river, wet );
		relief = mix( relief, ( w1 * 0.5 + w2 * 0.16 ) * near_ * ( 1.0 + 2.0 * white ), wet );
	}
	return c;
}
// A way of facing (the camera's own axes) leant by a relief (m) over what's there. at: the spot from the camera.
vec3 wonderLean( vec3 facing, vec3 at, float relief ) {
	vec3 sx = dFdx( at ), sy = dFdy( at ), r1 = cross( sy, facing ), r2 = cross( facing, sx );
	float det = dot( sx, r1 );
	vec3 lean = sign( det ) * ( dFdx( relief ) * r1 + dFdy( relief ) * r2 );
	return normalize( abs( det ) * facing - lean );
}
`;

// In a material's own shader: how the sun and the sky it sees go into its light. (After its light's been worked out: \`wonderSees\` is set with its colour.)
export const wonderLit = shader => {

	shader.fragmentShader = shader.fragmentShader
		.replace( '#include <lights_fragment_begin>', `#include <lights_fragment_begin>
	reflectedLight.directDiffuse *= wonderSees.x;
	reflectedLight.directSpecular *= wonderSees.x;` )
		.replace( '#include <lights_fragment_end>', `#include <lights_fragment_end>
	reflectedLight.indirectDiffuse *= mix( vec3( 0.42, 0.40, 0.42 ), vec3( 1.0 ), wonderSees.y );` );

};
