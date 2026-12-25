// The light in the Metropolitan Museum of Art (halls.js draws it; scripts/blender/new_york_met.py is its model).

// The paintings on its walls, all our own: each frame's picture drawn where it hangs, its strokes with it.
const PICTURES = /* glsl */`
#define SCENE
float dab( vec2 q, float a, float b ) { return hallNoise( q * vec2( a, b ) + 1.7 * hallNoise( q * vec2( a, b ) * 0.6 + 9.0 ) ); }
float blob( vec2 q, vec2 at, vec2 r, float soft ) { return smoothstep( 1.0 + soft, 1.0 - soft, length( ( q - at ) / r ) ); }
// q: 0 to 1 across it and up it, wide: its width over its height, own: which one it is.
vec3 picture( vec2 q, float wide, float own ) {
	vec2 w = vec2( q.x * wide, q.y );
	float kind_ = floor( own * 5.0 ), far = fract( own * 17.3 ), n = dab( w + own * 40.0, 9.0, 22.0 ), fine = dab( w + own * 70.0, 34.0, 60.0 );
	vec3 c;
	if ( kind_ < 1.0 ) {
		// A valley in the evening: a river, hills one behind another, a tall tree at one side.
		float line = 0.46 + 0.08 * far;
		c = mix( vec3( 0.98, 0.80, 0.48 ), vec3( 0.36, 0.52, 0.68 ), smoothstep( line, 1.0, q.y + 0.10 * ( n - 0.5 ) ) );
		c = mix( c, vec3( 1.0, 0.90, 0.70 ), 0.55 * smoothstep( 0.5, 0.8, dab( w, 2.2, 7.0 ) ) * smoothstep( line, 0.8, q.y ) );
		float ridge = line + 0.16 * hallNoise( vec2( w.x * 2.4 + own * 30.0, 3.0 ) ); c = mix( c, vec3( 0.48, 0.48, 0.56 ), smoothstep( 0.012, - 0.012, q.y - ridge ) );
		ridge = line - 0.04 + 0.12 * hallNoise( vec2( w.x * 3.7 + own * 50.0, 8.0 ) ); c = mix( c, vec3( 0.36, 0.38, 0.24 ), smoothstep( 0.012, - 0.012, q.y - ridge ) );
		vec3 field = mix( vec3( 0.20, 0.18, 0.08 ), vec3( 0.62, 0.52, 0.22 ), smoothstep( 0.0, line, q.y ) );
		float bank = abs( w.x - wide * ( 0.52 + 0.16 * sin( q.y * 11.0 + own * 9.0 ) ) ) - 0.05 - 0.34 * ( line - q.y );
		c = mix( c, mix( vec3( 0.86, 0.74, 0.50 ), field, smoothstep( - 0.02, 0.02, bank + 0.03 * n ) ), smoothstep( 0.01, - 0.01, q.y - line + 0.05 ) );
		float side = far > 0.5 ? w.x : wide - w.x;
		c = mix( c, vec3( 0.12, 0.13, 0.06 ) * ( 0.7 + 0.9 * n ), smoothstep( 0.42, 0.5, blob( vec2( side, q.y ), vec2( 0.20, 0.62 ), vec2( 0.26, 0.30 ), 0.5 ) * ( 0.5 + 0.7 * n ) ) );
		c = mix( c, vec3( 0.14, 0.10, 0.06 ), smoothstep( 0.022, 0.014, abs( side - 0.19 ) ) * step( q.y, 0.5 ) );
	} else if ( kind_ < 2.0 ) {
		// Ships coming home, the sun low over the water.
		float line = 0.36; vec2 sun = vec2( wide * ( 0.3 + 0.4 * far ), 0.52 );
		c = mix( vec3( 1.0, 0.72, 0.36 ), vec3( 0.42, 0.50, 0.60 ), smoothstep( 0.0, 0.6, length( ( w - sun ) * vec2( 0.8, 1.0 ) ) + 0.16 * ( n - 0.5 ) ) );
		c = mix( c, vec3( 1.0, 0.96, 0.78 ), blob( w, sun, vec2( 0.05 ), 0.3 ) );
		vec3 sea = mix( vec3( 0.16, 0.24, 0.28 ), vec3( 0.46, 0.50, 0.46 ), smoothstep( 0.0, line, q.y ) ) * ( 0.75 + 0.5 * dab( w, 5.0, 60.0 ) );
		sea = mix( sea, vec3( 1.0, 0.78, 0.46 ), 0.7 * smoothstep( 0.16, 0.0, abs( w.x - sun.x ) - 0.1 * n ) * smoothstep( 0.4, 0.7, dab( w, 7.0, 80.0 ) ) );
		c = mix( c, sea, smoothstep( 0.005, - 0.005, q.y - line ) );
		for ( int i = 0; i < 3; i ++ ) {
			float s = 0.30 - 0.08 * float( i ); vec2 at = vec2( wide * fract( far * 3.7 + 0.37 * float( i ) + 0.12 ), line - 0.10 * s ), o = ( w - at ) / s;
			c = mix( c, vec3( 0.86, 0.76, 0.58 ) * ( 0.7 + 0.4 * n ), smoothstep( 0.02, - 0.02, abs( o.x + 0.12 * o.y ) - 0.34 + 0.16 * o.y ) * step( 0.16, o.y ) * smoothstep( 1.22, 1.18, o.y ) * smoothstep( 0.02, 0.05, abs( fract( o.x * 1.6 + 0.5 ) - 0.5 ) ) );
			c = mix( c, vec3( 0.16, 0.10, 0.07 ), smoothstep( 0.02, - 0.02, abs( o.x ) - 0.46 - 0.3 * o.y ) * step( - 0.04, o.y ) * step( o.y, 0.14 ) );
		}
	} else if ( kind_ < 3.0 ) {
		// Somebody of consequence, in the dark clothes of their day.
		vec2 o = vec2( w.x - wide * 0.5, q.y );
		c = mix( vec3( 0.22, 0.16, 0.10 ), vec3( 0.34, 0.27, 0.17 ), smoothstep( 0.7, 0.0, length( o - vec2( - 0.2, 0.7 ) ) ) ) * ( 0.8 + 0.4 * n );
		vec3 cloth = far < 0.33 ? vec3( 0.10, 0.10, 0.13 ) : far < 0.66 ? vec3( 0.40, 0.09, 0.08 ) : vec3( 0.12, 0.22, 0.30 );
		c = mix( c, cloth * ( 0.6 + 0.9 * dab( w, 12.0, 5.0 ) ), smoothstep( 0.03, - 0.03, abs( o.x ) - mix( 0.42, 0.10, smoothstep( 0.25, 0.60, o.y ) ) ) * step( o.y, 0.60 ) );
		c = mix( c, vec3( 0.88, 0.84, 0.76 ), blob( o, vec2( 0.0, 0.565 ), vec2( 0.105, 0.045 ), 0.12 ) );
		c = mix( c, vec3( 0.20, 0.12, 0.07 ), blob( o, vec2( 0.0, 0.735 ), vec2( 0.118, 0.140 ), 0.10 ) );
		float lit = smoothstep( 0.10, - 0.08, o.x );
		c = mix( c, mix( vec3( 0.52, 0.30, 0.19 ), vec3( 0.93, 0.72, 0.55 ), lit ), blob( o, vec2( - 0.006, 0.700 ), vec2( 0.082, 0.118 ), 0.08 ) );
		c = mix( c, vec3( 0.16, 0.10, 0.07 ), 0.8 * max( blob( o, vec2( - 0.038, 0.722 ), vec2( 0.017, 0.009 ), 0.3 ), blob( o, vec2( 0.030, 0.722 ), vec2( 0.017, 0.009 ), 0.3 ) ) );
		c = mix( c, vec3( 0.62, 0.28, 0.22 ), 0.7 * blob( o, vec2( - 0.006, 0.635 ), vec2( 0.026, 0.008 ), 0.4 ) );
		c = mix( c, vec3( 0.85, 0.63, 0.48 ), max( blob( o, vec2( - 0.10, 0.22 ), vec2( 0.055, 0.035 ), 0.2 ), blob( o, vec2( 0.13, 0.18 ), vec2( 0.05, 0.035 ), 0.2 ) ) );
	} else if ( kind_ < 4.0 ) {
		// Flowers in a jug.
		vec2 o = vec2( w.x - wide * 0.5, q.y );
		c = mix( mix( vec3( 0.40, 0.52, 0.50 ), vec3( 0.80, 0.72, 0.46 ), far ), vec3( 0.52, 0.34, 0.20 ), smoothstep( 0.27, 0.25, q.y ) ) * ( 0.78 + 0.44 * n );
		c = mix( c, mix( vec3( 0.20, 0.34, 0.50 ), vec3( 0.72, 0.80, 0.84 ), smoothstep( 0.10, - 0.08, o.x ) ), blob( o, vec2( 0.0, 0.28 ), vec2( 0.125, 0.150 ), 0.06 ) );
		for ( int i = 0; i < 14; i ++ ) {
			float a = float( i ) * 2.4 + own * 20.0, d = 0.085 * sqrt( float( i ) + 0.4 ); vec2 at = vec2( cos( a ) * d * 1.05, 0.66 + sin( a ) * d * 0.72 );
			vec3 petal = hallChance( vec2( float( i ), own * 9.0 ) ) < 0.4 ? vec3( 0.95, 0.90, 0.80 ) : hallChance( vec2( float( i ), 3.0 ) ) < 0.5 ? vec3( 0.86, 0.34, 0.28 ) : vec3( 0.95, 0.70, 0.22 );
			c = mix( c, vec3( 0.18, 0.28, 0.12 ), 0.8 * blob( o, at * vec2( 1.12, 1.0 ) - vec2( 0.0, 0.05 ), vec2( 0.075, 0.05 ), 0.35 ) );
			c = mix( c, petal * ( 0.72 + 0.5 * fine ), blob( o, at, vec2( 0.062, 0.058 ) * ( 0.85 + 0.35 * n ), 0.16 ) );
			c = mix( c, vec3( 0.42, 0.26, 0.10 ), blob( o, at, vec2( 0.016 ), 0.4 ) );
		}
	} else {
		// A windy field, laid on thick.
		float line = 0.42 + 0.05 * sin( w.x * 5.0 + own * 9.0 ); vec2 s = w + 0.05 * vec2( sin( q.y * 19.0 + own * 5.0 ), cos( w.x * 13.0 ) );
		c = mix( vec3( 0.52, 0.70, 0.80 ), vec3( 0.90, 0.92, 0.88 ), smoothstep( 0.42, 0.66, dab( s, 3.0, 9.0 ) ) );
		c = mix( c, vec3( 0.42, 0.54, 0.62 ), smoothstep( 0.01, - 0.01, q.y - line - 0.10 * hallNoise( vec2( w.x * 3.0, own * 9.0 ) ) ) );
		c = mix( c, mix( vec3( 0.86, 0.62, 0.16 ), vec3( 0.97, 0.84, 0.42 ), dab( s, 6.0, 40.0 ) ), smoothstep( 0.01, - 0.01, q.y - line ) );
		c = mix( c, vec3( 0.34, 0.46, 0.20 ) * ( 0.6 + 0.8 * dab( s, 22.0, 9.0 ) ), smoothstep( 0.02, - 0.02, q.y - 0.13 - 0.07 * n ) );
		float x = w.x - wide * ( 0.22 + 0.56 * step( 0.5, far ) );
		c = mix( c, vec3( 0.10, 0.20, 0.13 ) * ( 0.6 + 1.0 * dab( s, 20.0, 7.0 ) ), smoothstep( 0.012, - 0.012, abs( x + 0.018 * sin( q.y * 24.0 ) ) - 0.085 * sqrt( max( 0.0, ( 0.94 - q.y ) * ( q.y - 0.18 ) * 4.0 ) ) ) );
	}
	return c * ( 0.86 + 0.28 * fine );
}
`;

