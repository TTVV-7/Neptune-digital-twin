// The light in the natural history museum on Central Park West (halls.js draws it; scripts/blender/new_york_museum.py is its model).

// The bones' hall: daylight through the half moon at each end and the tall window over its doors, lamps that light its vault from below.
// The elephants': dark but for the scenes behind glass all round it, on both floors, and the lamps on the herd.
export const BONES = /* glsl */`
#define SCENE
const float MID = - 14.5, RX0 = 63.0, RX1 = 96.6, RH = 10.0;
const vec4 HERD = vec4( 14.0, - 30.0, 57.0, 1.0 );
const vec3 GLOW = vec3( 1.0, 0.92, 0.74 );
bool inBones( vec3 p ) { return p.x > 61.05; }
bool inWay( vec3 p ) { return ( p.x > 57.35 && p.x < 61.06 ) || ( p.z < - 30.05 && abs( p.x - 40.0 ) < 4.46 ) || ( p.z > 1.05 && abs( p.x - 20.0 ) < 4.46 ) || p.z < - 33.4 || p.z > 4.4; }
float moonAt( vec2 q, float soft ) { return smoothstep( - soft, soft, 7.1 - length( vec2( q.x - MID, q.y - 15.7 ) ) ) * smoothstep( - soft, soft, q.y - 15.7 ); }
float doorAt( vec2 q, float soft ) { float z = q.x - MID; return smoothstep( - soft, soft, 4.65 - ( q.y < 7.2 ? abs( z ) : length( vec2( z, q.y - 7.2 ) ) ) ) * smoothstep( - soft, soft, abs( q.y - 4.95 ) - 0.25 ); }

float hallSun( vec3 p, vec3 d, float blur ) {
	if ( ! inBones( p ) || abs( d.x ) < 1e-3 ) return 0.0;
	float t = ( ( d.x < 0.0 ? RX0 : RX1 + 0.6 ) - p.x ) / d.x, soft = 0.05 + t * blur;
	if ( t < 0.0 ) return 0.0;
	vec3 q = p + d * t;
	return 0.86 * ( moonAt( q.zy, soft ) + ( d.x > 0.0 ? doorAt( q.zy, soft ) : 0.0 ) );
}

// How near a scene behind glass is, along each wall of the elephants' hall: 1 before the middle of one ( q: along the wall, up ).
float sceneAt( vec3 q, float soft ) {
	bool end = abs( q.x - 35.5 ) > 21.3;
	float s;
	if ( q.y > 5.4 ) { float w = end ? 7.75 : 7.1667, a = ( end ? q.z + 30.0 : q.x - 14.0 ) / w; s = 2.2 - abs( fract( a ) - 0.5 ) * w; return smoothstep( - soft, soft, s ) * smoothstep( - soft, soft, q.y - 6.6 ) * smoothstep( - soft, soft, 9.2 - q.y ); }
	if ( ! end ) { float a = q.z < MID ? q.x : q.x; s = q.z < MID ? ( a > 40.0 ? 2.6 - abs( a - 49.2 ) : 2.6 - abs( a - 24.4 - 6.8 * clamp( floor( ( a - 24.4 ) / 6.8 + 0.5 ), - 1.0, 1.0 ) ) ) : 2.6 - abs( a - 39.5 - 7.0 * ( clamp( floor( ( a - 39.5 ) / 7.0 ), - 2.0, 1.0 ) + 0.5 ) ); }
	else if ( q.x < 30.0 ) s = 2.6 - abs( fract( ( q.z + 30.0 ) / 7.75 ) - 0.5 ) * 7.75;
	else s = 2.6 - min( abs( q.z + 25.2 ), abs( q.z + 3.8 ) );
	return smoothstep( - soft, soft, s ) * smoothstep( - soft, soft, q.y - 0.75 ) * smoothstep( - soft, soft, 4.15 - q.y );
}

vec3 hallLight( vec3 p, vec3 n ) {
	vec3 sky = daySky(), e;
	if ( inBones( p ) ) {
		e = WARM * ( 0.40 + 0.10 * n.y ) + sky * 0.20;
		// The lamps in its corners, and the row hidden behind the cornice, up into the vault.
		for ( int i = 0; i < 2; i ++ ) e += BULB * 9.0 * lampOn( vec3( p.x < 79.8 ? 64.3 : 95.3, 3.8, MID + ( i == 0 ? - 8.7 : 8.7 ) ) - p, n, 2.6 );
		float up = smoothstep( 14.4, 16.2, p.y );
		if ( up > 0.0 ) e += BULB * up * 0.95 * ( rowOn( vec2( MID - 9.2 - p.z, 14.6 - p.y ), n.zyx, 1.6 ) + rowOn( vec2( MID + 9.2 - p.z, 14.6 - p.y ), n.zyx, 1.6 ) ) * 2.0;
		// (Lamps up on the cornice, on the bones.)
		e += WARM * 26.0 * ( lampOn( vec3( 93.0, 14.6, MID - 9.0 ) - p, n, 40.0 ) + lampOn( vec3( 93.0, 14.6, MID + 9.0 ) - p, n, 40.0 ) + lampOn( vec3( 68.0, 14.6, MID - 9.0 ) - p, n, 40.0 ) );
		e += sky * 1.7 * ( paneOn( vec3( RX0 - 0.6, 18.8, MID ) - p, n, vec3( 1, 0, 0 ), 80.0 ) + paneOn( vec3( RX1 + 0.6, 18.8, MID ) - p, n, vec3( - 1, 0, 0 ), 80.0 ) + paneOn( vec3( RX1 + 2.6, 7.0, MID ) - p, n, vec3( - 1, 0, 0 ), 90.0 ) );
		return e + sky * 0.9 * exp( - max( 103.4 - p.x, 0.0 ) / 3.0 );
	}
	if ( inWay( p ) ) {
		e = WARM * ( 0.52 + 0.12 * n.y );
		if ( p.z < - 30.0 ) e += sky * 0.9 * exp( - max( p.z + 54.2, 0.0 ) / 5.0 );
		else if ( p.z > 1.0 ) e = mix( e, vec3( 0.26, 0.38, 0.62 ), smoothstep( 7.0, 16.0, p.z ) );
		return e;
	}
	vec2 in_ = min( p.xz - HERD.xy, HERD.zw - p.xz );
	float side = min( in_.x, in_.y );
	// Behind the glass, as bright as day.
	if ( side < - 0.05 ) return GLOW * ( 1.05 + 0.25 * n.y );
	vec3 wall = in_.y < in_.x ? vec3( 0.0, 0.0, p.z < MID ? - 1.0 : 1.0 ) : vec3( p.x < 35.5 ? - 1.0 : 1.0, 0.0, 0.0 );
	bool up = p.y > 5.5;
	float near = max( dot( n, wall ) * 0.65 + 0.35, 0.0 ), seen = sceneAt( vec3( p.x, up ? 8.0 : 2.4, p.z ), 1.2 + side * 0.5 );
	e = WARM * ( 0.17 + 0.05 * n.y ) + GLOW * near * ( up ? 0.55 : 1.0 ) * ( 0.35 + 0.85 * seen ) / ( 1.0 + side * side * 0.16 );
	e += GLOW * 0.10 * smoothstep( 9.0, 2.0, side );
	// The lamps on the herd, and what comes back up off the floor.
	vec3 lamp = vec3( clamp( p.x, 25.0, 46.0 ), 10.7, 0.0 );
	e += WARM * 17.0 * ( lampOn( vec3( lamp.xy, MID - 5.5 ) - p, n, 7.0 ) + lampOn( vec3( lamp.xy, MID + 5.5 ) - p, n, 7.0 ) ) * smoothstep( 16.0, 6.0, abs( p.x - 35.5 ) ) * smoothstep( 9.5, 5.0, abs( p.z - MID ) ) * smoothstep( 10.2, 8.2, p.y );
	if ( p.y > 10.0 ) e += WARM * 0.12;
	return e;
}

float hallShafts( vec3 p, vec3 r, float far ) {
	vec3 d = vSun;
	if ( abs( d.x ) < 0.05 ) return 0.0;
	vec3 in_ = mix( r, vec3( 1e-5 ), lessThan( abs( r ), vec3( 1e-5 ) ) ), a = ( vec3( RX0, 0.0, MID - RH ) - p ) / in_, b = ( vec3( RX1, 24.0, MID + RH ) - p ) / in_, near = min( a, b ), away = max( a, b );
	float s0 = max( 0.0, max( near.x, max( near.y, near.z ) ) ), s1 = min( far, min( away.x, min( away.y, away.z ) ) );
	if ( s1 <= s0 ) return 0.0;
	float side = d.x < 0.0 ? RX0 : RX1;
	vec2 q = p.zy + d.zy * ( side - p.x ) / d.x, v = r.zy - d.zy * r.x / d.x;
	float sum = roundChord( q, v, vec2( MID, 15.7 ), 7.1, 15.7, s0, s1 );
	if ( d.x > 0.0 ) sum += squareChord( q, v, vec2( MID - 4.5, 5.2 ), vec2( MID + 4.5, 10.8 ), s0, s1 );
	return sum;
}

// What's painted behind the animals: a country each, plains, woods, snow or an evening.
vec3 hallScene( vec3 p ) {
	bool end = p.x < 14.0 || p.x > 57.0, up = p.y > 5.4, way = inWay( p );
	float along = end || way ? p.z : p.x, w = way ? 4.0 : end ? 7.75 : 7.1667, cell = floor( ( end || way ? p.z + 30.0 : p.x - 14.0 ) / w );
	float own = hallChance( vec2( cell + ( end ? ( p.x < 35.0 ? 20.0 : 40.0 ) : p.z < MID ? 60.0 : 80.0 ) + ( way ? 7.0 : 0.0 ), up ? 5.0 : 2.0 ) ), own2 = fract( own * 7.13 );
	float base = way ? 1.0 : up ? 6.55 : 0.7, v = clamp( ( p.y - base ) / ( way ? 2.4 : up ? 2.8 : 3.6 ), 0.0, 1.0 );
	if ( way ) { base = p.z < 0.0 ? - 1.8 : - 2.34; v = fract( clamp( ( p.y + 2.4 ) / 5.0, 0.0, 0.99 ) ); }
	vec3 low, high, far, ground, near;
	if ( own < 0.36 ) { low = vec3( 1.0, 0.86, 0.56 ); high = vec3( 0.42, 0.66, 0.86 ); far = vec3( 0.55, 0.50, 0.50 ); ground = vec3( 0.86, 0.66, 0.32 ); near = vec3( 0.52, 0.36, 0.14 ); }
	else if ( own < 0.62 ) { low = vec3( 0.80, 0.92, 0.72 ); high = vec3( 0.44, 0.68, 0.74 ); far = vec3( 0.34, 0.50, 0.40 ); ground = vec3( 0.32, 0.46, 0.18 ); near = vec3( 0.12, 0.22, 0.08 ); }
	else if ( own < 0.82 ) { low = vec3( 0.92, 0.95, 1.0 ); high = vec3( 0.34, 0.56, 0.86 ); far = vec3( 0.62, 0.70, 0.84 ); ground = vec3( 0.86, 0.90, 0.96 ); near = vec3( 0.58, 0.66, 0.80 ); }
	else { low = vec3( 1.0, 0.62, 0.34 ); high = vec3( 0.40, 0.34, 0.62 ); far = vec3( 0.42, 0.26, 0.40 ); ground = vec3( 0.50, 0.30, 0.20 ); near = vec3( 0.22, 0.13, 0.12 ); }
	float line = 0.34 + 0.10 * own2, a = along + own * 90.0;
	vec3 c = mix( low, high, pow( clamp( ( v - line ) / ( 1.0 - line ), 0.0, 1.0 ), 0.75 ) );
	c = mix( c, low * 1.1, 0.6 * smoothstep( 0.52, 0.78, hallNoise( vec2( a * 0.7, v * 9.0 ) ) ) * smoothstep( line, 1.0, v ) );
	float ridge = line + 0.03 + 0.26 * hallNoise( vec2( a * 0.55, 1.0 ) ) + 0.05 * hallNoise( vec2( a * 2.7, 4.0 ) );
	c = mix( c, mix( far, low, 0.30 + 0.3 * ( ridge - v ) ), smoothstep( 0.012, - 0.012, v - ridge ) );
	ridge = line + 0.10 * hallNoise( vec2( a * 0.9, 9.0 ) ) + 0.03 * hallNoise( vec2( a * 6.0, 2.0 ) );
	c = mix( c, mix( far * 0.7, ground, 0.35 ), smoothstep( 0.012, - 0.012, v - ridge ) );
	c = mix( c, mix( near, ground, smoothstep( 0.0, line, v ) ) * ( 0.82 + 0.36 * hallNoise( vec2( a * 3.0, v * 46.0 ) ) ), smoothstep( 0.01, - 0.01, v - line ) );
	// (Trees: trunks and leaves in the woods, a few flat-topped ones on the plains.)
	if ( own > 0.36 && own < 0.62 ) {
		float trunk = smoothstep( 0.62, 0.74, hallNoise( vec2( a * 2.4, 0.3 + v * 0.6 ) ) ) * smoothstep( line - 0.22, line - 0.16, v );
		c = mix( c, vec3( 0.20, 0.15, 0.09 ), trunk * 0.85 );
		c = mix( c, mix( vec3( 0.10, 0.22, 0.08 ), vec3( 0.46, 0.60, 0.20 ), hallNoise( vec2( a * 5.0, v * 16.0 ) ) ), smoothstep( 0.42, 0.62, hallNoise( vec2( a * 1.5, v * 4.2 ) ) + ( v - 0.72 ) * 1.1 ) );
	} else if ( own < 0.82 || own > 0.9 ) {
		float x = ( fract( a / 3.1 ) - 0.5 ) * 3.1, tall = line + 0.10 + 0.16 * hallChance( vec2( floor( a / 3.1 ), 3.0 ) );
		float crown = own < 0.36 ? smoothstep( 1.0, 0.8, length( vec2( x / 0.85, ( v - tall ) / 0.05 ) ) ) : smoothstep( 0.0, 0.04, ( tall + 0.10 - v ) * 0.32 - abs( x ) * 0.12 ) * step( line, v );
		c = mix( c, near * 0.8, max( crown, smoothstep( 0.07, 0.03, abs( x ) ) * step( line - 0.03, v ) * step( v, tall ) ) );
	}
	return c * ( way ? 0.85 : 1.12 ) * ( 0.86 + 0.2 * v );
}

vec3 hallMirror( vec3 p, vec3 r ) {
	vec3 sky = daySky(), stone = vec3( 0.66, 0.56, 0.42 ) * ( WARM * 0.62 + sky * 0.35 );
	r = mix( r, vec3( 1e-4 ), lessThan( abs( r ), vec3( 1e-4 ) ) );
	if ( inBones( p ) ) {
		float t = boxOut( p, r, vec3( RX0, - 0.1, MID - RH ), vec3( RX1 + 0.6, 24.0, MID + RH ) ), soft = 0.12 + t * 0.022;
		vec3 q = p + r * t, c = stone;
		// The island, and all the bones on it: a dark bristling shape.
		vec2 m = ( p.xz - vec2( 79.6, MID ) ) / vec2( 10.4, 3.4 ), w = r.xz / vec2( 10.4, 3.4 ); float A = dot( w, w ), B = dot( m, w ), D = B * B - A * ( dot( m, m ) - 1.0 );
		if ( D > 0.0 && B < 0.0 ) { float s = ( - B - sqrt( D ) ) / A, h = p.y + r.y * s; if ( h < 0.42 ) return vec3( 0.05, 0.05, 0.05 ); if ( h < 5.0 ) stone *= 0.55 + 0.45 * smoothstep( 0.35, 0.65, hallNoise( vec2( ( p + r * s ).x * 1.7, h * 1.3 ) ) ); }
		if ( abs( q.x - 79.8 ) > 16.7 ) {
			c = mix( stone, vec3( 0.52, 0.30, 0.16 ), smoothstep( 7.2, 6.8, abs( q.z - MID ) ) * step( q.y, 12.4 ) );
			c = mix( c, sky * 2.0 + vec3( 0.02, 0.03, 0.05 ), 0.9 * max( moonAt( q.zy, soft ), q.x > 80.0 ? doorAt( q.zy, soft ) : 0.0 ) );
		} else if ( q.y < 12.4 ) {
			float x = abs( q.x - 79.8 );
			c = mix( stone, vec3( 0.74, 0.46, 0.18 ) * 0.75, smoothstep( 7.0 + soft, 7.0 - soft, x ) );
			c = mix( c, vec3( 0.34, 0.12, 0.07 ), smoothstep( 0.72 + soft, 0.72 - soft, abs( x - 4.0 ) ) );
		} else c = mix( stone * 1.1, vec3( 0.86, 0.76, 0.56 ) * ( WARM * 0.9 + sky * 0.2 ), smoothstep( 15.0, 17.0, q.y ) );
		for ( int i = 0; i < 4; i ++ ) { vec3 to = vec3( i < 2 ? 64.3 : 95.3, 3.6, MID + ( i % 2 == 0 ? - 8.7 : 8.7 ) ) - p; float s = max( dot( to, r ), 0.0 ); vec3 miss = to - r * s; c += BULB * 1.6 * exp( - ( dot( miss.xz, miss.xz ) + miss.y * miss.y * 0.4 ) / ( 0.25 + s * 0.02 ) ); }
		return c;
	}
	if ( inWay( p ) ) return vec3( 0.50, 0.42, 0.32 ) * 0.8 + ( p.z < - 30.0 ? sky * 0.5 * smoothstep( 14.0, 0.0, p.z + 54.0 ) : vec3( 0.0 ) );
	float t = boxOut( p, r, vec3( HERD.x, - 0.1, HERD.y ), vec3( HERD.z, 11.0, HERD.w ) ), soft = 0.10 + t * 0.03;
	vec3 q = p + r * t, c = vec3( 0.035, 0.036, 0.036 );
	// The oak stand, and the herd on it.
	vec3 a = ( vec3( 24.0, 0.0, MID - 3.2 ) - p ) / r, b = ( vec3( 46.6, 4.6, MID + 3.2 ) - p ) / r, near = min( a, b ), away = max( a, b );
	float s0 = max( near.x, max( near.y, near.z ) ), s1 = min( away.x, min( away.y, away.z ) );
	if ( s1 > max( s0, 0.0 ) && s0 > 0.0 ) { vec3 h = p + r * s0; if ( h.y < 1.3 ) return vec3( 0.42, 0.24, 0.10 ) * 0.8; if ( hallNoise( vec2( h.x * 0.9, h.y * 0.7 ) ) > 0.36 + 0.12 * ( h.y - 2.0 ) ) return vec3( 0.20, 0.17, 0.14 ); }
	if ( q.y > 10.9 ) return vec3( 0.20, 0.17, 0.13 );
	// (The gallery's front, before the upper scenes.)
	if ( q.y > 4.7 && q.y < 6.9 ) return vec3( 0.05, 0.075, 0.062 );
	c = mix( c, vec3( 0.92, 0.84, 0.58 ) * ( 0.7 + 0.35 * hallNoise( vec2( q.x + q.z, q.y ) * vec2( 0.4, 1.2 ) ) ), sceneAt( q, soft ) );
	return c;
}
`;

