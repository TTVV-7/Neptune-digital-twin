import { Vector3, Vector4 } from 'three';

// Streets laid with something of their own in a city whose streets are known (street-character.js's `laid`):
// Gastown's red brick, Granville Street's grey stone, Coney Island's boardwalk, Copacabana's black and white waves, the granite setts of San Telmo. Each is a line and how far either side of it; the
// sidewalks', paths' and roads' shaders (ground-materials.js, streets.js) ask what's laid at a spot and draw that in
// place of their concrete or asphalt. The same shader everywhere: where there are none, one look at a number.

const MOST = 28;
// (waves: small black and white stones in waves along the line, on the sidewalks alone; setts: grey blocks, the road's too; calcada: white stones with black diamonds.)
const KINDS = { brick: 1, stone: 2, boards: 3, waves: 4, setts: 5, calcada: 6, mosaic: 7, tiles: 8 };
// (mosaic, tiles: a whole city's sidewalks, street-character.js's `paving`: Rio's Portuguese stone, each reach with its own figure in black; Buenos Aires' grooved tiles, each house front its own colour.)
export const laidUniforms = {
	laidCount: { value: 0 },
	laidCity: { value: 0 },
	laidWays: { value: Array.from( { length: MOST }, () => new Vector4() ) },
	laidHow: { value: Array.from( { length: MOST }, () => new Vector3() ) },
};

// own: street-character.js's characterOf(), or null for a city with none.
export function setLaid( own ) {

	let i = 0;
	for ( const { kind, wide, line } of own?.laid ?? [] ) for ( let k = 2, along = 0; k + 1 < line.length && i < MOST; k += 2, i ++ ) {

		// (The scene's x is west.)
		laidUniforms.laidWays.value[ i ].set( - line[ k - 2 ], line[ k - 1 ], - line[ k ], line[ k + 1 ] );
		laidUniforms.laidHow.value[ i ].set( wide, KINDS[ kind ], along );
		along += Math.hypot( line[ k ] - line[ k - 2 ], line[ k + 1 ] - line[ k - 1 ] );

	}

	laidUniforms.laidCount.value = i;
	laidUniforms.laidCity.value = KINDS[ own?.paving ] ?? 0;

}