// The great hall: daylight through a round of glass in the top of each dome and the three great windows over the avenue, lamps along its
// mouldings and in the arches; the grand staircase under its long skylight; the Romans' vault, open to the sky here and there.
export const GREAT = /* glsl */`
${ PICTURES }
const float CX = - 11.6, BAY = 14.2, TOP = 20.4, WEST = - 23.3, END = 26.6;
bool inStair( vec3 p ) { return p.x < WEST; }
bool inRome( vec3 p ) { return p.z > END; }
float bayOf( float z ) { return BAY * clamp( floor( z / BAY + 0.5 ), - 1.0, 1.0 ); }
// The sun through one of the avenue's windows ( q: along it, up ), and through the glass overhead.
float windowAt( vec2 q, float soft ) {
	float s = q.x - bayOf( q.x ), r = 4.3 - ( q.y < 10.9 ? abs( s ) : length( vec2( s, q.y - 10.9 ) ) );
	return smoothstep( - soft, soft, r ) * smoothstep( - soft, soft, q.y - 6.3 ) * ( 0.35 + 0.65 * smoothstep( 0.02, 0.07 + soft, abs( fract( s / 1.5 + 0.5 ) - 0.5 ) * 1.5 ) );
}
float eyeAt( vec2 q, float soft ) { float d = length( vec2( q.x - CX, q.y - bayOf( q.y ) ) ); return smoothstep( - soft, soft, 2.05 - d ); }
float stripAt( vec2 q, float soft ) { return smoothstep( - soft, soft, 2.95 - abs( q.y ) ) * smoothstep( - soft, soft, min( WEST - 0.4 - q.x, q.x + 53.8 ) ) * ( 0.4 + 0.6 * smoothstep( 0.10, 0.18 + soft, abs( fract( ( q.x + 54.0 ) / 2.764 + 0.5 ) - 0.5 ) * 2.764 ) ); }
float romanAt( vec2 q, float soft ) { float b = ( q.y - 28.0 ) / 4.857, k = clamp( floor( b * 0.5 ), 0.0, 2.0 ) * 2.0 + 1.5; return smoothstep( - soft, soft, 2.55 - abs( q.x - CX ) ) * smoothstep( - soft, soft, 2.35 - abs( b - k ) * 4.857 ); }

float hallSun( vec3 p, vec3 d, float blur ) {
	float lit = 0.0;
	if ( d.y > 0.02 ) {
		float up = inStair( p ) ? 18.0 : inRome( p ) ? 12.2 : TOP, t = max( up - p.y, 0.0 ) / d.y, soft = 0.05 + t * blur;
		vec2 q = p.xz + d.xz * t;
		lit += inStair( p ) ? stripAt( q, soft ) : inRome( p ) ? romanAt( q, soft ) : eyeAt( q, soft );
	}
	if ( d.x > 0.02 && ! inStair( p ) && ! inRome( p ) && p.x < - 0.9 ) {
		float t = ( - 1.0 - p.x ) / d.x, soft = 0.05 + t * blur;
		lit += windowAt( p.zy + d.zy * t, soft );
	}
	return lit * 0.85;
}

vec3 hallLight( vec3 p, vec3 n ) {
	vec3 sky = daySky(), e;
	if ( inStair( p ) ) {
		e = WARM * ( 0.26 + 0.06 * n.y ) + sky * 0.16;
		vec2 to = vec2( clamp( p.z, - 2.4, 2.4 ) - p.z, 17.8 - p.y );
		float side = smoothstep( 4.7, 6.2, abs( p.z ) );
		e += ( sky * 6.5 + WARM * 0.9 ) * rowOn( to, n.zyx, 2.0 ) * ( 1.0 - 0.75 * side * step( p.y, 12.3 ) );
		// The lamps in its galleries, on the pictures; and the row over the great one.
		if ( p.y > 7.0 && p.y < 12.6 ) e += BULB * 1.15 * side * rowOn( vec2( sign( p.z ) * 7.0 - p.z, 11.6 - p.y ), n.zyx, 0.8 );
		e += WARM * 9.0 * lampOn( vec3( - 48.5, 15.6, 0.0 ) - p, n, 6.0 );
		return ( e + WARM * 0.5 * smoothstep( - 26.0, - 23.0, p.x ) * smoothstep( 14.0, 4.0, p.y ) ) * ( 1.0 + 0.5 * cityDark );
	}
	if ( inRome( p ) ) {
		e = WARM * ( 0.30 + 0.05 * n.y ) + sky * 0.20;
		vec2 to = vec2( clamp( p.x, CX - 2.0, CX + 2.0 ) - p.x, 12.0 - p.y );
		e += ( sky * 2.9 + WARM * 1.1 ) * rowOn( to, n, 2.0 );
		// (A lamp on each of them.)
		float z = 28.0 + 4.8 * ( clamp( floor( ( p.z - 28.0 ) / 4.8 ), 0.0, 6.0 ) + 0.5 );
		e += WARM * 3.4 * lampOn( vec3( CX, 8.6, z ) - p, n, 5.0 );
		return e * ( 1.0 + 0.5 * cityDark );
	}
	e = WARM * ( 0.30 + 0.05 * n.y ) + sky * 0.20;
	float m = bayOf( p.z );
	// Lamps hidden along the ring each dome stands on, up into it, and what comes back down.
	float up = smoothstep( 17.6, 18.3, p.y );
	vec3 in_ = vec3( p.x - CX, 0.0, p.z - m );
	float d = length( in_ );
	e += WARM * up * ( 0.55 + 0.75 * smoothstep( 1.8, 6.2, d ) );
	e += WARM * 26.0 * lampOn( vec3( CX, 18.6, m ) - p, n, 60.0 );
	// The lamps in the arches.
	e += BULB * 7.0 * ( lampOn( vec3( - 20.8, 9.7, p.z < 0.0 ? - BAY : BAY ) - p, n, 1.6 ) + lampOn( vec3( CX, 9.7, p.z < 0.0 ? - 23.9 : 23.9 ) - p, n, 1.6 ) );
	// The daylight.
	e += sky * 2.6 * ( paneOn( vec3( CX, TOP, m ) - p, n, vec3( 0, - 1, 0 ), 16.0 ) + paneOn( vec3( CX, TOP, m + ( p.z > m ? BAY : - BAY ) ) - p, n, vec3( 0, - 1, 0 ), abs( p.z ) > BAY ? 0.0 : 16.0 ) );
	float k = clamp( floor( p.z / BAY ), - 1.0, 0.0 ) * BAY;
	e += sky * 1.9 * ( paneOn( vec3( - 0.9, 10.6, k ) - p, n, vec3( - 1, 0, 0 ), 62.0 ) + paneOn( vec3( - 0.9, 10.6, k + BAY ) - p, n, vec3( - 1, 0, 0 ), 62.0 ) );
	if ( p.x > - 5.2 && abs( n.x ) < 0.5 ) e += sky * 0.55;
	return e * ( 1.0 + 0.55 * cityDark ) + sky * 0.9 * smoothstep( 5.6, 4.2, abs( p.z ) ) * exp( - max( 0.2 - p.x, 0.0 ) / 3.0 ) * smoothstep( 7.0, 4.0, p.y );
}

float hallShafts( vec3 p, vec3 r, float far ) {
	vec3 d = vSun, in_ = mix( r, vec3( 1e-5 ), lessThan( abs( r ), vec3( 1e-5 ) ) );
	float sum = 0.0;
	for ( int i = 0; i < 3; i ++ ) {
		vec3 lo = i == 0 ? vec3( - 23.0, 0.0, - 26.5 ) : i == 1 ? vec3( - 54.0, 0.0, - 9.0 ) : vec3( CX - 4.9, 0.0, 28.0 ), hi = i == 0 ? vec3( - 0.9, TOP, 26.5 ) : i == 1 ? vec3( WEST, 18.0, 9.0 ) : vec3( CX + 4.9, 12.2, 62.0 );
		vec3 a = ( lo - p ) / in_, b = ( hi - p ) / in_, near = min( a, b ), away = max( a, b );
		float s0 = max( 0.0, max( near.x, max( near.y, near.z ) ) ), s1 = min( far, min( away.x, min( away.y, away.z ) ) );
		if ( s1 <= s0 ) continue;
		if ( d.y > 0.05 ) {
			vec2 q = p.xz + d.xz * ( hi.y - p.y ) / d.y, v = r.xz - d.xz * r.y / d.y;
			if ( i == 0 ) for ( int j = - 1; j <= 1; j ++ ) sum += roundChord( q, v, vec2( CX, BAY * float( j ) ), 2.05, - 1e3, s0, s1 );
			else if ( i == 1 ) sum += 0.8 * squareChord( q, v, vec2( - 53.8, - 2.95 ), vec2( WEST - 0.4, 2.95 ), s0, s1 );
			else for ( int j = 0; j < 3; j ++ ) { float z = 28.0 + 4.857 * ( 2.0 * float( j ) + 1.5 ); sum += squareChord( q, v, vec2( CX - 2.55, z - 2.35 ), vec2( CX + 2.55, z + 2.35 ), s0, s1 ); }
		}
		if ( i == 0 && d.x > 0.05 ) {
			vec2 q = p.zy + d.zy * ( - 1.0 - p.x ) / d.x, v = r.zy - d.zy * r.x / d.x;
			for ( int j = - 1; j <= 1; j ++ ) sum += roundChord( q, v, vec2( BAY * float( j ), 10.9 ), 4.3, 6.3, s0, s1 );
		}
	}
	return sum;
}

vec3 hallScene( vec3 p ) {
	if ( inStair( p ) ) {
		if ( abs( p.z ) < 6.0 ) return picture( vec2( 0.5 - p.z / 7.0, ( p.y - 9.0 ) / 4.6 ), 1.52, 0.11 ) * ( 0.75 + 0.25 * daySky() );
		float u = ( - 27.6 - p.x ) / 4.64, i = floor( u + 0.5 ), s = ( u - i ) * 4.64 / 3.3 * sign( p.z );
		return picture( vec2( 0.5 + s, ( p.y - 8.45 ) / 2.5 ), 1.32, hallChance( vec2( i + 3.0, p.z > 0.0 ? 4.0 : 9.0 ) ) ) * 0.95;
	}
	// The great hall's: a big one high in each arch, a hanging under it.
	bool end = abs( p.z ) > 24.0; float s = end ? ( p.x - CX ) * sign( - p.z ) : ( bayOf( p.z ) - p.z ), own = fract( ( end ? 0.31 : 0.74 ) + 0.37 * step( 0.0, p.z ) );
	if ( p.y > 6.0 ) return picture( vec2( 0.5 + s / 5.2, ( p.y - 8.5 ) / 4.2 ), 1.24, own ) * 0.9;
	vec2 q = vec2( 0.5 + s / 5.4, ( p.y - 1.15 ) / 3.5 ), b = min( q, 1.0 - q ) * vec2( 5.4, 3.5 );
	vec3 c = vec3( 0.13, 0.19, 0.17 ) * ( 0.7 + 0.6 * hallNoise( p.zy * vec2( 18.0, 30.0 ) ) );
	// (Woven: vines and flowers on dark green, a border round them.)
	vec2 g = vec2( s, p.y ) * 1.9, cell = floor( g ), f = fract( g ) - 0.5; float a = hallChance( cell + 5.0 ), petal = 0.26 + 0.07 * cos( atan( f.y, f.x ) * 5.0 + a * 9.0 );
	c = mix( c, a < 0.4 ? vec3( 0.40, 0.17, 0.12 ) : a < 0.7 ? vec3( 0.52, 0.42, 0.22 ) : vec3( 0.44, 0.42, 0.34 ), smoothstep( petal + 0.03, petal - 0.03, length( f ) ) );
	c = mix( c, vec3( 0.36, 0.42, 0.20 ), 0.8 * smoothstep( 0.09, 0.03, abs( f.y - 0.42 * sin( g.x * 3.1 ) ) ) * step( petal, length( f ) ) );
	c = mix( c, mix( vec3( 0.30, 0.10, 0.08 ), vec3( 0.55, 0.42, 0.22 ), 0.35 + 0.35 * sin( ( s + p.y ) * 11.0 ) ), smoothstep( 0.36, 0.32, min( b.x, b.y ) ) );
	return c * 0.8;
}

vec3 hallMirror( vec3 p, vec3 r ) {
	vec3 sky = daySky(), stone = vec3( 0.66, 0.58, 0.46 ) * ( WARM * 0.55 + sky * 0.36 );
	r = mix( r, vec3( 1e-4 ), lessThan( abs( r ), vec3( 1e-4 ) ) );
	if ( inStair( p ) ) {
		float t = boxOut( p, r, vec3( - 54.0, 0.0, - 9.0 ), vec3( WEST, 17.8, 9.0 ) ); vec3 q = p + r * t;
		if ( q.y > 17.6 ) return mix( stone * 1.1, sky * 1.9 + vec3( 0.02, 0.03, 0.05 ), stripAt( q.xz, 0.2 + t * 0.02 ) );
		return stone * ( abs( q.z ) > 8.9 ? 0.7 : 0.95 );
	}
	if ( inRome( p ) ) {
		float t = boxOut( p, r, vec3( CX - 5.4, 0.0, 26.0 ), vec3( CX + 5.4, 11.6, 62.0 ) ); vec3 q = p + r * t;
		if ( q.y > 11.4 ) return mix( stone * 1.1, sky * 1.9 + vec3( 0.02, 0.03, 0.05 ), romanAt( q.xz, 0.2 + t * 0.02 ) );
		return stone * ( 0.9 + 0.35 * smoothstep( 0.5, 0.3, abs( fract( ( q.z - 28.0 ) / 4.857 ) - 0.5 ) ) * step( 1.0, q.y ) * step( q.y, 3.2 ) );
	}
	float t = boxOut( p, r, vec3( - 17.9, 0.0, - 20.5 ), vec3( - 5.3, 18.4, 20.5 ) ), soft = 0.12 + t * 0.022;
	vec3 q = p + r * t, c = stone;
	if ( q.y > 18.3 ) {
		float d = length( vec2( q.x - CX, q.z - bayOf( q.z ) ) );
		c = mix( stone * 1.0, stone * 1.75, smoothstep( 6.3 + soft, 6.3 - soft, d ) );
		return mix( c, sky * 2.0 + vec3( 0.02, 0.03, 0.05 ), smoothstep( 2.1 + soft, 2.1 - soft, d ) );
	}
	bool side = abs( q.x - CX ) > 6.25;
	float s = side ? q.z - bayOf( q.z ) : q.x - CX, open = smoothstep( - soft, soft, 5.6 - ( q.y < 10.9 ? abs( s ) : length( vec2( s, q.y - 10.9 ) ) ) );
	vec3 in_ = q.y > 6.5 ? vec3( 0.58, 0.42, 0.22 ) * 0.62 : vec3( 0.16, 0.13, 0.10 );
	if ( side && q.x > CX ) in_ = mix( q.y < 6.0 ? vec3( 0.16, 0.11, 0.06 ) + sky * 0.5 * step( abs( q.z ), 4.4 ) : stone * 0.8, sky * 2.0 + vec3( 0.02, 0.03, 0.05 ), windowAt( vec2( q.z, q.y ), soft ) );
	else if ( side && abs( q.z ) < 7.0 ) in_ = stone * 0.9;
	c = mix( c, in_, open );
	return mix( c, stone * 1.25, smoothstep( soft, - soft, abs( q.y - 6.6 ) - 0.6 ) * open * ( side && q.x > CX ? 0.0 : 1.0 ) );
}
`;