// The whale's hall: blue through the glass of its ceiling, day and night, and that light moving as it does under water; warm lamps
// in the arches over its gallery, and scenes from under the sea behind glass all round.
export const WHALE = /* glsl */`
#define SCENE
const vec4 SEA = vec4( - 32.0, 16.0, 26.0, 60.0 );
const vec3 BLUE = vec3( 0.16, 0.42, 1.0 ), GLOW = vec3( 0.55, 0.80, 1.0 );
bool inWay( vec3 p ) { return p.z > 60.05 && abs( p.x + 6.5 ) < 6.6 && ( p.y < 5.0 || p.z > 63.0 ); }
// Light through moving water: bright lines that wander.
float ripple( vec2 q ) {
	float a = hallNoise( q * 0.62 + vec2( hallTime * 0.31, hallTime * 0.17 ) ), b = hallNoise( q * 0.66 - vec2( hallTime * 0.23, hallTime * 0.29 ) + 7.3 ), c = hallNoise( q * 1.5 + vec2( - hallTime * 0.4, hallTime * 0.3 ) );
	return pow( 1.0 - min( abs( a - b ) * 1.5, 1.0 ), 7.0 ) * ( 0.55 + 0.9 * c );
}
float hallSun( vec3 p, vec3 d, float blur ) { return 0.0; }
float hallShafts( vec3 p, vec3 r, float far ) { return 0.0; }

float tankAt( vec3 q, float soft ) {
	bool end = abs( q.x + 3.0 ) > 28.8;
	float w = end ? 7.3333 : 7.25, a = ( end ? q.z - 16.0 : q.x + 32.0 ) / w, s = w * 0.37 - abs( fract( a ) - 0.5 ) * w;
	float open = smoothstep( - soft, soft, s ) * smoothstep( - soft, soft, q.y - 0.9 ) * smoothstep( - soft, soft, 4.0 - q.y );
	if ( ! end ) open *= q.z < 38.0 ? smoothstep( 12.0, 11.0, q.x ) : 1.0 - smoothstep( 8.4, 7.6, abs( q.x + 6.6 ) );
	return open;
}

vec3 hallLight( vec3 p, vec3 n ) {
	if ( inWay( p ) ) {
		float mouth = 101.0 - p.z;
		return vec3( 0.20, 0.30, 0.50 ) + WARM * 0.20 * ( 1.0 + n.y * 0.4 ) + GLOW * 0.30 * ( abs( n.x ) * 0.4 + 0.6 ) * ( abs( p.x + 6.5 ) > 5.05 ? 2.4 : 1.0 ) + daySky() * 0.95 * exp( - max( mouth, 0.0 ) / 4.5 );
	}
	vec2 in_ = min( p.xz - SEA.xy, SEA.zw - p.xz );
	float side = min( in_.x, in_.y );
	bool up = p.y > 5.35;
	if ( side < - 0.05 && ! up ) return GLOW * ( 1.0 + 0.3 * n.y );
	vec3 wall = in_.y < in_.x ? vec3( 0.0, 0.0, p.z < 38.0 ? - 1.0 : 1.0 ) : vec3( p.x < - 3.0 ? - 1.0 : 1.0, 0.0, 0.0 );
	float out_ = smoothstep( 3.6, 5.6, side ), e0 = 0.5 + 0.5 * n.y;
	// The ceiling's blue, from above, less of it under the gallery; it moves.
	vec3 e = vec3( 0.085, 0.120, 0.200 ) + BLUE * ( 0.13 + 0.40 * e0 ) * ( up ? 0.75 : mix( 0.18, 1.0, out_ ) );
	if ( n.y > - 0.6 ) e += GLOW * ripple( p.xz + p.y * 0.35 ) * 0.62 * clamp( 0.35 + n.y, 0.0, 1.0 ) * ( up ? 1.0 : out_ );
	float near = max( dot( n, wall ) * 0.65 + 0.35, 0.0 );
	if ( ! up ) {
		e += GLOW * near * 0.75 * ( 0.3 + 0.9 * tankAt( vec3( p.x, 2.4, p.z ), 1.2 + side * 0.5 ) ) / ( 1.0 + side * side * 0.14 );
		e += WARM * 0.34 * smoothstep( 5.0, 2.4, side ) * ( 0.6 + 0.4 * n.y );
	} else {
		// Up there: warm lamps along the walls, over the arches.
		float a = smoothstep( 6.4, 1.0, side ) * smoothstep( 12.8, 10.4, p.y );
		e += WARM * a * ( 0.42 + 0.30 * smoothstep( 11.6, 7.0, p.y ) );
		if ( side < - 0.05 ) e += WARM * 0.35 + GLOW * 0.25;
	}
	// Lamps on the whale from the gallery, whitish from the sides.
	e += vec3( 0.90, 0.92, 1.0 ) * 0.26 * smoothstep( 6.0, 9.0, side ) * smoothstep( 3.5, 6.0, p.y ) * smoothstep( 14.2, 12.0, p.y ) * ( 1.0 - 0.35 * n.y );
	return e;
}

vec3 hallScene( vec3 p ) {
	if ( p.y > 11.55 ) {
		// The ceiling's glass: small panes of blue, a little brighter where the lamps behind it are.
		vec2 q = p.xz / 0.92, f = abs( fract( q ) - 0.5 ), w = fwidth( q ) + 0.02;
		float bar = max( smoothstep( 0.5 - 0.06 - w.x, 0.5 - 0.06 + w.x, f.x ), smoothstep( 0.5 - 0.06 - w.y, 0.5 - 0.06 + w.y, f.y ) ) * ( 1.0 - smoothstep( 0.25, 0.7, max( w.x, w.y ) ) );
		float glow = 0.78 + 0.34 * hallNoise( p.xz * 0.30 + hallTime * 0.06 ) + 0.35 * ripple( p.xz * 0.5 );
		return mix( vec3( 0.10, 0.40, 1.15 ) * glow, vec3( 0.05, 0.10, 0.22 ), bar * 0.8 );
	}
	bool way = p.z > 63.0, end = ! way && ( p.x < - 32.0 || p.x > 26.0 ), up = p.y > 5.3;
	float along = end || way ? p.z : p.x, cell = floor( ( end || way ? p.z - 16.0 : p.x + 32.0 ) / ( way ? 5.8 : end ? 7.3333 : 7.25 ) );
	float own = hallChance( vec2( cell + ( p.x < - 3.0 ? 11.0 : 33.0 ) + ( p.z < 38.0 ? 0.0 : 55.0 ), up ? 5.0 : 2.0 ) ), v = clamp( up ? ( p.y - 5.6 ) / 5.0 : ( p.y - 0.85 ) / 3.3, 0.0, 1.0 ), a = along + own * 70.0;
	vec3 low, high;
	if ( own < 0.4 ) { low = vec3( 0.01, 0.10, 0.26 ); high = vec3( 0.12, 0.62, 0.90 ); }
	else if ( own < 0.6 ) { low = vec3( 0.10, 0.20, 0.08 ); high = vec3( 0.78, 0.80, 0.30 ); }
	else if ( own < 0.8 ) { low = vec3( 0.04, 0.24, 0.30 ); high = vec3( 0.40, 0.92, 0.84 ); }
	else { low = vec3( 0.26, 0.38, 0.52 ); high = vec3( 0.88, 0.95, 1.0 ); }
	vec3 c = mix( low, high, smoothstep( 0.0, 1.0, v ) );
	// Rays down through it, and the reef along the bottom, further and nearer.
	float ray = hallNoise( vec2( a * 1.3 + ( 1.0 - v ) * 1.4 + hallTime * 0.10, 2.0 ) ) * hallNoise( vec2( a * 2.9 - hallTime * 0.13 + ( 1.0 - v ) * 2.6, 8.0 ) );
	c += high * 0.75 * ray * v;
	float reef = 0.12 + 0.34 * hallNoise( vec2( a * 0.9, 1.0 ) ) + 0.10 * hallNoise( vec2( a * 4.0, 5.0 ) );
	c = mix( c, mix( low, high, 0.30 ), 0.8 * smoothstep( 0.02, - 0.02, v - reef ) );
	reef = 0.03 + 0.24 * hallNoise( vec2( a * 1.4, 12.0 ) ) + 0.08 * hallNoise( vec2( a * 6.0, 3.0 ) );
	c = mix( c, mix( low * 0.8, mix( vec3( 0.80, 0.36, 0.30 ), vec3( 0.84, 0.66, 0.26 ), hallNoise( vec2( a * 2.0, v * 9.0 ) ) ), 0.42 ), smoothstep( 0.02, - 0.02, v - reef ) );
	if ( own > 0.4 && own < 0.6 ) c = mix( c, vec3( 0.20, 0.26, 0.05 ), 0.75 * smoothstep( 0.60, 0.74, hallNoise( vec2( a * 2.6 + 0.35 * sin( v * 5.0 + hallTime * 0.7 ), v * 1.4 ) ) ) );
	return c * 1.12;
}

vec3 hallMirror( vec3 p, vec3 r ) {
	r = mix( r, vec3( 1e-4 ), lessThan( abs( r ), vec3( 1e-4 ) ) );
	if ( inWay( p ) ) {
		float t = boxOut( p, r, vec3( - 11.5, - 0.1, 59.0 ), vec3( - 1.5, 4.95, 101.0 ) ); vec3 q = p + r * t;
		if ( q.z > 100.8 ) return daySky() * 1.1;
		if ( q.y > 4.9 ) return WARM * mix( 0.05, 1.8, smoothstep( 1.5, 1.2, abs( q.x + 6.5 ) ) * smoothstep( 0.4, 0.2, abs( fract( ( q.z - 60.0 ) / 5.8 ) - 0.5 ) * 5.8 ) );
		return mix( vec3( 0.02, 0.03, 0.06 ), vec3( 0.16, 0.50, 0.78 ), step( 0.8, q.y ) * step( q.y, 3.7 ) * step( 65.8, q.z ) * step( q.z, 94.8 ) );
	}
	// The whale itself.
	vec3 axis = normalize( vec3( 0.780, - 0.290, - 0.557 ) ), o = p - vec3( - 2.0, 9.4, 38.2 ); float ou = dot( o, axis ), ru = dot( r, axis );
	vec3 oo = ( o - axis * ou ) / 2.0 + axis * ou / 14.0, rr = ( r - axis * ru ) / 2.0 + axis * ru / 14.0; float A = dot( rr, rr ), B = dot( oo, rr ), D = B * B - A * ( dot( oo, oo ) - 1.0 );
	if ( D > 0.0 && B < 0.0 ) return vec3( 0.11, 0.17, 0.27 ) * ( 0.8 + 0.5 * smoothstep( 0.0, 0.2 * A, D ) );
	float t = boxOut( p, r, vec3( SEA.x, - 0.1, SEA.y ), vec3( SEA.z, 13.2, SEA.w ) ), soft = 0.10 + t * 0.03;
	vec3 q = p + r * t, c;
	if ( q.y > 13.1 ) {
		vec2 f = abs( fract( ( q.xz - SEA.xy ) / vec2( 11.6, 11.0 ) + vec2( 0.0, 0.5 ) ) - 0.5 ) * 11.0;
		float mid = smoothstep( 13.0 + soft, 13.0 - soft, abs( q.x + 3.0 ) ) * smoothstep( 6.0 + soft, 6.0 - soft, abs( q.z - 38.0 ) );
		return mix( mix( vec3( 0.10, 0.36, 1.0 ), vec3( 0.20, 0.24, 0.32 ), max( smoothstep( 5.5 - 0.6 - soft, 5.5 - 0.6 + soft, f.x ), 0.0 ) ), vec3( 0.16, 0.18, 0.24 ), mid );
	}
	if ( q.y > 11.0 ) return vec3( 0.14, 0.22, 0.44 );
	if ( q.y > 7.0 ) return mix( vec3( 0.32, 0.26, 0.22 ), vec3( 0.20, 0.42, 0.62 ), 0.5 );
	if ( q.y > 4.8 ) return vec3( 0.17, 0.18, 0.22 );
	return mix( vec3( 0.020, 0.028, 0.050 ), mix( vec3( 0.16, 0.50, 0.78 ), vec3( 0.40, 0.44, 0.22 ), step( 0.66, hallChance( floor( q.xz / 7.3 ) ) ) ), tankAt( q, soft ) );
}
`;
