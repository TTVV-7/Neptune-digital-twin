import { Vector2, Vector4 } from 'three';

// Streets laid with something of their own in a city whose streets are known (street-character.js's `laid`):
// Gastown's red brick, Granville Street's grey stone, the old middle of Rome's black cobbles. Each is a line and how far either side of it; the
// sidewalks' and roads' shaders (ground-materials.js, streets.js) ask what's laid at a spot and draw that in
// place of their concrete or asphalt. The same shader everywhere: where there are none, one look at a number.

const MOST = 20;
const KINDS = { brick: 1, stone: 2, sett: 3 };
export const laidUniforms = {
	laidCount: { value: 0 },
	laidWays: { value: Array.from( { length: MOST }, () => new Vector4() ) },
	laidHow: { value: Array.from( { length: MOST }, () => new Vector2() ) },
};

// own: street-character.js's characterOf(), or null for a city with none.
export function setLaid( own ) {

	let i = 0;
	for ( const { kind, wide, line } of own?.laid ?? [] ) for ( let k = 2; k + 1 < line.length && i < MOST; k += 2, i ++ ) {

		// (The scene's x is west.)
		laidUniforms.laidWays.value[ i ].set( - line[ k - 2 ], line[ k - 1 ], - line[ k ], line[ k + 1 ] );
		laidUniforms.laidHow.value[ i ].set( wide, KINDS[ kind ] );

	}

	laidUniforms.laidCount.value = i;

}

// laidAt( p ): 0 nothing of its own, 1 brick, 2 stone, 3 setts. laidLook( kind, p, px ): its colour (px a pixel's size there, m); laidRoad(): that in the road.
export const LAID = /* glsl */`
uniform int laidCount;
uniform vec4 laidWays[ ${ MOST } ];
uniform vec2 laidHow[ ${ MOST } ];
float laidAt( vec2 p ) {
	for ( int i = 0; i < laidCount; i ++ ) {
		vec2 way = laidWays[ i ].zw - laidWays[ i ].xy, q = p - laidWays[ i ].xy;
		if ( length( q - way * clamp( dot( q, way ) / dot( way, way ), 0.0, 1.0 ) ) < laidHow[ i ].x ) return laidHow[ i ].y;
	}
	return 0.0;
}
float laidHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float laidJoint( vec2 in_, vec2 size, float wide, float px ) {
	vec2 d = abs( in_ ) - size * 0.5 + wide;
	return clamp( max( d.x, d.y ) / max( px, 0.002 ) + 0.5, 0.0, 1.0 ) * min( 1.0, 2.0 * wide / max( px, 0.002 ) );
}
vec3 laidLook( float kind, vec2 p, float px ) {
	float far = smoothstep( 0.03, 0.14, px );
	if ( kind < 1.5 ) {
		// Brick, 20 by 10 cm in a running bond, a soldier course every 3 m.
		vec2 size = vec2( 0.2, 0.1 ), b = p / size;
		b.x += 0.5 * mod( floor( b.y ), 2.0 );
		float own = laidHash( floor( b ) );
		vec3 c = mix( vec3( 0.200, 0.078, 0.052 ), vec3( 0.345, 0.148, 0.098 ), own );
		c = mix( c, vec3( 0.268, 0.110, 0.073 ), far );
		c *= 1.0 - 0.45 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.005, px ) * ( 1.0 - 0.6 * far );
		return c * ( 0.90 + 0.2 * laidHash( floor( p / 2.6 ) ) );
	}
	if ( kind > 2.5 ) {
		// Setts of black lava, 12 cm square and laid slantwise, sand in the joints, no two set quite alike.
		vec2 size = vec2( 0.12 ), b = mat2( 0.7071, - 0.7071, 0.7071, 0.7071 ) * p / size;
		float own = laidHash( floor( b ) );
		vec3 c = mix( vec3( 0.070, 0.072, 0.080 ), vec3( 0.170, 0.168, 0.168 ), own * own );
		c = mix( c, vec3( 0.118, 0.116, 0.114 ), far );
		vec2 in_ = fract( b ) - 0.5 + ( vec2( laidHash( floor( b ) + 7.0 ), own ) - 0.5 ) * 0.08;
		c = mix( c, vec3( 0.205, 0.188, 0.160 ), 0.8 * laidJoint( in_ * size, size, 0.009, px ) * ( 1.0 - 0.7 * far ) );
		c *= 1.0 + 0.25 * ( 1.0 - far ) * ( 0.25 - dot( in_, in_ ) * 2.0 );
		return c * ( 0.88 + 0.24 * laidHash( floor( p / 3.1 ) ) );
	}
	// Stone, 60 by 30 cm in greys, a dark course every 4.8 m.
	vec2 size = vec2( 0.6, 0.3 ), b = p / size;
	b.x += 0.5 * mod( floor( b.y ), 2.0 );
	vec3 c = mix( vec3( 0.27, 0.268, 0.26 ), vec3( 0.40, 0.395, 0.38 ), laidHash( floor( b ) ) );
	c *= mix( 1.0, 0.45, step( mod( floor( b.y ), 16.0 ), 0.5 ) );
	c *= 1.0 - 0.5 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.005, px );
	return c;
}
// The same in the road, darker and in worn reaches.
vec3 laidRoad( float kind, vec2 p, float px ) {
	vec2 at = p * 0.31 + 11.0, cell = floor( at ), in_ = smoothstep( 0.0, 1.0, at - cell );
	float worn = mix( mix( laidHash( cell ), laidHash( cell + vec2( 1.0, 0.0 ) ), in_.x ), mix( laidHash( cell + vec2( 0.0, 1.0 ) ), laidHash( cell + 1.0 ), in_.x ), in_.y );
	return laidLook( kind, p, px ) * 0.78 * ( 0.84 + 0.32 * worn );
}`;