// Egypt's people, as they were always drawn: a side view, shoulders square to us. Cut into the temple's stone, painted on the tombs' walls.
const EGYPT = /* glsl */`
float limb( vec2 p, vec2 a, vec2 b, float r0, float r1 ) { vec2 d = b - a; float t = clamp( dot( p - a, d ) / dot( d, d ), 0.0, 1.0 ); return length( p - a - d * t ) - mix( r0, r1, t ); }
// How far off one of them is at q ( x across, 0 its middle; y 0 to 1 up them ), and what's there: 0 skin, 1 cloth, 2 hair, 3 gold.
float egyptian( vec2 q, float own, out float what ) {
	bool lady = own > 0.55;
	float d = lady ? limb( q, vec2( 0.0, 0.50 ), vec2( 0.03, 0.10 ), 0.062, 0.052 ) : min( limb( q, vec2( 0.03, 0.44 ), vec2( 0.13, 0.03 ), 0.045, 0.024 ), limb( q, vec2( - 0.03, 0.44 ), vec2( - 0.11, 0.03 ), 0.045, 0.024 ) ), e;
	what = lady ? 1.0 : 0.0;
	if ( lady ) { e = limb( q, vec2( - 0.01, 0.10 ), vec2( 0.06, 0.022 ), 0.028, 0.018 ); if ( e < d ) { d = e; what = 0.0; } }
	else { e = min( limb( q, vec2( 0.13, 0.018 ), vec2( 0.19, 0.014 ), 0.018, 0.012 ), limb( q, vec2( - 0.11, 0.018 ), vec2( - 0.04, 0.014 ), 0.018, 0.012 ) ); d = min( d, e ); }
	e = max( abs( q.x ) - mix( 0.055, 0.135, smoothstep( 0.50, 0.77, q.y ) ), max( 0.50 - q.y, q.y - 0.785 ) ); if ( e < d ) { d = e; what = lady ? 1.0 : 0.0; }
	if ( ! lady ) { e = max( abs( q.x - 0.03 * ( 0.52 - q.y ) / 0.2 ) - mix( 0.125, 0.062, smoothstep( 0.32, 0.53, q.y ) ), max( 0.32 - q.y, q.y - 0.53 ) ); if ( e < d ) { d = e; what = 1.0; } }
	// Arms: one held out, the other down, or both up.
	vec2 hand = own < 0.3 ? vec2( 0.33, 0.70 ) : vec2( 0.30, 0.56 );
	e = min( limb( q, vec2( 0.115, 0.755 ), vec2( 0.20, 0.62 ), 0.026, 0.021 ), limb( q, vec2( 0.20, 0.62 ), hand, 0.021, 0.014 ) );
	e = min( e, own < 0.3 ? min( limb( q, vec2( - 0.115, 0.755 ), vec2( 0.06, 0.61 ), 0.026, 0.021 ), limb( q, vec2( 0.06, 0.61 ), vec2( 0.27, 0.74 ), 0.021, 0.014 ) ) : min( limb( q, vec2( - 0.115, 0.755 ), vec2( - 0.165, 0.60 ), 0.026, 0.020 ), limb( q, vec2( - 0.165, 0.60 ), vec2( - 0.155, 0.44 ), 0.020, 0.014 ) ) );
	if ( e < d ) { d = e; what = 0.0; }
	e = min( limb( q, vec2( 0.0, 0.78 ), vec2( 0.005, 0.84 ), 0.026, 0.026 ), length( ( q - vec2( 0.018, 0.872 ) ) * vec2( 1.0, 0.9 ) ) - 0.045 ); if ( e < d ) { d = e; what = 0.0; }
	e = limb( q, vec2( - 0.018, 0.895 ), vec2( - 0.04, lady ? 0.74 : 0.80 ), 0.045, 0.026 ); if ( e < d ) { d = e; what = 2.0; }
	// A crown, a disc, or two feathers; a staff before some.
	float hat = fract( own * 7.7 );
	e = hat < 0.35 ? limb( q, vec2( - 0.01, 0.92 ), vec2( - 0.035, 1.02 ), 0.040, 0.016 ) : hat < 0.7 ? length( q - vec2( 0.0, 0.968 ) ) - 0.036 : max( abs( abs( q.x + 0.005 ) - 0.018 ) - 0.013, max( 0.92 - q.y, q.y - 1.04 ) );
	if ( e < d ) { d = e; what = 3.0; }
	if ( own > 0.3 ) { e = max( abs( q.x - hand.x ) - 0.007, max( 0.02 - q.y, q.y - 0.86 ) ); if ( e < d ) { d = e; what = 3.0; } }
	else { e = length( ( q - vec2( 0.31, 0.775 ) ) * vec2( 1.0, 1.5 ) ) - 0.034; if ( e < d ) { d = e; what = 3.0; } }
	return d;
}
// Writing: one sign to a square ( 0 to 1 each way ), how much of it there is at q.
float glyph( vec2 q, float own, float soft ) {
	vec2 c = q - 0.5; float d;
	if ( own < 0.16 ) d = abs( length( c ) - 0.26 ) - 0.06;
	else if ( own < 0.32 ) d = max( abs( c.y + 0.12 * sin( c.x * 26.0 ) ) - 0.07, abs( c.x ) - 0.40 );
	else if ( own < 0.46 ) d = min( limb( c, vec2( - 0.02, - 0.38 ), vec2( - 0.02, 0.36 ), 0.05, 0.05 ), limb( c, vec2( - 0.02, 0.30 ), vec2( 0.16, 0.12 ), 0.10, 0.04 ) );
	else if ( own < 0.62 ) d = min( min( limb( c, vec2( - 0.30, - 0.10 ), vec2( 0.10, 0.10 ), 0.05, 0.15 ), length( c - vec2( 0.18, 0.28 ) ) - 0.10 ), limb( c, vec2( 0.04, - 0.05 ), vec2( 0.08, - 0.38 ), 0.03, 0.03 ) );
	else if ( own < 0.76 ) d = max( abs( c.x ) - 0.34, abs( abs( c.y ) - 0.17 ) - 0.07 );
	else if ( own < 0.88 ) d = max( - ( length( c - vec2( 0.0, 0.10 ) ) - 0.20 ), max( length( c - vec2( 0.0, 0.10 ) ) - 0.36, c.y - 0.10 ) );
	else d = min( length( ( c - vec2( 0.0, 0.05 ) ) * vec2( 0.75, 1.4 ) ) - 0.22, limb( c, vec2( - 0.1, - 0.15 ), vec2( - 0.16, - 0.36 ), 0.03, 0.03 ) );
	return smoothstep( soft, - soft, d );
}
`;

