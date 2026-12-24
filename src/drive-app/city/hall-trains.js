// The light in the train hall in the old post office on Eighth Avenue (halls.js draws it; scripts/blender/new_york_trainhall.py is its
// model): the whole sky through its four vaults of glass, the sun through them with the trusses' shadows across the floor, white lamps
// under its galleries and the shops' own light from under those.
export const TRAINS = /* glsl */`
const vec4 ROOM = vec4( - 34.0, - 17.5, 35.0, 30.0 );
const float EAVES = 14.6, WAY = 6.2, PITCH = 1.15;
const vec3 WHITE = vec3( 0.90, 0.95, 1.0 );
bool inHall( vec3 p ) { return p.x > ROOM.x - 3.6 && p.x < ROOM.z + 3.6 && p.z > ROOM.y - 4.2 && p.z < ROOM.w + 4.2 && ! ( p.y < 5.3 && ( p.x < ROOM.x - 0.4 || p.x > ROOM.z + 0.4 ) && abs( p.z - WAY ) < 6.05 ); }
float bowAt( float z ) { return pow( max( sin( 3.14159 * clamp( ( z - ROOM.y ) / ( ROOM.w - ROOM.y ), 0.0, 1.0 ) ), 0.0 ), 0.8 ); }

// One truss, x along the hall: how much of it is open where a line through it meets it (z, height), softly.
float trussOpen( vec2 q, float soft ) {
	float b = bowAt( q.x ), lo = EAVES + 1.3 * b, hi = EAVES + 0.5 + 4.4 * b, w = soft + 0.02;
	float shut = max( smoothstep( 0.26 + w, 0.26 - w, abs( q.y - lo ) ), smoothstep( 0.26 + w, 0.26 - w, abs( q.y - hi ) ) );
	float cell = ( q.x - ROOM.y ) / 4.75, f = fract( cell ), into = clamp( ( q.y - lo ) / max( hi - lo, 0.1 ), 0.0, 1.0 ), in_ = step( lo, q.y ) * step( q.y, hi );
	float up = abs( f - floor( f + 0.5 ) ) * 4.75, slant = abs( ( cell < 5.0 ? 1.0 - f : f ) - into ) * 3.2;
	return 1.0 - max( shut, in_ * max( smoothstep( 0.17 + w, 0.17 - w, up ), smoothstep( 0.2 + w, 0.2 - w, slant ) ) ) * clamp( 0.6 / ( 0.35 + soft ), 0.0, 1.0 );
}
// How much of the glass is clear of its bars, looking along d: they're deep, so it closes up aslant.
float barsOpen( vec2 at, vec3 d, float soft ) {
	vec2 shut = 0.055 + 0.085 * min( abs( d.xz ) / max( abs( d.y ), 0.1 ), vec2( 4.2 ) ), f = abs( fract( at / PITCH + 0.5 ) - 0.5 ) * PITCH, open = smoothstep( - soft, soft, f - shut );
	open = mix( open, clamp( 1.0 - shut * 2.0 / PITCH, 0.0, 1.0 ), smoothstep( 0.12, 0.4, soft ) );
	return open.x * open.y;
}

float hallSun( vec3 p, vec3 d, float blur ) {
	if ( d.y < 0.03 || ! inHall( p ) ) return 0.0;
	float t = max( ( EAVES + 0.4 - p.y ) / d.y, 0.0 ), soft = 0.05 + t * blur;
	vec3 q = p + d * t;
	vec2 in_ = min( q.xz - ROOM.xy, ROOM.zw - q.xz );
	float lit = smoothstep( - soft, soft, in_.x ) * smoothstep( - soft, soft, in_.y );
	if ( lit <= 0.0 ) return 0.0;
	for ( int i = 1; i <= 3; i ++ ) {
		float x = mix( ROOM.x, ROOM.z, float( i ) / 4.0 );
		if ( abs( d.x ) < 0.02 ) continue;
		for ( int k = 0; k < 2; k ++ ) { float s = ( x + ( k == 0 ? - 0.62 : 0.62 ) - p.x ) / d.x; if ( s > 0.0 ) { vec3 h = p + d * s; if ( h.y > EAVES - 1.0 && h.y < 20.5 ) lit *= trussOpen( h.zy, 0.05 + s * blur ); } }
	}
	float up = ( 18.0 - p.y ) / d.y; vec3 g = p + d * up;
	return lit * mix( 0.72, 1.0, barsOpen( g.xz, d, 0.05 + up * blur ) ) * 0.86;
}

// The rooms behind the walls, at each storey, and the lines of light under them.
vec3 hallLight( vec3 p, vec3 n ) {
	vec3 sky = daySky(), e;
	if ( ! inHall( p ) ) {
		float mouth = p.x < 0.0 ? p.x + 58.4 : 58.4 - p.x, in_ = p.x < 0.0 ? ROOM.x - p.x : p.x - ROOM.z;
		e = WHITE * ( 0.50 + 0.15 * n.y ) + WARM * 0.18;
		e += WHITE * 1.1 * ( rowOn( vec2( WAY - 2.9 - p.z, 5.1 - p.y ), n.zyx, 1.0 ) + rowOn( vec2( WAY + 2.9 - p.z, 5.1 - p.y ), n.zyx, 1.0 ) );
		return e + sky * ( 0.9 * exp( - max( mouth, 0.0 ) / 5.0 ) + 0.55 * exp( - max( in_, 0.0 ) / 5.0 ) );
	}
	vec2 out_ = max( ROOM.xy - p.xz, p.xz - ROOM.zw ), in_ = min( p.xz - ROOM.xy, ROOM.zw - p.xz );
	float behind = smoothstep( - 0.2, 2.4, max( out_.x, out_.y ) );
	// The glass is most of what a floor there sees; a wall, half of it.
	float over = clamp( 0.34 + 0.50 * n.y + 0.16 * smoothstep( 2.0, 14.0, p.y ), 0.1, 1.0 ) + smoothstep( EAVES - 0.6, EAVES + 2.0, p.y ) * 0.35;
	e = sky * 0.96 * over * ( 1.0 - 0.86 * behind );
	float dark = cityDark;
	e += WHITE * ( 0.20 + 0.22 * dark ) + WARM * 0.14;
	// The lines of light round the walls, under the gallery and over it.
	float side = min( in_.x, in_.y );
	vec3 wall = in_.y < in_.x ? vec3( 0.0, 0.0, p.z < WAY ? - 1.0 : 1.0 ) : vec3( p.x < 0.5 ? - 1.0 : 1.0, 0.0, 0.0 );
	for ( int i = 0; i < 2; i ++ ) {
		vec3 to = wall * ( side + 0.05 ) + vec3( 0.0, ( i == 0 ? 5.25 : 10.45 ) - p.y, 0.0 ); float d = length( to );
		e += WHITE * ( 0.55 + 0.75 * dark ) * max( dot( n, to / d ) * 0.8 + 0.2, 0.0 ) / ( 0.7 + d );
	}
	// What comes out of the shops, over the floor before them; and in there, their own.
	e += vec3( 1.0, 0.80, 0.55 ) * ( 0.42 * exp( - max( side, 0.0 ) / 3.2 ) * smoothstep( 6.0, 2.0, p.y ) + 0.8 * behind );
	// (Lamps up on the trusses, after dark.)
	e += WHITE * dark * ( 0.42 + 0.30 * n.y ) * smoothstep( 24.0, 8.0, p.y );
	return e;
}

float hallShafts( vec3 p, vec3 r, float far ) { return 0.0; }

vec3 hallMirror( vec3 p, vec3 r ) {
	vec3 sky = daySky(), steel = vec3( 0.30, 0.29, 0.28 ) * ( sky * 0.9 + WHITE * 0.35 + WHITE * 0.35 * cityDark );
	r = mix( r, vec3( 1e-4 ), lessThan( abs( r ), vec3( 1e-4 ) ) );
	if ( ! inHall( p ) ) {
		float t = boxOut( p, r, vec3( - 58.4, 0.0, WAY - 6.0 ), vec3( 58.4, 5.2, WAY + 6.0 ) ); vec3 q = p + r * t;
		if ( q.y > 5.15 ) return WHITE * mix( 0.35, 2.2, smoothstep( 0.5, 0.0, abs( abs( q.z - WAY ) - 2.9 ) - 0.1 ) );
		return abs( q.x ) > 58.0 ? sky * 1.1 : abs( q.x ) < 35.0 ? sky * 0.6 : vec3( 0.52, 0.49, 0.44 );
	}
	float t = boxOut( p, r, vec3( ROOM.x, - 0.1, ROOM.y ), vec3( ROOM.z, 17.4, ROOM.w ) ), soft = 0.08 + t * 0.02;
	vec3 q = p + r * t, c = steel;
	if ( q.y > 17.3 ) {
		float x = ( q.x - ROOM.x ) / 17.25, truss = smoothstep( 0.9 + soft, 0.9 - soft, abs( x - floor( x + 0.5 ) ) * 17.25 ) * step( 0.5, x ) * step( x, 3.5 );
		return mix( ( sky * 1.7 + vec3( 0.02, 0.03, 0.05 ) ) * ( 0.35 + 0.65 * barsOpen( q.xz, r, soft ) ), steel * 0.8, truss );
	}
	if ( q.y > 14.6 ) return mix( steel, sky * 1.2, 0.5 );
	if ( q.y > 12.7 ) return steel * 1.7;
	float shop = smoothstep( - soft, soft, 5.2 - q.y ), room = smoothstep( - soft, soft, q.y - 6.5 ) * smoothstep( - soft, soft, 10.4 - q.y );
	bool end = abs( q.x - 0.5 ) > 34.4;
	float bay = end ? ( q.z - ROOM.y ) / 9.5 : ( q.x - ROOM.x ) / 8.625, wide = end ? 9.5 : 8.625, post = smoothstep( 0.45 + soft, 0.45 - soft, abs( bay - floor( bay + 0.5 ) ) * wide );
	if ( end && abs( q.z - WAY ) < 6.0 && q.y < 5.2 ) c = vec3( 0.62, 0.62, 0.60 );
	else c = mix( c, vec3( 1.0, 0.76, 0.48 ) * ( 0.62 + 0.35 * hallNoise( vec2( bay * 6.0, q.y * 1.4 ) ) ), max( shop, room * 0.9 ) * ( 1.0 - post ) );
	c += WHITE * 2.0 * ( exp( - abs( q.y - 5.25 ) / ( 0.08 + soft ) ) + exp( - abs( q.y - 10.45 ) / ( 0.08 + soft ) ) ) * 0.1 / ( 0.08 + soft );
	return c;
}
`;