// laidAt( p ): 0 nothing of its own, 1 brick, 2 stone, 3 boards, 4 waves, 5 setts, 6 calçada. laidLook( kind, p, px ): its colour (px a pixel's size there, m); laidRoad(): that in the road.
export const LAID = /* glsl */`
uniform int laidCount;
uniform float laidCity;
uniform vec4 laidWays[ ${ MOST } ];
uniform vec3 laidHow[ ${ MOST } ];
vec2 laidFrame = vec2( 0.0 );
float laidAt( vec2 p ) {
	for ( int i = 0; i < laidCount; i ++ ) {
		vec2 way = laidWays[ i ].zw - laidWays[ i ].xy, q = p - laidWays[ i ].xy;
		if ( length( q - way * clamp( dot( q, way ) / dot( way, way ), 0.0, 1.0 ) ) < laidHow[ i ].x ) {
			way = normalize( way );
			laidFrame = vec2( laidHow[ i ].z + dot( q, way ), dot( q, vec2( - way.y, way.x ) ) );
			return laidHow[ i ].y;
		}
	}
	return 0.0;
}
// Whether the road itself is laid with it, not the sidewalks alone.
bool laidUnder( float kind ) { return kind > 0.5 && kind < 1.5 || kind > 4.5 && kind < 5.5; }
float laidHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float laidJoint( vec2 in_, vec2 size, float wide, float px ) {
	vec2 d = abs( in_ ) - size * 0.5 + wide;
	return clamp( max( d.x, d.y ) / max( px, 0.002 ) + 0.5, 0.0, 1.0 ) * min( 1.0, 2.0 * wide / max( px, 0.002 ) );
}
vec3 laidLook( float kind, vec2 p, float px ) {
	float far = smoothstep( 0.03, 0.14, px );
	if ( kind > 6.5 && kind < 7.5 ) {
		// Portuguese stone the length of a city: worn white cubes, a black line in from the kerb, and in black by turns diamonds, a grid, a lattice or nothing.
		vec2 s = laidFrame, cube = floor( p / 0.065 );
		float turn = laidHash( floor( p / 130.0 ) + 3.0 ), d = 9.0;
		if ( turn < 0.34 ) d = ( abs( mod( s.x, 2.2 ) - 1.1 ) + abs( mod( s.y, 2.2 ) - 1.1 ) - 0.42 ) * 0.7;
		else if ( turn < 0.58 ) d = min( abs( mod( s.x, 1.7 ) - 0.85 ), abs( mod( s.y + 0.5, 1.7 ) - 0.85 ) ) - 0.06;
		else if ( turn < 0.8 ) d = min( abs( mod( s.x + s.y, 2.0 ) - 1.0 ), abs( mod( s.x - s.y, 2.0 ) - 1.0 ) ) * 0.7 - 0.05;
		d = max( d, 0.62 - s.y );
		d = min( d, abs( s.y - 0.44 ) - 0.09 );
		float black = smoothstep( 0.02 + px * 0.5, - 0.02 - px * 0.5, d );
		vec3 c = mix( vec3( 0.43, 0.418, 0.39 ), vec3( 0.062, 0.063, 0.067 ), black );
		c *= mix( 0.80 + 0.40 * laidHash( cube ), 1.0, far );
		return c * ( 1.0 - 0.28 * laidJoint( ( fract( p / 0.065 ) - 0.5 ) * 0.065, vec2( 0.065 ), 0.005, px ) * ( 1.0 - far ) );
	}
	if ( kind > 7.5 ) {
		// Cement tiles 20 cm square, seven grooves in each, laid by whoever owns the house behind: another colour every front.
		vec2 s = laidFrame, b = s / 0.2, in_ = ( fract( b ) - 0.5 ) * 0.2;
		float front = floor( s.x / 8.6 + 0.35 * laidHash( vec2( floor( s.x / 8.6 ), 5.0 ) ) ), own = s.y > 1000.0 ? 0.0 : laidHash( vec2( front, floor( p.x / 260.0 ) ) ), old = laidHash( floor( b ) );
		vec3 c = own < 0.42 ? vec3( 0.330, 0.322, 0.300 ) : own < 0.70 ? vec3( 0.385, 0.340, 0.245 ) : own < 0.89 ? vec3( 0.255, 0.252, 0.245 ) : vec3( 0.285, 0.178, 0.138 );
		c *= mix( 0.86 + 0.24 * old, 0.98, far ) * ( old > 0.975 ? 0.62 : 1.0 );
		float groove = own > 0.70 ? 0.0 : ( 1.0 - smoothstep( 0.10, 0.22, abs( fract( in_.x / 0.0286 ) - 0.5 ) ) ) * ( 1.0 - smoothstep( 0.004, 0.012, px ) );
		return c * ( 1.0 - 0.3 * groove ) * ( 1.0 - 0.5 * laidJoint( in_, vec2( 0.2 ), 0.004, px ) );
	}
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
	if ( kind > 3.5 && kind < 4.5 || kind > 5.5 ) {
		// Portuguese stone, 6 cm cubes of limestone and basalt: waves two and a half metres deep and five long, or white with black diamonds.
		vec2 s = laidFrame, cube = floor( p / 0.06 );
		float d = kind < 4.5 ? ( abs( fract( ( s.y + 1.3 * sin( s.x * 1.2566 ) ) / 2.4 ) - 0.5 ) * 2.4 - 0.6 ) * 0.7
			: ( abs( mod( s.x, 3.2 ) - 1.6 ) + abs( mod( s.y, 3.2 ) - 1.6 ) - 0.75 ) * 0.7;
		float black = smoothstep( 0.02 + px * 0.5, - 0.02 - px * 0.5, d );
		vec3 c = mix( vec3( 0.50, 0.485, 0.45 ), vec3( 0.045, 0.046, 0.05 ), black );
		c *= mix( 0.84 + 0.32 * laidHash( cube ), 1.0, far );
		return c * ( 1.0 - 0.25 * laidJoint( ( fract( p / 0.06 ) - 0.5 ) * 0.06, vec2( 0.06 ), 0.004, px ) * ( 1.0 - far ) ) * ( 0.92 + 0.14 * laidHash( floor( p / 3.1 ) ) );
	}
	if ( kind > 4.5 ) {
		// Granite setts, 20 by 12 cm, no two quite the same grey.
		vec2 size = vec2( 0.2, 0.125 ), b = p / size;
		b.x += 0.5 * mod( floor( b.y ), 2.0 ) + 0.2 * laidHash( vec2( floor( b.y ), 3.0 ) );
		vec3 c = mix( vec3( 0.13, 0.128, 0.125 ), vec3( 0.27, 0.262, 0.25 ), laidHash( floor( b ) ) );
		c = mix( c, vec3( 0.20, 0.195, 0.187 ), far );
		return c * ( 1.0 - 0.6 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.009, px ) * ( 1.0 - 0.6 * far ) ) * ( 0.86 + 0.28 * laidHash( floor( p / 2.3 ) ) );
	}
	if ( kind > 2.5 ) {
		// Boards 14 cm wide, laid slantwise in bays 4.6 m across, the slant turned about from one bay to the next, a plain board between.
		vec2 q = vec2( p.x * 0.991 - p.y * 0.134, p.x * 0.134 + p.y * 0.991 );
		float bay = q.y / 4.6, in_ = fract( bay ), turned = mod( floor( bay ), 2.0 ) * 2.0 - 1.0;
		float edge = step( min( in_, 1.0 - in_ ) * 4.6, 0.16 ), across = edge > 0.5 ? q.y : ( q.x + turned * q.y ) * 0.7071, run = edge > 0.5 ? q.x : ( q.y - turned * q.x ) * 0.7071;
		float board = floor( across / 0.14 ), own = laidHash( vec2( board, floor( run / 3.6 + laidHash( vec2( board, 7.0 ) ) ) + bay * 0.0 ) );
		vec3 c = mix( vec3( 0.235, 0.190, 0.145 ), vec3( 0.375, 0.318, 0.250 ), own );
		c = mix( c, vec3( 0.300, 0.250, 0.193 ), far );
		c *= 1.0 - 0.62 * clamp( ( 0.006 - 0.14 * abs( fract( across / 0.14 + 0.5 ) - 0.5 ) ) / max( px, 0.002 ) + 0.5, 0.0, 1.0 ) * min( 1.0, 0.012 / max( px, 0.002 ) );
		return c * ( 0.88 + 0.24 * laidHash( floor( q / 5.3 ) ) );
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