// The temple's hall: the sky through a wall of glass, a grid of lit panes overhead, still water round the stone; and Egypt's rooms, all
// lamps, that lead to it.
export const DENDUR = /* glsl */`
#define SCENE
#define RELIEF
#define GLAZE
#define POOL
${ EGYPT }
const float CX = - 11.6, GLASS = - 147.0, SLOPE = 0.40625, AXIS = - 127.0, ROOF = 16.0;
const vec3 OUTWARD = vec3( 0.0, 0.3764, - 0.9265 );
bool inTemple( vec3 p ) { return p.x < - 35.95; }
float barsAt( vec2 q, float soft ) { float a = abs( fract( ( q.x + 97.0 ) / 2.5417 + 0.5 ) - 0.5 ) * 2.5417, b = abs( fract( q.y / 2.0 + 0.5 ) - 0.5 ) * 2.0; return ( 0.25 + 0.75 * smoothstep( 0.03, 0.08 + soft, a ) ) * ( 0.4 + 0.6 * smoothstep( 0.03, 0.07 + soft, b ) ); }

float hallSun( vec3 p, vec3 d, float blur ) {
	if ( ! inTemple( p ) ) return 0.0;
	float under = d.z - SLOPE * d.y; if ( under > - 0.02 ) return 0.0;
	float t = ( GLASS + SLOPE * p.y - p.z ) / under, soft = 0.05 + max( t, 0.0 ) * blur; vec3 q = p + d * t;
	if ( t < 0.02 ) return 0.0;
	return smoothstep( - soft, soft, min( q.x + 97.0, - 36.0 - q.x ) ) * smoothstep( - soft, soft, min( q.y, ROOF - q.y ) ) * barsAt( q.xy, soft ) * 0.8;
}
float hallShafts( vec3 p, vec3 r, float far ) { return 0.0; }

vec3 hallLight( vec3 p, vec3 n ) {
	vec3 sky = daySky(), e;
	if ( inTemple( p ) ) {
		float away = max( p.z - GLASS - SLOPE * p.y, 0.0 );
		e = sky * ( 0.17 + 0.95 * max( dot( n, OUTWARD ) * 0.72 + 0.28, 0.0 ) * 16.0 / length( vec2( 16.0, away ) ) + 0.34 * ( 0.5 + 0.5 * n.y ) );
		e += WARM * ( 0.11 + 0.05 * n.y );
		// Lamps up at the edges of its ceiling, all turned on the temple and its gate.
		float on = smoothstep( 0.6, 1.1, p.y ) * smoothstep( - 96.0, - 88.0, p.x ) * smoothstep( - 45.0, - 52.0, p.x ) * smoothstep( - 108.0, - 113.0, p.z ) * ( 0.75 + 0.55 * cityDark );
		vec3 lit = vec3( 0.0 );
		for ( int i = 0; i < 4; i ++ ) lit += vec3( 1.0, 0.86, 0.68 ) * lampOn( vec3( i < 2 ? - 48.0 : - 92.0, 14.6, i % 2 == 0 ? - 112.0 : - 139.0 ) - p, n, 60.0 );
		e += lit * 150.0 * mix( 0.16, 1.0, on );
		// (The way in, warm; the way out, the park's own light.)
		return e + WARM * 0.5 * exp( - length( p - vec3( - 36.0, 2.0, - 106.3 ) ) / 4.0 );
	}
	e = WARM * ( 0.17 + 0.05 * n.y );
	if ( p.z > - 63.0 ) e += BULB * 1.15 * ( rowOn( vec2( CX - 2.6 - p.x, 5.5 - p.y ), n, 1.2 ) + rowOn( vec2( CX + 2.6 - p.x, 5.5 - p.y ), n, 1.2 ) );
	else if ( p.z > - 101.0 ) {
		e += BULB * 1.05 * ( rowOn( vec2( CX - 3.0 - p.x, 7.4 - p.y ), n, 1.2 ) + rowOn( vec2( CX + 3.0 - p.x, 7.4 - p.y ), n, 1.2 ) );
		// A lamp on each king, from across the room.
		float z = - 72.0 - 6.0 * clamp( floor( ( - 69.0 - p.z ) / 6.0 ), 0.0, 4.0 ), side = p.x < CX ? 1.0 : - 1.0;
		e += WARM * 15.0 * lampOn( vec3( CX + side * 1.6, 7.6, z + 1.4 ) - p, n, 5.0 );
	} else e += BULB * 1.1 * ( rowOn( vec2( - 106.0 - p.z, 6.5 - p.y ), n.zyx, 1.2 ) + rowOn( vec2( - 114.0 - p.z, 6.5 - p.y ), n.zyx, 1.2 ) ) + sky * 0.9 * exp( - max( p.x + 35.0, 0.0 ) / 4.0 ) * smoothstep( - 114.0, - 109.0, p.z );
	return e + WARM * 0.6 * exp( - max( - 26.5 - p.z, 0.0 ) / 2.5 );
}

// The temple's stone: soft bands of it, its courses, the kings and gods cut into it in rows, writing between them.
vec3 hallCarved( vec3 p, vec3 n, vec3 colour, float fine ) {
	float s = abs( n.x ) > abs( n.z ) ? p.z : p.x, y = p.y;
	colour *= 0.86 + 0.16 * hallNoise( vec2( s * 0.35, y * 5.0 ) ) + 0.10 * hallNoise( vec2( s * 2.3 + p.x, y * 14.0 + p.z ) );
	colour = mix( colour, colour * vec3( 0.86, 0.80, 0.78 ), smoothstep( 0.5, 0.8, hallNoise( vec2( s * 0.5 + 9.0, y * 0.8 ) ) ) * 0.6 );
	if ( abs( n.y ) > 0.6 ) return colour;
	float row = floor( y / 0.52 ); vec2 q = vec2( s / 1.15 + 0.5 * mod( row, 2.0 ) + 0.2 * hallChance( vec2( row, 3.0 ) ), y / 0.52 ), edge = min( fract( q ), 1.0 - fract( q ) ) * vec2( 1.15, 0.52 );
	vec2 joint = ( 1.0 - smoothstep( vec2( 0.005 ), vec2( 0.014 ) + fine, edge ) ) * ( 1.0 - smoothstep( 0.05, 0.2, fine / vec2( 1.15, 0.52 ) ) );
	colour *= ( 1.0 - 0.20 * max( joint.x, joint.y ) ) * ( 0.94 + 0.12 * hallChance( floor( q ) ) );
	float shows = 1.0 - smoothstep( 0.03, 0.11, fine );
	if ( shows <= 0.0 || y < 1.55 || y > 6.45 ) return colour;
	float v = ( y - 1.55 ) / 1.62, r = floor( v ), up = fract( v ) * 1.62, a = s / 1.18 + 0.37 * r, cell = floor( a ), x = ( fract( a ) - 0.5 ) * 1.18, own = hallChance( vec2( cell + 3.0, r + 11.0 ) ), what;
	float turn = hallChance( vec2( cell, 7.0 ) ) < 0.5 ? 1.0 : - 1.0, soft = 0.006 + fine * 0.8;
	vec2 f = vec2( ( x + 0.10 ) * turn, up - 0.10 ) / 1.34, g = vec2( 0.011, - 0.011 ) * vec2( turn, 1.0 );
	float in0 = smoothstep( soft, - soft, egyptian( f, own, what ) ), in1 = smoothstep( soft, - soft, egyptian( f + g, own, what ) );
	// The writing: a column of it beside each, and a line under every row.
	if ( abs( x - 0.47 ) < 0.075 && up > 0.16 && up < 1.42 ) { vec2 w = vec2( ( x - 0.395 ) / 0.15, up / 0.15 ); float o = hallChance( vec2( cell * 3.0 + floor( w.y ), r + 5.0 ) ); in0 = glyph( fract( w ), o, 0.06 + fine * 5.0 ); in1 = glyph( fract( w ) + vec2( 0.07, - 0.07 ), o, 0.06 + fine * 5.0 ); }
	float line = smoothstep( 0.012 + fine, 0.004, abs( up - 0.075 ) );
	return colour * ( 1.0 + shows * ( 0.68 * ( in1 - in0 ) - 0.10 * in0 - 0.22 * line ) );
}

vec3 hallScene( vec3 p ) {
	if ( p.y > 15.0 ) {
		// The ceiling: square panes in a grid, deep beams every fourth.
		vec2 q = p.xz / 1.52, f = abs( fract( q ) - 0.5 ), w = fwidth( q ) + 0.01, big = abs( fract( q / 4.0 ) - 0.5 );
		float bar = max( smoothstep( 0.44 - w.x, 0.44 + w.x, f.x ), smoothstep( 0.44 - w.y, 0.44 + w.y, f.y ) ) * ( 1.0 - 0.6 * smoothstep( 0.3, 1.0, max( w.x, w.y ) ) ), beam = max( smoothstep( 0.455 - w.x * 0.25, 0.455 + w.x * 0.25, big.x ), smoothstep( 0.455 - w.y * 0.25, 0.455 + w.y * 0.25, big.y ) );
		vec3 pane = daySky() * ( 1.05 + 0.18 * hallNoise( p.xz * 0.13 ) ) + WARM * ( 0.10 + 0.05 * cityDark );
		return mix( mix( pane, pane * 0.42, bar ), vec3( 0.30, 0.29, 0.27 ) * ( daySky() * 0.8 + WARM * 0.22 ), beam );
	}
	// A painted wall: two rows of people bringing what they've grown and caught, bands of colour round them.
	bool end = p.z < - 100.0; float s = end ? p.x : p.z, y = ( p.y - 1.0 ) / 3.4, fine = fwidth( s ) + fwidth( p.y );
	vec3 ground_ = vec3( 0.80, 0.75, 0.62 ), red = vec3( 0.60, 0.24, 0.13 ), blue = vec3( 0.20, 0.42, 0.50 ), ochre = vec3( 0.80, 0.56, 0.20 ), green = vec3( 0.26, 0.42, 0.25 ), ink = vec3( 0.10, 0.08, 0.07 ), white = vec3( 0.93, 0.90, 0.82 ), c = ground_;
	float own, what, stripe = fract( s * 1.6 );
	if ( y > 0.90 ) { float a = abs( stripe - 0.5 ); c = mix( ground_, a < 0.14 ? red : a < 0.30 ? blue : green, smoothstep( 0.0, 0.02, 0.075 - abs( y - 0.945 ) - 0.10 * a ) ); }
	else if ( y > 0.86 || y < 0.05 ) { float b = floor( fract( s * 0.9 ) * 4.0 ); c = b < 1.0 ? red : b < 2.0 ? blue : b < 3.0 ? ochre : green; c = mix( c, white, step( 0.9, fract( fract( s * 0.9 ) * 4.0 ) ) ); }
	else {
		float v = ( y - 0.05 ) / 0.405, r = floor( v ), up = fract( v ) * 1.377, a = s / 0.92 + 0.3 * r, cell = floor( a ), x = ( fract( a ) - 0.5 ) * 0.92, soft = 0.004 + fine * 0.45;
		own = hallChance( vec2( cell + 2.0, r + 31.0 ) );
		vec2 f = vec2( ( x + 0.09 ) * ( p.x < - 12.0 ? - 1.0 : 1.0 ), up - 0.03 ) / 1.18;
		if ( own < 0.86 ) {
			float d = egyptian( f, own / 0.86, what );
			vec3 body = what < 0.5 ? ( own > 0.47 ? vec3( 0.78, 0.55, 0.28 ) : red ) : what < 1.5 ? white * ( 0.92 + 0.08 * sin( f.x * 160.0 + f.y * 40.0 ) ) : what < 2.5 ? ink : ochre;
			c = mix( c, ink, smoothstep( soft, - soft, d - 0.004 ) );
			c = mix( c, body, smoothstep( soft, - soft, d + 0.003 ) );
		} else {
			// (A table of bread, fruit and birds.)
			vec2 o = f - vec2( 0.05, 0.0 ); c = mix( c, ink, step( abs( o.x ), 0.20 ) * step( abs( o.y - 0.32 ), 0.012 ) + step( abs( o.x ), 0.02 ) * step( o.y, 0.32 ) );
			vec2 w = vec2( o.x / 0.10, ( o.y - 0.36 ) / 0.07 ), i = floor( w + 0.5 ); if ( w.y > - 0.3 && i.y < 4.5 && abs( i.x ) < 2.4 - i.y * 0.4 ) { float h = hallChance( i + cell ); c = mix( c, h < 0.3 ? red : h < 0.55 ? ochre : h < 0.75 ? green : blue, smoothstep( 0.46, 0.40, length( w - i ) ) ); }
		}
		if ( up > 1.10 || abs( x - 0.38 ) < 0.07 ) { vec2 w = vec2( s, p.y ) / 0.125; float o = hallChance( floor( w ) ); c = mix( c, o < 0.5 ? ink : o < 0.8 ? blue : red, 0.85 * glyph( fract( w ), o, 0.05 + fine * 4.0 ) * step( 0.12, hallChance( floor( w ) + 9.0 ) ) ); }
		c = mix( c, ink, smoothstep( 0.012 + fine, 0.004, abs( up - 0.012 ) ) );
	}
	// (Worn: bits of it gone to the plaster.)
	c = mix( c, vec3( 0.70, 0.64, 0.54 ), smoothstep( 0.66, 0.74, hallNoise( vec2( s, p.y ) * 1.6 ) * 0.75 + 0.25 * hallNoise( vec2( s, p.y ) * 11.0 ) ) );
	return c * ( 0.62 + 0.16 * hallNoise( vec2( s, p.y ) * 5.0 ) ) * ( 0.80 + 0.35 * smoothstep( 0.0, 1.0, y ) ) * vec3( 1.0, 0.93, 0.80 );
}

float boxIn( vec3 p, vec3 r, vec3 lo, vec3 hi ) { vec3 a = ( lo - p ) / r, b = ( hi - p ) / r, near = min( a, b ), away = max( a, b ); float s0 = max( near.x, max( near.y, near.z ) ), s1 = min( away.x, min( away.y, away.z ) ); return s1 > s0 && s0 > 0.01 ? s0 : 1e4; }
// Out through the glass: lawn and trees, then sky; its bars before them.
vec3 parkAt( vec3 r, vec2 q, float soft ) {
	vec3 sky = daySky() * 1.5 + vec3( 0.012, 0.018, 0.032 );
	float up = r.y / length( r.xz ), top = 0.20 + 0.16 * hallNoise( vec2( atan( r.x, r.z ) * 9.0, 2.0 ) ) + 0.05 * hallNoise( vec2( atan( r.x, r.z ) * 40.0, 5.0 ) );
	vec3 c = mix( vec3( 0.13, 0.16, 0.08 ) * daySky() * ( 0.6 + 0.8 * hallNoise( vec2( atan( r.x, r.z ) * 30.0, up * 24.0 ) ) ), sky, smoothstep( top - 0.02, top + 0.03, up ) );
	return c * barsAt( q, soft );
}
// What's to be seen in the temple's hall from p, along r.
vec3 roomAt( vec3 p, vec3 r ) {
	r = mix( r, vec3( 1e-4 ), lessThan( abs( r ), vec3( 1e-4 ) ) );
	float t = boxOut( p, r, vec3( - 97.0, - 0.5, - 160.0 ), vec3( - 36.0, ROOF, - 101.0 ) ), under = r.z - SLOPE * r.y, g = under < - 1e-3 ? ( GLASS + SLOPE * p.y - p.z ) / under : 1e4;
	float body = min( boxIn( p, r, vec3( - 82.0, 1.0, - 130.9 ), vec3( - 72.5, 7.6, - 123.1 ) ), min( boxIn( p, r, vec3( - 72.6, 5.8, - 130.9 ), vec3( - 69.5, 7.6, - 123.1 ) ), min( boxIn( p, r, vec3( - 72.6, 1.0, - 130.8 ), vec3( - 69.5, 5.9, - 129.0 ) ), boxIn( p, r, vec3( - 72.6, 1.0, - 125.0 ), vec3( - 69.5, 5.9, - 123.2 ) ) ) ) );
	float gate = min( min( boxIn( p, r, vec3( - 61.9, 1.0, - 131.1 ), vec3( - 60.1, 6.4, - 128.4 ) ), boxIn( p, r, vec3( - 61.9, 1.0, - 125.6 ), vec3( - 60.1, 6.4, - 122.9 ) ) ), boxIn( p, r, vec3( - 62.4, 6.3, - 130.8 ), vec3( - 59.6, 8.5, - 123.2 ) ) );
	float base = boxIn( p, r, vec3( - 92.0, - 0.5, - 143.0 ), vec3( - 53.0, 1.0, - 113.0 ) ), near = min( min( body, gate ), base ), soft = 0.06;
	if ( near < min( t, g ) ) {
		vec3 q = p + r * near, m = near == base ? vec3( 0.36, 0.34, 0.31 ) : vec3( 0.60, 0.40, 0.21 ) * ( 0.88 + 0.2 * hallNoise( vec2( q.x + q.z, q.y * 4.0 ) ) );
		vec3 n = abs( q.y - 1.0 ) < 0.01 ? vec3( 0, 1, 0 ) : vec3( 0.0 );
		if ( n.y < 0.5 ) { if ( near == base ) n = abs( q.x + 53.0 ) < 0.05 ? vec3( 1, 0, 0 ) : vec3( 0, 0, 1 ); else n = abs( r.x ) > abs( r.z ) ? vec3( - sign( r.x ), 0, 0 ) : vec3( 0, 0, - sign( r.z ) ); }
		return m * hallLight( q, n );
	}
	if ( g < t ) return parkAt( r, ( p + r * g ).xy, soft + g * 0.004 );
	vec3 q = p + r * t;
	if ( q.y > ROOF - 0.05 ) return hallScene( vec3( q.x, ROOF, q.z ) );
	vec3 n = q.x < - 96.9 ? vec3( 1, 0, 0 ) : q.x > - 36.1 ? vec3( - 1, 0, 0 ) : vec3( 0, 0, - 1 );
	return vec3( 0.60, 0.51, 0.38 ) * hallLight( q, n );
}
vec3 hallMirror( vec3 p, vec3 r ) {
	if ( inTemple( p ) ) return roomAt( p, r ) * ( p.y < 1.2 ? 0.45 : 1.0 );
	r = mix( r, vec3( 1e-4 ), lessThan( abs( r ), vec3( 1e-4 ) ) );
	bool one = p.z > - 63.0, two = p.z > - 101.0;
	vec3 lo = one ? vec3( - 16.6, - 0.1, - 62.0 ) : two ? vec3( - 19.0, - 0.1, - 100.0 ) : vec3( - 34.0, - 0.1, - 118.0 ), hi = one ? vec3( - 6.6, 6.0, - 28.0 ) : two ? vec3( - 4.2, 8.0, - 64.0 ) : vec3( - 4.2, 7.0, - 102.0 );
	float t = boxOut( p, r, lo, hi ); vec3 q = p + r * t;
	if ( q.y > hi.y - 0.05 ) {
		vec2 k = one ? vec2( abs( q.x - CX ) - 2.6, ( fract( ( q.z + 28.0 ) / 5.667 ) - 0.5 ) * 5.667 ) : two ? vec2( abs( abs( q.x - CX ) - 2.6 ) - 2.6, ( fract( ( q.z + 64.0 ) / 6.0 ) - 0.5 ) * 6.0 ) : vec2( abs( q.z + 110.0 ) - 4.0, ( fract( ( q.x + 34.0 ) / 4.967 ) - 0.5 ) * 4.967 );
		return vec3( 0.14, 0.12, 0.10 ) + BULB * 3.0 * exp( - dot( k, k ) / ( 0.05 + t * 0.012 ) );
	}
	vec3 c = vec3( 0.10, 0.12, 0.13 ) * 0.8;
	if ( ( one && abs( q.x - CX ) > 4.9 ) || ( ! two && q.z < - 117.9 ) ) c = mix( c, vec3( 0.42, 0.32, 0.20 ), smoothstep( 0.9, 1.1, q.y ) * smoothstep( 4.5, 4.3, q.y ) );
	return c;
}

// The water: dark, nearly still, the hall upside down in it.
vec3 hallPool( vec3 p, vec3 look, vec3 bed ) {
	vec2 w = p.xz * 1.3; float t = hallTime * 0.35;
	vec2 wave = vec2( hallNoise( w * 1.6 + vec2( t, 0.3 * t ) ) - hallNoise( w * 1.6 + vec2( t + 0.35, 0.3 * t ) ), hallNoise( w * 1.6 + vec2( 0.2 * t, - t ) ) - hallNoise( w * 1.6 + vec2( 0.2 * t, 0.35 - t ) ) );
	// (And rings round the ride, when it's in there.)
	vec2 off = p.xz - vRide.xy; float d = length( off ), wake = smoothstep( 9.0, 1.0, d ) * step( - 1.0, vRideUp ) * step( vRideUp, 0.4 );
	wave += normalize( off + 1e-4 ) * sin( d * 5.0 - hallTime * 9.0 ) * 0.28 * wake;
	vec3 n = normalize( vec3( wave.x * 0.055, 1.0, wave.y * 0.055 ) ), r = reflect( look, n ); r.y = abs( r.y );
	float away = pow( 1.0 - clamp( - dot( look, n ), 0.0, 1.0 ), 3.0 );
	return bed * hallLight( p, n ) * 0.8 + roomAt( p, r ) * ( 0.24 + 0.70 * away ) + vec3( 0.5 ) * hallLight( p, n ) * wake * smoothstep( 0.55, 0.9, hallNoise( p.xz * 6.0 + t * 9.0 ) ) * smoothstep( 4.5, 1.0, d );
}
`;
